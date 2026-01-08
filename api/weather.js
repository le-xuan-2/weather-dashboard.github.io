// Vercel serverless function to proxy OpenWeather requests.
// Uses only FREE tier endpoints (Current Weather + Forecast 3-hour for 5 days).
// Expects environment variable OPENWEATHER_KEY to be set in Vercel project settings.

export default async function handler(req, res) {
  const key = process.env.OPENWEATHER_KEY;
  if (!key) return res.status(500).json({ error: 'Server missing OPENWEATHER_KEY' });

  const { city, lat, lon, units = 'metric' } = req.query;

  try {
    if (city) {
      // 1) fetch basic weather to obtain coords, name, and current conditions
      const wResp = await fetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${key}`);
      if (!wResp.ok) {
        const txt = await wResp.text();
        return res.status(wResp.status).send(txt);
      }
      const w = await wResp.json();
      const { coord, weather, main, wind, sys, name } = w;

      // 2) fetch 3-hour forecast for 5 days (free tier)
      const fcResp = await fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${coord.lat}&lon=${coord.lon}&units=${units}&appid=${key}`);
      if (!fcResp.ok) {
        const txt = await fcResp.text();
        return res.status(fcResp.status).send(txt);
      }
      const fc = await fcResp.json();

      // Build a minimal forecast from the 3-hour data (take first 8 items = next 24 hours)
      const forecast = fc.list.slice(0, 8).map(item => ({
        dt: item.dt,
        temp: item.main.temp,
        weather: item.weather[0],
        wind_speed: item.wind.speed
      }));

      // Return only what the client needs
      return res.status(200).json({
        current: {
          temp: main.temp,
          feels_like: main.feels_like,
          humidity: main.humidity,
          pressure: main.pressure,
          wind_speed: wind.speed,
          sunrise: sys.sunrise,
          sunset: sys.sunset,
          visibility: w.visibility
        },
        forecast: forecast,
        timezone_offset: w.timezone || 0,
        name,
        weather: weather[0]
      });
    }

    if (lat && lon) {
      const wResp = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${key}`);
      if (!wResp.ok) return res.status(wResp.status).send(await wResp.text());
      const w = await wResp.json();

      const fcResp = await fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=${units}&appid=${key}`);
      if (!fcResp.ok) return res.status(fcResp.status).send(await fcResp.text());
      const fc = await fcResp.json();

      const forecast = fc.list.slice(0, 8).map(item => ({
        dt: item.dt,
        temp: item.main.temp,
        weather: item.weather[0],
        wind_speed: item.wind.speed
      }));

      return res.status(200).json({
        current: {
          temp: w.main.temp,
          feels_like: w.main.feels_like,
          humidity: w.main.humidity,
          pressure: w.main.pressure,
          wind_speed: w.wind.speed,
          sunrise: w.sys.sunrise,
          sunset: w.sys.sunset,
          visibility: w.visibility
        },
        forecast: forecast,
        timezone_offset: w.timezone || 0,
        name: w.name,
        weather: w.weather[0]
      });
    }

    return res.status(400).json({ error: 'Provide either `city` or `lat` and `lon`' });
  } catch (err) {
    console.error('Proxy error', err);
    return res.status(500).json({ error: err.message });
  }
}

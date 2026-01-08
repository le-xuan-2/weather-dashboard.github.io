const urlParams = new URLSearchParams(window.location.search);
const city = urlParams.get("city");

// Local dev fallback: create a file named `dev-config.js` in project root (gitignored)
// with the content: window.__DEV_OPENWEATHER_KEY__ = "your_key_here";
// Then open the app on http://localhost or add `?dev=1` to the URL to enable direct calls.
const DEV_KEY = window.__DEV_OPENWEATHER_KEY__ || null;
const FORCE_DEV = urlParams.get('dev') === '1';
const isLocalHost = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
const allowDirect = DEV_KEY && (isLocalHost || FORCE_DEV);

function mapToIconClass(main, id, iconCode){
  main = main.toLowerCase();
  if(main.includes('cloud')) return 'wi-cloudy';
  if(main.includes('rain') || main.includes('drizzle')) return 'wi-rain';
  if(main.includes('thunder')) return 'wi-thunderstorm';
  if(main.includes('snow')) return 'wi-snow';
  if(main.includes('clear')){
    if(iconCode && iconCode.includes('d')) return 'wi-day-sunny';
    return 'wi-night-clear';
  }
  return 'wi-day-sunny';
}

function formatTime(ts, tzOffset){
  // ts in seconds (unix timestamp), tzOffset in seconds (from API)
  const date = new Date((ts + tzOffset) * 1000);
  return date.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'});
}

function getCityTimeString(timezone_offset) {
  // Calculate city local time without relying on browser timezone
  const nowUtc = Math.floor(Date.now() / 1000); // current UTC in seconds
  const cityTimeSec = nowUtc + timezone_offset; // city time in seconds since epoch
  
  // Convert seconds to days and time of day
  const SECONDS_PER_DAY = 86400;
  const DAYS_SINCE_EPOCH = Math.floor(cityTimeSec / SECONDS_PER_DAY);
  const SECONDS_OF_DAY = cityTimeSec % SECONDS_PER_DAY;
  
  // Parse time of day
  const hours = Math.floor(SECONDS_OF_DAY / 3600);
  const minutes = Math.floor((SECONDS_OF_DAY % 3600) / 60);
  
  // Get calendar date from days since epoch (1970-01-01 was Thursday)
  // Use UTC methods to avoid browser timezone
  const epochDate = new Date('1970-01-01T00:00:00Z');
  const cityDate = new Date((DAYS_SINCE_EPOCH * SECONDS_PER_DAY) * 1000);
  
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric'
  });
  const dateStr = formatter.format(cityDate);
  
  const hourStr = String(hours).padStart(2, '0');
  const minStr = String(minutes).padStart(2, '0');
  
  return `${dateStr}, ${hourStr}:${minStr}`;
}

document.addEventListener('DOMContentLoaded', () => {
  const loading = document.getElementById('loading-screen');
  const card = document.getElementById('weather-card');
  const iconEl = document.getElementById('weather-icon');
  const tempEl = document.getElementById('temperature');
  const locEl = document.getElementById('location');
  const timeEl = document.getElementById('current-time');
  const detailsEl = document.getElementById('details');
  const feelsEl = document.getElementById('feels-like');
  const humidityEl = document.getElementById('humidity');
  const windEl = document.getElementById('wind');
  const pressureEl = document.getElementById('pressure');
  const sunEl = document.getElementById('sunrise-sunset');
  const uvEl = document.getElementById('uv');
  const hourlyEl = document.getElementById('hourly');
  const unitToggle = document.getElementById('unitToggle');
  const unitLabel = document.getElementById('unitLabel');

  let units = 'metric';

  if(!city){
    loading.style.display='none';
    card.style.display='block';
    card.innerHTML='<p>Please enter a city!</p>';
    return;
  }

  unitToggle.addEventListener('change', ()=>{
    units = unitToggle.checked ? 'imperial' : 'metric';
    unitLabel.textContent = unitToggle.checked ? '°F' : '°C';
    // re-run fetch
    loadWeather();
  });

  let minLoadingDone = false;
  setTimeout(()=>{minLoadingDone=true}, 700); // keep loading very short

  function loadWeather(){
    loading.style.display='flex';
    card.style.display='none';
    hourlyEl.innerHTML='';

    const proxyUrl = `/api/weather?city=${encodeURIComponent(city)}&units=${units}`;

    // If dev mode is enabled and a DEV key is present, call OpenWeather directly for local testing
    if (allowDirect) {
      console.warn('DEV: Using direct OpenWeather calls with a local key');
      const directWeatherUrl = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&appid=${DEV_KEY}`;
      fetch(directWeatherUrl)
        .then(async r => {
          const data = await r.json();
          if (!r.ok || (data.cod && data.cod !== 200)) throw new Error(data.message || `API error: ${r.status}`);
          return data;
        })
        .then(data => {
          const { coord, weather, name } = data;
      // call One Call with the DEV key for extended metrics
          return fetch(`https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(city)}&units=${units}&appid=${DEV_KEY}`)
            .then(async r => {
              const w = await r.json();
              if (!r.ok) throw new Error(w.message || `Forecast API error: ${r.status}`);
              // also fetch 3-hour forecast for 5 days (free tier)
              return fetch(`https://api.openweathermap.org/data/2.5/forecast?lat=${w.coord.lat}&lon=${w.coord.lon}&units=${units}&appid=${DEV_KEY}`)
                .then(async fr => {
                  const fc = await fr.json();
                  if (!fr.ok) throw new Error(fc.message || `Forecast API error: ${fr.status}`);
                  const forecast = fc.list.slice(0, 8).map(item => ({
                    dt: item.dt,
                    temp: item.main.temp,
                    weather: item.weather[0],
                    wind_speed: item.wind.speed
                  }));
                  return {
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
                  };
                });
            });
        })
        .then(({current, forecast, timezone_offset, name, weather})=>{
          handleWeatherResponse({current, forecast, timezone_offset, name, weather});
        })
        .catch(err => {
          loading.style.display='none';
          card.style.display='block';
          card.innerHTML=`<p>Error fetching weather data: ${err.message}</p>`;
          console.error(err);
        });
      return;
    }

    fetch(proxyUrl)
    .then(async (r) => {
      const ct = r.headers.get('content-type') || '';
      if (!r.ok) {
        // try parse json error, otherwise get text for diagnostics
        if (ct.includes('application/json')) {
          const err = await r.json();
          throw new Error(err.message || JSON.stringify(err));
        } else {
          const txt = await r.text();
          throw new Error(`Server responded ${r.status}: ${txt.slice(0,300)}`);
        }
      }
      // successful response: ensure it's JSON
      if (ct.includes('application/json')) return r.json();
      const txt = await r.text();
      throw new Error(`Unexpected non-JSON response from proxy: ${txt.slice(0,300)}`);
    })
    .then(({current, forecast, timezone_offset, name, weather})=>{
      handleWeatherResponse({current, forecast, timezone_offset, name, weather});
    })
    .catch(err=>{
      loading.style.display='none';
      card.style.display='block';
      card.innerHTML=`<p>Error fetching weather data: ${err.message}</p>`;
      console.error(err);
    });
  }

  loadWeather();
});

// Extracted handler to reuse for both proxy and direct DEV responses
function handleWeatherResponse({current, forecast, timezone_offset, name, weather}){
  const loading = document.getElementById('loading-screen');
  const card = document.getElementById('weather-card');
  const iconEl = document.getElementById('weather-icon');
  const tempEl = document.getElementById('temperature');
  const locEl = document.getElementById('location');
  const timeEl = document.getElementById('current-time');
  const detailsEl = document.getElementById('details');
  const feelsEl = document.getElementById('feels-like');
  const humidityEl = document.getElementById('humidity');
  const windEl = document.getElementById('wind');
  const pressureEl = document.getElementById('pressure');
  const sunEl = document.getElementById('sunrise-sunset');
  const uvEl = document.getElementById('uv');
  const hourlyEl = document.getElementById('hourly');
  const units = (document.getElementById('unitToggle') && document.getElementById('unitToggle').checked) ? 'imperial' : 'metric';

  const main = weather.main.toLowerCase();
  const iconClass = mapToIconClass(main, weather.id, weather.icon);

  // apply weather class for background
  let wclass = 'sunny';
  if(main.includes('cloud')) wclass='cloudy';
  else if(main.includes('rain')||main.includes('drizzle')) wclass='rainy';
  else if(main.includes('snow')) wclass='snowy';
  else if(main.includes('thunder')) wclass='rainy';
  else if(weather.icon && weather.icon.includes('n')) wclass='night';

  const cardEl = document.getElementById('weather-card');
  cardEl.className = `weather-card ${wclass}`;

  tempEl.textContent = `${Math.round(current.temp)}°${units==='metric'?'C':'F'}`;
  locEl.textContent = `📍 ${name}`;
  // Use new function to calculate city local time correctly
  timeEl.textContent = getCityTimeString(timezone_offset);
  iconEl.className = `weather-icon wi ${iconClass}`;

  feelsEl.textContent = `${Math.round(current.feels_like)}°${units==='metric'?'C':'F'}`;
  humidityEl.textContent = `${current.humidity}%`;
  windEl.textContent = `${current.wind_speed} ${units==='metric'?'m/s':'mph'}`;
  pressureEl.textContent = `${current.pressure} hPa`;
  sunEl.textContent = `${formatTime(current.sunrise, timezone_offset)} • ${formatTime(current.sunset, timezone_offset)}`;
  
  // Hide UV for free tier
  if(uvEl) uvEl.parentElement.style.display = 'none';

  detailsEl.innerHTML = `Visibility: ${(current.visibility/1000).toFixed(1)} km`;

  // 3-hour forecast (next 24 hours = 8 data points)
  hourlyEl.innerHTML='';
  if(forecast && forecast.length > 0) {
    forecast.forEach(f => {
      const el = document.createElement('div'); el.className='hour';
      // Convert unix timestamp to wall-clock time in city timezone
      const cityTimeSec = f.dt + timezone_offset;
      const SECONDS_OF_DAY = cityTimeSec % 86400;
      const hours = Math.floor(SECONDS_OF_DAY / 3600);
      const timeStr = String(hours).padStart(2, '0') + ':00';
      const ic = mapToIconClass(f.weather.main, f.weather.id, f.weather.icon);
      el.innerHTML = `<div class="hour-time">${timeStr}</div><div class="hour-icon wi ${ic}"></div><div class="temp">${Math.round(f.temp)}°</div>`;
      hourlyEl.appendChild(el);
    });
  }

  // Hide loading after a tiny delay
  setTimeout(()=>{
    loading.style.display='none';
    card.style.display='block';
  }, 250);
}

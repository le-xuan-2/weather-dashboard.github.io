## weatherings -- your weather dashboard

a sleek, minimal weather dashboard built with vanilla js, html & css. search for any city and get current weather conditions, a 3-hour forecast, and smooth animated gradients that match the weather!  ☁️ ☀️ 🌙

### project overview .ᐟ
- search any city and get real-time weather data from openweathermap's free tier api. <br>
- displays current conditions: temperature, feels-like, humidity, wind, pressure, sunrise/sunset. <br>
- shows a 3-hour forecast for the next 24 hours. <br>
- smooth animated gradient backgrounds that shift based on weather type (sunny, cloudy, rainy, night). <br>
- toggle between metric (°C) and imperial (°F) units. <br>
- responsive design optimized for both desktop and mobile. <br>
- api key is **never exposed**   ദ്ദി(˵ •̀ ᴗ - ˵ ) ✧

### usage .ᐟ

**local development (with free openweathermap key):**
1. clone or download the repository. <br>
2. go to [openweathermap.org](https://openweathermap.org/api), sign up, and grab your free api key. <br>
3. create a file named `dev-config.js` in the project root:
   ```javascript
   window.__DEV_OPENWEATHER_KEY__ = "your_api_key_here";
   ```
4. start a local server (e.g., `python3 -m http.server 3000`). <br>
5. open `http://localhost:3000/index.html` and search for a city! <br>

**important:** never commit your api key or `dev-config.js` to the repository. keep it in a local `dev-config.js` (git-ignored). ⚠️

### status .ᐟ
fully functional and ready to use! potential future improvements: hourly charts, multi-day forecast, air quality index.

<div align="center">═══════</div> <br>

*built with love and a lot of css gradients* ᡣ𐭩

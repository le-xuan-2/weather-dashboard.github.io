const apiKey = "f40f25db2fe9179e2343b930b24db9ab";
const urlParams = new URLSearchParams(window.location.search);
const city = urlParams.get("city");

document.addEventListener("DOMContentLoaded", () => {
  const loading = document.getElementById("loading-screen");
  const card = document.getElementById("weather-card");
  const body = document.getElementById("resultsPage");
  const iconEl = document.getElementById("weather-icon");
  const tempEl = document.getElementById("temperature");
  const locEl = document.getElementById("location");
  const timeEl = document.getElementById("current-time");
  const detailsEl = document.getElementById("details");

  if(!city){
    loading.style.display="none";
    card.style.display="block";
    card.innerHTML="<p>Please enter a city!</p>";
    return;
  }

  let minLoadingDone = false;
  setTimeout(() => { minLoadingDone = true; }, 3000);

  fetch(`https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${apiKey}&units=metric`)
  .then(res => res.json())
  .then(data => {
    if(data.cod !== 200) throw new Error(data.message);

    const temp = Math.round(data.main.temp);
    const main = data.weather[0].main.toLowerCase();
    const desc = data.weather[0].description;
    const icon = data.weather[0].icon;
    const humidity = data.main.humidity;
    const wind = data.wind.speed;
    const sunrise = data.sys.sunrise;
    const sunset = data.sys.sunset;

    const timezoneOffset = data.timezone; // in seconds
    const nowUtc = new Date().getTime(); // ms
    const cityTime = new Date(nowUtc + timezoneOffset*1000 - new Date().getTimezoneOffset()*60000);      
    
    const nowUtcSec = Date.now()/1000; // current UTC in seconds
    let isNight = nowUtcSec < data.sys.sunrise || nowUtcSec > data.sys.sunset;

    let weatherClass = "";

    if (isNight){
      weatherClass = "night";
    } else if (main.includes("clear")) {
      weatherClass = "sunny"; 
    } else if (main.includes("cloud")) {
      weatherClass = "cloudy";
    } else if (main.includes("rain") || main.includes("drizzle")) {
      weatherClass = "rainy";
    } else if (main.includes("snow")) {
      weatherClass = "snowy";
    } else if (main.includes("thunderstorm")) {
      weatherClass = "thunderstorm";
    } else { 
      weatherClass = "sunny";  // fallback
    }

    card.className = `weather-card ${weatherClass}`;

    // Fill card
    tempEl.textContent = `${temp}°C`;
    locEl.innerHTML = `📍 ${data.name}`;
    detailsEl.innerHTML = `💧 ${humidity}% &nbsp; 🌬 ${wind} m/s`;

    // Set weather icon and card background
    card.className = `weather-card ${main}`;
    if(main.includes("cloud")) iconEl.textContent="☁️";
    else if(main.includes("rain")) {
      iconEl.textContent="🌧️";
      // create rain drops
      for(let i=0;i<30;i++){
        let drop = document.createElement("div");
        drop.classList.add("rain-drop");
        drop.style.left = Math.random()*card.offsetWidth + "px";
        drop.style.animationDuration = (0.5 + Math.random()) + "s";
        card.appendChild(drop);
      }
    }
    else if(main.includes("clear")) iconEl.textContent="☀️";
    else iconEl.textContent="🌙"; // night/fallback

    // Hide loading screen after min time
    const check = setInterval(()=>{
      if(minLoadingDone){
        loading.style.display="none";
        card.style.display="block";
        clearInterval(check);
      }
    },200);

  })
  .catch(err=>{
    loading.style.display="none";
    card.style.display="block";
    card.innerHTML=`<p>Error fetching weather data: ${err.message}</p>`;
    console.error(err);
  });
});

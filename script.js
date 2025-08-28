document.getElementById('searchButton').addEventListener('click', () => {
    const city = document.getElementById('city').value;
    if (city.trim() !== "") {
      window.location.href = `results.html?city=${encodeURIComponent(city)}`;
    }
  });
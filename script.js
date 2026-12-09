
// ==========================================
// SKYCAST - LIVE WEATHER DASHBOARD
// ==========================================

// API URLs
const GEOCODING_API = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_API = "https://api.open-meteo.com/v1/forecast";

// HTML Elements
const form = document.getElementById("weatherForm");
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const statusMessage = document.getElementById("status");

const locationElement = document.getElementById("location");
const currentDate = document.getElementById("currentDate");
const temperatureElement = document.getElementById("temperature");
const conditionElement = document.getElementById("condition");
const weatherIcon = document.getElementById("weatherIcon");

const feelsLikeElement = document.getElementById("feelsLike");
const humidityElement = document.getElementById("humidity");
const windSpeedElement = document.getElementById("windSpeed");

const forecastContainer = document.getElementById("forecastContainer");
const unitToggle = document.getElementById("unitToggle");

// Application state
let weatherData = null;
let selectedCity = null;
let isCelsius = true;

// Weather descriptions and icons
const weatherConditions = {
    0: { label: "Clear Sky", icon: "☀️" },
    1: { label: "Mainly Clear", icon: "🌤️" },
    2: { label: "Partly Cloudy", icon: "⛅" },
    3: { label: "Overcast", icon: "☁️" },
    45: { label: "Foggy", icon: "🌫️" },
    48: { label: "Depositing Rime Fog", icon: "🌫️" },
    51: { label: "Light Drizzle", icon: "🌦️" },
    53: { label: "Moderate Drizzle", icon: "🌦️" },
    55: { label: "Heavy Drizzle", icon: "🌧️" },
    61: { label: "Slight Rain", icon: "🌧️" },
    63: { label: "Moderate Rain", icon: "🌧️" },
    65: { label: "Heavy Rain", icon: "🌧️" },
    71: { label: "Slight Snow", icon: "🌨️" },
    73: { label: "Moderate Snow", icon: "❄️" },
    75: { label: "Heavy Snow", icon: "❄️" },
    77: { label: "Snow Grains", icon: "❄️" },
    80: { label: "Rain Showers", icon: "🌦️" },
    81: { label: "Moderate Showers", icon: "🌧️" },
    82: { label: "Heavy Showers", icon: "⛈️" },
    85: { label: "Snow Showers", icon: "🌨️" },
    86: { label: "Heavy Snow Showers", icon: "❄️" },
    95: { label: "Thunderstorm", icon: "⛈️" },
    96: { label: "Thunderstorm with Hail", icon: "⛈️" },
    99: { label: "Severe Thunderstorm", icon: "⛈️" }
};

// Get weather condition
function getWeatherCondition(code) {
    return weatherConditions[code] || {
        label: "Unknown Conditions",
        icon: "🌡️"
    };
}

// Format temperature
function formatTemperature(value) {
    let temperature = value;

    if (!isCelsius) {
        temperature = (value * 9 / 5) + 32;
    }

    return Math.round(temperature) + "°" + (isCelsius ? "C" : "F");
}

// ==========================================
// STEP 1: FIND CITY
// ==========================================

async function findCity(name) {

    const url = `${GEOCODING_API}?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("City search service is unavailable.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found. Please enter a valid city name.");
    }

    const city = data.results[0];

    return {
        name: city.name,
        country: city.country,
        latitude: city.latitude,
        longitude: city.longitude
    };
}

// ==========================================
// STEP 2: FETCH WEATHER
// ==========================================

async function getWeather(latitude, longitude) {

    const params = new URLSearchParams({
        latitude: latitude,
        longitude: longitude,
        current: "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code",
        daily: "weather_code,temperature_2m_max,temperature_2m_min",
        forecast_days: "5",
        timezone: "auto"
    });

    const response = await fetch(`${WEATHER_API}?${params}`);

    if (!response.ok) {
        throw new Error("Unable to load weather data. Please try again.");
    }

    return await response.json();
}

// ==========================================
// STEP 3: DISPLAY CURRENT WEATHER
// ==========================================

function displayCurrentWeather() {

    const current = weatherData.current;
    const condition = getWeatherCondition(current.weather_code);

    locationElement.textContent =
        `${selectedCity.name}, ${selectedCity.country}`;

    currentDate.textContent =
        new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    temperatureElement.textContent =
        formatTemperature(current.temperature_2m);

    conditionElement.textContent = condition.label;
    weatherIcon.textContent = condition.icon;

    feelsLikeElement.textContent =
        formatTemperature(current.apparent_temperature);

    humidityElement.textContent =
        current.relative_humidity_2m + "%";

    windSpeedElement.textContent =
        current.wind_speed_10m + " km/h";
}

// ==========================================
// STEP 4: DISPLAY FIVE-DAY FORECAST
// ==========================================

function displayForecast() {

    forecastContainer.replaceChildren();

    const daily = weatherData.daily;

    daily.time.forEach((date, index) => {

        const condition = getWeatherCondition(
            daily.weather_code[index]
        );

        const day = new Date(date + "T00:00:00");

        const dayName = day.toLocaleDateString("en-IN", {
            weekday: "short"
        });

        const card = document.createElement("div");
        card.className = "forecast-card";

        const dayHeading = document.createElement("h3");
        dayHeading.textContent = dayName;

        const icon = document.createElement("div");
        icon.className = "forecast-icon";
        icon.textContent = condition.icon;

        const high = document.createElement("strong");
        high.textContent = formatTemperature(
            daily.temperature_2m_max[index]
        );

        const low = document.createElement("p");
        low.textContent =
            "Low " + formatTemperature(
                daily.temperature_2m_min[index]
            );

        const description = document.createElement("p");
        description.textContent = condition.label;

        card.append(
            dayHeading,
            icon,
            high,
            low,
            description
        );

        forecastContainer.appendChild(card);
    });
}

// ==========================================
// STEP 5: SEARCH AND LOAD WEATHER
// ==========================================

async function searchWeather(cityName) {

    const name = cityName.trim();

    if (!name) {
        statusMessage.textContent = "Please enter a city name.";
        cityInput.focus();
        return;
    }

    if (name.length > 80) {
        statusMessage.textContent = "Please enter a shorter city name.";
        return;
    }

    searchBtn.disabled = true;
    searchBtn.textContent = "Loading...";
    statusMessage.textContent = "Fetching live weather data...";

    try {

        const city = await findCity(name);

        const data = await getWeather(
            city.latitude,
            city.longitude
        );

        selectedCity = city;
        weatherData = data;

        displayCurrentWeather();
        displayForecast();

        localStorage.setItem("lastCity", city.name);

        cityInput.value = city.name;

        statusMessage.textContent =
            "Weather successfully updated!";

    } catch (error) {

        if (error instanceof TypeError) {
            statusMessage.textContent =
                "Network problem. Check your internet connection.";
        } else {
            statusMessage.textContent = error.message;
        }

    } finally {

        searchBtn.disabled = false;
        searchBtn.textContent = "Search";
    }
}

// ==========================================
// STEP 6: SEARCH FORM EVENT
// ==========================================

form.addEventListener("submit", function(event) {

    event.preventDefault();

    searchWeather(cityInput.value);

});

// ==========================================
// STEP 7: CELSIUS / FAHRENHEIT TOGGLE
// ==========================================

unitToggle.addEventListener("click", function() {

    if (!weatherData) {
        statusMessage.textContent =
            "Search for a city before changing temperature units.";
        return;
    }

    isCelsius = !isCelsius;

    unitToggle.textContent = isCelsius ? "°C / °F" : "°F / °C";

    displayCurrentWeather();
    displayForecast();

});

// ==========================================
// STEP 8: LOAD LAST SEARCHED CITY
// ==========================================

window.addEventListener("DOMContentLoaded", function() {

    const lastCity = localStorage.getItem("lastCity");

    if (lastCity) {
        cityInput.value = lastCity;
        searchWeather(lastCity);
    }

});

const apiEndpoint = "https://api.weatherapi.com/v1/forecast.json";
const applicationKey = "40fededc26b44db1b4952948260306";

let intelligenceCache = [];

// DOM Registration Mapping Nodes
const targetCityInput = document.getElementById('target-city');
const searchTrigger = document.getElementById('search-input-wrapper');
const geoLocator = document.getElementById('geo-locator');
const statusAlert = document.getElementById('status-alert');

const hourlySlider = document.getElementById('hourly-slider');
const forecastTimeline = document.getElementById('forecast-timeline');

// Initialization Event Bindings
targetCityInput.addEventListener('keydown', (e) => { 
    if (e.key === 'Enter') compileWeatherSync(targetCityInput.value.trim()); 
});

if (searchTrigger) {
    searchTrigger.querySelector('.search-icon').addEventListener('click', () => {
        compileWeatherSync(targetCityInput.value.trim());
    });
}
geoLocator.addEventListener('click', captureLiveLocation);

// Interactive Panel Tab Switching Module
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
        
        e.target.classList.add('active');
        document.getElementById(e.target.dataset.target).classList.add('active');
    });
});

// GPS Coordinate Core Tracker
function captureLiveLocation() {
    if (navigator.geolocation) {
        geoLocator.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i>`;
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const queryStr = `${pos.coords.latitude},${pos.coords.longitude}`;
                compileWeatherSync(queryStr);
                geoLocator.innerHTML = `<i class="fa-solid fa-location-arrow"></i>`;
            },
            () => {
                displayAlert("Location access denied.");
                geoLocator.innerHTML = `<i class="fa-solid fa-location-arrow"></i>`;
            }
        );
    } else {
        displayAlert("Geolocation telemetry unsupported.");
    }
}

// Master Async Data Core
async function compileWeatherSync(locationQuery) {
    if (!locationQuery) return;

    const requestUrl = `${apiEndpoint}?key=${applicationKey}&q=${encodeURIComponent(locationQuery)}&days=7&aqi=yes`;

    try {
        const networkResponse = await fetch(requestUrl);
        if (!networkResponse.ok) throw new Error("Faulty transmission packet");

        const dataPacket = await networkResponse.json();
        statusAlert.style.display = 'none';

        // Bind data array directly to local memory cache matrix
        intelligenceCache = dataPacket.forecast.forecastday;

        updateIdentityProfile(dataPacket);
        applyAdaptiveTheming(dataPacket.current.condition.code, dataPacket.current.is_day);
        buildMacroTimeline(intelligenceCache);
        renderHourlyTimeline(0, 'Today'); // Load structural hour grid for index 0 directly

    } catch (fault) {
        displayAlert("Query structure error. Verify spelling.");
    }
}

// Left Identity Matrix Render Engine
function updateIdentityProfile(packet) {
    document.getElementById('display-city').textContent = packet.location.name;
    document.getElementById('display-temp').textContent = `${Math.round(packet.current.temp_c)}°`;
    document.getElementById('display-condition').textContent = packet.current.condition.text;
    document.getElementById('display-icon').src = `https:${packet.current.condition.icon}`;

    document.getElementById('spec-humidity').textContent = `${packet.current.humidity}%`;
    document.getElementById('spec-wind').textContent = `${packet.current.wind_kph} km/h`;
    document.getElementById('spec-uv').textContent = packet.current.uv;
    
    const usEpa = packet.current.air_quality ? packet.current.air_quality['us-epa-index'] : 0;
    document.getElementById('spec-aqi').textContent = mapAqiIndex(usEpa);

    const formattedDate = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    document.getElementById('display-date').textContent = formattedDate;
}

// Adaptive Environment Theming Engine (Condition Code Based)
function applyAdaptiveTheming(conditionCode, isDay) {
    const bodyNode = document.body;
    bodyNode.className = ''; // Wipe current dynamic state classes

    if (!isDay) {
        bodyNode.classList.add('theme-clear-night');
        return;
    }

    // WeatherAPI mapping ranges condition code block filters
    if (conditionCode === 1000) {
        bodyNode.classList.add('theme-clear-day');
    } else if ([1003, 1006, 1009].includes(conditionCode)) {
        bodyNode.classList.add('theme-cloudy');
    } else if ([1063, 1183, 1186, 1189, 1192, 1195, 1240, 1243].includes(conditionCode)) {
        bodyNode.classList.add('theme-rainy');
    } else if ([1066, 1213, 1216, 1219, 1222, 1225].includes(conditionCode)) {
        bodyNode.classList.add('theme-snowy');
    } else {
        bodyNode.classList.add('theme-clear-day'); // Absolute fallback state
    }
}

// Weekly Structural Rows Renderer
function buildMacroTimeline(daysArray) {
    forecastTimeline.innerHTML = '';

    daysArray.forEach((dayNode, idx) => {
        const calendarInstance = new Date(dayNode.date);
        let parsingLabel = calendarInstance.toLocaleDateString('en-US', { weekday: 'long' });
        if (idx === 0) parsingLabel = "Today";

        const mxT = Math.round(dayNode.day.maxtemp_c);
        const mnT = Math.round(dayNode.day.mintemp_c);
        const condText = dayNode.day.condition.text;
        const condIcon = dayNode.day.condition.icon;

        const rowTemplate = `
            <div class="forecast-row ${idx === 0 ? 'selected-node' : ''}" data-index="${idx}" data-label="${parsingLabel}">
                <span class="row-day">${parsingLabel}</span>
                <div class="row-condition-pack">
                    <img src="https:${condIcon}" alt="Icon state">
                    <span>${condText}</span>
                </div>
                <div class="row-temp-range">
                    <span>${mxT}°</span><span class="low-val">${mnT}°</span>
                </div>
            </div>
        `;
        forecastTimeline.insertAdjacentHTML('beforeend', rowTemplate);
    });

    // Event Delegation mapping to nodes dynamically
    document.querySelectorAll('.forecast-row').forEach(row => {
        row.addEventListener('click', function() {
            const index = parseInt(this.getAttribute('data-index'));
            const label = this.getAttribute('data-label');
            selectForecastNode(index, label);
        });
    });
}

function selectForecastNode(index, label) {
    document.querySelectorAll('.forecast-row').forEach(row => row.classList.remove('selected-node'));
    document.querySelectorAll('.forecast-row')[index].classList.add('selected-node');
    renderHourlyTimeline(index, label);
}

// Right Canvas Fluid Hourly Scroller Matrix + Analytics Data Grid
function renderHourlyTimeline(dayIndex, label) {
    hourlySlider.innerHTML = '';
    
    const selectedDayData = intelligenceCache[dayIndex];
    if (!selectedDayData) return;

    const hourStream = selectedDayData.hour;

    // Direct update secondary analytics card panel matrix nodes instantly
    document.getElementById('chem-pressure').textContent = `${hourStream[0].pressure_mb} hPa`;
    document.getElementById('chem-visibility').textContent = `${hourStream[0].vis_km} km`;
    document.getElementById('chem-rain').textContent = `${selectedDayData.day.daily_chance_of_rain}%`;

    hourStream.forEach((hourBlock) => {
        const clockTime = hourBlock.time.split(' ')[1];
        const hTemp = Math.round(hourBlock.temp_c);
        const hIcon = hourBlock.condition.icon;

        const podHTML = `
            <div class="hour-pod">
                <span class="p-time">${clockTime}</span>
                <img src="https:${hIcon}" alt="Icon Data Pack">
                <span class="p-temp">${hTemp}°</span>
            </div>
        `;
        hourlySlider.insertAdjacentHTML('beforeend', podHTML);
    });

    hourlySlider.scrollLeft = 0;
}

function mapAqiIndex(val) {
    return { 1: "Good", 2: "Moderate", 3: "Sensitive", 4: "Unhealthy", 5: "Severe", 6: "Hazardous" }[val] || "Optimal";
}

function displayAlert(msg) {
    statusAlert.textContent = msg;
    statusAlert.style.display = 'block';
}

// Auto Initialize Engine Context Launch mapping London initially
window.addEventListener('DOMContentLoaded', () => compileWeatherSync('London'));
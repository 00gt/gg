// Global state
let sunriseTime, sunsetTime, nextSunriseTime;
let moonriseTime, moonsetTime;
let countdownInterval = null;
let userLocation = null;
let isNightMode = false;
let settings = {
    timeFormat: '12',
    theme: 'auto',
    notifications: false
};

// DOM elements
const DOMElements = {
    location: document.getElementById('location'),
    currentTime: document.getElementById('current-time'),
    statusMessage: document.getElementById('status-message'),
    countdown: document.getElementById('countdown'),
    hours: document.getElementById('hours'),
    minutes: document.getElementById('minutes'),
    seconds: document.getElementById('seconds'),
    progressBar: document.getElementById('progress-bar'),
    sunTimes: document.getElementById('sun-times'),
    sunriseTime: document.getElementById('sunrise-time'),
    sunsetTime: document.getElementById('sunset-time'),
    title: document.getElementById('title'),
    modeIndicator: document.getElementById('mode-indicator'),
    body: document.body,
    notification: document.getElementById('notification'),
    additionalInfo: document.getElementById('additional-info'),
    sunPosition: document.getElementById('sun-position'),
    sunIcon: document.getElementById('sun-icon'),
    sunPositionText: document.getElementById('sun-position-text'),
    hourHand: document.getElementById('hour-hand'),
    minuteHand: document.getElementById('minute-hand'),
    secondHand: document.getElementById('second-hand'),
    locationModal: document.getElementById('location-modal'),
    locationSearchInput: document.getElementById('location-search'),
    locationNameInput: document.getElementById('location-name'),
    locationLatInput: document.getElementById('location-lat'),
    locationLngInput: document.getElementById('location-lng'),
    moonriseTime: document.getElementById('moonrise-time'),
    moonsetTime: document.getElementById('moonset-time'),
    moonPhase: document.getElementById('moon-phase'),
    moonIllumination: document.getElementById('moon-illumination'),
    moonAltitude: document.getElementById('moon-altitude'),
    moonAzimuth: document.getElementById('moon-azimuth'),
    moonIcon: document.getElementById('moon-icon'),
    moonPositionText: document.getElementById('moon-position-text'),
};

// Format time based on user preference
function formatTime(date, includeSeconds = false) {
    if (!date || isNaN(date)) return '--:--';
    
    const options = {
        hour: 'numeric',
        minute: 'numeric',
        hour12: settings.timeFormat === '12'
    };
    if (includeSeconds) {
        options.second = 'numeric';
    }
    return new Intl.DateTimeFormat('en-US', options).format(date);
}

// Update current time and analog clock
function updateClocks() {
    const now = new Date();
    DOMElements.currentTime.textContent = `Current Time: ${formatTime(now, true)}`;
    
    const seconds = now.getSeconds();
    const minutes = now.getMinutes();
    const hours = now.getHours();

    const secondsDeg = ((seconds / 60) * 360) - 90;
    const minutesDeg = ((minutes / 60) * 360 + (seconds / 60) * 6) - 90;
    const hoursDeg = ((hours / 12) * 360 + (minutes / 60) * 30) - 90;

    DOMElements.secondHand.style.transform = `translateY(-50%) rotate(${secondsDeg}deg)`;
    DOMElements.minuteHand.style.transform = `translateY(-50%) rotate(${minutesDeg}deg)`;
    DOMElements.hourHand.style.transform = `translateY(-50%) rotate(${hoursDeg}deg)`;
}

// Show a notification message
function showNotification(message, duration = 3000) {
    DOMElements.notification.textContent = message;
    DOMElements.notification.style.display = 'block';
    setTimeout(() => { DOMElements.notification.style.display = 'none'; }, duration);
}

// Main function to get location and trigger solar data calculation
async function initializeWithLocation() {
    try {
        DOMElements.statusMessage.className = 'status-message loading';
        DOMElements.statusMessage.textContent = 'Detecting your location...';
        
        const locationResponse = await fetch('https://ipinfo.io/json');
        const locationData = await locationResponse.json();
        
        const [lat, lng] = locationData.loc.split(',').map(parseFloat);
        userLocation = { lat, lng, name: locationData.city || 'Your Location' };
        
        saveToLocationHistory(userLocation);
        calculateAndDisplaySolarData(userLocation.lat, userLocation.lng, userLocation.name);
    } catch (error) {
        console.error('IP Location Error:', error);
        DOMElements.statusMessage.className = 'status-message error';
        DOMElements.statusMessage.textContent = 'Could not detect location. Please set it manually.';
        // Fallback to a default location (e.g., London)
        userLocation = { lat: 51.5072, lng: -0.1276, name: "London (Default)" };
        calculateAndDisplaySolarData(userLocation.lat, userLocation.lng, userLocation.name);
    }
}

// Calculate and display all solar data using SunCalc
function calculateAndDisplaySolarData(lat, lng, name) {
    DOMElements.location.textContent = `${name} (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
    
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);
    
    const todayTimes = SunCalc.getTimes(today, lat, lng);
    const tomorrowTimes = SunCalc.getTimes(tomorrow, lat, lng);
    
    sunriseTime = todayTimes.sunrise;
    sunsetTime = todayTimes.sunset;
    nextSunriseTime = tomorrowTimes.sunrise;
    
    // --- Update Main Display ---
    DOMElements.sunriseTime.textContent = formatTime(sunriseTime);
    DOMElements.sunsetTime.textContent = formatTime(sunsetTime);
    
    const dayLengthMs = sunsetTime - sunriseTime;
    const dayLengthHours = Math.floor(dayLengthMs / 3600000);
    const dayLengthMinutes = Math.round((dayLengthMs % 3600000) / 60000);
    document.getElementById('day-length').textContent = `${dayLengthHours}h ${dayLengthMinutes}m`;
    
    document.getElementById('solar-noon').textContent = formatTime(todayTimes.solarNoon);
    document.getElementById('civil-twilight').textContent = `${formatTime(todayTimes.dawn)} - ${formatTime(todayTimes.dusk)}`;
    document.getElementById('nautical-twilight').textContent = `${formatTime(todayTimes.nauticalDawn)} - ${formatTime(todayTimes.nauticalDusk)}`;
    
    // Golden Hour (Morning: sunrise -> goldenHourEnd, Evening: goldenHour -> sunset)
    document.getElementById('golden-hour').innerHTML = 
        `Morning: ${formatTime(todayTimes.sunrise)} - ${formatTime(todayTimes.goldenHourEnd)}<br>` +
        `Evening: ${formatTime(todayTimes.goldenHour)} - ${formatTime(todayTimes.sunset)}`;

    // --- Moon Data ---
    const moonTimes = SunCalc.getMoonTimes(today, lat, lng);
    moonriseTime = moonTimes.rise;
    moonsetTime = moonTimes.set;
    DOMElements.moonriseTime.textContent = formatTime(moonriseTime);
    DOMElements.moonsetTime.textContent = formatTime(moonsetTime);

    const moonIllumination = SunCalc.getMoonIllumination(today);
    DOMElements.moonIllumination.textContent = `${(moonIllumination.fraction * 100).toFixed(0)}%`;
    DOMElements.moonPhase.textContent = getMoonPhase(moonIllumination.phase);

    // --- Update Tomorrow Tab ---
    document.getElementById('tomorrow-sunrise').textContent = formatTime(tomorrowTimes.sunrise);
    document.getElementById('tomorrow-sunset').textContent = formatTime(tomorrowTimes.sunset);
    
    const tomorrowDayLengthMs = tomorrowTimes.sunset - tomorrowTimes.sunrise;
    const tomorrowDayLengthHours = Math.floor(tomorrowDayLengthMs / 3600000);
    const tomorrowDayLengthMinutes = Math.round((tomorrowDayLengthMs % 3600000) / 60000);
    document.getElementById('tomorrow-day-length').textContent = `${tomorrowDayLengthHours}h ${tomorrowDayLengthMinutes}m`;
    
    const dayLengthChangeMin = Math.round((tomorrowDayLengthMs - dayLengthMs) / 60000);
    document.getElementById('day-change').textContent = `${dayLengthChangeMin >= 0 ? '+' : ''}${dayLengthChangeMin} min`;
    
    // Show main content
    [DOMElements.sunTimes, DOMElements.additionalInfo, DOMElements.sunPosition].forEach(el => el.style.display = 'block');
    DOMElements.additionalInfo.style.display = 'grid'; // Ensure grid is reapplied
    DOMElements.statusMessage.style.display = 'none';

    startCountdown();
}

function getMoonPhase(phase) {
    if (phase === 0) return 'New Moon 🌑';
    if (phase < 0.25) return 'Waxing Crescent 🌒';
    if (phase === 0.25) return 'First Quarter 🌓';
    if (phase < 0.5) return 'Waxing Gibbous 🌔';
    if (phase === 0.5) return 'Full Moon 🌕';
    if (phase < 0.75) return 'Waning Gibbous 🌖';
    if (phase === 0.75) return 'Last Quarter 🌗';
    return 'Waning Crescent 🌘';
}

function startCountdown() {
    if (countdownInterval) clearInterval(countdownInterval);
    countdownInterval = setInterval(updateDynamicData, 1000);
    updateDynamicData(); // Initial call
    DOMElements.countdown.style.display = 'flex';
    DOMElements.modeIndicator.style.display = 'inline-block';
}

// This function runs every second
function updateDynamicData() {
    updateClocks();
    const now = new Date();

    if (!sunsetTime || !sunriseTime) return;

    // Determine if it's day or night
    isNightMode = now < sunriseTime || now >= sunsetTime;
    
    // Countdown logic
    let targetTime, titleText, modeText, progressStart, progressEnd;
    if (now < sunriseTime) { // Before sunrise
        targetTime = sunriseTime;
        titleText = "Sunrise Countdown";
        modeText = "🌙 Night Mode";
        const midnight = new Date(now).setHours(0,0,0,0);
        progressStart = midnight;
        progressEnd = sunriseTime;
    } else if (now < sunsetTime) { // Daytime
        targetTime = sunsetTime;
        titleText = "Sunset Countdown";
        modeText = "☀️ Day Mode";
        progressStart = sunriseTime;
        progressEnd = sunsetTime;
    } else { // After sunset
        targetTime = nextSunriseTime;
        titleText = "Sunrise Countdown";
        modeText = "🌙 Night Mode";
        progressStart = sunsetTime;
        progressEnd = nextSunriseTime;
    }

    // Update countdown timer
    const diff = Math.max(0, targetTime - now);
    const totalSeconds = Math.floor(diff / 1000);
    DOMElements.hours.textContent = String(Math.floor(totalSeconds / 3600)).padStart(2, '0');
    DOMElements.minutes.textContent = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, '0');
    DOMElements.seconds.textContent = String(totalSeconds % 60).padStart(2, '0');

    // Update titles and indicators
    DOMElements.title.textContent = titleText;
    DOMElements.modeIndicator.textContent = modeText;
    updateTheme();

    // Update progress bar
    const totalDuration = progressEnd - progressStart;
    const currentProgress = now - progressStart;
    const percentage = Math.min(100, Math.max(0, (currentProgress / totalDuration) * 100));
    DOMElements.progressBar.style.width = `${percentage}%`;
    
    // Update live data (sun position, altitude, azimuth, etc.)
    updateLiveSunData(now, percentage);
    updateLiveMoonData(now);
}

function updateLiveSunData(now, percentage) {
    // Update sun visualization with arc position
    const container = document.querySelector('.sun-visual-container');
    const containerWidth = container.getBoundingClientRect().width - 20; // padding
    const containerHeight = container.getBoundingClientRect().height - 20;
    const radius = Math.min(containerWidth / 2, containerHeight);
    const angle = (percentage / 100) * Math.PI; // 0 to 180 degrees in radians
    const x = radius - Math.cos(angle) * radius;
    const y = radius - Math.sin(angle) * radius;
    DOMElements.sunIcon.style.left = `${x}px`;
    DOMElements.sunIcon.style.top = `${y}px`;

    DOMElements.sunPositionText.textContent = isNightMode ? "Sun is below the horizon" : `Day progress: ${percentage.toFixed(1)}%`;
    
    // Update daylight left
    if (!isNightMode && sunsetTime > now) {
        const daylightLeftMs = sunsetTime - now;
        const hours = Math.floor(daylightLeftMs / 3600000);
        const minutes = Math.round((daylightLeftMs % 3600000) / 60000);
        document.getElementById('daylight-left').textContent = `${hours}h ${minutes}m`;
    } else {
         document.getElementById('daylight-left').textContent = '0h 0m';
    }
    
    // Update real-time Altitude and Azimuth
    const sunPos = SunCalc.getPosition(now, userLocation.lat, userLocation.lng);
    const altitude = sunPos.altitude * 180 / Math.PI;
    const azimuth = (sunPos.azimuth * 180 / Math.PI + 180) % 360; // Convert to 0-360 degrees
    document.getElementById('sun-altitude').textContent = `${altitude.toFixed(2)}°`;
    document.getElementById('sun-azimuth').textContent = `${azimuth.toFixed(2)}°`;
}

function updateLiveMoonData(now) {
    // Similar to sun, but for moon
    const moonPos = SunCalc.getMoonPosition(now, userLocation.lat, userLocation.lng);
    const altitude = moonPos.altitude * 180 / Math.PI;
    const azimuth = (moonPos.azimuth * 180 / Math.PI + 180) % 360;
    DOMElements.moonAltitude.textContent = `${altitude.toFixed(2)}°`;
    DOMElements.moonAzimuth.textContent = `${azimuth.toFixed(2)}°`;

    // Moon position on arc (simplified, assuming similar day-like progress for visualization)
    let moonPercentage = 0;
    if (moonriseTime && moonsetTime && now >= moonriseTime && now <= moonsetTime) {
        const moonDuration = moonsetTime - moonriseTime;
        const moonProgress = now - moonriseTime;
        moonPercentage = (moonProgress / moonDuration) * 100;
    }
    const container = document.querySelector('#moon-position .sun-visual-container');
    const containerWidth = container.getBoundingClientRect().width - 20;
    const containerHeight = container.getBoundingClientRect().height - 20;
    const radius = Math.min(containerWidth / 2, containerHeight);
    const angle = (moonPercentage / 100) * Math.PI;
    const x = radius - Math.cos(angle) * radius;
    const y = radius - Math.sin(angle) * radius;
    DOMElements.moonIcon.style.left = `${x}px`;
    DOMElements.moonIcon.style.top = `${y}px`;

    DOMElements.moonPositionText.textContent = altitude > 0 ? `Moon progress: ${moonPercentage.toFixed(1)}%` : "Moon is below the horizon";
}

function updateTheme() {
    const isMoonMode = settings.theme === 'moon';
    const shouldBeNight = settings.theme === 'night' || (settings.theme === 'auto' && isNightMode);
    DOMElements.body.classList.toggle('night-mode', shouldBeNight && !isMoonMode);
    DOMElements.body.classList.toggle('moon-mode', isMoonMode);
    DOMElements.progressBar.classList.toggle('night', shouldBeNight);
}

// --- Location History ---
function saveToLocationHistory(location) {
    let history = JSON.parse(localStorage.getItem('locationHistory') || '[]');
    const existingIndex = history.findIndex(item => item.lat === location.lat && item.lng === location.lng);
    if (existingIndex !== -1) history.splice(existingIndex, 1);
    history.unshift({ name: location.name, lat: location.lat, lng: location.lng, timestamp: new Date().toISOString() });
    localStorage.setItem('locationHistory', JSON.stringify(history.slice(0, 10)));
}

function loadLocationHistory() {
    const history = JSON.parse(localStorage.getItem('locationHistory') || '[]');
    const historyList = document.getElementById('history-list');
    if (history.length === 0) {
        historyList.innerHTML = '<p>No location history yet.</p>';
    } else {
        historyList.innerHTML = history.map(item => `
            <div class="history-item">
                <div>${item.name} (${new Date(item.timestamp).toLocaleDateString()})</div>
                <button class="btn btn-secondary" onclick="loadLocationFromHistory(${item.lat}, ${item.lng}, '${item.name}')">Load</button>
            </div>`).join('');
    }
}

window.loadLocationFromHistory = (lat, lng, name) => { // Make it globally accessible from HTML
    userLocation = { lat, lng, name };
    calculateAndDisplaySolarData(lat, lng, name);
    showNotification(`Location changed to ${name}`);
}

// --- Settings ---
function loadSettings() {
    const savedSettings = localStorage.getItem('solarTrackerSettings');
    if (savedSettings) {
        settings = { ...settings, ...JSON.parse(savedSettings) };
    }
    // Update UI
    document.getElementById('time-format').value = settings.timeFormat;
    document.getElementById('theme-selector').value = settings.theme;
    document.getElementById('notifications').checked = settings.notifications;
}

function saveSettings() {
    settings.timeFormat = document.getElementById('time-format').value;
    settings.theme = document.getElementById('theme-selector').value;
    settings.notifications = document.getElementById('notifications').checked;
    localStorage.setItem('solarTrackerSettings', JSON.stringify(settings));
    showNotification('Settings saved!');
    updateTheme(); // Immediately apply theme change
}

// --- Reset App ---
function resetApp() {
    localStorage.clear();
    settings = {
        timeFormat: '12',
        theme: 'auto',
        notifications: false
    };
    loadSettings();
    initializeWithLocation();
    showNotification('App reset to defaults');
}

// --- Location Search using Nominatim API ---
async function searchLocation(query) {
    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`);
        const data = await response.json();
        if (data && data[0]) {
            const { lat, lon, display_name } = data[0];
            DOMElements.locationLatInput.value = parseFloat(lat);
            DOMElements.locationLngInput.value = parseFloat(lon);
            DOMElements.locationNameInput.value = display_name;
            showNotification(`Found: ${display_name}`);
        } else {
            showNotification('Location not found.');
        }
    } catch (error) {
        console.error('Search Error:', error);
        showNotification('Error searching location.');
    }
}

// --- UI Interactions ---
function setupEventListeners() {
    document.getElementById('refresh-btn').addEventListener('click', () => {
        if (userLocation) {
            calculateAndDisplaySolarData(userLocation.lat, userLocation.lng, userLocation.name);
        } else {
            initializeWithLocation();
        }
    });
    document.getElementById('location-btn').addEventListener('click', () => DOMElements.locationModal.style.display = 'flex');
    document.getElementById('modal-cancel').addEventListener('click', () => DOMElements.locationModal.style.display = 'none');
    document.getElementById('modal-save').addEventListener('click', () => {
        const lat = parseFloat(DOMElements.locationLatInput.value);
        const lng = parseFloat(DOMElements.locationLngInput.value);
        const name = DOMElements.locationNameInput.value.trim() || 'Custom Location';
        if (!isNaN(lat) && !isNaN(lng)) {
            userLocation = { lat, lng, name };
            saveToLocationHistory(userLocation);
            calculateAndDisplaySolarData(lat, lng, name);
            DOMElements.locationModal.style.display = 'none';
            showNotification(`Location set to ${name}`);
        } else {
            showNotification('Invalid coordinates.', 3000);
        }
    });
    document.getElementById('search-location-btn').addEventListener('click', () => {
        const query = DOMElements.locationSearchInput.value.trim();
        if (query) searchLocation(query);
    });
    document.getElementById('reset-btn').addEventListener('click', resetApp);
    document.getElementById('save-settings').addEventListener('click', saveSettings);
    
    // Tab switching
    document.querySelectorAll('.tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelector('.tab.active').classList.remove('active');
            document.querySelector('.tab-content.active').classList.remove('active');
            tab.classList.add('active');
            document.getElementById(`${tab.dataset.tab}-tab`).classList.add('active');
            if (tab.dataset.tab === 'history') loadLocationHistory();
            if (tab.dataset.tab === 'moon') document.getElementById('moon-position').style.display = 'block';
        });
    });
}

// App Initialization
function init() {
    loadSettings();
    setupEventListeners();
    setInterval(updateClocks, 1000);
    initializeWithLocation();
}

window.addEventListener('load', init);

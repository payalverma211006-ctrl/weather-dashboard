/* ─── Weather App — vanilla JS ────────────────────────────────── */

/* WMO Weather Interpretation Codes → label + emoji */
const WMO = {
  0:  { label: 'Clear sky',           icon: '☀️',  bg: 'sunny'     },
  1:  { label: 'Mainly clear',        icon: '🌤️',  bg: 'clear-day' },
  2:  { label: 'Partly cloudy',       icon: '⛅',  bg: 'clear-day' },
  3:  { label: 'Overcast',            icon: '☁️',  bg: 'cloudy'    },
  45: { label: 'Fog',                 icon: '🌫️',  bg: 'foggy'     },
  48: { label: 'Depositing rime fog', icon: '🌫️',  bg: 'foggy'     },
  51: { label: 'Light drizzle',       icon: '🌦️',  bg: 'rainy'     },
  53: { label: 'Moderate drizzle',    icon: '🌦️',  bg: 'rainy'     },
  55: { label: 'Dense drizzle',       icon: '🌧️',  bg: 'rainy'     },
  61: { label: 'Slight rain',         icon: '🌧️',  bg: 'rainy'     },
  63: { label: 'Moderate rain',       icon: '🌧️',  bg: 'rainy'     },
  65: { label: 'Heavy rain',          icon: '🌧️',  bg: 'rainy'     },
  66: { label: 'Light freezing rain', icon: '🌨️',  bg: 'snowy'     },
  67: { label: 'Heavy freezing rain', icon: '🌨️',  bg: 'snowy'     },
  71: { label: 'Slight snow',         icon: '🌨️',  bg: 'snowy'     },
  73: { label: 'Moderate snow',       icon: '❄️',  bg: 'snowy'     },
  75: { label: 'Heavy snow',          icon: '❄️',  bg: 'snowy'     },
  77: { label: 'Snow grains',         icon: '🌨️',  bg: 'snowy'     },
  80: { label: 'Slight rain showers', icon: '🌦️',  bg: 'rainy'     },
  81: { label: 'Moderate showers',    icon: '🌧️',  bg: 'rainy'     },
  82: { label: 'Violent showers',     icon: '🌧️',  bg: 'rainy'     },
  85: { label: 'Slight snow showers', icon: '🌨️',  bg: 'snowy'     },
  86: { label: 'Heavy snow showers',  icon: '❄️',  bg: 'snowy'     },
  95: { label: 'Thunderstorm',        icon: '⛈️',  bg: 'stormy'    },
  96: { label: 'Thunderstorm w/ hail',icon: '⛈️',  bg: 'stormy'    },
  99: { label: 'Severe thunderstorm', icon: '🌩️',  bg: 'stormy'    },
};

function wmo(code, isDay = true) {
  const w = WMO[code] ?? { label: 'Unknown', icon: '🌡️', bg: 'cloudy' };
  if (!isDay && (code === 0 || code === 1)) {
    return { label: 'Clear night', icon: '🌙', bg: 'night' };
  }
  if (!isDay && code === 2) return { ...w, icon: '🌃', bg: 'night' };
  return w;
}

/* ─── State ───────────────────────────────────────────────────── */
let state = {
  unit: 'C',          // 'C' | 'F'
  lastData: null,     // raw API response
  lastGeo: null,      // { name, country, lat, lon }
  debounceTimer: null,
};

/* ─── DOM refs ────────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);
const bgLayer       = $('bgLayer');
const searchForm    = $('searchForm');
const cityInput     = $('cityInput');
const suggestions   = $('suggestions');
const stateLoading  = $('stateLoading');
const stateError    = $('stateError');
const stateEmpty    = $('stateEmpty');
const weatherContent= $('weatherContent');
const errorMsg      = $('errorMsg');
const retryBtn      = $('retryBtn');
const btnC          = $('btnC');
const btnF          = $('btnF');

/* ─── Helpers ────────────────────────────────────────────────── */
function toF(c) { return Math.round(c * 9/5 + 32); }
function tempStr(c) {
  const val = state.unit === 'C' ? Math.round(c) : toF(c);
  return `${val}°`;
}

function showState(which) {
  stateLoading.hidden  = (which !== 'loading');
  stateError.hidden    = (which !== 'error');
  stateEmpty.hidden    = (which !== 'empty');
  weatherContent.hidden= (which !== 'weather');
}

function setBackground(bgClass) {
  bgLayer.className = `bg-layer ${bgClass}`;
}

function formatDate(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}
function formatDay(dateStr) {
  const d = new Date(dateStr + 'T00:00:00');
  const today = new Date();
  const tomorrow = new Date(today); tomorrow.setDate(today.getDate() + 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}
function formatHour(isoTime) {
  const d = new Date(isoTime);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });
}

/* ─── Render weather ─────────────────────────────────────────── */
function renderWeather() {
  const { data, geo } = state.lastData;
  const c = data.current;
  const d = data.daily;
  const h = data.hourly;

  // Background & icon
  const weatherInfo = wmo(c.weather_code, c.is_day === 1);
  setBackground(weatherInfo.bg);

  // Location + date
  $('locationName').textContent = `${geo.name}${geo.country ? ', ' + geo.country : ''}`;
  $('currentDate').textContent = formatDate(d.time[0]);

  // Current conditions
  $('currentIcon').textContent = weatherInfo.icon;
  $('currentTemp').textContent = tempStr(c.temperature_2m);
  $('currentDesc').textContent = weatherInfo.label;
  $('currentFeels').textContent = `Feels like ${tempStr(c.apparent_temperature)}`;

  // Stats
  $('statHumidity').textContent   = `${c.relative_humidity_2m}%`;
  $('statWind').textContent        = `${Math.round(c.wind_speed_10m)} km/h`;
  $('statUV').textContent          = data.daily.uv_index_max[0]?.toFixed(1) ?? '—';
  $('statPressure').textContent    = `${Math.round(c.surface_pressure)} hPa`;
  $('statVisibility').textContent  = `${(c.visibility / 1000).toFixed(1)} km`;
  $('statPrecip').textContent      = `${c.precipitation ?? 0} mm`;

  // Hourly (next 24 h)
  renderHourly(h, c.is_day);

  // 7-day forecast
  renderForecast(d);

  showState('weather');
}

function renderHourly(h, currentIsDay) {
  const now = new Date();
  const container = $('hourlyScroll');
  container.innerHTML = '';

  // find current hour index
  let nowIdx = 0;
  for (let i = 0; i < h.time.length; i++) {
    if (new Date(h.time[i]) <= now) nowIdx = i;
  }

  // show from nowIdx → nowIdx + 24
  const start = nowIdx;
  const end = Math.min(start + 24, h.time.length);

  for (let i = start; i < end; i++) {
    const t = new Date(h.time[i]);
    const isNow = (i === nowIdx);
    const hour = t.getHours();
    const isDay = hour >= 6 && hour < 20;
    const info = wmo(h.weather_code[i], isDay);
    const precip = h.precipitation_probability[i] ?? 0;

    const div = document.createElement('div');
    div.className = `hourly-item${isNow ? ' now' : ''}`;
    div.innerHTML = `
      <span class="hourly-time">${isNow ? 'Now' : formatHour(h.time[i])}</span>
      <span class="hourly-icon">${info.icon}</span>
      <span class="hourly-temp">${tempStr(h.temperature_2m[i])}</span>
      ${precip > 10 ? `<span class="hourly-precip">${precip}%</span>` : ''}
    `;
    container.appendChild(div);
  }

  // scroll to start
  container.scrollLeft = 0;
}

function renderForecast(d) {
  const container = $('forecastGrid');
  container.innerHTML = '';

  const allTemps = [...d.temperature_2m_max, ...d.temperature_2m_min];
  const globalMin = Math.min(...allTemps);
  const globalMax = Math.max(...allTemps);
  const range = globalMax - globalMin || 1;

  for (let i = 0; i < d.time.length; i++) {
    const info = wmo(d.weather_code[i], true);
    const tMax = d.temperature_2m_max[i];
    const tMin = d.temperature_2m_min[i];
    const barLeft = ((tMin - globalMin) / range) * 100;
    const barWidth = ((tMax - tMin) / range) * 100;
    const isToday = (i === 0);

    const item = document.createElement('div');
    item.className = `forecast-item${isToday ? ' today' : ''}`;
    item.innerHTML = `
      <span class="forecast-day">${formatDay(d.time[i])}</span>
      <div class="forecast-cond">
        <span class="forecast-icon">${info.icon}</span>
        <span class="forecast-desc">${info.label}</span>
      </div>
      <div class="forecast-bar-wrap">
        <span class="forecast-temp-min">${tempStr(tMin)}</span>
        <div class="forecast-bar">
          <div class="forecast-bar-fill" style="margin-left:${barLeft}%;width:${barWidth}%"></div>
        </div>
      </div>
      <span class="forecast-temp-max">${tempStr(tMax)}</span>
    `;
    container.appendChild(item);
  }
}

/* ─── API calls ──────────────────────────────────────────────── */
async function geocode(query) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Geocoding request failed');
  const json = await res.json();
  return json.results ?? [];
}

async function fetchWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: [
      'temperature_2m','apparent_temperature','relative_humidity_2m',
      'weather_code','wind_speed_10m','surface_pressure',
      'visibility','precipitation','is_day',
    ].join(','),
    hourly: [
      'temperature_2m','weather_code','precipitation_probability',
    ].join(','),
    daily: [
      'weather_code','temperature_2m_max','temperature_2m_min','uv_index_max',
    ].join(','),
    timezone: 'auto',
    forecast_days: 7,
  });
  const url = `https://api.open-meteo.com/v1/forecast?${params}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Weather request failed');
  return res.json();
}

/* ─── Load city ───────────────────────────────────────────────── */
async function loadCity(geo) {
  showState('loading');
  suggestions.innerHTML = '';
  cityInput.value = `${geo.name}${geo.country ? ', ' + geo.country : ''}`;

  try {
    const data = await fetchWeather(geo.latitude, geo.longitude);
    state.lastData = { data, geo };
    renderWeather();
  } catch (err) {
    console.error(err);
    errorMsg.textContent = 'Could not load weather data. Please try again.';
    showState('error');
  }
}

/* ─── Suggestions ────────────────────────────────────────────── */
async function showSuggestions(query) {
  if (query.length < 2) { suggestions.innerHTML = ''; return; }
  try {
    const results = await geocode(query);
    suggestions.innerHTML = '';
    results.forEach(r => {
      const li = document.createElement('li');
      li.className = 'suggestion-item';
      li.innerHTML = `
        <span>🌍</span>
        <span class="sug-name">${r.name}</span>
        <span class="sug-country">${[r.admin1, r.country].filter(Boolean).join(', ')}</span>
      `;
      li.addEventListener('click', () => {
        loadCity({
          name: r.name,
          country: r.country ?? '',
          latitude: r.latitude,
          longitude: r.longitude,
        });
      });
      suggestions.appendChild(li);
    });
  } catch {
    suggestions.innerHTML = '';
  }
}

/* ─── Events ─────────────────────────────────────────────────── */
cityInput.addEventListener('input', () => {
  clearTimeout(state.debounceTimer);
  state.debounceTimer = setTimeout(() => showSuggestions(cityInput.value.trim()), 280);
});

cityInput.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { suggestions.innerHTML = ''; cityInput.blur(); }
});

document.addEventListener('click', (e) => {
  if (!searchForm.contains(e.target)) suggestions.innerHTML = '';
});

searchForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const q = cityInput.value.trim();
  if (!q) return;
  suggestions.innerHTML = '';
  showState('loading');
  try {
    const results = await geocode(q);
    if (!results.length) {
      errorMsg.textContent = `No city found for "${q}". Try a different spelling.`;
      showState('error');
      return;
    }
    const r = results[0];
    loadCity({
      name: r.name,
      country: r.country ?? '',
      latitude: r.latitude,
      longitude: r.longitude,
    });
  } catch {
    errorMsg.textContent = 'Search failed. Check your connection and try again.';
    showState('error');
  }
});

retryBtn.addEventListener('click', () => {
  if (state.lastData) {
    renderWeather();
  } else {
    showState('empty');
    cityInput.focus();
  }
});

btnC.addEventListener('click', () => {
  if (state.unit === 'C') return;
  state.unit = 'C';
  btnC.classList.add('active');
  btnF.classList.remove('active');
  if (state.lastData) renderWeather();
});
btnF.addEventListener('click', () => {
  if (state.unit === 'F') return;
  state.unit = 'F';
  btnF.classList.add('active');
  btnC.classList.remove('active');
  if (state.lastData) renderWeather();
});

/* ─── Auto-detect location on load ──────────────────────────── */
function tryGeolocation() {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition(async (pos) => {
    const { latitude, longitude } = pos.coords;
    showState('loading');
    try {
      // reverse geocode via Open-Meteo nominatim
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`,
        { headers: { 'Accept-Language': 'en' } }
      );
      const info = await res.json();
      const city = info.address.city || info.address.town || info.address.village || info.address.county || 'Your Location';
      const country = info.address.country ?? '';
      loadCity({ name: city, country, latitude, longitude });
    } catch {
      showState('empty');
    }
  }, () => {
    // User denied — stay on empty state
    showState('empty');
  });
}

/* ─── Init ───────────────────────────────────────────────────── */
showState('empty');
tryGeolocation();

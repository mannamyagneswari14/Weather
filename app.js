/**
 * Climora Weather OS - App Logic Controller
 * Core JS handling API calls, Canvas particle engine, Leaflet Maps, and glassmorphic UI updates.
 */

// Global State
const state = {
  selectedCity: {
    name: "Hyderabad",
    lat: 17.3850,
    lon: 78.4867,
    country: "India"
  },
  tempUnit: "C",
  theme: "dark",
  weatherData: null,
  favorites: [],
  searchHistory: [],
  currentView: "dashboard",
  autoRefreshInterval: null,
  radarMap: null,
  radarLayer: null,
  quickMap: null
};

// WMO Weather Code Mapper & SVG Asset Generator
const WeatherCodeMap = {
  0: { label: "Clear sky", category: "sunny", icon: "sun" },
  1: { label: "Mainly clear", category: "sunny", icon: "sun-cloud" },
  2: { label: "Partly cloudy", category: "cloudy", icon: "sun-cloud" },
  3: { label: "Overcast", category: "cloudy", icon: "cloud" },
  45: { label: "Foggy", category: "foggy", icon: "fog" },
  48: { label: "Rime fog", category: "foggy", icon: "fog" },
  51: { label: "Light drizzle", category: "rainy", icon: "rain-light" },
  53: { label: "Moderate drizzle", category: "rainy", icon: "rain-light" },
  55: { label: "Dense drizzle", category: "rainy", icon: "rain-light" },
  61: { label: "Slight rain", category: "rainy", icon: "rain" },
  63: { label: "Moderate rain", category: "rainy", icon: "rain" },
  65: { label: "Heavy rain", category: "rainy", icon: "rain-heavy" },
  71: { label: "Slight snow", category: "snowy", icon: "snow" },
  73: { label: "Moderate snow", category: "snowy", icon: "snow" },
  75: { label: "Heavy snow", category: "snowy", icon: "snow-heavy" },
  77: { label: "Snow grains", category: "snowy", icon: "snow" },
  80: { label: "Slight showers", category: "rainy", icon: "rain" },
  81: { label: "Moderate showers", category: "rainy", icon: "rain" },
  82: { label: "Violent showers", category: "rainy", icon: "rain-heavy" },
  85: { label: "Slight snow showers", category: "snowy", icon: "snow" },
  86: { label: "Heavy snow showers", category: "snowy", icon: "snow-heavy" },
  95: { label: "Thunderstorm", category: "stormy", icon: "thunderstorm" },
  96: { label: "Thunderstorm & hail", category: "stormy", icon: "thunderstorm" },
  99: { label: "Severe thunderstorm", category: "stormy", icon: "thunderstorm" }
};

// Get Descriptive category & icon string
function getWeatherMeta(code) {
  return WeatherCodeMap[code] || { label: "Unknown Conditions", category: "cloudy", icon: "cloud" };
}

// Generate animated SVG Weather Icons
function getAnimatedWeatherSVG(iconName) {
  const sunSvg = `<circle cx="50" cy="50" r="18" fill="url(#sun-glow)" stroke="#2EE6D6" stroke-width="1.5" style="transform-origin: 50px 50px; animation: logoRotate 12s linear infinite;" />`;
  const sunRays = `
    <g stroke="#5AC8FA" stroke-width="2.5" stroke-linecap="round" style="transform-origin: 50px 50px; animation: logoRotate 40s linear infinite;">
      <line x1="50" y1="12" x2="50" y2="18" />
      <line x1="50" y1="82" x2="50" y2="88" />
      <line x1="12" y1="50" x2="18" y2="50" />
      <line x1="82" y1="50" x2="88" y2="50" />
      <line x1="23" y1="23" x2="28" y2="28" />
      <line x1="72" y1="72" x2="77" y2="77" />
      <line x1="72" y1="23" x2="67" y2="28" />
      <line x1="23" y1="72" x2="28" y2="67" />
    </g>`;

  const cloudBack = `<path d="M 32 68 C 22 68, 16 60, 16 50 C 16 40, 24 34, 34 34 C 38 24, 48 18, 60 18 C 76 18, 86 28, 86 44 C 86 46, 86 48, 85 50 C 91 52, 94 58, 94 64 C 94 72, 88 78, 80 78 L 32 78 Z" fill="rgba(16, 43, 69, 0.4)" stroke="url(#c-grad)" stroke-width="2" stroke-linejoin="round" style="animation: logoFloat 4s ease-in-out infinite alternate;" />`;
  const cloudFront = `<path d="M 28 72 C 20 72, 14 65, 14 56 C 14 47, 21 40, 30 40 C 34 30, 44 24, 56 24 C 70 24, 80 34, 80 48 C 80 50, 80 52, 79 54 C 85 56, 88 61, 88 67 C 88 74, 82 80, 74 80 L 28 80 Z" fill="rgba(46, 230, 214, 0.1)" stroke="#2EE6D6" stroke-width="2.5" stroke-linejoin="round" style="animation: logoFloat 5s ease-in-out infinite alternate; animation-delay: -1s;" />`;

  const rainDrops = `
    <g stroke="#5AC8FA" stroke-width="2.5" stroke-linecap="round" style="animation: logoFloat 3s linear infinite;">
      <line x1="30" y1="84" x2="27" y2="92" style="animation: rainDrop 1.2s linear infinite;" />
      <line x1="48" y1="86" x2="45" y2="94" style="animation: rainDrop 1.2s linear infinite; animation-delay: 0.3s;" />
      <line x1="66" y1="84" x2="63" y2="92" style="animation: rainDrop 1.2s linear infinite; animation-delay: 0.6s;" />
    </g>`;

  const snowFlakes = `
    <g fill="#F5F7FA" style="animation: logoFloat 4s linear infinite;">
      <circle cx="30" cy="85" r="2.5" style="animation: snowFlake 2s linear infinite;" />
      <circle cx="48" cy="87" r="3" style="animation: snowFlake 2s linear infinite; animation-delay: 0.6s;" />
      <circle cx="66" cy="85" r="2.5" style="animation: snowFlake 2s linear infinite; animation-delay: 1.2s;" />
    </g>`;

  const lightningBolt = `
    <polygon points="46,75 58,75 50,90 60,90 42,106 48,93 40,93" fill="url(#sun-glow)" stroke="#2EE6D6" stroke-width="1.5" style="animation: lightningFlash 3s ease-in-out infinite;" />
  `;

  let innerHTML = "";

  switch (iconName) {
    case "sun":
      innerHTML = sunRays + sunSvg;
      break;
    case "sun-cloud":
      innerHTML = `
        <g transform="scale(0.8) translate(10, 10)">
          ${sunRays}
          ${sunSvg}
        </g>
        ${cloudFront}
      `;
      break;
    case "cloud":
      innerHTML = cloudBack + cloudFront;
      break;
    case "fog":
      innerHTML = `
        ${cloudFront}
        <g stroke="rgba(90, 200, 250, 0.7)" stroke-width="2" stroke-linecap="round">
          <line x1="20" y1="86" x2="80" y2="86" style="animation: logoWindDash 4s ease-in-out infinite alternate;" />
          <line x1="25" y1="92" x2="75" y2="92" style="animation: logoWindDash 4s ease-in-out infinite alternate; animation-delay: -1s;" />
        </g>
      `;
      break;
    case "rain-light":
      innerHTML = `
        ${cloudFront}
        <g stroke="#5AC8FA" stroke-width="2" stroke-linecap="round">
          <line x1="35" y1="84" x2="33" y2="90" style="animation: rainDrop 1.5s linear infinite;" />
          <line x1="55" y1="84" x2="53" y2="90" style="animation: rainDrop 1.5s linear infinite; animation-delay: 0.7s;" />
        </g>
      `;
      break;
    case "rain":
      innerHTML = cloudBack + cloudFront + rainDrops;
      break;
    case "rain-heavy":
      innerHTML = `
        ${cloudBack}
        ${cloudFront}
        ${rainDrops}
        <g stroke="#2EE6D6" stroke-width="2.5" stroke-linecap="round">
          <line x1="38" y1="84" x2="35" y2="93" style="animation: rainDrop 0.9s linear infinite; animation-delay: 0.2s;" />
          <line x1="58" y1="84" x2="55" y2="93" style="animation: rainDrop 0.9s linear infinite; animation-delay: 0.5s;" />
        </g>
      `;
      break;
    case "snow":
      innerHTML = cloudFront + snowFlakes;
      break;
    case "snow-heavy":
      innerHTML = cloudBack + cloudFront + snowFlakes + `
        <g fill="#5AC8FA">
          <circle cx="38" cy="85" r="2" style="animation: snowFlake 1.5s linear infinite; animation-delay: 0.3s;" />
          <circle cx="58" cy="85" r="2" style="animation: snowFlake 1.5s linear infinite; animation-delay: 0.9s;" />
        </g>
      `;
      break;
    case "thunderstorm":
      innerHTML = cloudBack + cloudFront + lightningBolt;
      break;
    default:
      innerHTML = cloudBack + cloudFront;
  }

  return `
    <svg viewBox="0 0 100 100" class="climora-logo-svg" style="width: 100%; height: 100%;">
      <defs>
        <linearGradient id="sun-glow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#2EE6D6"/>
          <stop offset="100%" stop-color="#5AC8FA"/>
        </linearGradient>
        <linearGradient id="c-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#5AC8FA"/>
          <stop offset="100%" stop-color="#2EE6D6"/>
        </linearGradient>
      </defs>
      <style>
        @keyframes rainDrop {
          0% { transform: translateY(0) scaleY(1); opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { transform: translateY(12px) scaleY(0.7); opacity: 0; }
        }
        @keyframes snowFlake {
          0% { transform: translate(0, 0); opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { transform: translate(6px, 15px); opacity: 0; }
        }
        @keyframes lightningFlash {
          0%, 90%, 94%, 98%, 100% { opacity: 0.2; }
          92%, 96% { opacity: 1; filter: drop-shadow(0 0 8px #2EE6D6); }
        }
      </style>
      ${innerHTML}
    </svg>
  `;
}


// HTML5 Canvas Weather Effect System
class ClimoraCanvasEffect {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext("2d");
    this.particles = [];
    this.animationId = null;
    this.currentMode = "sunny"; // sunny, cloudy, rainy, snowy, stormy, foggy, night
    this.width = 0;
    this.height = 0;

    this.init();
    window.addEventListener("resize", () => this.resize());
  }

  init() {
    this.resize();
    this.loop();
  }

  resize() {
    this.width = this.canvas.width = window.innerWidth;
    this.height = this.canvas.height = window.innerHeight;
    this.createParticles();
  }

  setMode(mode) {
    if (this.currentMode === mode) return;
    this.currentMode = mode;
    this.createParticles();
  }

  createParticles() {
    this.particles = [];
    let count = 0;

    switch (this.currentMode) {
      case "rainy":
        count = Math.min(120, Math.floor((this.width * this.height) / 10000));
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: Math.random() * this.width,
            y: Math.random() * this.height,
            length: Math.random() * 20 + 15,
            speed: Math.random() * 8 + 12,
            opacity: Math.random() * 0.3 + 0.1
          });
        }
        break;

      case "snowy":
        count = Math.min(80, Math.floor((this.width * this.height) / 15000));
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: Math.random() * this.width,
            y: Math.random() * this.height,
            r: Math.random() * 3 + 1,
            density: Math.random() * 1.5,
            speed: Math.random() * 1 + 0.8,
            swingSpeed: Math.random() * 0.02 + 0.005,
            swingAngle: Math.random() * 100,
            opacity: Math.random() * 0.5 + 0.2
          });
        }
        break;

      case "night":
        count = Math.min(100, Math.floor((this.width * this.height) / 12000));
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: Math.random() * this.width,
            y: Math.random() * this.height,
            size: Math.random() * 1.2 + 0.4,
            blinkSpeed: Math.random() * 0.03 + 0.008,
            opacity: Math.random(),
            opacityDir: Math.random() > 0.5 ? 1 : -1
          });
        }
        // Add single shooting star tracker
        this.shootingStar = {
          x: 0, y: 0, dx: 0, dy: 0, len: 0, active: false, timer: Math.random() * 500 + 300
        };
        break;

      case "cloudy":
      case "foggy":
        count = this.currentMode === "foggy" ? 15 : 6;
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: Math.random() * (this.width + 400) - 200,
            y: Math.random() * this.height,
            r: Math.random() * 120 + 80,
            speed: Math.random() * 0.2 + 0.05,
            opacity: Math.random() * (this.currentMode === "foggy" ? 0.08 : 0.04) + 0.02
          });
        }
        break;

      case "sunny":
        // Floating ambient sun beams or warm particles
        count = 15;
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: Math.random() * this.width,
            y: Math.random() * this.height,
            r: Math.random() * 200 + 100,
            opacity: Math.random() * 0.03 + 0.01,
            pulseSpeed: Math.random() * 0.003 + 0.001,
            pulseAngle: Math.random() * Math.PI
          });
        }
        break;

      case "stormy":
        // Rain particles + thunderstorm flash controller
        count = Math.min(150, Math.floor((this.width * this.height) / 8000));
        for (let i = 0; i < count; i++) {
          this.particles.push({
            x: Math.random() * this.width,
            y: Math.random() * this.height,
            length: Math.random() * 25 + 20,
            speed: Math.random() * 12 + 15,
            opacity: Math.random() * 0.4 + 0.15
          });
        }
        this.flashTimer = Math.random() * 300 + 150;
        this.flashActive = 0; // opacity of flash
        break;
    }
  }

  loop() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    switch (this.currentMode) {
      case "rainy":
        this.drawRain();
        break;
      case "snowy":
        this.drawSnow();
        break;
      case "night":
        this.drawStars();
        break;
      case "cloudy":
      case "foggy":
        this.drawClouds();
        break;
      case "sunny":
        this.drawSunbeams();
        break;
      case "stormy":
        this.drawStorm();
        break;
    }

    this.animationId = requestAnimationFrame(() => this.loop());
  }

  drawRain() {
    this.ctx.strokeStyle = "rgba(90, 200, 250, 0.4)";
    this.ctx.lineWidth = 1.2;

    for (let p of this.particles) {
      this.ctx.beginPath();
      this.ctx.moveTo(p.x, p.y);
      this.ctx.lineTo(p.x - 3, p.y + p.length); // slightly diagonal rain
      this.ctx.stroke();

      p.x -= 1.5;
      p.y += p.speed;

      if (p.y > this.height) {
        p.y = -20;
        p.x = Math.random() * this.width;
      }
    }
  }

  drawSnow() {
    this.ctx.fillStyle = "rgba(245, 247, 250, 0.7)";

    for (let p of this.particles) {
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      this.ctx.fill();

      p.swingAngle += p.swingSpeed;
      p.y += p.speed;
      p.x += Math.sin(p.swingAngle) * 0.6;

      if (p.y > this.height) {
        p.y = -10;
        p.x = Math.random() * this.width;
      }
    }
  }

  drawStars() {
    // Twinkling background stars
    for (let p of this.particles) {
      p.opacity += p.blinkSpeed * p.opacityDir;
      if (p.opacity >= 0.8) {
        p.opacity = 0.8;
        p.opacityDir = -1;
      } else if (p.opacity <= 0.1) {
        p.opacity = 0.1;
        p.opacityDir = 1;
      }

      this.ctx.fillStyle = `rgba(90, 200, 250, ${p.opacity})`;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // Process shooting star
    if (this.shootingStar) {
      if (this.shootingStar.active) {
        this.ctx.strokeStyle = "rgba(46, 230, 214, 0.6)";
        this.ctx.lineWidth = 1.5;
        this.ctx.beginPath();
        this.ctx.moveTo(this.shootingStar.x, this.shootingStar.y);
        this.ctx.lineTo(this.shootingStar.x - this.shootingStar.dx * 1.8, this.shootingStar.y - this.shootingStar.dy * 1.8);
        this.ctx.stroke();

        this.shootingStar.x += this.shootingStar.dx;
        this.shootingStar.y += this.shootingStar.dy;

        if (this.shootingStar.x < 0 || this.shootingStar.y > this.height) {
          this.shootingStar.active = false;
          this.shootingStar.timer = Math.random() * 400 + 400;
        }
      } else {
        this.shootingStar.timer--;
        if (this.shootingStar.timer <= 0) {
          this.shootingStar.x = Math.random() * this.width;
          this.shootingStar.y = Math.random() * (this.height / 2);
          this.shootingStar.dx = -(Math.random() * 8 + 12);
          this.shootingStar.dy = Math.random() * 6 + 8;
          this.shootingStar.active = true;
        }
      }
    }
  }

  drawClouds() {
    this.ctx.fillStyle = "rgba(90, 200, 250, 0.25)";
    for (let p of this.particles) {
      let grad = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      grad.addColorStop(0, `rgba(16, 43, 69, ${p.opacity})`);
      grad.addColorStop(1, "rgba(16, 43, 69, 0)");
      this.ctx.fillStyle = grad;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      this.ctx.fill();

      p.x += p.speed;
      if (p.x - p.r > this.width) {
        p.x = -p.r;
        p.y = Math.random() * this.height;
      }
    }
  }

  drawSunbeams() {
    for (let p of this.particles) {
      p.pulseAngle += p.pulseSpeed;
      let alpha = p.opacity + Math.sin(p.pulseAngle) * 0.008;

      let grad = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      grad.addColorStop(0, `rgba(46, 230, 214, ${alpha})`);
      grad.addColorStop(1, "rgba(46, 230, 214, 0)");

      this.ctx.fillStyle = grad;
      this.ctx.beginPath();
      this.ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      this.ctx.fill();
    }
  }

  drawStorm() {
    // 1. Draw lightning flash overlay
    if (this.flashActive > 0) {
      this.ctx.fillStyle = `rgba(46, 230, 214, ${this.flashActive})`;
      this.ctx.fillRect(0, 0, this.width, this.height);
      this.flashActive -= 0.08; // fade out flash quickly
    } else {
      this.flashTimer--;
      if (this.flashTimer <= 0) {
        this.flashActive = Math.random() * 0.25 + 0.15;
        this.flashTimer = Math.random() * 250 + 150;
      }
    }

    // 2. Draw fast stormy rain
    this.ctx.strokeStyle = "rgba(46, 230, 214, 0.4)";
    this.ctx.lineWidth = 1.5;

    for (let p of this.particles) {
      this.ctx.beginPath();
      this.ctx.moveTo(p.x, p.y);
      this.ctx.lineTo(p.x - 5, p.y + p.length);
      this.ctx.stroke();

      p.x -= 2.5;
      p.y += p.speed;

      if (p.y > this.height) {
        p.y = -20;
        p.x = Math.random() * this.width;
      }
    }
  }
}


// API Manager Module
const APIManager = {
  // Geocode Search City
  async searchCity(name) {
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=10&language=en&format=json`;
      const response = await fetch(url);
      if (!response.ok) throw new Error("Search request failed");
      const data = await response.json();
      return data.results || [];
    } catch (e) {
      console.error(e);
      return [];
    }
  },

  // Fetch forecast and air quality parallelly
  async getTelemetry(lat, lon) {
    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,wind_speed_10m,wind_direction_10m&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,apparent_temperature,precipitation_probability,precipitation,rain,showers,snowfall,snow_depth,weather_code,pressure_msl,cloud_cover,visibility,wind_speed_10m,wind_direction_10m,uv_index,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,sunrise,sunset,uv_index_max,precipitation_sum,rain_sum,showers_sum,snowfall_sum,precipitation_probability_max,wind_speed_10m_max&timezone=auto`;
    const aqUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=european_aqi,us_aqi,pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone`;

    try {
      const [forecastRes, aqRes] = await Promise.all([
        fetch(forecastUrl),
        fetch(aqUrl)
      ]);

      if (!forecastRes.ok || !aqRes.ok) throw new Error("Telemetry fetch failed");

      const forecastData = await forecastRes.json();
      const aqData = await aqRes.json();

      return {
        forecast: forecastData,
        airQuality: aqData
      };
    } catch (e) {
      console.error("Telemetry failed: ", e);
      throw e;
    }
  }
};

// Toast Notifications System
function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;

  let icon = "fa-circle-check";
  if (type === "error") icon = "fa-circle-xmark";
  if (type === "info") icon = "fa-circle-info";

  toast.innerHTML = `
    <i class="fa-solid ${icon}"></i>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  // Slide out after 3.5 seconds
  setTimeout(() => {
    toast.classList.add("removing");
    toast.addEventListener("transitionend", () => {
      toast.remove();
    });
  }, 3500);
}

// Format Direction angles
function getWindDirection(deg) {
  const directions = ["North", "North-East", "East", "South-East", "South", "South-West", "West", "North-West"];
  const idx = Math.round(deg / 45) % 8;
  const arrows = ["↓", "↙", "←", "↖", "↑", "↗", "→", "↘"]; // pointing matching wind flow direction
  return `${arrows[idx]} ${directions[idx]}`;
}


// Map Controller (Leaflet Map Setup)
const MapController = {
  initRadarMap() {
    if (state.radarMap) return;

    // Create map centered on active city
    state.radarMap = L.map('map', {
      center: [state.selectedCity.lat, state.selectedCity.lon],
      zoom: 9,
      zoomControl: true,
      attributionControl: false
    });

    // Premium Dark OSM tile layout
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19
    }).addTo(state.radarMap);

    this.updateRadarLayer("temp");
  },

  initQuickMap() {
    if (state.quickMap) {
      state.quickMap.setView([state.selectedCity.lat, state.selectedCity.lon], 9);
      return;
    }

    state.quickMap = L.map('quick-map', {
      center: [state.selectedCity.lat, state.selectedCity.lon],
      zoom: 8,
      zoomControl: false,
      attributionControl: false,
      dragging: false,
      touchZoom: false,
      scrollWheelZoom: false,
      doubleClickZoom: false
    });

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png').addTo(state.quickMap);
    this.updateQuickMarker();
  },

  updateQuickMarker() {
    if (!state.quickMap) return;
    // Clear old layers
    state.quickMap.eachLayer((layer) => {
      if (layer instanceof L.Marker) {
        state.quickMap.removeLayer(layer);
      }
    });

    // Add pulsing teal dot
    const customIcon = L.divIcon({
      className: 'pulsing-map-dot',
      html: `<div style="width: 14px; height: 14px; background: #2EE6D6; border-radius:50%; box-shadow: 0 0 12px #2EE6D6; animation: logoFloat 2s ease-in-out infinite;"></div>`,
      iconSize: [14, 14]
    });

    L.marker([state.selectedCity.lat, state.selectedCity.lon], { icon: customIcon }).addTo(state.quickMap);
  },

  updateRadarLayer(layerType) {
    if (!state.radarMap) return;

    if (state.radarLayer) {
      state.radarMap.removeLayer(state.radarLayer);
    }

    // Set map overlays based on selection (OSM weather layers or open-meteo tiles)
    // Note: We use public openweather maps or open-meteo weather overlays
    let url = "";

    if (layerType === "temp") {
      url = "https://tile.openweathermap.org/map/temp_new/{z}/{x}/{y}.png?appid=886705b4c1182eb1c69f28eb8c520e20"; // fallback appid or public layer
    } else if (layerType === "rain") {
      // RainViewer radar overlay provides free layers
      url = "https://tile.openweathermap.org/map/precipitation_new/{z}/{x}/{y}.png?appid=886705b4c1182eb1c69f28eb8c520e20";
    } else if (layerType === "wind") {
      url = "https://tile.openweathermap.org/map/wind_new/{z}/{x}/{y}.png?appid=886705b4c1182eb1c69f28eb8c520e20";
    } else if (layerType === "clouds") {
      url = "https://tile.openweathermap.org/map/clouds_new/{z}/{x}/{y}.png?appid=886705b4c1182eb1c69f28eb8c520e20";
    }

    state.radarLayer = L.tileLayer(url, {
      opacity: 0.65,
      maxZoom: 18
    });

    state.radarLayer.addTo(state.radarMap);
  },

  recenter() {
    if (state.radarMap) {
      state.radarMap.setView([state.selectedCity.lat, state.selectedCity.lon], 9);
      this.updateRadarLayer(document.querySelector(".map-layer-btn.active")?.dataset.mapLayer || "temp");
    }
    if (state.quickMap) {
      state.quickMap.setView([state.selectedCity.lat, state.selectedCity.lon], 8);
      this.updateQuickMarker();
    }
  }
};


// UI Controller Module
const UIController = {
  // Convert Celsius to Fahrenheit
  toF(c) {
    return Math.round((c * 9 / 5) + 32);
  },

  // Format Temperature output
  formatTemp(val) {
    const raw = Math.round(val);
    return state.tempUnit === "F" ? `${this.toF(raw)}°F` : `${raw}°C`;
  },

  formatRawTemp(val) {
    const raw = Math.round(val);
    return state.tempUnit === "F" ? this.toF(raw) : raw;
  },

  // Render whole UI
  render() {
    const telemetry = state.weatherData;
    if (!telemetry) return;

    this.renderHero(telemetry.forecast);
    this.renderHourly(telemetry.forecast);
    this.renderHighlights(telemetry);
    this.renderForecast(telemetry.forecast);
    this.renderAlerts(telemetry.forecast);
    this.renderFavorites();
    this.renderSearchHistory();
    this.updateBackgroundEffect(telemetry.forecast.current.weather_code, telemetry.forecast.current.is_day);
  },

  // Render current conditions inside Hero section
  renderHero(forecast) {
    const current = forecast.current;
    const meta = getWeatherMeta(current.weather_code);

    document.getElementById("hero-city").textContent = `${state.selectedCity.name}, ${state.selectedCity.country || ''}`;
    document.getElementById("hero-temp").textContent = this.formatRawTemp(current.temperature_2m);
    document.getElementById("hero-temp-unit").textContent = `°${state.tempUnit}`;
    document.getElementById("hero-condition-text").textContent = meta.label;
    document.getElementById("hero-feels-like").textContent = `Feels like ${this.formatTemp(current.apparent_temperature)}`;

    // Dynamic greeting based on time of day
    const hour = new Date().getHours();
    let greeting = "Good Night 🌙";
    if (hour >= 5 && hour < 12) greeting = "Good Morning ☀";
    else if (hour >= 12 && hour < 17) greeting = "Good Afternoon ⛅";
    else if (hour >= 17 && hour < 22) greeting = "Good Evening 🌇";
    document.getElementById("greeting-text").textContent = greeting;

    // Local time computation using timezone
    const localTimeStr = new Date().toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    document.getElementById("hero-local-time").textContent = `${localTimeStr} Local Time`;

    // SVG graphic animation
    const container = document.getElementById("hero-weather-icon");
    container.innerHTML = getAnimatedWeatherSVG(meta.icon);

    // Favorite Button Status
    const isFav = state.favorites.some(f => f.name.toLowerCase() === state.selectedCity.name.toLowerCase());
    const favBtn = document.getElementById("hero-favorite-btn");
    if (isFav) {
      favBtn.classList.add("is-favorite");
      favBtn.title = "Remove from Favorites";
    } else {
      favBtn.classList.remove("is-favorite");
      favBtn.title = "Save to Favorites";
    }
  },

  // Render Hourly slider cards
  renderHourly(forecast) {
    const hourlyContainer = document.getElementById("hourly-forecast");
    hourlyContainer.innerHTML = "";

    const now = new Date();
    const currentHour = now.getHours();

    // Render next 12 hours from current point
    for (let i = currentHour; i < currentHour + 12; i++) {
      const temp = forecast.hourly.temperature_2m[i];
      const code = forecast.hourly.weather_code[i];
      const pop = forecast.hourly.precipitation_probability[i];
      const wind = forecast.hourly.wind_speed_10m[i];
      const isDay = forecast.hourly.is_day[i];
      const meta = getWeatherMeta(code);

      const card = document.createElement("div");
      card.className = "hourly-card";

      const hourVal = i % 24;
      const hourStr = `${hourVal.toString().padStart(2, '0')}:00`;

      card.innerHTML = `
        <div class="hourly-time">${hourStr}</div>
        <div class="hourly-icon">${getAnimatedWeatherSVG(meta.icon)}</div>
        <div class="hourly-temp">${this.formatTemp(temp)}</div>
        <div class="hourly-detail" style="font-size: 0.7rem; color: var(--text-muted);">
          <i class="fa-solid fa-wind" style="font-size: 0.65rem;"></i> ${Math.round(wind)}k/h
        </div>
        <div class="hourly-detail" style="margin-top: 2px;">
          <i class="fa-solid fa-droplet" style="font-size: 0.65rem;"></i> ${pop}%
        </div>
      `;
      hourlyContainer.appendChild(card);
    }

    // Render Today view detailed hourly progression
    const todayGrid = document.getElementById("today-hourly-grid");
    todayGrid.innerHTML = "";

    // We show 3-hourly entries (0:00, 3:00, 6:00, etc) for the current 24 hour span
    for (let i = 0; i < 24; i += 3) {
      const temp = forecast.hourly.temperature_2m[i];
      const code = forecast.hourly.weather_code[i];
      const pop = forecast.hourly.precipitation_probability[i];
      const humidity = forecast.hourly.relative_humidity_2m[i];
      const isDay = forecast.hourly.is_day[i];
      const meta = getWeatherMeta(code);

      const hourStr = `${i.toString().padStart(2, '0')}:00`;

      const detailedCard = document.createElement("div");
      detailedCard.className = "glass-card";
      detailedCard.style.padding = "18px";
      detailedCard.style.display = "flex";
      detailedCard.style.flexDirection = "column";
      detailedCard.style.alignItems = "center";
      detailedCard.style.textAlign = "center";

      detailedCard.innerHTML = `
        <h4 style="font-family: var(--font-display); font-size: 1rem; margin-bottom: 8px;">${hourStr}</h4>
        <div style="width: 50px; height: 50px; margin: 10px 0;">
          ${getAnimatedWeatherSVG(meta.icon)}
        </div>
        <div style="font-family: var(--font-display); font-size: 1.3rem; font-weight: 700; color: var(--accent-cyan);">${this.formatTemp(temp)}</div>
        <div style="font-size: 0.8rem; font-weight:500; margin: 4px 0;">${meta.label}</div>
        <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 8px; width: 100%; display:flex; justify-content:space-between;">
          <span>Rain: ${pop}%</span>
          <span>Humidity: ${humidity}%</span>
        </div>
      `;

      todayGrid.appendChild(detailedCard);
    }
  },

  // Render Detailed Highlights Grid
  renderHighlights(telemetry) {
    const current = telemetry.forecast.current;
    const hourly = telemetry.forecast.hourly;
    const aq = telemetry.airQuality.current;

    // Humidity
    document.getElementById("highlight-humidity").textContent = `${current.relative_humidity_2m}%`;
    document.getElementById("humidity-fill").style.width = `${current.relative_humidity_2m}%`;
    let humDesc = "Normal moisture level";
    if (current.relative_humidity_2m > 70) humDesc = "High damp conditions";
    else if (current.relative_humidity_2m < 30) humDesc = "Dry environment";
    document.getElementById("humidity-desc").textContent = humDesc;

    // Wind
    document.getElementById("highlight-wind").textContent = `${Math.round(current.wind_speed_10m)} km/h`;
    document.getElementById("highlight-wind-dir").innerHTML = `<i class="fa-solid fa-compass" style="transform: rotate(${current.wind_direction_10m}deg);"></i> ${getWindDirection(current.wind_direction_10m)}`;

    // AQI (US Index)
    document.getElementById("highlight-aqi").textContent = `${Math.round(aq.us_aqi)}`;
    document.getElementById("aqi-fill").style.width = `${Math.min(100, (aq.us_aqi / 300) * 100)}%`;
    let aqiLabel = "Good Air Level";
    if (aq.us_aqi > 150) aqiLabel = "Unhealthy Environment";
    else if (aq.us_aqi > 100) aqiLabel = "Sensitive Hazard Warning";
    else if (aq.us_aqi > 50) aqiLabel = "Moderate Pollutants";
    document.querySelector(".aqi-scale span:first-child").textContent = aqiLabel;

    // UV Index
    const uvVal = hourly.uv_index[new Date().getHours()] || 0;
    document.getElementById("highlight-uv").textContent = `${uvVal.toFixed(1)}`;
    document.getElementById("uv-fill").style.width = `${Math.min(100, (uvVal / 11) * 100)}%`;
    let uvDesc = "Low UV radiation threat";
    if (uvVal > 7) uvDesc = "Very high sun danger! Wear SPF";
    else if (uvVal > 4) uvDesc = "Moderate solar exposure risk";
    document.getElementById("uv-desc").textContent = uvDesc;

    // Visibility
    const visVal = hourly.visibility[new Date().getHours()] / 1000 || 10; // convert to km
    document.getElementById("highlight-visibility").textContent = `${visVal.toFixed(1)} km`;
    let visDesc = "Excellent visual range";
    if (visVal < 5) visDesc = "Poor visual visibility! Drive safe";
    else if (visVal < 8) visDesc = "Moderate light haze";
    document.getElementById("highlight-visibility-desc").textContent = visDesc;

    // Pressure
    document.getElementById("highlight-pressure").textContent = `${Math.round(current.pressure_msl)} hPa`;

    // Dew Point
    const dewVal = hourly.dew_point_2m[new Date().getHours()] || 15;
    document.getElementById("highlight-dewpoint").textContent = this.formatTemp(dewVal);

    // Clouds
    document.getElementById("highlight-clouds").textContent = `${current.cloud_cover}%`;
    document.getElementById("clouds-fill").style.width = `${current.cloud_cover}%`;
  },

  // Render 7-Day weather forecasts
  renderForecast(forecast) {
    const listContainer = document.getElementById("seven-day-forecast");
    listContainer.innerHTML = "";

    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

    // Clean forecast views container too
    const detailedContainer = document.getElementById("forecast-detailed-container");
    detailedContainer.innerHTML = "";

    for (let i = 0; i < 7; i++) {
      const code = forecast.daily.weather_code[i];
      const maxTemp = forecast.daily.temperature_2m_max[i];
      const minTemp = forecast.daily.temperature_2m_min[i];
      const pop = forecast.daily.precipitation_probability_max[i];
      const meta = getWeatherMeta(code);

      // Get correct day string
      const dateVal = new Date(forecast.daily.time[i]);
      const dayName = i === 0 ? "Today" : days[dateVal.getDay()];

      // 1. Dashboard Row Item
      const row = document.createElement("div");
      row.className = "forecast-day-row";
      row.innerHTML = `
        <span class="day-name">${dayName}</span>
        <div class="day-icon">${getAnimatedWeatherSVG(meta.icon)}</div>
        <span class="day-condition">${meta.label}</span>
        <span class="day-rain"><i class="fa-solid fa-droplet" style="font-size:0.7rem;"></i> ${pop}%</span>
        <div class="day-temps">
          <span class="temp-max">${this.formatTemp(maxTemp)}</span>
          <span class="temp-min">${this.formatTemp(minTemp)}</span>
        </div>
      `;
      listContainer.appendChild(row);

      // 2. Full Forecast View Card details
      const detailedCard = document.createElement("div");
      detailedCard.className = "forecast-day-row";
      detailedCard.style.marginBottom = "14px";
      detailedCard.style.padding = "20px 24px";
      detailedCard.style.gridTemplateColumns = "1.5fr 1.2fr 2.5fr 1fr 1fr 1fr";

      const sunrise = new Date(forecast.daily.sunrise[i]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      const sunset = new Date(forecast.daily.sunset[i]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

      detailedCard.innerHTML = `
        <span class="day-name" style="font-size: 1.1rem; font-weight: 700;">${dayName}</span>
        <div class="day-icon" style="width: 44px; height: 44px;">${getAnimatedWeatherSVG(meta.icon)}</div>
        <div>
          <div style="font-weight:600; margin-bottom: 2px;">${meta.label}</div>
          <span style="font-size:0.75rem; color:var(--text-muted);">Prec: ${forecast.daily.precipitation_sum[i]}mm (${pop}%)</span>
        </div>
        <div style="text-align: center;">
          <span style="font-size:0.75rem; color:var(--text-muted); display:block;">Sunrise</span>
          <span style="font-size:0.9rem; font-weight:600; color:var(--accent-cyan);"><i class="fa-solid fa-circle-chevron-up"></i> ${sunrise}</span>
        </div>
        <div style="text-align: center;">
          <span style="font-size:0.75rem; color:var(--text-muted); display:block;">Sunset</span>
          <span style="font-size:0.9rem; font-weight:600; color:var(--accent-blue);"><i class="fa-solid fa-circle-chevron-down"></i> ${sunset}</span>
        </div>
        <div class="day-temps" style="font-size: 1.1rem;">
          <span class="temp-max" style="color:var(--text-primary);">${this.formatTemp(maxTemp)}</span>
          <span class="temp-min">${this.formatTemp(minTemp)}</span>
        </div>
      `;
      detailedContainer.appendChild(detailedCard);
    }
  },

  // Parse meteorological parameters to trigger dynamic safety alerts
  renderAlerts(forecast) {
    const container = document.getElementById("alerts-list");
    container.innerHTML = "";

    const alerts = [];
    const current = forecast.current;

    // Alert logic evaluation
    if (current.wind_speed_10m > 30) {
      alerts.push({
        title: "High Wind Advisory",
        badge: "Severe",
        desc: `Observed winds reaching ${Math.round(current.wind_speed_10m)} km/h. Secure loose objects outdoors and navigate with caution.`,
        class: "alert-warning"
      });
    }

    if (current.temperature_2m > 36) {
      alerts.push({
        title: "Excessive Heatwave Warning",
        badge: "Critical",
        desc: `Dangerously high ambient temperatures of ${this.formatTemp(current.temperature_2m)} recorded. Limit strenuous activities, stay hydrated, and check on elderly neighbors.`,
        class: "alert-heavy-rain"
      });
    } else if (current.temperature_2m < -3) {
      alerts.push({
        title: "Winter Frost Warning",
        badge: "Moderate",
        desc: `Temperatures dipping to extreme lows (${this.formatTemp(current.temperature_2m)}). Protect sensitive outdoor vegetation and wrap water pipelines.`,
        class: "alert-heavy-rain"
      });
    }

    // Thunderstorm check (WMO codes 95, 96, 99)
    if ([95, 96, 99].includes(current.weather_code)) {
      alerts.push({
        title: "Active Thunderstorm Warning",
        badge: "Dangerous",
        desc: `Meteorological radars confirm lightning and heavy rain precipitation active. Seek indoor shelter immediately and avoid tall electric items.`,
        class: "alert-thunderstorm"
      });
    }

    // Heavy Precipitation sum
    if (forecast.daily.precipitation_sum[0] > 18) {
      alerts.push({
        title: "Flash Flood Watch",
        badge: "Warning",
        desc: `Atmospheric measurements predict extreme accumulation of water (${forecast.daily.precipitation_sum[0]}mm) today. Avoid driving through waterlogged channels.`,
        class: "alert-warning"
      });
    }

    const placeholder = document.getElementById("no-alerts-placeholder");

    if (alerts.length === 0) {
      placeholder.style.display = "block";
    } else {
      placeholder.style.display = "none";

      alerts.forEach(al => {
        const card = document.createElement("div");
        card.className = `glass-card alert-card ${al.class}`;
        card.innerHTML = `
          <div class="alert-header">
            <div class="alert-title">
              <i class="fa-solid fa-triangle-exclamation" style="color: var(--accent-blue);"></i>
              <span>${al.title}</span>
            </div>
            <span class="alert-badge">${al.badge}</span>
          </div>
          <div class="alert-desc">${al.desc}</div>
        `;
        container.appendChild(card);
      });

      // Update sidebar nav badge alert indicator if active views
      const alertsNav = document.querySelector("[data-view=alerts]");
      if (alertsNav) {
        alertsNav.innerHTML = `<i class="fa-solid fa-triangle-exclamation" style="color: var(--accent-cyan);"></i> <span>Alerts (${alerts.length})</span>`;
      }
    }
  },

  // Render Favorite saved cards
  renderFavorites() {
    const fullGrid = document.getElementById("favorites-full-grid");
    const widgetGrid = document.getElementById("favorites-widget-grid");
    const dashFavCard = document.getElementById("dashboard-favorites-card");
    const noFavPlaceholder = document.getElementById("no-favorites-placeholder");

    fullGrid.innerHTML = "";
    widgetGrid.innerHTML = "";

    if (state.favorites.length === 0) {
      dashFavCard.style.display = "none";
      if (noFavPlaceholder) noFavPlaceholder.style.display = "block";
      return;
    }

    dashFavCard.style.display = "block";
    if (noFavPlaceholder) noFavPlaceholder.style.display = "none";

    state.favorites.forEach(fav => {
      // 1. Dashboard mini widget
      const widget = document.createElement("div");
      widget.className = "fav-widget-card";
      widget.onclick = () => loadLocation(fav.name, fav.lat, fav.lon, fav.country);
      widget.innerHTML = `
        <div class="fav-widget-name">${fav.name}</div>
        <div class="fav-widget-temp">${fav.lastTemp || '--'}</div>
        <div class="fav-widget-condition">${fav.lastCondition || 'Telemetry'}</div>
      `;
      widgetGrid.appendChild(widget);

      // 2. Favorites full tab cards
      const favCard = document.createElement("div");
      favCard.className = "glass-card";
      favCard.style.display = "flex";
      favCard.style.flexDirection = "column";
      favCard.style.justifyContent = "space-between";
      favCard.style.height = "180px";
      favCard.style.cursor = "pointer";

      favCard.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:flex-start;" onclick="loadLocation('${fav.name}', ${fav.lat}, ${fav.lon}, '${fav.country}')">
          <div>
            <h3 style="font-family: var(--font-display); font-size:1.4rem; margin-bottom: 2px;">${fav.name}</h3>
            <span style="font-size:0.75rem; color:var(--text-muted);">${fav.country}</span>
          </div>
          <div style="font-family: var(--font-display); font-size: 2rem; font-weight:800; color: var(--accent-cyan);">${fav.lastTemp || '--'}</div>
        </div>
        
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:20px;">
          <span style="font-size:0.9rem; font-weight:600; color: var(--text-secondary);"><i class="fa-solid fa-cloud-sun"></i> ${fav.lastCondition || 'Atmosphere'}</span>
          <button class="settings-btn settings-btn-danger" style="padding:6px 12px; font-size:0.75rem;" onclick="removeFavorite('${fav.name}', event)">Delete</button>
        </div>
      `;
      fullGrid.appendChild(favCard);
    });
  },

  // Render Search suggestions dropdown list
  renderSuggestions(suggestions) {
    const box = document.getElementById("suggestions-box");
    box.innerHTML = "";

    if (suggestions.length === 0) {
      box.style.display = "none";
      return;
    }

    box.style.display = "block";
    suggestions.forEach(item => {
      const row = document.createElement("div");
      row.className = "suggestion-item";
      const regionStr = item.admin1 ? `, ${item.admin1}` : "";

      row.innerHTML = `
        <i class="fa-solid fa-location-dot" style="color: var(--accent-cyan);"></i>
        <div>
          <span style="font-weight: 600; color: var(--text-primary);">${item.name}</span>
          <span style="font-size: 0.75rem; color: var(--text-muted);">${regionStr}, ${item.country}</span>
        </div>
      `;

      row.onclick = () => {
        box.style.display = "none";
        document.getElementById("search-input").value = "";
        loadLocation(item.name, item.latitude, item.longitude, item.country);
      };

      box.appendChild(row);
    });
  },

  // Render search history tags
  renderSearchHistory() {
    const container = document.getElementById("history-container");
    const dashHistoryCard = document.getElementById("dashboard-history-card");

    container.innerHTML = "";

    if (state.searchHistory.length === 0) {
      dashHistoryCard.style.display = "none";
      return;
    }

    dashHistoryCard.style.display = "block";

    state.searchHistory.forEach(city => {
      const tag = document.createElement("div");
      tag.className = "history-tag";
      tag.innerHTML = `
        <i class="fa-solid fa-clock-rotate-left"></i>
        <span>${city}</span>
      `;
      tag.onclick = () => {
        // Find matching history coordinate lookup if possible or search again
        // For simplicity, search the text query
        triggerSearch(city);
      };
      container.appendChild(tag);
    });
  },

  // Switch backgrounds according to WMO condition category
  updateBackgroundEffect(weatherCode, isDay) {
    const meta = getWeatherMeta(weatherCode);
    let mode = meta.category;

    if (!isDay && mode === "sunny") {
      mode = "night";
    }

    // Pass visual changes to canvas loop particles
    if (window.climoraCanvas) {
      window.climoraCanvas.setMode(mode);
    }

    // Seamless backdrop gradient transition
    let startG = "#071A2E";
    let endG = "#102B45";

    if (state.theme === "dark") {
      switch (mode) {
        case "sunny":
          startG = "#0a2640"; // warm sunrise / sunset tint
          endG = "#071A2E";
          break;
        case "rainy":
        case "stormy":
          startG = "#04101e";
          endG = "#081d33";
          break;
        case "snowy":
          startG = "#0d2642";
          endG = "#133559";
          break;
        case "foggy":
          startG = "#0c1f32";
          endG = "#172b40";
          break;
        case "night":
          startG = "#030e1c";
          endG = "#091a2b";
          break;
      }
    } else {
      // Light Theme gradients
      switch (mode) {
        case "sunny":
          startG = "#E1EEFA";
          endG = "#FFF8EA";
          break;
        case "rainy":
        case "stormy":
          startG = "#D3E0EC";
          endG = "#BACBDB";
          break;
        case "snowy":
          startG = "#EAF2FA";
          endG = "#D2E1F0";
          break;
        default:
          startG = "#E6F0FA";
          endG = "#C8DBEE";
      }
    }

    document.body.style.background = `linear-gradient(135deg, ${startG}, ${endG})`;
  }
};


// Storage manager logic
const StorageManager = {
  save() {
    localStorage.setItem("climora_favorites", JSON.stringify(state.favorites));
    localStorage.setItem("climora_history", JSON.stringify(state.searchHistory));
    localStorage.setItem("climora_theme", state.theme);
    localStorage.setItem("climora_unit", state.tempUnit);
    localStorage.setItem("climora_last_city", JSON.stringify(state.selectedCity));
  },

  load() {
    const favs = localStorage.getItem("climora_favorites");
    if (favs) state.favorites = JSON.parse(favs);

    const hist = localStorage.getItem("climora_history");
    if (hist) state.searchHistory = JSON.parse(hist);

    const th = localStorage.getItem("climora_theme");
    if (th) state.theme = th;

    const un = localStorage.getItem("climora_unit");
    if (un) state.tempUnit = un;

    const lastCity = localStorage.getItem("climora_last_city");
    if (lastCity) state.selectedCity = JSON.parse(lastCity);
  }
};


// Core Location Loading Pipeline
async function loadLocation(name, lat, lon, country = "") {
  document.getElementById("loading-screen").style.opacity = "1";
  document.getElementById("loading-screen").style.pointerEvents = "auto";

  try {
    const data = await APIManager.getTelemetry(lat, lon);

    state.selectedCity = { name, lat, lon, country };
    state.weatherData = data;

    // Add to search query history if not existing
    if (!state.searchHistory.includes(name)) {
      state.searchHistory.unshift(name);
      if (state.searchHistory.length > 10) state.searchHistory.pop();
    }

    // Update lastTemp in Favorites if it is a favorite
    const favIdx = state.favorites.findIndex(f => f.name.toLowerCase() === name.toLowerCase());
    if (favIdx !== -1) {
      state.favorites[favIdx].lastTemp = UIController.formatTemp(data.forecast.current.temperature_2m);
      state.favorites[favIdx].lastCondition = getWeatherMeta(data.forecast.current.weather_code).label;
    }

    // Save storage
    StorageManager.save();

    // Render and setup Maps
    UIController.render();
    MapController.recenter();

    showToast(`Weather Updated: ${name}`, "success");
  } catch (err) {
    showToast("Error updating weather telemetry data.", "error");
    console.error(err);
  } finally {
    // Hide loader
    setTimeout(() => {
      document.getElementById("loading-screen").style.opacity = "0";
      document.getElementById("loading-screen").style.pointerEvents = "none";
    }, 400);
  }
}

// Add favorite helper
function addCurrentToFavorites() {
  const isFav = state.favorites.some(f => f.name.toLowerCase() === state.selectedCity.name.toLowerCase());

  if (isFav) {
    // Remove
    state.favorites = state.favorites.filter(f => f.name.toLowerCase() !== state.selectedCity.name.toLowerCase());
    showToast("Removed from Favorites", "info");
  } else {
    // Save
    const rawTemp = state.weatherData ? state.weatherData.forecast.current.temperature_2m : 0;
    const weatherCode = state.weatherData ? state.weatherData.forecast.current.weather_code : 0;

    state.favorites.push({
      name: state.selectedCity.name,
      lat: state.selectedCity.lat,
      lon: state.selectedCity.lon,
      country: state.selectedCity.country,
      lastTemp: UIController.formatTemp(rawTemp),
      lastCondition: getWeatherMeta(weatherCode).label
    });
    showToast("Added to Favorites", "success");
  }

  StorageManager.save();
  UIController.render();
}

function removeFavorite(name, e) {
  if (e) e.stopPropagation();
  state.favorites = state.favorites.filter(f => f.name.toLowerCase() !== name.toLowerCase());
  showToast("Removed from Favorites", "info");
  StorageManager.save();
  UIController.render();
}

// Trigger raw string search query
async function triggerSearch(query) {
  if (!query) return;
  const results = await APIManager.searchCity(query);
  if (results && results.length > 0) {
    const best = results[0];
    loadLocation(best.name, best.latitude, best.longitude, best.country);
  } else {
    showToast("City Not Found", "error");
  }
}

// Request geolocation and load weather for user's location, with optional fallback
async function requestUserLocation(fallbackToHyderabad = false) {
  if (!navigator.geolocation) {
    const errorMsg = "Geolocation is not supported by your browser.";
    if (fallbackToHyderabad) {
      showToast(`${errorMsg} Falling back to Hyderabad, India.`, "error");
      await loadLocation("Hyderabad", 17.3850, 78.4867, "India");
    } else {
      showToast(errorMsg, "error");
    }
    return;
  }

  showToast("Locating weather telemetry...", "info");

  navigator.geolocation.getCurrentPosition(
    async (pos) => {
      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;

      let cityName = "Current Location";
      let displayCountry = "";

      try {
        // Fetch reverse geocode from Nominatim first (free, open, doesn't require key, accepts zoom)
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}&zoom=10&accept-language=en`);
        if (response.ok) {
          const data = await response.json();
          const addr = data.address || {};

          // Get city / town / village
          cityName = addr.city || addr.town || addr.village || addr.suburb || addr.municipality || "Current Location";

          const stateName = addr.state || "";
          const countryName = addr.country || "";

          if (stateName && countryName) {
            displayCountry = `${stateName}, ${countryName}`;
          } else {
            displayCountry = countryName || stateName || "";
          }
        } else {
          throw new Error("Nominatim failed");
        }
      } catch (err) {
        console.warn("Reverse geocode search 1 failed, trying geocode.maps.co", err);
        try {
          const res = await fetch(`https://geocode.maps.co/reverse?lat=${lat}&lon=${lon}&api_key=67c87c02b3394625624734chmd3b028`);
          if (res.ok) {
            const data = await res.json();
            const addr = data.address || {};
            cityName = addr.city || addr.town || addr.village || "Current Location";
            displayCountry = addr.country || "";
          }
        } catch (e2) {
          console.error("All reverse geocoding attempts failed:", e2);
          cityName = "Detected Location";
          displayCountry = `${lat.toFixed(3)}, ${lon.toFixed(3)}`;
        }
      }

      await loadLocation(cityName, lat, lon, displayCountry);
    },
    async (err) => {
      let friendlyError = "Unable to retrieve your location.";
      if (err.code === err.PERMISSION_DENIED) {
        friendlyError = "Location access permission denied.";
      } else if (err.code === err.POSITION_UNAVAILABLE) {
        friendlyError = "Location information is unavailable.";
      } else if (err.code === err.TIMEOUT) {
        friendlyError = "Location request timed out.";
      }

      if (fallbackToHyderabad) {
        showToast(`${friendlyError} Falling back to Hyderabad, India.`, "error");
        await loadLocation("Hyderabad", 17.3850, 78.4867, "India");
      } else {
        showToast(friendlyError, "error");
      }
      console.error("Geolocation Error: ", err);
    },
    {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    }
  );
}


// Event Bindings and Setup routines
document.addEventListener("DOMContentLoaded", () => {
  // 1. Initialize ambient weather particles Canvas background
  window.climoraCanvas = new ClimoraCanvasEffect("weather-canvas");

  // 2. Load cached variables
  StorageManager.load();

  // 3. UI Styling states from cache
  document.documentElement.setAttribute("data-theme", state.theme);
  const themeToggleIcon = document.querySelector("#theme-toggle i");
  if (themeToggleIcon) {
    themeToggleIcon.className = state.theme === "dark" ? "fa-solid fa-moon" : "fa-solid fa-sun";
  }
  document.getElementById("settings-theme-btn").innerHTML = state.theme === "dark" ? `<i class="fa-solid fa-moon"></i> Dark Theme` : `<i class="fa-solid fa-sun"></i> Light Theme`;

  // Render unit selections
  document.querySelectorAll("[data-unit]").forEach(el => {
    if (el.dataset.unit === state.tempUnit) el.classList.add("active");
    else el.classList.remove("active");
  });

  // 4. Set Navigation Click Listeners
  document.querySelectorAll(".nav-item").forEach(item => {
    item.addEventListener("click", (e) => {
      e.preventDefault();

      const nextView = item.dataset.view;
      if (!nextView) return;

      // Toggle sidebar active highlights
      document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
      item.classList.add("active");

      // Toggle View DOM Panels
      document.querySelectorAll(".view").forEach(v => v.classList.remove("active-view"));
      const viewDom = document.getElementById(`view-${nextView}`);
      if (viewDom) viewDom.classList.add("active-view");

      state.currentView = nextView;

      // Close Sidebar on Mobile after click selection
      document.getElementById("sidebar").classList.remove("mobile-open");

      // Adjust Leaflet sizes if showing radar map tab
      if (nextView === "radar") {
        setTimeout(() => {
          MapController.initRadarMap();
          state.radarMap.invalidateSize();
        }, 100);
      }
    });
  });

  // 5. Setup Search Input Event hooks
  const searchInput = document.getElementById("search-input");
  let suggestTimeout = null;

  searchInput.addEventListener("input", () => {
    clearTimeout(suggestTimeout);
    const val = searchInput.value.trim();
    if (val.length < 2) {
      document.getElementById("suggestions-box").style.display = "none";
      return;
    }

    // Debounce geocoding suggestions to avoid API flooding
    suggestTimeout = setTimeout(async () => {
      const results = await APIManager.searchCity(val);
      UIController.renderSuggestions(results);
    }, 450);
  });

  // Hide suggestions when clicking outside
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".search-wrapper")) {
      document.getElementById("suggestions-box").style.display = "none";
    }
  });

  // Handle Search buttons
  document.getElementById("search-btn").addEventListener("click", () => {
    triggerSearch(searchInput.value.trim());
    searchInput.value = "";
  });

  searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      triggerSearch(searchInput.value.trim());
      searchInput.value = "";
    }
  });

  // 6. Current Geolocation API button
  document.getElementById("geolocation-btn").addEventListener("click", () => {
    requestUserLocation(false);
  });

  // 7. Favorite toggles
  document.getElementById("hero-favorite-btn").addEventListener("click", addCurrentToFavorites);

  // 8. Mobile responsive menu button
  document.getElementById("mobile-menu-toggle").addEventListener("click", (e) => {
    e.stopPropagation();
    document.getElementById("sidebar").classList.add("mobile-open");
  });

  document.addEventListener("click", (e) => {
    const sidebar = document.getElementById("sidebar");
    if (!e.target.closest("#sidebar") && !e.target.closest("#mobile-menu-toggle")) {
      sidebar.classList.remove("mobile-open");
    }
  });

  // 9. Unit conversion switches
  const toggleUnit = (unit) => {
    if (state.tempUnit === unit) return;
    state.tempUnit = unit;

    // Toggle active classes
    document.querySelectorAll("[data-unit]").forEach(el => {
      if (el.dataset.unit === unit) el.classList.add("active");
      else el.classList.remove("active");
    });

    StorageManager.save();
    UIController.render();
    showToast(`Scale Switched to °${unit}`, "info");
  };

  document.querySelectorAll("[data-unit]").forEach(btn => {
    btn.addEventListener("click", () => toggleUnit(btn.dataset.unit));
  });

  // 10. Theme switching hooks
  const toggleTheme = () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", state.theme);

    const themeIcon = document.querySelector("#theme-toggle i");
    if (themeIcon) {
      themeIcon.className = state.theme === "dark" ? "fa-solid fa-moon" : "fa-solid fa-sun";
    }

    document.getElementById("settings-theme-btn").innerHTML = state.theme === "dark" ? `<i class="fa-solid fa-moon"></i> Dark Theme` : `<i class="fa-solid fa-sun"></i> Light Theme`;

    StorageManager.save();
    UIController.render(); // update background canvas colors too
    showToast(`Visual Theme: ${state.theme.toUpperCase()}`, "info");
  };

  document.getElementById("theme-toggle").addEventListener("click", toggleTheme);
  document.getElementById("settings-theme-btn").addEventListener("click", toggleTheme);

  // 11. Settings Reset & Auto refresh buttons
  document.getElementById("settings-refresh-btn").addEventListener("click", () => {
    loadLocation(state.selectedCity.name, state.selectedCity.lat, state.selectedCity.lon, state.selectedCity.country);
  });

  document.getElementById("settings-clear-btn").addEventListener("click", () => {
    localStorage.removeItem("climora_favorites");
    localStorage.removeItem("climora_history");
    localStorage.removeItem("climora_last_city");

    state.favorites = [];
    state.searchHistory = [];
    state.selectedCity = { name: "Hyderabad", lat: 17.3850, lon: 78.4867, country: "India" };

    StorageManager.save();
    loadLocation(state.selectedCity.name, state.selectedCity.lat, state.selectedCity.lon, state.selectedCity.country);
    showToast("Application Memory Cleared!", "info");
  });

  // Sharing coordinates & atmospheric parameters
  document.getElementById("settings-share-btn").addEventListener("click", () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}?city=${encodeURIComponent(state.selectedCity.name)}&lat=${state.selectedCity.lat}&lon=${state.selectedCity.lon}`;

    navigator.clipboard.writeText(shareUrl).then(() => {
      showToast("Station link copied to clipboard!", "success");
    }).catch(() => {
      showToast("Clipboard write permission blocked.", "error");
    });
  });

  // 12. Radar Layer Selector binds
  document.querySelectorAll(".map-layer-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".map-layer-btn").forEach(el => el.classList.remove("active"));
      btn.classList.add("active");

      MapController.updateRadarLayer(btn.dataset.mapLayer);
      showToast(`Overlay Filter: ${btn.textContent.trim()}`, "info");
    });
  });

  // 13. System Clock Updater loop
  const updateClock = () => {
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    const dayStr = days[now.getDay()];
    const dateStr = `${dayStr}, ${months[now.getMonth()]} ${now.getDate()}`;

    const timeEl = document.getElementById("header-time");
    const dateEl = document.getElementById("header-date");
    if (timeEl) timeEl.textContent = timeStr;
    if (dateEl) dateEl.textContent = dateStr;
  };

  updateClock();
  setInterval(updateClock, 1000 * 30); // every 30s

  // 14. Query parameter check for shared links or current location detection
  const params = new URLSearchParams(window.location.search);
  const pCity = params.get("city");
  const pLat = parseFloat(params.get("lat"));
  const pLon = parseFloat(params.get("lon"));

  if (pCity && !isNaN(pLat) && !isNaN(pLon)) {
    loadLocation(pCity, pLat, pLon, "Shared Station");
  } else {
    // Request current geolocation on load, falling back to Hyderabad on error/denial
    requestUserLocation(true);
  }

  // 15. Initialise Dashboard Mini Radar
  setTimeout(() => {
    MapController.initQuickMap();
  }, 1000);

  // 16. Auto Refresh interval every 10 minutes
  state.autoRefreshInterval = setInterval(() => {
    loadLocation(state.selectedCity.name, state.selectedCity.lat, state.selectedCity.lon, state.selectedCity.country);
  }, 1000 * 60 * 10); // 10 mins
});

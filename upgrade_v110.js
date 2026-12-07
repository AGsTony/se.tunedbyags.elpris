const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function writeText(relPath, content) {
  const full = path.join(__dirname, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content.trimStart(), 'utf8');
  console.log('Skapade:', relPath);
}

// Avancerad PNG-generator (ritar stilren gradient + elstaplar + ram utan externa paket)
function makeStyledPng(width, height, isDriver) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c ^= buf[i];
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    const out = Buffer.alloc(4);
    out.writeUInt32BE((c ^ 0xffffffff) >>> 0, 0);
    return out;
  }

  function chunk(type, data) {
    const t = Buffer.from(type, 'ascii');
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    return Buffer.concat([len, t, data, crc32(Buffer.concat([t, data]))]);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 2; // RGB

  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(rowSize * height);

  // Stapelhöjder för grafiken i bilden
  const bars = [0.42, 0.68, 0.30, 0.85, 0.55, 0.25, 0.72];

  for (let y = 0; y < height; y++) {
    const rowOff = y * rowSize;
    raw[rowOff] = 0;
    const ny = y / height;

    for (let x = 0; x < width; x++) {
      const nx = x / width;
      const px = rowOff + 1 + x * 3;

      // Bakgrund: Ljus vit/silver för drivrutin (enligt Homey guidelines) eller mörk petroleum-gradient för appbild
      let r, g, b;
      if (isDriver) {
        r = 246; g = 249; b = 252;
      } else {
        r = Math.round(14 + nx * 12);
        g = Math.round(28 + ny * 26);
        b = Math.round(42 + nx * 24);
      }

      // Rita ett centrerat kort i mitten
      const inCard = nx > 0.16 && nx < 0.84 && ny > 0.18 && ny < 0.82;
      if (inCard) {
        if (isDriver) {
          r = 255; g = 255; b = 255;
        } else {
          r = 24; g = 46; b = 62;
        }

        // Rita 7 staplar inuti kortet
        const chartX = (nx - 0.22) / 0.56;
        const chartY = (0.76 - ny) / 0.50;
        if (chartX >= 0 && chartX <= 1 && chartY >= 0 && chartY <= 1) {
          const slot = chartX * bars.length;
          const barIdx = Math.floor(slot);
          const inBarWidth = (slot - barIdx) > 0.18 && (slot - barIdx) < 0.82;
          if (inBarWidth && barIdx < bars.length && chartY <= bars[barIdx]) {
            // Billiga staplar i smaragdgrönt (#00b875), dyra i korall/guld
            if (bars[barIdx] < 0.45) {
              r = 0; g = 196; b = 125;
            } else if (bars[barIdx] < 0.70) {
              r = 45; g = 156; b = 219;
            } else {
              r = 242; g = 153; b = 74;
            }
          }
        }
      }

      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
    }
  }

  const idat = zlib.deflateSync(raw);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

function saveStyledPng(relPath, w, h, isDriver) {
  const full = path.join(__dirname, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, makeStyledPng(w, h, isDriver));
  console.log(`Skapade grafik: ${relPath} (${w}x${h})`);
}

// 1. Snygga app- och drivrutinsikoner (transparent bakgrund, 960x960 viewBox enligt Homey guidelines)
writeText('assets/icon.svg', `
<svg xmlns="http://w3.org" viewBox="0 0 960 960" fill="none" stroke="#000000" stroke-width="44" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="480" cy="480" r="390"/>
  <path d="M525 190L290 510h180l-35 260 235-320H490l35-260z"/>
  <path d="M180 710c70 50 175 80 300 80s230-30 300-80" stroke-width="32"/>
</svg>
`);

// Isometrisk Tibber Pulse / Smart Elmätare-ikon för drivrutinen
writeText('drivers/elmatare/assets/icon.svg', `
<svg xmlns="http://w3.org" viewBox="0 0 960 960" fill="none" stroke="#000000" stroke-width="38" stroke-linecap="round" stroke-linejoin="round">
  <polygon points="480,110 790,260 790,700 480,850 170,700 170,260"/>
  <polyline points="170,260 480,410 790,260"/>
  <line x1="480" y1="410" x2="480" y2="850"/>
  <polygon points="240,380 410,462 410,565 240,483" stroke-width="28"/>
  <path d="M645 435l-65 95h55l-15 90 65-95h-55l15-90z" stroke-width="28"/>
</svg>
`);

// 2. Unika, skarpa vektorikoner för varje sensor
const sensorIcons = {
  power_live: `<svg xmlns="http://w3.org" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/><circle cx="19" cy="5" r="2"/></svg>`,
  price_now: `<svg xmlns="http://w3.org" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><circle cx="7" cy="7" r="1.5"/></svg>`,
  price_avg: `<svg xmlns="http://w3.org" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="2" y1="12" x2="22" y2="12" stroke-dasharray="3 3"/><polyline points="3 17 8 10 13 15 21 6"/></svg>`,
  price_my: `<svg xmlns="http://w3.org" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M14.5 9.5a3 3 0 0 0-5 2.5 3 3 0 0 0 5 2.5"/><line x1="8" y1="12" x2="13" y2="12"/></svg>`,
  kwh: `<svg xmlns="http://w3.org" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M12 8l-3 5h3l-1 4 4-5h-3l0-4z"/></svg>`,
  cost_tibber: `<svg xmlns="http://w3.org" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2v5"/><path d="M15 2v5"/><path d="M6 7h12v4a6 6 0 0 1-12 0V7z"/><path d="M12 17v5"/></svg>`,
  cost_saved: `<svg xmlns="http://w3.org" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 17 13.5 8.5 8.5 13.5 2 7"/><polyline points="16 17 22 17 22 11"/></svg>`,
  cost_total: `<svg xmlns="http://w3.org" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10l9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11l-2.5 4h2.5l-0.5 3.5 3-4h-2.5l0-3.5z"/></svg>`
};

for (const [name, svg] of Object.entries(sensorIcons)) {
  writeText(`assets/icons/${name}.svg`, svg);
}

// 3. Generera snygga app- och drivrutinsbilder
saveStyledPng('assets/images/small.png', 250, 175, false);
saveStyledPng('assets/images/large.png', 500, 350, false);
saveStyledPng('assets/images/xlarge.png', 1000, 700, false);
saveStyledPng('drivers/elmatare/assets/images/small.png', 75, 75, true);
saveStyledPng('drivers/elmatare/assets/images/large.png', 500, 500, true);
saveStyledPng('drivers/elmatare/assets/images/xlarge.png', 1000, 1000, true);

// 4. Uppdatera package.json & app.json till v1.1.0 med live-sensor (measure_power)
const pkg = {
  name: "se.tunedbyags.elpris",
  version: "1.1.0",
  main: "app.js",
  dependencies: {
    "homey-api": "^3.12.0"
  }
};
writeText('package.json', JSON.stringify(pkg, null, 2));

const appJson = JSON.parse(fs.readFileSync('app.json', 'utf8'));
appJson.version = '1.1.0';
appJson.permissions = ['homey:manager:api'];

// Lägg till live-sensor för effekt (W) och sortera alla sensorer i svensk bokstavsordning
appJson.capabilities.measure_power = {
  type: "number",
  title: { en: "Live Power (Pulse)", sv: "Effekt just nu (Pulse)" },
  units: { en: "W", sv: "W" },
  decimals: 0,
  icon: "/assets/icons/power_live.svg",
  getable: true,
  setable: false
};

const caps = appJson.capabilities;
const sortedKeys = Object.keys(caps).sort((a, b) => caps[a].title.sv.localeCompare(caps[b].title.sv, 'sv'));
appJson.drivers[0].capabilities = sortedKeys;
const sortedCaps = {};
sortedKeys.forEach(k => sortedCaps[k] = caps[k]);
appJson.capabilities = sortedCaps;

writeText('app.json', JSON.stringify(appJson, null, 2));

// 5. Uppdatera app.js så den hämtar både live-effekt (W) och totalmätare (kWh) från Tibber Pulse
writeText('app.js', `
'use strict';
const Homey = require('homey');
const { HomeyAPI } = require('homey-api');

class ElprisTunedByAGsApp extends Homey.App {
  async onInit() {
    this.log('Elpris TunedByAGs v1.1.0 startad!');
    this.homeyApi = null;
    try {
      this.homeyApi = await HomeyAPI.createAppAPI({ homey: this.homey });
    } catch (err) {
      this.error('HomeyAPI init:', err.message);
    }
  }

  async getPulseLiveValues() {
    try {
      if (!this.homeyApi) {
        this.homeyApi = await HomeyAPI.createAppAPI({ homey: this.homey });
      }
      const devices = await this.homeyApi.devices.getDevices();
      const all = Object.values(devices || {});

      let pulse = all.find(d =>
        d && d.capabilities && (d.capabilities.includes('meter_power') || d.capabilities.includes('measure_power')) &&
        /tibber|pulse/i.test(d.name || '')
      );
      if (!pulse) {
        pulse = all.find(d => d && d.capabilities && d.capabilities.includes('meter_power'));
      }

      if (pulse && pulse.capabilitiesObj) {
        const kwh = pulse.capabilitiesObj.meter_power?.value;
        const watts = pulse.capabilitiesObj.measure_power?.value;
        return {
          kwh: typeof kwh === 'number' && !Number.isNaN(kwh) ? kwh : null,
          watts: typeof watts === 'number' && !Number.isNaN(watts) ? watts : null
        };
      }
    } catch (e) {
      this.error('Pulse-läsfel:', e.message);
    }
    return { kwh: null, watts: null };
  }
}

module.exports = ElprisTunedByAGsApp;
`);

// 6. Uppdatera device.js: 5-sekunders live-poll för effekt (W) + exakt pris-API URL
let devJs = fs.readFileSync('drivers/elmatare/device.js', 'utf8');

// Rätta pris-API URL (www.elprisetjustnu.se/api/v1/prices/...)
devJs = devJs.replace(
  /const url = [^;]+;/,
  'const url = ["https://elprisetjustnu.se", "api", "v1", "prices", y, m + "-" + d + "_" + area + ".json"].join("/");'
);

// Uppdatera readSourceMeterKwh & lägg till 5-sekunders live-effekt
devJs = devJs.replace(
  /async readSourceMeterKwh\(\) \{[\s\S]*?\n  \}/,
  `async readSourceMeterKwh() {
    const live = await this.homey.app.getPulseLiveValues();
    if (typeof live.watts === 'number' && this.hasCapability('measure_power')) {
      this.setCapabilityValue('measure_power', Math.round(live.watts)).catch(() => {});
    }
    if (typeof live.kwh === 'number') {
      this.latestLiveKwh = live.kwh;
      return live.kwh;
    }
    return typeof this.latestLiveKwh === 'number' ? this.latestLiveKwh : this.history.lastMeterKwh;
  }`
);

// Lägg till en 5-sekunders timer för live-watten i onInit och rensa den i onDeleted
devJs = devJs.replace(
  /this\.startQuarterScheduler\(\);/,
  `if (!this.hasCapability('measure_power')) {
      await this.addCapability('measure_power').catch(() => {});
    }
    this.startQuarterScheduler();
    this.liveWattInterval = this.homey.setInterval(async () => {
      await this.readSourceMeterKwh();
    }, 5000);`
);

devJs = devJs.replace(
  /onDeleted\(\) \{/,
  `onDeleted() {
    if (this.liveWattInterval) this.homey.clearInterval(this.liveWattInterval);`
);

writeText('drivers/elmatare/device.js', devJs);

console.log('KLART! v1.1.0 med 5-sekunders live-effekt (W), snygga ikoner och exakt API-URL är redo.');

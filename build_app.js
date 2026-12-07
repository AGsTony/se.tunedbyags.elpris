const fs = require('fs');
const path = require('path');

function writeFile(relPath, content) {
  const fullPath = path.join(__dirname, relPath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content.trimStart(), 'utf8');
  console.log('Skapade:', relPath);
}

// 1. package.json
writeFile('package.json', JSON.stringify({
  name: "se.tunedbyags.elpris",
  version: "1.0.0",
  main: "app.js",
  scripts: {
    build: "homey app build"
  }
}, null, 2));

// 2. app.json (SDK v3 - Elpris TunedByAGs)
const appJson = {
  id: "se.tunedbyags.elpris",
  version: "1.0.0",
  compatibility: ">=12.0.0",
  sdk: 3,
  platforms: ["local"],
  name: { en: "Elpris TunedByAGs", sv: "Elpris TunedByAGs" },
  description: {
    en: "Quarter-hour electricity cost tracker for Tibber & E.ON",
    sv: "Kvartspris- och kostnadskalkylator för Tibber och E.ON"
  },
  category: ["energy"],
  permissions: ["homey:manager:api"],
  author: { name: "TunedByAGs" },
  drivers: [
    {
      id: "elmatare",
      name: { en: "Elpris TunedByAGs Meter", sv: "Elpris TunedByAGs (Elmätare)" },
      class: "sensor",
      capabilities: [
        "measure_price_now",
        "measure_price_avg_day",
        "measure_price_my_day",
        "measure_price_my_month",
        "measure_price_my_year",
        "meter_kwh_day",
        "meter_kwh_month",
        "meter_kwh_year",
        "meter_cost_tibber_day",
        "meter_cost_tibber_month",
        "meter_cost_tibber_year",
        "meter_cost_saved_day",
        "meter_cost_saved_month",
        "meter_cost_saved_year",
        "meter_cost_total_day",
        "meter_cost_total_month",
        "meter_cost_total_year"
      ],
      pair: [
        { id: "select_meter" }
      ],
      settings: [
        {
          type: "group",
          label: { sv: "Elområde & Moms" },
          children: [
            {
              id: "price_area",
              type: "dropdown",
              label: { sv: "Elprisområde" },
              value: "SE3",
              values: [
                { id: "SE1", label: { sv: "SE1 (Luleå)" } },
                { id: "SE2", label: { sv: "SE2 (Sundsvall)" } },
                { id: "SE3", label: { sv: "SE3 (Stockholm / Norrköping)" } },
                { id: "SE4", label: { sv: "SE4 (Malmö)" } }
              ]
            },
            {
              id: "vat_percent",
              type: "number",
              label: { sv: "Moms (%)" },
              value: 25,
              min: 0,
              max: 50
            }
          ]
        },
        {
          type: "group",
          label: { sv: "Elhandel: Tibber (anges EXKL. moms)" },
          children: [
            {
              id: "tibber_markup",
              type: "number",
              label: { sv: "Tibber fast påslag (öre/kWh exkl. moms)" },
              value: 6.00,
              step: 0.01
            },
            {
              id: "tibber_variable",
              type: "number",
              label: { sv: "Rörlig inköpskostnad/elcert (öre/kWh exkl. moms)" },
              value: 3.98,
              step: 0.01
            },
            {
              id: "tibber_monthly",
              type: "number",
              label: { sv: "Tibber månadsavgift (kr/mån exkl. moms)" },
              value: 39.20,
              step: 0.1
            }
          ]
        },
        {
          type: "group",
          label: { sv: "Elnät: E.ON & Energiskatt (anges EXKL. moms)" },
          children: [
            {
              id: "fuse_size",
              type: "dropdown",
              label: { sv: "Säkringsstorlek (fyller i standardavgift)" },
              value: "20A",
              values: [
                { id: "16A_LOW", label: { sv: "16A (Lägenhet / <=8000 kWh)" } },
                { id: "16A", label: { sv: "16A (Villa)" } },
                { id: "20A", label: { sv: "20A (Standard 668 kr exkl. moms)" } },
                { id: "25A", label: { sv: "25A" } },
                { id: "35A", label: { sv: "35A" } },
                { id: "50A", label: { sv: "50A" } },
                { id: "63A", label: { sv: "63A" } }
              ]
            },
            {
              id: "grid_monthly",
              type: "number",
              label: { sv: "Elnät abonnemang (kr/mån exkl. moms)" },
              value: 668.00,
              step: 1
            },
            {
              id: "grid_transfer",
              type: "number",
              label: { sv: "Elöverföringsavgift (öre/kWh exkl. moms)" },
              value: 25.84,
              step: 0.01
            },
            {
              id: "energy_tax",
              type: "number",
              label: { sv: "Energiskatt (öre/kWh exkl. moms)" },
              value: 36.00,
              step: 0.01
            }
          ]
        },
        {
          type: "group",
          label: { sv: "Startsaldo (valfritt vid installation mitt i månad/år)" },
          children: [
            {
              id: "offset_month_kwh",
              type: "number",
              label: { sv: "Redan förbrukat denna månad (kWh)" },
              value: 0,
              step: 0.1
            },
            {
              id: "offset_month_tibber_kr",
              type: "number",
              label: { sv: "Redan betalt Tibber denna månad (kr inkl. moms)" },
              value: 0,
              step: 0.1
            },
            {
              id: "offset_year_kwh",
              type: "number",
              label: { sv: "Redan förbrukat detta år (kWh)" },
              value: 0,
              step: 0.1
            },
            {
              id: "offset_year_tibber_kr",
              type: "number",
              label: { sv: "Redan betalt Tibber detta år (kr inkl. moms)" },
              value: 0,
              step: 0.1
            }
          ]
        }
      ]
    }
  ],
  capabilities: {
    measure_price_now: { type: "number", title: { sv: "Spotpris nu" }, units: { sv: "öre/kWh" }, decimals: 2, getable: true, setable: false },
    measure_price_avg_day: { type: "number", title: { sv: "Marknadens snitt idag" }, units: { sv: "öre/kWh" }, decimals: 2, getable: true, setable: false },
    measure_price_my_day: { type: "number", title: { sv: "Mitt snittpris idag" }, units: { sv: "öre/kWh" }, decimals: 2, getable: true, setable: false },
    measure_price_my_month: { type: "number", title: { sv: "Mitt snittpris månad" }, units: { sv: "öre/kWh" }, decimals: 2, getable: true, setable: false },
    measure_price_my_year: { type: "number", title: { sv: "Mitt snittpris år" }, units: { sv: "öre/kWh" }, decimals: 2, getable: true, setable: false },
    meter_kwh_day: { type: "number", title: { sv: "Förbrukning idag" }, units: { sv: "kWh" }, decimals: 2, getable: true, setable: false },
    meter_kwh_month: { type: "number", title: { sv: "Förbrukning månad" }, units: { sv: "kWh" }, decimals: 1, getable: true, setable: false },
    meter_kwh_year: { type: "number", title: { sv: "Förbrukning år" }, units: { sv: "kWh" }, decimals: 1, getable: true, setable: false },
    meter_cost_tibber_day: { type: "number", title: { sv: "Tibber idag" }, units: { sv: "kr" }, decimals: 2, getable: true, setable: false },
    meter_cost_tibber_month: { type: "number", title: { sv: "Tibber månad" }, units: { sv: "kr" }, decimals: 2, getable: true, setable: false },
    meter_cost_tibber_year: { type: "number", title: { sv: "Tibber år" }, units: { sv: "kr" }, decimals: 2, getable: true, setable: false },
    meter_cost_saved_day: { type: "number", title: { sv: "Besparing mot snitt idag" }, units: { sv: "kr" }, decimals: 2, getable: true, setable: false },
    meter_cost_saved_month: { type: "number", title: { sv: "Besparing mot snitt månad" }, units: { sv: "kr" }, decimals: 2, getable: true, setable: false },
    meter_cost_saved_year: { type: "number", title: { sv: "Besparing mot snitt år" }, units: { sv: "kr" }, decimals: 2, getable: true, setable: false },
    meter_cost_total_day: { type: "number", title: { sv: "Total inkl. E.ON idag" }, units: { sv: "kr" }, decimals: 2, getable: true, setable: false },
    meter_cost_total_month: { type: "number", title: { sv: "Total inkl. E.ON månad" }, units: { sv: "kr" }, decimals: 2, getable: true, setable: false },
    meter_cost_total_year: { type: "number", title: { sv: "Total inkl. E.ON år" }, units: { sv: "kr" }, decimals: 2, getable: true, setable: false }
  },
  flow: {
    triggers: [
      {
        id: "quarter_started",
        title: { sv: "Ny kvart har startat" },
        tokens: [
          { name: "spot_price", type: "number", title: { sv: "Spotpris nu (öre/kWh)" } },
          { name: "day_avg_price", type: "number", title: { sv: "Dagens snittpris (öre/kWh)" } },
          { name: "my_day_avg_price", type: "number", title: { sv: "Mitt snittpris idag (öre/kWh)" } },
          { name: "saved_today", type: "number", title: { sv: "Besparing idag (kr)" } }
        ]
      },
      {
        id: "day_summarized",
        title: { sv: "Dygnet har summerats (23:59)" },
        tokens: [
          { name: "kwh_day", type: "number", title: { sv: "Förbrukning idag (kWh)" } },
          { name: "tibber_cost", type: "number", title: { sv: "Tibber-kostnad (kr)" } },
          { name: "total_cost", type: "number", title: { sv: "Totalkostnad inkl. E.ON (kr)" } },
          { name: "saved_kr", type: "number", title: { sv: "Sparat mot snittpris (kr)" } },
          { name: "my_avg_ore", type: "number", title: { sv: "Mitt snittpris (öre/kWh)" } }
        ]
      },
      {
        id: "tomorrow_prices_missing",
        title: { sv: "Morgondagens elpriser saknas fortfarande efter 21:00" }
      }
    ],
    conditions: [
      {
        id: "is_cheaper_than_avg",
        title: { sv: "Aktuellt kvartspris är !{{billigare|dyrare}} än dagens snittpris" },
        titleFormatted: { sv: "Aktuellt kvartspris är minst [[percent]] % !{{billigare|dyrare}} än dagens snittpris" },
        args: [
          { name: "percent", type: "number", min: 0, max: 90, placeholder: { sv: "t.ex. 15" } }
        ]
      },
      {
        id: "is_cheapest_window",
        title: { sv: "Nu !{{ingår|ingår inte}} i dygnets billigaste sammanhängande period" },
        titleFormatted: { sv: "Nu !{{ingår|ingår inte}} i dygnets billigaste sammanhängande [[hours]] timmar" },
        args: [
          { name: "hours", type: "number", min: 1, max: 12, placeholder: { sv: "t.ex. 3" } }
        ]
      }
    ],
    actions: [
      {
        id: "force_fetch_prices",
        title: { sv: "Hämta elpriser manuellt nu" }
      }
    ]
  },
  widgets: {
    elkostnad_dashboard: {
      name: { sv: "Elpris TunedByAGs Översikt" },
      height: 360,
      api: {
        getStats: { method: "GET", path: "/stats" }
      }
    }
  }
};
writeFile('app.json', JSON.stringify(appJson, null, 2));

// 3. app.js (Huvudapp med Homey Web API & Widget-endpoint)
writeFile('app.js', `
'use strict';
const Homey = require('homey');
const { HomeyAPI } = require('homey-api');

class ElprisTunedByAGsApp extends Homey.App {
  async onInit() {
    this.log('Elpris TunedByAGs v1.0.0 startar...');
    this.homeyApi = await HomeyAPI.createAppAPI({ homey: this.homey });
  }

  async getStats() {
    const driver = this.homey.drivers.getDriver('elmatare');
    const devices = driver.getDevices();
    if (!devices || devices.length === 0) {
      return { ready: false, message: 'Lägg till enheten Elpris TunedByAGs först.' };
    }
    return devices[0].getDashboardData();
  }
}

module.exports = ElprisTunedByAGsApp;
`);

// 4. drivers/elmatare/driver.js
writeFile('drivers/elmatare/driver.js', `
'use strict';
const Homey = require('homey');

class ElmatareDriver extends Homey.Driver {
  async onInit() {
    this.log('ElmatareDriver initierad');
  }

  async onPair(session) {
    session.setHandler('list_meters', async () => {
      const devices = await this.homey.app.homeyApi.devices.getDevices();
      const meters = [];
      for (const dev of Object.values(devices)) {
        if (dev.capabilities && dev.capabilities.includes('meter_power')) {
          meters.push({
            id: dev.id,
            name: dev.name,
            zone: dev.zoneName || '',
            currentKwh: dev.capabilitiesObj?.meter_power?.value ?? 0
          });
        }
      }
      return meters;
    });
  }
}

module.exports = ElmatareDriver;
`);

// 5. drivers/elmatare/pair/select_meter.html
writeFile('drivers/elmatare/pair/select_meter.html', `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, sans-serif; padding: 16px; color: #222; }
    h2 { margin-top: 0; font-size: 18px; }
    .card { border: 1px solid #ddd; border-radius: 10px; padding: 12px; margin-bottom: 10px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; }
    .card:hover { border-color: #00a86b; background: #f4fbf8; }
    .sub { font-size: 12px; color: #666; }
  </style>
</head>
<body>
  <h2>Välj din elmätare (t.ex. Tibber Pulse)</h2>
  <p class="sub">Elpris TunedByAGs läser av totalmätaren (kWh) exakt varje kvart.</p>
  <div id="list">Söker efter elmätare i Homey...</div>

  <script>
    Homey.emit('list_meters').then(meters => {
      const list = document.getElementById('list');
      if (!meters || meters.length === 0) {
        list.innerHTML = '<p>Hittade ingen enhet med energimätare (meter_power). Kontrollera att Tibber Pulse är installerad.</p>';
        return;
      }
      list.innerHTML = '';
      meters.forEach(m => {
        const div = document.createElement('div');
        div.className = 'card';
        div.innerHTML = '<div><strong>' + m.name + '</strong><div class="sub">Mätarställning: ' + Number(m.currentKwh).toFixed(2) + ' kWh</div></div><div>Välj &rarr;</div>';
        div.onclick = () => {
          Homey.createDevice({
            name: 'Elpris TunedByAGs (' + m.name + ')',
            data: { id: 'elkostnad_' + m.id },
            store: { sourceDeviceId: m.id }
          }).then(() => Homey.done());
        };
        list.appendChild(div);
      });
    });
  </script>
</body>
</html>
`);

// 6. drivers/elmatare/device.js
writeFile('drivers/elmatare/device.js', `
'use strict';
const Homey = require('homey');
const https = require('https');

const FUSE_DEFAULTS = {
  '16A_LOW': 193,
  '16A': 510,
  '20A': 668,
  '25A': 859,
  '35A': 1251,
  '50A': 1867,
  '63A': 2423
};

class ElmatareDevice extends Homey.Device {
  async onInit() {
    this.log('Initierar Elpris TunedByAGs enhet...');
    this.sourceDeviceId = this.getStoreValue('sourceDeviceId');

    this.priceCache = this.getStoreValue('priceCache') || {};
    this.history = this.getStoreValue('history') || {
      lastMeterKwh: null,
      lastQuarterKey: null,
      days: {},
      months: {},
      years: {}
    };

    this.registerFlowCards();
    await this.ensurePricesLoaded();
    await this.updateLiveReadings();
    this.startQuarterScheduler();
  }

  async onSettings({ oldSettings, newSettings, changedKeys }) {
    if (changedKeys.includes('fuse_size')) {
      const stdPrice = FUSE_DEFAULTS[newSettings.fuse_size];
      if (stdPrice !== undefined) {
        setTimeout(() => {
          this.setSettings({ grid_monthly: stdPrice }).catch(this.error);
        }, 300);
      }
    }
    if (changedKeys.includes('price_area')) {
      this.priceCache = {};
      await this.setStoreValue('priceCache', {});
      await this.ensurePricesLoaded();
    }
    setTimeout(() => this.recalculateCapabilities(), 500);
  }

  startQuarterScheduler() {
    const tick = async () => {
      const now = new Date();
      const min = now.getMinutes();
      const sec = now.getSeconds();
      const hour = now.getHours();

      if (min % 15 === 0 && sec < 10) {
        await this.onQuarterBoundary(now);
      }

      if (hour >= 13 && min % 5 === 0 && sec < 10) {
        const tomorrowStr = this.getLocalDateStr(new Date(now.getTime() + 24 * 3600 * 1000));
        if (!this.hasValidDayPrices(tomorrowStr)) {
          await this.fetchPricesForDate(new Date(now.getTime() + 24 * 3600 * 1000));
        }
      }

      if (hour === 21 && min === 0 && sec < 10) {
        const tomorrowStr = this.getLocalDateStr(new Date(now.getTime() + 24 * 3600 * 1000));
        if (!this.hasValidDayPrices(tomorrowStr)) {
          this.homey.flow.getTriggerCard('tomorrow_prices_missing').trigger().catch(this.error);
        }
      }

      if (hour === 23 && min === 59 && sec < 10) {
        await this.triggerDailySummary();
      }
    };

    this.interval = this.homey.setInterval(tick, 10000);
  }

  onDeleted() {
    if (this.interval) this.homey.clearInterval(this.interval);
  }

  getLocalDateStr(dateObj) {
    const sv = new Date(dateObj.toLocaleString('en-US', { timeZone: 'Europe/Stockholm' }));
    const y = sv.getFullYear();
    const m = String(sv.getMonth() + 1).padStart(2, '0');
    const d = String(sv.getDate()).padStart(2, '0');
    return \`\${y}-\${m}-\${d}\`;
  }

  getQuarterKey(dateObj) {
    const sv = new Date(dateObj.toLocaleString('en-US', { timeZone: 'Europe/Stockholm' }));
    const y = sv.getFullYear();
    const m = String(sv.getMonth() + 1).padStart(2, '0');
    const d = String(sv.getDate()).padStart(2, '0');
    const h = String(sv.getHours()).padStart(2, '0');
    const q = String(Math.floor(sv.getMinutes() / 15) * 15).padStart(2, '0');
    return \`\${y}-\${m}-\${d}T\${h}:\${q}\`;
  }

  hasValidDayPrices(dateStr) {
    const arr = this.priceCache[dateStr];
    return Array.isArray(arr) && arr.length >= 92;
  }

  async ensurePricesLoaded() {
    const now = new Date();
    const todayStr = this.getLocalDateStr(now);
    const tomorrow = new Date(now.getTime() + 24 * 3600 * 1000);
    const tomorrowStr = this.getLocalDateStr(tomorrow);

    if (!this.hasValidDayPrices(todayStr)) {
      await this.fetchPricesForDate(now);
    }
    if (!this.hasValidDayPrices(tomorrowStr)) {
      await this.fetchPricesForDate(tomorrow);
    }
  }

  fetchPricesForDate(dateObj) {
    const settings = this.getSettings();
    const area = settings.price_area || 'SE3';
    const sv = new Date(dateObj.toLocaleString('en-US', { timeZone: 'Europe/Stockholm' }));
    const y = sv.getFullYear();
    const m = String(sv.getMonth() + 1).padStart(2, '0');
    const d = String(sv.getDate()).padStart(2, '0');
    const dateStr = \`\${y}-\${m}-\${d}\`;
    const url = \`https://elprisetjustnu.se{y}/\${m}-\${d}_\${area}.json\`;

    return new Promise((resolve) => {
      https.get(url, (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return resolve(false);
        }
        let raw = '';
        res.on('data', chunk => raw += chunk);
        res.on('end', async () => {
          try {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length >= 24) {
              let quarters = [];
              if (parsed.length < 90) {
                parsed.forEach(item => {
                  const base = new Date(item.time_start);
                  for (let q = 0; q < 4; q++) {
                    const qTime = new Date(base.getTime() + q * 15 * 60000);
                    quarters.push({
                      key: this.getQuarterKey(qTime),
                      ore: item.SEK_per_kWh * 100
                    });
                  }
                });
              } else {
                quarters = parsed.map(item => ({
                  key: this.getQuarterKey(new Date(item.time_start)),
                  ore: item.SEK_per_kWh * 100
                }));
              }
              this.priceCache[dateStr] = quarters;
              const keys = Object.keys(this.priceCache).sort();
              while (keys.length > 7) {
                delete this.priceCache[keys.shift()];
              }
              await this.setStoreValue('priceCache', this.priceCache);
              this.log(\`Hämtade \${quarters.length} kvartspriser för \${dateStr} (\${area})\`);
              return resolve(true);
            }
          } catch (e) {
            this.error('JSON-fel vid prishämtning:', e.message);
          }
          resolve(false);
        });
      }).on('error', () => resolve(false));
    });
  }

  getSpotOreForQuarter(qKey) {
    const dateStr = qKey.slice(0, 10);
    const list = this.priceCache[dateStr];
    if (Array.isArray(list)) {
      const found = list.find(x => x.key === qKey);
      if (found) return found.ore;
    }
    const allDates = Object.keys(this.priceCache).sort();
    if (allDates.length > 0) {
      const fallbackList = this.priceCache[allDates[allDates.length - 1]];
      if (fallbackList && fallbackList.length > 0) {
        return fallbackList.reduce((a, b) => a + b.ore, 0) / fallbackList.length;
      }
    }
    return 50;
  }

  async readSourceMeterKwh() {
    try {
      const dev = await this.homey.app.homeyApi.devices.getDevice({ id: this.sourceDeviceId });
      const val = dev?.capabilitiesObj?.meter_power?.value;
      return typeof val === 'number' ? val : null;
    } catch (e) {
      this.error('Kunde inte läsa Tibber Pulse:', e.message);
      return null;
    }
  }

  async onQuarterBoundary(now) {
    const currentQKey = this.getQuarterKey(now);
    if (this.history.lastQuarterKey === currentQKey) return;

    const currentKwh = await this.readSourceMeterKwh();
    if (currentKwh === null) return;

    const settings = this.getSettings();
    const vatMult = 1 + (Number(settings.vat_percent || 25) / 100);

    if (this.history.lastMeterKwh !== null && this.history.lastQuarterKey !== null) {
      const deltaKwh = Math.max(0, currentKwh - this.history.lastMeterKwh);
      const prevQKey = this.history.lastQuarterKey;
      const dayKey = prevQKey.slice(0, 10);
      const monthKey = prevQKey.slice(0, 7);
      const yearKey = prevQKey.slice(0, 4);

      const spotOreExVat = this.getSpotOreForQuarter(prevQKey);
      const spotOreIncVat = spotOreExVat * vatMult;

      const tibberRateOreIncVat = (spotOreExVat + Number(settings.tibber_markup || 0) + Number(settings.tibber_variable || 0)) * vatMult;
      const tibberQuarterKr = (deltaKwh * tibberRateOreIncVat) / 100;

      const gridRateOreIncVat = (Number(settings.grid_transfer || 0) + Number(settings.energy_tax || 0)) * vatMult;
      const gridQuarterKr = (deltaKwh * gridRateOreIncVat) / 100;

      if (!this.history.days[dayKey]) this.history.days[dayKey] = { kwh: 0, tibberKr: 0, gridVarKr: 0 };
      if (!this.history.months[monthKey]) this.history.months[monthKey] = { kwh: 0, tibberKr: 0, gridVarKr: 0, spotSumOre: 0, spotCount: 0 };
      if (!this.history.years[yearKey]) this.history.years[yearKey] = { kwh: 0, tibberKr: 0, gridVarKr: 0, spotSumOre: 0, spotCount: 0 };

      this.history.days[dayKey].kwh += deltaKwh;
      this.history.days[dayKey].tibberKr += tibberQuarterKr;
      this.history.days[dayKey].gridVarKr += gridQuarterKr;

      this.history.months[monthKey].kwh += deltaKwh;
      this.history.months[monthKey].tibberKr += tibberQuarterKr;
      this.history.months[monthKey].gridVarKr += gridQuarterKr;
      this.history.months[monthKey].spotSumOre += spotOreIncVat;
      this.history.months[monthKey].spotCount += 1;

      this.history.years[yearKey].kwh += deltaKwh;
      this.history.years[yearKey].tibberKr += tibberQuarterKr;
      this.history.years[yearKey].gridVarKr += gridQuarterKr;
      this.history.years[yearKey].spotSumOre += spotOreIncVat;
      this.history.years[yearKey].spotCount += 1;

      const dKeys = Object.keys(this.history.days).sort();
      while (dKeys.length > 40) {
        delete this.history.days[dKeys.shift()];
      }
    }

    this.history.lastMeterKwh = currentKwh;
    this.history.lastQuarterKey = currentQKey;
    await this.setStoreValue('history', this.history);
    await this.recalculateCapabilities();

    this.homey.flow.getTriggerCard('quarter_started').trigger({
      spot_price: this.getCapabilityValue('measure_price_now') || 0,
      day_avg_price: this.getCapabilityValue('measure_price_avg_day') || 0,
      my_day_avg_price: this.getCapabilityValue('measure_price_my_day') || 0,
      saved_today: this.getCapabilityValue('meter_cost_saved_day') || 0
    }).catch(this.error);
  }

  async updateLiveReadings() {
    if (this.history.lastMeterKwh === null) {
      const kwh = await this.readSourceMeterKwh();
      if (kwh !== null) {
        this.history.lastMeterKwh = kwh;
        this.history.lastQuarterKey = this.getQuarterKey(new Date());
        await this.setStoreValue('history', this.history);
      }
    }
    await this.recalculateCapabilities();
  }

  getDaysInMonth(year, month1to12) {
    return new Date(year, month1to12, 0).getDate();
  }

  async recalculateCapabilities() {
    const now = new Date();
    const qKey = this.getQuarterKey(now);
    const dayKey = qKey.slice(0, 10);
    const monthKey = qKey.slice(0, 7);
    const yearKey = qKey.slice(0, 4);

    const settings = this.getSettings();
    const vatMult = 1 + (Number(settings.vat_percent || 25) / 100);
    const fixedMarkupIncVat = (Number(settings.tibber_markup || 0) + Number(settings.tibber_variable || 0)) * vatMult;
    const gridVarRateIncVat = (Number(settings.grid_transfer || 0) + Number(settings.energy_tax || 0)) * vatMult;

    const tibberFixedMonthKr = Number(settings.tibber_monthly || 0) * vatMult;
    const gridFixedMonthKr = Number(settings.grid_monthly || 0) * vatMult;
    const daysInCurrMonth = this.getDaysInMonth(Number(yearKey), Number(monthKey.slice(5, 7)));
    const fixedDayKr = (tibberFixedMonthKr + gridFixedMonthKr) / daysInCurrMonth;

    const spotNowOre = this.getSpotOreForQuarter(qKey) * vatMult;
    const dayPrices = this.priceCache[dayKey] || [];
    const dayAvgSpotOre = dayPrices.length > 0
      ? (dayPrices.reduce((a, b) => a + b.ore, 0) / dayPrices.length) * vatMult
      : spotNowOre;

    const dData = this.history.days[dayKey] || { kwh: 0, tibberKr: 0, gridVarKr: 0 };
    const myDayOre = dData.kwh > 0 ? (dData.tibberKr * 100) / dData.kwh : spotNowOre + fixedMarkupIncVat;
    const dayWithoutQuarterKr = (dData.kwh * (dayAvgSpotOre + fixedMarkupIncVat)) / 100;
    const daySavedKr = dayWithoutQuarterKr - dData.tibberKr;
    const dayTotalKr = dData.tibberKr + dData.gridVarKr + fixedDayKr;

    const mData = this.history.months[monthKey] || { kwh: 0, tibberKr: 0, gridVarKr: 0, spotSumOre: 0, spotCount: 0 };
    const mKwh = mData.kwh + Number(settings.offset_month_kwh || 0);
    const mTibberVarKr = mData.tibberKr + Number(settings.offset_month_tibber_kr || 0);
    const mAvgSpotOre = mData.spotCount > 0 ? mData.spotSumOre / mData.spotCount : dayAvgSpotOre;
    const myMonthOre = mKwh > 0 ? (mTibberVarKr * 100) / mKwh : myDayOre;
    const monthWithoutQuarterKr = (mKwh * (mAvgSpotOre + fixedMarkupIncVat)) / 100;
    const monthSavedKr = monthWithoutQuarterKr - mTibberVarKr;
    const monthGridTotalKr = mData.gridVarKr + ((Number(settings.offset_month_kwh || 0) * gridVarRateIncVat) / 100) + gridFixedMonthKr;
    const monthTotalKr = mTibberVarKr + tibberFixedMonthKr + monthGridTotalKr;

    const yData = this.history.years[yearKey] || { kwh: 0, tibberKr: 0, gridVarKr: 0, spotSumOre: 0, spotCount: 0 };
    const yKwh = yData.kwh + Number(settings.offset_year_kwh || 0);
    const yTibberVarKr = yData.tibberKr + Number(settings.offset_year_tibber_kr || 0);
    const yAvgSpotOre = yData.spotCount > 0 ? yData.spotSumOre / yData.spotCount : mAvgSpotOre;
    const myYearOre = yKwh > 0 ? (yTibberVarKr * 100) / yKwh : myMonthOre;
    const yearWithoutQuarterKr = (yKwh * (yAvgSpotOre + fixedMarkupIncVat)) / 100;
    const yearSavedKr = yearWithoutQuarterKr - yTibberVarKr;
    const monthsElapsed = Number(monthKey.slice(5, 7));
    const yearGridTotalKr = yData.gridVarKr + ((Number(settings.offset_year_kwh || 0) * gridVarRateIncVat) / 100) + (gridFixedMonthKr * monthsElapsed);
    const yearTotalKr = yTibberVarKr + (tibberFixedMonthKr * monthsElapsed) + yearGridTotalKr;

    const round2 = v => Math.round(v * 100) / 100;
    await this.setCapabilityValue('measure_price_now', round2(spotNowOre));
    await this.setCapabilityValue('measure_price_avg_day', round2(dayAvgSpotOre));
    await this.setCapabilityValue('measure_price_my_day', round2(myDayOre));
    await this.setCapabilityValue('measure_price_my_month', round2(myMonthOre));
    await this.setCapabilityValue('measure_price_my_year', round2(myYearOre));

    await this.setCapabilityValue('meter_kwh_day', round2(dData.kwh));
    await this.setCapabilityValue('meter_kwh_month', round2(mKwh));
    await this.setCapabilityValue('meter_kwh_year', round2(yKwh));

    await this.setCapabilityValue('meter_cost_tibber_day', round2(dData.tibberKr));
    await this.setCapabilityValue('meter_cost_tibber_month', round2(mTibberVarKr + tibberFixedMonthKr));
    await this.setCapabilityValue('meter_cost_tibber_year', round2(yTibberVarKr + (tibberFixedMonthKr * monthsElapsed)));

    await this.setCapabilityValue('meter_cost_saved_day', round2(daySavedKr));
    await this.setCapabilityValue('meter_cost_saved_month', round2(monthSavedKr));
    await this.setCapabilityValue('meter_cost_saved_year', round2(yearSavedKr));

    await this.setCapabilityValue('meter_cost_total_day', round2(dayTotalKr));
    await this.setCapabilityValue('meter_cost_total_month', round2(monthTotalKr));
    await this.setCapabilityValue('meter_cost_total_year', round2(yearTotalKr));
  }

  async triggerDailySummary() {
    this.homey.flow.getTriggerCard('day_summarized').trigger({
      kwh_day: this.getCapabilityValue('meter_kwh_day') || 0,
      tibber_cost: this.getCapabilityValue('meter_cost_tibber_day') || 0,
      total_cost: this.getCapabilityValue('meter_cost_total_day') || 0,
      saved_kr: this.getCapabilityValue('meter_cost_saved_day') || 0,
      my_avg_ore: this.getCapabilityValue('measure_price_my_day') || 0
    }).catch(this.error);
  }

  registerFlowCards() {
    this.homey.flow.getConditionCard('is_cheaper_than_avg').registerRunListener(async (args) => {
      const nowOre = this.getCapabilityValue('measure_price_now') || 0;
      const avgOre = this.getCapabilityValue('measure_price_avg_day') || 1;
      const threshold = avgOre * (1 - (args.percent / 100));
      return nowOre <= threshold;
    });

    this.homey.flow.getConditionCard('is_cheapest_window').registerRunListener(async (args) => {
      const now = new Date();
      const dayKey = this.getLocalDateStr(now);
      const qKey = this.getQuarterKey(now);
      const list = this.priceCache[dayKey];
      if (!Array.isArray(list) || list.length === 0) return false;

      const windowSize = Math.min(list.length, Math.max(1, Math.round(args.hours * 4)));
      let bestSum = Infinity;
      let bestStartIdx = 0;

      for (let i = 0; i <= list.length - windowSize; i++) {
        let sum = 0;
        for (let j = 0; j < windowSize; j++) sum += list[i + j].ore;
        if (sum < bestSum) {
          bestSum = sum;
          bestStartIdx = i;
        }
      }
      const currIdx = list.findIndex(x => x.key === qKey);
      return currIdx >= bestStartIdx && currIdx < bestStartIdx + windowSize;
    });

    this.homey.flow.getActionCard('force_fetch_prices').registerRunListener(async () => {
      this.priceCache = {};
      await this.ensurePricesLoaded();
      await this.recalculateCapabilities();
    });
  }

  getDashboardData() {
    const now = new Date();
    const yearKey = this.getLocalDateStr(now).slice(0, 4);
    const settings = this.getSettings();
    const vatMult = 1 + (Number(settings.vat_percent || 25) / 100);
    const fixedMarkupIncVat = (Number(settings.tibber_markup || 0) + Number(settings.tibber_variable || 0)) * vatMult;
    const tibberFixedMonthKr = Number(settings.tibber_monthly || 0) * vatMult;
    const gridFixedMonthKr = Number(settings.grid_monthly || 0) * vatMult;

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Maj', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dec'];
    const monthlyChart = monthNames.map((label, idx) => {
      const mKey = \`\${yearKey}-\${String(idx + 1).padStart(2, '0')}\`;
      const m = this.history.months[mKey];
      if (!m) {
        return { label, kwh: 0, tibberActual: 0, tibberAvgCost: 0, totalActual: 0, totalAvgCost: 0 };
      }
      const avgSpot = m.spotCount > 0 ? m.spotSumOre / m.spotCount : 0;
      const tibberAvgCost = ((m.kwh * (avgSpot + fixedMarkupIncVat)) / 100) + tibberFixedMonthKr;
      const tibberActual = m.tibberKr + tibberFixedMonthKr;
      const gridTotal = m.gridVarKr + gridFixedMonthKr;

      return {
        label,
        kwh: Math.round(m.kwh * 10) / 10,
        tibberActual: Math.round(tibberActual),
        tibberAvgCost: Math.round(tibberAvgCost),
        totalActual: Math.round(tibberActual + gridTotal),
        totalAvgCost: Math.round(tibberAvgCost + gridTotal)
      };
    });

    return {
      ready: true,
      area: settings.price_area || 'SE3',
      day: {
        spotNow: this.getCapabilityValue('measure_price_now'),
        marketAvg: this.getCapabilityValue('measure_price_avg_day'),
        myAvg: this.getCapabilityValue('measure_price_my_day'),
        kwh: this.getCapabilityValue('meter_kwh_day'),
        tibberCost: this.getCapabilityValue('meter_cost_tibber_day'),
        totalCost: this.getCapabilityValue('meter_cost_total_day'),
        saved: this.getCapabilityValue('meter_cost_saved_day')
      },
      month: {
        myAvg: this.getCapabilityValue('measure_price_my_month'),
        kwh: this.getCapabilityValue('meter_kwh_month'),
        tibberCost: this.getCapabilityValue('meter_cost_tibber_month'),
        totalCost: this.getCapabilityValue('meter_cost_total_month'),
        saved: this.getCapabilityValue('meter_cost_saved_month')
      },
      year: {
        myAvg: this.getCapabilityValue('measure_price_my_year'),
        kwh: this.getCapabilityValue('meter_kwh_year'),
        tibberCost: this.getCapabilityValue('meter_cost_tibber_year'),
        totalCost: this.getCapabilityValue('meter_cost_total_year'),
        saved: this.getCapabilityValue('meter_cost_saved_year')
      },
      monthlyChart
    };
  }
}

module.exports = ElmatareDevice;
`);

// 7. widgets/elkostnad_dashboard/public/index.html
writeFile('widgets/elkostnad_dashboard/public/index.html', `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { margin: 0; padding: 14px; background: var(--homey-background-color, #1c1c1e); color: var(--homey-text-color, #fff); }
    .header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; }
    .title { font-size: 14px; font-weight: 700; }
    .toggle { display: flex; background: rgba(128,128,128,0.2); border-radius: 8px; padding: 2px; }
    .toggle button { border: none; background: transparent; color: inherit; padding: 4px 10px; font-size: 11px; font-weight: 600; border-radius: 6px; cursor: pointer; }
    .toggle button.active { background: #00b875; color: #fff; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 14px; }
    .box { background: rgba(128,128,128,0.12); border-radius: 10px; padding: 9px; }
    .lbl { font-size: 10px; opacity: 0.7; text-transform: uppercase; letter-spacing: 0.4px; }
    .val { font-size: 16px; font-weight: 700; margin-top: 3px; }
    .sub { font-size: 11px; margin-top: 2px; opacity: 0.85; }
    .green { color: #2ed573; }
    .red { color: #ff6b6b; }
    .chart-title { font-size: 11px; opacity: 0.75; margin-bottom: 6px; display: flex; justify-content: space-between; }
    .bars { display: flex; align-items: flex-end; justify-content: space-between; height: 115px; padding-top: 10px; border-bottom: 1px solid rgba(128,128,128,0.25); }
    .m-col { display: flex; flex-direction: column; align-items: center; width: 7.5%; height: 100%; justify-content: flex-end; }
    .bar-pair { display: flex; align-items: flex-end; gap: 2px; width: 100%; height: 95px; justify-content: center; }
    .bar { width: 45%; border-radius: 3px 3px 0 0; min-height: 2px; transition: height 0.3s; }
    .bar-avg { background: rgba(160,160,160,0.45); }
    .bar-act { background: #00b875; }
    .m-lbl { font-size: 9px; opacity: 0.7; margin-top: 4px; }
  </style>
</head>
<body>
  <div class="header">
    <div class="title">Elpris TunedByAGs <span id="areaBadge" style="font-size:11px;opacity:0.6;"></span></div>
    <div class="toggle">
      <button id="btnTibber" class="active" onclick="setMode('tibber')">Bara Tibber</button>
      <button id="btnTotal" onclick="setMode('total')">Tibber + E.ON</button>
    </div>
  </div>

  <div class="grid">
    <div class="box">
      <div class="lbl">Idag</div>
      <div class="val" id="dayCost">- kr</div>
      <div class="sub" id="daySub">- kWh</div>
    </div>
    <div class="box">
      <div class="lbl">Denna månad</div>
      <div class="val" id="monthCost">- kr</div>
      <div class="sub" id="monthSub">- kWh</div>
    </div>
    <div class="box">
      <div class="lbl">Hela året</div>
      <div class="val" id="yearCost">- kr</div>
      <div class="sub" id="yearSub">- kWh</div>
    </div>
  </div>

  <div class="chart-title">
    <span>Månadsvis: Utan kvartspris (grå) vs. Ditt pris (grön)</span>
    <span id="savedBadge" class="green"></span>
  </div>
  <div class="bars" id="bars"></div>

  <script>
    let mode = 'tibber';
    let cachedData = null;

    function setMode(m) {
      mode = m;
      document.getElementById('btnTibber').className = m === 'tibber' ? 'active' : '';
      document.getElementById('btnTotal').className = m === 'total' ? 'active' : '';
      render();
    }

    function render() {
      if (!cachedData || !cachedData.ready) return;
      const d = cachedData;
      document.getElementById('areaBadge').innerText = '(' + d.area + ')';

      const isTotal = mode === 'total';
      document.getElementById('dayCost').innerText = (isTotal ? d.day.totalCost : d.day.tibberCost).toFixed(2) + ' kr';
      document.getElementById('daySub').innerText = d.day.kwh + ' kWh · ' + d.day.myAvg + ' öre';

      document.getElementById('monthCost').innerText = (isTotal ? d.month.totalCost : d.month.tibberCost).toFixed(0) + ' kr';
      document.getElementById('monthSub').innerText = d.month.kwh + ' kWh · ' + d.month.myAvg + ' öre';

      document.getElementById('yearCost').innerText = (isTotal ? d.year.totalCost : d.year.tibberCost).toFixed(0) + ' kr';
      document.getElementById('yearSub').innerText = d.year.kwh + ' kWh · ' + d.year.myAvg + ' öre';

      const savedY = d.year.saved || 0;
      const sb = document.getElementById('savedBadge');
      sb.innerText = (savedY >= 0 ? 'Sparat i år: +' : 'Diff i år: ') + savedY.toFixed(0) + ' kr';
      sb.className = savedY >= 0 ? 'green' : 'red';

      const maxVal = Math.max(10, ...d.monthlyChart.map(m => Math.max(isTotal ? m.totalAvgCost : m.tibberAvgCost, isTotal ? m.totalActual : m.tibberActual)));
      const barsEl = document.getElementById('bars');
      barsEl.innerHTML = '';

      d.monthlyChart.forEach(m => {
        const avgV = isTotal ? m.totalAvgCost : m.tibberAvgCost;
        const actV = isTotal ? m.totalActual : m.tibberActual;
        const hAvg = Math.round((avgV / maxVal) * 90);
        const hAct = Math.round((actV / maxVal) * 90);

        const col = document.createElement('div');
        col.className = 'm-col';
        col.title = m.label + ': Utan kvartspris ' + avgV + ' kr | Ditt pris ' + actV + ' kr (' + m.kwh + ' kWh)';
        col.innerHTML =
          '<div class="bar-pair">' +
            '<div class="bar bar-avg" style="height:' + hAvg + 'px"></div>' +
            '<div class="bar bar-act" style="height:' + hAct + 'px"></div>' +
          '</div>' +
          '<div class="m-lbl">' + m.label + '</div>';
        barsEl.appendChild(col);
      });
    }

    function onHomeyReady(Homey) {
      Homey.ready();
      const load = () => Homey.api('GET', '/stats').then(res => { cachedData = res; render(); });
      load();
      setInterval(load, 60000);
    }
  </script>
</body>
</html>
`);

console.log('\nKLART! Elpris TunedByAGs har skapats.');

const fs = require('fs');

// 1. Uppdatera package.json & app.json till v1.0.9 med behörighet att läsa Tibber Pulse direkt
const pkg = {
  name: "se.tunedbyags.elpris",
  version: "1.0.9",
  main: "app.js",
  dependencies: {
    "homey-api": "^3.12.0"
  }
};
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2), 'utf8');

const appJson = JSON.parse(fs.readFileSync('app.json', 'utf8'));
appJson.version = '1.0.9';
appJson.permissions = ['homey:manager:api'];
fs.writeFileSync('app.json', JSON.stringify(appJson, null, 2), 'utf8');

// 2. Uppdatera app.js så den hämtar Tibber Pulse direkt från Homey
const appJs = `'use strict';
const Homey = require('homey');
const { HomeyAPI } = require('homey-api');

class ElprisTunedByAGsApp extends Homey.App {
  async onInit() {
    this.log('Elpris TunedByAGs v1.0.9 startar med direktkoppling mot Tibber Pulse...');
    this.homeyApi = null;
    try {
      this.homeyApi = await HomeyAPI.createAppAPI({ homey: this.homey });
      this.log('Direktkoppling mot Homey-enheter aktiv!');
    } catch (err) {
      this.error('Kunde inte starta HomeyAPI:', err.message);
    }
  }

  async getPulseMeterKwh() {
    try {
      if (!this.homeyApi) {
        this.homeyApi = await HomeyAPI.createAppAPI({ homey: this.homey });
      }
      const devices = await this.homeyApi.devices.getDevices();
      const all = Object.values(devices || {});

      // Leta i första hand efter en enhet som heter Tibber eller Pulse och har meter_power
      let pulse = all.find(d =>
        d && d.capabilities && d.capabilities.includes('meter_power') &&
        /tibber|pulse/i.test(d.name || '')
      );

      // Annars ta första bästa huvudelmätare med meter_power
      if (!pulse) {
        pulse = all.find(d => d && d.capabilities && d.capabilities.includes('meter_power'));
      }

      if (pulse && pulse.capabilitiesObj && pulse.capabilitiesObj.meter_power) {
        const val = pulse.capabilitiesObj.meter_power.value;
        if (typeof val === 'number' && !Number.isNaN(val)) {
          return val;
        }
      }
    } catch (e) {
      this.error('Fel vid direktavläsning av Tibber Pulse:', e.message);
    }
    return null;
  }
}

module.exports = ElprisTunedByAGsApp;
`;
fs.writeFileSync('app.js', appJs, 'utf8');

// 3. Uppdatera device.js: läs Tibber Pulse automatiskt varje minut + varje kvart, och använd www.elprisetjustnu.se
let devJs = fs.readFileSync('drivers/elmatare/device.js', 'utf8');

// Rätta pris-URL med www. så inga 301-omdirigeringar stoppar prishämtningen
devJs = devJs.replace(
  /const url = [^;]+;/,
  'const url = ["https://elprisetjustnu.se", "api", "v1", "prices", y, m + "-" + d + "_" + area + ".json"].join("/");'
);

// Låt readSourceMeterKwh hämta direkt från Tibber Pulse via app.js
devJs = devJs.replace(
  /async readSourceMeterKwh\(\) \{[\s\S]*?\n  \}/,
  `async readSourceMeterKwh() {
    const directKwh = await this.homey.app.getPulseMeterKwh();
    if (typeof directKwh === 'number') {
      this.latestLiveKwh = directKwh;
      return directKwh;
    }
    return typeof this.latestLiveKwh === 'number' ? this.latestLiveKwh : this.history.lastMeterKwh;
  }`
);

// Lägg in 1-minuters live-synk i startQuarterScheduler så mätaren alltid är helt uppdaterad
devJs = devJs.replace(
  /if \(min % 15 === 0 && sec < 10\) \{/,
  `if (sec < 10) {
        await this.updateLiveReadings();
      }
      if (min % 15 === 0 && sec < 10) {`
);

fs.writeFileSync('drivers/elmatare/device.js', devJs, 'utf8');

console.log('KLART! v1.0.9 med direktkoppling till Tibber Pulse är byggd.');

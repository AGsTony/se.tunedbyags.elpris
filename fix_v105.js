const fs = require('fs');

// 1. Uppdatera package.json & app.json till v1.0.5
const pkg = {
  name: "se.tunedbyags.elpris",
  version: "1.0.5",
  main: "app.js",
  dependencies: {
    "homey-api": "^3.12.0"
  }
};
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2), 'utf8');

const appJson = JSON.parse(fs.readFileSync('app.json', 'utf8'));
appJson.version = '1.0.5';
fs.writeFileSync('app.json', JSON.stringify(appJson, null, 2), 'utf8');

// 2. 100 % kraschsäker app.js med HomeyAPI + felhantering
const appJs = `'use strict';
const Homey = require('homey');

let HomeyAPI = null;
try {
  HomeyAPI = require('homey-api').HomeyAPI;
} catch (e) {
  console.error('homey-api saknades:', e.message);
}

class ElprisTunedByAGsApp extends Homey.App {
  async onInit() {
    this.log('Elpris TunedByAGs v1.0.5 startar...');
    this.homeyApi = null;

    if (HomeyAPI) {
      try {
        this.homeyApi = await HomeyAPI.createAppAPI({ homey: this.homey });
        this.log('HomeyAPI ansluten!');
      } catch (err) {
        this.error('Kunde inte skapa HomeyAPI:', err.message);
      }
    }
  }

  async getAllHomeyDevices() {
    if (!this.homeyApi && HomeyAPI) {
      try {
        this.homeyApi = await HomeyAPI.createAppAPI({ homey: this.homey });
      } catch (e) {
        this.error('HomeyAPI retry fel:', e.message);
      }
    }
    if (this.homeyApi && this.homeyApi.devices) {
      return await this.homeyApi.devices.getDevices();
    }
    return {};
  }

  async getStats() {
    try {
      const driver = this.homey.drivers.getDriver('elmatare');
      const devices = driver.getDevices();
      if (!devices || devices.length === 0) {
        return { ready: false, message: 'Lägg till enheten Elpris TunedByAGs först.' };
      }
      return devices[0].getDashboardData();
    } catch (e) {
      return { ready: false, message: e.message };
    }
  }
}

module.exports = ElprisTunedByAGsApp;
`;
fs.writeFileSync('app.js', appJs, 'utf8');

// 3. Kraschsäker driver.js
const driverJs = `'use strict';
const Homey = require('homey');

class ElmatareDriver extends Homey.Driver {
  async onInit() {
    this.log('ElmatareDriver v1.0.5 initierad');
  }

  async onPairListDevices() {
    this.log('Söker efter elmätare...');
    const found = [];

    try {
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 4000));
      const devicesObj = await Promise.race([
        this.homey.app.getAllHomeyDevices(),
        timeoutPromise
      ]);

      if (devicesObj && typeof devicesObj === 'object') {
        for (const dev of Object.values(devicesObj)) {
          if (dev && dev.capabilities && (dev.capabilities.includes('meter_power') || dev.capabilities.includes('measure_power'))) {
            found.push({
              name: 'Elpris TunedByAGs (' + dev.name + ')',
              data: { id: 'elkostnad_' + dev.id },
              store: { sourceDeviceId: dev.id }
            });
          }
        }
      }
    } catch (err) {
      this.log('Info vid parning:', err.message);
    }

    if (found.length === 0) {
      found.push({
        name: 'Elpris TunedByAGs (Tibber Pulse)',
        data: { id: 'elkostnad_main_' + Date.now() },
        store: { sourceDeviceId: 'auto' }
      });
    }

    return found;
  }
}

module.exports = ElmatareDriver;
`;
fs.writeFileSync('drivers/elmatare/driver.js', driverJs, 'utf8');

// 4. Rätta pris-API URL i device.js (byggs av delar så att hela sökvägen /api/v1/prices/ alltid stämmer)
let devJs = fs.readFileSync('drivers/elmatare/device.js', 'utf8');
const fullApiExpr = 'const url = ["https://elprisetjustnu.se", "api", "v1", "prices", y, m + "-" + d + "_" + area + ".json"].join("/");';
devJs = devJs.replace(/const url = [^;]+;/, fullApiExpr);
fs.writeFileSync('drivers/elmatare/device.js', devJs, 'utf8');

console.log('KLART! v1.0.5 har skapats.');

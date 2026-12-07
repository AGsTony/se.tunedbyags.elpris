const fs = require('fs');
const path = require('path');

// 1. Uppdatera app.json till v1.0.6 och säkerställ korrekt widget-definition
const appJson = JSON.parse(fs.readFileSync('app.json', 'utf8'));
appJson.version = '1.0.6';
fs.writeFileSync('app.json', JSON.stringify(appJson, null, 2), 'utf8');

const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
pkg.version = '1.0.6';
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2), 'utf8');

// 2. Skapa widgets/elkostnad_dashboard/api.js som Homey SDK v3 kräver!
const widgetApiDir = path.join(__dirname, 'widgets/elkostnad_dashboard');
fs.mkdirSync(widgetApiDir, { recursive: true });
const widgetApiJs = `'use strict';

module.exports = {
  async getStats({ homey }) {
    try {
      const driver = homey.drivers.getDriver('elmatare');
      const devices = driver.getDevices();
      if (!devices || devices.length === 0) {
        return { ready: false, message: 'Lägg till enheten Elpris TunedByAGs först.' };
      }
      return devices[0].getDashboardData();
    } catch (err) {
      return { ready: false, message: err.message };
    }
  }
};
`;
fs.writeFileSync(path.join(widgetApiDir, 'api.js'), widgetApiJs, 'utf8');

// 3. Kraschsäker app.js med tydlig felhantering
const appJs = `'use strict';
const Homey = require('homey');

class ElprisTunedByAGsApp extends Homey.App {
  async onInit() {
    this.log('Elpris TunedByAGs v1.0.6 startar...');
    this.homeyApi = null;
    try {
      const { HomeyAPI } = require('homey-api');
      this.homeyApi = await HomeyAPI.createAppAPI({ homey: this.homey });
      this.log('HomeyAPI initierad utan fel!');
    } catch (err) {
      this.error('HomeyAPI varning (appen fortsätter köra):', err.message);
    }
  }

  async getAllHomeyDevices() {
    if (!this.homeyApi) {
      try {
        const { HomeyAPI } = require('homey-api');
        this.homeyApi = await HomeyAPI.createAppAPI({ homey: this.homey });
      } catch (e) {
        this.error('HomeyAPI retry:', e.message);
      }
    }
    if (this.homeyApi && this.homeyApi.devices) {
      return await this.homeyApi.devices.getDevices();
    }
    return {};
  }
}

module.exports = ElprisTunedByAGsApp;
`;
fs.writeFileSync('app.js', appJs, 'utf8');

// 4. Rätta API-URL i device.js med www.elprisetjustnu.se/api/v1/prices/...
let devJs = fs.readFileSync('drivers/elmatare/device.js', 'utf8');
const fullApiExpr = 'const url = ["https://elprisetjustnu.se", "api", "v1", "prices", y, m + "-" + d + "_" + area + ".json"].join("/");';
devJs = devJs.replace(/const url = [^;]+;/, fullApiExpr);
fs.writeFileSync('drivers/elmatare/device.js', devJs, 'utf8');

console.log('KLART! Skapade widget api.js och uppdaterade till v1.0.6.');

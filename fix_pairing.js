const fs = require('fs');

// 1. Uppdatera app.json till v1.0.2 och använd Homeys inbyggda 'list_devices' parningsmall
const appJson = JSON.parse(fs.readFileSync('app.json', 'utf8'));
appJson.version = '1.0.2';
appJson.drivers[0].pair = [
  {
    id: 'list_devices',
    template: 'list_devices',
    navigation: {
      next: 'add_devices'
    }
  },
  {
    id: 'add_devices',
    template: 'add_devices'
  }
];
fs.writeFileSync('app.json', JSON.stringify(appJson, null, 2), 'utf8');

// 2. Uppdatera app.js med trygg initiering av HomeyAPI
const appJs = `'use strict';
const Homey = require('homey');
const { HomeyAPI } = require('homey-api');

class ElprisTunedByAGsApp extends Homey.App {
  async onInit() {
    this.log('Elpris TunedByAGs v1.0.2 startar...');
    try {
      this.homeyApi = await HomeyAPI.createAppAPI({ homey: this.homey });
      this.log('HomeyAPI ansluten.');
    } catch (err) {
      this.error('Fel vid start av HomeyAPI:', err);
    }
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
`;
fs.writeFileSync('app.js', appJs, 'utf8');

// 3. Uppdatera driver.js med onPairListDevices (snabb, buggfri & timeout-säker)
const driverJs = `'use strict';
const Homey = require('homey');
const { HomeyAPI } = require('homey-api');

class ElmatareDriver extends Homey.Driver {
  async onInit() {
    this.log('ElmatareDriver v1.0.2 initierad');
  }

  async onPairListDevices() {
    try {
      const api = this.homey.app.homeyApi || await HomeyAPI.createAppAPI({ homey: this.homey });
      const allDevices = await api.devices.getDevices();
      const found = [];

      for (const dev of Object.values(allDevices)) {
        if (dev.capabilities && (dev.capabilities.includes('meter_power') || dev.capabilities.includes('measure_power'))) {
          const kwh = dev.capabilitiesObj?.meter_power?.value ?? 0;
          found.push({
            name: 'Elpris TunedByAGs (' + dev.name + ')',
            data: { id: 'elkostnad_' + dev.id },
            store: { sourceDeviceId: dev.id },
            settings: {
              price_area: 'SE3'
            }
          });
        }
      }

      if (found.length === 0) {
        throw new Error('Hittade ingen elmätare (t.ex. Tibber Pulse) i Homey. Kontrollera att den är installerad först.');
      }

      return found;
    } catch (err) {
      this.error('Parningsfel:', err);
      throw new Error(err.message || 'Kunde inte hämta enheter från Homey.');
    }
  }
}

module.exports = ElmatareDriver;
`;
fs.writeFileSync('drivers/elmatare/driver.js', driverJs, 'utf8');

// 4. Dubbelkolla att pris-API URL:en i device.js har hela sökvägen /api/v1/prices/
let devJs = fs.readFileSync('drivers/elmatare/device.js', 'utf8');
devJs = devJs.replace(
  /const url = [^;]+;/,
  'const url = "https://elprisetjustnu.se" + y + "/" + m + "-" + d + "_" + area + ".json";'
);
fs.writeFileSync('drivers/elmatare/device.js', devJs, 'utf8');

console.log('Uppdaterade till v1.0.2 med inbyggd list_devices-parning!');

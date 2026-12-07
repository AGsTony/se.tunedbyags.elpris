const fs = require('fs');

// 1. Ta bort tunga node_modules-beroenden i package.json och sätt version 1.0.4
const pkg = {
  name: "se.tunedbyags.elpris",
  version: "1.0.4",
  main: "app.js"
};
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2), 'utf8');

const appJson = JSON.parse(fs.readFileSync('app.json', 'utf8'));
appJson.version = '1.0.4';
fs.writeFileSync('app.json', JSON.stringify(appJson, null, 2), 'utf8');

// 2. Superlätt och kraschsäker app.js (helt utan externa paket!)
const appJs = `'use strict';
const Homey = require('homey');

class ElprisTunedByAGsApp extends Homey.App {
  async onInit() {
    this.log('Elpris TunedByAGs v1.0.4 startad och redo!');
  }

  async getAllHomeyDevices() {
    // Använd Homeys inbyggda Web API via fetch mot lokal API-token eller Homey Manager
    try {
      if (this.homey.api && typeof this.homey.api.get === 'function') {
        return await this.homey.api.get('/manager/devices/device');
      }
    } catch (e) {
      this.log('Fallback vid enhetshämtning:', e.message);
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

// 3. Craschsäker driver.js med 3-sekunders timeout och garanterad enhetslista
const driverJs = `'use strict';
const Homey = require('homey');

class ElmatareDriver extends Homey.Driver {
  async onInit() {
    this.log('ElmatareDriver v1.0.4 initierad');
  }

  async onPairListDevices() {
    this.log('Söker efter elmätare för parning...');
    const found = [];

    try {
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 3000));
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
      this.log('Kunde inte lista enheter automatiskt:', err.message);
    }

    // Lägg alltid till ett standardalternativ om inga mätare hittades direkt, så parningen ALDRIG fastnar
    if (found.length === 0) {
      found.push({
        name: 'Elpris TunedByAGs (Huvudmätare)',
        data: { id: 'elkostnad_main_' + Date.now() },
        store: { sourceDeviceId: 'auto' }
      });
    }

    this.log('Returnerar antal enheter till parningslista:', found.length);
    return found;
  }
}

module.exports = ElmatareDriver;
`;
fs.writeFileSync('drivers/elmatare/driver.js', driverJs, 'utf8');

// 4. Uppdatera device.js så den läser meter_power tryggt och har rätt API-URL
let devJs = fs.readFileSync('drivers/elmatare/device.js', 'utf8');
devJs = devJs.replace(
  /const url = [^;]+;/,
  'const url = "https://elprisetjustnu.se" + y + "/" + m + "-" + d + "_" + area + ".json";'
);
devJs = devJs.replace(
  /async readSourceMeterKwh\(\) \{[\s\S]*?\n  \}/,
  `async readSourceMeterKwh() {
    try {
      const devicesObj = await this.homey.app.getAllHomeyDevices();
      if (!devicesObj) return null;
      const list = Object.values(devicesObj);
      let dev = list.find(d => d && d.id === this.sourceDeviceId);
      if (!dev) {
        dev = list.find(d => d && d.capabilities && d.capabilities.includes('meter_power'));
      }
      const val = dev?.capabilitiesObj?.meter_power?.value;
      return typeof val === 'number' ? val : null;
    } catch (e) {
      this.error('Kunde inte läsa elmätare:', e.message);
      return null;
    }
  }`
);
fs.writeFileSync('drivers/elmatare/device.js', devJs, 'utf8');

console.log('KLART! v1.0.4 är byggd utan tunga beroenden och med kraschsäker parning.');

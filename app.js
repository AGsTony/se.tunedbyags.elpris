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

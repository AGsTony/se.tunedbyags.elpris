'use strict';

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

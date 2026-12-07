module.exports = {

  async importCsvHistory({ homey, body }) {
    const driver = homey.drivers.getDriver('elmatare');
    const devices = driver.getDevices();
    if (!devices || devices.length === 0) {
      throw new Error('Ingen elmätare är tillagd i Homey ännu. Lägg till enheten först.');
    }
    let updated = 0;
    for (const device of devices) {
      await device.importExternalHistory(body);
      updated++;
    }
    return { ok: true, devicesUpdated: updated };
  },

};

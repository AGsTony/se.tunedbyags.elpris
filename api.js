module.exports = {
  async importCsvHistory({ homey, body }) {
    const driver = homey.drivers.getDriver('elmatare');
    const devices = driver.getDevices();
    if (!devices || devices.length === 0) {
      throw new Error('Ingen elmätare är tillagd i Homey ännu. Gå till Enheter -> + -> Ny enhet först.');
    }
    let updated = 0;
    for (const device of devices) {
      await device.importExternalHistory(body);
      updated++;
    }
    return { ok: true, devicesUpdated: updated };
  },

  async saveTibberToken({ homey, body }) {
    const token = (body && body.token ? String(body.token) : '').trim();
    const days = Number(body && body.days ? body.days : 365);
    await homey.settings.set('tibber_token', token);
    await homey.settings.set('tibber_sync_days', days);

    const driver = homey.drivers.getDriver('elmatare');
    const devices = driver.getDevices();
    if (!devices || devices.length === 0) {
      return { ok: true, savedOnly: true, message: 'Token sparad! Lägg nu till enheten Elpris TunedByAGs under Enheter -> + så startar synken automatiskt.' };
    }
    let detectedMarkup = null;
    for (const device of devices) {
      await device.syncFromTibberApi(days, token);
      if (typeof device.history.detectedTibberAddExVatOre === 'number') {
        detectedMarkup = device.history.detectedTibberAddExVatOre;
      }
    }
    return { ok: true, devicesUpdated: devices.length, detectedMarkup };
  }
};

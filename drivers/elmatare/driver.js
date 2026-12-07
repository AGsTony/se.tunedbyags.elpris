'use strict';
const Homey = require('homey');

class ElmatareDriver extends Homey.Driver {
  async onInit() {
    this.log('ElmatareDriver v1.0.7 redo');
  }

  async onPairListDevices() {
    return [
      {
        name: 'Elpris TunedByAGs (Tibber & E.ON)',
        data: { id: 'elpris_tunedbyags_main' }
      }
    ];
  }
}

module.exports = ElmatareDriver;

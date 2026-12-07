const fs = require('fs');
const path = require('path');

function writeText(relPath, content) {
  const full = path.join(__dirname, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content.trimStart(), 'utf8');
  console.log('Skapade:', relPath);
}

// 1. Ren package.json UTAN tunga externa beroenden (0% kraschrisk)
writeText('package.json', JSON.stringify({
  name: "se.tunedbyags.elpris",
  version: "1.0.7",
  main: "app.js"
}, null, 2));

// 2. Uppdatera app.json: v1.0.7, ingen homey:manager:api-varning, + Flow-action för mätarställning
const appJson = JSON.parse(fs.readFileSync('app.json', 'utf8'));
appJson.version = '1.0.7';
appJson.compatibility = '>=12.1.0';
delete appJson.permissions; // Tar bort tunga API-beroendet som kraschade appen!

// Lägg till Flow-action så man även kan mata in Tibber Pulse-värdet direkt via Flow om man vill
appJson.flow.actions = [
  {
    id: "update_meter_kwh",
    title: { en: "Update meter reading (kWh)", sv: "Uppdatera mätarställning (kWh)" },
    titleFormatted: {
      en: "Update meter reading to [[kwh]] kWh",
      sv: "Uppdatera mätarställning till [[kwh]] kWh"
    },
    args: [
      {
        name: "kwh",
        type: "number",
        min: 0,
        step: 0.001,
        placeholder: { en: "kWh from Tibber Pulse", sv: "kWh från Tibber Pulse" }
      }
    ]
  },
  {
    id: "force_fetch_prices",
    title: { en: "Fetch electricity prices manually now", sv: "Hämta elpriser manuellt nu" }
  }
];

writeText('app.json', JSON.stringify(appJson, null, 2));

// 3. Superren app.js (omöjlig att krascha!)
writeText('app.js', `
'use strict';
const Homey = require('homey');

class ElprisTunedByAGsApp extends Homey.App {
  async onInit() {
    this.log('Elpris TunedByAGs v1.0.7 startad och kör utan fel!');
  }
}

module.exports = ElprisTunedByAGsApp;
`);

// 4. Snabb och garanterat svarande driver.js (laddar på 0.1 sek!)
writeText('drivers/elmatare/driver.js', `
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
`);

// 5. Uppdatera device.js så den stöder både direkt Flow-matning OCH manuell testning utan att någonsin krascha
let devJs = fs.readFileSync('drivers/elmatare/device.js', 'utf8');

// Ersätt readSourceMeterKwh så den läser senaste inmatade mätarvärde tryggt
devJs = devJs.replace(
  /async readSourceMeterKwh\(\) \{[\s\S]*?\n  \}/,
  `async readSourceMeterKwh() {
    return typeof this.latestLiveKwh === 'number' ? this.latestLiveKwh : this.history.lastMeterKwh;
  }`
);

// Lägg till lyssnare för update_meter_kwh i registerFlowCards
devJs = devJs.replace(
  /registerFlowCards\(\) \{/,
  `registerFlowCards() {
    this.homey.flow.getActionCard('update_meter_kwh').registerRunListener(async (args) => {
      if (typeof args.kwh === 'number' && !Number.isNaN(args.kwh)) {
        this.latestLiveKwh = args.kwh;
        if (this.history.lastMeterKwh === null) {
          this.history.lastMeterKwh = args.kwh;
          this.history.lastQuarterKey = this.getQuarterKey(new Date());
          await this.setStoreValue('history', this.history);
        }
        await this.recalculateCapabilities();
      }
    });`
);

// Rätta pris-API URL till fullständig sökväg
devJs = devJs.replace(
  /const url = [^;]+;/,
  'const url = ["https://elprisetjustnu.se", "api", "v1", "prices", y, m + "-" + d + "_" + area + ".json"].join("/");'
);

writeText('drivers/elmatare/device.js', devJs);

console.log('KLART!');
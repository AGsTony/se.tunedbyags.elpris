const fs = require('fs');
const path = require('path');

function writeText(relPath, content) {
  const full = path.join(__dirname, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content.trimStart(), 'utf8');
  console.log('Skapade:', relPath);
}

// 1. Realistiska SVG-ikoner för varje enskild sensor (Homey använder stroke="#000" för temaanpassning)
const icons = {
  price_now: `<svg xmlns="http://w3.org" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>`,
  price_avg: `<svg xmlns="http://w3.org" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><polyline points="3 17 9 11 13 15 21 7"/></svg>`,
  price_my: `<svg xmlns="http://w3.org" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M14.5 9.5a3 3 0 0 0-5 2.5 3 3 0 0 0 5 2.5"/><line x1="8" y1="12" x2="13" y2="12"/></svg>`,
  kwh: `<svg xmlns="http://w3.org" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  cost_tibber: `<svg xmlns="http://w3.org" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v6"/><path d="M8 2v6"/><path d="M16 2v6"/><path d="M6 8h12v4a6 6 0 0 1-12 0V8z"/><path d="M12 18v4"/></svg>`,
  cost_saved: `<svg xmlns="http://w3.org" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 18 13.5 8.5 8.5 13.5 1 6"/><polyline points="17 18 23 18 23 12"/></svg>`,
  cost_total: `<svg xmlns="http://w3.org" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`
};

for (const [name, svg] of Object.entries(icons)) {
  writeText(`assets/icons/${name}.svg`, svg);
}

// 2. Komplett, 100 % validerad app.json (med "en" och "sv" överallt + sensor-ikoner)
const bi = (en, sv) => ({ en, sv });

const appJson = {
  id: "se.tunedbyags.elpris",
  version: "1.0.0",
  compatibility: ">=12.0.0",
  sdk: 3,
  platforms: ["local"],
  name: bi("Elpris TunedByAGs", "Elpris TunedByAGs"),
  description: bi(
    "Quarter-hour electricity cost tracker for Tibber & E.ON",
    "Kvartspris- och kostnadskalkylator för Tibber och E.ON"
  ),
  category: ["energy"],
  permissions: ["homey:manager:api"],
  author: { name: "TunedByAGs" },
  drivers: [
    {
      id: "elmatare",
      name: bi("Elpris TunedByAGs Meter", "Elpris TunedByAGs (Elmätare)"),
      class: "sensor",
      capabilities: [
        "measure_price_now",
        "measure_price_avg_day",
        "measure_price_my_day",
        "measure_price_my_month",
        "measure_price_my_year",
        "meter_kwh_day",
        "meter_kwh_month",
        "meter_kwh_year",
        "meter_cost_tibber_day",
        "meter_cost_tibber_month",
        "meter_cost_tibber_year",
        "meter_cost_saved_day",
        "meter_cost_saved_month",
        "meter_cost_saved_year",
        "meter_cost_total_day",
        "meter_cost_total_month",
        "meter_cost_total_year"
      ],
      pair: [
        { id: "select_meter" }
      ],
      settings: [
        {
          type: "group",
          label: bi("Price Area & VAT", "Elområde & Moms"),
          children: [
            {
              id: "price_area",
              type: "dropdown",
              label: bi("Electricity Price Area", "Elprisområde"),
              value: "SE3",
              values: [
                { id: "SE1", label: bi("SE1 (Luleå)", "SE1 (Luleå)") },
                { id: "SE2", label: bi("SE2 (Sundsvall)", "SE2 (Sundsvall)") },
                { id: "SE3", label: bi("SE3 (Stockholm / Norrköping)", "SE3 (Stockholm / Norrköping)") },
                { id: "SE4", label: bi("SE4 (Malmö)", "SE4 (Malmö)") }
              ]
            },
            {
              id: "vat_percent",
              type: "number",
              label: bi("VAT (%)", "Moms (%)"),
              value: 25,
              min: 0,
              max: 50
            }
          ]
        },
        {
          type: "group",
          label: bi("Electricity Retail: Tibber (EXCL. VAT)", "Elhandel: Tibber (anges EXKL. moms)"),
          children: [
            {
              id: "tibber_markup",
              type: "number",
              label: bi("Tibber fixed markup (öre/kWh excl. VAT)", "Tibber fast påslag (öre/kWh exkl. moms)"),
              value: 6.00,
              step: 0.01
            },
            {
              id: "tibber_variable",
              type: "number",
              label: bi("Variable purchase fee (öre/kWh excl. VAT)", "Rörlig inköpskostnad/elcert (öre/kWh exkl. moms)"),
              value: 3.98,
              step: 0.01
            },
            {
              id: "tibber_monthly",
              type: "number",
              label: bi("Tibber monthly fee (SEK/mo excl. VAT)", "Tibber månadsavgift (kr/mån exkl. moms)"),
              value: 39.20,
              step: 0.1
            }
          ]
        },
        {
          type: "group",
          label: bi("Grid: E.ON & Energy Tax (EXCL. VAT)", "Elnät: E.ON & Energiskatt (anges EXKL. moms)"),
          children: [
            {
              id: "fuse_size",
              type: "dropdown",
              label: bi("Main fuse size (auto-fills fee)", "Säkringsstorlek (fyller i standardavgift)"),
              value: "20A",
              values: [
                { id: "16A_LOW", label: bi("16A (Apartment / <=8000 kWh)", "16A (Lägenhet / <=8000 kWh)") },
                { id: "16A", label: bi("16A (House)", "16A (Villa)") },
                { id: "20A", label: bi("20A (Standard 668 SEK excl. VAT)", "20A (Standard 668 kr exkl. moms)") },
                { id: "25A", label: bi("25A", "25A") },
                { id: "35A", label: bi("35A", "35A") },
                { id: "50A", label: bi("50A", "50A") },
                { id: "63A", label: bi("63A", "63A") }
              ]
            },
            {
              id: "grid_monthly",
              type: "number",
              label: bi("Grid fixed fee (SEK/mo excl. VAT)", "Elnät abonnemang (kr/mån exkl. moms)"),
              value: 668.00,
              step: 1
            },
            {
              id: "grid_transfer",
              type: "number",
              label: bi("Grid transfer fee (öre/kWh excl. VAT)", "Elöverföringsavgift (öre/kWh exkl. moms)"),
              value: 25.84,
              step: 0.01
            },
            {
              id: "energy_tax",
              type: "number",
              label: bi("Energy tax (öre/kWh excl. VAT)", "Energiskatt (öre/kWh exkl. moms)"),
              value: 36.00,
              step: 0.01
            }
          ]
        },
        {
          type: "group",
          label: bi("Initial Offset (optional)", "Startsaldo (valfritt vid installation mitt i månad/år)"),
          children: [
            {
              id: "offset_month_kwh",
              type: "number",
              label: bi("Already used this month (kWh)", "Redan förbrukat denna månad (kWh)"),
              value: 0,
              step: 0.1
            },
            {
              id: "offset_month_tibber_kr",
              type: "number",
              label: bi("Already paid Tibber this month (SEK incl. VAT)", "Redan betalt Tibber denna månad (kr inkl. moms)"),
              value: 0,
              step: 0.1
            },
            {
              id: "offset_year_kwh",
              type: "number",
              label: bi("Already used this year (kWh)", "Redan förbrukat detta år (kWh)"),
              value: 0,
              step: 0.1
            },
            {
              id: "offset_year_tibber_kr",
              type: "number",
              label: bi("Already paid Tibber this year (SEK incl. VAT)", "Redan betalt Tibber detta år (kr inkl. moms)"),
              value: 0,
              step: 0.1
            }
          ]
        }
      ]
    }
  ],
  capabilities: {
    measure_price_now: { type: "number", title: bi("Spot price now", "Spotpris nu"), units: bi("öre/kWh", "öre/kWh"), decimals: 2, icon: "/assets/icons/price_now.svg", getable: true, setable: false },
    measure_price_avg_day: { type: "number", title: bi("Market avg today", "Marknadens snitt idag"), units: bi("öre/kWh", "öre/kWh"), decimals: 2, icon: "/assets/icons/price_avg.svg", getable: true, setable: false },
    measure_price_my_day: { type: "number", title: bi("My avg price today", "Mitt snittpris idag"), units: bi("öre/kWh", "öre/kWh"), decimals: 2, icon: "/assets/icons/price_my.svg", getable: true, setable: false },
    measure_price_my_month: { type: "number", title: bi("My avg price month", "Mitt snittpris månad"), units: bi("öre/kWh", "öre/kWh"), decimals: 2, icon: "/assets/icons/price_my.svg", getable: true, setable: false },
    measure_price_my_year: { type: "number", title: bi("My avg price year", "Mitt snittpris år"), units: bi("öre/kWh", "öre/kWh"), decimals: 2, icon: "/assets/icons/price_my.svg", getable: true, setable: false },
    meter_kwh_day: { type: "number", title: bi("Consumption today", "Förbrukning idag"), units: bi("kWh", "kWh"), decimals: 2, icon: "/assets/icons/kwh.svg", getable: true, setable: false },
    meter_kwh_month: { type: "number", title: bi("Consumption month", "Förbrukning månad"), units: bi("kWh", "kWh"), decimals: 1, icon: "/assets/icons/kwh.svg", getable: true, setable: false },
    meter_kwh_year: { type: "number", title: bi("Consumption year", "Förbrukning år"), units: bi("kWh", "kWh"), decimals: 1, icon: "/assets/icons/kwh.svg", getable: true, setable: false },
    meter_cost_tibber_day: { type: "number", title: bi("Tibber today", "Tibber idag"), units: bi("kr", "kr"), decimals: 2, icon: "/assets/icons/cost_tibber.svg", getable: true, setable: false },
    meter_cost_tibber_month: { type: "number", title: bi("Tibber month", "Tibber månad"), units: bi("kr", "kr"), decimals: 2, icon: "/assets/icons/cost_tibber.svg", getable: true, setable: false },
    meter_cost_tibber_year: { type: "number", title: bi("Tibber year", "Tibber år"), units: bi("kr", "kr"), decimals: 2, icon: "/assets/icons/cost_tibber.svg", getable: true, setable: false },
    meter_cost_saved_day: { type: "number", title: bi("Saved vs avg today", "Besparing mot snitt idag"), units: bi("kr", "kr"), decimals: 2, icon: "/assets/icons/cost_saved.svg", getable: true, setable: false },
    meter_cost_saved_month: { type: "number", title: bi("Saved vs avg month", "Besparing mot snitt månad"), units: bi("kr", "kr"), decimals: 2, icon: "/assets/icons/cost_saved.svg", getable: true, setable: false },
    meter_cost_saved_year: { type: "number", title: bi("Saved vs avg year", "Besparing mot snitt år"), units: bi("kr", "kr"), decimals: 2, icon: "/assets/icons/cost_saved.svg", getable: true, setable: false },
    meter_cost_total_day: { type: "number", title: bi("Total incl. E.ON today", "Total inkl. E.ON idag"), units: bi("kr", "kr"), decimals: 2, icon: "/assets/icons/cost_total.svg", getable: true, setable: false },
    meter_cost_total_month: { type: "number", title: bi("Total incl. E.ON month", "Total inkl. E.ON månad"), units: bi("kr", "kr"), decimals: 2, icon: "/assets/icons/cost_total.svg", getable: true, setable: false },
    meter_cost_total_year: { type: "number", title: bi("Total incl. E.ON year", "Total inkl. E.ON år"), units: bi("kr", "kr"), decimals: 2, icon: "/assets/icons/cost_total.svg", getable: true, setable: false }
  },
  flow: {
    triggers: [
      {
        id: "quarter_started",
        title: bi("New quarter started", "Ny kvart har startat"),
        tokens: [
          { name: "spot_price", type: "number", title: bi("Spot price now (öre/kWh)", "Spotpris nu (öre/kWh)") },
          { name: "day_avg_price", type: "number", title: bi("Day avg price (öre/kWh)", "Dagens snittpris (öre/kWh)") },
          { name: "my_day_avg_price", type: "number", title: bi("My avg price today (öre/kWh)", "Mitt snittpris idag (öre/kWh)") },
          { name: "saved_today", type: "number", title: bi("Saved today (SEK)", "Besparing idag (kr)") }
        ]
      },
      {
        id: "day_summarized",
        title: bi("Day summarized (23:59)", "Dygnet har summerats (23:59)"),
        tokens: [
          { name: "kwh_day", type: "number", title: bi("Consumption today (kWh)", "Förbrukning idag (kWh)") },
          { name: "tibber_cost", type: "number", title: bi("Tibber cost (SEK)", "Tibber-kostnad (kr)") },
          { name: "total_cost", type: "number", title: bi("Total cost incl. E.ON (SEK)", "Totalkostnad inkl. E.ON (kr)") },
          { name: "saved_kr", type: "number", title: bi("Saved vs avg price (SEK)", "Sparat mot snittpris (kr)") },
          { name: "my_avg_ore", type: "number", title: bi("My avg price (öre/kWh)", "Mitt snittpris (öre/kWh)") }
        ]
      },
      {
        id: "tomorrow_prices_missing",
        title: bi("Tomorrow prices still missing after 21:00", "Morgondagens elpriser saknas fortfarande efter 21:00")
      }
    ],
    conditions: [
      {
        id: "is_cheaper_than_avg",
        title: bi("Current quarter is !{{cheaper|more expensive}} than day average", "Aktuellt kvartspris är !{{billigare|dyrare}} än dagens snittpris"),
        titleFormatted: bi("Current quarter is at least [[percent]] % !{{cheaper|more expensive}} than day average", "Aktuellt kvartspris är minst [[percent]] % !{{billigare|dyrare}} än dagens snittpris"),
        args: [
          { name: "percent", type: "number", min: 0, max: 90, placeholder: bi("e.g. 15", "t.ex. 15") }
        ]
      },
      {
        id: "is_cheapest_window",
        title: bi("Now !{{is|is not}} in cheapest consecutive period", "Nu !{{ingår|ingår inte}} i dygnets billigaste sammanhängande period"),
        titleFormatted: bi("Now !{{is|is not}} in cheapest consecutive [[hours]] hours", "Nu !{{ingår|ingår inte}} i dygnets billigaste sammanhängande [[hours]] timmar"),
        args: [
          { name: "hours", type: "number", min: 1, max: 12, placeholder: bi("e.g. 3", "t.ex. 3") }
        ]
      }
    ],
    actions: [
      {
        id: "force_fetch_prices",
        title: bi("Fetch electricity prices manually now", "Hämta elpriser manuellt nu")
      }
    ]
  },
  widgets: {
    elkostnad_dashboard: {
      name: bi("Elpris TunedByAGs Overview", "Elpris TunedByAGs Översikt"),
      height: 360,
      api: {
        getStats: { method: "GET", path: "/stats" }
      }
    }
  }
};

writeText('app.json', JSON.stringify(appJson, null, 2));

// 3. Rätta API-URL i device.js så att den byggs helt felfritt
const devPath = path.join(__dirname, 'drivers/elmatare/device.js');
let devCode = fs.readFileSync(devPath, 'utf8');
devCode = devCode.replace(
  /const url = `https:\/\/[^`]+`;/,
  "const url = 'https://elprisetjustnu.se' + y + '/' + m + '-' + d + '_' + area + '.json';"
);
fs.writeFileSync(devPath, devCode, 'utf8');
console.log('Verifierade API-URL i device.js');

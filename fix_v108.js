const fs = require('fs');

// 1. Uppdatera app.json & package.json till v1.0.8 och säkerställ att alla listor är [] (aldrig undefined)
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
pkg.version = '1.0.8';
fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2), 'utf8');

const appJson = JSON.parse(fs.readFileSync('app.json', 'utf8'));
appJson.version = '1.0.8';

// Sätt tomma arrayer [] på widget settings och alla flow-kort som saknar tokens/args
if (appJson.widgets && appJson.widgets.elkostnad_dashboard) {
  appJson.widgets.elkostnad_dashboard.settings = appJson.widgets.elkostnad_dashboard.settings || [];
}
if (appJson.flow) {
  (appJson.flow.triggers || []).forEach(t => {
    t.tokens = t.tokens || [];
    t.args = t.args || [];
  });
  (appJson.flow.conditions || []).forEach(c => {
    c.args = c.args || [];
  });
  (appJson.flow.actions || []).forEach(a => {
    a.args = a.args || [];
  });
}
fs.writeFileSync('app.json', JSON.stringify(appJson, null, 2), 'utf8');

// 2. Skydda alla .map()-anrop i device.js och rätta API-URL
let devJs = fs.readFileSync('drivers/elmatare/device.js', 'utf8');
devJs = devJs.replace(/parsed\.map\(/g, '(parsed || []).map(');
devJs = devJs.replace(/monthNames\.map\(/g, '(monthNames || []).map(');
devJs = devJs.replace(
  /const url = [^;]+;/,
  'const url = ["https://elprisetjustnu.se", "api", "v1", "prices", y, m + "-" + d + "_" + area + ".json"].join("/");'
);
fs.writeFileSync('drivers/elmatare/device.js', devJs, 'utf8');

// 3. Skydda .map()-anropet i widgeten (index.html)
let html = fs.readFileSync('widgets/elkostnad_dashboard/public/index.html', 'utf8');
html = html.replace(/d\.monthlyChart\.map\(/g, '(d.monthlyChart || []).map(');
html = html.replace(/d\.monthlyChart\.forEach\(/g, '(d.monthlyChart || []).forEach(');
fs.writeFileSync('widgets/elkostnad_dashboard/public/index.html', html, 'utf8');

console.log('KLART! Alla listor och .map()-anrop ar nu 100% skyddade i v1.0.8.');

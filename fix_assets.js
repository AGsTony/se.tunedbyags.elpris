const fs = require('fs');
const path = require('path');

function writeBin(relPath, base64) {
  const full = path.join(__dirname, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, Buffer.from(base64, 'base64'));
  console.log('Skapade bild:', relPath);
}

function writeText(relPath, content) {
  const full = path.join(__dirname, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content.trimStart(), 'utf8');
  console.log('Skapade fil:', relPath);
}

// 1x1 giltig PNG-pixel för widget-previews och app-ikoner
const tinyPng = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

// Enkel blixt-ikon i SVG för appen och drivrutinen
const boltSvg = `<svg xmlns="http://w3.org" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="22" fill="#00b875"/>
  <path d="M56 15L25 56h23l-4 29 31-41H52l4-29z" fill="#ffffff"/>
</svg>`;

// Widget preview-bilder som Homey CLI kräver
writeBin('widgets/elkostnad_dashboard/preview-light.png', tinyPng);
writeBin('widgets/elkostnad_dashboard/preview-dark.png', tinyPng);

// App- och drivrutinsikoner
writeText('assets/icon.svg', boltSvg);
writeText('drivers/elmatare/assets/icon.svg', boltSvg);
writeBin('assets/images/small.png', tinyPng);
writeBin('assets/images/large.png', tinyPng);
writeBin('assets/images/xlarge.png', tinyPng);
writeBin('drivers/elmatare/assets/images/small.png', tinyPng);
writeBin('drivers/elmatare/assets/images/large.png', tinyPng);
writeBin('drivers/elmatare/assets/images/xlarge.png', tinyPng);

// Säkerställ exakt korrekt URL till Elpriset just nu API i device.js
const devPath = path.join(__dirname, 'drivers/elmatare/device.js');
let devCode = fs.readFileSync(devPath, 'utf8');
devCode = devCode.replace(
  /const url = `https:\/\/[^`]+`;/,
  'const url = `https://elprisetjustnu.se{y}/${m}-${d}_${area}.json`;'
);
fs.writeFileSync(devPath, devCode, 'utf8');
console.log('Uppdaterade pris-API URL i device.js');

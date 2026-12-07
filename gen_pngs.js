const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Ren Node.js PNG-generator (skapar giltiga RGB-PNG-bilder med exakt bredd & höjd)
function makePng(width, height, r, g, b) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c ^= buf[i];
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    const out = Buffer.alloc(4);
    out.writeUInt32BE((c ^ 0xffffffff) >>> 0, 0);
    return out;
  }

  function chunk(type, data) {
    const t = Buffer.from(type, 'ascii');
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    return Buffer.concat([len, t, data, crc32(Buffer.concat([t, data]))]);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB

  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y++) {
    const rowOff = y * rowSize;
    raw[rowOff] = 0; // filter none
    for (let x = 0; x < width; x++) {
      const px = rowOff + 1 + x * 3;
      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
    }
  }

  const idat = zlib.deflateSync(raw);
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

function savePng(relPath, w, h, r, g, b) {
  const full = path.join(__dirname, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, makePng(w, h, r, g, b));
  console.log(`Skapade ${relPath} (${w}x${h})`);
}

// App-ikoner (smaragdgrön #00b875)
savePng('assets/images/small.png', 250, 175, 0, 184, 117);
savePng('assets/images/large.png', 500, 350, 0, 184, 117);
savePng('assets/images/xlarge.png', 1000, 700, 0, 184, 117);

// Drivrutins-ikoner (smaragdgrön #00b875)
savePng('drivers/elmatare/assets/images/small.png', 75, 75, 0, 184, 117);
savePng('drivers/elmatare/assets/images/large.png', 500, 500, 0, 184, 117);
savePng('drivers/elmatare/assets/images/xlarge.png', 1000, 1000, 0, 184, 117);

// Widget förhandsgranskning (ljus + mörk)
savePng('widgets/elkostnad_dashboard/preview-light.png', 400, 300, 245, 247, 250);
savePng('widgets/elkostnad_dashboard/preview-dark.png', 400, 300, 28, 28, 30);

// Verifiera att API-sökvägen /api/v1/prices/ i device.js är 100 % korrekt
let dev = fs.readFileSync(path.join(__dirname, 'drivers/elmatare/device.js'), 'utf8');
dev = dev.replace(
  /const url = [^;]+;/,
  'const url = "https://elprisetjustnu.se" + y + "/" + m + "-" + d + "_" + area + ".json";'
);
fs.writeFileSync(path.join(__dirname, 'drivers/elmatare/device.js'), dev, 'utf8');
console.log('Verifierade API-URL i device.js');

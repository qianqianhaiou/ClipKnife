'use strict';
const fs = require('node:fs');
const path = require('node:path');

function dimensions(bytes) {
  if (bytes.readUInt32LE(0) === 0x00010000 && bytes.readUInt16LE(4) > 0) return [bytes[6] || 256, bytes[7] || 256];
  if (bytes.subarray(1, 4).toString() === 'PNG') return [bytes.readUInt32BE(16), bytes.readUInt32BE(20)];
  if (bytes.subarray(0, 3).toString() === 'GIF') return [bytes.readUInt16LE(6), bytes.readUInt16LE(8)];
  if (bytes.subarray(8, 12).toString() === 'WEBP') {
    const type = bytes.subarray(12, 16).toString();
    if (type === 'VP8X') return [1 + bytes.readUIntLE(24, 3), 1 + bytes.readUIntLE(27, 3)];
    if (type === 'VP8 ') return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
    if (type === 'VP8L') {
      const bits = bytes.readUInt32LE(21);
      return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
    }
  }
  if (bytes.readUInt16BE(0) === 0xffd8) {
    for (let offset = 2; offset + 8 < bytes.length;) {
      if (bytes[offset++] !== 0xff) throw new Error('Invalid JPEG marker');
      while (bytes[offset] === 0xff) offset++;
      const marker = bytes[offset++];
      if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) return [bytes.readUInt16BE(offset + 5), bytes.readUInt16BE(offset + 3)];
      if (marker === 0xda || marker === 0xd9) break;
      const size = bytes.readUInt16BE(offset);
      if (size < 2) throw new Error('Invalid JPEG segment');
      offset += size;
    }
  }
  throw new Error('Unsupported or malformed image');
}
function collect(root) {
  const result = {};
  function visit(directory) {
    for (const entry of fs.readdirSync(path.join(root, directory), { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
      const file = `${directory}/${entry.name}`;
      if (entry.isDirectory()) visit(file);
      else if (/\.(png|jpe?g|webp|gif|ico)$/i.test(file)) {
        const [width, height] = dimensions(fs.readFileSync(path.join(root, file)));
        if (!(width > 0 && height > 0)) throw new Error(`Invalid dimensions: ${file}`);
        result[file.slice('docs/'.length)] = { width, height };
      }
    }
  }
  visit('docs/assets');
  return result;
}
module.exports = { dimensions, collect };
if (require.main === module) {
  const root = path.resolve(__dirname, '..');
  const output = `${JSON.stringify(collect(root), null, 2)}\n`;
  const target = path.join(root, 'docs/assets/image-dimensions.json');
  if (process.argv.length === 3 && process.argv[2] === '--write') fs.writeFileSync(target, output);
  else if (process.argv.length !== 3 || process.argv[2] !== '--check') throw new Error('Use --check or --write');
  else if (fs.readFileSync(target, 'utf8') !== output) throw new Error('Image metadata is stale');
  console.log('Image dimensions verified');
}

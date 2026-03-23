const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const iconsDir = path.join(__dirname, '..', 'icons');
fs.mkdirSync(iconsDir, { recursive: true });

const color = [45, 90, 39]; // #2d5a27
const sizes = [192, 512];

sizes.forEach(size => {
  sharp({
    create: {
      width: size,
      height: size,
      channels: 3,
      background: { r: color[0], g: color[1], b: color[2] }
    }
  })
    .png()
    .toFile(path.join(iconsDir, `icon-${size}.png`))
    .then(() => console.log(`Created icon-${size}.png`))
    .catch(err => console.error(err));
});

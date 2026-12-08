// Crop only the offscreen sides of the existing cover image for portrait screens.
// The original remains untouched, and desktop still uses its existing variants.
const sharp = require('sharp');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
(async () => {
    const input = path.join(root, 'builds/KolaniiProject/KolaniiRender15.webp');
    const {width, height} = await sharp(input).metadata();
    const cropWidth = Math.floor(height * 3 / 4);
    for (const size of [480, 960, 1280]) {
        const output = path.join(root, `assets/images/responsive/KolaniiProject/hero-portrait-${size}.webp`);
        fs.mkdirSync(path.dirname(output), {recursive:true});
        await sharp(input).extract({left:Math.floor((width-cropWidth)/2),top:0,width:cropWidth,height})
            .resize({width:size}).webp({quality:88,effort:6}).toFile(output);
    }
})().catch(error => {console.error(error); process.exitCode=1;});

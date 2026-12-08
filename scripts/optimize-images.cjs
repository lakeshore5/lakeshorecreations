// Optional asset preparation tool; generated pages have no runtime dependencies.
// Install sharp outside the repository and set NODE_PATH as documented in README.md.
const sharp = require('sharp');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
(async () => {
for (const [size, name] of [[32, 'favicon-32.png'], [180, 'apple-touch-icon.png'], [512, 'logo-512.png']]) {
 await sharp(root + '/assets/images/Logo.png').resize(size, size, {fit:'contain'}).png().toFile(root + '/assets/images/' + name);
}
await sharp(root + '/assets/images/Logo.png').resize(96, 96, {fit:'contain'}).webp({quality:95}).toFile(root + '/assets/images/logo-96.webp');
const manifest={};
for(const folder of fs.readdirSync(root+'/builds')){
 if(!fs.statSync(root+'/builds/'+folder).isDirectory())continue;
 for(const file of fs.readdirSync(root+'/builds/'+folder).filter(n=>n.endsWith('.webp'))){
  const input=`builds/${folder}/${file}`;const metadata=await sharp(root+'/'+input).metadata();
  const revision=crypto.createHash('sha256').update(fs.readFileSync(root+'/'+input)).digest('hex').slice(0,12);
  const widths=file==='KolaniiRender15.webp'?[640,1280,2560]:[640,1280];const variants=[];
  for(const width of widths.filter(w=>w<metadata.width)){
   const output=`assets/images/responsive/${folder}/${path.parse(file).name}-${revision}-${width}.webp`;
   fs.mkdirSync(path.dirname(root+'/'+output),{recursive:true});
   await sharp(root+'/'+input).resize({width,withoutEnlargement:true}).webp({quality:88,effort:4}).toFile(root+'/'+output);
   variants.push({path:output,width});
  }
  variants.push({path:input,width:metadata.width});manifest[input]=variants;
 }
}
fs.writeFileSync(root+'/data/responsive-images.json',JSON.stringify(manifest,null,2)+'\n');
const covers=JSON.parse(fs.readFileSync(root+'/data/projects.json','utf8')).map(p=>({id:'project-'+p.id,file:`builds/${p.folder}/${p.mainImage}`}));
const vm=require('node:vm');const ctx={window:{}};vm.createContext(ctx);vm.runInContext(fs.readFileSync(root+'/shared/builders.js','utf8'),ctx);
covers.push(...ctx.window.Builders.map(b=>({id:'builder-'+b.name.toLowerCase(),file:`builds/${b.folder}/${b.cover}`})),{id:'kolanii',file:'builds/KolaniiProject/KolaniiRender15.webp'});
fs.mkdirSync(root+'/assets/images/social',{recursive:true});
for(const cover of covers) await sharp(root+'/'+cover.file).resize(1200,630,{fit:'cover'}).jpeg({quality:90,mozjpeg:true}).toFile(`${root}/assets/images/social/${cover.id}.jpg`);
console.log(`Created responsive images for ${Object.keys(manifest).length} originals and ${covers.length} social previews.`);

})().catch(error => { console.error(error); process.exitCode = 1; });

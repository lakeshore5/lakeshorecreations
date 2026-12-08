const {chromium}=require('playwright');
const fs=require('fs');
const path=require('path');
const root=path.resolve(__dirname,'..');
const previewOrigin=process.argv[2] || 'http://127.0.0.1:8783';
const baselineOrigin=process.argv[3];
(async()=>{
 const browser=await chromium.launch({...(process.env.MYTHOS_CHROME_PATH?{executablePath:process.env.MYTHOS_CHROME_PATH}:{}),headless:true});
 const results=[];
 const redirects=JSON.parse(fs.readFileSync(root+'/data/project-redirects.json')); 
 const projects=JSON.parse(fs.readFileSync(root+'/data/projects.json'));
 const byImage=new Map(projects.flatMap(p=>p.images.map(f=>[p.folder+'/'+f,p])));
 fs.mkdirSync(root+'/reports/authority-screenshots',{recursive:true});
 const routes=['/','/portfolio.html','/builders.html','/about.html','/contact.html','/services.html',...fs.readdirSync(root+'/builders').filter(x=>x.endsWith('.html')).map(x=>'/builders/'+x),...fs.readdirSync(root+'/projects').filter(x=>x.endsWith('.html')).map(x=>'/projects/'+x).filter(x=>!redirects[x.slice(1)]),...fs.readdirSync(root+'/services').filter(x=>x.endsWith('.html')).map(x=>'/services/'+x)];
 for(const width of [390,820,1440]){
  const context=await browser.newContext({viewport:{width,height:900}});
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  for(const route of routes){
   const response=await page.goto(previewOrigin+route,{waitUntil:'load'});
   const stats=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth+1,h1:document.querySelectorAll('h1').length,main:document.querySelectorAll('main').length,broken:[...document.images].filter(i=>i.currentSrc&&i.complete&&!i.naturalWidth).map(i=>i.src)}));
   if(!route.startsWith('/projects/') && await page.locator('script[src*="project-gallery"], script[src*="portfolio-page"], dialog').count())throw new Error('Popup code on '+route);
   if(await page.locator('.team-back').count())throw new Error('Hero back link remains '+route);
   if(response.status()!==200||stats.overflow||stats.h1!==1||stats.main!==1||stats.broken.length||errors.length)throw new Error(JSON.stringify({width,route,status:response.status(),stats,errors}));
   results.push({width,route,...stats});
  }
  for(const [name,route] of [['home','/'],['profile','/builders/lakeshore5.html'],['project','/projects/kolanii-project.html'],['single-project','/projects/woman-organic.html'],['service','/services/content-creators.html']]){
   await page.goto(previewOrigin+route);await page.waitForTimeout(1800);await page.screenshot({path:root+`/reports/authority-screenshots/${name}-${width}.png`,fullPage:true});
  }
  await context.close();
 }
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.goto(previewOrigin+'/portfolio.html');
 const projectCards=page.locator('[data-project][href^="projects/"]');
 if(await projectCards.count()!==projects.length)throw new Error('Every project needs a portfolio page link');
 for(const p of projects){
  if(await page.locator(`[data-project="${p.id}"]`).getAttribute('href')!=='projects/'+p.id+'.html')throw new Error('Wrong project link '+p.id);
 }
 for(const id of ['loriostrond','woman-organic','reflections','death-star','bone-immersive','blackthorn-hideout']){
  await page.goto(previewOrigin+'/portfolio.html');
  await page.locator(`[data-project="${id}"]`).click();
  await page.waitForURL('**/projects/'+id+'.html');
  if(await page.locator('dialog[open]').count())throw new Error('Portfolio card opened viewer');
 }
 for(const route of routes.filter(r=>r.startsWith('/builders/'))){
  await page.goto(previewOrigin+route);
  const links=await page.locator('.builder-projects a').evaluateAll(as=>as.map(a=>({href:a.getAttribute('href'),src:decodeURIComponent(a.querySelector('img').getAttribute('src')).replace(/^builds\//,'')})));
  for(const link of links)if(link.href!=='projects/'+byImage.get(link.src).id+'.html')throw new Error('Wrong builder artwork destination '+link.src);
 }
 await page.goto(previewOrigin+'/builders/nitm.html');
 await page.locator('[data-project="reflections"]').click();await page.waitForURL('**/projects/reflections.html');
 await page.goto(previewOrigin+'/');
 const showcase=page.locator('.carousel-slide a').first();
 const showcaseURL=await showcase.getAttribute('href');await showcase.evaluate(a=>a.click());await page.waitForURL('**/'+showcaseURL);
 for(const [label,origin] of [...(baselineOrigin?[['before',baselineOrigin]]:[]),['after',previewOrigin]]){
  await page.goto(origin+'/');await page.waitForTimeout(1800);await page.screenshot({path:root+`/reports/authority-screenshots/hero-${label}.png`});
 }
 for(const id of ['kolanii-project','woman-organic']){
  await page.goto(previewOrigin+'/projects/'+id+'.html');
  const artwork=page.locator('.builder-gallery a').first();
  const href=await artwork.getAttribute('href');
  await artwork.click();await page.locator('dialog[open]').waitFor();
  await page.keyboard.press('Escape');
  if(await page.locator('dialog[open]').count())throw new Error('Preview did not close');
  await artwork.click();await page.getByRole('button',{name:'Close gallery',exact:true}).click();
 }
 await page.goto(previewOrigin+'/builder.html?builder=lakeshore5');await page.waitForURL('**/builders/lakeshore5.html');
 await page.setViewportSize({width:390,height:844});await page.goto(previewOrigin+'/');
 await page.locator('#mobile-menu').click();
 if(await page.locator('#mobile-menu').getAttribute('aria-expanded')!=='true')throw new Error('Mobile menu failed');
 await page.keyboard.press('Escape');
 const nojs=await browser.newContext({javaScriptEnabled:false});const plain=await nojs.newPage();
 for(const route of routes){await plain.goto(previewOrigin+route);if(!await plain.locator('nav a[href="services.html"]').count())throw new Error('Missing static services navigation '+route);}
 await plain.goto(previewOrigin+'/projects/kolanii-project.html');if(!await plain.getByText('Production credits',{exact:true}).count())throw new Error('Case study missing without JS');
 await plain.goto(previewOrigin+'/portfolio.html');await plain.locator('[data-project="woman-organic"]').click();await plain.waitForURL('**/projects/woman-organic.html');
 await nojs.close();

 fs.writeFileSync(root+'/reports/authority-browser-checks.json',JSON.stringify({checked:new Date().toISOString(),pages:routes.length,results,interactionChecks:['all project cards link to dedicated pages','six representative project clicks','all builder artwork links open originals','builder original-artwork navigation','homepage showcase navigation','project preview close and Escape','no preview scripts outside project pages','no hero back links','legacy builder route','mobile menu','static navigation without JavaScript','project click without JavaScript','static case-study content without JavaScript'],errors:[]},null,2));
 await browser.close();console.log('PASS '+routes.length+' pages at three widths; gallery, menu, legacy route and JavaScript-disabled checks.');
})().catch(e=>{console.error(e);process.exit(1)});

// Optional lab audit: NODE_PATH points to external Lighthouse/Chrome Launcher dependencies.
const fs=require('node:fs');
(async()=>{
const {default:lighthouse}=await import(require.resolve('lighthouse'));
const chromeLauncher=await import(require.resolve('chrome-launcher'));
const [origin,phase,output]=process.argv.slice(2);
if(!origin||!phase||!output)throw new Error('Usage: node scripts/audit-performance.cjs ORIGIN LABEL OUTPUT_DIRECTORY');
fs.mkdirSync(output,{recursive:true});
const results=[];
for(const formFactor of ['mobile','desktop']) for(const [name,path] of [['home','/'],['portfolio','/portfolio.html'],['builder','/builders/lakeshore5.html'],['project','/projects/kolanii-project.html']]) {
 const chrome=await chromeLauncher.launch({...(process.env.MYTHOS_CHROME_PATH?{chromePath:process.env.MYTHOS_CHROME_PATH}:{}),chromeFlags:['--headless','--no-sandbox']});
 try {
 const {lhr}=await lighthouse(origin+path,{port:chrome.port,output:'json',logLevel:'error',onlyCategories:['performance','accessibility','seo'],...(formFactor==='desktop'?{formFactor:'desktop',screenEmulation:{mobile:false,width:1440,height:900,deviceScaleFactor:1,disabled:false},throttling:{rttMs:40,throughputKbps:10240,cpuSlowdownMultiplier:1,requestLatencyMs:0,downloadThroughputKbps:0,uploadThroughputKbps:0}}:{})});
 fs.writeFileSync(`${output}/${phase}-${formFactor}-${name}.json`,JSON.stringify(lhr));
 const row={phase,formFactor,name,scores:Object.fromEntries(Object.entries(lhr.categories).map(([k,v])=>[k,Math.round(v.score*100)])),lcp_ms:lhr.audits['largest-contentful-paint'].numericValue,cls:lhr.audits['cumulative-layout-shift'].numericValue,tbt_ms:lhr.audits['total-blocking-time'].numericValue,bytes:lhr.audits['total-byte-weight'].numericValue};
 results.push(row); console.log(JSON.stringify(row));
 }finally{await chrome.kill();}
}
fs.writeFileSync(`${output}/${phase}-summary.json`,JSON.stringify(results,null,2));

})().catch(error=>{console.error(error);process.exitCode=1;});

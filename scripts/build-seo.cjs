// Generate crawlable pages and metadata using Node's standard library only.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const write = (file, content) => { fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true }); fs.writeFileSync(path.join(root, file), content); };
const host = read('CNAME').trim();
if (host !== 'mythosbuilds.com') throw new Error('Review production origin before generating SEO URLs.');
const origin = 'https://' + host;
const absolute = relative => origin + '/' + relative;
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeJSON = value => JSON.stringify(value).replace(/</g, '\\u003c');
const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(read('assets/js/portfolio-assets.js'), ctx);
vm.runInContext(read('shared/builders.js'), ctx);
const builders = ctx.window.Builders;
const assets = ctx.window.PortfolioAssets;
const responsive = JSON.parse(read('data/responsive-images.json'));
const projects = JSON.parse(read('data/projects.json'));
const socialProfiles = JSON.parse(read('data/social-profiles.json'));
const strategy = new Map(JSON.parse(read('data/seo-strategy.json')).map(page => [page.url, page]));
const imageDescriptions = JSON.parse(read('data/image-descriptions.json'));
const projectSemantics = JSON.parse(read('data/project-semantics.json'));
const kolanii = projects.find(p => p.folder === 'KolaniiProject');
kolanii.images = [kolanii.mainImage, ...assets.KolaniiProject.map(i => i.file).filter(f => f !== kolanii.mainImage)];
const projectPages = projects.filter(p => p.images.length > 1);
const profileURL = b => 'builders/' + b.name.toLowerCase() + '.html';
const projectURL = p => 'projects/' + p.id + '.html';
const imageURL = (folder, file) => 'builds/' + encodeURIComponent(folder) + '/' + encodeURIComponent(file);
const assetFor = (folder, file) => {
    const asset = assets[folder]?.find(i => i.file === file);
    if (!asset) throw new Error('Missing asset: ' + folder + '/' + file);
    return asset;
};
const imageName = (folder, file) => {
    const description = imageDescriptions['builds/' + folder + '/' + file];
    if (!description) throw new Error('Missing authored image description: ' + folder + '/' + file);
    return description;
};
const galleryData = project => ({...project, alts:project.images.map(file => imageName(project.folder,file))});
const srcset = (folder, file) => (responsive['builds/' + folder + '/' + file] || [{path:'builds/' + folder + '/' + file,width:assetFor(folder,file).width}]).map(v => v.path.split('/').map(encodeURIComponent).join('/') + ' ' + v.width + 'w').join(', ');
function image(folder, file, options = {}) {
    const asset = assetFor(folder, file);
    const sizes = options.sizes || `(max-width: 600px) calc(100vw - 40px), ${Math.ceil(280 * asset.width / asset.height)}px`;
    return `<img src="${imageURL(folder,file)}" alt="${escape(options.alt || imageName(folder,file))}" width="${asset.width}" height="${asset.height}" srcset="${escape(srcset(folder,file))}" sizes="${escape(sizes)}" loading="${options.hero ? 'eager' : 'lazy'}" decoding="async"${options.hero ? ' fetchpriority="high"' : ''}${options.className ? ` class="${options.className}"` : ''}>`;
}
const heroAlt = 'Kolanii Project: a Minecraft castle with ornate towers at dusk';
function optimizeImages(html) {
    return html.replace(/<img\b[^>]*>/g, tag => {
        const src = tag.match(/\bsrc="([^"]+)"/)?.[1];
        if (!src?.startsWith('builds/')) return tag;
        const [,folder,file] = decodeURIComponent(src).split('/');
        if (!assets[folder]?.some(i => i.file === file)) return tag;
        const className = tag.match(/\bclass="([^"]+)"/)?.[1];
        return image(folder,file,{className,hero:className==='site-hero-image',alt:className==='site-hero-image'?heroAlt:undefined,sizes:className==='site-hero-image'?'(max-aspect-ratio: 40/23) 174vh, 100vw':className==='carousel-image'?'(max-width: 768px) 90vw, 900px':undefined});
    }).replace(/<link\b(?=[^>]*rel="preload")(?=[^>]*as="image")[^>]*>/g,
        `<link rel="preload" as="image" href="builds/KolaniiProject/KolaniiRender15.webp" imagesrcset="${srcset('KolaniiProject','KolaniiRender15.webp')}" imagesizes="(max-aspect-ratio: 40/23) 174vh, 100vw" fetchpriority="high">`);
}
const personID = b => absolute(profileURL(b)) + '#person';
function person(b) {
    const node = {'@type':'Person','@id':personID(b),name:b.name,url:absolute(profileURL(b)),jobTitle:b.role || 'Minecraft Builder',description:strategy.get(profileURL(b)).summary,memberOf:{'@id':origin+'/#organization'}};
    // A shared studio website is not an identity match for either individual.
    if (b.link && b.folder !== 'LiejumCas') node.sameAs = [b.link.url];
    return node;
}
const organization = {'@type':'Organization','@id':origin+'/#organization',name:'Mythos Creations',alternateName:'Mythos Builds',url:origin+'/',logo:{'@type':'ImageObject',url:absolute('assets/images/logo-512.png')},description:'Professional Minecraft build team and architectural build studio owned by lakeshore5, with creeper5777 as Architectural Lead.',sameAs:socialProfiles.map(profile=>profile.url),member:builders.map(b=>({'@id':personID(b)}))};
const website = {'@type':'WebSite','@id':origin+'/#website',url:origin+'/',name:'Mythos Creations',alternateName:'Mythos Builds',publisher:{'@id':origin+'/#organization'},inLanguage:'en'};
function breadcrumbs(entries) {
    return {'@type':'BreadcrumbList',itemListElement:entries.map(([name,url],i)=>({'@type':'ListItem',position:i+1,name,item:absolute(url)}))};
}
function imageObject(folder,file) {
    const asset = assetFor(folder,file);
    return {'@type':'ImageObject',contentUrl:absolute(imageURL(folder,file)),caption:imageName(folder,file),width:asset.width,height:asset.height};
}
function graph(meta, extra=[]) {
    return {'@context':'https://schema.org','@graph':[organization,website,...builders.map(person),{'@type':meta.type||'WebPage','@id':absolute(meta.url)+'#webpage',url:absolute(meta.url),name:meta.title,description:meta.description,isPartOf:{'@id':origin+'/#website'},publisher:{'@id':origin+'/#organization'},inLanguage:'en',...(meta.mainEntity?{mainEntity:{'@id':meta.mainEntity}}:{})},...extra]};
}
function metadata(html, meta, extra=[]) {
    const planned = strategy.get(meta.url);
    if (planned) meta = {...meta, title:planned.title, description:planned.description};
    html = html.replace(/<link\b[^>]*href="assets\/images\/Logo.png"[^>]*>/g, tag => tag.replace('assets/images/Logo.png', tag.includes('apple-touch-icon') ? 'assets/images/apple-touch-icon.png' : 'assets/images/favicon-32.png'));
    html = html.replace(/<title>[\s\S]*?<\/title>\s*/g,'')
        .replace(/<meta\b(?=[^>]*(?:name="(?:description|keywords|robots|author|twitter:[^"]+)"|property="og:[^"]+"))[^>]*>\s*/g,'')
        .replace(/<link\b(?=[^>]*rel="canonical")[^>]*>\s*/g,'')
        .replace(/<script\b[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/g,'');
    const preview = absolute(meta.image || 'assets/images/social/kolanii.jpg');
    const tags = `<title>${escape(meta.title)}</title>
    <meta name="description" content="${escape(meta.description)}">
    <meta name="robots" content="${meta.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'}">
    <link rel="canonical" href="${absolute(meta.url)}">
    <meta property="og:type" content="${meta.type==='ProfilePage'?'profile':'website'}">
    <meta property="og:site_name" content="Mythos Creations">
    <meta property="og:title" content="${escape(meta.title)}">
    <meta property="og:description" content="${escape(meta.description)}">
    <meta property="og:url" content="${absolute(meta.url)}">
    <meta property="og:image" content="${preview}">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${escape(meta.imageAlt || heroAlt)}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:site" content="@MC_MythosBuilds">
    <meta name="twitter:title" content="${escape(meta.title)}">
    <meta name="twitter:description" content="${escape(meta.description)}">
    <meta name="twitter:image" content="${preview}">
    <meta name="twitter:image:alt" content="${escape(meta.imageAlt || heroAlt)}">
    <script type="application/ld+json">${safeJSON(graph(meta,extra))}</script>`;
    return html.replace(/[ \t]*<\/head>/, '    '+tags+'\n</head>');
}
function block(html, key, initial, content) {
    const start=`<!-- generated:${key}:start -->`,end=`<!-- generated:${key}:end -->`;
    const replacement=start+'\n'+content+'\n'+end;
    return html.includes(start) ? html.replace(new RegExp(start+'[\\s\\S]*?'+end),replacement) : html.replace(initial,replacement);
}
const navbar = read('shared/navbar.js').match(/const navbarHTML = `([\s\S]*?)`;/)[1].replace('class="nav-logo-img"','class="nav-logo-img" width="32" height="32"');
let footer = read('shared/footer.js').match(/const footerHTML = `([\s\S]*?)`;/)[1];
footer = block(footer, 'social', /(?=            <\/div>\n            <div class="footer-bottom">)/,
    `<div class="footer-section"><h2 class="footer-links-title">Follow Our Builds</h2><ul class="social-links">${socialProfiles.map(profile=>`<li><a href="${escape(profile.url)}" target="_blank" rel="noopener noreferrer" aria-label="Mythos Creations on ${escape(profile.name)} (opens in a new tab)">${escape(profile.name)}</a></li>`).join('')}</ul></div>`);
write('shared/footer.js', read('shared/footer.js').replace(/const footerHTML = `[\s\S]*?`;/, 'const footerHTML = `'+footer+'`;'));
write('shared/footer.html', footer.trim()+'\n');
function shell(html, active) {
    const nav = navbar.replace(`class="nav-link" data-page="${active}"`,`class="nav-link active" data-page="${active}" aria-current="page"`);
    html = block(html,'navbar',/<div id="navbar-container"><\/div>/,`<div id="navbar-container">${nav}</div>`);
    html = block(html,'footer',/<div id="footer-container"><\/div>/,`<div id="footer-container">${footer}</div>`);
    html = html.replace(/<link\b[^>]*href="https:\/\/fonts\.(?:googleapis|gstatic)\.com[^>]*>\s*/g, '');
    if (!html.includes('href="assets/fonts/cinzel-latin.woff2"')) {
        html = html.replace('<link rel="stylesheet" href="assets/css/styles.css">', '<link rel="preload" as="font" type="font/woff2" href="assets/fonts/cinzel-latin.woff2" crossorigin>\n    <link rel="preload" as="font" type="font/woff2" href="assets/fonts/inter-latin.woff2" crossorigin>\n    <link rel="stylesheet" href="assets/css/styles.css">');
    }
    return optimizeImages(html)
        .replace(/    <script src="assets\/js\/script.js"><\/script>\n/g,'')
        .replace(/<script src="([^"]+)"\s*><\/script>/g, '<script src="$1" defer></script>');
}
function teamCards(home=false) {
    return builders.map(b=>`<a class="team-card${b.role?' team-card-lead':''}" href="${profileURL(b)}">
        ${image(b.folder,b.cover,{sizes:`(max-width: 600px) calc(100vw - 40px), (max-width: 1000px) 50vw, ${b.role?'50':'25'}vw`})}
        <div class="team-card-caption"><span class="builder-role">${b.role||'Builder'}</span><${home?'h3':'h2'}>${b.name}</${home?'h3':'h2'}><span class="team-card-action">View portfolio <span aria-hidden="true">↗</span></span></div></a>`).join('\n');
}
function gallery(folder, files) {
    return files.map((file,index)=>{const a=assetFor(folder,file);return `<a class="builder-image" style="--preview-width:${280*a.width/a.height}px" href="${imageURL(folder,file)}" data-gallery-index="${index}" aria-label="${escape('Expand '+imageName(folder,file))}">${image(folder,file)}<span class="image-expand" aria-hidden="true">↗</span></a>`;}).join('\n');
}
const icons = {website:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18Z"/>',planetminecraft:'<circle cx="12" cy="12" r="9"/><path d="M4 9h7v4h4v7M14 3v5h6M4 15h4v5"/>',x:'<path d="m4 3 12 18h4L8 3ZM4 21l6-7M14 10l6-7"/>'};
function externalLink(b) {
    if(!b.link)return '';
    const label=b.folder==='LiejumCas'?'Visit Everfall Studios':b.name==='lakeshore5'?'Visit lakeshore5.com':{website:'Visit Website',planetminecraft:'View Planet Minecraft Profile',x:'View on X'}[b.link.platform];
    return `<a class="builder-external contact-link" href="${b.link.url}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">${icons[b.link.platform]}</svg>${label}<span class="sr-only"> (opens in a new tab)</span></a>`;
}
const mainPages = [
    {file:'index.html',url:'',active:'home',title:'Mythos Creations | Professional Minecraft Build Team & Portfolio',description:'Explore Mythos Creations, also known as Mythos Builds: the Minecraft build team owned by lakeshore5, creating custom architecture and immersive worlds.'},
    {file:'portfolio.html',url:'portfolio.html',active:'portfolio',type:'CollectionPage',title:'Professional Minecraft Build Portfolio | Mythos Creations',description:'Explore the professional Minecraft building portfolio of Mythos Creations (Mythos Builds): architectural builds, immersive worlds, organics and cinematic renders.'},
    {file:'builders.html',url:'builders.html',active:'builders',type:'CollectionPage',title:'Meet the Team | Professional Minecraft Builders at Mythos Creations',description:'Meet lakeshore5, owner of Mythos Creations, Architectural Lead creeper5777 and our professional Minecraft build team. Explore all ten builder portfolios.'},
    {file:'about.html',url:'about.html',active:'about',title:'About Mythos Builds | Minecraft Architecture & Build Team',description:'Meet Mythos Creations, owned by lakeshore5, with Architectural Lead creeper5777, a published, award-winning Architectural Designer.'},
    {file:'contact.html',url:'contact.html',active:'contact',type:'ContactPage',title:'Minecraft Build Commissions & Custom Maps | Mythos Creations',description:'Contact Mythos Creations for Minecraft build commissions, custom maps, server builds and content creator worlds. Discuss your project with our team.'}
];
const sitemapPages=[];
for(const meta of mainPages){
    let html=shell(read(meta.file),meta.active);
    if(meta.file==='index.html')html=block(html,'team',/<div class="team-grid" id="homeTeamGrid"><\/div>/,`<div class="team-grid" id="homeTeamGrid">${teamCards(true)}</div>`);
    if(meta.file==='builders.html')html=block(html,'team',/<div class="team-grid" id="teamGrid"><\/div>/,`<div class="team-grid" id="teamGrid">${teamCards()}</div>`).replace(/\s*<noscript>[\s\S]*?<\/noscript>/g,'');
    if(meta.file==='portfolio.html'){
        for(const [category,id,cls] of [['immersiveWorlds','worldsGrid','world'],['organics','organicsGrid','organic'],['miscBuilds','miscGrid','misc']]){
            const cards=projects.filter(p=>p.category===category).map(p=>`<a class="${cls}-card" href="${p.images.length>1?projectURL(p):imageURL(p.folder,p.mainImage)}" data-project="${p.id}">${image(p.folder,p.mainImage)}<div class="${cls}-card-overlay"><h3 class="${cls}-card-title">${escape(p.name)}</h3>${cls==='world'?`<p class="world-card-count">${p.images.length} ${p.images.length===1?'view':'views'}</p>`:''}</div></a>`).join('\n');
            html=block(html,id,new RegExp('<div class="[^"]+" id="'+id+'"><\\/div>'),`<div class="${category==='immersiveWorlds'?'worlds':category==='organics'?'organics':'misc'}-grid" id="${id}">${cards}</div>`);
        }
        html=block(html,'gallery-data',/<!-- gallery-data -->/,`<script type="application/json" id="gallery-data">${safeJSON(projects.map(galleryData))}</script>`);
    }
    const extra=meta.file==='builders.html'?[{'@type':'ItemList',itemListElement:builders.map((b,i)=>({'@type':'ListItem',position:i+1,name:b.name,url:absolute(profileURL(b))}))}]:[];
    write(meta.file,metadata(html,meta,extra));
    sitemapPages.push({url:meta.url,images:meta.file==='portfolio.html'?projects.map(p=>imageURL(p.folder,p.mainImage)):['builds/KolaniiProject/KolaniiRender15.webp']});
}
const template=read('scripts/templates/builder.html.template');
function detailPage({name,role,summary,links,folder,files,url,meta,extra,back}){
    let html=template.replace('<head>','<head>\n    <base href="../">')
        .replace('<p class="builder-role" id="builderRole"></p>',`<p class="builder-role" id="builderRole">${escape(role)}</p>`)
        .replace('id="builderName">Builder Portfolio','id="builderName">'+escape(name))
        .replace('<p class="section-text" id="builderSummary"></p>',`<p class="section-text" id="builderSummary">${summary}</p>`)
        .replace('<div id="builderLinks"></div>',`<div id="builderLinks">${links}</div>`)
        .replace('<div class="builder-gallery" id="builderGallery"></div>',`<div class="builder-gallery" id="builderGallery">${gallery(folder,files)}</div>`)
        .replace(/\s*<noscript>[\s\S]*?<\/noscript>/g,'')
        .replace('    <script src="assets/js/portfolio-assets.js"></script>\n','')
        .replace('    <script src="shared/builders.js"></script>\n','')
        .replace('    <script src="assets/js/builder-page.js"></script>',`<script type="application/json" id="gallery-data">${safeJSON([galleryData({name,folder,images:files})])}</script>\n    <script src="assets/js/portfolio-page.js"></script>\n    <script>document.addEventListener('DOMContentLoaded', () => { loadNavbar('${back?'portfolio':'builders'}'); loadFooter(); });</script>`);
    if(back)html=html.replace('href="builders.html"><span aria-hidden="true">←</span> Meet the Team','href="portfolio.html#immersive-worlds"><span aria-hidden="true">←</span> Immersive Worlds');
    html=shell(html,back?'portfolio':'builders');
    write(url,metadata(html,meta,extra));
    sitemapPages.push({url,images:files.map(f=>imageURL(folder,f))});
}
for(const b of builders){
    const files=assets[b.folder].map(i=>i.file);files.splice(files.indexOf(b.cover),1);files.unshift(b.cover);
    const title=b.name==='lakeshore5'?'lakeshore5 | Minecraft Builder Portfolio & Mythos Creations Owner':`${b.name} | Minecraft Builder Portfolio — Mythos Creations`;
    const description=b.name==='creeper5777'?'Explore creeper5777’s Minecraft architecture portfolio: published, award-winning Architectural Designer and Architectural Lead at Mythos Creations.':b.name==='lakeshore5'?'Explore lakeshore5’s Minecraft builder portfolio, from architectural builds to immersive worlds. Owner of Mythos Creations, also known as Mythos Builds.':`Explore ${b.name}’s Minecraft builder portfolio at Mythos Creations${b.folder==='LiejumCas'?', featuring the shared work of Lixjum and cashewnoot123':', with renders and detailed views of their builds'}.`;
    let summary=`${files.length} portfolio images<br>${escape(strategy.get(profileURL(b)).summary)}`;
    if (b.folder==='LiejumCas') {
        const collaborator = b.name==='Lixjum'?'cashewnoot123':'Lixjum';
        summary=summary.replace(`shared with ${collaborator}`,`shared with <a href="builders/${collaborator.toLowerCase()}.html">${collaborator}</a>`);
    }
    const collection={'@type':'CollectionPage','@id':absolute(profileURL(b))+'#portfolio',name:b.name+' Minecraft portfolio',image:files.map(f=>imageObject(b.folder,f))};
    detailPage({name:b.name,role:b.role||'Builder',summary,links:externalLink(b),folder:b.folder,files,url:profileURL(b),meta:{url:profileURL(b),title,description,type:'ProfilePage',mainEntity:personID(b),image:`assets/images/social/builder-${b.name.toLowerCase()}.jpg`,imageAlt:imageName(b.folder,b.cover)},extra:[collection,breadcrumbs([['Home',''],['Builders','builders.html'],[b.name,profileURL(b)]])]});
}
for(const p of projectPages){
    const linkedBuilders=builders.filter(b=>b.folder===p.folder);
    const builderLinks=linkedBuilders.map(b=>`<a class="contact-link" href="${profileURL(b)}">${escape(b.name)}’s portfolio</a>`).join(' ');
    const workID=absolute(projectURL(p))+'#work';
    detailPage({name:p.name,role:'Immersive Worlds',summary:escape(projectSemantics[p.id].description),links:builderLinks,folder:p.folder,files:p.images,url:projectURL(p),back:true,meta:{url:projectURL(p),mainEntity:workID,image:`assets/images/social/project-${p.id}.jpg`,imageAlt:imageName(p.folder,p.mainImage)},extra:[{'@type':'CreativeWork','@id':workID,name:p.name,description:projectSemantics[p.id].description,url:absolute(projectURL(p)),image:p.images.map(f=>imageObject(p.folder,f)),isPartOf:{'@id':absolute('portfolio.html')+'#webpage'}},breadcrumbs([['Home',''],['Portfolio','portfolio.html'],[p.name,projectURL(p)]])]});
}
// The legacy query route remains usable but only the static profile URLs are indexed.
write('builder.html',metadata(read('builder.html'),{url:'builder.html',title:'Find a Builder Portfolio | Mythos Creations',description:'Explore individual Minecraft builder portfolios from the Mythos Creations team.',noindex:true}));
const utilities=[['images.html','Minecraft Image Archive | Mythos Creations'],['embed-gallery.html','Embeddable Minecraft Image Archive | Mythos Creations'],['raw-cdn-gallery.html','Minecraft CDN Image Reference | Mythos Creations'],['verified-working-gallery.html','Minecraft Image Reference Archive | Mythos Creations']];
for(const [file,title] of utilities)write(file,metadata(read(file),{url:file,title,description:`${title}. For current builds and team portfolios, visit the Mythos Creations portfolio.`,noindex:true}));
const entries=sitemapPages.map(page=>`    <url>\n        <loc>${escape(absolute(page.url))}</loc>\n${[...new Set(page.images)].map(img=>`        <image:image><image:loc>${escape(absolute(img))}</image:loc></image:image>`).join('\n')}\n    </url>`).join('\n');
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${entries}\n</urlset>\n`);
write('robots.txt',`User-agent: *\nAllow: /\nDisallow: /reports/\nDisallow: /scripts/\nDisallow: /data/\n\nSitemap: ${origin}/sitemap.xml\n`);
write('data/seo-pages.json',JSON.stringify([...strategy.values()].map(p=>({url:p.url,title:p.title,name:p.h1})),null,2)+'\n');
console.log(`Generated ${builders.length} builder profiles, ${projectPages.length} project pages, ${sitemapPages.length} sitemap entries and metadata for all public HTML pages.`);

// Render researched content from explicit evidence records; no runtime fetching.
module.exports = function ({content, services, projects, builders, escape, image, titleEvidence}) {
    const byProject = new Map(projects.map(p => [p.id, p]));
    const byService = new Map(services.map(s => [s.id, s]));
    const link = (href, text) => `<a href="${escape(href)}">${escape(text)}</a>`;
    const projectLinks = ids => ids.map(id => link(`projects/${id}.html`, byProject.get(id).name)).join(' · ');
    const builderLinks = names => names.map(name => link(`builders/${name.toLowerCase()}.html`, name)).join(', ');
    const serviceLinks = ids => ids.map(id => link(`services/${id}.html`, byService.get(id).name)).join(' · ');
    const sourceIDs = record => [...new Set(record.sections.flatMap(s => s.sources))];
    const sources = record => `<aside class="content-sources" aria-label="Sources and further reading"><h2>Sources and further reading</h2><ul>${sourceIDs(record).filter(id => !['visual','roster'].includes(id)).map(id => {
        const s = content.sources[id];
        if (!s) throw new Error(`Unknown source ${id}`);
        return `<li>${link(s.url, s.title)}</li>`;
    }).join('')}</ul></aside>`;
    const sections = record => record.sections.map(s => `<section><h2>${escape(s.heading)}</h2><p>${escape(s.text)}</p></section>`).join('\n');
    const cta = `<aside class="commission-note"><h2>Discuss a commission</h2><p>Share the intended use, Minecraft version, approximate scope, references and deadline. ${link('contact.html','Send a project brief to Mythos')}.</p></aside>`;
    function profile(b) {
        const r = content.builders[b.name];
        return `<div class="editorial-content"><p class="content-kicker">${r.specialties.map(escape).join(' · ')}</p>${sections(r)}
            ${r.projects.length ? `<section><h2>Selected projects and collaborations</h2><p>${projectLinks(r.projects)}</p></section>` : ''}
            <section><h2>Related commission work</h2><p>${serviceLinks(r.services)}</p></section>${sources(r)}</div>`;
    }
    function project(p) {
        const r = content.projects[p.id];
        const evidence=titleEvidence[p.id];
        const source=evidence?.status==='verified'?`<p>${link(evidence.source_url,'View the published project or original portfolio')}</p>`:'';
        if (!r) {
            const people=builders.filter(b=>b.folder===p.folder).map(b=>b.name);
            const related=projects.filter(other=>other.id!==p.id&&other.folder===p.folder).slice(0,3);
            return `<div class="editorial-content"><p class="content-kicker">Selected builder portfolio</p><p>Explore ${escape(p.name)} from ${builderLinks(people)}${people.length>1?'’ shared portfolio':'’s portfolio'}.</p>${source}${related.length?`<section><h2>More from this portfolio</h2><p>${projectLinks(related.map(p=>p.id))}</p></section>`:''}</div>`;
        }
        return `<div class="editorial-content"><p class="content-kicker">${escape(r.attribution)}</p>
            ${source}
            ${r.facts.length ? `<dl class="project-facts">${r.facts.map(([k,v]) => `<div><dt>${escape(k)}</dt><dd>${escape(v)}</dd></div>`).join('')}</dl>` : ''}
            ${r.creators.length ? `<p><strong>Created by:</strong> ${builderLinks(r.creators)}.</p>` : ''}
            ${r.contributors.length ? `<p><strong>${p.id === 'solitary-cathedral' ? 'Rendering' : 'Contributors'}:</strong> ${builderLinks(r.contributors)}.</p>` : ''}
            ${sections(r)}${sources(r)}
            <section><h2>Related projects</h2><p>${projectLinks(r.related)}</p></section>
            <section><h2>Commission something with a related approach</h2><p>${serviceLinks(r.services)}</p></section></div>`;
    }
    function service(s) {
        return `<div class="editorial-content service-content"><section><h2>Who this is for</h2><p>${escape(s.audience)}</p></section>
            <section><h2>Capabilities and relevant experience</h2><p>${escape(s.scope)}</p><p>${projectLinks(s.projects)}</p></section>
            <section><h2>Planning the project</h2>${s.process.map(([title,text]) => `<h3>${escape(title)}</h3><p>${escape(text)}</p>`).join('')}</section>
            <section><h2>What to include in your inquiry</h2><ul>${s.brief.map(t => `<li>${escape(t)}</li>`).join('')}</ul></section>
            <section><h2>Explore the builders</h2><p>${builderLinks(s.builders)}</p><p>These portfolios help identify relevant specialties. Team availability and responsibilities are agreed for each commission.</p></section>${cta}
            <p>${link('services.html','Explore all Minecraft building services')}</p></div>`;
    }
    const serviceCards = (level=3) => `<div class="expertise-grid">${services.map(s => `<article><h${level}>${link(`services/${s.id}.html`,s.name)}</h${level}><p>${escape(s.summary)}</p></article>`).join('')}</div>`;
    function home() {
        return `<section class="studio-content"><div class="container"><h2 class="section-title">A professional Minecraft build team</h2><p class="content-lead">Mythos brings architecture, terrain and sculpture together for commissioned Minecraft worlds. Explore our services and the credited projects behind them.</p>${serviceCards()}
            <h2 class="section-title">Featured work, with the story behind it</h2><div class="expertise-grid">
            <article><h3>${link('projects/kolanii-project.html','Kolanii Farlands Build')}</h3><p>A Mythos commission, credited in ${link(content.sources['kolanii-video'].url,'You Can’t Escape This SMP')}. Explore the setting and its named contributors.</p></article>
            <article><h3>${link('projects/loriostrond.html','Loriostrond')}</h3><p>lakeshore5’s solo Athion world: a study in terrain, architecture and composition, with a published account of its Grand Creator review.</p></article>
            <article><h3>${link('projects/solitary-cathedral.html','Solitary Cathedral')}</h3><p>creeper5777’s personal competition project, combining architectural traditions with a clear record of its scope and render credits.</p></article></div>
            <h2 class="section-title">Experience behind the artwork</h2><p class="content-lead">Our builders bring individual careers in commissioned environments, creative communities and sculpture. ${link('builders/lakeshore5.html','lakeshore5’s profile')} documents terrain methods and mentorship. ${link('builders/donut_ish.html','donut_ish’s profile')} links to Minecraft.net’s coverage of Hydro and Sequoia. ${link('about.html','Meet the studio')} and explore the sources behind the work.</p></div></section>`;
    }
    const clean = render => value => render(value).replace(/[ \t]+$/gm,'');
    return {profile:clean(profile), project:clean(project), service:clean(service), serviceCards, home, cta, sourceIDs};
};

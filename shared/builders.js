// One roster for the homepage, directory, and individual portfolio template.
window.Builders = [
    { name: 'lakeshore5', role: 'Owner', description: 'Owner of Mythos Creations, also known as Mythos Builds, and a professional Minecraft builder.', folder: 'lakeshore5', cover: 'LoriostrondNew.webp', link: { url: 'https://lakeshore5.com', platform: 'website' } },
    { name: 'creeper5777', role: 'Architectural Lead', description: 'Architectural Lead at Mythos Creations, with a portfolio of cathedrals, palaces and collaborative Minecraft worlds.', folder: 'creeper5777', cover: 'creepergcfinal.webp', link: { url: 'https://www.planetminecraft.com/member/creeper5777/', platform: 'planetminecraft' } },
    { name: 'Lixjum', folder: 'LiejumCas', cover: 'gothicclean.webp', link: { url: 'https://everfall-studios.com/', platform: 'website' } },
    { name: 'cashewnoot123', folder: 'LiejumCas', cover: 'desertpalacefinalreallyreal.webp', link: { url: 'https://everfall-studios.com/', platform: 'website' } },
    { name: 'InfinityBuilds', folder: 'InfinityBuilds', cover: 'InfinityJungle.webp', link: { url: 'https://www.infinitybuildsmc.com/', platform: 'website' } },
    { name: 'magik', folder: 'magik', cover: 'magikdragon.webp', link: { url: 'https://x.com/Magik_builds', platform: 'x' } },
    { name: 'Jetblade3000', folder: 'Jetblade3000', cover: 'JetbladeMountain1.webp', link: null },
    { name: 'Dampu', folder: 'Dampu', cover: 'DampuAthion1.webp', link: { url: 'https://x.com/AmsterDampu', platform: 'x' } },
    { name: 'nitm', folder: 'nitm', cover: 'Mellow Summer Morning.webp', link: { url: 'https://x.com/grzemilia', platform: 'x' } },
    { name: 'donut_ish', folder: 'donut_ish', cover: 'donutcavehero.webp', link: { url: 'https://x.com/donut_ish', platform: 'x' } }
];

function builderURL(builder) {
    return 'builders/' + builder.name.toLowerCase() + '.html';
}

function portfolioImageURL(folder, file) {
    return 'builds/' + encodeURIComponent(folder) + '/' + encodeURIComponent(file);
}

function renderTeam(container) {
    if (!container) return;
    if (container.children.length) return;
    window.Builders.forEach(builder => {
        const card = document.createElement('a');
        card.className = 'team-card' + (builder.role ? ' team-card-lead' : '');
        card.href = builderURL(builder);
        card.innerHTML = `
            <img src="${portfolioImageURL(builder.folder, builder.cover)}" alt="Minecraft build by ${builder.name}" loading="lazy" decoding="async" width="800" height="500">
            <div class="team-card-caption">
                <span class="builder-role">${builder.role || 'Builder'}</span>
                <h3>${builder.name}</h3>
                <span class="team-card-action">View portfolio <span aria-hidden="true">↗</span></span>
            </div>`;
        container.appendChild(card);
    });
}

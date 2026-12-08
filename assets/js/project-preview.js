// Enhance artwork only inside a project page; discovery cards remain page links.
document.addEventListener('DOMContentLoaded', () => {
    const links = Array.from(document.querySelectorAll('#builderGallery a.builder-image'));
    if (!links.length || typeof HTMLDialogElement === 'undefined') return;
    const viewer = createProjectGallery();
    const paths = links.map(link => decodeURIComponent(new URL(link.href).pathname).split('/'));
    const project = {
        name: document.querySelector('h1').textContent,
        folder: paths[0].at(-2),
        images: paths.map(parts => parts.at(-1)),
        alts: links.map(link => link.querySelector('img').alt),
        thumbnails: links.map(link => {
            const img = link.querySelector('img');
            return {url: img.srcset.split(',')[0].trim().split(/\s+/)[0] || img.src,
                width: img.width, height: img.height};
        })
    };
    links.forEach((link, index) => link.addEventListener('click', event => {
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        link.focus({preventScroll: true});
        viewer.open(project, index);
    }));
});

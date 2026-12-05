// Enhance crawlable HTML links with the existing gallery interaction.
document.addEventListener('DOMContentLoaded', () => {
    const data = document.getElementById('gallery-data');
    if (!data) return;
    const projects = JSON.parse(data.textContent);
    const gallery = createProjectGallery();
    document.querySelectorAll('[data-project], [data-gallery-index]').forEach(link => {
        link.addEventListener('click', event => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            const project = link.dataset.project ? projects.find(item => item.id === link.dataset.project) : projects[0];
            if (!project) return;
            event.preventDefault();
            gallery.open(project, Number(link.dataset.galleryIndex || 0));
        });
    });
});

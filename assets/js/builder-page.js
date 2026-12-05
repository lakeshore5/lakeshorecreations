document.addEventListener('DOMContentLoaded', () => {
    loadNavbar('builders');
    loadFooter();
    const name = new URLSearchParams(location.search).get('builder') || '';
    const builder = window.Builders.find(item => item.name.toLowerCase() === name.toLowerCase());
    if (builder) {
        location.replace(new URL(builderURL(builder), document.baseURI).href);
        return;
    }
    document.getElementById('builderName').textContent = 'Find a Builder';
    document.getElementById('builderSummary').textContent = 'Explore our Minecraft builders on the Meet the Team page.';
});

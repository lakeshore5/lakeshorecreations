// Load footer component
function loadFooter() {

    const footerContainer = document.getElementById('footer-container');
    
    if (!footerContainer) {
        console.error('Footer container not found!');
        return;
    }

    if (footerContainer.querySelector('footer')) return;

    // Embed footer HTML directly to avoid file:// protocol issues
    const footerHTML = `
    <footer class="footer">
        <div class="container">
            <div class="footer-content">
                <div class="footer-section">
                    <h2 class="footer-brand">Mythos Creations</h2>
                    <p>Professional Minecraft Build Team</p>
                </div>
                <div class="footer-section">
                    <h2 class="footer-links-title">Quick Links</h2>
                    <ul>
                        <li><a href="./">Home</a></li>
                        <li><a href="portfolio.html">Portfolio</a></li>
                        <li><a href="builders.html">Builders</a></li>
                        <li><a href="services.html">Services</a></li>
                        <li><a href="about.html">About</a></li>
                        <li><a href="contact.html">Contact</a></li>
                    </ul>
                </div>
<!-- generated:social:start -->
<div class="footer-section"><h2 class="footer-links-title">Follow Our Builds</h2><ul class="social-links"><li><a href="https://www.youtube.com/@MythosCreations_Official" target="_blank" rel="noopener noreferrer" aria-label="Mythos Creations on YouTube (opens in a new tab)">YouTube</a></li><li><a href="https://www.instagram.com/mythoscreations_official/" target="_blank" rel="noopener noreferrer" aria-label="Mythos Creations on Instagram (opens in a new tab)">Instagram</a></li><li><a href="https://www.tiktok.com/@mythoscreations_official" target="_blank" rel="noopener noreferrer" aria-label="Mythos Creations on TikTok (opens in a new tab)">TikTok</a></li><li><a href="https://x.com/MC_MythosBuilds" target="_blank" rel="noopener noreferrer" aria-label="Mythos Creations on X (Twitter) (opens in a new tab)">X (Twitter)</a></li><li><a href="https://www.planetminecraft.com/member/mythos_creations/" target="_blank" rel="noopener noreferrer" aria-label="Mythos Creations on Planet Minecraft (opens in a new tab)">Planet Minecraft</a></li><li><a href="https://www.reddit.com/user/MythosCreations_MC/" target="_blank" rel="noopener noreferrer" aria-label="Mythos Creations on Reddit (opens in a new tab)">Reddit</a></li><li><a href="https://www.behance.net/mythoscreations" target="_blank" rel="noopener noreferrer" aria-label="Mythos Creations on Behance (opens in a new tab)">Behance</a></li><li><a href="https://www.pinterest.com/mcmythoscreations/" target="_blank" rel="noopener noreferrer" aria-label="Mythos Creations on Pinterest (opens in a new tab)">Pinterest</a></li><li><a href="https://bsky.app/profile/mythoscreations.bsky.social" target="_blank" rel="noopener noreferrer" aria-label="Mythos Creations on Bluesky (opens in a new tab)">Bluesky</a></li></ul></div>
<!-- generated:social:end -->            </div>
            <div class="footer-bottom">
                <p>&copy; 2026 Mythos Creations. All rights reserved.</p>
            </div>
        </div>
    </footer>`;

    footerContainer.innerHTML = footerHTML;

}

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { loadFooter };
}

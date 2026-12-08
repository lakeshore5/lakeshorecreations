// Shared expanded gallery for Immersive Worlds and builder portfolios.
function createProjectGallery() {
    const modal = document.createElement('dialog');
    modal.className = 'modal-overlay project-gallery';
    modal.id = 'worldModal';
    modal.setAttribute('aria-labelledby', 'modalTitle');
    modal.innerHTML = `
        <button type="button" class="modal-close" aria-label="Close gallery" autofocus>&times;</button>
        <div class="modal-content">
            <h2 class="modal-title" id="modalTitle"></h2>
            <div class="modal-nav-container">
                <button type="button" class="modal-nav-arrow prev" aria-label="Previous image">&#10094;</button>
                <img class="modal-main-image" alt="">
                <button type="button" class="modal-nav-arrow next" aria-label="Next image">&#10095;</button>
                <span class="modal-image-counter" aria-live="polite" aria-atomic="true"></span>
            </div>
            <div class="modal-gallery"></div>
        </div>`;
    document.body.appendChild(modal);
    const title = modal.querySelector('.modal-title');
    const mainImage = modal.querySelector('.modal-main-image');
    const thumbnails = modal.querySelector('.modal-gallery');
    const previous = modal.querySelector('.prev');
    const next = modal.querySelector('.next');
    const counter = modal.querySelector('.modal-image-counter');
    let project;
    let currentIndex = 0;
    let returnFocus;
    let previousOverflow = '';

    function imageURL(file) {
        return 'builds/' + encodeURIComponent(project.folder) + '/' + encodeURIComponent(file);
    }

    function showImage(index) {
        if (index < 0 || index >= project.images.length) return;
        currentIndex = index;
        mainImage.src = imageURL(project.images[index]);
        mainImage.alt = project.alts?.[index] || project.name + ' — view ' + (index + 1) + ' of ' + project.images.length;
        Array.from(thumbnails.children).forEach((item, i) => {
            item.classList.toggle('active', i === index);
            item.setAttribute('aria-pressed', String(i === index));
        });
        previous.disabled = index === 0;
        next.disabled = index === project.images.length - 1;
        previous.hidden = next.hidden = project.images.length < 2;
        counter.textContent = (index + 1) + ' / ' + project.images.length;
    }

    function open(data, index = 0) {
        project = data;
        returnFocus = document.activeElement;
        previousOverflow = document.body.style.overflow;
        title.textContent = project.name;
        thumbnails.replaceChildren();
        if (project.images.length > 1) {
            project.images.forEach((file, i) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'modal-gallery-item';
                button.setAttribute('aria-label', 'View image ' + (i + 1));
                const image = document.createElement('img');
                const thumbnail = project.thumbnails?.[i];
                image.src = thumbnail?.url || imageURL(file);
                if (thumbnail) {
                    image.width = thumbnail.width;
                    image.height = thumbnail.height;
                }
                image.alt = project.alts?.[i] || project.name + ' view ' + (i + 1);
                image.loading = 'lazy';
                image.decoding = 'async';
                button.appendChild(image);
                button.addEventListener('click', () => showImage(i));
                thumbnails.appendChild(button);
            });
        }
        showImage(index);
        modal.showModal();
        modal.scrollTop = 0;
        document.body.style.overflow = 'hidden';
    }

    previous.addEventListener('click', () => showImage(currentIndex - 1));
    next.addEventListener('click', () => showImage(currentIndex + 1));
    modal.querySelector('.modal-close').addEventListener('click', () => modal.close());
    modal.addEventListener('click', event => {
        if (event.target === modal) modal.close();
    });
    modal.addEventListener('close', () => {
        document.body.style.overflow = previousOverflow;
        if (returnFocus && returnFocus.isConnected) returnFocus.focus({ preventScroll: true });
    });
    modal.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            showImage(currentIndex + (event.key === 'ArrowLeft' ? -1 : 1));
        }
    });
    let touchStart;
    mainImage.addEventListener('touchstart', event => {
        touchStart = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    mainImage.addEventListener('touchend', event => {
        if (!touchStart) return;
        const dx = event.changedTouches[0].clientX - touchStart.clientX;
        const dy = event.changedTouches[0].clientY - touchStart.clientY;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) showImage(currentIndex + (dx < 0 ? 1 : -1));
        touchStart = null;
    }, { passive: true });
    return { open };
}

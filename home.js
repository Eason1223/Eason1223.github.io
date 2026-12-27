// Keep links to the previous single-page portfolio working.
function redirectPortfolioLink() {
  if (['#experience', '#education', '#portfolio', '#projects'].includes(location.hash)) {
    location.replace('experience.html' + location.hash);
  }
}
redirectPortfolioLink();
window.addEventListener('hashchange', redirectPortfolioLink);

const clock = document.querySelector('#clock');
const localTime = new Intl.DateTimeFormat('en-US', {
  timeZone: 'America/Vancouver',
  hour: 'numeric',
  minute: '2-digit'
});

function updateClock() {
  clock.textContent = localTime.format(new Date());
}
updateClock();
setInterval(updateClock, 10000);

// With scripts disabled the entire gallery is visible and each photo is a link.
const photos = [...document.querySelectorAll('.snapshots a')];
const galleryToggle = document.querySelector('.gallery-toggle');
const featuredCount = 3;

function expandGallery(expand) {
  galleryToggle.setAttribute('aria-expanded', String(expand));
  galleryToggle.querySelector('span').textContent = expand ? 'Show less' : `View all ${photos.length}`;
  for (const link of photos.slice(featuredCount)) link.hidden = !expand;
}

if (photos.length > featuredCount) {
  expandGallery(false);
  galleryToggle.hidden = false;
  galleryToggle.addEventListener('click', () => {
    const expanding = galleryToggle.getAttribute('aria-expanded') === 'false';
    expandGallery(expanding);
    if (expanding) document.querySelector('#about').scrollIntoView();
  });
}

const viewer = document.querySelector('#viewer');
if (typeof viewer.showModal === 'function') {
  const frame = viewer.querySelector('.photo');
  const caption = viewer.querySelector('.photo-controls span');
  const count = viewer.querySelector('.photo-controls small');
  const [previous, next] = viewer.querySelectorAll('.photo-controls button');
  let current = 0;

  function showPhoto(index) {
    current = (index + photos.length) % photos.length;
    const link = photos[current];
    const preview = link.querySelector('img').cloneNode();
    preview.loading = 'eager';
    frame.replaceChildren(preview);
    const title = link.querySelector('span');
    caption.lang = title.lang || document.documentElement.lang;
    caption.textContent = title.textContent;
    count.textContent = `${current + 1} / ${photos.length}`;

    // Keep the thumbnail on screen while the full photo loads, even on a slow connection.
    const full = new Image();
    full.alt = preview.alt;
    full.src = link.href;
    full.decode().then(() => preview.replaceWith(full)).catch(() => {
      // The preview remains usable if the larger file fails to load.
    });
  }

  photos.forEach((link, index) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showPhoto(index);
      viewer.showModal();
    });
  });

  previous.addEventListener('click', () => showPhoto(current - 1));
  next.addEventListener('click', () => showPhoto(current + 1));
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') showPhoto(current - 1);
    if (event.key === 'ArrowRight') showPhoto(current + 1);
  });
  let swipeStart;
  frame.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' && event.isPrimary) swipeStart = event.clientX;
  });
  frame.addEventListener('pointerup', event => {
    if (event.pointerType !== 'touch' || !event.isPrimary) return;
    const distance = event.clientX - swipeStart;
    if (Math.abs(distance) > 48) showPhoto(current + Math.sign(-distance));
  });
  viewer.querySelector('.close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('close', () => frame.replaceChildren());
  viewer.addEventListener('click', event => {
    if (event.target === viewer || event.target === frame) viewer.close();
  });
}

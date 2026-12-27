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

// Photo links still open the original files without JavaScript or dialog support.
const viewer = document.querySelector('#viewer');
if (typeof viewer.showModal === 'function') {
  const photos = [...document.querySelectorAll('.snapshots a')];
  const frame = viewer.querySelector('.photo');
  const caption = viewer.querySelector('.photo-controls span');
  const [previous, next] = viewer.querySelectorAll('.photo-controls button');
  let current = 0;

  function showPhoto(index) {
    current = (index + photos.length) % photos.length;
    const link = photos[current];
    const image = link.querySelector('img').cloneNode();
    image.loading = 'eager';
    frame.replaceChildren(image);
    caption.textContent = link.querySelector('span').textContent;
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
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
}

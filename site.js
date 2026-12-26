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

const projects = document.querySelector('#projects');
const items = Array.from(projects.querySelectorAll('details'));
const toggle = document.querySelector('.index-toggle');
const workTitle = document.querySelector('#work-title');
const dialog = document.querySelector('#project');
const projectContent = dialog.querySelector('.project-content');

function showProjects(showAll) {
  projects.classList.toggle('index', showAll);
  toggle.setAttribute('aria-pressed', String(showAll));
  toggle.querySelector('span').textContent = showAll ? 'Selected work' : 'All projects';
  workTitle.textContent = showAll ? 'All projects' : 'Selected work';
  const ordered = showAll ? byYear : items;
  for (const item of ordered) {
    item.hidden = !showAll && !item.classList.contains('feature');
    projects.append(item);
  }
}

function showProject(item) {
  const story = item.querySelector('.story').cloneNode(true);
  const title = document.createElement('h2');
  title.id = 'project-title';
  title.textContent = item.querySelector('.project-name').textContent;
  story.prepend(title);
  projectContent.replaceChildren(story);
  const cover = item.querySelector('img');
  if (cover) {
    const image = cover.cloneNode();
    image.loading = 'eager';
    projectContent.prepend(image);
  }
  dialog.showModal();
  dialog.scrollTop = 0;
}

const projectYear = item => Number(item.querySelector('.year').textContent) || 0;
const byYear = [...items].sort((a, b) => projectYear(b) - projectYear(a));
showProjects(false);
toggle.hidden = false;
toggle.addEventListener('click', () => showProjects(!projects.classList.contains('index')));

// The summaries also work as native disclosures if dialogs are unavailable.
if (typeof dialog.showModal === 'function') {
  for (const item of items) {
    item.querySelector('summary').setAttribute('aria-haspopup', 'dialog');
  }
  projects.addEventListener('click', event => {
    const summary = event.target.closest('summary');
    if (!summary) return;
    event.preventDefault();
    showProject(summary.parentElement);
  });
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
}

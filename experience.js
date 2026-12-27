const roles = Array.from(document.querySelectorAll('#work-entries details'));
const rolesToggle = document.querySelector('.roles-toggle');

function syncRolesToggle() {
  const expanded = roles.every(role => role.open);
  rolesToggle.setAttribute('aria-expanded', String(expanded));
  rolesToggle.querySelector('span').textContent = expanded ? 'Collapse all' : 'Expand all';
}

for (const role of roles) role.addEventListener('toggle', syncRolesToggle);
rolesToggle.addEventListener('click', () => {
  const expand = !roles.every(role => role.open);
  for (const role of roles) role.open = expand;
});
syncRolesToggle();
rolesToggle.hidden = false;

const projects = document.querySelector('#projects');
const items = Array.from(projects.querySelectorAll('details'));
const toggle = document.querySelector('.index-toggle');
const workTitle = document.querySelector('#work-title');
const dialog = document.querySelector('#project');
const projectContent = dialog.querySelector('.project-content');

function showProjects(showAll) {
  projects.classList.toggle('index', showAll);
  toggle.setAttribute('aria-pressed', String(showAll));
  toggle.querySelector('span').textContent = showAll ? 'Selected projects' : 'All projects';
  workTitle.textContent = showAll ? 'All projects' : 'Selected projects';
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
    if (cover.dataset.detailSrc) image.src = cover.dataset.detailSrc;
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

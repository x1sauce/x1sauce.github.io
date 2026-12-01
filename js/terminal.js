import { portfolio } from '../data/portfolio.js';
import { commandNames, runCommand, themeNames } from './terminal-commands.js';
import { createSnakeGame } from './terminal-games.js';

const panesElement = document.getElementById('panes');
const themeSelect = document.getElementById('theme-select');
const languageSelect = document.getElementById('language-select');
const closeSplit = document.getElementById('close-split');
const dialogs = {
  projects: document.getElementById('projects-dialog'),
  skills: document.getElementById('skills-dialog'),
  game: document.getElementById('game-dialog'),
};
const storageKey = 'portfolio-terminal-history';
const state = { panes: [], active: null, theme: 'default', language: 'en', history: [], dialogOrigin: null, nextPaneId: 1 };

function loadHistory() {
  try {
    const value = JSON.parse(sessionStorage.getItem(storageKey) || '[]');
    return Array.isArray(value) ? value.filter(item => typeof item === 'string').slice(-100) : [];
  } catch { return []; }
}
function saveHistory() {
  try { sessionStorage.setItem(storageKey, JSON.stringify(state.history)); } catch { /* Terminal still works if storage is unavailable. */ }
}
state.history = loadHistory();

function element(tag, className, value) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value !== undefined) node.textContent = String(value);
  return node;
}
function safeLink(url, allowEmail = false) {
  try {
    const parsed = new URL(url, window.location.href);
    return ['https:', 'http:', ...(allowEmail ? ['mailto:'] : [])].includes(parsed.protocol) ? parsed.href : null;
  } catch { return null; }
}
function appendEntries(pane, entries) {
  const fragment = document.createDocumentFragment();
  for (const entry of entries) {
    const row = element('div', `output-entry ${entry.type === 'link' ? '' : entry.type || ''}`.trim());
    if (entry.type === 'link') {
      const href = safeLink(entry.url, true);
      if (href) {
        const link = element('a', '', entry.text);
        link.href = href;
        if (new URL(href).protocol !== 'mailto:') { link.target = '_blank'; link.rel = 'noopener noreferrer'; }
        row.append(link);
      } else row.textContent = entry.text;
    } else row.textContent = entry.text;
    fragment.append(row);
  }
  pane.output.append(fragment);
  pane.output.scrollTop = pane.output.scrollHeight;
}
function activate(pane, focus = false) {
  state.active = pane;
  for (const candidate of state.panes) candidate.node.classList.toggle('is-active', candidate === pane);
  document.getElementById('active-pane-status').textContent = `Pane ${pane.id} active`;
  if (focus) pane.input.focus();
}
function setTheme(value) {
  if (!themeNames.includes(value)) return;
  state.theme = value;
  document.body.dataset.terminalTheme = value;
  themeSelect.value = value;
  game.refresh();
}
function setLanguage(value) {
  if (!portfolio.terminalLocales[value]) return;
  state.language = value;
  languageSelect.value = value;
  document.documentElement.lang = value;
  document.getElementById('back-label').textContent = ({ en: 'Visual portfolio', de: 'Visuelles Portfolio', fr: 'Portfolio visuel', sq: 'Portofoli vizual' })[value];
  document.getElementById('window-title').textContent = ({ en: 'Terminal Resume', de: 'Terminal-Lebenslauf', fr: 'CV terminal', sq: 'CV në terminal' })[value];
  for (const pane of state.panes) {
    pane.prompt.textContent = `${portfolio.terminalLocales[value].prompt}@portfolio ~ $`;
    pane.input.placeholder = portfolio.terminalLocales[value].greeting;
  }
}
function openDialog(dialog) {
  state.dialogOrigin = state.active;
  dialog.showModal();
  dialog.querySelector('.dialog-close').focus();
}
function openProjects(id) {
  const container = document.getElementById('projects-content');
  container.replaceChildren();
  for (const project of portfolio.projects.filter(item => !id || item.id === id)) {
    const card = element('article', 'project-card');
    card.append(element('h3', '', `${project.icon} ${project.name}`));
    card.append(element('p', 'project-meta', `${project.status} · ${project.technologies.join(' / ')}`));
    card.append(element('p', '', project.tagline));
    card.append(element('p', '', project.description));
    const links = element('div', 'project-links');
    for (const [label, url] of [['Live demo ↗', project.liveUrl], ['Repository ↗', project.repository]]) {
      const href = safeLink(url);
      if (!href) continue;
      const link = element('a', '', label);
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      links.append(link);
    }
    card.append(links);
    container.append(card);
  }
  openDialog(dialogs.projects);
}
function openSkills() {
  const container = document.getElementById('skills-content');
  const max = Math.max(1, ...portfolio.skills.map(group => group.items.length));
  container.replaceChildren(element('p', 'chart-note', 'Select a category to inspect its skills. Bar length shows the number of listed skills, not proficiency.'));
  portfolio.skills.forEach((group, index) => {
    const item = element('div', 'chart-item');
    const row = element('button', 'chart-row');
    row.type = 'button';
    row.setAttribute('aria-expanded', 'false');
    row.setAttribute('aria-controls', `chart-details-${index}`);
    const track = element('span', 'chart-track');
    track.setAttribute('aria-hidden', 'true');
    const fill = element('span', 'chart-fill');
    fill.style.width = `${group.items.length / max * 100}%`;
    track.append(fill);
    row.append(element('span', '', group.category), track, element('span', 'chart-count', String(group.items.length)));
    const details = element('div', 'chart-details');
    details.id = `chart-details-${index}`;
    details.hidden = true;
    group.items.forEach(skill => details.append(element('span', '', skill)));
    row.addEventListener('click', () => {
      details.hidden = !details.hidden;
      row.setAttribute('aria-expanded', String(!details.hidden));
    });
    item.append(row, details);
    container.append(item);
  });
  openDialog(dialogs.skills);
}
function toggleMatrix(pane) {
  const existing = pane.node.querySelector('.matrix-rain');
  if (existing) { existing.remove(); appendEntries(pane, [{ text: 'Matrix rain off.', type: 'muted' }]); return; }
  const rain = element('div', 'matrix-rain');
  rain.setAttribute('aria-hidden', 'true');
  const glyphs = '01100110100101101010110100110101';
  for (let index = 0; index < 18; index++) {
    const column = element('span', '', glyphs.slice(index) + glyphs.slice(0, index));
    column.style.setProperty('--column', String(index));
    rain.append(column);
  }
  pane.node.prepend(rain);
  appendEntries(pane, [{ text: 'Matrix rain on.', type: 'muted' }]);
}
function performEffect(effect, pane) {
  if (!effect) return;
  switch (effect.type) {
    case 'clear': pane.output.replaceChildren(); break;
    case 'theme': setTheme(effect.value); break;
    case 'language': setLanguage(effect.value); break;
    case 'projects': openProjects(effect.value); break;
    case 'skills-visual': openSkills(); break;
    case 'snake': openDialog(dialogs.game); game.open(); break;
    case 'matrix': toggleMatrix(pane); break;
    case 'resume': window.location.assign('./index.html'); break;
  }
}
function submit(pane) {
  const raw = pane.input.value.trim();
  pane.input.value = '';
  pane.historyIndex = null;
  pane.draft = '';
  if (!raw) return;
  activate(pane);
  appendEntries(pane, [{ type: 'prompt-echo', text: `${pane.prompt.textContent} ${raw}` }]);
  state.history.push(raw);
  state.history = state.history.slice(-100);
  saveHistory();
  const result = runCommand(raw, { portfolio, history: state.history, theme: state.theme, language: state.language });
  appendEntries(pane, result.entries);
  performEffect(result.effect, pane);
}
function handleInputKeys(event, pane) {
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    if (!state.history.length) return;
    event.preventDefault();
    if (pane.historyIndex === null) { pane.historyIndex = state.history.length; pane.draft = pane.input.value; }
    pane.historyIndex = Math.max(0, Math.min(state.history.length, pane.historyIndex + (event.key === 'ArrowUp' ? -1 : 1)));
    pane.input.value = pane.historyIndex === state.history.length ? pane.draft : state.history[pane.historyIndex];
    pane.input.setSelectionRange(pane.input.value.length, pane.input.value.length);
  }
  if (event.key === 'Tab' && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey) {
    const value = pane.input.value;
    const prefix = value.trimStart().toLowerCase();
    if (!prefix || /\s/.test(prefix)) return;
    const options = commandNames.filter(name => name.startsWith(prefix));
    if (!options.length) return;
    event.preventDefault();
    if (options.length === 1) pane.input.value = `${options[0]} `;
    else appendEntries(pane, [{ type: 'muted', text: options.join('    ') }]);
  }
}
function createPane() {
  const id = state.nextPaneId++;
  const pane = { id, node: element('section', 'terminal-pane'), output: element('div', 'pane-output'), input: element('input', 'pane-input'), prompt: element('span', 'pane-prompt'), historyIndex: null, draft: '' };
  pane.node.setAttribute('aria-label', `Terminal pane ${id}`);
  pane.output.setAttribute('role', 'log');
  pane.output.setAttribute('aria-label', `Output for terminal pane ${id}`);
  pane.output.setAttribute('aria-live', 'polite');
  pane.input.type = 'text';
  pane.input.autocomplete = 'off';
  pane.input.spellcheck = false;
  pane.input.setAttribute('aria-label', `Command input for terminal pane ${id}`);
  const form = element('form', 'pane-form');
  form.setAttribute('aria-label', `Run command in terminal pane ${id}`);
  form.append(pane.prompt, pane.input);
  pane.node.append(element('span', 'pane-label', `● Pane ${id}`), pane.output, form);
  form.addEventListener('submit', event => { event.preventDefault(); submit(pane); });
  pane.input.addEventListener('keydown', event => handleInputKeys(event, pane));
  pane.input.addEventListener('focus', () => activate(pane));
  pane.node.addEventListener('pointerdown', () => activate(pane));
  state.panes.push(pane);
  panesElement.append(pane.node);
  setLanguage(state.language);
  const welcome = element('div', 'pane-welcome');
  welcome.setAttribute('aria-hidden', 'true');
  welcome.append(
    element('span', 'pane-welcome__eyebrow', '// INTERACTIVE RESUME  001'),
    element('strong', 'pane-welcome__name', portfolio.profile.name),
    element('span', 'pane-welcome__role', portfolio.profile.title),
    element('span', 'pane-welcome__hint', 'help  /  projects  /  snake  ↗'),
  );
  pane.output.append(welcome);
  appendEntries(pane, [
    { type: 'heading', text: `${portfolio.profile.name} / ${portfolio.profile.title}` },
    { text: `${portfolio.profile.location} · ${portfolio.terminalLocales[state.language].greeting}`, type: 'muted' },
  ]);
  return pane;
}
function split(direction) {
  panesElement.classList.remove('split-horizontal', 'split-vertical');
  panesElement.classList.add(`split-${direction}`);
  if (state.panes.length === 1) activate(createPane(), true);
  closeSplit.disabled = false;
}
function closeActiveSplit() {
  if (state.panes.length < 2) return;
  const closed = state.active;
  const survivor = state.panes.find(pane => pane !== closed);
  closed.node.remove();
  state.panes = [survivor];
  panesElement.classList.remove('split-horizontal', 'split-vertical');
  closeSplit.disabled = true;
  activate(survivor, true);
}

const game = createSnakeGame({
  dialog: dialogs.game,
  canvas: document.getElementById('game-canvas'),
  startButton: document.getElementById('game-start'),
  pauseButton: document.getElementById('game-pause'),
  scoreElement: document.getElementById('game-score'),
  statusElement: document.getElementById('game-status'),
});
for (const dialog of Object.values(dialogs)) {
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    const origin = state.panes.includes(state.dialogOrigin) ? state.dialogOrigin : state.active;
    if (origin) activate(origin, true);
    state.dialogOrigin = null;
  });
}
document.getElementById('split-horizontal').addEventListener('click', () => split('horizontal'));
document.getElementById('split-vertical').addEventListener('click', () => split('vertical'));
closeSplit.addEventListener('click', closeActiveSplit);
document.getElementById('open-projects').addEventListener('click', () => openProjects());
themeSelect.addEventListener('change', () => setTheme(themeSelect.value));
languageSelect.addEventListener('change', () => setLanguage(languageSelect.value));
document.addEventListener('keydown', event => {
  if (Object.values(dialogs).some(dialog => dialog.open)) return;
  if (event.ctrlKey && !event.altKey && !event.metaKey && event.key.toLowerCase() === 'l') {
    event.preventDefault();
    state.active.output.replaceChildren();
    state.active.input.focus();
  }
  if (event.ctrlKey && event.shiftKey && !event.altKey && !event.metaKey) {
    if (event.key.toLowerCase() === 'h') { event.preventDefault(); split('horizontal'); }
    if (event.key.toLowerCase() === 'v') { event.preventDefault(); split('vertical'); }
  }
});
activate(createPane(), true);

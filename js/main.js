import { portfolio } from '../data/portfolio.js';
import { renderJourney } from './journey.js';

const { profile, metadata } = portfolio;
document.documentElement.classList.add('js-enabled');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function element(tag, className = '', text = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = text;
  return node;
}

function externalLink(label, url, className = '') {
  const link = element('a', className, label);
  link.href = url;
  if (/^https?:\/\//i.test(url)) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  return link;
}

function renderMetadata() {
  document.title = metadata.title;
  document.querySelector('meta[name="description"]').content = metadata.description;
  document.querySelector('meta[property="og:title"]').content = metadata.title;
  document.querySelector('meta[property="og:description"]').content = metadata.description;
  document.querySelector('meta[property="og:image"]').content = new URL(metadata.imagePath, metadata.siteUrl).href;
  document.querySelector('meta[property="og:url"]').content = metadata.siteUrl;
  document.querySelector('link[rel="canonical"]').href = metadata.siteUrl;
}

function renderHero() {
  document.getElementById('brand-initials').textContent = profile.initials;
  document.getElementById('hero-greeting').textContent = profile.greeting;
  const heading = document.getElementById('hero-title');
  heading.append(element('span', '', 'I’m'));
  const wrap = element('span', 'scramble-wrap');
  const measure = element('span', 'scramble-measure', profile.name);
  measure.setAttribute('aria-hidden', 'true');
  const display = element('span', 'scramble-display', profile.name);
  display.setAttribute('aria-hidden', 'true');
  wrap.append(measure, display, element('span', 'sr-only', profile.name));
  heading.append(wrap);
  document.getElementById('hero-role').textContent = `${profile.title} / ${profile.location}`;
  document.getElementById('hero-bio').textContent = profile.bio;
  document.getElementById('portrait').src = profile.photo;
  document.getElementById('portrait').alt = profile.portraitAlt;
  document.getElementById('art-label').textContent = profile.availability;
  const socials = document.getElementById('hero-social');
  portfolio.socials.forEach(({ label, url, symbol }) => {
    const link = externalLink(symbol, url);
    link.setAttribute('aria-label', label);
    link.title = label;
    socials.append(link);
  });
  const skillRail = document.getElementById('hero-skills');
  portfolio.heroSkills.forEach(skill => skillRail.append(element('span', '', skill)));
  if (!reducedMotion.matches) {
    const start = () => scramble(display, profile.name);
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); start(); }
    }, { threshold: .3 });
    observer.observe(heading);
  }
}

function scramble(target, finalText) {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#@*';
  let frame = 0;
  const interval = window.setInterval(() => {
    frame += 1;
    const resolved = Math.min(finalText.length, Math.floor(frame / 2));
    target.textContent = [...finalText].map((char, index) => {
      if (char === ' ' || char === '_') return char;
      return index < resolved ? char : alphabet[Math.floor(Math.random() * alphabet.length)];
    }).join('');
    if (resolved >= finalText.length) { target.textContent = finalText; clearInterval(interval); }
  }, 38);
}

function renderAbout() {
  const root = document.getElementById('about-copy');
  portfolio.about.forEach(({ before, highlight, after, direction }) => {
    const p = element('p', 'reveal');
    const marker = element('span', 'marker', highlight);
    marker.dataset.direction = direction;
    p.append(document.createTextNode(before), marker, document.createTextNode(after));
    root.append(p);
  });
}

function renderSkills() {
  const root = document.getElementById('skills-grid');
  portfolio.skills.forEach(({ category, symbol, color, items }, index) => {
    const card = element('article', 'skill-card reveal');
    card.dataset.color = color;
    const top = element('div', 'skill-card-head');
    const icon = element('span', '', symbol);
    icon.setAttribute('aria-hidden', 'true');
    top.append(icon, element('h3', '', category));
    const tags = element('div', 'skill-tags');
    items.forEach(item => tags.append(element('span', '', item)));
    card.append(top, tags);
    card.style.transitionDelay = `${index % 3 * 60}ms`;
    root.append(card);
  });
}

function renderProjects() {
  const root = document.getElementById('projects-grid');
  portfolio.projects.forEach((project, index) => {
    const card = element('article', 'project-card reveal');
    const art = element('div', 'project-art');
    const glyph = element('strong', '', project.icon);
    glyph.setAttribute('aria-hidden', 'true');
    art.append(glyph, element('small', '', project.status));
    const body = element('div', 'project-body');
    body.append(element('span', 'project-number', `PROJECT / ${String(index + 1).padStart(2, '0')}`), element('h3', '', project.name), element('p', '', project.tagline), element('p', 'project-description', project.description));
    const tags = element('div', 'project-tags');
    project.technologies.forEach(tech => tags.append(element('span', '', tech)));
    const links = element('div', 'project-links');
    links.append(externalLink('Live project ↗', project.liveUrl), externalLink('Repository ↗', project.repository));
    body.append(tags, links);
    card.append(art, body);
    root.append(card);
  });
}

function renderMore() {
  const education = document.getElementById('education-list');
  portfolio.education.forEach(item => {
    const card = element('article', 'education-card');
    card.append(element('small', '', item.period), element('h3', '', item.degree), element('p', '', item.institution), element('p', '', item.note), element('small', '', `↗ ${item.location}`));
    education.append(card);
  });
  const languages = document.getElementById('languages-list');
  languages.className = 'language-list';
  portfolio.languages.forEach(({ name, level, rating }) => {
    const row = element('div', 'language-row');
    const text = element('div');
    text.append(element('strong', '', name), element('small', '', level));
    const pips = element('span', 'language-pips');
    pips.setAttribute('aria-label', `${rating} of 5`);
    for (let i = 0; i < 5; i++) {
      const pip = element('i', i < rating ? 'filled' : '');
      pip.setAttribute('aria-hidden', 'true');
      pips.append(pip);
    }
    row.append(text, pips);
    languages.append(row);
  });
}

function renderContactAndFooter() {
  document.getElementById('email-cta').href = `mailto:${profile.email}`;
  const contact = document.getElementById('contact-links');
  portfolio.socials.forEach(({ label, url, symbol }) => {
    const link = externalLink(label, url);
    const icon = element('span', '', symbol);
    icon.setAttribute('aria-hidden', 'true');
    link.append(icon);
    contact.append(link);
  });
  document.getElementById('footer-name').textContent = profile.name;
  document.getElementById('footer-title').textContent = `${profile.title} · ${profile.location}`;
  document.getElementById('copyright').textContent = `© ${new Date().getFullYear()} ${profile.name}`;
}

function setupReveals() {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) { target.classList.add('is-visible'); revealObserver.unobserve(target); }
    });
  }, { rootMargin: '0px 0px -45px 0px', threshold: .08 });
  document.querySelectorAll('.reveal,.paper-tear').forEach(node => revealObserver.observe(node));
  const markerObserver = new IntersectionObserver(entries => {
    entries.forEach(({ target, isIntersecting }) => {
      if (isIntersecting) { target.classList.add('is-visible'); markerObserver.unobserve(target); }
    });
  }, { threshold: .6 });
  document.querySelectorAll('.marker').forEach(node => markerObserver.observe(node));
}

function setupNavigation() {
  const menu = document.getElementById('menu-toggle');
  const nav = document.getElementById('primary-nav');
  const closeMenu = () => { nav.classList.remove('is-open'); menu.setAttribute('aria-expanded', 'false'); menu.setAttribute('aria-label', 'Open navigation'); };
  menu.addEventListener('click', () => {
    const open = !nav.classList.contains('is-open');
    nav.classList.toggle('is-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  });
  nav.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && nav.classList.contains('is-open')) { closeMenu(); menu.focus(); } });
  document.addEventListener('click', event => { if (!event.target.closest('.site-header')) closeMenu(); });
  const sectionLinks = document.querySelectorAll('[data-nav],.checkpoint-nav a');
  const sectionObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const id = entry.target.id;
      sectionLinks.forEach(link => {
        const active = link.getAttribute('href') === `#${id}`;
        link.classList.toggle('is-active', active);
        if (link.hasAttribute('data-nav')) active ? link.setAttribute('aria-current', 'location') : link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-22% 0px -62% 0px' });
  document.querySelectorAll('main > section[id]').forEach(section => sectionObserver.observe(section));
  let queued = false;
  const updateProgress = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    document.getElementById('progress-fill').style.width = `${scrollable ? Math.min(100, Math.max(0, window.scrollY / scrollable * 100)) : 100}%`;
    queued = false;
  };
  window.addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(updateProgress); } }, { passive: true });
  updateProgress();
}

function setupThemeAndDecorations() {
  const button = document.getElementById('theme-toggle');
  const stored = localStorage.getItem('portfolio-theme');
  if (stored === 'night') document.documentElement.dataset.theme = 'night';
  const update = () => {
    const isNight = document.documentElement.dataset.theme === 'night';
    button.setAttribute('aria-pressed', String(isNight));
    button.setAttribute('aria-label', isNight ? 'Switch to light theme' : 'Switch to dark theme');
    button.textContent = isNight ? '☼' : '◐';
  };
  update();
  button.addEventListener('click', () => {
    document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'night' ? 'day' : 'night';
    localStorage.setItem('portfolio-theme', document.documentElement.dataset.theme);
    update();
  });
  if (!reducedMotion.matches) window.addEventListener('scroll', () => document.querySelector('.hero-art').classList.add('is-falling'), { once: true, passive: true });
}

renderMetadata();
renderHero();
renderAbout();
renderSkills();
renderProjects();
renderMore();
renderContactAndFooter();
renderJourney(document.getElementById('journey-root'), portfolio);
setupReveals();
setupNavigation();
setupThemeAndDecorations();

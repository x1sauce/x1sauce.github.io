const DEFAULT_COPY = {
  eyebrow: 'FIELD NOTES / 01',
  annotation: 'A few chapters, a few places, one unfolding story.',
  coverEyebrow: 'THE WORK SO FAR',
  coverTitle: 'A collection of chapters.',
  coverSubtitle: 'Open the folder to trace the work and the places behind it.',
  openLabel: 'Open journey',
  timelineEyebrow: 'CHAPTERS / EXPERIENCE',
  mapEyebrow: 'PINNED PLACES',
  mapTitle: 'Where the story happened',
  resetLabel: 'Reset map',
  dateLabel: 'WHEN',
  locationLabel: 'WHERE',
  technologiesLabel: 'TOOLS',
  coordinatesLabel: 'COORDINATES',
  mapUnavailableLabel: 'The map needs Leaflet to load. You can still browse every chapter here.',
};

const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const TILE_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function field(label, value, className = '') {
  const group = node('span', `journey-card__field ${className}`);
  group.append(node('span', 'journey-card__field-label', label), node('span', 'journey-card__field-value', value));
  return group;
}

function coordinatesFor(entry, locations) {
  const location = locations.find((item) => item.id === entry.locationId);
  const pair = entry.coordinates ?? location?.coordinates;
  if (!Array.isArray(pair) || pair.length !== 2 || !pair.every((number) => Number.isFinite(number))) return null;
  if (Math.abs(pair[0]) > 90 || Math.abs(pair[1]) > 180) return null;
  return pair;
}

function pinIcon(L, count, active) {
  const content = node('span', 'journey-map-pin__center', count > 1 ? String(count) : '');
  return L.divIcon({
    html: content,
    className: `journey-map-pin${active ? ' is-active' : ''}`,
    iconSize: [38, 44],
    iconAnchor: [19, 43],
    popupAnchor: [0, -38],
  });
}

/** Build the folder, timeline and bidirectional Leaflet map from the portfolio data. */
export function renderJourney(root, portfolio) {
  if (!root) throw new TypeError('renderJourney needs a root element');
  const copy = { ...DEFAULT_COPY, ...portfolio.journey };
  const entries = Array.isArray(portfolio.experience) ? portfolio.experience : [];
  const locations = Array.isArray(portfolio.locations) ? portfolio.locations : [];
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

  const header = node('div', 'journey-header');
  const intro = node('div', 'journey-header__intro');
  intro.append(node('span', 'journey-eyebrow', copy.eyebrow), node('h2', 'journey-title', 'Journey'));
  intro.lastChild.id = 'journey-title';
  header.append(intro, node('p', 'journey-header__note', copy.annotation));

  const book = node('div', 'journey-book');
  const cover = node('div', 'journey-book__cover');
  const tab = node('span', 'journey-book__tab', '01 — JOURNEY');
  tab.setAttribute('aria-hidden', 'true');
  const coverContent = node('div', 'journey-book__cover-content');
  const coverIndex = node('span', 'journey-book__index', `ARCHIVE / ${String(entries.length).padStart(2, '0')} CHAPTERS`);
  const coverHeading = node('h3', 'journey-book__heading', copy.coverTitle);
  const coverDescription = node('p', 'journey-book__description', copy.coverSubtitle);
  const openButton = node('button', 'journey-book__open', copy.openLabel);
  openButton.type = 'button';
  openButton.setAttribute('aria-expanded', 'false');
  openButton.setAttribute('aria-controls', 'journey-pages');
  coverContent.append(node('span', 'journey-book__eyebrow', copy.coverEyebrow), coverIndex, coverHeading, coverDescription, openButton);
  const compass = node('div', 'journey-book__compass');
  compass.setAttribute('aria-hidden', 'true');
  compass.append(node('span', 'journey-book__compass-line'), node('span', 'journey-book__compass-initial', 'N'));
  cover.append(tab, coverContent, compass, node('span', 'journey-book__folio', 'OPEN / EXPLORE / CONNECT'));

  const pages = node('div', 'journey-book__pages');
  pages.id = 'journey-pages';
  pages.inert = true;
  pages.setAttribute('aria-hidden', 'true');
  const layout = node('div', 'journey-layout');
  const timeline = node('div', 'journey-timeline');
  const timelineHeader = node('div', 'journey-timeline__header');
  timelineHeader.append(node('span', 'journey-eyebrow', copy.timelineEyebrow), node('span', 'journey-timeline__count', String(entries.length).padStart(2, '0')));
  const list = node('ol', 'journey-timeline__list');
  const cardButtons = new Map();
  const pins = new Map();
  let map;

  const mapPanel = node('div', 'journey-map-panel');
  const mapHeader = node('div', 'journey-map-panel__header');
  const mapLabels = node('div', 'journey-map-panel__labels');
  mapLabels.append(node('span', 'journey-eyebrow', copy.mapEyebrow), node('h3', 'journey-map-panel__title', copy.mapTitle));
  const resetButton = node('button', 'journey-map-panel__reset', copy.resetLabel);
  resetButton.type = 'button';
  mapHeader.append(mapLabels, resetButton);
  const mapContainer = node('div', 'journey-map');
  mapContainer.setAttribute('role', 'region');
  mapContainer.setAttribute('aria-label', copy.mapTitle);
  const mapStatus = node('p', 'journey-map-panel__status');
  mapStatus.setAttribute('role', 'status');
  mapPanel.append(mapHeader, mapContainer, mapStatus);

  function selectEntry(id, fromMarker = false) {
    if (!cardButtons.has(id)) return;
    for (const [entryId, button] of cardButtons) {
      const active = entryId === id;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    }
    for (const group of pins.values()) {
      updatePin(group, group.entries.some((entry) => entry.id === id));
    }
    const entry = entries.find((item) => item.id === id);
    const pair = entry && coordinatesFor(entry, locations);
    if (map && pair) {
      map.flyTo(pair, Math.max(map.getZoom(), 5), { animate: !reducedMotion, duration: 0.8 });
      const group = pins.get(pair.join(','));
      if (group) group.marker.openPopup();
    }
    if (fromMarker) {
      cardButtons.get(id).scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'nearest' });
      cardButtons.get(id).focus({ preventScroll: true });
    }
  }

  entries.forEach((entry, index) => {
    const item = node('li', 'journey-timeline__item');
    const button = node('button', 'journey-card');
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    const pair = coordinatesFor(entry, locations);
    const location = locations.find((place) => place.id === entry.locationId);
    const locationName = entry.location || location?.label || '—';
    const number = node('span', 'journey-card__number', String(index + 1).padStart(2, '0'));
    const title = node('span', 'journey-card__title', entry.title || 'Untitled chapter');
    const heading = node('span', 'journey-card__heading');
    heading.append(number, title);
    const details = node('span', 'journey-card__details');
    details.append(
      field(copy.dateLabel, [entry.startDate, entry.endDate].filter(Boolean).join(' — ') || '—'),
      field(copy.locationLabel, locationName),
    );
    const description = node('span', 'journey-card__description', entry.description || '');
    const bottom = node('span', 'journey-card__bottom');
    const tech = node('span', 'journey-card__tags');
    for (const technology of entry.technologies ?? []) tech.append(node('span', 'journey-card__tag', technology));
    bottom.append(
      field(copy.technologiesLabel, '', 'journey-card__technology'),
      field(copy.coordinatesLabel, pair ? `${pair[0].toFixed(3)}°, ${pair[1].toFixed(3)}°` : '—', 'journey-card__coordinates'),
    );
    bottom.firstChild.lastChild.replaceWith(tech);
    button.append(heading, node('span', 'journey-card__organization', entry.organization || ''), details, description, bottom);
    button.addEventListener('click', () => selectEntry(entry.id));
    item.append(button);
    list.append(item);
    cardButtons.set(entry.id, button);
  });

  timeline.append(timelineHeader, list);
  layout.append(timeline, mapPanel);
  pages.append(layout);
  book.append(cover, pages);
  root.replaceChildren(header, book);

  function wirePin(group) {
    const icon = group.marker.getElement();
    if (!icon) return;
    icon.setAttribute('aria-label', group.label);
    if (icon.dataset.journeyKeyboard) return;
    icon.dataset.journeyKeyboard = 'true';
    icon.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      selectEntry(group.entries[0].id, true);
    });
  }

  function updatePin(group, active) {
    group.marker.setIcon(pinIcon(window.L, group.entries.length, active));
    wirePin(group);
  }

  function createMap() {
    const L = window.L;
    if (!L?.map || !L?.tileLayer || !L?.marker) {
      mapStatus.textContent = copy.mapUnavailableLabel;
      mapContainer.classList.add('journey-map--unavailable');
      resetButton.disabled = true;
      return;
    }
    map = L.map(mapContainer, { scrollWheelZoom: false, zoomControl: true });
    L.tileLayer(TILE_URL, { maxZoom: 19, attribution: TILE_ATTRIBUTION }).addTo(map);

    for (const entry of entries) {
      const pair = coordinatesFor(entry, locations);
      if (!pair) continue;
      const key = pair.join(',');
      if (!pins.has(key)) pins.set(key, { pair, entries: [], marker: null });
      pins.get(key).entries.push(entry);
    }
    for (const group of pins.values()) {
      const label = `${group.entries[0].location || 'Journey stop'}: ${group.entries.map((entry) => entry.title).join(', ')}`;
      const marker = L.marker(group.pair, {
        icon: pinIcon(L, group.entries.length, false),
        keyboard: true,
      }).addTo(map);
      group.label = label;
      group.marker = marker;
      marker.on('add', () => wirePin(group));
      wirePin(group);
      const popup = node('div', 'journey-map-popup');
      popup.append(node('span', 'journey-map-popup__heading', group.entries[0].location || 'Journey stop'));
      for (const entry of group.entries) {
        const choice = node('button', 'journey-map-popup__choice', `${entry.title} · ${entry.organization}`);
        choice.type = 'button';
        choice.addEventListener('click', () => selectEntry(entry.id, true));
        popup.append(choice);
      }
      marker.bindPopup(popup);
      marker.on('click', () => selectEntry(group.entries[0].id, true));
    }
    resetMap();
    window.requestAnimationFrame(() => map?.invalidateSize());
  }

  function resetMap() {
    if (!map) return;
    for (const button of cardButtons.values()) {
      button.classList.remove('is-active');
      button.setAttribute('aria-pressed', 'false');
    }
    for (const group of pins.values()) updatePin(group, false);
    map.closePopup();
    const all = [...pins.values()].map((group) => group.pair);
    if (all.length > 1) map.fitBounds(all, { padding: [36, 36], maxZoom: 6, animate: false });
    else map.setView(all[0] ?? [20, 0], all.length ? 5 : 2, { animate: false });
  }

  resetButton.addEventListener('click', resetMap);
  openButton.addEventListener('click', () => {
    if (book.classList.contains('is-open')) return;
    book.classList.add('is-open');
    openButton.setAttribute('aria-expanded', 'true');
    cover.inert = true;
    cover.setAttribute('aria-hidden', 'true');
    pages.inert = false;
    pages.removeAttribute('aria-hidden');
    createMap();
    const focusFirst = () => {
      map?.invalidateSize();
      cardButtons.values().next().value?.focus({ preventScroll: true });
    };
    if (reducedMotion) window.setTimeout(focusFirst, 0);
    else {
      let focused = false;
      const reveal = () => {
        if (focused) return;
        focused = true;
        pages.removeEventListener('transitionend', onTransitionEnd);
        focusFirst();
      };
      const onTransitionEnd = (event) => {
        if (event.target === pages && event.propertyName === 'opacity') reveal();
      };
      pages.addEventListener('transitionend', onTransitionEnd);
      window.setTimeout(reveal, 700);
    }
  });
}

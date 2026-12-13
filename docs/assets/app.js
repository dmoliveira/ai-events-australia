const THEME_KEY = "ai-events-theme";
const FAVORITES_KEY = "ai-events-favorites";

const TOPIC_META = {
  ai: { label: "AI", emoji: "🤖" },
  "machine-learning": { label: "Machine Learning", emoji: "🧠" },
  "data-science": { label: "Data Science", emoji: "📊" },
  "generative-ai": { label: "Generative AI", emoji: "✨" },
  "ai-engineering": { label: "AI Engineering", emoji: "🛠️" },
  agents: { label: "Agents", emoji: "🧩" },
  python: { label: "Python", emoji: "🐍" },
  "computer-science": { label: "Computer Science", emoji: "💻" },
  "data-engineering": { label: "Data Engineering", emoji: "🗄️" },
  cloud: { label: "Cloud", emoji: "☁️" },
  ethics: { label: "Ethics", emoji: "⚖️" },
  governance: { label: "Governance", emoji: "🏛️" },
  "health-ai": { label: "Health AI", emoji: "🏥" },
  training: { label: "Training", emoji: "🎓" },
  networking: { label: "Networking", emoji: "🤝" },
  "creative-ai": { label: "Creative AI", emoji: "🎬" },
  "business-ai": { label: "Business AI", emoji: "💼" },
  "business-tech": { label: "Business Tech", emoji: "🚀" },
  innovation: { label: "Innovation", emoji: "🌟" },
  careers: { label: "Careers", emoji: "💼" },
  databases: { label: "Databases", emoji: "🍃" },
};

const CITY_COORDS = {
  Melbourne: { lat: -37.8136, lng: 144.9631 },
  Sydney: { lat: -33.8688, lng: 151.2093 },
  Brisbane: { lat: -27.4698, lng: 153.0251 },
  Adelaide: { lat: -34.9285, lng: 138.6007 },
  Canberra: { lat: -35.2809, lng: 149.13 },
  Hobart: { lat: -42.8821, lng: 147.3272 },
  "Gold Coast": { lat: -28.0167, lng: 153.4 },
};

function syncTopbarOffset() {
  const topbar = document.querySelector(".topbar-shell");
  const height = topbar ? Math.ceil(topbar.getBoundingClientRect().height) : 84;
  document.documentElement.style.setProperty("--topbar-offset", `${height}px`);
}

function clearLoadingState() {
  document.querySelectorAll('.loading-block, .loading-card, .loading-grid').forEach((node) => {
    node.classList.remove('loading-block', 'loading-card', 'loading-grid');
  });
}

function initMobileNav() {
  const shell = document.querySelector('.topbar-shell');
  const toggle = document.querySelector('.nav-toggle');
  if (!shell || !toggle) return;
  toggle.addEventListener('click', () => {
    const isOpen = shell.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(isOpen));
    toggle.textContent = isOpen ? '✕ Close' : '☰ Menu';
    syncTopbarOffset();
  });
}

function initActiveNav() {
  const current = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.topbar-nav a').forEach((link) => {
    const href = link.getAttribute('href') || '';
    const target = href.replace('./', '') || 'index.html';
    link.classList.toggle('is-active', target === current);
    if (target === current) link.setAttribute('aria-current', 'page');
  });
}

function ensureToast() {
  let toast = document.querySelector('#ui-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'ui-toast';
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    document.body.appendChild(toast);
  }
  return toast;
}

function showToast(message) {
  const toast = ensureToast();
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove('is-visible'), 1400);
}

function showPageError(message) {
  const target = document.querySelector('#next-events, #calendar-groups, #city-lists, #topic-lists, #events-table-body, #map-preview');
  if (target) {
    const box = document.createElement("div");
    box.className = "notice";
    box.setAttribute("role", "alert");
    box.textContent = message + " ";
    const retry = document.createElement("button");
    retry.type = "button";
    retry.className = "button";
    retry.textContent = "Retry";
    retry.onclick = () => location.reload();
    box.append(retry);
    target.replaceChildren();
    if (target.tagName === "TBODY") {
      const cell = target.insertRow().insertCell();
      cell.colSpan = 6;
      cell.append(box);
    } else target.append(box);
  }
  showToast(message);
}

function applyTheme(theme) {
  const root = document.documentElement;
  const resolved = theme === "auto"
    ? (window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark")
    : theme;
  root.dataset.theme = resolved;
  document.querySelectorAll(".theme-button").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.themeOption === theme);
    button.setAttribute("aria-pressed", String(button.dataset.themeOption === theme));
  });
}

function initTheme() {
  let saved;
  try { saved = localStorage.getItem(THEME_KEY); } catch { /* Use the system preference. */ }
  applyTheme(["light", "dark"].includes(saved) ? saved : "auto");
  document.querySelectorAll(".theme-button").forEach((button) => {
    button.addEventListener("click", () => {
      const theme = button.dataset.themeOption || "auto";
      applyTheme(theme);
      try { localStorage.setItem(THEME_KEY, theme); } catch { showToast("Theme changed for this page only"); }
    });
  });
}

async function loadData() {
  const response = await fetch("./data/events.json");
  if (!response.ok) throw new Error("Event data unavailable");
  const events = await response.json();
  for (const event of events) event.startMs = Date.parse(event.start);
  events.sort((a, b) => a.startMs - b.startMs);
  // Keep counts and group contents in the same snapshot, even during a site update.
  const cities = new Map(), topics = new Map(), byId = new Map();
  function add(groups, key, event) {
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(event);
  }
  for (const event of events) {
    byId.set(event.id, event);
    add(cities, event.city, event);
    for (const topic of event.topics) add(topics, topic, event);
  }
  const counts = groups => Object.fromEntries(Array.from(groups, ([key, list]) => [key, list.length]));
  const meta = { event_count: events.length, city_count: cities.size, topic_count: topics.size,
    city_counts: counts(cities), topic_counts: counts(topics) };
  return { events, meta, byId, cities, topics };
}

const dateFormats = new Map();
function fmtDate(value, timezone = "Australia/Sydney", end) {
  if (!dateFormats.has(timezone)) {
    dateFormats.set(timezone, new Intl.DateTimeFormat("en-AU", {
      dateStyle: "medium", timeStyle: "short", timeZone: timezone,
    }));
  }
  const formatter = dateFormats.get(timezone);
  const start = new Date(value);
  if (end && formatter.formatRange && Date.parse(end) > start.getTime()) {
    return formatter.formatRange(start, new Date(end));
  }
  return formatter.format(start);
}

const viewerZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
function eventTimes(event) {
  const venue = fmtDate(event.start, event.timezone, event.end);
  const local = fmtDate(event.start, viewerZone, event.end);
  const label = zone => zone.split("/").at(-1).replaceAll("_", " ");
  const also = local !== venue ? `<br>Your time (${escapeHtml(label(viewerZone))}): ${local}` : "";
  return `${venue} · ${escapeHtml(label(event.timezone || "Australia/Sydney"))} time${also}`;
}

function topicChip(topic) {
  const meta = TOPIC_META[topic] || { label: topic, emoji: "🔹" };
  return `<span class="pill">${meta.emoji} ${meta.label}</span>`;
}

function toGCalDate(value) {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function cleanVenue(event) {
  return event.venue_name || "Venue TBC";
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

let pageFavorites = null;
function loadFavorites() {
  if (pageFavorites) return new Set(pageFavorites);
  try {
    const ids = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
    return new Set(Array.isArray(ids) ? ids : []);
  } catch {
    return new Set();
  }
}

function saveFavorites(favorites) {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify([...favorites]));
    pageFavorites = null;
  } catch {
    pageFavorites = favorites;
  }
}

let cachedData = null;

function favoriteButton(event) {
  return `<button class="button favorite-button" type="button" data-favorite-id="${escapeHtml(event.id)}" aria-pressed="false">☆ Save</button>`;
}

function modalButton(event, label = "Details") {
  return `<button class="button detail-button" type="button" data-event="${escapeHtml(event.id)}" aria-haspopup="dialog">ℹ️ ${label}</button>`;
}

function eventCard(event) {
  const month = new Intl.DateTimeFormat("en-AU", { month: "short", timeZone: event.timezone }).format(new Date(event.start));
  return `
    <article class="card event-card">
      <span class="calendar-leaf" aria-hidden="true">${month}<b>${event.start.slice(8, 10)}</b></span>
      <div class="eyebrow">${event.emoji} ${event.city}, ${event.state}</div>
      <h3>${event.title}</h3>
      <p class="muted">${event.summary}</p>
      <div class="meta">
        <span>${fmtDate(event.start, event.timezone)}</span>
        <span>•</span>
        <span>${event.format}</span>
        <span>•</span>
        <span>${event.organizer}</span>
      </div>
      <div class="meta small muted"><span>📍 ${cleanVenue(event)}</span></div>
      <div class="chips">${event.topics.map(topicChip).join("")}</div>
      <div class="actions">
        ${favoriteButton(event)}
        ${modalButton(event)}
        <a class="button" href="${event.canonical_url}" target="_blank" rel="noreferrer">🔗 Source</a>
        <a class="button" href="https://www.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&dates=${toGCalDate(event.start)}/${toGCalDate(event.end || event.start)}&details=${encodeURIComponent(event.summary + " " + event.canonical_url)}&location=${encodeURIComponent(`${cleanVenue(event)}, ${event.city}`)}" target="_blank" rel="noreferrer">🗓️ Add</a>
      </div>
    </article>
  `;
}

function sortEvents(events, sortBy) {
  // Input is a filtered copy in chronological order. Stable sort preserves that order within a group.
  switch (sortBy) {
    case "city":
      return events.sort((a, b) => a.city.localeCompare(b.city));
    case "topic":
      return events.sort((a, b) => (a.topics[0] || "").localeCompare(b.topics[0] || ""));
    case "recent":
      return events.reverse();
    case "upcoming":
    default:
      return events;
  }
}

function getUrlState(keys) {
  const params = new URLSearchParams(window.location.search);
  const state = {};
  keys.forEach((key) => {
    const value = params.get(key);
    if (value) state[key] = value;
  });
  return state;
}

function updateUrlState(state) {
  const params = new URLSearchParams(window.location.search);
  Object.entries(state).forEach(([key, value]) => {
    if (value) params.set(key, value);
    else params.delete(key);
  });
  const query = params.toString();
  const next = `${location.pathname}${query ? `?${query}` : ""}${location.hash}`;
  if (next !== location.pathname + location.search + location.hash) history.replaceState(history.state, "", next);
}

async function copyCurrentUrl(button) {
  const url = location.href;
  try {
    await navigator.clipboard.writeText(url);
    showToast('Shareable link copied');
  } catch {
    if (!button.isConnected || url !== location.href) return;
    let input = button.parentElement.querySelector(".manual-copy");
    if (!input) {
      input = document.createElement("input");
      input.className = "manual-copy";
      input.readOnly = true;
      input.setAttribute("aria-label", "Link to copy");
      button.after(input);
    }
    input.value = url;
    input.select();
    showToast("Select and copy this link");
  }
}

const monthFormats = new Map();
function withinPreset(event, preset) {
  if (preset === "week" || preset === "30days") {
    const diff = event.startMs - Date.now();
    return diff >= 0 && diff <= (preset === "week" ? 7 : 30) * 86400000;
  }
  if (preset === "month") {
    if (!monthFormats.has(event.timezone)) {
      monthFormats.set(event.timezone, new Intl.DateTimeFormat("sv-SE", {
        timeZone: event.timezone, year: "numeric", month: "2-digit",
      }));
    }
    return event.start.slice(0, 7) === monthFormats.get(event.timezone).format();
  }
  return true;
}

function presetTopicValue(preset) {
  if (preset === "ai") return "ai";
  if (preset === "genai") return "generative-ai";
  if (preset === "datascience") return "data-science";
  return "";
}

function isTopicPreset(preset) {
  return ["ai", "genai", "datascience"].includes(preset);
}

function setActivePreset(buttons, activePreset) {
  buttons.forEach((button) => {
    const active = button.dataset.preset === activePreset;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function renderHome({ events, meta }) {
  const now = new Date();
  const upcomingEvents = events.filter((event) => event.status === "upcoming" && new Date(event.start) >= now);
  document.querySelector("#stats").innerHTML = `
    <div class="metric"><strong>${meta.event_count}</strong><span class="muted">curated events</span></div>
    <div class="metric"><strong>${meta.city_count}</strong><span class="muted">cities and hubs</span></div>
    <div class="metric"><strong>${meta.topic_count}</strong><span class="muted">topics</span></div>
  `;
  const archived = !upcomingEvents.length;
  document.querySelector("#archive-note").hidden = !archived;
  document.querySelector("#events-heading").textContent = archived ? "Recent events" : "Upcoming events";
  const highlights = archived ? events.filter(e => new Date(e.start) < now).slice(-3).reverse() : upcomingEvents.slice(0, 3);
  document.querySelector("#next-events").innerHTML = highlights.map(eventCard).join("");
  if (archived) showArchiveMonths(events.filter(e => new Date(e.start) < now), highlights);
  const maxCount = Math.max(...Object.values(meta.city_counts));
  document.querySelector("#city-grid").innerHTML = Object.entries(meta.city_counts)
    .sort((a, b) => b[1] - a[1])
    .map(([city, count]) => `<a class="city-row" href="./table.html?city=${encodeURIComponent(city)}&sort=recent"><span>${escapeHtml(city)}</span><span class="city-bar" style="--share:${100*count/maxCount}%"></span><strong>${count}</strong></a>`)
    .join("");
  document.querySelector("#topic-grid").innerHTML = Object.entries(meta.topic_counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([topic, count]) => {
      const info = TOPIC_META[topic] || { label: topic, emoji: "🔹" };
      return `<a class="card" href="./table.html?topic=${encodeURIComponent(topic)}&sort=recent"><h3>${info.emoji} ${escapeHtml(info.label)}</h3><span class="muted">${count} events</span></a>`;
    })
    .join("");
  renderSavedEvents(events);
}

function showArchiveMonths(events, highlights) {
  if (!events.length) return;
  const periods = new Map();
  for (const event of events) {
    const key = event.start.slice(0, 7);
    if (!periods.has(key)) periods.set(key, []);
    periods.get(key).push(event);
  }
  const chart = document.createElement("div");
  chart.className = "month-index";
  chart.setAttribute("role", "group");
  chart.setAttribute("aria-label", "Events by month. Select a month again to return to recent events.");
  const peak = Math.max(...Array.from(periods.values(), month => month.length));
  const cards = document.querySelector("#next-events");
  const heading = document.querySelector("#events-heading");
  heading.setAttribute("aria-live", "polite");
  for (const [month, records] of periods) {
    const label = new Date(`${month}-01T00:00Z`).toLocaleDateString("en-AU", { month: "short", year: "numeric", timeZone: "UTC" });
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-pressed", "false");
    button.style.setProperty("--volume", `${100 * records.length / peak}%`);
    button.innerHTML = `<strong>${records.length}</strong>${label}`;
    button.onclick = () => {
      const reset = button.getAttribute("aria-pressed") === "true";
      for (const item of chart.children) item.setAttribute("aria-pressed", String(!reset && item === button));
      heading.textContent = reset ? "Recent events" : `${label} · ${records.length} ${records.length === 1 ? "event" : "events"}`;
      cards.innerHTML = (reset ? highlights : records).map(eventCard).join("");
      syncFavoriteButtons(cards);
    };
    chart.append(button);
  }
  cards.before(chart);
}

function renderSavedEvents(events) {
  const savedSection = document.querySelector('#saved-events-section');
  const savedGrid = document.querySelector('#saved-events-grid');
  if (!savedSection || !savedGrid) return;
  const favorites = loadFavorites();
  const savedEvents = events.filter((event) => favorites.has(event.id)).slice(0, 6);
  if (savedEvents.length) {
    savedSection.classList.remove('is-hidden');
    savedGrid.innerHTML = savedEvents.map(eventCard).join('');
  } else {
    savedSection.classList.add('is-hidden');
    savedGrid.innerHTML = '';
  }
}

function renderGroups(selector, groups) {
  const container = document.querySelector(selector);
  container.replaceChildren();
  for (const [label, events] of groups) {
    const group = document.createElement("details");
    group.className = "event-group";
    group.innerHTML = `<summary>${escapeHtml(label)} <span class="muted">${events.length} events</span></summary><div class="grid cards"></div>`;
    const cards = group.querySelector(".grid");
    group.addEventListener("toggle", () => {
      if (group.open && !cards.childElementCount) {
        cards.innerHTML = events.map(eventCard).join("");
        syncFavoriteButtons();
      }
    });
    container.append(group);
  }
}

// Subset the published calendar so every export uses the same stable event IDs and timestamps.
let calendarSource;
async function loadCalendar() {
  const response = await fetch("./data/all-events.ics");
  if (!response.ok) throw new Error();
  const [header, ...blocks] = (await response.text()).replace(/\r?\n/g, "\r\n").split(/^BEGIN:VEVENT(?=\r\n)/m);
  const index = new Map();
  if (!header.startsWith("BEGIN:VCALENDAR") || !blocks.at(-1)?.includes("END:VCALENDAR")) throw new Error();
  for (const block of blocks) {
    const end = block.search(/^END:VEVENT\r?$/m);
    const uid = block.replace(/\r?\n[ \t]/g, "").match(/^UID:(.+)$/m)?.[1];
    if (end < 0 || !uid || index.has(uid)) throw new Error();
    index.set(uid, "BEGIN:VEVENT" + block.slice(0, end) + "END:VEVENT\r\n");
  }
  return { header, index };
}

async function exportCalendar(events, label) {
  const source = calendarSource ??= loadCalendar();
  try {
    const { header, index } = await source;
    const matches = events.map(event => index.get(`${event.id}@ai-events-australia`));
    if (!matches.length || matches.some(block => !block)) throw new Error();
    const link = document.createElement("a");
    link.download = `ai-events-${label}.ics`;
    link.href = URL.createObjectURL(new Blob([header, ...matches, "END:VCALENDAR\r\n"], { type: "text/calendar;charset=utf-8" }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  } catch {
    if (calendarSource === source) calendarSource = null;
    showToast("Calendar export unavailable. Please try again.");
  }
}

function renderCalendar({ events, meta }) {
  const get = id => document.getElementById(id);
  const month = get("calendar-month");
  const city = get("calendar-city");
  const saved = get("calendar-saved");
  const grid = get("calendar-days");
  const heading = get("agenda-day");
  const initial = getUrlState(["day", "city", "saved"]);
  let selected = initial.day;
  let savedOnly = initial.saved === "1";
  const byDay = new Map();
  let days = [];
  let monthEvents = [];
  const monthName = new Intl.DateTimeFormat("en-AU", { month: "long", year: "numeric", timeZone: "UTC" });
  const dayName = new Intl.DateTimeFormat("en-AU", { dateStyle: "full", timeZone: "UTC" });
  for (const name of Object.keys(meta.city_counts).sort()) city.add(new Option(name, name));
  if (Object.hasOwn(meta.city_counts, initial.city)) city.value = initial.city;
  const favorites = () => {
    const ids = loadFavorites();
    return events.filter(event => ids.has(event.id));
  };

  function showDay(date) {
    selected = date;
    const matches = byDay.get(date) || [];
    for (const button of grid.querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.dataset.day === date));
    }
    heading.textContent = date ? `${dayName.format(new Date(date))} · ${matches.length}` : "No matching events";
    get("calendar-groups").innerHTML = date ? matches.map(eventCard).join("") :
      '<p class="muted">Turn off Saved or choose another city to see events.</p>';
    get("export-day").disabled = !date;
    const index = days.indexOf(date);
    get("previous-day").disabled = index <= 0;
    get("next-day").disabled = index < 0 || index === days.length - 1;
    updateUrlState({ day: date, city: city.value, saved: savedOnly ? "1" : "" });
    syncFavoriteButtons();
  }

  function showMonth(date) {
    const key = month.value;
    grid.replaceChildren();
    get("earlier").disabled = month.selectedIndex <= 0;
    get("later").disabled = month.selectedIndex >= month.length - 1;
    monthEvents = days.filter(day => day.startsWith(key)).flatMap(day => byDay.get(day));
    get("export-month").disabled = !monthEvents.length;
    get("export-month").textContent = `Download month (${monthEvents.length})`;
    const query = new URLSearchParams({ period: key, sort: "upcoming" });
    if (city.value) query.set("city", city.value);
    if (savedOnly) query.set("preset", "favorites");
    get("month-table").hidden = !key || (savedOnly && !!pageFavorites);
    get("month-table").href = `./table.html?${query}`;
    if (!key) return showDay("");
    const first = new Date(`${key}-01T00:00:00Z`);
    const offset = (first.getUTCDay() + 6) % 7;
    first.setUTCMonth(first.getUTCMonth() + 1, 0);
    for (let n = 1; n <= first.getUTCDate(); n++) {
      const day = `${key}-${String(n).padStart(2, "0")}`;
      const total = byDay.get(day)?.length;
      const cell = document.createElement(total ? "button" : "span");
      if (n === 1) cell.style.gridColumnStart = offset + 1;
      cell.textContent = n;
      if (total) {
        cell.dataset.day = day;
        cell.setAttribute("aria-label", `${dayName.format(new Date(day))}, ${total} ${total === 1 ? "event" : "events"}`);
        cell.append(document.createElement("small"));
        cell.lastChild.textContent = total;
        cell.addEventListener("click", () => showDay(day));
      }
      grid.append(cell);
    }
    showDay(date || grid.querySelector("button").dataset.day);
  }

  function draw() {
    const list = favorites();
    const matches = (savedOnly ? list : events).filter(event => !city.value || city.value === event.city);
    byDay.clear();
    for (const event of matches) {
      const key = event.start.slice(0, 10);
      if (!byDay.has(key)) byDay.set(key, []);
      byDay.get(key).push(event);
    }
    days = [...byDay.keys()].sort();
    const months = new Set(days.map(date => date.slice(0, 7)));
    month.replaceChildren(...[...months].sort().map(key => new Option(monthName.format(new Date(`${key}-01`)), key)));
    const nearest = matches.find(event => event.startMs >= Date.now()) || matches.at(-1);
    if (!byDay.has(selected)) {
      selected = selected && /^\d{4}-\d{2}-\d{2}$/.test(selected)
        ? days.find(day => day >= selected) || days.at(-1) || ""
        : nearest?.start.slice(0, 10) || "";
    }
    month.value = selected.slice(0, 7);
    month.disabled = !months.size;
    saved.setAttribute("aria-pressed", String(savedOnly));
    get("export-saved").disabled = !list.length;
    get("export-saved").textContent = `Export saved (${list.length})`;
    showMonth(selected);
  }

  function stepDay(direction, origin = selected) {
    const date = days[days.indexOf(origin) + direction];
    if (!date) return;
    if (month.value === date.slice(0, 7)) showDay(date);
    else {
      month.value = date.slice(0, 7);
      showMonth(date);
    }
    grid.querySelector('[aria-pressed="true"]').focus();
  }
  grid.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || !event.target.dataset.day) return;
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    stepDay(event.key === "ArrowLeft" ? -1 : 1, event.target.dataset.day);
  });
  get("previous-day").onclick = () => stepDay(-1);
  get("next-day").onclick = () => stepDay(1);
  month.addEventListener("change", () => showMonth());
  get("earlier").onclick = () => { month.selectedIndex--; showMonth(); };
  get("later").onclick = () => { month.selectedIndex++; showMonth(); };
  city.addEventListener("change", draw);
  saved.onclick = () => { savedOnly = !savedOnly; draw(); };
  get("export-day").onclick = () => exportCalendar(byDay.get(selected), selected);
  get("export-month").onclick = () => exportCalendar(monthEvents, month.value);
  get("export-saved").onclick = () => exportCalendar(favorites(), "saved");
  document.addEventListener("favoriteschange", () => {
    if (savedOnly) draw();
    else {
      const count = favorites().length;
      get("export-saved").disabled = !count;
      get("export-saved").textContent = `Export saved (${count})`;
    }
  });
  get("calendar-picker").hidden = false;
  draw();
}

function renderCities({ cities }) {
  renderGroups("#city-lists", [...cities].sort((a, b) => b[1].length - a[1].length));
}

function renderTopics({ topics }) {
  renderGroups("#topic-lists", [...topics]
    .sort((a, b) => b[1].length - a[1].length)
    .map(([topic, topicEvents]) => {
      const info = TOPIC_META[topic] || { label: topic, emoji: "🔹" };
      return [`${info.emoji} ${info.label}`, topicEvents];
    }));
}

function rowForEvent(event) {
  return `
    <tr>
      <td data-label="Date">${fmtDate(event.start, event.timezone)}</td>
      <td data-label="Event"><strong>${event.title}</strong><div class="muted">${event.summary}</div></td>
      <td data-label="City">${event.city}</td>
      <td data-label="Format">${event.format}</td>
      <td data-label="Topics">${event.topics.map(topicChip).join("")}</td>
      <td data-label="Link"><div class="actions">${favoriteButton(event)} ${modalButton(event, 'Open')} <a href="${event.canonical_url}" target="_blank" rel="noreferrer">Source</a></div></td>
    </tr>
  `;
}

function ensureModalShell() {
  let shell = document.querySelector('#event-modal');
  if (shell) return shell;
  shell = document.createElement('div');
  shell.id = 'event-modal';
  shell.className = 'modal-shell';
  shell.innerHTML = `
    <div class="modal-backdrop" data-close-modal="true"></div>
    <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="event-modal-title" tabindex="-1">
      <div class="modal-toolbar">
        <div class="modal-nav" hidden>
          <button class="button" type="button" aria-label="Previous event" aria-keyshortcuts="ArrowLeft">←</button>
          <span role="status"></span>
          <button class="button" type="button" aria-label="Next event" aria-keyshortcuts="ArrowRight">→</button>
        </div>
        <button class="modal-close" type="button" aria-label="Close details" data-close-modal="true">✕</button>
      </div>
      <div id="event-modal-content"></div>
    </div>
  `;
  document.body.appendChild(shell);
  return shell;
}

function renderModalContent(event) {
  return `
    <div class="eyebrow">${escapeHtml(event.emoji)} ${escapeHtml(event.city)}, ${escapeHtml(event.state)}</div>
    <h2 id="event-modal-title">${escapeHtml(event.title)}</h2>
    <p class="muted">${escapeHtml(event.summary)}</p>
    <p>${eventTimes(event)}</p>
    <div class="meta"><span>${escapeHtml(event.format)}</span><span>•</span><span>${escapeHtml(event.organizer)}</span></div>
    <div class="meta"><span>📍 ${escapeHtml(cleanVenue(event))}</span></div>
    <div class="chips">${event.topics.map(topicChip).join('')}</div>
    <div class="modal-actions actions">
      ${favoriteButton(event)}
      <button class="button" type="button" data-copy-event>Copy event link</button>
      <button class="button" type="button" data-export-event>Download .ics</button>
      <a class="button" href="${escapeHtml(event.canonical_url)}" target="_blank" rel="noreferrer">🔗 Source</a>
      <a class="button" href="https://www.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title)}&dates=${toGCalDate(event.start)}/${toGCalDate(event.end || event.start)}&details=${encodeURIComponent(event.summary + " " + event.canonical_url)}&location=${encodeURIComponent(`${cleanVenue(event)}, ${event.city}`)}" target="_blank" rel="noreferrer">🗓️ Add</a>
    </div>
  `;
}

function syncFavoriteButtons(root = document) {
  const favorites = loadFavorites();
  root.querySelectorAll('[data-favorite-id]').forEach((button) => {
    const id = button.getAttribute('data-favorite-id');
    const active = favorites.has(id);
    if (button.getAttribute("aria-pressed") === String(active)) return;
    button.setAttribute('aria-pressed', String(active));
    button.classList.toggle('is-favorite', active);
    button.textContent = active ? '★ Saved' : '☆ Save';
  });
}

function initFavorites() {
  function refresh() {
    if (cachedData?.events) renderSavedEvents(cachedData.events);
    syncFavoriteButtons();
    document.dispatchEvent(new Event('favoriteschange'));
  }
  window.addEventListener('storage', event => {
    if (event.key === FAVORITES_KEY || event.key === null) refresh();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) refresh(); });
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-favorite-id]');
    if (!button) return;
    const id = button.getAttribute('data-favorite-id');
    const favorites = loadFavorites();
    if (favorites.has(id)) {
      favorites.delete(id);
    } else {
      favorites.add(id);
    }
    saveFavorites(favorites);
    const message = favorites.has(id) ? 'Saved event' : 'Removed from saved events';
    showToast(pageFavorites ? `${message} on this page only` : message);
    refresh();
  });
}

function initEventModal(results) {
  const shell = ensureModalShell();
  const card = shell.querySelector('.modal-card');
  const content = shell.querySelector('#event-modal-content');
  let lastTrigger = null;
  const nav = shell.querySelector(".modal-nav");
  const [previous, next] = nav.querySelectorAll("button");
  const close = shell.querySelector(".modal-close");
  let current;
  function syncNav() {
    if (!results || !current) return;
    const index = results.matches.indexOf(current);
    nav.hidden = index < 0 || results.matches.length < 2;
    previous.disabled = index <= 0;
    next.disabled = index >= results.matches.length - 1;
    nav.querySelector("span").textContent = `${index + 1} of ${results.matches.length}`;
  }
  function move(step) {
    if (nav.hidden) return;
    const index = results.matches.indexOf(current);
    const target = results.matches[index + step];
    if (!target) return;
    const active = document.activeElement;
    openModal(target.id);
    const fallback = step > 0 ? previous : next;
    (active.isConnected && !active.disabled ? active : fallback).focus({ preventScroll: true });
  }
  previous.onclick = () => move(-1);
  next.onclick = () => move(1);
  document.addEventListener("favoriteschange", syncNav);

  function openModal(id, trigger = null) {
    const data = cachedData?.byId.get(id);
    if (!data) {
      updateUrlState({ event: "" });
      showToast("This event is no longer listed.");
      return;
    }
    current = data;
    lastTrigger = results?.reveal(data) || trigger;
    updateUrlState({ event: id });
    content.innerHTML = renderModalContent(data);
    content.querySelector('[data-copy-event]').onclick = e => copyCurrentUrl(e.currentTarget);
    content.querySelector('[data-export-event]').onclick = () => exportCalendar([data], "event");
    shell.classList.add('is-open');
    document.body.classList.add('modal-open');
    syncFavoriteButtons(content);
    syncNav();
    card.scrollTop = 0;
    close.focus({ preventScroll: true });
  }

  function closeModal() {
    const id = getUrlState(["event"]).event;
    current = null;
    updateUrlState({ event: "" });
    shell.classList.remove('is-open');
    document.body.classList.remove('modal-open');
    const replacement = [...document.querySelectorAll('.detail-button')].find(button => button.dataset.event === id);
    const target = lastTrigger?.isConnected ? lastTrigger : replacement ||
      document.querySelector("#events-table-body .detail-button, #map-preview .detail-button") ||
      document.querySelector("#table-reset, #map-reset") || document.querySelector('main h1');
    if (target?.matches("h1")) target.tabIndex = -1;
    target?.focus();
  }

  function trapFocus(event) {
    if (!shell.classList.contains('is-open') || event.key !== 'Tab') return;
    const focusables = [...card.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')]
      .filter((el) => !el.disabled && !el.closest("[hidden]"));
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('.detail-button');
    if (trigger) {
      openModal(trigger.dataset.event, trigger);
      return;
    }
    if (event.target.closest('[data-close-modal="true"]')) closeModal();
  });

  document.addEventListener('keydown', (event) => {
    if (!shell.classList.contains('is-open')) return;
    if (event.key === 'Escape') closeModal();
    if (!nav.hidden && !event.altKey && !event.metaKey && !event.ctrlKey && !event.shiftKey &&
        !event.target.matches("input") && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
    trapFocus(event);
  });
  const initial = getUrlState(["event"]).event;
  if (initial) openModal(initial);
}

function buildFilterOptions(values, formatter = (value) => value) {
  return values.sort().map((value) => `<option value="${value}">${formatter(value)}</option>`).join("");
}

function renderTable({ events, meta }) {
  const body = document.querySelector("#events-table-body");
  const search = document.querySelector("#table-search");
  const cityFilter = document.querySelector("#table-city-filter");
  const topicFilter = document.querySelector("#table-topic-filter");
  const formatFilter = document.querySelector("#table-format-filter");
  const sortSelect = document.querySelector("#table-sort");
  const densitySelect = document.querySelector("#table-density");
  const resetButton = document.querySelector("#table-reset");
  const shareButton = document.querySelector("#table-share");
  const count = document.querySelector("#table-count");
  const summary = document.querySelector("#table-summary");
  const presetButtons = [...document.querySelectorAll(".preset-button")];
  const table = document.querySelector('#events-table');
  if (!body || !search || !cityFilter || !topicFilter || !formatFilter || !sortSelect || !densitySelect || !resetButton || !shareButton || !count || !summary || !table) return;

  cityFilter.innerHTML = `<option value="">All cities</option>${buildFilterOptions(Object.keys(meta.city_counts))}`;
  topicFilter.innerHTML = `<option value="">All topics</option>${buildFilterOptions(Object.keys(meta.topic_counts), (topic) => {
    const info = TOPIC_META[topic] || { label: topic, emoji: "🔹" };
    return `${info.emoji} ${info.label}`;
  })}`;
  formatFilter.innerHTML = `<option value="">All formats</option>${buildFilterOptions([...new Set(events.map((event) => event.format))])}`;
  const initial = getUrlState(["q", "city", "topic", "format", "sort", "preset", "density", "page", "period"]);
  const period = document.createElement("select");
  period.id = "table-month";
  period.setAttribute("aria-label", "Event month");
  period.add(new Option("All months", ""));
  const monthNames = new Intl.DateTimeFormat("en-AU", { month: "long", year: "numeric", timeZone: "UTC" });
  const months = [...new Set(events.map(event => event.start.slice(0, 7)))].sort().reverse();
  for (const key of months) period.add(new Option(monthNames.format(new Date(`${key}-01`)), key));
  if (months.includes(initial.period)) period.value = initial.period;
  cityFilter.after(period);
  const archived = events.length && events.at(-1).startMs < Date.now();
  sortSelect.querySelector('[value="upcoming"]').textContent = "Sort: earliest first";
  const defaultSort = archived ? "recent" : "upcoming";
  const favoritesPresetFromUrl = new URLSearchParams(window.location.search).get('favorites') === '1';
  if (favoritesPresetFromUrl && !initial.preset) initial.preset = 'favorites';
  if (initial.q) search.value = initial.q;
  if (initial.city) cityFilter.value = initial.city;
  if (initial.topic) topicFilter.value = initial.topic;
  if (initial.format) formatFilter.value = initial.format;
  sortSelect.value = initial.sort || defaultSort;
  if (initial.density) densitySelect.value = initial.density;
  if (!initial.topic && isTopicPreset(initial.preset)) topicFilter.value = presetTopicValue(initial.preset);
  for (const select of [cityFilter, topicFilter, formatFilter, sortSelect, densitySelect]) {
    if (select.selectedIndex === -1) select.selectedIndex = 0;
  }

  const pageSize = 15;
  const download = document.createElement("button");
  download.type = "button";
  download.className = "button";
  download.id = "table-export";
  shareButton.after(download);
  let page = Math.max(1, parseInt(initial.page, 10) || 1);
  const pager = document.createElement('nav');
  pager.className = 'event-pager';
  pager.setAttribute('aria-label', 'Event pages');
  pager.innerHTML = '<button class="button" type="button">← Previous</button><span role="status"></span><button class="button" type="button">Next →</button>';
  table.parentElement.after(pager);
  const [previous, next] = pager.querySelectorAll('button');
  const searchIndex = new Map(events.map(event => [event.id,
    [event.title, event.summary, event.city, event.organizer, cleanVenue(event), ...event.topics].join(" ").toLowerCase()]));
  count.setAttribute("role", "status");
  const rows = new Map();
  const datePresets = ["week", "month", "30days"];
  let filtered = [];

  function draw(reset = true, reuse = false) {
    if (reset) page = 1;
    const q = search.value.trim().toLowerCase();
    const words = q.split(/\s+/);
    const city = cityFilter.value;
    const topic = topicFilter.value;
    const format = formatFilter.value;
    const sort = sortSelect.value;
    const density = densitySelect.value;
    const activePreset = presetButtons.find((button) => button.classList.contains("is-active"))?.dataset.preset || "";
    const favorites = activePreset === 'favorites' ? loadFavorites() : null;
    if (!reuse) filtered = sortEvents(events.filter((event) => {
      return words.every(word => searchIndex.get(event.id).includes(word))
        && (!city || event.city === city)
        && (!period.value || event.start.startsWith(period.value))
        && (!topic || event.topics.includes(topic))
        && (!format || event.format === format)
        && withinPreset(event, activePreset)
        && (!favorites || favorites.has(event.id));
    }), sort);
    shareButton.parentElement.querySelector(".manual-copy")?.remove();
    const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
    page = Math.min(page, pages);
    const start = (page - 1) * pageSize;
    download.disabled = !filtered.length;
    download.textContent = `Export .ics (${filtered.length})`;
    download.onclick = () => exportCalendar(filtered, "filtered");
    count.textContent = filtered.length ? `${start + 1}–${Math.min(start + pageSize, filtered.length)} of ${filtered.length} events` : "No matching events";
    summary.textContent = archived && datePresets.includes(activePreset)
      ? `No upcoming dates listed. Choose a month to explore the archive.`
      : !filtered.length ? "Try a different search or reset the filters."
      : archived ? "Past events · Dates use local venue time." : "";
    const current = filtered.slice(start, start + pageSize).map(event => {
      if (!rows.has(event.id)) {
        const fragment = document.createElement("tbody");
        fragment.innerHTML = rowForEvent(event);
        rows.set(event.id, fragment.firstElementChild);
      }
      return rows.get(event.id);
    });
    const active = document.activeElement;
    const focusedRow = active.closest("tr");
    const rowIndex = focusedRow?.sectionRowIndex;
    if (current.length !== body.rows.length || current.some((row, i) => body.rows[i] !== row)) {
      body.replaceChildren(...current);
      if (focusedRow && active.isConnected) {
        active.focus({ preventScroll: true });
      } else if (focusedRow) {
        (body.rows[Math.min(rowIndex, current.length - 1)]?.querySelector(".favorite-button") || resetButton).focus();
      }
    }
    pager.hidden = pages === 1;
    previous.disabled = page === 1;
    next.disabled = page === pages;
    pager.querySelector('span').textContent = `Page ${page} of ${pages}`;
    syncFavoriteButtons();
    table.classList.toggle('is-compact', density === 'compact');
    updateUrlState({ q, city, topic, format, period: period.value, sort, density, page: page > 1 ? page : '', preset: activePreset, favorites: favorites ? '1' : '' });
  }

  [previous, next].forEach(button => button.addEventListener('click', () => {
    page += button === previous ? -1 : 1;
    draw(false, true);
    table.tabIndex = -1;
    table.focus({ preventScroll: true });
    table.scrollIntoView({ block: 'start' });
  }));
  [search, cityFilter, topicFilter, formatFilter, period, sortSelect, densitySelect].forEach((element) => {
    element.addEventListener(element === search ? "input" : "change", () => {
      if (element === topicFilter && presetButtons.some(b => isTopicPreset(b.dataset.preset) && b.classList.contains('is-active'))) {
        setActivePreset(presetButtons, "");
      }
      if (element === period && presetButtons.some(b => datePresets.includes(b.dataset.preset) && b.classList.contains("is-active"))) {
        setActivePreset(presetButtons, "");
      }
      draw(element !== densitySelect, element === densitySelect);
    });
  });
  resetButton.addEventListener("click", () => {
    search.value = "";
    cityFilter.value = "";
    topicFilter.value = "";
    formatFilter.value = "";
    period.value = "";
    sortSelect.value = defaultSort;
    densitySelect.value = 'comfortable';
    setActivePreset(presetButtons, "");
    draw();
  });
  shareButton.addEventListener("click", () => copyCurrentUrl(shareButton));
  presetButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const preset = button.dataset.preset;
      if (datePresets.includes(preset)) period.value = "";
      const isActive = button.classList.contains("is-active");
      if (preset === 'favorites') {
        setActivePreset(presetButtons, isActive ? '' : preset);
        draw();
        return;
      }
      if (isTopicPreset(preset) && isActive) {
        topicFilter.value = "";
      } else if (isTopicPreset(preset)) {
        topicFilter.value = presetTopicValue(preset);
      }
      setActivePreset(presetButtons, isActive ? "" : preset);
      draw();
    });
  });
  setActivePreset(presetButtons, initial.preset);
  document.addEventListener('favoriteschange', () => {
    if (document.querySelector('.preset-button.is-active[data-preset="favorites"]')) draw(false);
  });
  draw(false);
  return {
    get matches() { return filtered; },
    reveal(event) {
      const index = filtered.indexOf(event);
      if (index < 0) return null;
      const target = Math.floor(index / pageSize) + 1;
      if (target !== page) {
        page = target;
        draw(false, true);
      }
      return rows.get(event.id).querySelector(".detail-button");
    },
  };
}

function buildMapPoints(events) {
  const cityIndex = {};
  return events
    .filter((event) => CITY_COORDS[event.city])
    .map((event) => {
      cityIndex[event.city] = (cityIndex[event.city] || 0) + 1;
      const occurrence = cityIndex[event.city];
      const base = CITY_COORDS[event.city];
      const lat = base.lat + ((occurrence % 5) - 2) * 0.03;
      const lng = base.lng + ((Math.floor(occurrence / 5) % 5) - 2) * 0.03;
      return { event, lat, lng };
    });
}

function markerPopup(event) {
  return `
    <div class="map-popup">
      <strong>${event.title}</strong><br>
      <span>${event.city}, ${event.state}</span><br>
      <span>${fmtDate(event.start, event.timezone)}</span><br>
      <span>${cleanVenue(event)}</span><br>
      <a href="${event.canonical_url}" target="_blank" rel="noreferrer">Open event page</a>
    </div>
  `;
}

function mapMarkerIcon(event) {
  return L.divIcon({
    className: "event-map-marker",
    html: `<span>${event.emoji || "📍"}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -10],
  });
}

function renderMap({ events, meta }) {
  const shell = document.querySelector("#events-map");
  const count = document.querySelector("#map-count");
  const cityFilter = document.querySelector("#map-city-filter");
  const topicFilter = document.querySelector("#map-topic-filter");
  const formatFilter = document.querySelector("#map-format-filter");
  const resetButton = document.querySelector("#map-reset");
  const shareButton = document.querySelector("#map-share");
  const preview = document.querySelector("#map-preview");
  const presetButtons = [...document.querySelectorAll(".map-preset-button")];
  if (!shell || !count || !cityFilter || !topicFilter || !formatFilter || !resetButton || !shareButton || !preview) return;
  cityFilter.innerHTML = `<option value="">All cities</option>${buildFilterOptions(Object.keys(meta.city_counts))}`;
  topicFilter.innerHTML = `<option value="">All topics</option>${buildFilterOptions(Object.keys(meta.topic_counts), (topic) => {
    const info = TOPIC_META[topic] || { label: topic, emoji: "🔹" };
    return `${info.emoji} ${info.label}`;
  })}`;
  formatFilter.innerHTML = `<option value="">All formats</option>${buildFilterOptions([...new Set(events.map((event) => event.format))])}`;
  const initial = getUrlState(["mapCity", "mapTopic", "mapFormat", "mapPreset", "mapPage"]);
  const favoritesPresetFromUrl = new URLSearchParams(window.location.search).get('favorites') === '1';
  if (favoritesPresetFromUrl && !initial.mapPreset) initial.mapPreset = 'favorites';
  if (initial.mapCity) cityFilter.value = initial.mapCity;
  if (initial.mapTopic) topicFilter.value = initial.mapTopic;
  if (initial.mapFormat) formatFilter.value = initial.mapFormat;
  if (!initial.mapTopic && isTopicPreset(initial.mapPreset)) topicFilter.value = presetTopicValue(initial.mapPreset);

  for (const select of [cityFilter, topicFilter, formatFilter]) {
    if (select.selectedIndex < 0) select.selectedIndex = 0;
  }
  const points = buildMapPoints(events);
  const markers = new Map();
  let map, layer;
  if (typeof L === "undefined") {
    shell.parentElement.hidden = true;
    shell.closest(".map-layout").classList.add("list-only");
    document.querySelector(".map-legend").textContent = "The map could not load. Browse all matching events below.";
  } else {
    map = L.map(shell, { scrollWheelZoom: false }).setView([-26.5, 134.0], 4);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18, attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    layer = typeof L.markerClusterGroup === "function"
      ? L.markerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 44 })
      : L.layerGroup();
    map.addLayer(layer);
  }

  const size = 6;
  let page = Math.max(1, parseInt(initial.mapPage, 10) || 1);
  let matches = [];
  const heading = preview.parentElement.querySelector("h3");
  heading.textContent = "Matching events";
  heading.tabIndex = -1;
  const pager = document.createElement("nav");
  pager.className = "event-pager";
  pager.setAttribute("aria-label", "Map result pages");
  pager.innerHTML = '<button class="button" type="button">← Prev</button><span role="status"></span><button class="button" type="button">Next →</button>';
  preview.after(pager);
  const [previous, next] = pager.querySelectorAll("button");
  function drawPreview() {
    const pages = Math.max(1, Math.ceil(matches.length / size));
    page = Math.min(page, pages);
    const start = (page - 1) * size;
    const focusIndex = [...preview.querySelectorAll(".favorite-button")].indexOf(document.activeElement);
    preview.innerHTML = matches.slice(start, start + size).map((event) => `
      <div class="map-preview-item">
        <strong>${escapeHtml(event.title)}</strong>
        <div class="muted small">${escapeHtml(event.city)} • ${fmtDate(event.start, event.timezone, event.end)}</div>
        <div class="actions">${modalButton(event)}${favoriteButton(event)}</div>
      </div>
    `).join("") || `<div class="muted">No mapped events match the current filters.</div>`;
    syncFavoriteButtons(preview);
    if (focusIndex !== -1) {
      const buttons = preview.querySelectorAll(".favorite-button");
      (buttons[Math.min(focusIndex, buttons.length - 1)] || resetButton).focus();
    }
    pager.hidden = pages === 1;
    previous.disabled = page === 1;
    next.disabled = page === pages;
    pager.querySelector("span").textContent = `${page} of ${pages}`;
    shareButton.parentElement.querySelector(".manual-copy")?.remove();
    updateUrlState({ mapPage: page > 1 ? page : "" });
  }
  for (const button of [previous, next]) button.onclick = () => {
    page += button === previous ? -1 : 1;
    drawPreview();
    heading.focus();
    heading.scrollIntoView({ block: "start" });
  };

  function draw(reset = true) {
    const city = cityFilter.value;
    const topic = topicFilter.value;
    const format = formatFilter.value;
    const activePreset = presetButtons.find((button) => button.classList.contains("is-active"))?.dataset.preset || "";
    const favorites = activePreset === 'favorites' ? loadFavorites() : null;
    const filtered = points.filter(({ event }) => (!city || event.city === city)
      && (!topic || event.topics.includes(topic))
      && (!format || event.format === format)
      && withinPreset(event, activePreset)
      && (!favorites || favorites.has(event.id)));
    if (map) {
      layer.clearLayers();
      const visible = filtered.map(({ event, lat, lng }) => {
        if (!markers.has(event)) {
          const marker = L.marker([lat, lng], { icon: mapMarkerIcon(event), title: event.title });
          marker.bindPopup(() => markerPopup(event));
          markers.set(event, marker);
        }
        return markers.get(event);
      });
      if (layer.addLayers) layer.addLayers(visible);
      else for (const marker of visible) layer.addLayer(marker);
      if (visible.length) {
        const bounds = L.latLngBounds(visible.map(marker => marker.getLatLng()));
        map.fitBounds(bounds.pad(0.2), { maxZoom: 11 });
      } else map.setView([-26.5, 134.0], 4);
    }
    count.textContent = `${filtered.length} mapped events`;
    matches = filtered.map(point => point.event);
    if (reset) page = 1;
    drawPreview();
    updateUrlState({ mapCity: city, mapTopic: topic, mapFormat: format, mapPreset: activePreset, favorites: favorites ? '1' : '' });
  }

  [cityFilter, topicFilter, formatFilter].forEach((element) => {
    element.addEventListener("change", () => {
      if (element === topicFilter && presetButtons.some(b => isTopicPreset(b.dataset.preset) && b.classList.contains("is-active"))) {
        setActivePreset(presetButtons, "");
      }
      draw();
    });
  });
  resetButton.addEventListener("click", () => {
    cityFilter.value = "";
    topicFilter.value = "";
    formatFilter.value = "";
    setActivePreset(presetButtons, "");
    draw();
  });
  shareButton.addEventListener("click", () => copyCurrentUrl(shareButton));
  presetButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const preset = button.dataset.preset;
      const isActive = button.classList.contains("is-active");
      if (preset === 'favorites') {
        setActivePreset(presetButtons, isActive ? '' : preset);
        draw();
        return;
      }
      if (isTopicPreset(preset) && isActive) {
        topicFilter.value = "";
      } else if (isTopicPreset(preset)) {
        topicFilter.value = presetTopicValue(preset);
      }
      setActivePreset(presetButtons, isActive ? "" : preset);
      draw();
    });
  });
  setActivePreset(presetButtons, initial.mapPreset);
  document.addEventListener("favoriteschange", () => {
    if (document.querySelector('.map-preset-button.is-active[data-preset="favorites"]')) draw(false);
  });
  draw(false);
  return {
    get matches() { return matches; },
    reveal(event) {
      const index = matches.indexOf(event);
      if (index < 0) return null;
      const target = Math.floor(index / size) + 1;
      if (target !== page) {
        page = target;
        drawPreview();
      }
      return preview.querySelectorAll(".detail-button")[index % size];
    },
  };
}

document.addEventListener("DOMContentLoaded", async () => {
  syncTopbarOffset();
  initMobileNav();
  initFavorites();
  initActiveNav();
  initTheme();
  const labels = { search: "Search events", "city-filter": "City", "topic-filter": "Topic",
    "format-filter": "Format", sort: "Sort events", density: "Table density" };
  for (const [name, label] of Object.entries(labels)) {
    document.querySelector(`#table-${name}, #map-${name}`)?.setAttribute("aria-label", label);
  }
  try {
    if (!document.body.dataset.page) return;
    const data = await loadData();
    cachedData = data;
    const page = document.body.dataset.page;
    if (page === "home") renderHome(data);
    if (page === "calendar") renderCalendar(data);
    if (page === "cities") renderCities(data);
    if (page === "topics") renderTopics(data);
    const results = page === "table" ? renderTable(data) : page === "map" ? renderMap(data) : null;
    initEventModal(results);
    if (page !== "table") syncFavoriteButtons();
  } catch (error) {
    showPageError('Could not load the event directory.');
  } finally {
    clearLoadingState();
  }
});

window.addEventListener("resize", syncTopbarOffset);

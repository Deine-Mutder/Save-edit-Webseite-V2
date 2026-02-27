const heroText = document.getElementById('heroText');
const magicBtn = document.getElementById('magicBtn');
const pulseBtn = document.getElementById('pulseBtn');
const homeLayout = document.querySelector('.home-layout');
const discordLauncher = document.getElementById('discordLauncher');
const discordPanel = document.getElementById('discordPanel');

// Smooth page enter like a presentation
document.addEventListener('DOMContentLoaded', () => {
document.body.classList.add('page-fade-in');
});

// Cleaner transitions between pages (fade-out before navigation)
document.addEventListener('click', (e) => {
  const a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
  if (!a) return;
  if (a.hasAttribute('download')) return;
  const target = a.getAttribute('target');
  if (target && target !== '_self') return;
  const href = a.getAttribute('href');
  if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('http')) return;
  if (e.defaultPrevented) return;
  if (e.button !== 0) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

  // Only intercept local html navigation
  if (!href.endsWith('.html')) return;

  e.preventDefault();
  document.body.classList.add('page-fade-out');
  setTimeout(() => {
    window.location.href = href;
  }, 260);
});

// ---------------------------
// LED Engine (seitenpersistenter Farbverlauf)
// ---------------------------
const LED_COLORS_KEY = 'tmp_led_colors';
const LED_STEP_MS_KEY = 'tmp_led_step_ms';
const LED_START_MS_KEY = 'tmp_led_start_ms';

const DEFAULT_LED_COLORS = ['#ff8c00', '#ff0000', '#ffd000']; // Orange -> Rot -> Gelb
const DEFAULT_LED_STEP_MS = 30000; // 30s pro Ãœbergang

const clamp01 = (n) => Math.max(0, Math.min(1, n));
const smoothstep = (t) => t * t * (3 - 2 * t);

const hexToRgb = (hex) => {
  const raw = String(hex || '').trim().replace('#', '');
  if (raw.length === 3) {
    const r = parseInt(raw[0] + raw[0], 16);
    const g = parseInt(raw[1] + raw[1], 16);
    const b = parseInt(raw[2] + raw[2], 16);
    return { r, g, b };
  }
  if (raw.length === 6) {
    const r = parseInt(raw.slice(0, 2), 16);
    const g = parseInt(raw.slice(2, 4), 16);
    const b = parseInt(raw.slice(4, 6), 16);
    return { r, g, b };
  }
  return null;
};

const mixRgb = (a, b, t) => {
  const tt = clamp01(t);
  return {
    r: Math.round(a.r + (b.r - a.r) * tt),
    g: Math.round(a.g + (b.g - a.g) * tt),
    b: Math.round(a.b + (b.b - a.b) * tt),
  };
};

const loadLedConfig = () => {
  let colors = DEFAULT_LED_COLORS.slice();
  let stepMs = DEFAULT_LED_STEP_MS;
  try {
    const rawColors = localStorage.getItem(LED_COLORS_KEY);
    if (rawColors) {
      const parsed = JSON.parse(rawColors);
      if (Array.isArray(parsed) && parsed.length >= 2) {
        const cleaned = parsed
          .map(c => String(c || '').trim())
          .filter(Boolean)
          .filter(c => hexToRgb(c));
        if (cleaned.length >= 2) colors = cleaned;
      }
    }
  } catch { /* ignore */ }

  try {
    const rawStep = localStorage.getItem(LED_STEP_MS_KEY);
    if (rawStep) {
      const n = Number(rawStep);
      if (Number.isFinite(n) && n >= 2000) stepMs = n;
    }
  } catch { /* ignore */ }

  let startMs = Number(localStorage.getItem(LED_START_MS_KEY));
  if (!Number.isFinite(startMs) || startMs <= 0) {
    startMs = Date.now();
    try { localStorage.setItem(LED_START_MS_KEY, String(startMs)); } catch { /* ignore */ }
  }

  return { colors, stepMs, startMs };
};

let ledRuntime = null;
let ledRaf = null;

const applyLedColor = (rgb) => {
  const root = document.documentElement;
  root.style.setProperty('--led-color', `rgb(${rgb.r} ${rgb.g} ${rgb.b})`);
  root.style.setProperty('--led-glow', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.45)`);
  root.style.setProperty('--led-glow-soft', `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.12)`);
};

const tickLed = () => {
  if (!ledRuntime) ledRuntime = loadLedConfig();
  const { colors, stepMs, startMs } = ledRuntime;
  const now = Date.now();
  const len = colors.length;
  const total = stepMs * len;

  const elapsed = (now - startMs) % total;
  const idx = Math.floor(elapsed / stepMs);
  const nextIdx = (idx + 1) % len;
  const localT = (elapsed % stepMs) / stepMs;
  const t = smoothstep(localT);

  const a = hexToRgb(colors[idx]) || hexToRgb(DEFAULT_LED_COLORS[0]);
  const b = hexToRgb(colors[nextIdx]) || hexToRgb(DEFAULT_LED_COLORS[1]);
  if (a && b) {
    applyLedColor(mixRgb(a, b, t));
  }

  ledRaf = requestAnimationFrame(tickLed);
};

const restartLedEngine = (nextConfig) => {
  if (ledRaf) cancelAnimationFrame(ledRaf);
  ledRaf = null;
  if (nextConfig) {
    ledRuntime = nextConfig;
  } else {
    ledRuntime = loadLedConfig();
  }
  // Wenn wir Settings Ã¤ndern, starten wir ab "jetzt" sauber in den neuen Zyklus.
  ledRuntime.startMs = Date.now();
  try { localStorage.setItem(LED_START_MS_KEY, String(ledRuntime.startMs)); } catch { /* ignore */ }
  tickLed();
};

// Start LED Engine auf jeder Seite (lÃ¤uft weiter durch gespeicherten Startzeitpunkt)
try {
  ledRuntime = loadLedConfig();
  tickLed();
} catch { /* ignore */ }

if (magicBtn && heroText) {
magicBtn.addEventListener('click', () => {
heroText.textContent = 'Welcome to your Mod Universe ðŸš€';
heroText.style.transform = 'scale(1.08) rotateX(8deg)';
document.body.classList.add('hero-burst');
setTimeout(() => document.body.classList.remove('hero-burst'), 900);
});
}

if (pulseBtn) {
pulseBtn.addEventListener('click', () => {
document.body.classList.toggle('pulse-mode');
pulseBtn.textContent = document.body.classList.contains('pulse-mode')
? 'Stop studio pulse'
: 'Start studio pulse';
});
}

// Card hover text effect
document.querySelectorAll('.card').forEach(card => {
card.addEventListener('mouseenter', () => {
const text = card.dataset.text;
if (text) {
card.querySelector('p').textContent = text;
}
});
});

document.querySelectorAll('.lab-tile').forEach(tile => {
tile.addEventListener('click', () => {
const lab = tile.dataset.lab;
if (lab === 'scan') {
document.body.classList.toggle('scanline');
}
if (lab === 'night') {
document.body.classList.toggle('night-run');
}
if (lab === 'spark') {
document.querySelector('.logo')?.classList.toggle('spark');
}
if (lab === 'shuffle') {
document.querySelectorAll('.team-card').forEach(card => {
const roles = ['Creative Director', 'Mod Engineer', 'Community Lead', 'Animator'];
const nextRole = roles[Math.floor(Math.random() * roles.length)];
card.dataset.role = nextRole;
});
}
});
});

// Interactive background for home page
const interactiveBg = document.querySelector('.interactive-bg');
if (interactiveBg) {
document.addEventListener('mousemove', (event) => {
const nx = event.clientX / window.innerWidth;
const ny = event.clientY / window.innerHeight;
const edgeDist = Math.min(nx, 1 - nx, ny, 1 - ny);
const edge = Math.max(0, 1 - edgeDist * 2);
document.body.style.setProperty('--edge', edge.toFixed(2));
});
}

const medalWallpaper = document.getElementById('medalWallpaper');
if (medalWallpaper) {
const markVideoFallback = () => document.body.classList.add('video-fallback');
const markVideoReady = () => {
document.body.classList.add('video-ready');
document.body.classList.remove('video-fallback');
};
const loopMsRaw = Number(medalWallpaper.dataset.loopMs);
const loopMs = Number.isFinite(loopMsRaw) && loopMsRaw >= 5000 ? loopMsRaw : 28000;
const baseSrc = medalWallpaper.src;
let loopTimer = null;

const restartClip = () => {
const join = baseSrc.includes('?') ? '&' : '?';
medalWallpaper.src = `${baseSrc}${join}r=${Date.now()}`;
};

const startLoop = () => {
if (loopTimer) clearInterval(loopTimer);
loopTimer = setInterval(restartClip, loopMs);
};

medalWallpaper.addEventListener('load', markVideoReady);
medalWallpaper.addEventListener('error', markVideoFallback);
medalWallpaper.addEventListener('load', startLoop);

document.addEventListener('visibilitychange', () => {
if (document.hidden) {
if (loopTimer) clearInterval(loopTimer);
return;
}
startLoop();
});

setTimeout(() => {
if (!document.body.classList.contains('video-ready')) {
markVideoFallback();
}
}, 8000);
}

// Discord launcher toggle
if (discordLauncher && discordPanel) {
const toggleDiscord = (open) => {
const next = typeof open === 'boolean' ? open : !discordPanel.classList.contains('show');
discordPanel.classList.toggle('show', next);
discordPanel.setAttribute('aria-hidden', next ? 'false' : 'true');
};

discordLauncher.addEventListener('click', (e) => {
e.stopPropagation();
toggleDiscord();
});

discordPanel.addEventListener('click', (e) => {
e.stopPropagation();
});

document.addEventListener('click', () => {
toggleDiscord(false);
});
}

// Home mouse tracking: shift left section or team panel to center

// Mods page demo
const modList = document.getElementById('modList');
if (modList) {
['Weather FX', 'Truck Sound Pack', 'Realistic Lights'].forEach(mod => {
const li = document.createElement('li');
li.textContent = mod;
modList.appendChild(li);
});
}

// Character moods
const moods = ['ðŸ™‚','ðŸ˜Ž','ðŸ”¥','ðŸ˜ˆ','ðŸš›'];
function changeMood() {
const el = document.getElementById('character');
if (el) {
el.textContent = moods[Math.floor(Math.random() * moods.length)];
}
}

// Cart storage
const CART_KEY = 'tmp_cart_items';

const loadCart = () => {
try {
const raw = localStorage.getItem(CART_KEY);
if (!raw) return new Map();
const arr = JSON.parse(raw);
return new Map(arr);
} catch {
return new Map();
}
};

const saveCart = (cart) => {
const arr = Array.from(cart.entries());
localStorage.setItem(CART_KEY, JSON.stringify(arr));
};

const downloadTxt = (fileName, content) => {
const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
const url = URL.createObjectURL(blob);
const link = document.createElement('a');
link.href = url;
link.download = fileName;
document.body.appendChild(link);
link.click();
link.remove();
URL.revokeObjectURL(url);
};

// Saved edits library
const libraryGrid = document.getElementById('libraryGrid');
if (libraryGrid) {
const data = [
{
id: 's1',
title: 'Scania Nightline',
category: 'trucks',
brand: 'scania',
part: 'paint',
author: 'Kai Richter',
desc: 'Full truck build with midnight paint and chrome pack.',
image: 'https://picsum.photos/seed/scania/800/600',
file: 'scania-nightline.txt',
fileContent: 'Scania Nightline\n- Paint: Midnight\n- Pack: Chrome\n'
},
{
id: 's2',
title: 'Volvo Aero Kit',
category: 'truck-parts',
brand: 'volvo',
part: 'bullbar',
author: 'Nora Voss',
desc: 'Bullbar + side skirts tuned for long hauls.',
image: 'https://picsum.photos/seed/volvo/800/600',
file: 'volvo-aero-kit.txt',
fileContent: 'Volvo Aero Kit\n- Bullbar\n- Side skirts\n'
},
{
id: 's3',
title: 'DAF Trailer Pro',
category: 'trailers',
brand: 'daf',
part: 'lightbar',
author: 'Leo Marek',
desc: 'Trailer bundle with custom lights and decals.',
image: 'https://picsum.photos/seed/daf/800/600',
file: 'daf-trailer-pro.txt',
fileContent: 'DAF Trailer Pro\n- Custom lights\n- Decals\n'
},
{
id: 's4',
title: 'MAN Interior',
category: 'truck-parts',
brand: 'man',
part: 'interior',
author: 'Klara J',
desc: 'Dark cabin layout with ambient lighting.',
image: 'https://picsum.photos/seed/man/800/600',
file: 'man-interior.txt',
fileContent: 'MAN Interior\n- Ambient lighting\n- Dark cabin\n'
},
{
id: 's5',
title: 'Mercedes Trailer Kit',
category: 'trailer-parts',
brand: 'mercedes',
part: 'wheels',
author: 'Eli Stark',
desc: 'Trailer wheels and trims pack.',
image: 'https://picsum.photos/seed/merc/800/600',
file: 'mercedes-trailer-kit.txt',
fileContent: 'Mercedes Trailer Kit\n- Trailer wheels\n- Trim pack\n'
},
{
id: 's6',
title: 'Renault Clean',
category: 'trucks',
brand: 'renault',
part: 'paint',
author: 'Mira L',
desc: 'Minimal truck build with matte paint.',
image: 'https://picsum.photos/seed/renault/800/600',
file: 'renault-clean.txt',
fileContent: 'Renault Clean\n- Matte paint\n- Minimal build\n'
}
];

const state = {
category: 'all',
brand: 'all',
part: 'all',
cart: loadCart()
};

const brandSelect = document.getElementById('brandSelect');
const partSelect = document.getElementById('partSelect');

const render = () => {
libraryGrid.innerHTML = '';
const filtered = data.filter(item => {
const matchCategory = state.category === 'all' || item.category === state.category;
const matchBrand = state.brand === 'all' || item.brand === state.brand;
const matchPart = state.part === 'all' || item.part === state.part;
return matchCategory && matchBrand && matchPart;
});
filtered.forEach(item => {
const card = document.createElement('article');
card.className = 'lib-card';
if (state.cart.has(item.id)) {
card.classList.add('in-cart');
}
card.dataset.id = item.id;
card.innerHTML = `
  <div class="image_container"><img src="${item.image}" alt="${item.title}" /></div>
  <div class="title">${item.title}</div>
  <div class="meta">
    <span>${item.brand.toUpperCase()}</span>
    <span>${item.category.replace('-', ' ')}</span>
  </div>
  <div class="author">by ${item.author}</div>
`;
card.addEventListener('click', () => openDetail(item));
libraryGrid.appendChild(card);
});
};

document.querySelectorAll('.filter-chip').forEach(chip => {
chip.addEventListener('click', () => {
document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
chip.classList.add('active');
state.category = chip.dataset.value;
render();
});
});

if (brandSelect) {
brandSelect.addEventListener('change', (e) => {
state.brand = e.target.value;
render();
});
}

if (partSelect) {
partSelect.addEventListener('change', (e) => {
state.part = e.target.value;
render();
});
}

const detailModal = document.getElementById('detailModal');
const detailClose = document.getElementById('detailClose');
const detailImage = document.getElementById('detailImage');
const detailTitle = document.getElementById('detailTitle');
const detailDesc = document.getElementById('detailDesc');
const detailCategory = document.getElementById('detailCategory');
const detailBrand = document.getElementById('detailBrand');
const detailPart = document.getElementById('detailPart');
const detailAuthor = document.getElementById('detailAuthor');
const cartCheck = document.getElementById('cartCheck');

let currentItem = null;

const openDetail = (item) => {
currentItem = item;
detailImage.innerHTML = `<img src="${item.image}" alt="${item.title}" />`;
detailTitle.textContent = item.title;
detailDesc.textContent = item.desc;
detailCategory.textContent = item.category.replace('-', ' ');
detailBrand.textContent = `Brand: ${item.brand}`;
detailPart.textContent = `Part: ${item.part}`;
detailAuthor.textContent = `Author: ${item.author}`;
cartCheck.checked = state.cart.has(item.id);
detailModal.classList.add('open');
detailModal.setAttribute('aria-hidden', 'false');
};

const closeDetail = () => {
detailModal.classList.remove('open');
detailModal.setAttribute('aria-hidden', 'true');
};

if (detailClose) {
detailClose.addEventListener('click', closeDetail);
}

if (detailModal) {
detailModal.addEventListener('click', (e) => {
if (e.target === detailModal) {
closeDetail();
}
});
}

const cartFab = document.getElementById('cartFab');
const cartCount = document.getElementById('cartCount');
const toastWrap = document.getElementById('toastWrap');

const renderCartCount = () => {
if (cartCount) {
cartCount.textContent = state.cart.size;
}
};

const addToast = (text) => {
const toast = document.createElement('div');
toast.className = 'toast';
toast.innerHTML = `
  <div class="wrap">
    <div class="head">
      <div class="title">Cart update</div>
    </div>
    <div class="body">${text}</div>
  </div>
`;
toastWrap.appendChild(toast);
setTimeout(() => toast.remove(), 3000);
};

if (cartCheck) {
cartCheck.addEventListener('change', () => {
if (!currentItem) return;
if (cartCheck.checked) {
state.cart.set(currentItem.id, currentItem);
addToast(`${currentItem.title} added.`);
} else {
state.cart.delete(currentItem.id);
addToast(`${currentItem.title} removed.`);
}
saveCart(state.cart);
renderCartCount();
render();
});
}

render();
renderCartCount();
}

// Cart page
const cartPageList = document.getElementById('cartPageList');
if (cartPageList) {
const cart = loadCart();
const cartTotal = document.getElementById('cartTotal');
const downloadAllBtn = document.getElementById('downloadAllBtn');

cartPageList.innerHTML = '';
cart.forEach(item => {
const row = document.createElement('div');
row.className = 'cart-row';
row.innerHTML = `
  <div>
    <h3>${item.title}</h3>
    <div class="cart-meta">Brand: ${item.brand} Â· Part: ${item.part}</div>
  </div>
  <div class="cart-meta">Author: ${item.author}</div>
`;
cartPageList.appendChild(row);
});

if (cartTotal) {
cartTotal.textContent = cart.size;
}

if (downloadAllBtn) {
downloadAllBtn.addEventListener('click', () => {
if (cart.size === 0) return;
openDownloadOverlay();
runDownloads();
});
}
}

// Download allow overlay (cart)
const downloadOverlay = document.getElementById('downloadOverlay');
const downloadOverlayClose = document.getElementById('downloadOverlayClose');

const openDownloadOverlay = () => {
if (!downloadOverlay) return;
downloadOverlay.classList.add('show');
downloadOverlay.setAttribute('aria-hidden', 'false');
document.body.style.overflow = 'hidden';
};

const closeDownloadOverlay = () => {
if (!downloadOverlay) return;
downloadOverlay.classList.remove('show');
downloadOverlay.setAttribute('aria-hidden', 'true');
document.body.style.overflow = '';
};

const runDownloads = () => {
if (!cartPageList) return;
const cart = loadCart();
if (cart.size === 0) return;
cart.forEach(item => {
downloadTxt(item.file || `${item.id}.txt`, item.fileContent || item.title);
});
const input = document.getElementById('downloadAllBtn')?.querySelector('.input');
if (input) input.checked = true;
};
if (downloadOverlayClose) {
downloadOverlayClose.addEventListener('click', closeDownloadOverlay);
}

// Login page handling + gate to home
const LOGIN_KEY = 'tmp_logged_in';
const loginBtn = document.getElementById('loginBtn');
const registerBtn = document.getElementById('registerBtn');
const cancelBtn = document.getElementById('cancelBtn');
const loginUser = document.getElementById('loginUser');
const loginPass = document.getElementById('loginPass');
const logoutBtn = document.getElementById('logoutBtn');
const backBtn = document.getElementById('backBtn');
const forwardBtn = document.getElementById('forwardBtn');
const driveHomeBtn = document.getElementById('driveHomeBtn');
const settingsBtn = document.getElementById('settingsBtn');
const settingsPanel = document.getElementById('settingsPanel');
const settingsClose = document.getElementById('settingsClose');
const themeSelect = document.getElementById('themeSelect');
const langSelect = document.getElementById('langSelect');
const settingsTabButtons = Array.from(document.querySelectorAll('[data-settings-tab]'));
const settingsPanes = Array.from(document.querySelectorAll('[data-settings-pane]'));
const isHomePage = document.body.classList.contains('home');
const isLoginPage = document.querySelector('.login-page') !== null;
const fullscreenTip = document.getElementById('fullscreenTip');

// Settings: theme + language
const THEME_KEY = 'tmp_theme';
const LANG_KEY = 'tmp_lang';

const i18n = {
en: {
drive_home: 'Drive home',
settings: 'Settings',
settings_title: 'Settings',
settings_subtitle: 'User Settings',
settings_tab_language: 'Language',
settings_tab_design: 'Design Profile',
settings_tab_led: 'LED Profile',
close: 'Close',
design_label: 'Design',
design_profile: 'Design Profile',
design_default: 'Default',
design_light: 'Light Mode',
design_scenic: 'Scenic Mode',
design_truckfilm: 'Truck Film',
design_night: 'Night Run',
design_scanline: 'Scanline',
language_label: 'Language',
language_de: 'German',
logout: 'Log out',
login: 'Log in',
register: 'Register',
cancel: 'Cancel',
username: 'Username',
password: 'Password',
download_all: 'Download all',
ready: 'Ready',
download_guide_title: 'download-guide.js',
download_guide_code: `// Step 1:
// Right after the click, a browser prompt appears.
// This is a security check from Chrome/Windows.

// Step 2:
// Click "Allow" in the prompt.
// That starts the download.

// Note:
// If you click "Block", nothing will download.`,
download_guide_note: 'Short version: When the browser prompt appears, click "Allow". Then the download starts.',
led_settings: 'LED settings',
led_profile: 'LED Profile',
led_speed: 'Transition per color',
transition: 'Transition',
led_add: 'Add color',
led_reset: 'Reset',
fullscreen_tip: 'Tip: Press F11 for a better look in fullscreen mode.',
alm_kicker: 'ALM SAVE EDITOR',
alm_question: 'How do I get my downloaded projects like trucks or trailers into my game?',
alm_intro: 'With ALM (a project by Inanux), you can safely edit save data and transfer your builds into ETS2/ATS profiles.',
alm_how_title: 'How ALM works',
alm_step1_title: '1. Load your save',
alm_step1_text: 'Open ALM and import the ETS2/ATS save profile that contains your target truck or trailer.',
alm_step2_title: '2. Edit project data',
alm_step2_text: 'Adjust parts, accessories, paint, and compatible values so the setup remains valid in-game.',
alm_step3_title: '3. Export and test in game',
alm_step3_text: 'Save/export the profile, then load the game and verify the truck or trailer in your garage.',
alm_video1_title: 'ALM / Inanux video',
alm_video1_text: 'Official YouTube video slot (replace with the exact Inanux ALM video link if needed).',
alm_video2_title: 'More ALM videos on YouTube',
alm_video2_link: 'Open YouTube ALM videos',
alm_video2_text: 'This opens YouTube results. If you send exact Inanux links, I can embed them directly here.',
alm_play: 'Play video'
},
de: {
drive_home: 'Zur Startseite',
settings: 'Einstellungen',
settings_title: 'Einstellungen',
settings_subtitle: 'Benutzereinstellungen',
settings_tab_language: 'Sprache',
settings_tab_design: 'Designprofil',
settings_tab_led: 'LED Profil',
close: 'Schliessen',
design_label: 'Design',
design_profile: 'Designprofil',
design_default: 'Standard',
design_light: 'Heller Modus',
design_scenic: 'Scenic Modus',
design_truckfilm: 'Truck Film',
design_night: 'Night Run',
design_scanline: 'Scanline',
language_label: 'Sprache',
language_de: 'Deutsch',
logout: 'Ausloggen',
login: 'Einloggen',
register: 'Registrieren',
cancel: 'Abbrechen',
username: 'Benutzername',
password: 'Passwort',
download_all: 'Alles herunterladen',
ready: 'Bereit',
download_guide_title: 'download-hilfe.js',
download_guide_code: `// Schritt 1:
// Direkt nach dem Klick erscheint eine Browser-Meldung.
// Das ist eine Sicherheitsabfrage von Chrome/Windows.

// Schritt 2:
// Klicke in der Meldung auf "Zulassen".
// Dann startet der Download.

// Hinweis:
// Wenn du "Blockieren" klickst, wird nichts heruntergeladen.`,
download_guide_note: 'Kurzfassung: Bei der Browser-Meldung auf "Zulassen" klicken. Dann startet der Download.',
led_settings: 'LED Einstellungen',
led_profile: 'LED Profil',
led_speed: 'Uebergang pro Farbe',
transition: 'Uebergang',
led_add: 'Farbe hinzufuegen',
led_reset: 'Zuruecksetzen',
fullscreen_tip: 'Tipp: Druecke F11 fuer einen besseren Look im Vollbildmodus.',
alm_kicker: 'ALM SAVE EDITOR',
alm_question: 'Wie bekomme ich meine heruntergeladenen Projekte wie Trucks oder Trailer in mein Spiel?',
alm_intro: 'Mit ALM (ein Projekt von Inanux) kannst du Save-Daten sicher bearbeiten und deine Builds in ETS2/ATS-Profile uebernehmen.',
alm_how_title: 'So funktioniert ALM',
alm_step1_title: '1. Save laden',
alm_step1_text: 'ALM oeffnen und das ETS2/ATS-Profil importieren, das den gewuenschten Truck oder Trailer enthaelt.',
alm_step2_title: '2. Projektdaten bearbeiten',
alm_step2_text: 'Teile, Zubehoer, Lackierung und kompatible Werte anpassen, damit das Setup im Spiel gueltig bleibt.',
alm_step3_title: '3. Exportieren und im Spiel testen',
alm_step3_text: 'Profil speichern/exportieren, Spiel starten und den Truck oder Trailer in der Garage pruefen.',
alm_video1_title: 'ALM / Inanux Video',
alm_video1_text: 'Offizieller YouTube-Video-Slot (bei Bedarf mit dem exakten Inanux-ALM-Link ersetzen).',
alm_video2_title: 'Mehr ALM-Videos auf YouTube',
alm_video2_link: 'YouTube ALM Videos oeffnen',
alm_video2_text: 'Das oeffnet YouTube-Ergebnisse. Wenn du exakte Inanux-Links sendest, binde ich sie direkt ein.',
alm_play: 'Video abspielen'
}
};

const applyLanguage = (lang) => {
const dict = i18n[lang] || i18n.en;
document.documentElement.lang = lang;
document.querySelectorAll('[data-i18n]').forEach(el => {
const key = el.getAttribute('data-i18n');
if (dict[key]) {
el.textContent = dict[key];
}
});
document.querySelectorAll('[data-i18n-aria-label]').forEach(el => {
const key = el.getAttribute('data-i18n-aria-label');
if (dict[key]) {
el.setAttribute('aria-label', dict[key]);
}
});
document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
const key = el.getAttribute('data-i18n-placeholder');
if (dict[key]) {
el.setAttribute('placeholder', dict[key]);
}
});
document.querySelectorAll('[data-i18n]').forEach(el => {
if (el.tagName === 'CODE') {
const key = el.getAttribute('data-i18n');
if (dict[key]) {
el.textContent = dict[key];
}
}
});
};

const applyTheme = (theme) => {
document.body.classList.remove('night-run', 'scanline', 'light-mode', 'scenic-mode', 'truck-film-mode');
if (theme === 'night') document.body.classList.add('night-run');
if (theme === 'scanline') document.body.classList.add('scanline');
if (theme === 'light') document.body.classList.add('light-mode');
if (theme === 'scenic') document.body.classList.add('scenic-mode');
if (theme === 'truckfilm') document.body.classList.add('truck-film-mode');
};

const initSettings = () => {
const savedTheme = localStorage.getItem(THEME_KEY) || 'default';
const savedLang = localStorage.getItem(LANG_KEY) || 'en';
applyTheme(savedTheme);
applyLanguage(savedLang);
if (themeSelect) themeSelect.value = savedTheme;
if (langSelect) langSelect.value = savedLang;
};

initSettings();

const setSettingsTab = (tab) => {
if (!settingsTabButtons.length || !settingsPanes.length) return;
settingsTabButtons.forEach((btn) => {
btn.classList.toggle('active', btn.getAttribute('data-settings-tab') === tab);
});
settingsPanes.forEach((pane) => {
pane.classList.toggle('active', pane.getAttribute('data-settings-pane') === tab);
});
};

if (settingsTabButtons.length && settingsPanes.length) {
settingsTabButtons.forEach((btn) => {
btn.addEventListener('click', () => {
setSettingsTab(btn.getAttribute('data-settings-tab'));
});
});
setSettingsTab('language');
}

if (isHomePage) {
const logged = localStorage.getItem(LOGIN_KEY) === 'true';
if (!logged) {
window.location.href = 'login.html';
}
}

const FULLSCREEN_TIP_KEY = 'tmp_fullscreen_tip_seen';
if (isHomePage && fullscreenTip) {
const seen = sessionStorage.getItem(FULLSCREEN_TIP_KEY) === '1';
if (!seen) {
sessionStorage.setItem(FULLSCREEN_TIP_KEY, '1');
requestAnimationFrame(() => fullscreenTip.classList.add('show'));
setTimeout(() => fullscreenTip.classList.remove('show'), 9000);
}
fullscreenTip.addEventListener('click', () => {
fullscreenTip.classList.remove('show');
});
}

const doLogin = () => {
if (!loginUser || !loginPass) return;
if (loginUser.value.trim().length === 0 || loginPass.value.trim().length === 0) return;
localStorage.setItem(LOGIN_KEY, 'true');
window.location.href = 'index.html';
};

if (isLoginPage) {
if (loginBtn) loginBtn.addEventListener('click', doLogin);
if (registerBtn) registerBtn.addEventListener('click', doLogin);
if (cancelBtn) cancelBtn.addEventListener('click', () => {
window.location.href = 'index.html';
});
}

if (logoutBtn) {
logoutBtn.addEventListener('click', () => {
localStorage.removeItem(LOGIN_KEY);
window.location.href = 'login.html';
});
}

if (settingsBtn && settingsPanel) {
settingsBtn.addEventListener('click', () => {
settingsPanel.classList.add('show');
settingsPanel.setAttribute('aria-hidden', 'false');
setSettingsTab('language');
});
}

if (settingsClose && settingsPanel) {
settingsClose.addEventListener('click', () => {
settingsPanel.classList.remove('show');
settingsPanel.setAttribute('aria-hidden', 'true');
});
}

if (settingsPanel) {
settingsPanel.addEventListener('click', (e) => {
if (e.target === settingsPanel) {
settingsPanel.classList.remove('show');
settingsPanel.setAttribute('aria-hidden', 'true');
}
});

document.addEventListener('keydown', (e) => {
if (e.key === 'Escape' && settingsPanel.classList.contains('show')) {
settingsPanel.classList.remove('show');
settingsPanel.setAttribute('aria-hidden', 'true');
}
});
}

if (themeSelect) {
themeSelect.addEventListener('change', (e) => {
const value = e.target.value;
localStorage.setItem(THEME_KEY, value);
applyTheme(value);
});
}

if (langSelect) {
langSelect.addEventListener('change', (e) => {
const value = e.target.value;
localStorage.setItem(LANG_KEY, value);
applyLanguage(value);
});
}

// ---------------------------
// LED Settings UI (unter Design)
// ---------------------------
const ledSpeed = document.getElementById('ledSpeed');
const ledSpeedValue = document.getElementById('ledSpeedValue');
const ledColorsWrap = document.getElementById('ledColors');
const ledAddColor = document.getElementById('ledAddColor');
const ledReset = document.getElementById('ledReset');

const saveLedConfig = (config) => {
  try {
    localStorage.setItem(LED_COLORS_KEY, JSON.stringify(config.colors));
    localStorage.setItem(LED_STEP_MS_KEY, String(config.stepMs));
  } catch { /* ignore */ }
};

const renderLedSettings = () => {
  if (!ledColorsWrap || !ledSpeed || !ledSpeedValue) return;
  if (!ledRuntime) ledRuntime = loadLedConfig();

  // Speed
  const seconds = Math.round((ledRuntime.stepMs || DEFAULT_LED_STEP_MS) / 1000);
  ledSpeed.value = String(seconds);
  ledSpeedValue.textContent = `${seconds}s`;

  // Colors list
  ledColorsWrap.innerHTML = '';
  ledRuntime.colors.forEach((hex, i) => {
    const row = document.createElement('div');
    row.className = 'led-row';
    row.innerHTML = `
      <input class="led-color" type="color" value="${hex}" aria-label="LED color ${i + 1}">
      <div class="led-row-actions">
        <button class="led-mini" type="button" data-act="up" aria-label="Move up">&uarr;</button>
        <button class="led-mini" type="button" data-act="down" aria-label="Move down">&darr;</button>
        <button class="led-mini danger" type="button" data-act="remove" aria-label="Remove">&times;</button>
      </div>
    `;

    const colorInput = row.querySelector('.led-color');
    colorInput.addEventListener('input', () => {
      ledRuntime.colors[i] = colorInput.value;
      saveLedConfig(ledRuntime);
      // kein Restart nÃ¶tig; Engine greift im nÃ¤chsten Frame zu
    });

    row.querySelectorAll('button[data-act]').forEach(btn => {
      btn.addEventListener('click', () => {
        const act = btn.getAttribute('data-act');
        const arr = ledRuntime.colors;
        if (act === 'up' && i > 0) {
          [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
        }
        if (act === 'down' && i < arr.length - 1) {
          [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
        }
        if (act === 'remove') {
          if (arr.length <= 2) return; // minimum 2 Farben
          arr.splice(i, 1);
        }
        saveLedConfig(ledRuntime);
        renderLedSettings();
        restartLedEngine(ledRuntime);
      });
    });

    ledColorsWrap.appendChild(row);
  });
};

if (ledSpeed) {
  ledSpeed.addEventListener('input', () => {
    if (!ledRuntime) ledRuntime = loadLedConfig();
    const sec = Number(ledSpeed.value);
    const nextMs = Math.max(2000, Math.round(sec * 1000));
    ledRuntime.stepMs = nextMs;
    if (ledSpeedValue) ledSpeedValue.textContent = `${sec}s`;
    saveLedConfig(ledRuntime);
    restartLedEngine(ledRuntime);
  });
}

if (ledAddColor) {
  ledAddColor.addEventListener('click', () => {
    if (!ledRuntime) ledRuntime = loadLedConfig();
    ledRuntime.colors.push('#ff8c00');
    saveLedConfig(ledRuntime);
    renderLedSettings();
    restartLedEngine(ledRuntime);
  });
}

if (ledReset) {
  ledReset.addEventListener('click', () => {
    ledRuntime = { colors: DEFAULT_LED_COLORS.slice(), stepMs: DEFAULT_LED_STEP_MS, startMs: Date.now() };
    saveLedConfig(ledRuntime);
    try { localStorage.setItem(LED_START_MS_KEY, String(ledRuntime.startMs)); } catch { /* ignore */ }
    renderLedSettings();
    restartLedEngine(ledRuntime);
  });
}

renderLedSettings();

if (backBtn) {
backBtn.addEventListener('click', () => {
if (window.history.length > 1) {
window.history.back();
} else {
window.location.href = 'index.html';
}
});
}

if (forwardBtn) {
forwardBtn.addEventListener('click', () => {
if (window.history.length > 1) {
window.history.forward();
}
});
}

if (driveHomeBtn) {
driveHomeBtn.addEventListener('click', () => {
const nav = document.querySelector('.nav');
if (!nav) {
window.location.href = 'index.html';
return;
}
nav.classList.add('nav-driving');
let overlay = document.querySelector('.drive-transition');
if (!overlay) {
overlay = document.createElement('div');
overlay.className = 'drive-transition';
overlay.innerHTML = '<div class="warp"></div><div class="blackout"></div>';
document.body.appendChild(overlay);
}
requestAnimationFrame(() => {
overlay.classList.add('show');
});
document.body.classList.add('page-fade-out');
setTimeout(() => {
nav.classList.remove('nav-driving');
window.location.href = 'index.html';
}, 700);
});
}


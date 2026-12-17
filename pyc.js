const canvas = document.getElementById('three-canvas');
const ctx = canvas.getContext('2d');
let W, H;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

// LOAD RENDERS
// ── HOUSES ──
// One entry per house. Keys must match the ids in house-picker.js.
// Part names (upper, lower, ...) must match the keys used in chosenColor.

let beautySet = {};
let currentTime = 'daylight';

function pickBeauty() {
  beauty= beautySet[currentTime] || Object.values(beautySet).find(Boolean);
}


const houses = {
  'Country-villa': {
    beauty: {
       daylight:'2d/night.png',
       noon: '2d/night.png', 
       night: '2d/night.png',
    },
    masks: {
      upper: ['2d/upper.png'],
      lower: ['2d/lowerr.png',],
    },
  },

  'Modern-Villa': {                       
    beauty: { 
      daylight: '2d/whole-house.png',
       noon: '2d/whole-house.png', 
       night: '2d/whole-house.png',
    },
    masks: {
      upper: ['2d/first-floor0052.png'],
      lower: ['2d/slab0052.png'],
    },
  },
};

let beauty;
let masks = {};
const chosenColor = { upper: null, lower: null };
let lastColor= null;

// Offscreen buffer used for painting (resized per house)
const buffer = document.createElement('canvas');
const bctx = buffer.getContext('2d');

// Turn black/white masks into masks with alpha (white = painted area)
function maskToAlpha(img) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H);
  for (let i = 0; i < d.data.length; i += 4) {
    d.data[i + 3] = d.data[i];                  // brightness becomes alpha
    d.data[i] = d.data[i + 1] = d.data[i + 2] = 255;
  }
  x.putImageData(d, 0, 0);
  return c;
}

// COMPOSITING
function paintSurface(color, mask) {
  if (!color || !mask) return;
  bctx.clearRect(0, 0, W, H);
  bctx.globalCompositeOperation = 'source-over';
  bctx.fillStyle = color;
  bctx.fillRect(0, 0, W, H);
  bctx.globalCompositeOperation = 'destination-in';
  bctx.drawImage(mask, 0, 0, W, H);
  ctx.globalCompositeOperation = 'multiply';
  ctx.drawImage(buffer, 0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
}

function render() {
  if (!beauty) return;
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(beauty, 0, 0, W, H);
  for (const part in masks) {
    masks[part].forEach(m => paintSurface(chosenColor[part], m));
  }
}

// LOAD A HOUSE
let loadToken = 0;   // stops a slow load overwriting a newer click
async function loadHouse(id) {
  const cfg = houses[id];
  if (!cfg) return;
  const token = ++loadToken;
  canvas.style.transition = 'opacity .2s';
  canvas.style.opacity = '0.4';

  try {
    const times = Object.keys (cfg.beauty);
    const shots = await Promise.all(
      times.map(t => loadImage(cfg.beauty[t]).catch(()=>null))
    );
    if (!shots.some(Boolean)) throw new Error(`No renders for ${id}`);
    const parts= Object.keys(cfg.masks);
    const loaded = await Promise.all(
      parts.map(p => Promise.all(cfg.masks[p].map(loadImage)))
    );
    if (token !== loadToken) return;            // a newer click won

    beautySet = {};
    times.forEach((t,i) => { beautySet[t] = shots[i]; });
    pickBeauty();
    W= beauty.width;
    H = beauty.height;
    canvas.width = W;  canvas.height = H;
    buffer.width = W;  buffer.height = H;

    masks = {};
    parts.forEach((p, i) => { masks[p] = loaded[i].map(maskToAlpha); });
    render();
  } catch (err) {
    console.error(err);
  } finally {
    if (token === loadToken) canvas.style.opacity = '1';
  }
}

document.addEventListener('house-change', e => loadHouse(e.detail.id));
await loadHouse('Country-villa'); // draw the house on load

// RESIZE
function onResize() {}
document.addEventListener('fullscreenchange', onResize);

// ── PANEL ──
window.togglePanel = function () {
  document.getElementById('device-panel').classList.toggle('open');
};

window.switchTab = function (el) {
  document.querySelectorAll('.ptab').forEach(t => t.classList.remove('active'));
  el.classList.add('active');
};

// Lighting: simple 2D version (old Three.js code removed, it caused errors)
window.setLight = function (mode, btn) {
  document.querySelectorAll('.light-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  currentTime = mode;
  pickBeauty();
  render();
};

// Maps whatever name your swatches send to the chosenColor keys
const typeMap = {
  upper: 'upper',
  lower: 'lower',
  wall: 'upper',
  trim: 'lower',
  door: 'lower',
};

window.selectSwatch = function (el, type, color) {
  document.querySelectorAll('#' + type + '-swatches .swatch').forEach(s => s.classList.remove('active'));
  el.classList.add('active');
  if (type === 'all') {
    chosenColor.upper = color;
    chosenColor.lower = color;
  } else {
    chosenColor[typeMap[type] || type] = color;
  }
  window.setLastColour(color);
  render();
};

// stylish text
const titleEl = document.querySelector('header.panel-title h1');
const titleText = titleEl.textContent;
titleEl.innerHTML = '';
const letters = [...titleText].filter(c => c !== ' ');
const perLetter = 0.6;
const total = letters.length * perLetter;
let li = 0;
[...titleText].forEach((ch) => {
  const span = document.createElement('span');
  span.textContent = ch === ' ' ? '\u00A0' : ch;
  if (ch !== ' ') {
    span.style.animation = `letterScan ${total}s linear infinite`;
    span.style.animationDelay = (li * perLetter) + 's';
    li++;
  }
  titleEl.appendChild(span);
});

// appliable to whole site
window.setLastColour = function (color) {
  lastColor = color;
  const btn = document.getElementById('applyAllBtn');
  if (btn) {
    btn.disabled = false;
    btn.style.setProperty('--chosen', color);
  }
};

window.applyToWholeHouse = function () {
  if (!lastColor) return;
  for (const part in masks) chosenColor[part] = lastColor;
  render();
};


//button to toggle the panel
const panelToggle = document.getElementById('panelToggle');
const panelHint = document.getElementById('panelHint');

function showHint(text) {
  panelHint.textContent = text;
  panelHint.classList.remove('show');
  void panelHint.offsetWidth;          // restarts the animation
  panelHint.classList.add('show');
}

function setFocusMode(on) {
  document.body.classList.toggle('focus-mode', on);
  const label = on ? 'Show panel' : 'Hide panel';
  panelToggle.setAttribute('aria-label', label);
  panelToggle.title = label;

  if (on) {
    panelHint.classList.remove('show');
  } else {
    showHint('Click to close the panel');
  }
  setTimeout(() => window.dispatchEvent(new Event('resize')), 50);
}

panelToggle.addEventListener('click', () => {
  setFocusMode(!document.body.classList.contains('focus-mode'));
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') setFocusMode(false);
});

window.addEventListener('load', () => showHint('Click to close the panel'));













/*
const masks = { wall: wallMask, 
  trim: trimMask, 
  door: doorMask };
const chosenColor = {wall:null, trim:null, door:null};

unction render() {
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(beauty, 0, 0, W, H);
  paintSurface(chosenColor.wall, masks.wall);
  paintSurface(chosenColor.trim, masks.trim);
  paintSurface(chosenColor.door, masks.door);
}
render();

window.selectSwatch = function(el, type, color) {
  const containerId = type + '-swatches';
  document.querySelectorAll('#' + containerId + ' .swatch').forEach(s => s.classList.remove('active'));
  el.classList.add('active');
  chosenColor[type] = color;
  render();


*/


































































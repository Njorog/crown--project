function isValidHex(v){
  return /^[0-9a-fA-F]{6}$/.test(v);
}

/* ---------------- tabs ---------------- */
const ptabs = document.querySelectorAll('.ptab');
const indicator = document.getElementById('ptabIndicator');
const track = document.getElementById('ptrack');
const pviews = document.querySelector('.pviews');
const views = document.querySelectorAll('.view');

function setIndicator(btn) {
  indicator.style.left = btn.offsetLeft + 'px';
  indicator.style.width = btn.offsetWidth + 'px';
}

function setPanelHeight(idx) {
 if (idx === undefined) {
    idx = [...document.querySelectorAll('.ptab')].findIndex(b => b.classList.contains('active'));
  }
  pviews.style.height = views[idx].scrollHeight + 'px';
}




ptabs.forEach((btn, idx) => {
  btn.addEventListener('click', () => {
    ptabs.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    setIndicator(btn);
    track.style.transform = 'translateX(-' + (idx * 50) + '%)';
    setPanelHeight(idx);
  });
});

window.addEventListener('load', () => {
  setIndicator(document.querySelector('.ptab.active'));
  setPanelHeight(0);
});

/* ---------------- lighting ---------------- */
document.querySelectorAll('.light-btn').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    document.querySelectorAll('.light-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
  });
});

/* ---------------- swatch selection within a grid ---------------- */
function wireSwatch(swatchEl, labelEl){
  swatchEl.addEventListener('click', e=>{
    const sw = e.target.closest('.swatch');
    if(!sw) return;
    swatchEl.querySelectorAll('.swatch').forEach(s=>s.classList.remove('selected'));
    sw.classList.add('selected');
    if(labelEl) labelEl.textContent = sw.dataset.name || 'Custom Colour';
  });
}
wireSwatch(document.getElementById('wall-swatches'), document.querySelector('#wall-section .value-label') || null);
wireSwatch(document.getElementById('trim-swatches'), null);
wireSwatch(document.getElementById('roof-swatches'), document.querySelector('#roof-section .value-label') || null);
document.querySelectorAll('.section .swatch-swatches').forEach(g=>{
  if(g.id!=='wall-swatches' && g.id!=='trim-swatches' && g.id!=='roof-swatches') wireSwatch(g, g.closest('.section').querySelector('.value-label'));
});

/* ---------------- hex apply pills (Wall / Trim) ---------------- */
function wireHexPill(inputId, previewId, swatchId){
  const input = document.getElementById(inputId);
  const preview = document.getElementById(previewId);
  const grid = document.getElementById(swatchId);
  const btn = document.querySelector(`button[data-target="${swatchId.split('-')[0]}"]`);
  const labelEl = grid.closest('.section').querySelector('.value-label');

  input.addEventListener('input', ()=>{
    input.value = input.value.replace(/[^0-9a-fA-F]/g,'').toUpperCase();
  });

  function apply(){
    const v = input.value;
    if(!isValidHex(v)){
      input.style.color = '#ef5b5b';
      setTimeout(()=>{input.style.color='';}, 700);
      return;
    }
    const hex = '#'+v;
    preview.style.background = hex;
    let custom = grid.querySelector('.swatch.custom');
    if(!custom){
      custom = document.createElement('div');
      custom.className = 'swatch custom';
      grid.prepend(custom);
    }
    custom.style.background = hex;
    custom.dataset.name = 'Custom ' + hex.toUpperCase();
    grid.querySelectorAll('.swatch').forEach(s=>s.classList.remove('selected'));
    custom.classList.add('selected');
    if(labelEl) labelEl.textContent = hex.toUpperCase();
    input.value = '';
    setPanelHeight();

    // apply the colour to the viewport
    const type = swatchId.split('-')[0]; // 'wall' | 'trim' | 'roof'
    custom.onclick = () => window.selectSwatch(custom, type, hex);
    window.selectSwatch(custom, type, hex);
  }
  btn.addEventListener('click', apply);
  input.addEventListener('keydown', e=>{ if(e.key==='Enter') apply(); });
}
wireHexPill('wall-hex-input','wall-hex-preview','wall-swatches');
wireHexPill('roof-hex-input','roof-hex-preview','roof-swatches');
wireHexPill('trim-hex-input','trim-hex-preview','trim-swatches');

/* ---------------- palette builder ---------------- */
const MAX_PALETTE = 12;
let palette = []; // array of hex strings
const tray = document.getElementById('palette-tray');
const addSlot = document.getElementById('add-slot');
const popover = document.getElementById('add-popover');
const countLabel = document.getElementById('palette-count');
const nativeColor = document.getElementById('native-color');
const paletteHexInput = document.getElementById('palette-hex-input');

function renderPalette(){
  tray.querySelectorAll('.chip:not(#add-slot)').forEach(c=>c.remove());
  palette.forEach((hex, i)=>{
    const chip = document.createElement('div');
    chip.className = 'chip';
    chip.innerHTML = `
      <div class="swatch-box" style="background:${hex}">
        <div class="remove" data-i="${i}">&times;</div>
      </div>
      <span class="hex-tag">${hex.toUpperCase()}</span>`;
    tray.insertBefore(chip, addSlot);
  });
  countLabel.textContent = `${palette.length} of ${MAX_PALETTE} colours`;
  addSlot.style.display = palette.length >= MAX_PALETTE ? 'none' : '';
}
renderPalette();

tray.addEventListener('click', e=>{
  const rm = e.target.closest('.remove');
  if(rm){ palette.splice(+rm.dataset.i,1); renderPalette(); return; }
  if(e.target.closest('#add-slot')){ popover.classList.toggle('open'); }
});

function addToPalette(hex, opts={}){
  const prefix = opts.toastPrefix ? opts.toastPrefix + ' · ' : '';
  hex = hex.toLowerCase();
  if(palette.includes(hex)) { showToast(prefix + 'Already in your palette', hex); return; }
  if(palette.length >= MAX_PALETTE){ showToast(prefix + 'Palette is full (12 max)', '#14161c'); return; }
  palette.push(hex);
  renderPalette();
  showToast(prefix + 'Added to palette', hex);
}

function copyToClipboard(text){
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).catch(()=>fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
}
function fallbackCopy(text){
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try{ document.execCommand('copy'); }catch(e){}
  document.body.removeChild(ta);
}

nativeColor.addEventListener('input', ()=>{
  paletteHexInput.value = nativeColor.value.replace('#','').toUpperCase();
});
paletteHexInput.addEventListener('input', ()=>{
  paletteHexInput.value = paletteHexInput.value.replace(/[^0-9a-fA-F]/g,'').toUpperCase();
});
document.getElementById('palette-add-btn').addEventListener('click', ()=>{
  const v = paletteHexInput.value;
  if(isValidHex(v)){
    addToPalette('#'+v);
    paletteHexInput.value='';
  } else {
    paletteHexInput.style.color = '#ef5b5b';
    setTimeout(()=>{paletteHexInput.style.color='';}, 700);
  }
});
paletteHexInput.addEventListener('keydown', e=>{
  if(e.key==='Enter') document.getElementById('palette-add-btn').click();
});

/* ---------------- toast ---------------- */
const toast = document.getElementById('toast');
const toastDot = document.getElementById('toast-dot');
const toastText = document.getElementById('toast-text');
let toastTimer;
function showToast(text, hex){
  toastText.textContent = text;
  toastDot.style.background = hex;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>toast.classList.remove('show'), 1600);
}

/* ---------------- Variety: build 198 colours in 10 collections ---------------- */
const collections = {
 "Neutrals":[ 
    {name:"Chalk", hex:"#F4F1EA"},
    { name: "Alabaster", hex: "#EDEAE0" },
    { name: "Bone", hex: "#E3DAC9" },
    { name: "Linen", hex: "#DED5C4" },
    { name: "Oatmeal", hex: "#D5CAB5" },
    { name: "Parchment", hex: "#E9DFC9" },
    { name: "Putty", hex: "#C8BBA5" },
    { name: "Greige", hex: "#BEB6A8" },
    { name: "Pebble", hex: "#ACA699" },
    { name: "Mushroom", hex: "#B3A397" },
    { name: "Sandstone", hex: "#C4AF92" },
    { name: "Biscuit", hex: "#CDB595" },
    { name: "Driftwood", hex: "#A39580" },
    { name: "Fawn", hex: "#A18A72" },
    { name: "Taupe", hex: "#8B7D6B" },
    { name: "Stone", hex: "#8F897D" },
    { name: "Sage Stone", hex: "#9A9C8C" },
    { name: "Dove", hex: "#B7B4AC" },
    { name: "Cocoa Ash", hex: "#6E6257" },
    { name: "Dark Taupe", hex: "#51463B" },
  ],
  
  
  "Monochrome": [
     { name: "Paper", hex: "#F7F6F3" },
    { name: "Porcelain", hex: "#EEEDEA" },
    { name: "Mist", hex: "#E3E2DF" },
    { name: "Pearl Grey", hex: "#D7D6D2" },
    { name: "Cloud", hex: "#CACAC6" },
    { name: "Silver", hex: "#BCBCB8" },
    { name: "Pumice", hex: "#AEAEAA" },
    { name: "Ash", hex: "#A0A09C" },
    { name: "Cement", hex: "#929290" },
    { name: "Pewter", hex: "#848483" },
    { name: "Flint", hex: "#767676" },
    { name: "Slate Grey", hex: "#696969" },
    { name: "Iron", hex: "#5D5D5E" },
    { name: "Shadow", hex: "#515253" },
    { name: "Graphite", hex: "#464749" },
    { name: "Anthracite", hex: "#3C3D40" },
    { name: "Charcoal", hex: "#323336" },
    { name: "Ink", hex: "#29292C" },
    { name: "Onyx", hex: "#202022" },
    { name: "Soft Black", hex: "#171718" },
  ],

  "Earth Tones": [
     { name: "Clay", hex: "#B66A50" },
    { name: "Terracotta", hex: "#C0643F" },
    { name: "Burnt Sienna", hex: "#A4512F" },
    { name: "Brick", hex: "#93452F" },
    { name: "Red Soil", hex: "#8A3B24" },
    { name: "Rust", hex: "#9C4F24" },
    { name: "Adobe", hex: "#BD8262" },
    { name: "Ochre", hex: "#C28E3C" },
    { name: "Raw Sienna", hex: "#B07A3E" },
    { name: "Mustard Earth", hex: "#A88A35" },
    { name: "Sand", hex: "#C8AD7F" },
    { name: "Camel", hex: "#B8935F" },
    { name: "Umber", hex: "#6B5440" },
    { name: "Walnut", hex: "#5C4433" },
    { name: "Espresso", hex: "#3F2E24" },
    { name: "Olive", hex: "#6F6B3A" },
    { name: "Moss", hex: "#5F6544" },
    { name: "Sage", hex: "#8D9477" },
    { name: "Savanna Grass", hex: "#A69A62" },
    { name: "River Stone", hex: "#7C7568" },
  ],
  
  "Wood Tones": [
     { name: "Birch", hex: "#E3D3B8" },
    { name: "Maple", hex: "#D9BE93" },
    { name: "Ash Wood", hex: "#CBB393" },
    { name: "Pine", hex: "#D2AE73" },
    { name: "Light Oak", hex: "#BF9D6E" },
    { name: "Honey Oak", hex: "#B5874B" },
    { name: "Teak", hex: "#9C6B3C" },
    { name: "Cedar", hex: "#99593D" },
    { name: "Cherrywood", hex: "#863F2F" },
    { name: "Mahogany", hex: "#6E2F25" },
    { name: "Acacia", hex: "#8F6238" },
    { name: "Olive Wood", hex: "#7D6A45" },
    { name: "Chestnut", hex: "#7A4A32" },
    { name: "Walnut", hex: "#5C4433" },
    { name: "Mvule", hex: "#6B4A2B" },
    { name: "Rosewood", hex: "#55291F" },
    { name: "Smoked Oak", hex: "#5A4C3E" },
    { name: "Weathered Teak", hex: "#978A78" },
    { name: "Driftwood", hex: "#A89C8A" },
    { name: "Ebony", hex: "#2E2620" },
  ],
  "Water & Sky": [
    { name: "Cloud White", hex: "#F1F4F5" },
    { name: "Morning Mist", hex: "#DDE6E8" },
    { name: "Sea Foam", hex: "#CFE3DC" },
    { name: "Powder Blue", hex: "#BFD3DF" },
    { name: "Pale Sky", hex: "#AECBE0" },
    { name: "Horizon", hex: "#93B7D1" },
    { name: "Shallows", hex: "#8FC1BE" },
    { name: "Lagoon", hex: "#4F9C9C" },
    { name: "Cornflower", hex: "#6F92C4" },
    { name: "Rain Grey", hex: "#8E9CA6" },
    { name: "Storm Blue", hex: "#667A8A" },
    { name: "Lake", hex: "#4C7D9E" },
    { name: "Ocean", hex: "#2F6690" },
    { name: "Deep Teal", hex: "#24646B" },
    { name: "Azure", hex: "#3A7CB8" },
    { name: "Harbour", hex: "#3D5A73" },
    { name: "Twilight", hex: "#475581" },
    { name: "Marine", hex: "#24476B" },
    { name: "Deep Sea", hex: "#1B3A4F" },
    { name: "Midnight", hex: "#17233D" },
  ],

  "Fire & Sunset": [
       { name: "First Light", hex: "#FBE3C4" },
    { name: "Apricot", hex: "#F5C396" },
    { name: "Peach Glow", hex: "#F2AC88" },
    { name: "Coral", hex: "#E8846B" },
    { name: "Salmon Dusk", hex: "#D98577" },
    { name: "Marigold", hex: "#EBA83A" },
    { name: "Amber", hex: "#D98E27" },
    { name: "Tangerine", hex: "#DE7430" },
    { name: "Flame", hex: "#CF5327" },
    { name: "Ember", hex: "#B23F25" },
    { name: "Lava", hex: "#9E2F22" },
    { name: "Crimson", hex: "#8C2330" },
    { name: "Terracotta Sun", hex: "#C0603F" },
    { name: "Golden Hour", hex: "#D9A45B" },
    { name: "Rose Dusk", hex: "#BF6F72" },
    { name: "Mauve Sky", hex: "#9C6680" },
    { name: "Plum Horizon", hex: "#6F3F63" },
    { name: "Violet Dusk", hex: "#55416E" },
    { name: "Burnt Orange", hex: "#A84E1E" },
    { name: "Charred Red", hex: "#4F1F1B" },
  ],
  
    "Foliage & Botanicals": [
    { name: "Dew", hex: "#DCE5CF" },
    { name: "Celadon", hex: "#BFD3B4" },
    { name: "Eucalyptus", hex: "#9DB5A2" },
    { name: "Sage", hex: "#9CAF88" },
    { name: "Pistachio", hex: "#B5C98E" },
    { name: "Spring Leaf", hex: "#8FB35A" },
    { name: "Fern", hex: "#5F8A4B" },
    { name: "Banana Leaf", hex: "#4E7D3A" },
    { name: "Olive", hex: "#75763A" },
    { name: "Moss", hex: "#6B7544" },
    { name: "Thyme", hex: "#6F7F64" },
    { name: "Aloe", hex: "#7FA591" },
    { name: "Forest", hex: "#2F5D3A" },
    { name: "Ivy", hex: "#3E6B47" },
    { name: "Deep Jungle", hex: "#1F4030" },
    { name: "Bougainvillea", hex: "#B8336A" },
    { name: "Hibiscus", hex: "#C2374A" },
    { name: "Jacaranda", hex: "#8E7CC3" },
    { name: "Frangipani", hex: "#F4D77A" },
    { name: "Protea", hex: "#D98C9A" },
  ],
  "Metals & Minerals": [
    { name: "Pearl", hex: "#E8E4DA" },
    { name: "Platinum", hex: "#DAD9D5" },
    { name: "Silver", hex: "#BDC0C2" },
    { name: "Aluminium", hex: "#A7ABAE" },
    { name: "Zinc", hex: "#8D9294" },
    { name: "Steel", hex: "#6F7C85" },
    { name: "Pewter", hex: "#7B7C78" },
    { name: "Gunmetal", hex: "#474E54" },
    { name: "Iron", hex: "#3F4245" },
    { name: "Champagne Gold", hex: "#D6C299" },
    { name: "Gold", hex: "#C5A04A" },
    { name: "Brass", hex: "#AE8E45" },
    { name: "Bronze", hex: "#8C6A3B" },
    { name: "Copper", hex: "#B46F4A" },
    { name: "Verdigris", hex: "#5E9C8B" },
    { name: "Malachite", hex: "#1F7A5C" },
    { name: "Lapis", hex: "#26498C" },
    { name: "Amethyst", hex: "#75569A" },
    { name: "Slate", hex: "#596269" },
    { name: "Obsidian", hex: "#1E1F22" },
  ],
  "Pastels": [
    { name: "Vanilla", hex: "#F8EFCB" },
    { name: "Butter", hex: "#F7E6A6" },
    { name: "Peach", hex: "#F9D3B8" },
    { name: "Apricot Milk", hex: "#F6C7A3" },
    { name: "Blush", hex: "#F4CFD0" },
    { name: "Rose Water", hex: "#EFBFC7" },
    { name: "Petal Pink", hex: "#F2C4DA" },
    { name: "Orchid Mist", hex: "#E3C6E3" },
    { name: "Lilac", hex: "#D5C6E8" },
    { name: "Lavender", hex: "#C6C3E6" },
    { name: "Periwinkle", hex: "#BFCBEA" },
    { name: "Baby Blue", hex: "#C3DAEE" },
    { name: "Sky Tint", hex: "#CBE7F0" },
    { name: "Aqua Milk", hex: "#C4E8E1" },
    { name: "Mint", hex: "#CBEBD3" },
    { name: "Pale Sage", hex: "#D3DFC6" },
    { name: "Pear", hex: "#E1EBB8" },
    { name: "Coral Cream", hex: "#F5BFB0" },
    { name: "Sand Blush", hex: "#E8D3C3" },
    { name: "Cloud Grey", hex: "#E2E1E4" },
  ],

   "Jewel Tones": [
    { name: "Ruby", hex: "#9B111E" },
    { name: "Garnet", hex: "#733635" },
    { name: "Carnelian", hex: "#B3401E" },
    { name: "Fire Opal", hex: "#D1542B" },
    { name: "Topaz", hex: "#C98A1B" },
    { name: "Citrine", hex: "#C9A413" },
    { name: "Peridot", hex: "#8A9A2B" },
    { name: "Jade", hex: "#00875A" },
    { name: "Emerald", hex: "#046A45" },
    { name: "Malachite", hex: "#0B5D48" },
    { name: "Turquoise", hex: "#0F8B8D" },
    { name: "Aquamarine", hex: "#2A9D8F" },
    { name: "Blue Topaz", hex: "#1F7EA1" },
    { name: "Sapphire", hex: "#0F52BA" },
    { name: "Lapis", hex: "#26498C" },
    { name: "Tanzanite", hex: "#3F3A8C" },
    { name: "Amethyst", hex: "#6B3FA0" },
    { name: "Plum Spinel", hex: "#6A2C70" },
    { name: "Tourmaline", hex: "#A8326E" },
    { name: "Rose Garnet", hex: "#8E2F55" },
  ],
};

const groups = Object.entries(collections);
const totalCount = groups.reduce((sum, [, colours]) => sum + colours.length, 0);
const defaultMeta = `${totalCount} colours across ${groups.length} collections`;
document.getElementById('variety-meta').textContent = defaultMeta;

const scroll = document.getElementById('variety-scroll');
groups.forEach(([groupName, colours]) => {
  const catEl = document.createElement('div');
  catEl.className = 'cat';
  catEl.dataset.cat = groupName.toLowerCase();

  const dot = colours[Math.floor(colours.length / 2)].hex;
  const head = document.createElement('div');
  head.className = 'cat-head';
  head.innerHTML = `<span class="cat-name"><span class="dot" style="background:${dot}"></span>${groupName}</span><span class="cat-count">${colours.length}</span>`;
  catEl.appendChild(head);

  const swatch = document.createElement('div');
  swatch.className = 'cat-swatch';
  colours.forEach(({ name, hex }) => {
    const sw = document.createElement('div');
    sw.className = 'v-swatch';
    sw.dataset.hex = hex.toLowerCase();
    sw.dataset.name = name.toLowerCase();
    sw.title = hex.toUpperCase();
    sw.innerHTML = `<div class="box" style="background:${hex}"></div><span class="lbl">${name}</span>`;
  sw.addEventListener('click', () => {
  sw.querySelector('.box').classList.add('just-added');
  setTimeout(() => sw.querySelector('.box').classList.remove('just-added'), 500);
  copyToClipboard(hex.slice(1).toUpperCase());
  addToPalette(hex, { toastPrefix: `Copied ${hex.slice(1).toUpperCase()}` });
  if (window.setLastColour) window.setLastColour(hex);
});
    swatch.appendChild(sw);
  });
  catEl.appendChild(swatch);
  scroll.appendChild(catEl);
});

 

 
 


/* ---------------- Variety search filter ---------------- */
document.getElementById('variety-search-input').addEventListener('input', e=>{
  const q = e.target.value.trim().toLowerCase().replace('#','');
  let visibleTotal = 0;
  document.querySelectorAll('.cat').forEach(cat=>{
    let visibleInCat = 0;
    cat.querySelectorAll('.v-swatch').forEach(sw=>{
      const match = !q || sw.dataset.hex.includes(q) || sw.dataset.name.includes(q) || cat.dataset.cat.includes(q);
      sw.classList.toggle('hidden', !match);
      if(match) visibleInCat++;
    });
    cat.classList.toggle('hidden', visibleInCat===0);
    visibleTotal += visibleInCat;
  });
  document.getElementById('variety-meta').textContent = q ? `${visibleTotal} colours match "${q}"` : defaultMeta;
});






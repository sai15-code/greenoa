'use strict';

/* ── State ── */
const S = { screen:'home', pts:420, uploaded:false, weight:2.0, file:null };

/* ── Navigation ── */
function goTo(id){
  if(id===S.screen) return;
  document.querySelector('#s-'+S.screen).classList.remove('active');
  const next = document.querySelector('#s-'+id);
  next.classList.remove('active');
  void next.offsetWidth;
  next.classList.add('active');
  document.querySelectorAll('.nitem').forEach(n=>n.classList.toggle('on',n.dataset.s===id));
  S.screen = id;
  next.scrollTop = 0;

  // Trigger capacity bar animations when centres screen opens
  if(id==='centres'){
    setTimeout(()=>{
      document.querySelectorAll('.capfill').forEach(b=>{
        b.style.width = b.dataset.w;
      });
      initCentresMap();
    }, 80);
  }
}
window.goTo = goTo;

document.querySelectorAll('.nitem').forEach(btn=>{
  btn.addEventListener('click',()=>goTo(btn.dataset.s));
});

/* ── Level progress bar animate on load ── */
setTimeout(()=>{ document.getElementById('lpf').style.width='68%'; }, 300);

/* ── Upload ── */
const uzone    = document.getElementById('uzone');
const finput   = document.getElementById('finput');
const upholder = document.getElementById('upholder');
const uprev    = document.getElementById('uprev');
const rmbtn    = document.getElementById('rmbtn');
const usizeRow = document.getElementById('usizeRow');
const usizeVal = document.getElementById('usizeVal');

// Clicking anywhere on uzone (except Remove button) opens file picker
uzone.addEventListener('click', e => {
  if (e.target === rmbtn || rmbtn.contains(e.target)) return;
  if (!S.uploaded) finput.click();
});

// Drag-and-drop
uzone.addEventListener('dragover',  e => { e.preventDefault(); uzone.classList.add('drag'); });
uzone.addEventListener('dragleave', e => { if (!uzone.contains(e.relatedTarget)) uzone.classList.remove('drag'); });
uzone.addEventListener('drop', e => {
  e.preventDefault();
  uzone.classList.remove('drag');
  const f = e.dataTransfer.files[0];
  if (f) validateAndRead(f);
});

finput.addEventListener('change', e => { if (e.target.files[0]) validateAndRead(e.target.files[0]); });

function validateAndRead(file) {
  if (!file.type.startsWith('image/')) {
    toast('❌ Only image files are allowed (JPG, PNG, etc.)');
    finput.value = '';
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    toast('❌ File too large — maximum size is 10MB');
    finput.value = '';
    return;
  }
  S.file = file;
  readImg(file);
}

function formatSize(bytes) {
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function readImg(file) {
  const r = new FileReader();
  r.onload = ev => {
    uprev.src = ev.target.result;
    uprev.classList.remove('hidden');
    upholder.classList.add('hidden');
    rmbtn.classList.remove('hidden');
    // Show file size below the upload zone
    usizeVal.textContent = formatSize(file.size);
    usizeRow.classList.remove('hidden');
    S.uploaded = true;
    toast('🖼️ Photo uploaded successfully!', 's');
  };
  r.readAsDataURL(file);
}

rmbtn.addEventListener('click', e => {
  e.stopPropagation();
  uprev.src = '';
  uprev.classList.add('hidden');
  upholder.classList.remove('hidden');
  rmbtn.classList.add('hidden');
  usizeRow.classList.add('hidden');
  finput.value = '';
  S.uploaded = false;
});

/* ── Waste chips ── */
document.querySelectorAll('.wchip').forEach(c=>{
  c.addEventListener('click',()=>{
    document.querySelectorAll('.wchip').forEach(x=>x.classList.remove('on'));
    c.classList.add('on');
  });
});

/* ── Weight slider ── */
const ws = document.getElementById('wslide');
const wv = document.getElementById('wval');
function updateSlider(){
  const v = parseFloat(ws.value), mn=.5, mx=20;
  const p = ((v-mn)/(mx-mn))*100;
  ws.style.background = `linear-gradient(to right,#22c55e 0%,#22c55e ${p}%,#e5e7eb ${p}%,#e5e7eb 100%)`;
  wv.textContent = v.toFixed(1);
  S.weight = v;
}
ws.addEventListener('input', updateSlider);
updateSlider();

/* ── Find Centres (simple navigate) ── */
document.getElementById('findcentres').addEventListener('click', () => {
  if (!S.uploaded) { toast('📸 Please upload a waste photo first', 'i'); return; }
  toast('📍 Finding nearby centres…', 'i');
  setTimeout(() => goTo('centres'), 700);
});

/* ── Directions Map ── */
// Shared data: user location + all Goa recycling centres
const USER_LOC = { lat: 15.5535, lng: 73.7620, label: 'Your Location (Baga)' };

const GOA_CENTRES = [
  { name:'Smart Recycling Hub – Baga',   lat:15.5553, lng:73.7517, dist:'1.2 km', status:'Available'  },
  { name:'EcoDrop Station – Calangute',  lat:15.5439, lng:73.7553, dist:'1.8 km', status:'Almost Full' },
  { name:'GreenLoop Centre – Anjuna',    lat:15.5730, lng:73.7400, dist:'2.1 km', status:'Available'  },
  { name:'WasteWise Hub – Vagator',      lat:15.6014, lng:73.7461, dist:'3.0 km', status:'Full'       },
  { name:'Sinquerim Eco Drop',           lat:15.5185, lng:73.7620, dist:'3.8 km', status:'Available'  },
  { name:'Mapusa Waste Depot',           lat:15.5954, lng:73.8079, dist:'5.2 km', status:'Available'  },
];

/* Inline overview map in Centres screen */
let centresMap     = null;
let centresMapDone = false;

function makeCentresIcon(status) {
  const bg = status === 'Available' ? 'linear-gradient(135deg,#22c55e,#15803d)'
           : status === 'Full'      ? 'linear-gradient(135deg,#ef4444,#b91c1c)'
           :                         'linear-gradient(135deg,#f97316,#ea580c)';
  return L.divIcon({
    html:`<div style="background:${bg};width:26px;height:26px;border-radius:50%;
      border:2.5px solid #fff;display:flex;align-items:center;justify-content:center;
      font-size:12px;box-shadow:0 2px 8px rgba(0,0,0,.25)">♻️</div>`,
    className:'', iconSize:[26,26], iconAnchor:[13,13], popupAnchor:[0,-16]
  });
}

function initCentresMap() {
  if (centresMapDone) { if(centresMap) centresMap.invalidateSize(); return; }
  centresMapDone = true;

  const userIcon = L.divIcon({
    html:`<div style="background:linear-gradient(135deg,#3b82f6,#1d4ed8);
      width:30px;height:30px;border-radius:50%;border:3px solid #fff;
      display:flex;align-items:center;justify-content:center;font-size:14px;
      box-shadow:0 3px 10px rgba(59,130,246,.5)">📍</div>`,
    className:'', iconSize:[30,30], iconAnchor:[15,15], popupAnchor:[0,-18]
  });

  centresMap = L.map('centres-leaflet-map', { zoomControl:false, attributionControl:false })
                .setView([USER_LOC.lat, USER_LOC.lng], 13);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom:19 })
   .addTo(centresMap);

  // User marker
  L.marker([USER_LOC.lat, USER_LOC.lng], { icon: userIcon })
   .addTo(centresMap)
   .bindPopup('<b style="font-size:.8rem">📍 Your Location (Baga)</b>');

  // All recycling centre markers
  GOA_CENTRES.forEach(c => {
    const statusColor = c.status === 'Available' ? '#16a34a'
                      : c.status === 'Full'      ? '#ef4444' : '#f97316';
    L.marker([c.lat, c.lng], { icon: makeCentresIcon(c.status) })
     .addTo(centresMap)
     .bindPopup(`
       <div style="font-family:sans-serif;min-width:145px">
         <p style="font-size:.8rem;font-weight:700;color:#111;margin-bottom:3px">${c.name}</p>
         <p style="font-size:.68rem;color:#6b7280;margin-bottom:5px">📍 ${c.dist} away</p>
         <span style="font-size:.65rem;font-weight:700;color:${statusColor};
           background:${statusColor}18;padding:2px 8px;border-radius:20px;
           display:inline-block">${c.status}</span>
       </div>`);
  });

  document.getElementById('centres-map-loader').style.display = 'none';
}

let dirMap     = null;
let dirMapBusy = false;

function openDirMap(btn) {
  if (dirMapBusy) return;
  dirMapBusy = true;

  const destLat  = parseFloat(btn.dataset.lat);
  const destLng  = parseFloat(btn.dataset.lng);
  const destName = btn.dataset.name;

  // Populate header
  document.getElementById('dir-centre-name').textContent = destName;

  // Show modal
  const modal = document.getElementById('dir-modal');
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';

  // Show loader
  document.getElementById('dir-loader').style.display = 'flex';

  // Destroy previous map instance if any
  if (dirMap) { dirMap.remove(); dirMap = null; }

  // Short delay so the sheet animation completes before Leaflet renders
  setTimeout(() => {
    const userIcon = L.divIcon({
      html: `<div style="background:linear-gradient(135deg,#3b82f6,#1d4ed8);
        width:32px;height:32px;border-radius:50%;border:3px solid #fff;
        display:flex;align-items:center;justify-content:center;font-size:15px;
        box-shadow:0 3px 12px rgba(59,130,246,.55)">📍</div>`,
      className:'', iconSize:[32,32], iconAnchor:[16,16], popupAnchor:[0,-20]
    });
    const destIcon = L.divIcon({
      html: `<div style="background:linear-gradient(135deg,#22c55e,#15803d);
        width:32px;height:32px;border-radius:50%;border:3px solid #fff;
        display:flex;align-items:center;justify-content:center;font-size:15px;
        box-shadow:0 3px 12px rgba(34,197,94,.55)">♻️</div>`,
      className:'', iconSize:[32,32], iconAnchor:[16,16], popupAnchor:[0,-20]
    });

    // Fit bounds so both markers are visible
    const bounds = L.latLngBounds(
      [USER_LOC.lat, USER_LOC.lng],
      [destLat, destLng]
    ).pad(0.25);

    dirMap = L.map('dir-leaflet-map', { zoomControl: false, attributionControl: false });
    dirMap.fitBounds(bounds);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 })
     .addTo(dirMap);

    // User marker
    L.marker([USER_LOC.lat, USER_LOC.lng], { icon: userIcon })
     .addTo(dirMap)
     .bindPopup(`<b style="font-size:.8rem">📍 ${USER_LOC.label}</b>`)
     .openPopup();

    // Destination marker
    L.marker([destLat, destLng], { icon: destIcon })
     .addTo(dirMap)
     .bindPopup(`<b style="font-size:.8rem">♻️ ${destName}</b>`);

    // Dashed route line between the two points
    L.polyline(
      [[USER_LOC.lat, USER_LOC.lng], [destLat, destLng]],
      { color:'#22c55e', weight:3, dashArray:'7 6', opacity:.75 }
    ).addTo(dirMap);

    document.getElementById('dir-loader').style.display = 'none';
    dirMapBusy = false;
  }, 350);
}

function closeDirMap() {
  const modal = document.getElementById('dir-modal');
  const sheet = document.getElementById('dir-sheet');
  sheet.style.animation = 'sheetDown .25s ease forwards';
  document.getElementById('dir-backdrop').style.animation = 'fadeout .25s ease forwards';
  setTimeout(() => {
    modal.classList.add('hidden');
    sheet.style.animation = '';
    document.body.style.overflow = '';
    if (dirMap) { dirMap.remove(); dirMap = null; }
  }, 250);
}
window.openDirMap  = openDirMap;
window.closeDirMap = closeDirMap;

/* ── Centre selection ── */
document.querySelectorAll('.ccard').forEach(card=>{
  card.addEventListener('click',()=>{
    if(card.querySelector('.sbadge.fu')) return;
    document.querySelectorAll('.ccard').forEach(c=>c.classList.remove('sel'));
    card.classList.add('sel');
  });
});

/* ── Filter chips ── */
document.querySelectorAll('.fchip').forEach(chip=>{
  chip.addEventListener('click',()=>{
    document.querySelectorAll('.fchip').forEach(c=>c.classList.remove('on'));
    chip.classList.add('on');
    const f = chip.textContent.trim();
    document.querySelectorAll('.ccard').forEach(card=>{
      let show = true;
      if(f==='Available') show = !!card.querySelector('.sbadge.av');
      if(f==='Closest'){
        const distText = card.querySelector('.cdist').textContent;
        const d = parseFloat(distText.replace(/[^\d.]/g, ''));
        show = d <= 2.0;
      }
      card.style.display = show ? '' : 'none';
    });
  });
});

/* ── Submit ── */
document.getElementById('submitbtn').addEventListener('click', async () => {
  if (!S.file) {
    toast('📸 Please upload image first');
    return;
  }

  try {
    toast('⏳ Uploading...', 'i');

    // 1. Upload image to Cloudinary
    const imageUrl = await uploadImage(S.file);

    // 2. Get waste type
    const wasteType = document.querySelector('.wchip.on').dataset.t;

    // 3. Get weight
    const weight = S.weight;

    // 4. Calculate points
    const points = weight * 10;

    // 5. Save to Firebase
    await window.addDoc(window.collection(window.db, "waste"), {
      imageUrl,
      wasteType,
      weight,
      points,
      createdAt: new Date()
    });

    // 6. Update UI points
    S.pts += points;
    updatePts();

    toast('✅ Uploaded & Points Added!', 's');

    setTimeout(() => goTo('rewards'), 800);

  } catch (err) {
    console.error(err);
    toast('❌ Upload failed');
  }
});

/* ── Redeem ── */
document.querySelectorAll('.rbtn:not(.lk)').forEach(btn=>{
  btn.addEventListener('click',()=>{
    const r = btn.dataset.r, p = parseInt(btn.dataset.p);
    if(S.pts < p){ toast('❌ Need '+p+' pts — you have '+S.pts,'i'); return; }
    S.pts -= p;
    updatePts();
    btn.textContent='✓ Redeemed';
    btn.style.cssText='background:#dcfce7;color:#166534;box-shadow:none;cursor:default;padding:7px 14px;border-radius:10px;font-size:.75rem;font-weight:700;border:none';
    btn.disabled=true;
    toast('🎉 Reward Redeemed Successfully! "'+r+'" applied.','s');
  });
});

/* ── Update points across UI ── */
function updatePts(){
  animNum(document.getElementById('hpts'), S.pts);
  animNum(document.getElementById('rpts'), S.pts);
  animNum(document.getElementById('p-pts'), S.pts);
  document.querySelector('.lpmeta span').textContent = S.pts+' pts';

  // Re-lock/unlock redeem buttons
  document.querySelectorAll('.rbtn').forEach(btn=>{
    if(btn.disabled) return;
    const p = parseInt(btn.dataset.p);
    if(S.pts < p){
      btn.classList.add('lk');
      btn.disabled=true;
      btn.textContent='🔒 '+p+' pts needed';
    } else {
      btn.classList.remove('lk');
    }
  });
}

function animNum(el, target){
  if(!el) return;
  const start = parseInt(el.textContent)||0, dur=500, t0=performance.now();
  function step(now){
    const prog = Math.min((now-t0)/dur,1);
    const e = 1-Math.pow(1-prog,3);
    el.textContent = Math.round(start+(target-start)*e);
    if(prog<1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* ── Toast ── */
const tc = document.getElementById('toasts');
function toast(msg, type=''){
  const el = document.createElement('div');
  el.className = 'toast'+(type?' '+type:'');
  el.textContent = msg;
  tc.appendChild(el);
  const tid = setTimeout(()=>dismiss(el), 3000);
  el.addEventListener('click',()=>{ clearTimeout(tid); dismiss(el); });
}
function dismiss(el){
  el.classList.add('out');
  el.addEventListener('animationend',()=>el.remove(),{once:true});
}
window.toast = toast; // expose for inline handlers

/* ── Init ── */
(()=>{
  goTo('home');
})();



/* ── Backend connect── */




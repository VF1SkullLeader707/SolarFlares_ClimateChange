// Solar Flares — interactions: theme, filters, calculators, AIA theater (incl. 131 Å),
// live GOES loader (targeting #goesImg), lightbox, quiz, copy refs.

(function () {
  /* ================= THEME ================= */
  const btn = document.getElementById('themeToggle');
  const KEY = 'theme:preferDark';
  const stored = localStorage.getItem(KEY);
  const prefersDark = matchMedia('(prefers-color-scheme: dark)').matches;
  let dark = stored ? stored === 'true'
                    : prefersDark || document.documentElement.classList.contains('theme-dark');

  function setThemeLabel() {
    if (btn) {
      btn.textContent = dark ? 'Switch to Light' : 'Switch to Dark';
      btn.setAttribute('aria-pressed', String(dark));
    }
  }
  function applyTheme() {
    document.documentElement.classList.toggle('theme-dark', dark);
    setThemeLabel();
  }
  btn && btn.addEventListener('click', () => {
    dark = !dark; localStorage.setItem(KEY, String(dark)); applyTheme();
  });
  applyTheme();

  /* ================= SMOOTH SCROLL ================= */
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', (e) => {
      const el = document.querySelector(a.getAttribute('href'));
      if (!el) return;
      e.preventDefault();
      el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
    });
  });

  /* ================= FACT FILTERS ================= */
  const chips = [...document.querySelectorAll('.chip')];
  const cards = [...document.querySelectorAll('#factsGrid .card')];
  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      chips.forEach(c => { c.classList.toggle('is-active', c === chip); c.setAttribute('aria-pressed', String(c === chip)); });
      const f = chip.dataset.filter;
      cards.forEach(c => { c.style.display = (f === 'all' || c.dataset.tag === f) ? '' : 'none'; });
    });
  });

  /* ================= FLARE CLASS CALCULATOR ================= */
  const calcForm = document.getElementById('calcForm');
  const fluxInput = document.getElementById('flux');
  const calcOut = document.getElementById('calcOut');

  function parseFlux(t){ t = String(t).trim().replace(/,/g,''); const v = Number(t); return Number.isFinite(v) ? v : NaN; }
  function classify(f){
    if (f < 1e-7) return { cls:'A', level:(f/1e-8).toFixed(1) };
    if (f < 1e-6) return { cls:'B', level:(f/1e-7).toFixed(1) };
    if (f < 1e-5) return { cls:'C', level:(f/1e-6).toFixed(1) };
    if (f < 1e-4) return { cls:'M', level:(f/1e-5).toFixed(1) };
    return { cls:'X', level:(f/1e-4).toFixed(1) };
  }
  function fmt(f){ const e=Math.floor(Math.log10(f)); const m=f/10**e; const mant=(m>=10?(m/10).toFixed(1):m.toFixed(1)); const exp=(m>=10?e+1:e); return `${mant}e${exp}`; }

  if (calcForm){
    calcForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = parseFlux(fluxInput.value);
      if (!Number.isFinite(f) || f<=0) { calcOut.textContent = 'Enter a positive number like 3.2e-5 (≈ M3.2).'; return; }
      const {cls, level} = classify(f);
      calcOut.textContent = `Result: ${cls}${level}  •  Flux: ${fmt(f)} W/m²`;
    });
    document.querySelectorAll('.chip.ex').forEach(b => b.addEventListener('click', () => {
      fluxInput.value = b.dataset.val || ''; calcForm.dispatchEvent(new Event('submit', {cancelable:true}));
    }));
  }

  /* ================= CME ESTIMATOR ================= */
  const cmeForm = document.getElementById('cmeForm');
  const cmeSpeed = document.getElementById('cmeSpeed');
  const cmeOut = document.getElementById('cmeOut');
  if (cmeForm){
    const AU_KM = 149597870; // 1 AU in km
    cmeForm.addEventListener('submit', (e)=>{
      e.preventDefault();
      const v = Number(cmeSpeed.value);
      if (!Number.isFinite(v) || v <= 0){ cmeOut.textContent = 'Enter a speed like 1000 km/s.'; return; }
      const hours = AU_KM / v / 3600;
      const min = Math.max(14, hours*0.85); // illustrative window
      const max = Math.min(96, hours*1.15);
      cmeOut.textContent = `Estimated arrival: ${hours.toFixed(1)} h (≈ ${min.toFixed(0)}–${max.toFixed(0)} h)`;
    });
    document.querySelectorAll('.chip.cme').forEach(b => b.addEventListener('click', ()=>{
      cmeSpeed.value = b.dataset.val || '';
      cmeForm.dispatchEvent(new Event('submit', {cancelable:true}));
    }));
  }

  /* ================= IMAGE HELPERS ================= */
  function preload(url){
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(url);
      img.onerror = reject;
      img.crossOrigin = 'anonymous';
      img.referrerPolicy = 'no-referrer';
      img.src = url;
    });
  }
  async function firstWorking(urls){
    for (const u of urls){ try { await preload(u); return u; } catch {} }
    return null;
  }

  /* ================= AIA THEATER (incl. 131 Å) ================= */
  (function () {
    const img = document.getElementById('aiaView');
    const cap = document.getElementById('aiaCaption');
    const tabs = [...document.querySelectorAll('#aiaTheater .tab')];
    if (!img || !cap || !tabs.length) return;

    const info = {
      '0171': { local:'assets/aia/aia_0171.jpg', remote:'https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_0171.jpg', caption:'AIA 171 Å: quiet corona & coronal loops (≈0.6 MK).' },
      '0193': { local:'assets/aia/aia_0193.jpg', remote:'https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_0193.jpg', caption:'AIA 193 Å: hotter corona & coronal holes (≈1.2 MK; Fe XII).' },
      '0211': { local:'assets/aia/aia_0211.jpg', remote:'https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_0211.jpg', caption:'AIA 211 Å: active-region corona (≈2 MK; Fe XIV).' },
      '0304': { local:'assets/aia/aia_0304.jpg', remote:'https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_0304.jpg', caption:'AIA 304 Å: chromosphere/transition region (He II).' },
      '0131': { local:'assets/aia/aia_0131.jpg', remote:'https://sdo.gsfc.nasa.gov/assets/img/latest/latest_1024_0131.jpg', caption:'AIA 131 Å: very hot flare plasma (~10 MK) & some cooler structures.' }
    };

    function swapTo(w){
      const meta = info[w]; if (!meta) return;
      img.onerror = () => { img.onerror = null; img.src = meta.remote; };
      img.src = meta.local;
      img.alt = `SDO/AIA ${w.replace(/^0/,'')} Å image of the Sun.`;
      cap.textContent = meta.caption;

      tabs.forEach(t => t.classList.toggle('is-active', t.dataset.wave === w));
      tabs.forEach(t => t.setAttribute('aria-selected', String(t.dataset.wave === w)));
    }

    tabs.forEach(t => t.addEventListener('click', () => swapTo(t.dataset.wave)));

    document.getElementById('aiaTheater')
      .addEventListener('keydown', (e) => {
        if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
        e.preventDefault();
        const i = tabs.findIndex(t => t.classList.contains('is-active'));
        const next = (i + (e.key==='ArrowRight'?1:-1) + tabs.length) % tabs.length;
        tabs[next].focus(); swapTo(tabs[next].dataset.wave);
      });

    // Lightbox open on image click / Enter / Space
    const dialog = document.getElementById('lightbox');
    const lbImg  = document.getElementById('lbImg');
    const lbCap  = document.getElementById('lbCap');
    function openLightbox(){
      if (!dialog || !lbImg) return;
      lbImg.src = img.src; lbImg.alt = img.alt || '';
      if (lbCap) lbCap.textContent = img.dataset.caption || cap.textContent || '';
      if (!dialog.open) dialog.showModal();
    }
    img.addEventListener('click', openLightbox);
    img.addEventListener('keydown', (e)=>{ if (e.key==='Enter'||e.key===' '){ e.preventDefault(); openLightbox(); } });

    swapTo('0171'); // default
  })();

  /* ================= NOAA GOES X-RAY PLOT (targets #goesImg) ================= */
  (async function loadGOES(){
    const img = document.getElementById('goesImg');
    if (!img) return;

    const working = await firstWorking([
      'https://services.swpc.noaa.gov/images/goes-xray-flux-primary.png',
      'https://services.swpc.noaa.gov/images/solar-goes-xrays.png',
      'https://www.swpc.noaa.gov/sites/default/files/styles/large/public/forecast/GOES_Xray.png',
      './assets/goes-xray-fallback.png'
    ]);

    if (working) {
      img.src = working;
    } else {
      img.style.display = 'none';
      const fig = img.closest('figure');
      const cap = fig?.querySelector('figcaption') || (fig && fig.appendChild(document.createElement('figcaption')));
      if (cap){
        cap.append(' — ');
        const a = document.createElement('a');
        a.href = 'https://www.swpc.noaa.gov/products/goes-x-ray-flux';
        a.target = '_blank'; a.rel = 'noreferrer';
        a.textContent = 'Open live at SWPC';
        cap.append(a);
      }
    }
  })();

  /* ================= LIGHTBOX ================= */
  const dialog = document.getElementById('lightbox');
  const lbImg  = document.getElementById('lbImg');
  const lbCap  = document.getElementById('lbCap');
  const lbClose= document.getElementById('lbClose');
  const lbPrev = document.getElementById('lbPrev');
  const lbNext = document.getElementById('lbNext');
  const galleryImgs = [...document.querySelectorAll('.gallery img, #aiaView')]; // (AIA image still lightboxable)
  let idx = 0;

  function openAt(i){
    idx = (i + galleryImgs.length) % galleryImgs.length;
    const el = galleryImgs[idx];
    lbImg.src = el.src;
    lbImg.alt = el.alt || '';
    lbCap.textContent = el.dataset.caption || '';
    if (!dialog.open) dialog.showModal();
  }
  function closeLB(){ if (dialog.open) dialog.close(); }
  function next(){ openAt(idx + 1); }
  function prev(){ openAt(idx - 1); }

  galleryImgs.forEach((img, i) => img.addEventListener('click', () => openAt(i)));
  lbClose && lbClose.addEventListener('click', closeLB);
  lbNext  && lbNext.addEventListener('click', next);
  lbPrev  && lbPrev.addEventListener('click', prev);
  dialog  && dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeLB();
    if (e.key === 'ArrowRight') next();
    if (e.key === 'ArrowLeft') prev();
  });

  /* ================= QUIZ ================= */
  const quizForm = document.getElementById('quizForm');
  const quizOut  = document.getElementById('quizOut');
  if (quizForm){
    quizForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(quizForm);
      let s = 0; if (fd.get('q1')==='X') s++; if (fd.get('q2')==='8m') s++; if (fd.get('q3')==='cme') s++;
      quizOut.innerHTML = `Score: ${s}/3<br>
        Explanations: 1) X1 > M5; 2) Flare light reaches Earth in ~8 minutes; 3) Auroras mainly come from CME particles.`;
    });
  }

  /* ================= COPY REFERENCES ================= */
  const copyBtn  = document.getElementById('copyRefs');
  const refsList = document.getElementById('refsList');
  const toast    = document.getElementById('copyToast');
  if (copyBtn && refsList){
    copyBtn.addEventListener('click', async () => {
      const text = [...refsList.querySelectorAll('li')].map(li => li.textContent.trim()).join('\n');
      try {
        await navigator.clipboard.writeText(text);
        if (toast) { toast.hidden = false; toast.textContent = 'Copied!'; setTimeout(() => toast.hidden = true, 1200); }
      } catch {
        if (toast) { toast.hidden = false; toast.textContent = 'Copy failed'; setTimeout(() => toast.hidden = true, 1200); }
      }
    });
  }
})();

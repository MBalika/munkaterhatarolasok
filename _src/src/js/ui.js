// Oldalkeret: téma, navigáció, szintléc, videók, galéria, YouTube, fülek, kvíz, igaz/hamis
import { $, $$, h, fmt, clamp, fireTheme, EN } from './core.js';
import { VIDEOS, XVIDEOS, VGROUPS, YT, YT_GROUPS, CHAPTERS, NAVGROUPS, MAXDEPTH } from './data.js';

/* ---------------------------------------------------------------- téma */
function initTheme() {
  const root = document.documentElement;
  try { const t = localStorage.getItem('mt-theme'); if (t === 'dark' || t === 'light') root.dataset.theme = t; } catch (e) {}
  const btn = $('#themeBtn');
  if (!btn) return;
  const paint = () => {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    btn.innerHTML = dark
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M4.6 4.6l1.6 1.6M17.8 17.8l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.6 19.4l1.6-1.6M17.8 6.2l1.6-1.6"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/></svg>';
    btn.setAttribute('aria-label', dark ? 'Világos téma' : 'Sötét téma');
  };
  btn.addEventListener('click', () => {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem('mt-theme', root.dataset.theme); } catch (e) {}
    paint(); fireTheme();
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', paint);
  paint();
}

/* ---------------------------------------------------------------- navigáció + szintléc */
function initNav() {
  const chs = CHAPTERS.map((c) => ({ ...c, el: document.getElementById(c.id) })).filter((c) => c.el);
  // felső menü
  const topnav = $('#topnav');
  const sheetList = $('#navsheetList');
  // fejezetsáv: csoportfelirat (színcsoport) + alatta a fejezetek (sorszám + rövid név); a kész és az aktuális fejezet jelölve
  let g = null, row = null, srow = null;
  for (const c of chs) {
    if (c.id === 'bevezeto') continue;
    if (c.ng !== g) {
      g = c.ng;
      const [cap, cls] = NAVGROUPS[g], same = chs.filter((x) => x.ng === g), span = same.length > 1 ? `${same[0].n}–${same[same.length - 1].n}` : c.n;
      row = h('div', { class: 'tn-row' });
      topnav?.append(h('div', { class: 'tn-g ' + cls, role: 'group', 'aria-label': cap }, h('span', { class: 'tn-cap' }, cap), row));
      srow = h('div', { class: 'np-row' });
      sheetList?.append(h('div', { class: 'np-g ' + cls }, h('div', { class: 'np-cap' }, h('b', {}, cap), h('i', {}, span)), srow));
    }
    row.append(h('a', { href: '#' + c.id, 'data-ch': c.id, title: `${c.n} · ${c.t}` }, h('i', {}, c.n), h('span', {}, c.nav)));
    srow.append(h('a', { href: '#' + c.id, 'data-ch': c.id }, h('em', {}, c.n), h('span', {}, h('b', {}, c.t))));
  }
  const sheet = $('#navsheet');
  $('#menuBtn')?.addEventListener('click', () => { sheet.hidden = false; });
  sheet?.addEventListener('click', (e) => { if (e.target === sheet || e.target.closest('a') || e.target.closest('.x')) sheet.hidden = true; });

  // szintléc
  const rail = $('#rail');
  const items = $('#railItems'), ticks = $('#railTicks'), marker = $('#railMarker');
  const pos = (d) => (d / MAXDEPTH) * 100;
  if (rail) {
    for (let d = 0; d <= MAXDEPTH; d += 5) ticks.append(h('span', { style: { top: pos(d) + '%' } }, d === 0 ? '±0' : '−' + d));
    for (const c of chs) items.append(h('a', { class: 'rail-item', href: '#' + c.id, 'data-ch': c.id, style: { top: pos(c.d) + '%' } }, c.t));
    const wl = h('div', { class: 'rail-water', style: { top: pos(8.2) + '%' } });
    $('.rail-in', rail).append(wl);
    const setStep = () => rail.style.setProperty('--rail-step', (rail.clientHeight / MAXDEPTH) + 'px');
    setStep(); addEventListener('resize', setStep);
  }
  const ro = $('#depthVal');
  let cur = null;
  const upd = () => {
    const y = scrollY + innerHeight * 0.32 * Math.min(1, scrollY / 300);
    let i = 0;
    for (let k = 0; k < chs.length; k++) if (chs[k].el.offsetTop <= y) i = k;
    const a = chs[i], b = chs[i + 1];
    let d = a.d;
    if (b) { const t = clamp((y - a.el.offsetTop) / Math.max(1, b.el.offsetTop - a.el.offsetTop), 0, 1); d = a.d + (b.d - a.d) * t; }
    else d = Math.min(MAXDEPTH, a.d + clamp((y - a.el.offsetTop) / Math.max(1, a.el.offsetHeight), 0, 1) * (MAXDEPTH - a.d));
    if (marker) marker.style.top = pos(d) + '%';
    if (rail) rail.classList.toggle('show', scrollY > (document.getElementById('bevezeto')?.offsetHeight || 400) - 160);
    if (ro) ro.textContent = d < 0.05 || scrollY < 20 ? '±0,0' : '−' + fmt(d, 1);
    if (cur !== a.id) {
      cur = a.id;
      $$('[data-ch]').forEach((el) => { const k = chs.findIndex((c) => c.id === el.dataset.ch); el.classList.toggle('on', el.dataset.ch === cur); el.classList.toggle('done', k >= 0 && k < i); });
      if (rail) rail.style.setProperty('--grp', `var(--g${a.grp || 1})`);
    }
  };
  addEventListener('scroll', upd, { passive: true });
  addEventListener('resize', upd);
  upd();
}

/* ---------------------------------------------------------------- videók */
const VMAP = Object.fromEntries([...VIDEOS, ...XVIDEOS].map((v) => [v.n, v]));
// a videók és indexképek verziója – a build.py a video/ és img/thumb/ fájlok tartalmából számolja, így új videó után a böngésző nem a régit mutatja
const VID_V = '__VID_V__';
const thumb = (n) => h('div', { class: 'vthumb' }, h('img', { src: `img/thumb/${EN ? 'en/' : ''}${VMAP[n]?.thumb || n}.jpg?v=${VID_V}`, alt: '', loading: 'lazy', decoding: 'async' }), h('span', { class: 'vplay' }), h('span', { class: 'vdur' }, VMAP[n]?.d || ''));
let order = VIDEOS.map((v) => v.n), curIdx = 0;
function openVideo(n) {
  const v = VMAP[n]; if (!v) return;
  curIdx = order.indexOf(n);
  const m = $('#vmodal');
  $('#vmTitle', m).textContent = v.src ? `${v.app} · ${v.t}` : `${v.n} · ${v.t}`;
  const fr = $('#vmFrame', m);
  fr.src = v.src ? `${v.src}video/${EN ? 'en/' : ''}${n}.html#autoplay` : `video/${EN ? 'en/' : ''}${n}.html?v=${VID_V}#autoplay`;
  $('#vmInfo', m).textContent = `${v.d} · zene: ${v.g}`;
  m.hidden = false;
  document.body.style.overflow = 'hidden';
  setTimeout(() => fr.focus(), 300);
}
function closeVideo() {
  const m = $('#vmodal'); if (!m || m.hidden) return;
  $('#vmFrame', m).src = 'about:blank';
  m.hidden = true;
  document.body.style.overflow = '';
}
function initVideos() {
  $$('.vcard[data-video]').forEach((b) => {
    const v = VMAP[b.dataset.video]; if (!v) return;
    b.classList.add('grp' + v.grp);
    b.append(thumb(v.n), h('div', { class: 'vmeta' }, h('div', { class: 'vk' }, v.src ? `Animációs videó · ${v.app}` : `Animációs videó · ${v.n}`), h('b', {}, v.t), ...(b.hasAttribute('data-nosub') ? [] : [h('span', {}, v.s)])));
    b.addEventListener('click', () => openVideo(v.n));
    b.setAttribute('aria-label', `Videó lejátszása: ${v.t}`);
  });
  const lib = $('#vlib');
  if (lib) {
    for (const g of VGROUPS) {
      lib.append(h('div', { class: 'vgroup grp' + g.grp }, g.t));
      const grid = h('div', { class: 'vgrid' });
      for (const n of g.ids) {
        const v = VMAP[n];
        grid.append(h('button', { class: 'vtile grp' + v.grp, type: 'button', onclick: () => openVideo(n), 'aria-label': 'Videó: ' + v.t }, thumb(n), h('span', { class: 'vk' }, `${n} · ${v.g}`), h('b', {}, v.t), h('span', { class: 'small muted', style: { padding: '0 4px' } }, v.s)));
      }
      lib.append(grid);
    }
  }
  const m = $('#vmodal');
  m?.addEventListener('click', (e) => { if (e.target === m) closeVideo(); });
  $('#vmClose')?.addEventListener('click', closeVideo);
  $('#vmPrev')?.addEventListener('click', () => openVideo(order[(curIdx - 1 + order.length) % order.length]));
  $('#vmNext')?.addEventListener('click', () => openVideo(order[(curIdx + 1) % order.length]));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeVideo(); closeYT(); closeLightbox(); } });
  addEventListener('message', (e) => { if (e.data && e.data.type === 'mt-video-close') closeVideo(); });
}

/* ---------------------------------------------------------------- galéria + nagyítás */
function closeLightbox() { const lb = $('#lightbox'); if (lb && !lb.hidden) { lb.hidden = true; document.body.style.overflow = ''; } }
function initGallery() {
  const lb = $('#lightbox');
  document.addEventListener('click', (e) => {
    const f = e.target.closest('.gal figure, figure.zoom');
    if (!f) return;
    const img = $('img', f); if (!img) return;
    $('img', lb).src = img.currentSrc || img.src;
    $('img', lb).alt = img.alt;
    $('p', lb).textContent = $('figcaption', f)?.textContent || img.alt || '';
    lb.hidden = false; document.body.style.overflow = 'hidden';
  });
  lb?.addEventListener('click', closeLightbox);
}

/* ---------------------------------------------------------------- BME YouTube-kártyák („Így néz ki a valóságban”) */
const ytImg = (id, f) => `img/yt/${id}/${f}?v=${VID_V}`;
const ytCh = (y) => y.ch || 'BME Építőmérnöki Kar';   // csatorna (az angol oldalon az angol változatoknál Geotech Project)
const ytNote = (y) => (y.note ? ` · ${y.note}` : '');
const ytWatch = (id, t = 0) => `https://www.youtube.com/watch?v=${id}` + (YT[id]?.list ? `&list=${YT[id].list}` : '') + (t ? `&t=${t}s` : '');
function openYT(id, t = 0) {
  const y = YT[id]; if (!y) return;
  const m = $('#ytmodal'); if (!m) { window.open(ytWatch(id, t), '_blank', 'noopener'); return; }
  $('#ytTitle', m).textContent = y.title;
  $('#ytFrame', m).src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0` + (t ? `&start=${t}` : '');
  $('#ytOpen', m).href = ytWatch(id, t);
  $('#ytInfo', m).textContent = `${ytCh(y)} · ${y.dur}` + (y.playlist ? ` · ${y.playlist} lejátszási lista` : '') + ytNote(y);
  m.hidden = false; document.body.style.overflow = 'hidden';
  setTimeout(() => $('#ytClose', m)?.focus(), 200);
}
function closeYT() { const m = $('#ytmodal'); if (!m || m.hidden) return; $('#ytFrame', m).src = 'about:blank'; m.hidden = true; document.body.style.overflow = ''; }
/** Nagy kártya: <div data-ytc="ID"></div> (opcionális data-kick, data-caps="a|b|c|d") */
export function ytCard(el, id) {
  const y = YT[id]; if (!y) { console.warn('Nincs ilyen YouTube-videó:', id); return; }
  const caps = el.dataset.caps ? el.dataset.caps.split('|') : y.caps;
  el.classList.add('ytc'); el.innerHTML = '';
  const go = () => openYT(id);
  const board = h('div', { class: 'ytc-board' },
    ...[1, 2, 3, 4].map((k) => h('figure', { class: 'ytc-pol p' + k, onclick: go }, h('img', { src: ytImg(id, `p${k}.jpg`), alt: caps[k - 1] || '', loading: 'lazy', decoding: 'async' }), h('figcaption', {}, caps[k - 1] || ''))),
    h('button', { class: 'ytc-main', type: 'button', onclick: go, 'aria-label': 'Videó lejátszása: ' + y.title }, h('img', { src: ytImg(id, 't.jpg'), alt: '', loading: 'lazy', decoding: 'async' }), h('span', { class: 'ytc-yt' })));
  const url = `https://youtu.be/${id}`;
  el.append(
    h('div', { class: 'ytc-head' }, h('div', { class: 'ytc-kick' }, el.dataset.kick || y.kick), h('div', { class: 'ytc-title' }, 'Így néz ki a valóságban')),
    h('div', { class: 'ytc-qr' }, h('img', { src: ytImg(id, 'qr.png'), alt: 'QR-kód: ' + url, loading: 'lazy' })),
    board,
    h('div', { class: 'ytc-bar' }, h('span', { class: 'ytc-logo', 'aria-hidden': 'true' }),
      h('div', {}, h('b', {}, y.title), h('small', {}, `${ytCh(y)} · YouTube` + (y.playlist ? ` · ${y.playlist} lejátszási lista` : '') + ` · ${y.dur}` + ytNote(y))),
      h('a', { class: 'ytc-link', href: ytWatch(id), target: '_blank', rel: 'noopener' }, h('span', { class: 'u' }, `youtu.be/${id}`), h('span', { class: 'h' }, '▶ kattints a képre, vagy nyisd meg a YouTube-on ↗'))));
}
/** Kis kártya: <button data-ytm="ID"></button> (opcionális data-t: kezdés másodpercben, data-note: rövid megjegyzés) */
export function ytMini(el, id) {
  const y = YT[id]; if (!y) { console.warn('Nincs ilyen YouTube-videó:', id); return; }
  el.classList.add('ytm'); el.innerHTML = ''; el.type = 'button';
  el.append(h('div', { class: 'th' }, h('img', { src: ytImg(id, 't.jpg'), alt: '', loading: 'lazy' }), h('span', { class: 'ytc-yt' }), h('span', { class: 'd' }, y.dur)),
    h('div', { class: 'strip' }, ...[1, 2, 3, 4].map((k) => h('img', { src: ytImg(id, `p${k}.jpg`), alt: '', loading: 'lazy' }))),
    h('div', { class: 'm' }, h('small', {}, `${ytCh(y)} · YouTube`), h('b', {}, y.tech), el.dataset.note ? h('span', {}, el.dataset.note) : null));
  const t0 = +el.dataset.t || 0;
  el.addEventListener('click', () => openYT(id, t0));
  el.setAttribute('aria-label', 'YouTube-videó: ' + y.title);
}
function initYT() {
  $$('[data-ytc]').forEach((el) => ytCard(el, el.dataset.ytc));
  $$('[data-ytm]').forEach((el) => ytMini(el, el.dataset.ytm));
  const lib = $('#ytlib');
  if (lib) for (const g of YT_GROUPS) {
    lib.append(h('div', { class: 'vgroup grp' + g.grp }, g.t));
    const grid = h('div', { class: 'ytgrid' });
    for (const id of g.ids) { const b = h('button', {}); ytMini(b, id); grid.append(b); }
    lib.append(grid);
  }
  const m = $('#ytmodal');
  m?.addEventListener('click', (e) => { if (e.target === m) closeYT(); });
  $('#ytClose')?.addEventListener('click', closeYT);
}

/* ---------------------------------------------------------------- fülek */
function initTabs() {
  $$('[data-tabs]').forEach((box) => {
    const btns = $$(':scope > .tabs-b button', box);
    const panels = $$(':scope > [data-panel]', box);
    const show = (k) => {
      btns.forEach((b) => b.classList.toggle('on', b.dataset.tab === k));
      panels.forEach((p) => { p.hidden = p.dataset.panel !== k; });
      // a rejtett panelben lévő widgetek indítása
      window.dispatchEvent(new Event('resize'));
    };
    btns.forEach((b) => b.addEventListener('click', () => show(b.dataset.tab)));
    show(btns[0]?.dataset.tab);
  });
}

/* ---------------------------------------------------------------- kvíz */
const QUIZ = new Map();
/**
 * defineQuiz('ducolas', 'Kvíz – dúcolás', [{q:'Kérdés?', a:['A','B','C'], c:1, e:'Magyarázat'}])
 * A HTML-ben: <div class="quiz" data-quiz="ducolas"></div>
 */
export function defineQuiz(key, title, qs) { QUIZ.set(key, { title, qs }); }
function shuffleOpts(q) {
  const idx = q.a.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  if (q.fixed) return { ...q };
  return { ...q, a: idx.map((i) => q.a[i]), c: idx.indexOf(q.c) };
}
function initQuiz() {
  $$('.quiz[data-quiz]').forEach((box) => {
    const def = QUIZ.get(box.dataset.quiz); if (!def) { console.warn('Nincs kvíz:', box.dataset.quiz); return; }
    let qs, i, res;
    const head = h('div', { class: 'quiz-head' }, h('b', {}, def.title), h('span', {}));
    const body = h('div', { class: 'quiz-body' });
    box.append(head, body);
    const start = () => { qs = def.qs.map(shuffleOpts); i = 0; res = qs.map(() => null); render(); };
    const render = () => {
      body.innerHTML = '';
      $('span', head).textContent = `${res.filter((r) => r === true).length} / ${qs.length}`;
      if (i >= qs.length) {
        const ok = res.filter(Boolean).length;
        const msg = ok === qs.length ? 'Hibátlan! Mehetsz tovább a következő szintre.' : ok >= qs.length * 0.7 ? 'Szép eredmény – a hibásakat érdemes még egyszer átnézni.' : 'Érdemes a fejezetet (és a videót) még egyszer átnézni.';
        body.append(h('div', { class: 'q-res' }, h('b', {}, `${ok} / ${qs.length}`), h('p', {}, msg), h('button', { class: 'btn btn-line', type: 'button', onclick: start }, 'Újra')));
        return;
      }
      const q = qs[i];
      const exp = h('div', { class: 'q-exp', hidden: true });
      const next = h('button', { class: 'btn btn-line btn-sm', type: 'button', disabled: true, onclick: () => { i++; render(); } }, i === qs.length - 1 ? 'Eredmény' : 'Következő →');
      const opts = h('div', { class: 'q-opts' });
      q.a.forEach((t, k) => {
        const b = h('button', { type: 'button' }, h('i', {}, 'ABCDE'[k]), h('span', { html: t }));
        b.addEventListener('click', () => {
          if (res[i] !== null) return;
          res[i] = k === q.c;
          $$('button', opts).forEach((x, kk) => { x.disabled = true; if (kk === q.c) x.classList.add('right'); });
          if (k !== q.c) b.classList.add('wrong');
          exp.hidden = false; exp.innerHTML = (res[i] ? '<b>Helyes.</b> ' : '<b>Nem egészen.</b> ') + (q.e || '');
          next.disabled = false;
          $('span', head).textContent = `${res.filter((r) => r === true).length} / ${qs.length}`;
          dots();
        });
        opts.append(b);
      });
      const dotBox = h('div', { class: 'q-dots' });
      const dots = () => { dotBox.innerHTML = ''; res.forEach((r, k) => dotBox.append(h('i', { class: (r === true ? 'ok' : r === false ? 'bad' : '') + (k === i ? ' cur' : '') }))); };
      dots();
      body.append(h('div', { class: 'q-n' }, `${i + 1}. kérdés / ${qs.length}`), h('div', { class: 'q-t', html: q.q }), opts, exp, h('div', { class: 'q-nav' }, dotBox, next));
    };
    start();
  });
}

/* ---------------------------------------------------------------- igaz/hamis */
let TF = [];
/** defineTF([{s:'Állítás', v:true, e:'Magyarázat'}]) – a HTML-ben: <div id="tf"></div> */
export function defineTF(list) { TF = list; }
function initTF() {
  const box = $('#tf'); if (!box || !TF.length) return;
  const items = h('div', { class: 'tf' });
  const score = h('div', { class: 'tf-score' });
  let ans = TF.map(() => null);
  const upd = () => {
    const done = ans.filter((a) => a !== null).length, ok = ans.filter((a) => a === true).length;
    score.innerHTML = `<span>Megválaszolva: <b>${done}/${TF.length}</b></span><span>Helyes: <b>${ok}</b></span>` + (done === TF.length ? `<span>${ok >= TF.length * 0.9 ? 'Kiváló!' : ok >= TF.length * 0.7 ? 'Jó eredmény!' : 'Érdemes ismételni.'}</span>` : '');
    const rb = h('button', { type: 'button', onclick: reset }, 'Újrakezdés');
    score.append(rb);
  };
  const reset = () => { ans = TF.map(() => null); build(); upd(); };
  const build = () => {
    items.innerHTML = '';
    TF.forEach((it, k) => {
      const e = h('div', { class: 'e', hidden: true, html: it.e || '' });
      const row = h('div', { class: 'tf-item' });
      const bt = h('button', { type: 'button' }, 'Igaz'), bf = h('button', { type: 'button' }, 'Hamis');
      const pick = (val, b) => {
        if (ans[k] !== null) return;
        ans[k] = val === it.v;
        b.classList.add('sel', ans[k] ? 'right' : 'wrong');
        bt.disabled = bf.disabled = true;
        row.classList.add(ans[k] ? 'ok' : 'bad');
        e.hidden = false; e.innerHTML = `<b>${it.v ? 'Igaz.' : 'Hamis.'}</b> ` + (it.e || '');
        upd();
      };
      bt.addEventListener('click', () => pick(true, bt)); bf.addEventListener('click', () => pick(false, bf));
      row.append(h('span', { class: 'n' }, String(k + 1).padStart(2, '0')), h('span', { class: 's', html: it.s }), h('span', { class: 'tf-btns' }, bt, bf), e);
      items.append(row);
    });
  };
  build(); upd();
  box.append(items, score);
}

/* ---------------------------------------------------------------- megjelenés görgetéskor */
function initReveal() {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));
}

export function initUI() {
  initTheme(); initLang(); initNav(); initVideos(); initGallery(); initYT(); initTabs(); initQuiz(); initTF(); initReveal(); initHashSettle(); initAnchorJump();
}

// #horgonnyal (pl. a társ-tananyagokból) érkezve a lusta widgetek és képek a cél fölött még megnövelik az oldal
// magasságát: ~4 s-ig a célhoz igazítunk, amíg a látogató maga nem görget
function initHashSettle() {
  const id = decodeURIComponent(location.hash.slice(1)); const el = id && document.getElementById(id); if (!el) return;
  try { if (sessionStorage.getItem('alap-pos')) return; } catch (e) { }
  if (window.__keepPos && window.__keepPos.restoring) return;   // frissítés: a keep-pos a mentett helyre áll vissza
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const hh = () => { const tb = $('.topbar'); return tb ? tb.offsetHeight : 0; };
  const t0 = performance.now(); let done = false;
  const stop = () => { done = true; ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((ev) => removeEventListener(ev, stop)); };
  ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach((ev) => addEventListener(ev, stop, { passive: true }));
  const tick = () => {
    if (done) return;
    const y = Math.max(0, el.getBoundingClientRect().top + scrollY - hh() - 10);
    if (Math.abs(scrollY - y) > 1.5) scrollTo({ top: y, behavior: 'instant' });
    if (performance.now() - t0 < 4000) requestAnimationFrame(tick); else stop();
  };
  requestAnimationFrame(tick);
}

// belső #horgony-linkek (technológia-csempék, kereszthivatkozások, menü): a cél fölötti lusta ábrák a sima görgetés
// közben még megnőnek, ezért a böngésző a cél fölött áll meg. Azonnal a célhoz ugrunk, és amíg a hely nem állandó
// (legalább 1,2 s, legfeljebb 3,5 s), utánaigazítunk; a látogató saját görgetése leállítja.
function initAnchorJump() {
  const hh = () => { const tb = $('.topbar'); return tb ? tb.offsetHeight : 0; };
  const EV = ['wheel', 'touchstart', 'keydown', 'mousedown'];
  let run = 0;
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    const id = decodeURIComponent(a.getAttribute('href').slice(1)); const el = id && document.getElementById(id); if (!el) return;
    e.preventDefault();
    try { if (location.hash !== '#' + id) history.pushState(null, '', '#' + id); } catch (er) { }
    const my = ++run, t0 = performance.now(), gap = el.classList.contains('ch') ? 10 : 14;
    let still = 0;
    const stop = () => { if (my === run) run++; EV.forEach((ev) => removeEventListener(ev, stop, true)); };
    setTimeout(() => EV.forEach((ev) => addEventListener(ev, stop, { passive: true, capture: true })), 0);
    const tick = () => {
      if (my !== run) return;
      const y = Math.max(0, Math.round(el.getBoundingClientRect().top + scrollY - hh() - gap));
      if (Math.abs(scrollY - y) > 1) { scrollTo({ top: y, behavior: 'instant' }); still = 0; } else still++;
      const dt = performance.now() - t0;
      if (dt < 3500 && (dt < 1200 || still < 40)) requestAnimationFrame(tick); else stop();
    };
    tick();
  });
}

// nyelvváltó: a választás megmarad (alap-lang), a másik nyelvű oldal ugyanott nyílik meg (alap-pos)
function initLang() {
  const sw = $('#langSw'), KEY = 'alap-pos'; const hh = () => { const tb = $('.topbar'); return tb ? tb.offsetHeight : 0; };
  if (sw) sw.addEventListener('click', () => {
    try { localStorage.setItem('alap-lang', EN ? 'hu' : 'en'); } catch (e) { }
    const H0 = hh(); let best = null; document.querySelectorAll('main [id]').forEach((n) => { if (n.closest('svg')) return; const r = n.getBoundingClientRect(); if (r.height && r.top <= H0 + 1 && r.bottom > H0) best = n; });
    try { sessionStorage.setItem(KEY, JSON.stringify({ id: best ? best.id : '', off: best ? H0 - best.getBoundingClientRect().top : 0, y: scrollY, t: Date.now() })); } catch (e) { }
    sw.setAttribute('href', (EN ? './' : 'en') + (best ? '#' + best.id : ''));
  });
  let p = null; try { p = JSON.parse(sessionStorage.getItem(KEY) || 'null'); sessionStorage.removeItem(KEY); } catch (e) { }
  if (p && Date.now() - p.t < 20000) { if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    const go = () => { const n = p.id && document.getElementById(p.id); const y = n ? n.getBoundingClientRect().top + scrollY - hh() + p.off : p.y; scrollTo({ top: Math.max(0, y), behavior: 'instant' }); };
    requestAnimationFrame(go); addEventListener('load', () => { go(); setTimeout(go, 600); }, { once: true }); }
}

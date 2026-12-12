/*! Mi Universo · módulo Momentos (vivencias, viajes y recuerdos en uno)
 *  Autónomo, sin dependencias. Uso:
 *    MiUniversoMomentos.mount(contenedor, { storage, onChange, showTitle })
 *  API: mount(), stats(year), getData(), setData(data)
 *  Datos: { momentos: [...], meta: {} }
 *  Momento: { id, titulo, fecha:'YYYY-MM-DD'|'YYYY-MM', lugar, conQuien, tipo, sentimiento, fotos:[{src}],
 *             frase, paraSiempre:bool, creado }
 *  storage: { load(): Promise<data>, save(data): Promise<void> }  (por defecto IndexedDB)
 */
(function (global) {
  'use strict';

  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var TIPOS = ['Viaje', 'Plan', 'Celebración', 'Naturaleza', 'Familia', 'Primera vez', 'Pequeño momento'];
  var SENTIM = ['Alegría', 'Gratitud', 'Paz', 'Emoción', 'Libertad', 'Amor', 'Risa'];
  var PAPEL = ['#E3C9CB', '#C5C8B0', '#E8D5C4', '#D9CCE6', '#EBDDA9', '#C9D6DD'];
  var CINTAS = ['#D9BFC0', '#A7AA91', '#E3C9B8', '#CDB4DB', '#E2B94F'];
  var CORAZON = '<path d="M12 21 C5 15 2.5 11.5 2.5 8.2 C2.5 5.4 4.6 3.5 7 3.5 C9 3.5 10.9 4.7 12 6.6 C13.1 4.7 15 3.5 17 3.5 C19.4 3.5 21.5 5.4 21.5 8.2 C21.5 11.5 19 15 12 21Z" stroke-linejoin="round"/>';
  var CAMINO = '<svg viewBox="0 0 230 30" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20 C30 4 50 28 80 14 S130 2 150 16 S190 26 206 12" stroke-width="1.8" stroke-dasharray="2 7"/><path d="M214 8 C214 4 220 4 220 8 C220 12 214 17 214 17 C214 17 208 12 208 8 C208 4 214 4 214 8Z" transform="translate(-2 -1)" stroke-width="1.5" fill="currentColor" fill-opacity=".25"/><circle cx="212" cy="8" r="2" fill="currentColor" stroke="none"/></svg>';
  var RAMA = '<svg viewBox="0 0 54 54" fill="none" stroke="#5d4a3f" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 50 C16 36 28 22 44 6"/><path d="M16 40 C8 38 6 30 8 26 C15 27 18 33 16 40Z" fill="currentColor"/><path d="M22 32 C30 32 36 28 38 22 C30 20 24 24 22 32Z" fill="currentColor"/><path d="M28 24 C22 18 22 10 26 6 C32 10 32 18 28 24Z" fill="currentColor"/><path d="M36 14 C44 14 48 10 50 4 C42 4 38 8 36 14Z" fill="currentColor"/></svg>';
  var ICO_CORAZON = '<svg viewBox="0 0 24 24" class="hrt">' + CORAZON + '</svg>';
  var SOL = '<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="32" r="11"/><path d="M32 8 V15 M32 49 V56 M8 32 H15 M49 32 H56 M15 15 L20 20 M44 44 L49 49 M49 15 L44 20 M20 44 L15 49"/></svg>';

  /* ---------- utilidades ---------- */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function uid() { if (global.crypto && crypto.randomUUID) return crypto.randomUUID(); return 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function hash(t) { var h = 0; t = String(t); for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return Math.abs(h); }
  function hoyISO() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function parseFecha(s) { if (!s) return null; var p = String(s).split('-'); return { y: +p[0], m: +p[1] || 0, d: +p[2] || 0 }; }
  function fechaOrden(s) { var f = parseFecha(s); return f ? f.y * 10000 + (f.m || 0) * 100 + (f.d || 0) : 0; }
  function fmtFecha(s) {
    var f = parseFecha(s); if (!f) return '';
    if (f.d) return f.d + ' de ' + MESES[f.m - 1] + ' de ' + f.y;
    if (f.m) return MESES[f.m - 1] + ' de ' + f.y;
    return String(f.y);
  }
  function fmtCorta(s) { var f = parseFecha(s); if (!f) return ''; return f.d ? f.d + ' ' + MESES[f.m - 1].slice(0, 3) : (f.m ? MESES[f.m - 1].slice(0, 3) + ' ' + f.y : String(f.y)); }
  function mesTitulo(k) { var p = k.split('-'); return MESES[+p[1] - 1] + ' de ' + p[0]; }

  /* ---------- almacenamiento ---------- */
  function defaultStorage() {
    var vacio = function () { return { momentos: [], meta: {} }; };
    if (!global.indexedDB) { var mem = vacio(); return { load: function () { return Promise.resolve(mem); }, save: function (d) { mem = d; return Promise.resolve(); } }; }
    function abrir() {
      return new Promise(function (res, rej) {
        var r = indexedDB.open('mu-momentos', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
        r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
      });
    }
    return {
      load: function () { return abrir().then(function (db) { return new Promise(function (res, rej) { var q = db.transaction('kv').objectStore('kv').get('data'); q.onsuccess = function () { res(q.result || vacio()); }; q.onerror = function () { rej(q.error); }; }); }); },
      save: function (data) { return abrir().then(function (db) { return new Promise(function (res, rej) { var tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(data, 'data'); tx.oncomplete = function () { res(); }; tx.onerror = function () { rej(tx.error); }; }); }); }
    };
  }
  function archivoAFoto(file) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var k = Math.min(1, 800 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
        c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        var out = c.toDataURL('image/webp', 0.8); if (out.indexOf('data:image/webp') !== 0) out = c.toDataURL('image/jpeg', 0.82);
        URL.revokeObjectURL(url); res(out);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('No se pudo leer la imagen')); };
      img.src = url;
    });
  }

  /* ---------- estilos ---------- */
  var CSS = [
    '.mo{--m-card:#FFFCF7;--m-soft:#F7F2EA;--m-line:#E8DED0;--m-ink:#766052;--m-ink2:#9a8678;--m-accent:#B9826B;--m-wine:#8E3B46;--m-olive:#6F7D5C;--m-gold:#C9A24D;--m-shadow:0 6px 18px rgba(118,96,82,.14);--m-hand:var(--font-hand,"Caveat","Segoe Script","Bradley Hand",cursive);',
    'font-family:inherit;color:var(--m-ink);position:relative;padding:4px 2px 24px}',
    '@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .mo{--m-card:#3a2f2a;--m-soft:#2f2622;--m-line:#54443b;--m-ink:#EADFD2;--m-ink2:#bfae9f;--m-shadow:0 6px 18px rgba(0,0,0,.35)}}',
    ':root[data-theme="dark"] .mo{--m-card:#3a2f2a;--m-soft:#2f2622;--m-line:#54443b;--m-ink:#EADFD2;--m-ink2:#bfae9f;--m-shadow:0 6px 18px rgba(0,0,0,.35)}',
    '.mo *{box-sizing:border-box}',
    ':where(.mo) button{font:inherit;color:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.mo-hd{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}',
    '.mo-title{font-family:var(--font-serif,"Cormorant Garamond",Georgia,serif);font-weight:500;letter-spacing:.2em;text-transform:uppercase;font-size:1.6rem;margin:0}',
    '.mo-sub{margin:.2rem 0 0;color:var(--m-ink2);font-size:.95rem}',
    '.mo-seg{display:flex;gap:4px;background:var(--m-line);padding:4px;border-radius:999px;margin-bottom:10px}',
    '.mo-seg button{flex:1;border:0;background:transparent;border-radius:999px;padding:8px 4px;font-size:.88rem;white-space:nowrap}',
    '.mo-seg button[aria-pressed="true"]{background:var(--m-card);box-shadow:0 2px 6px rgba(118,96,82,.18);color:var(--m-wine)}',
    '.mo-tipos{display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap}',
    '.mo-tipos button,.mo-chip{border:1px solid var(--m-line);background:var(--m-soft);border-radius:999px;padding:7px 13px;font-size:.84rem}',
    '.mo-tipos button[aria-pressed="true"],.mo-chip[aria-pressed="true"]{background:var(--m-wine);border-color:var(--m-wine);color:#fff}',
    '.mo-empty{background:var(--m-card);border:1.5px dashed var(--m-line);border-radius:20px;padding:26px 16px;text-align:center;color:var(--m-ink2)}',
    '.mo-empty svg{width:56px;height:56px;color:var(--m-accent);opacity:.8;margin-bottom:6px}',
    '.mo-add{position:sticky;bottom:12px;display:block;margin:20px auto 0;border:0;background:var(--m-accent);color:#fff;border-radius:999px;padding:13px 26px;font-weight:600;box-shadow:var(--m-shadow);outline:1.5px dashed rgba(255,255,255,.7);outline-offset:-5px}',
    '.mo-ov{position:fixed;inset:0;background:rgba(60,45,38,.45);display:flex;align-items:flex-end;justify-content:center;z-index:1000;animation:mof .2s ease}',
    '@keyframes mof{from{opacity:0}to{opacity:1}}@keyframes mou{from{transform:translateY(24px);opacity:0}to{transform:none;opacity:1}}',
    '.mo-sheet{background:var(--m-card);color:var(--m-ink);width:100%;max-width:540px;max-height:93vh;overflow:auto;border-radius:24px 24px 0 0;padding:22px 18px calc(22px + env(safe-area-inset-bottom,0px));animation:mou .25s ease}',
    '@media (min-width:640px){.mo-ov{align-items:center}.mo-sheet{border-radius:24px}}',
    '.mo-sheet h3{font-family:var(--font-serif,"Cormorant Garamond",Georgia,serif);letter-spacing:.16em;text-transform:uppercase;font-weight:500;margin:0 0 14px;font-size:1.25rem}',
    '.mo-f{display:flex;flex-direction:column;gap:6px;margin-bottom:14px}',
    '.mo-f>label,.mo-l{font-size:.72rem;letter-spacing:.12em;text-transform:uppercase;color:var(--m-accent)}',
    '.mo input[type=text],.mo select,.mo textarea{font:inherit;color:inherit;background:var(--m-soft);border:1px solid var(--m-line);border-radius:14px;padding:11px 13px;width:100%}',
    '.mo textarea{min-height:76px;resize:vertical}',
    '.mo input:focus,.mo select:focus,.mo textarea:focus{outline:2px solid var(--m-accent);outline-offset:1px}',
    '.mo-row{display:flex;gap:8px;flex-wrap:wrap}.mo-row.fill>*{flex:1;min-width:0}',
    '.mo select[data-d$="-d"]{flex:.8}.mo select[data-d$="-m"]{flex:1.6}.mo select[data-d]{padding-left:10px;padding-right:6px}',
    '.mo-link{background:none;border:0;padding:4px 0;color:var(--m-accent);font-size:.88rem;text-decoration:underline;text-underline-offset:3px}',
    '.mo-actions{display:flex;gap:10px;margin-top:8px}.mo-actions>*{flex:1}',
    '.mo-thumbs{display:flex;gap:8px;flex-wrap:wrap}',
    '.mo-th{position:relative;width:70px;height:88px;border-radius:10px;overflow:hidden;border:1px solid var(--m-line)}',
    '.mo-th img{width:100%;height:100%;object-fit:cover;display:block}',
    '.mo-th button{position:absolute;top:3px;right:3px;width:22px;height:22px;border-radius:50%;border:0;background:rgba(60,45,38,.7);color:#fff;font-size:.8rem;line-height:1;padding:0}',
    '.mo-det h4{font-family:var(--font-serif,"Cormorant Garamond",Georgia,serif);font-size:1.7rem;font-weight:600;margin:4px 0 2px;line-height:1.1}',
    '.mo-meta{color:var(--m-ink2);font-size:.9rem}',
    '.mo-tag{display:inline-block;background:var(--m-soft);border:1px solid var(--m-line);border-radius:999px;padding:3px 11px;font-size:.8rem;margin:2px 4px 2px 0}',
    '.mo-hb{width:46px;height:46px;border-radius:50%;border:1px solid var(--m-line);background:var(--m-soft);display:inline-flex;align-items:center;justify-content:center;vertical-align:middle}',
    '.mo-hb svg{width:24px;height:24px;fill:none;stroke:var(--m-wine);stroke-width:1.6}',
    '.mo-hb[aria-pressed="true"]{background:var(--m-wine);border-color:var(--m-wine)}.mo-hb[aria-pressed="true"] svg{fill:#fff;stroke:#fff}',
    '.mo-err{color:var(--m-wine);font-size:.85rem}',
    '.mo-hd2{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}',
    '.mo-air{height:9px;margin:12px 0 0;border-radius:2px;background:repeating-linear-gradient(-45deg,#C98466 0 12px,#FFFCF7 12px 24px,#A7AA91 24px 36px,#FFFCF7 36px 48px)}',
    '.mo-pm{flex:none;width:58px;height:58px;border-radius:50%;border:2px solid rgba(142,59,70,.6);box-shadow:inset 0 0 0 3px rgba(255,252,247,.0),inset 0 0 0 4px rgba(142,59,70,.28);color:rgba(142,59,70,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;transform:rotate(-12deg);line-height:1;background:rgba(255,252,247,.55)}',
    '.mo-pm b{font-family:var(--font-serif,"Cormorant Garamond",Georgia,serif);font-size:1.25rem}.mo-pm i{font-style:normal;font-size:.58rem;letter-spacing:.14em;text-transform:uppercase;margin-top:2px}',
    '.mo-pm.big{width:64px;height:64px}',
    '.mo-sum{display:flex;gap:14px;justify-content:center;margin:20px 0 20px}',
    '.mo-stw{filter:drop-shadow(0 4px 6px rgba(118,96,82,.24))}',
    '.mo-stamp{width:96px;height:108px;padding:8px;background:#FFFCF7;color:#766052;-webkit-mask:linear-gradient(#000 0 0) content-box,radial-gradient(circle 4px at 6px 6px,#0000 96%,#000) -6px -6px/12px 12px;mask:linear-gradient(#000 0 0) content-box,radial-gradient(circle 4px at 6px 6px,#0000 96%,#000) -6px -6px/12px 12px}',
    '.mo-stamp .in{height:100%;border:1.5px dashed currentColor;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-size:.66rem;line-height:1.15;padding:0 6px;color:inherit}',
    '.mo-stamp b{font-family:var(--font-serif,"Cormorant Garamond",Georgia,serif);font-size:2.1rem;font-weight:600;line-height:1}',
    '.mo-stamp span.l{color:#9a8678;margin-top:3px}',
    '.mo-stamp.c0{color:#B9826B}.mo-stamp.c1{color:#6F7D5C}.mo-stamp.c2{color:#8E3B46}',
    '.mo-postit{position:relative;display:block;width:100%;background:#F6E9A8;color:#5d4a3f;border:0;padding:22px 18px 16px;text-align:left;box-shadow:0 8px 16px rgba(118,96,82,.24);transform:rotate(-1.2deg);margin:4px 0 22px;border-radius:2px 2px 20px 2px}',
    '.mo-postit small{display:block;font-size:.68rem;letter-spacing:.14em;text-transform:uppercase;color:#8a6d3b}',
    '.mo-postit b{font-family:var(--font-serif,"Cormorant Garamond",Georgia,serif);font-size:1.3rem;font-weight:600;line-height:1.1;display:block;margin:2px 0}',
    '.mo-postit .f{font-family:var(--m-hand);font-size:1.25rem;line-height:1.1;display:block;color:#8E3B46}',
    '.mo-tape2{position:absolute;top:-10px;left:50%;width:70px;height:20px;transform:translateX(-50%) rotate(2deg);background:rgba(217,191,192,.9);box-shadow:0 1px 2px rgba(0,0,0,.14)}',
    '.mo-mes{display:inline-block;background:#8E3B46;color:#FFFCF7;padding:6px 22px 6px 12px;font-size:.76rem;letter-spacing:.16em;text-transform:uppercase;margin:22px 0 14px;clip-path:polygon(0 0,100% 0,calc(100% - 10px) 50%,100% 100%,0 100%)}',
    '.mo-list{display:flex;flex-direction:column;gap:22px}',
    '.mo-pc{position:relative;display:flex;flex-direction:column;text-align:left;background:var(--m-card);padding:0;width:100%;border:7px solid transparent;border-image:repeating-linear-gradient(-45deg,#C98466 0 12px,#FFFCF7 12px 24px,#A7AA91 24px 36px,#FFFCF7 36px 48px) 7;box-shadow:0 8px 18px rgba(118,96,82,.2)}',
    '.mo-pc-im{display:block;aspect-ratio:16/10;overflow:hidden;background:var(--m-soft)}',
    '.mo-pc-im img{width:100%;height:100%;object-fit:cover;display:block}',
    '.mo-np{display:flex;align-items:center;justify-content:center;width:100%;height:100%;color:#5d4a3f}.mo-np svg{width:52px;height:52px;opacity:.5}',
    '.mo-sello{position:absolute;top:10px;right:10px;width:48px;height:60px;padding:6px;background:var(--c,#D9BFC0);-webkit-mask:linear-gradient(#000 0 0) content-box,radial-gradient(circle 3.4px at 6px 6px,#0000 96%,#000) -6px -6px/12px 12px;mask:linear-gradient(#000 0 0) content-box,radial-gradient(circle 3.4px at 6px 6px,#0000 96%,#000) -6px -6px/12px 12px}',
    '.mo-sello .in{width:100%;height:100%;border:1px dashed rgba(255,255,255,.85);display:flex;align-items:center;justify-content:center;color:#fff}',
    '.mo-sello svg{width:24px;height:24px}.mo-sello svg.hrt{fill:#fff;stroke:#fff;stroke-width:1}',
    '.mo-pc .mo-pm{position:absolute;top:14px;right:58px;width:52px;height:52px}.mo-pc .mo-pm b{font-size:1.1rem}',
    '.mo-pc-tx{padding:12px 14px 14px;display:flex;flex-direction:column;gap:4px}',
    '.mo-nm{font-family:var(--font-serif,"Cormorant Garamond",Georgia,serif);font-weight:600;font-size:1.25rem;line-height:1.12}',
    '.mo-lg{font-family:var(--m-hand);font-size:1.15rem;color:var(--m-wine);line-height:1.1}',
    '.mo-fr{font-family:var(--m-hand);font-size:1.2rem;line-height:26px;background-image:repeating-linear-gradient(transparent 0 25px,var(--m-line) 25px 26px);margin-top:4px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}',
    '.mo-tgs{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}',
    '.mo-tg{font-size:.72rem;border:1px dashed var(--m-accent);color:var(--m-accent);border-radius:6px;padding:1px 8px}',
    '.mo-gal{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 -4px 12px;padding:6px 4px 8px}',
    '.mo-ph{flex:0 0 88%;scroll-snap-align:center}',
    '.mo-fz,.mo-nph{width:100%;aspect-ratio:4/3;object-fit:cover;display:block;border:7px solid transparent;border-image:repeating-linear-gradient(-45deg,#C98466 0 12px,#FFFCF7 12px 24px,#A7AA91 24px 36px,#FFFCF7 36px 48px) 7;box-shadow:0 6px 14px rgba(118,96,82,.2)}',
    '.mo-nph{display:flex;align-items:center;justify-content:center;color:#5d4a3f;background-clip:padding-box}.mo-nph svg{width:60px;height:60px;opacity:.5}',
    '.mo-frase{background-image:repeating-linear-gradient(transparent 0 29px,var(--m-line) 29px 30px);font-family:var(--m-hand);font-size:1.4rem;line-height:30px;white-space:pre-wrap;margin:12px 0;padding:0 4px}',
    '.mo-empty2{display:none}',
    '.mo-btn{border:0;border-radius:999px;padding:12px 18px;font-weight:600;background:var(--m-accent);color:#fff}',
    '.mo-btn.ghost{background:transparent;color:var(--m-ink);border:1px solid var(--m-line)}.mo-btn.danger{background:var(--m-wine)}.mo-btn.small{padding:8px 14px;font-size:.88rem}',
    '@media (prefers-reduced-motion:reduce){.mo *{animation:none!important;transition:none!important}}'
].join('');
  function injectCSS() { if (document.getElementById('mo-css')) return; var s = document.createElement('style'); s.id = 'mo-css'; s.textContent = CSS; document.head.appendChild(s); }

  function selectsFecha(valor) {
    var f = parseFecha(valor) || { y: 0, m: 0, d: 0 }, ahora = new Date().getFullYear();
    var d = '<select data-d="f-d" aria-label="Día"><option value="">Día</option>';
    for (var i = 1; i <= 31; i++) d += '<option value="' + i + '"' + (f.d === i ? ' selected' : '') + '>' + i + '</option>';
    var m = '</select><select data-d="f-m" aria-label="Mes"><option value="">Mes</option>';
    MESES.forEach(function (n, i) { m += '<option value="' + (i + 1) + '"' + (f.m === i + 1 ? ' selected' : '') + '>' + n + '</option>'; });
    var y = '</select><select data-d="f-y" aria-label="Año"><option value="">Año</option>';
    for (var a = ahora + 1; a >= ahora - 60; a--) y += '<option value="' + a + '"' + (f.y === a ? ' selected' : '') + '>' + a + '</option>';
    return '<div class="mo-row fill">' + d + m + y + '</select></div>';
  }
  function chips(lista, actual, act) {
    return lista.map(function (e) { return '<button type="button" class="mo-chip" data-act="' + act + '" data-v="' + esc(e) + '" aria-pressed="' + (actual === e) + '">' + esc(e) + '</button>'; }).join('');
  }
  /* ---------- montaje ---------- */
  function mount(container, opts) {
    opts = opts || {};
    injectCSS();
    var storage = opts.storage || defaultStorage();
    var root = document.createElement('div'); root.className = 'mo';
    container.innerHTML = ''; container.appendChild(root);
    var S = { data: { momentos: [], meta: {} }, filtro: 'todos', tipo: 'todos', hoja: null, draft: null, sel: null, borrar: false, error: '', cargado: false };

    function persist() { return Promise.resolve(storage.save(S.data)).then(function () { if (opts.onChange) opts.onChange(S.data); }).catch(function (e) { console.error('Momentos: no se pudo guardar', e); }); }
    function momento(id) { return S.data.momentos.filter(function (x) { return x.id === id; })[0]; }

    function stats(year) {
      year = year || new Date().getFullYear();
      var del = S.data.momentos.filter(function (m) { var f = parseFecha(m.fecha); return f && f.y === year; });
      var lugares = {}; del.forEach(function (m) { if (m.lugar) lugares[m.lugar.trim().toLowerCase()] = 1; });
      var sent = {}; del.forEach(function (m) { if (m.sentimiento) sent[m.sentimiento] = (sent[m.sentimiento] || 0) + 1; });
      var top = Object.keys(sent).sort(function (a, b) { return sent[b] - sent[a]; })[0] || null;
      var sig = del.filter(function (m) { return m.paraSiempre; }).sort(function (a, b) { return fechaOrden(a.fecha) - fechaOrden(b.fecha); });
      return { year: year, momentos: del.length, lugares: Object.keys(lugares).length, paraSiempre: sig.length, sentimientoMasFrecuente: top,
        destacados: sig.map(function (m) { return { titulo: m.titulo, fecha: m.fecha, lugar: m.lugar || '' }; }) };
    }
    function unDiaComoHoy() {
      var h = parseFecha(hoyISO());
      return S.data.momentos.filter(function (m) { var f = parseFecha(m.fecha); return f && f.d && f.m === h.m && f.d === h.d && f.y < h.y; })
        .sort(function (a, b) { return fechaOrden(b.fecha) - fechaOrden(a.fecha); })[0];
    }

    function pmHTML(fecha, big) {
      var f = parseFecha(fecha) || {};
      return '<span class="mo-pm' + (big ? ' big' : '') + '" aria-hidden="true"><b>' + (f.d || '·') + '</b><i>' + (f.m ? MESES[f.m - 1].slice(0, 3) : '') + '</i></span>';
    }
    function sello(n, l, i) { return '<div class="mo-stw"><div class="mo-stamp c' + i + '"><div class="in"><b>' + n + '</b><span class="l">' + l + '</span></div></div></div>'; }
    function postal(m) {
      var img = m.fotos && m.fotos.length ? '<img src="' + esc(m.fotos[0].src) + '" alt="Foto de ' + esc(m.titulo) + '">'
        : '<span class="mo-np" style="background:' + PAPEL[hash(m.titulo) % PAPEL.length] + '">' + SOL + '</span>';
      var linea = [m.lugar, m.conQuien ? 'con ' + m.conQuien : ''].filter(Boolean).join(' · ');
      var tags = [m.tipo, m.sentimiento].filter(Boolean);
      return '<button class="mo-pc" data-act="abrir" data-id="' + m.id + '" aria-label="' + esc(m.titulo) + '">' +
        '<span class="mo-pc-im">' + img + '</span>' +
        '<span class="mo-sello" style="--c:' + CINTAS[hash(m.id) % CINTAS.length] + '"><span class="in">' + (m.paraSiempre ? ICO_CORAZON : SOL) + '</span></span>' + pmHTML(m.fecha) +
        '<span class="mo-pc-tx"><span class="mo-nm">' + esc(m.titulo) + '</span>' + (linea ? '<span class="mo-lg">' + esc(linea) + '</span>' : '') +
        (m.frase ? '<span class="mo-fr">' + esc(m.frase) + '</span>' : '') +
        (tags.length ? '<span class="mo-tgs">' + tags.map(function (t) { return '<span class="mo-tg">' + esc(t.toLowerCase()) + '</span>'; }).join('') + '</span>' : '') + '</span></button>';
    }
    function render() {
      var st = stats(), h = '', hoy = parseFecha(hoyISO());
      if (opts.showTitle !== false) h += '<div class="mo-hd"><div><h2 class="mo-title">Momentos</h2><p class="mo-sub">Los buenos ratos que quieres guardar.</p></div>' + pmHTML(hoyISO(), true) + '</div><div class="mo-air"></div>';
      h += '<div class="mo-sum">' + sello(st.momentos, 'momentos en ' + st.year, 0) + sello(st.lugares, 'lugares', 1) + sello(st.paraSiempre, 'para siempre', 2) + '</div>';
      var dh = unDiaComoHoy();
      if (dh) {
        var anios = hoy.y - parseFecha(dh.fecha).y;
        h += '<button class="mo-postit" data-act="abrir" data-id="' + dh.id + '"><i class="mo-tape2"></i><small>Un día como hoy · hace ' + anios + (anios === 1 ? ' año' : ' años') + '</small><b>' + esc(dh.titulo) + '</b>' + (dh.frase ? '<span class="f">“' + esc(dh.frase.length > 70 ? dh.frase.slice(0, 68) + '…' : dh.frase) + '”</span>' : '') + '</button>';
      }
      h += '<div class="mo-seg" role="group">';
      [['todos', 'Todos'], ['siempre', 'Para siempre']].forEach(function (f) { h += '<button data-act="filtro" data-v="' + f[0] + '" aria-pressed="' + (S.filtro === f[0]) + '">' + f[1] + '</button>'; });
      h += '</div>';
      var usados = TIPOS.filter(function (t) { return S.data.momentos.some(function (m) { return m.tipo === t; }); });
      if (usados.length) h += '<div class="mo-tipos" role="group"><button data-act="tipo" data-v="todos" aria-pressed="' + (S.tipo === 'todos') + '">Todo</button>' + usados.map(function (t) { return '<button data-act="tipo" data-v="' + esc(t) + '" aria-pressed="' + (S.tipo === t) + '">' + esc(t) + '</button>'; }).join('') + '</div>';
      var l = S.data.momentos.filter(function (m) { return (S.filtro === 'todos' || m.paraSiempre) && (S.tipo === 'todos' || m.tipo === S.tipo); });
      if (!S.cargado) h += '<div class="mo-empty">' + SOL + '<div>Preparando tus momentos…</div></div>';
      else if (!l.length) h += '<div class="mo-empty">' + SOL + '<div>' + (S.data.momentos.length ? 'Aquí aún no hay nada.' : 'Todavía no has guardado ningún momento. Empieza por el último que te hizo sonreír.') + '</div></div>';
      else {
        l.sort(function (a, b) { return fechaOrden(b.fecha) - fechaOrden(a.fecha) || (b.creado || '').localeCompare(a.creado || ''); });
        var grupos = {}, orden = [];
        l.forEach(function (m) { var f = parseFecha(m.fecha), k = f ? f.y + '-' + String(f.m || 1).padStart(2, '0') : '0000-01'; if (!grupos[k]) { grupos[k] = []; orden.push(k); } grupos[k].push(m); });
        orden.forEach(function (k) { h += '<div class="mo-mes">' + (k === '0000-01' ? 'Sin fecha' : mesTitulo(k)) + '</div><div class="mo-list">' + grupos[k].map(postal).join('') + '</div>'; });
      }
      h += '<button class="mo-add" data-act="nuevo">+ Guardar un momento</button>' + hojaHTML();
      root.innerHTML = h;
    }

    function dictadoDisponible() { return !!(global.SpeechRecognition || global.webkitSpeechRecognition); }
    function hojaHTML() {
      if (!S.hoja) return '';
      var b = '';
      if (S.hoja === 'detalle') {
        var m = momento(S.sel); if (!m) return '';
        var gal = m.fotos.length ? m.fotos.map(function (f) { return '<div class="mo-ph"><img class="mo-fz" src="' + esc(f.src) + '" alt=""></div>'; }).join('') : '<div class="mo-ph"><div class="mo-nph" style="background:' + PAPEL[hash(m.titulo) % PAPEL.length] + '">' + SOL + '</div></div>';
        b = '<div class="mo-det"><div class="mo-gal">' + gal + '</div><div class="mo-hd2"><h4>' + esc(m.titulo) + '</h4>' + pmHTML(m.fecha) + '</div><div class="mo-meta">' + fmtFecha(m.fecha) + (m.lugar ? ' · ' + esc(m.lugar) : '') + (m.conQuien ? ' · con ' + esc(m.conQuien) : '') + '</div>' +
          '<div style="margin:10px 0">' + (m.tipo ? '<span class="mo-tag">' + esc(m.tipo) + '</span>' : '') + (m.sentimiento ? '<span class="mo-tag">' + esc(m.sentimiento) + '</span>' : '') + '</div>' +
          (m.frase ? '<div class="mo-frase">' + esc(m.frase) + '</div>' : '') +
          '<div style="display:flex;align-items:center;gap:10px"><button class="mo-hb" data-act="siempre" aria-pressed="' + !!m.paraSiempre + '" aria-label="Guardar para siempre"><svg viewBox="0 0 24 24">' + CORAZON + '</svg></button><span class="mo-meta">' + (m.paraSiempre ? 'Lo guardo para siempre' : 'Marcar como momento para siempre') + '</span></div></div>';
        if (S.borrar) b += '<p class="mo-err" style="text-align:center;margin-top:14px">¿Seguro que quieres borrar este momento y sus fotos?</p><div class="mo-actions"><button class="mo-btn ghost" data-act="noBorrar">No</button><button class="mo-btn danger" data-act="siBorrar">Sí, borrar</button></div>';
        else b += '<div class="mo-actions" style="margin-top:16px"><button class="mo-btn ghost" data-act="pedirBorrar">Borrar</button><button class="mo-btn" data-act="editar">Editar</button></div><div class="mo-actions"><button class="mo-btn ghost" data-act="cerrar">Cerrar</button></div>';
      } else {
        var d = S.draft;
        b = '<h3>' + (d.id ? 'Editar momento' : 'Nuevo momento') + '</h3>' +
          '<div class="mo-f"><label for="mo-t">¿Qué pasó?</label><input id="mo-t" type="text" value="' + esc(d.titulo) + '" placeholder="Por ejemplo: tarde de playa con mi hermana" autocomplete="off"></div>' +
          '<div class="mo-f"><span class="mo-l">¿Cuándo?</span>' + selectsFecha(d.fecha) + '</div>' +
          '<div class="mo-f"><label for="mo-l">¿Dónde?</label><input id="mo-l" type="text" value="' + esc(d.lugar) + '" placeholder="Opcional" autocomplete="off"></div>' +
          '<div class="mo-f"><label for="mo-q">¿Con quién?</label><input id="mo-q" type="text" value="' + esc(d.conQuien) + '" placeholder="Opcional" autocomplete="off"></div>' +
          '<div class="mo-f"><span class="mo-l">Tipo</span><div class="mo-row">' + chips(TIPOS, d.tipo, 'tipoForm') + '</div></div>' +
          '<div class="mo-f"><span class="mo-l">Me sentí con…</span><div class="mo-row">' + chips(SENTIM, d.sentimiento, 'sentForm') + '</div></div>' +
          '<div class="mo-f"><span class="mo-l">Fotos</span><div class="mo-thumbs">' + d.fotos.map(function (f, i) { return '<div class="mo-th"><img src="' + esc(f.src) + '" alt=""><button type="button" data-act="quitarFoto" data-i="' + i + '" aria-label="Quitar foto">×</button></div>'; }).join('') + '</div>' +
          (d.fotos.length < 8 ? '<div class="mo-row"><button type="button" class="mo-btn ghost small" data-act="addFoto">+ Añadir fotos</button></div>' : '') + '<input type="file" accept="image/*" multiple data-file="1" hidden></div>' +
          '<div class="mo-f"><label for="mo-f">Una frase para recordarlo</label><textarea id="mo-f" placeholder="Opcional">' + esc(d.frase) + '</textarea>' + (dictadoDisponible() ? '<button type="button" class="mo-link" data-act="dictar" style="align-self:flex-start">Dictar con la voz</button>' : '') + '</div>' +
          '<div class="mo-f"><span class="mo-l">¿Lo guardas para siempre?</span><button type="button" class="mo-hb" data-act="siempreForm" aria-pressed="' + !!d.paraSiempre + '" aria-label="Para siempre"><svg viewBox="0 0 24 24">' + CORAZON + '</svg></button></div>' +
          (S.error ? '<p class="mo-err">' + esc(S.error) + '</p>' : '') +
          '<div class="mo-actions"><button class="mo-btn ghost" data-act="cerrar">Cancelar</button><button class="mo-btn" data-act="guardar">Guardar</button></div>';
      }
      return '<div class="mo-ov" data-act="fondo"><div class="mo-sheet" role="dialog" aria-modal="true">' + b + '</div></div>';
    }

    function nuevoDraft() { return { id: null, titulo: '', fecha: hoyISO(), lugar: '', conQuien: '', tipo: '', sentimiento: '', fotos: [], frase: '', paraSiempre: false }; }
    function leerCampos() {
      if (S.hoja !== 'form' || !S.draft) return;
      var map = { titulo: '#mo-t', lugar: '#mo-l', conQuien: '#mo-q', frase: '#mo-f' };
      Object.keys(map).forEach(function (k) { var e = root.querySelector(map[k]); if (e) S.draft[k] = e.value; });
      var d = root.querySelector('[data-d="f-d"]');
      if (d) {
        var m = root.querySelector('[data-d="f-m"]').value, y = root.querySelector('[data-d="f-y"]').value;
        if (!y) S.draft.fecha = null; else { var s = y + (m ? '-' + String(m).padStart(2, '0') : ''); if (m && d.value) s += '-' + String(d.value).padStart(2, '0'); S.draft.fecha = s; }
      }
    }
    function abrirForm(m) { S.draft = m ? JSON.parse(JSON.stringify(m)) : nuevoDraft(); S.hoja = 'form'; S.error = ''; render(); }
    function cerrar() { S.hoja = null; S.draft = null; S.sel = null; S.borrar = false; S.error = ''; render(); }
    function guardar() {
      leerCampos(); var d = S.draft;
      if (!d.titulo.trim()) { S.error = 'Cuenta en pocas palabras qué pasó.'; render(); return; }
      var m = { id: d.id || uid(), titulo: d.titulo.trim(), fecha: d.fecha || hoyISO(), lugar: (d.lugar || '').trim(), conQuien: (d.conQuien || '').trim(), tipo: d.tipo || '', sentimiento: d.sentimiento || '', fotos: d.fotos, frase: (d.frase || '').trim(), paraSiempre: !!d.paraSiempre, creado: d.creado || new Date().toISOString() };
      var i = S.data.momentos.findIndex(function (x) { return x.id === m.id; });
      if (i >= 0) S.data.momentos[i] = m; else S.data.momentos.push(m);
      persist(); S.hoja = null; S.draft = null; S.sel = null; render();
    }
    function dictar() {
      var SR = global.SpeechRecognition || global.webkitSpeechRecognition; if (!SR) return;
      var rec = new SR(); rec.lang = 'es-ES'; rec.interimResults = false;
      rec.onresult = function (e) { var n = root.querySelector('#mo-f'); if (n) { n.value = (n.value ? n.value + ' ' : '') + e.results[0][0].transcript; if (S.draft) S.draft.frase = n.value; } };
      rec.start();
    }

    root.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-act]'); if (!t) return;
      var act = t.getAttribute('data-act'), v = t.getAttribute('data-v'), m;
      if (act === 'fondo') { if (ev.target === t) cerrar(); return; }
      if (act === 'filtro') { S.filtro = v; render(); } else if (act === 'tipo') { S.tipo = v; render(); }
      else if (act === 'nuevo') abrirForm(null);
      else if (act === 'abrir') { S.sel = t.getAttribute('data-id'); S.hoja = 'detalle'; S.borrar = false; render(); }
      else if (act === 'cerrar') cerrar();
      else if (act === 'editar') abrirForm(momento(S.sel));
      else if (act === 'pedirBorrar') { S.borrar = true; render(); } else if (act === 'noBorrar') { S.borrar = false; render(); }
      else if (act === 'siBorrar') { S.data.momentos = S.data.momentos.filter(function (x) { return x.id !== S.sel; }); persist(); cerrar(); }
      else if (act === 'siempre') { m = momento(S.sel); m.paraSiempre = !m.paraSiempre; persist(); render(); }
      else if (act === 'siempreForm') { leerCampos(); S.draft.paraSiempre = !S.draft.paraSiempre; render(); }
      else if (act === 'tipoForm') { leerCampos(); S.draft.tipo = S.draft.tipo === v ? '' : v; render(); }
      else if (act === 'sentForm') { leerCampos(); S.draft.sentimiento = S.draft.sentimiento === v ? '' : v; render(); }
      else if (act === 'addFoto') root.querySelector('[data-file="1"]').click();
      else if (act === 'quitarFoto') { leerCampos(); S.draft.fotos.splice(+t.getAttribute('data-i'), 1); render(); }
      else if (act === 'guardar') guardar();
      else if (act === 'dictar') dictar();
    });
    root.addEventListener('change', function (ev) {
      var inp = ev.target.closest('[data-file]'); if (!(inp && inp.files && inp.files.length)) return;
      leerCampos();
      var files = Array.prototype.slice.call(inp.files, 0, Math.max(0, 8 - S.draft.fotos.length));
      files.reduce(function (p, f) { return p.then(function () { return archivoAFoto(f).then(function (src) { S.draft.fotos.push({ src: src }); }); }); }, Promise.resolve())
        .then(function () { S.error = ''; render(); }).catch(function () { S.error = 'No he podido leer alguna imagen. Prueba con otra.'; render(); });
    });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && S.hoja && document.body.contains(root)) cerrar(); });

    render();
    Promise.resolve(storage.load()).then(function (d) { S.data = d && d.momentos ? d : { momentos: [], meta: {} }; S.cargado = true; render(); })
      .catch(function (e) { console.error('Momentos: no se pudo cargar', e); S.cargado = true; render(); });

    var api = {
      stats: stats,
      getData: function () { return JSON.parse(JSON.stringify(S.data)); },
      setData: function (d) { if (!d || !Array.isArray(d.momentos)) throw new Error('Datos de momentos no válidos'); S.data = { momentos: d.momentos, meta: d.meta || {} }; return persist().then(render); }
    };
    global.MiUniversoMomentos.api = api;
    return api;
  }
  global.MiUniversoMomentos = { mount: mount, api: null };
})(window);

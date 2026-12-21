/* Decko World — propuesta oscura rojo faro: datos desde data/*.json (actualizados por update-data.yml) */
(function () {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  async function loadJSON(p) { const r = await fetch(p, { cache: "no-store" }); if (!r.ok) throw new Error(p + " " + r.status); return r.json(); }
  const fmtShort = (iso) => { const d = new Date(iso); if (isNaN(d)) return iso; const parts = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Bogota" }).formatToParts(d); const g = (t) => (parts.find((x) => x.type === t) || {}).value || ""; return g("day") + " " + g("month").replace(/\./g, "") + " " + g("year"); };
  const fmtDate = (iso) => { try { return new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Bogota" }).format(new Date(iso)); } catch { return iso; } };
  const fmtInt = (n) => { try { return new Intl.NumberFormat("es-CO").format(Number(n)); } catch { return String(n); } };
  const fmtViews = (n) => fmtInt(n) + " vistas";
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const isShort = (v) => v.isShort === true || v.isShort === "True" || v.isShort === "true";
  const play = '<span class="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>';

  /* Mobile menu */
  const menuBtn = $("[data-menu-btn]"), menu = $("[data-menu]");
  if (menuBtn && menu) {
    const setOpen = (open) => { menu.classList.toggle("is-open", open); menuBtn.setAttribute("aria-expanded", String(open)); menuBtn.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú"); };
    menuBtn.addEventListener("click", () => setOpen(!menu.classList.contains("is-open")));
    $$("a", menu).forEach((a) => a.addEventListener("click", () => setOpen(false)));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
  }

  /* Theme toggle (claro / oscuro), guardado en localStorage */
  const themeBtn = $("[data-theme-toggle]");
  if (themeBtn) {
    const root = document.documentElement;
    const label = $("[data-theme-label]", themeBtn);
    const meta = $('meta[name="theme-color"]');
    const sync = () => {
      const light = root.getAttribute("data-theme") === "light";
      themeBtn.setAttribute("aria-pressed", String(light));
      const next = light ? "Cambiar a modo oscuro" : "Cambiar a modo claro";
      themeBtn.setAttribute("aria-label", next); themeBtn.setAttribute("title", next);
      if (label) label.textContent = light ? "Oscuro" : "Claro";
      if (meta) meta.setAttribute("content", light ? "#F8FAFC" : "#0B0D10");
    };
    sync();
    themeBtn.addEventListener("click", () => {
      const light = root.getAttribute("data-theme") === "light";
      if (light) root.removeAttribute("data-theme"); else root.setAttribute("data-theme", "light");
      try { localStorage.setItem("dw-theme", light ? "dark" : "light"); } catch (e) {}
      sync();
    });
  }

  /* Video lightbox */
  const lb = $("[data-lightbox]");
  let lastFocus = null;
  function closeLb() { if (!lb) return; lb.hidden = true; $("[data-lightbox-frame]", lb).innerHTML = ""; if (lastFocus) lastFocus.focus(); }
  function openLb(v) {
    if (!lb) { window.open(v.url, "_blank", "noopener"); return; }
    lastFocus = document.activeElement;
    $("[data-lightbox-title]", lb).textContent = v.title;
    $("[data-lightbox-frame]", lb).innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.id) + '?autoplay=1&rel=0" title="' + esc(v.title) + '" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>';
    lb.hidden = false; $("[data-lightbox-close]", lb).focus();
  }
  if (lb) { $("[data-lightbox-close]", lb).addEventListener("click", closeLb); lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); }); }

  /* Videos: filter + sort */
  let allVideos = [];
  let filter = "all";
  let sort = "recent";
  function renderGrid() {
    const grid = $("[data-video-grid]"); if (!grid) return;
    grid.setAttribute("aria-busy", "false");
    let list = allVideos.filter((v) => filter === "short" ? isShort(v) : filter === "video" ? !isShort(v) : true);
    list = list.slice().sort((a, b) => sort === "views"
      ? (Number(b.views) || 0) - (Number(a.views) || 0) || new Date(b.published) - new Date(a.published)
      : new Date(b.published) - new Date(a.published));
    if (!list.length) { grid.innerHTML = '<p class="empty-msg">No hay videos en este filtro.</p>'; return; }
    grid.innerHTML = list.map((v, i) =>
      '<article class="video-card" data-type="' + (isShort(v) ? "short" : "video") + '">' +
      '<button class="card-media" type="button" data-open="' + esc(v.id) + '" aria-label="Reproducir: ' + esc(v.title) + '">' +
      '<img src="https://i.ytimg.com/vi/' + encodeURIComponent(v.id) + '/maxresdefault.jpg" data-fallback="' + esc(v.thumb) + '" alt="" width="1280" height="720">' +
      (isShort(v) ? '<span class="badge badge-short">Short</span>' : '<span class="badge">Video</span>') +
      (sort === "views" && i < 3 ? '<span class="rank">#' + (i + 1) + "</span>" : "") + play +
      "</button>" +
      '<div class="body"><h3><a href="' + esc(v.url) + '" target="_blank" rel="noopener noreferrer">' + esc(v.title) + "</a></h3>" +
      '<div class="meta"><span>' + fmtDate(v.published) + "</span><span>" + fmtViews(v.views) + "</span></div></div></article>"
    ).join("");
    $$("img[data-fallback]", grid).forEach((im) => { const fb = () => { const f = im.getAttribute("data-fallback"); if (f && im.src !== f) { im.removeAttribute("data-fallback"); im.src = f; } }; im.addEventListener("error", fb); if (im.complete && im.naturalWidth === 0) fb(); });
    $$("[data-open]", grid).forEach((b) => { const v = allVideos.find((x) => x.id === b.getAttribute("data-open")); if (v) b.addEventListener("click", () => openLb(v)); });
  }
  $$("[data-filter]").forEach((b) => b.addEventListener("click", () => {
    filter = b.getAttribute("data-filter");
    $$("[data-filter]").forEach((x) => { const on = x === b; x.classList.toggle("is-active", on); x.setAttribute("aria-selected", String(on)); });
    if (allVideos.length) renderGrid();
  }));
  $$("[data-sort]").forEach((b) => b.addEventListener("click", () => {
    sort = b.getAttribute("data-sort");
    $$("[data-sort]").forEach((x) => { const on = x === b; x.classList.toggle("is-active", on); x.setAttribute("aria-pressed", String(on)); });
    if (allVideos.length) renderGrid();
  }));

  /* Viajes: destination grid + photo lightbox */
  const glb = $("[data-gallery-lb]");
  let gallery = { photos: [], i: 0, title: "" };
  function showPhoto() {
    $("[data-gallery-img]", glb).src = gallery.photos[gallery.i];
    $("[data-gallery-img]", glb).alt = gallery.title + ", foto " + (gallery.i + 1);
    $("[data-gallery-count]", glb).textContent = (gallery.i + 1) + " / " + gallery.photos.length;
    const multi = gallery.photos.length > 1;
    $("[data-gallery-prev]", glb).hidden = !multi; $("[data-gallery-next]", glb).hidden = !multi;
  }
  function openGallery(photos, title) {
    if (!glb || !photos.length) return;
    lastFocus = document.activeElement;
    gallery = { photos, i: 0, title };
    $("[data-gallery-title]", glb).textContent = title;
    showPhoto(); glb.hidden = false; $("[data-gallery-close]", glb).focus();
  }
  function stepGallery(d) { gallery.i = (gallery.i + d + gallery.photos.length) % gallery.photos.length; showPhoto(); }
  function closeGallery() { if (!glb) return; glb.hidden = true; if (lastFocus) lastFocus.focus(); }
  if (glb) {
    $("[data-gallery-close]", glb).addEventListener("click", closeGallery);
    $("[data-gallery-prev]", glb).addEventListener("click", () => stepGallery(-1));
    $("[data-gallery-next]", glb).addEventListener("click", () => stepGallery(1));
    glb.addEventListener("click", (e) => { if (e.target === glb) closeGallery(); });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeLb(); closeGallery(); }
    if (glb && !glb.hidden) { if (e.key === "ArrowRight") stepGallery(1); if (e.key === "ArrowLeft") stepGallery(-1); }
  });

  const soonCard = '<div class="dest-soon"><span class="soon-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z"/></svg></span>' +
    '<span class="soon-tag">Próximamente</span><h3>Nuevos destinos en camino</h3><p>Pronto, viajes y vivencias por el mundo: Ushuaia, Barcelona, Nazaré y lo que el camino traiga. ✈️</p></div>';

  function renderTravel(data) {
    const grid = $("[data-travel-grid]"); if (!grid) return;
    const items = ((data && data.destinations) || data || []).filter((d) => !d.placeholder);
    const cards = items.map((d, idx) => {
      const photos = (Array.isArray(d.images) && d.images.length) ? d.images.filter(Boolean) : (d.image ? [d.image] : []);
      return '<button class="dest-card" type="button" data-dest="' + idx + '" aria-label="Abrir fotos de ' + esc(d.name) + '">' +
        '<div class="dest-photo">' + (photos[0] ? '<img src="' + esc(photos[0]) + '" alt="' + esc(d.name) + '" width="1920" height="1080">' : "") +
        (photos.length > 1 ? '<span class="dest-count">' + photos.length + " fotos</span>" : "") + "</div>" +
        '<div class="dest-body"><h3>' + esc(d.name) + '</h3><p class="dest-date">' + esc(d.place || "") + '</p><span class="dest-open">Ver fotos →</span></div></button>';
    });
    grid.innerHTML = cards.join("") + soonCard;
    $$("[data-dest]", grid).forEach((b) => b.addEventListener("click", () => {
      const d = items[Number(b.getAttribute("data-dest"))];
      const photos = (Array.isArray(d.images) && d.images.length) ? d.images.filter(Boolean) : (d.image ? [d.image] : []);
      openGallery(photos, d.name + (d.place ? " · " + d.place : ""));
    }));
  }

  /* Historias: excerpt + Ver más */
  function excerptOf(text) {
    const paras = String(text || "").split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
    let out = paras.slice(0, 2).join(" ");
    if (out.length > 260) { out = out.slice(0, 250).replace(/\s+\S*$/, "") + "…"; }
    return out;
  }
  function renderPosts(data) {
    const box = $("[data-x-posts]"); if (!box) return;
    const items = (data && data.posts) || data || [];
    if (!items.length) { box.innerHTML = '<p class="empty-msg">Pronto habrá nuevas historias.</p>'; return; }
    box.innerHTML = items.map((p, idx) =>
      '<article class="story"><figure class="story-photo"><picture>' +
      (p.imageWebp ? '<source srcset="' + esc(p.imageWebp) + '" type="image/webp">' : "") +
      '<img src="' + esc(p.image) + '" alt="' + esc(p.alt || p.title || "") + '"' + (p.width ? ' width="' + p.width + '"' : "") + (p.height ? ' height="' + p.height + '"' : "") + '></picture></figure>' +
      '<div class="story-body"><p class="kicker">Historia en X</p><h3>' + esc(p.title || "") + '</h3><div class="meta"><span>' + fmtDate(p.published) + "</span><span>@Frankzm</span></div>" +
      '<p class="story-excerpt">' + esc(excerptOf(p.text)).replace(/\n/g, " ") + "</p>" +
      '<div class="story-full" id="story-' + idx + '" hidden>' + esc(p.text || "").split(/\n{2,}/).map((par) => "<p>" + par.replace(/\n/g, "<br>") + "</p>").join("") + "</div>" +
      '<div class="story-actions"><button class="btn btn-red" type="button" data-story-toggle aria-expanded="false" aria-controls="story-' + idx + '">Ver más</button>' +
      '<a class="btn btn-outline" href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer">Leer en X</a></div></div></article>'
    ).join("");
    $$("[data-story-toggle]", box).forEach((b) => b.addEventListener("click", () => {
      const story = b.closest(".story"), full = $("#" + b.getAttribute("aria-controls"), story);
      const open = full.hidden;
      full.hidden = !open; story.classList.toggle("is-open", open);
      b.setAttribute("aria-expanded", String(open)); b.textContent = open ? "Ver menos" : "Ver más";
    }));
  }

  /* Channel stats */
  function applyChannel(ch) {
    if (!ch) return;
    const map = {};
    if (ch.subscriberCount != null) map.subscribers = fmtInt(ch.subscriberCount);
    if (ch.videoCountNum != null) map.videos = fmtInt(ch.videoCountNum);
    if (ch.viewCount != null) map.views = fmtInt(ch.viewCount);
    if (ch.xFollowerCount != null) map.xFollowers = fmtInt(ch.xFollowerCount);
    Object.keys(map).forEach((k) => $$('[data-stat="' + k + '"]').forEach((el) => { el.textContent = map[k]; }));
    const iso = ch.updated || ch.fetchedAt;
    if (iso) {
      const date = fmtShort(iso);
      $$("[data-updated]").forEach((el) => { el.textContent = "Actualizado: " + date; });
      $$("[data-updated-long]").forEach((el) => { el.textContent = "Última actualización: " + date; });
    }
  }

  const y = $("[data-year]"); if (y) y.textContent = String(new Date().getFullYear());

  Promise.all([loadJSON("data/videos.json"), loadJSON("data/destinations.json"), loadJSON("data/posts.json"), loadJSON("data/channel.json")])
    .then(([v, t, p, c]) => {
      allVideos = v.videos || v;
      renderGrid(); renderTravel(t); renderPosts(p); applyChannel(c);
      const latest = allVideos.slice().sort((a, b) => new Date(b.published) - new Date(a.published))[0];
      if (latest) $$("[data-latest]").forEach((a) => { a.href = latest.url; a.title = latest.title; });
    })
    .catch((e) => {
      console.error(e);
      const grid = $("[data-video-grid]");
      if (grid && grid.getAttribute("aria-busy") === "true") grid.innerHTML = '<p class="empty-msg">Los videos están en <a href="https://www.youtube.com/@DeckoWorld" target="_blank" rel="noopener noreferrer">YouTube @DeckoWorld</a>.</p>';
    });
})();

/* Portada animada: pausa si el usuario prefiere movimiento reducido; reintenta reproducir en silencio. */
(function(){
  var v=document.querySelector(".hero-cover-media");
  if(!v) return;
  var rm=window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  function apply(){
    if(rm && rm.matches){ v.pause(); v.removeAttribute("autoplay"); }
    else { var p=v.play(); if(p && p.catch) p.catch(function(){}); }
  }
  v.muted=true;
  apply();
  if(rm && rm.addEventListener) rm.addEventListener("change", apply);
  v.addEventListener("error", function(){ v.style.display="none"; }, true);
})();

/* Sonido de la portada: intenta sonar al entrar; si el navegador lo bloquea, arranca al primer toque/clic y deja el botón Silenciar. */
(function(){
  var btn=document.querySelector("[data-audio-toggle]");
  var au=document.getElementById("heroAudio");
  if(!btn||!au) return;
  var label=btn.querySelector("[data-audio-label]");
  var TARGET=0.6, FADE_IN=1000, FADE_OUT=350;
  var fadeTimer=null, wantOn=true, userMuted=false, unlockArmed=false;
  var unlockEvents=["pointerdown","touchstart","keydown","click"];
  function setUI(on){
    btn.classList.toggle("is-on",on);
    btn.setAttribute("aria-pressed",String(on));
    var t=on?"Silenciar el sonido de las olas":"Activar el sonido de las olas";
    btn.setAttribute("aria-label",t); btn.setAttribute("title",t);
    if(label) label.textContent=on?"Silenciar":"Sonido";
  }
  function stopFade(){ if(fadeTimer){ clearInterval(fadeTimer); fadeTimer=null; } }
  function fade(to,ms,done){
    stopFade();
    var from=au.volume, t0=Date.now();
    fadeTimer=setInterval(function(){
      var k=Math.min(1,(Date.now()-t0)/ms);
      var e=0.5-0.5*Math.cos(Math.PI*k);
      try{ au.volume=Math.max(0,Math.min(1,from+(to-from)*e)); }catch(err){}
      if(k>=1){ stopFade(); if(done) done(); }
    },30);
  }
  function disarmUnlock(){
    if(!unlockArmed) return;
    unlockArmed=false;
    unlockEvents.forEach(function(ev){ window.removeEventListener(ev,onFirstGesture,true); });
  }
  function armUnlock(){
    if(unlockArmed||userMuted) return;
    unlockArmed=true;
    unlockEvents.forEach(function(ev){ window.addEventListener(ev,onFirstGesture,true); });
  }
  function onFirstGesture(e){
    if(userMuted) { disarmUnlock(); return; }
    if(e && e.target && btn.contains(e.target)) return;
    disarmUnlock();
    turnOn();
  }
  function turnOn(){
    userMuted=false;
    wantOn=true;
    try{ au.volume=0; }catch(e){}
    var p=au.play();
    var ok=function(){
      if(!wantOn||userMuted) return;
      disarmUnlock();
      setUI(true);
      fade(TARGET,FADE_IN);
    };
    var fail=function(){
      if(userMuted) return;
      wantOn=false;
      setUI(false);
      armUnlock();
    };
    if(p&&p.then) p.then(ok,fail); else ok();
  }
  function turnOff(){
    userMuted=true;
    wantOn=false;
    disarmUnlock();
    setUI(false);
    fade(0,FADE_OUT,function(){ if(!wantOn){ au.pause(); try{ au.volume=TARGET; }catch(e){} } });
  }
  btn.addEventListener("click",function(e){
    e.preventDefault(); e.stopPropagation();
    if(wantOn) turnOff(); else turnOn();
  });
  au.addEventListener("error",function(){ disarmUnlock(); btn.hidden=true; },true);
  setUI(false);
  turnOn();
})();

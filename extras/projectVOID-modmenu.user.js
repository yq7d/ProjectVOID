// ==UserScript==
// @name         projectVOID Mod Menu
// @namespace    projectvoid
// @version      3.0.0
// @description  2020-style ClickGUI mod menu for Web Dashers. Right Shift to open.
// @match        https://web-dashers.github.io/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

// projectVOID ClickGUI: old-school (2020 hacked client style) mod menu.
// Right Shift opens it. Left click a module to toggle, right click to open its settings.
(function () {
  "use strict";
  if (window.__pvoid) return;
  window.__pvoid = true;

  const W = window;
  const CFG_KEY = "pvoid_cfg2";
  const SPRITE_KEY = (m) => "wdmm_sprite_" + m;
  const MODES = ["cube", "ship", "ball", "ufo", "wave", "robot", "spider", "swing"];

  /* ------------------------------------------------------------------ */
  /*  Config                                                             */
  /* ------------------------------------------------------------------ */
  const defaults = {
    menuKey: "ShiftRight",
    on: { ArrayList: true, HideWDLabels: true },
    binds: {},
    pos: {},
    collapsed: {},
    val: {
      speed: 1, cps: 10, respawn: 0, rainbowSpeed: 0.5, opacity: 0.4,
      drunk: 1, quake: 1, spin: 2, iconScale: 1.6,
      spriteSize: 1, keepAspect: true, cubeForAll: false,
      tungShipsOnly: false, tungSound: true, tungDeath: true,
      ncAccuracy: true, ncFlash: false,
      arrayRainbow: true, arrayBg: true, guiRainbow: false,
      accent: "#b04dff", guiAlpha: 0.6,
      spriteOn: {},
      ckpt: 2, xray: 0.35, zoom: 0.8, confetti: 30, rainRate: 3,
      espBoxes: true, espTracers: true, espLabels: true, espCollected: false,
      cull: 1, fpsPrev: null, prevExplode: null,
    },
  };
  let cfg;
  try {
    const s = JSON.parse(localStorage.getItem(CFG_KEY) || "{}");
    cfg = Object.assign({}, defaults, s);
    cfg.on = Object.assign({}, defaults.on, s.on);
    cfg.val = Object.assign({}, defaults.val, s.val);
  } catch (e) { cfg = JSON.parse(JSON.stringify(defaults)); }
  const val = cfg.val;
  let saveT;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(CFG_KEY, JSON.stringify(cfg)); } catch (e) {} }, 150); };
  const on = (n) => !!cfg.on[n];

  const scene = () => W._gameScene || null;
  const saveGame = () => { try { scene()?._saveSettings?.(); } catch (e) {} };
  const players = () => { const s = scene(); return s ? [s._player, s._isDual ? s._player2 : null].filter(Boolean) : []; };
  const playing = () => { const s = scene(); return !!(s && s._level && !W.isEditor && !s._menuActive && !s._paused && !s._levelWon); };

  /* ------------------------------------------------------------------ */
  /*  Small helpers                                                      */
  /* ------------------------------------------------------------------ */
  const hexToInt = (h) => parseInt(h.replace("#", ""), 16);
  const intToHex = (n) => "#" + ((n >>> 0) & 0xffffff).toString(16).padStart(6, "0");
  function hsv(h, s, v) {
    const f = (n) => { const k = (n + h * 6) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
    return (Math.round(f(5) * 255) << 16) | (Math.round(f(3) * 255) << 8) | Math.round(f(1) * 255);
  }
  const rgba = (hex, a) => { const n = hexToInt(hex); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };

  /* ------------------------------------------------------------------ */
  /*  Audio (tung!)                                                      */
  /* ------------------------------------------------------------------ */
  let actx = null;
  function tung(pitch = 1) {
    try {
      actx = actx || new (W.AudioContext || W.webkitAudioContext)();
      const t = actx.currentTime;
      const out = actx.createGain(); out.gain.value = 0.35; out.connect(actx.destination);
      const body = (type, f0, f1, g0, dur) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f0 * pitch, t);
        o.frequency.exponentialRampToValueAtTime(f1 * pitch, t + dur);
        g.gain.setValueAtTime(g0, t);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
      };
      body("sine", 330, 120, 1, 0.22);
      body("triangle", 660, 240, 0.35, 0.12);
      const len = Math.floor(actx.sampleRate * 0.03);
      const buf = actx.createBuffer(1, len, actx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = actx.createBufferSource(), bp = actx.createBiquadFilter(), g = actx.createGain();
      src.buffer = buf; bp.type = "bandpass"; bp.frequency.value = 1800; g.gain.value = 0.6;
      src.connect(bp); bp.connect(g); g.connect(out); src.start(t);
    } catch (e) {}
  }

  function boom() {
    try {
      actx = actx || new (W.AudioContext || W.webkitAudioContext)();
      const t = actx.currentTime;
      const out = actx.createGain(); out.gain.value = 0.55; out.connect(actx.destination);
      const ws = actx.createWaveShaper();
      const curve = new Float32Array(256);
      for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 4); }
      ws.curve = curve; ws.connect(out);
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = "sine";
      o.frequency.setValueAtTime(95, t);
      o.frequency.exponentialRampToValueAtTime(32, t + 1.1);
      g.gain.setValueAtTime(1, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
      o.connect(g); g.connect(ws); o.start(t); o.stop(t + 1.5);
      const len = Math.floor(actx.sampleRate * 0.5);
      const buf = actx.createBuffer(1, len, actx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const src = actx.createBufferSource(), lp = actx.createBiquadFilter(), ng = actx.createGain();
      src.buffer = buf; lp.type = "lowpass"; lp.frequency.value = 500; ng.gain.value = 0.9;
      src.connect(lp); lp.connect(ng); ng.connect(ws); src.start(t);
    } catch (e) {}
  }

  /* ------------------------------------------------------------------ */
  /*  Sprites (custom + Tung Tung)                                       */
  /* ------------------------------------------------------------------ */
  const spriteSrc = {};
  const spriteReady = {};
  for (const m of MODES) { const v = localStorage.getItem(SPRITE_KEY(m)); if (v) spriteSrc[m] = v; }
  const texKey = (m) => "wdmm_sprite_" + m;

  function drawTung(S = 128) {
    const c = document.createElement("canvas"); c.width = c.height = S;
    const g = c.getContext("2d");
    const u = S / 128;
    g.scale(u, u);
    // bat (behind body)
    g.save(); g.translate(104, 70); g.rotate(-0.55);
    const bat = g.createLinearGradient(-6, 0, 6, 0);
    bat.addColorStop(0, "#8a5a2b"); bat.addColorStop(0.5, "#d9a66b"); bat.addColorStop(1, "#7a4a1f");
    g.fillStyle = bat; g.strokeStyle = "#3b210c"; g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(-3, 40); g.lineTo(3, 40); g.lineTo(8, -40); g.quadraticCurveTo(0, -52, -8, -40); g.closePath();
    g.fill(); g.stroke();
    g.restore();
    // body: wooden log
    const body = g.createLinearGradient(32, 0, 96, 0);
    body.addColorStop(0, "#8f5f2e"); body.addColorStop(0.35, "#d7a464"); body.addColorStop(0.7, "#c48d4f"); body.addColorStop(1, "#7d4f22");
    g.fillStyle = body; g.strokeStyle = "#3b210c"; g.lineWidth = 3;
    g.beginPath();
    g.moveTo(34, 18); g.lineTo(34, 116); g.quadraticCurveTo(64, 126, 94, 116); g.lineTo(94, 18);
    g.quadraticCurveTo(64, 8, 34, 18); g.closePath(); g.fill(); g.stroke();
    // top cap with rings
    g.fillStyle = "#e8c08a";
    g.beginPath(); g.ellipse(64, 17, 30, 8, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.strokeStyle = "rgba(120,70,25,.6)"; g.lineWidth = 1.2;
    for (const r of [6, 13, 20]) { g.beginPath(); g.ellipse(64, 17, r, r * 0.27, 0, 0, Math.PI * 2); g.stroke(); }
    // grain
    g.strokeStyle = "rgba(90,50,15,.35)"; g.lineWidth = 1.2;
    for (const x of [42, 51, 79, 87]) { g.beginPath(); g.moveTo(x, 28); g.bezierCurveTo(x - 2, 60, x + 2, 85, x, 112); g.stroke(); }
    // eyes
    for (const ex of [52, 76]) {
      g.fillStyle = "#fff"; g.strokeStyle = "#2a1606"; g.lineWidth = 2;
      g.beginPath(); g.ellipse(ex, 50, 9, 10, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = "#111"; g.beginPath(); g.arc(ex + 1.5, 52, 4.2, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#fff"; g.beginPath(); g.arc(ex + 3, 50, 1.4, 0, Math.PI * 2); g.fill();
    }
    // brows
    g.strokeStyle = "#2a1606"; g.lineWidth = 3.2; g.lineCap = "round";
    g.beginPath(); g.moveTo(43, 37); g.lineTo(59, 40); g.stroke();
    g.beginPath(); g.moveTo(85, 37); g.lineTo(69, 40); g.stroke();
    // nose + mouth
    g.lineWidth = 2;
    g.beginPath(); g.moveTo(64, 56); g.quadraticCurveTo(68, 64, 63, 66); g.stroke();
    g.fillStyle = "#3a1d08";
    g.beginPath(); g.moveTo(54, 74); g.quadraticCurveTo(64, 84, 74, 74); g.quadraticCurveTo(64, 78, 54, 74); g.fill();
    // arms
    g.strokeStyle = "#7d4f22"; g.lineWidth = 5;
    g.beginPath(); g.moveTo(35, 80); g.quadraticCurveTo(22, 92, 26, 104); g.stroke();
    g.beginPath(); g.moveTo(93, 80); g.quadraticCurveTo(102, 88, 104, 96); g.stroke();
    g.fillStyle = "#c48d4f"; g.strokeStyle = "#3b210c"; g.lineWidth = 2;
    g.beginPath(); g.arc(104, 96, 5, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.arc(26, 105, 5, 0, Math.PI * 2); g.fill(); g.stroke();
    return c;
  }

  function loadImage(src) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => res(img);
      img.onerror = () => rej(new Error("Could not load image"));
      img.src = src;
    });
  }
  function shrink(img, max = 256) {
    const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    const s = Math.min(1, max / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/png");
  }
  async function registerTexture(mode) {
    const s = scene();
    if (!s || !spriteSrc[mode]) return;
    const img = await loadImage(spriteSrc[mode]);
    if (s.textures.exists(texKey(mode))) s.textures.remove(texKey(mode));
    s.textures.addImage(texKey(mode), img);
    spriteReady[mode] = true;
  }
  async function setSprite(mode, src) {
    const img = await loadImage(src);
    let data;
    try { data = shrink(img); } catch (e) { throw new Error("That host blocks it. Download the image and use File instead."); }
    spriteSrc[mode] = data;
    try { localStorage.setItem(SPRITE_KEY(mode), data); } catch (e) { toast("Storage full, sprite won't persist"); }
    val.spriteOn[mode] = true; save();
    spriteReady[mode] = false;
    await registerTexture(mode);
  }
  function clearSprite(mode) {
    delete spriteSrc[mode];
    localStorage.removeItem(SPRITE_KEY(mode));
    val.spriteOn[mode] = false; save();
    spriteReady[mode] = false;
    const s = scene();
    if (s && s.textures.exists(texKey(mode))) s.textures.remove(texKey(mode));
  }
  let lastTexMgr = null;
  function ensureTextures() {
    const s = scene();
    if (!s || lastTexMgr === s.textures) return;
    lastTexMgr = s.textures;
    if (!s.textures.exists(texKey("tung"))) s.textures.addCanvas(texKey("tung"), drawTung(128));
    spriteReady.tung = true;
    for (const m of MODES) { spriteReady[m] = false; if (spriteSrc[m]) registerTexture(m).catch(() => {}); }
  }

  function modeInfo(p, mode) {
    switch (mode) {
      case "cube": return { base: p._playerSpriteLayer, layers: p._playerLayers };
      case "ship": return { base: p._shipSpriteLayer, layers: p._shipLayers };
      case "ball": return { base: p._ballSpriteLayer, layers: p._ballLayers };
      case "wave": return { base: p._waveSpriteLayer, layers: p._waveLayers };
      case "ufo": return { base: p._birdSpriteLayer, layers: p._birdLayers };
      case "robot": return { base: p._robotSpriteLayer, layers: p._robotLayers, anim: true };
      case "spider": return { base: p._spiderSpriteLayer, layers: p._spiderLayers, anim: true };
      case "swing": return { base: (p._swingLayers || []).find((l) => l.kind === "base"), layers: p._swingLayers };
    }
    return {};
  }
  function spriteFor(mode) {
    if (on("TungTung") && spriteReady.tung && (!val.tungShipsOnly || mode === "ship" || mode === "ufo")) return "tung";
    if (!on("CustomSprites")) return null;
    const m = val.cubeForAll && spriteSrc.cube && val.spriteOn.cube !== false ? "cube" : mode;
    return spriteSrc[m] && val.spriteOn[m] !== false && spriteReady[m] ? m : null;
  }

  const overlays = new WeakMap();
  const touchedAlpha = new WeakSet();
  let restoreList = [];

  function syncPlayer(p, dt) {
    const s = scene();
    let ov = overlays.get(p);
    if (!ov) overlays.set(p, ov = {});
    const alpha = on("HidePlayer") ? 0 : on("PlayerOpacity") ? val.opacity : 1;
    const scaleK = on("BigIcon") ? val.iconScale : 1;
    const spin = on("Spinny") ? (performance.now() / 1000) * val.spin * Math.PI * 2 : 0;
    let jx = 1, jy = 1;
    if (on("Jelly")) { const w = Math.sin(performance.now() / 1000 * 11) * 0.2; jx = 1 + w; jy = 1 - w; }

    for (const mode of MODES) {
      const info = modeInfo(p, mode);
      const layers = (info.layers || []).filter((l) => l && l.sprite);
      if (!info.base || !info.base.sprite || !layers.length) continue;
      const visible = info.anim ? layers.some((l) => l.sprite.visible) : info.base.sprite.visible;
      const tex = spriteFor(mode);
      let img = ov[mode];
      if (img && img.scene !== s) img = ov[mode] = null;

      if (tex && visible && !p.p.isDead) {
        if (!img) img = ov[mode] = s.add.image(0, 0, texKey(tex));
        if (img.texture !== s.textures.get(texKey(tex))) img.setTexture(texKey(tex));
        const b = info.base.sprite;
        if (b.parentContainer && img.parentContainer !== b.parentContainer) b.parentContainer.add(img);
        let bw, bh, x, y, rot, sx, sy;
        if (info.anim) {
          bw = bh = 60 * (p.p.isMini ? 0.6 : 1);
          x = p._lastScreenX ?? b.x; y = p._lastScreenY ?? b.y; rot = 0;
          sx = p.p.mirrored ? -1 : 1; sy = p.p.gravityFlipped ? -1 : 1;
        } else {
          bw = Math.abs(b.displayWidth); bh = Math.abs(b.displayHeight);
          x = b.x; y = b.y; rot = b.rotation;
          sx = (Math.sign(b.scaleX) || 1) * (b.flipX ? -1 : 1);
          sy = (Math.sign(b.scaleY) || 1) * (b.flipY ? -1 : 1);
        }
        const iw = img.frame.realWidth || img.width, ih = img.frame.realHeight || img.height;
        let kx = bw / iw, ky = bh / ih;
        if (tex === "tung" || val.keepAspect) kx = ky = Math.min(kx, ky) * (tex === "tung" ? 1.25 : 1);
        const k2 = (tex === "tung" ? 1 : val.spriteSize) * scaleK;
        img.setPosition(x, y).setRotation(rot + spin).setScale(kx * sx * k2 * jx, ky * sy * k2 * jy)
          .setDepth(b.depth + 0.05).setAlpha(alpha).setVisible(true);
        for (const l of layers) { l.sprite.setAlpha(0); touchedAlpha.add(l.sprite); }
      } else {
        if (img) img.setVisible(false);
        for (const l of layers) {
          if (alpha !== 1) { l.sprite.setAlpha(alpha); touchedAlpha.add(l.sprite); }
          else if (touchedAlpha.has(l.sprite)) { l.sprite.setAlpha(1); touchedAlpha.delete(l.sprite); }
          if (visible && !info.anim && (scaleK !== 1 || spin || jx !== 1)) {
            const sp = l.sprite;
            restoreList.push([sp, sp.scaleX, sp.scaleY, sp.rotation]);
            sp.setScale(sp.scaleX * scaleK * jx, sp.scaleY * scaleK * jy);
            sp.rotation += spin;
          }
        }
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Colors / rainbow                                                   */
  /* ------------------------------------------------------------------ */
  function applyTints() { const s = scene(); for (const p of [s?._player, s?._player2]) try { p?._applyPlayerTints?.(); } catch (e) {} }
  function setColor(which, hex) {
    const map = { main: ["mainColor", "iconMainColor"], secondary: ["secondaryColor", "iconSecondaryColor"], glow: ["iconGlowColor", "iconGlowColor"] };
    const [g, ls] = map[which];
    W[g] = hexToInt(hex);
    localStorage.setItem(ls, hex.replace("#", "").toUpperCase());
    applyTints();
  }
  let hue = 0, rainbowWas = false, colorJumpWas = false;
  function stepRainbow(dt) {
    if (on("RainbowIcon")) {
      hue = (hue + dt * val.rainbowSpeed) % 1;
      W.mainColor = hsv(hue, 1, 1);
      W.secondaryColor = hsv((hue + 0.5) % 1, 1, 1);
      W.iconGlowColor = hsv((hue + 0.25) % 1, 1, 1);
      applyTints();
      rainbowWas = true;
    } else if (rainbowWas || (colorJumpWas && !on("ColorJump"))) {
      rainbowWas = false; colorJumpWas = false;
      W.mainColor = parseInt(localStorage.getItem("iconMainColor") || "04FF00", 16);
      W.secondaryColor = parseInt(localStorage.getItem("iconSecondaryColor") || "00FBFF", 16);
      W.iconGlowColor = parseInt(localStorage.getItem("iconGlowColor") || "7DFF00", 16);
      applyTints();
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Noclip (own HUD, no Web Dashers labels)                            */
  /* ------------------------------------------------------------------ */
  const nc = { frames: 0, dead: 0, deaths: 0, wasDying: false, attempt: -1 };
  const flashEl = document.createElement("div");
  flashEl.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147482990;opacity:0;transition:opacity .25s;" +
    "box-shadow:inset 0 0 120px 30px rgba(176,77,255,.85)";
  document.body.appendChild(flashEl);
  function noclipTrack(s, st) {
    if (s._levelAttempts !== nc.attempt) { nc.attempt = s._levelAttempts; nc.frames = nc.dead = nc.deaths = 0; nc.wasDying = false; }
    if (!on("Noclip") || !playing()) return;
    nc.frames++;
    const dying = !!st.diedThisFrame;
    if (dying) nc.dead++;
    if (dying && !nc.wasDying) {
      nc.deaths++;
      if (val.ncFlash) { flashEl.style.transition = "none"; flashEl.style.opacity = 1; requestAnimationFrame(() => { flashEl.style.transition = "opacity .35s"; flashEl.style.opacity = 0; }); }
    }
    nc.wasDying = dying;
  }
  const ncAcc = () => (nc.frames ? (100 * (1 - nc.dead / nc.frames)) : 100);
  function coinCount() {
    const lvl = scene()?._level;
    if (!lvl?._coinSprites) return "";
    let left = 0;
    for (const spr of lvl._coinSprites) {
      if (!spr || spr._coinWorldX === undefined) continue;
      const secret = spr._secretCoinId !== undefined, id = String(secret ? spr._secretCoinId : spr._userCoinId);
      const run = secret ? lvl._secretCoinRunCollected : lvl._userCoinRunCollected;
      if (!(run && run.has(id))) left++;
    }
    return left + " left";
  }

  /* ------------------------------------------------------------------ */
  /*  Game hooks                                                         */
  /* ------------------------------------------------------------------ */
  let hooked = null, acT = 0, acDown = false, holdOn = false, lastHidden = false;
  let respawnTouched = false, speedTouched = false, camTouched = false, wasDead = false, discoT = 0;
  let unlockTouched = false, ckptT = 0, rollT = 0, bgTouched = false, groundTouched = false, xrayTouched = false;
  let espG = null; const espTexts = [];

  function preUpdate(time, delta) {
    const s = scene();
    if (!s) return;
    for (const [sp, sx, sy, r] of restoreList) { if (sp.scene) { sp.scaleX = sx; sp.scaleY = sy; sp.rotation = r; } }
    restoreList = [];

    // own noclip: drive the physics flag, never the built-in labels/flash
    W.noClip = on("Noclip");
    W.noClipAccuracy = false;

    const wantSpeed = on("Freeze") ? 0.0001 : on("Speedhack") ? val.speed : null;
    if (wantSpeed !== null) { W.speedHack = wantSpeed; speedTouched = true; }
    else if (speedTouched) { W.speedHack = 1; speedTouched = false; saveGame(); }

    if (on("UnlockAll")) { W.pvUnlockAll = true; W._totalsecretcoins = Math.max(999, s._totalsecretcoins || 0); unlockTouched = true; }
    else if (unlockTouched) { W.pvUnlockAll = false; W._totalsecretcoins = s._totalsecretcoins || 0; unlockTouched = false; }

    if (on("NoDeathEffect")) W.iconExplode = false;
    if (on("InstantRespawn")) { W.respawnDelay = val.respawn; respawnTouched = true; }
    else if (respawnTouched) { W.respawnDelay = 1; respawnTouched = false; saveGame(); }

    const st = s._state;
    const live = playing() && st && !st.isDead;
    if (on("AutoClicker") && live) {
      acT += delta;
      const period = 1000 / Math.max(1, val.cps);
      if (!acDown && acT >= period) { s._pushButton(); acDown = true; acT = 0; }
      else if (acDown && acT >= period / 2) { s._releaseButton(); acDown = false; }
    } else if (acDown) { s._releaseButton(); acDown = false; }

    if (on("AutoCheckpoint") && live && s._practicedMode?.practiceMode) {
      ckptT += delta / 1000;
      if (ckptT >= val.ckpt) { ckptT = 0; try { W._kbHandlers?.saveCheckpoint?.fn?.({}); } catch (e) {} }
    } else ckptT = 0;

    if (on("HoldJump") && live) { if (!st.upKeyDown) s._pushButton(); holdOn = true; }
    else if (holdOn) { holdOn = false; s._releaseButton(); }

    if (on("AirJump") && live && st.upKeyDown &&
        !(st.isFlying || st.isBall || st.isWave || st.isUfo || st.isSpider || st.isRobot || st.isSwing || st.isBird)) {
      st.onGround = true; st.canJump = true;
    }
  }

  function postUpdate(time, delta) {
    const s = scene();
    if (!s) return;
    const dt = delta / 1000;
    ensureTextures();
    stepRainbow(dt);
    if (on("HidePlayer") !== lastHidden) {
      lastHidden = on("HidePlayer");
      for (const p of [s._player, s._player2]) try { p?.setHidden?.(lastHidden); } catch (e) {}
    }
    for (const p of players()) try { syncPlayer(p, dt); } catch (e) {}
    if (s._state) noclipTrack(s, s._state);

    if (on("HideWDLabels")) {
      for (const k of ["_noclipIndicator", "_accuracyIndicator", "_deathsIndicator", "_bottedIndicator"]) s[k]?.setVisible?.(false);
      if (s._cpsIndicator) s._cpsIndicator.y = 10;
      if (s.noclipFlash) s.noclipFlash.setAlpha(0);
    }
    if (on("HideAttempts") && s._attemptsLabel) s._attemptsLabel.setVisible(false);

    // death effects
    const st = s._state;
    if (st && st.isDead && !wasDead && !s._menuActive) {
      if (on("TungTung") && val.tungDeath) tungDeath();
      if (on("DeathBoom")) boom();
      if (on("PartyMode")) burstAtPlayer(s, val.confetti * 2);
    }
    wasDead = !!st?.isDead;
    levelVisuals(s);
    coinESP(s);

    // camera fun
    const cam = s.cameras?.main;
    if (cam) {
      const t = performance.now() / 1000;
      let rot = 0, zoom = 1;
      if (on("UpsideDown")) rot += Math.PI;
      if (on("DrunkCam")) { rot += Math.sin(t * 0.9) * 0.09 * val.drunk; zoom += Math.sin(t * 1.3) * 0.04 * val.drunk; }
      if (on("Zoom")) zoom *= val.zoom;
      if (rollT > 0) { rollT = Math.max(0, rollT - dt * 0.9); const e = 1 - rollT; rot += (1 - Math.pow(1 - e, 3)) * Math.PI * 2; }
      if (rot || zoom !== 1 || on("Earthquake") || rollT > 0) {
        cam.setRotation(rot); cam.setZoom(zoom); camTouched = true;
        if (on("Earthquake") && playing() && !cam.shakeEffect?.isRunning) cam.shake(220, 0.006 * val.quake);
      } else if (camTouched) { cam.setRotation(0); cam.setZoom(1); camTouched = false; }
    }
    if (on("Disco") && s._bg) {
      discoT += dt;
      const h = Math.floor(discoT * 4) / 4 * 0.37 % 1;
      s._bg.setTint(hsv(h, 0.9, 1));
      s._level?.setGroundColor?.(hsv((h + 0.5) % 1, 0.9, 1));
    }
  }

  function levelVisuals(s) {
    const lvl = s._level;
    if (s._bg) {
      if (on("NoBackground")) { s._bg.setVisible(false); bgTouched = true; }
      else if (bgTouched) { s._bg.setVisible(true); bgTouched = false; }
    }
    if (!lvl) return;
    const groundParts = () => [...(lvl._groundTiles || []), ...(lvl._ground2Tiles || []), ...(lvl._ceilingTiles || []), ...(lvl._ceiling2Tiles || []),
      lvl._groundLine, lvl._ceilingLine, lvl._groundShadowL, lvl._groundShadowR, lvl._ceilingShadowL, lvl._ceilingShadowR].filter(Boolean);
    if (on("NoGround")) { for (const g of groundParts()) g.setAlpha?.(0); groundTouched = true; }
    else if (groundTouched) { for (const g of groundParts()) g.setAlpha?.(1); groundTouched = false; }
    const conts = [lvl.container, lvl.topContainer, lvl.additiveContainer].filter(Boolean);
    if (on("XRay") && !s._menuActive) { for (const c of conts) c.setAlpha(val.xray); xrayTouched = true; }
    else if (xrayTouched) { for (const c of conts) c.setAlpha(1); xrayTouched = false; }
  }

  function coinESP(s) {
    const lvl = s._level;
    if (!espG || espG.scene !== s) {
      espG = s.add.graphics().setScrollFactor(0).setDepth(55);
      espTexts.length = 0;
    }
    espG.clear();
    let used = 0;
    if (on("CoinESP") && lvl && lvl._coinSprites && !s._menuActive && !W.isEditor) {
      const C = lvl.container || { x: 0, y: 0 };
      const p = s._player;
      const px = p?._lastScreenX, py = p?._lastScreenY;
      const sw = s.scale.width, sh = s.scale.height;
      let n = 0;
      for (const spr of lvl._coinSprites) {
        if (!spr || !spr.active || spr._coinWorldX === undefined) continue;
        const secret = spr._secretCoinId !== undefined;
        const id = String(secret ? spr._secretCoinId : spr._userCoinId);
        const run = secret ? lvl._secretCoinRunCollected : lvl._userCoinRunCollected;
        if (run && run.has(id)) continue;
        const doneSet = secret ? lvl._secretCoinCompleted : lvl._userCoinCompleted;
        const done = !!(doneSet && doneSet.has(id));
        if (done && !val.espCollected) continue;
        n++;
        const x = spr._coinWorldX + C.x, y = spr._coinWorldY + C.y;
        const col = done ? 0x8f9bff : secret ? 0xffd84a : 0xe8e8ff;
        const size = Math.max(36, Math.abs(spr.displayWidth || 40) * 1.25);
        if (val.espBoxes) {
          espG.lineStyle(2.5, 0x000000, 0.6).strokeRect(x - size / 2 - 1, y - size / 2 - 1, size + 2, size + 2);
          espG.lineStyle(2, col, 1).strokeRect(x - size / 2, y - size / 2, size, size);
        }
        if (val.espTracers && Number.isFinite(px)) {
          espG.lineStyle(2, col, 0.85).lineBetween(px, py, x, y);
        }
        if (val.espLabels) {
          let t = espTexts[used];
          if (!t || t.scene !== s) {
            t = espTexts[used] = s.add.text(0, 0, "", { fontFamily: "Arial", fontSize: "14px", color: "#ffffff", stroke: "#000000", strokeThickness: 3 })
              .setScrollFactor(0).setDepth(56).setOrigin(0.5, 1);
          }
          const blocks = Math.round((spr._coinWorldX - (s._playerWorldX || 0)) / 60);
          const label = `${secret ? "Coin" : "User Coin"} ${n}${done ? " (have)" : ""}  ${blocks}b`;
          if (t.text !== label) t.setText(label);
          t.setColor(intToHex(col));
          t.setPosition(Math.max(60, Math.min(sw - 60, x)), Math.max(18, Math.min(sh - 4, y - size / 2 - 4)));
          t.setVisible(true);
          used++;
        }
      }
    }
    for (let i = used; i < espTexts.length; i++) espTexts[i]?.setVisible?.(false);
  }

  function playerPagePos(s) {
    const p = s?._player, r = canvasRect();
    if (!p || !s || !Number.isFinite(p._lastScreenX)) return [r.left + r.width / 2, r.top + r.height / 2];
    return [r.left + (p._lastScreenX / s.scale.width) * r.width, r.top + (p._lastScreenY / s.scale.height) * r.height];
  }
  function burstAtPlayer(s, count) {
    const [x, y] = playerPagePos(s);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 7;
      fxParts.push({ k: "c", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
        w: 5 + Math.random() * 6, h: 3 + Math.random() * 4, col: `hsl(${Math.random() * 360},95%,60%)`, life: 1.6 + Math.random() });
    }
  }

  function hookScene() {
    const s = scene();
    if (!s || s === hooked || !s.events) return;
    hooked = s;
    s.events.on("preupdate", (t, d) => { try { preUpdate(t, d); } catch (e) { console.warn("[projectVOID]", e); } });
    s.events.on("postupdate", (t, d) => { try { postUpdate(t, d); } catch (e) { console.warn("[projectVOID]", e); } });
    const origPush = s._pushButton;
    if (origPush && !origPush.__pv) {
      s._pushButton = function () {
        if (playing()) {
          if (on("TungTung") && val.tungSound) tung(0.9 + Math.random() * 0.25);
          if (on("PartyMode")) burstAtPlayer(s, val.confetti);
          if (on("ColorJump")) { W.mainColor = hsv(Math.random(), 1, 1); W.secondaryColor = hsv(Math.random(), 1, 1); applyTints(); colorJumpWas = true; }
        }
        return origPush.apply(this, arguments);
      };
      s._pushButton.__pv = true;
    }
    lastTexMgr = null; lastHidden = false; camTouched = false;
  }

  /* ------------------------------------------------------------------ */
  /*  CSS                                                                */
  /* ------------------------------------------------------------------ */
  const style = document.createElement("style");
  style.textContent = `
  #pv-gui{position:fixed;inset:0;z-index:2147483000;pointer-events:none;font:13px/1 Arial,Helvetica,sans-serif;color:#fff;
    display:none;--acc:#b04dff;--accA:rgba(176,77,255,.6)}
  #pv-gui.open{display:block}
  #pv-gui .p{position:absolute;width:150px;pointer-events:auto;user-select:none;text-shadow:1px 1px 0 #000}
  #pv-gui .h{height:20px;line-height:20px;padding:0 6px;background:var(--acc);font-weight:bold;cursor:move;display:flex;justify-content:space-between}
  #pv-gui .h i{font-style:normal;opacity:.8}
  #pv-gui .b{background:rgba(0,0,0,var(--ga))}
  #pv-gui .p.c .b{display:none}
  #pv-gui .m{height:18px;line-height:18px;padding:0 6px;display:flex;justify-content:space-between;cursor:pointer;color:#ddd}
  #pv-gui .m:hover{background:rgba(255,255,255,.1)}
  #pv-gui .m.on{background:var(--accA);color:#fff}
  #pv-gui .m.act:active{background:var(--acc)}
  #pv-gui .m i{font-style:normal;color:#aaa;font-size:11px}
  #pv-gui .s{background:rgba(0,0,0,.35);border-left:2px solid var(--acc)}
  #pv-gui .s.x{display:none}
  #pv-gui .r{height:17px;line-height:17px;padding:0 6px 0 8px;font-size:12px;color:#ccc;display:flex;justify-content:space-between;cursor:pointer;position:relative}
  #pv-gui .r:hover{color:#fff}
  #pv-gui .r b{font-weight:normal;color:var(--acc)}
  #pv-gui .r.sl{cursor:ew-resize}
  #pv-gui .r.sl .f{position:absolute;left:0;top:0;bottom:0;background:var(--accA);z-index:0}
  #pv-gui .r.sl span{position:relative;z-index:1}
  #pv-gui .r input[type=color]{width:26px;height:13px;border:0;padding:0;background:none;cursor:pointer;margin-top:2px}
  #pv-gui .r .th{width:14px;height:14px;margin-top:1px;background:#222 center/contain no-repeat;border:1px solid #555}
  #pv-al{position:fixed;z-index:2147482995;pointer-events:none;font:14px/1 Arial,Helvetica,sans-serif;text-align:right;text-shadow:1px 1px 0 #000}
  #pv-al div{display:block;width:max-content;margin-left:auto;padding:2px 4px 2px 5px;border-right:2px solid}
  #pv-al small{color:#aaa;font-size:12px}
  #pv-wm{position:fixed;z-index:2147482995;pointer-events:none;font:bold 16px Arial,sans-serif;text-shadow:1px 1px 0 #000;color:#fff}
  #pv-toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:rgba(0,0,0,.75);border-left:3px solid #b04dff;
    color:#fff;padding:7px 12px;font:13px Arial,sans-serif;z-index:2147483001;opacity:0;transition:opacity .2s;pointer-events:none}
  #pv-sahur{position:fixed;left:50%;top:45%;transform:translate(-50%,-50%);z-index:2147482996;pointer-events:none;
    font:900 54px "Arial Black",Impact,sans-serif;color:#ffe2a8;-webkit-text-stroke:3px #3b210c;text-align:center;white-space:nowrap;opacity:0}
  #pv-sahur.go{animation:pvsahur 1.4s ease-out forwards}
  @keyframes pvsahur{0%{opacity:0;transform:translate(-50%,-50%) scale(.3) rotate(-8deg)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.15) rotate(4deg)}
    30%{transform:translate(-50%,-50%) scale(1) rotate(-2deg)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-60%) scale(1.05)}}
  #pv-stat{position:fixed;z-index:2147482995;pointer-events:none;font:12px/1.35 monospace;color:#fff;text-shadow:1px 1px 0 #000;white-space:pre}
  `;
  document.head.appendChild(style);

  const gui = document.createElement("div"); gui.id = "pv-gui"; document.body.appendChild(gui);
  const al = document.createElement("div"); al.id = "pv-al"; document.body.appendChild(al);
  const wm = document.createElement("div"); wm.id = "pv-wm"; document.body.appendChild(wm);
  const stat = document.createElement("div"); stat.id = "pv-stat"; document.body.appendChild(stat);
  const sahur = document.createElement("div"); sahur.id = "pv-sahur"; sahur.textContent = "TUNG TUNG TUNG SAHUR"; document.body.appendChild(sahur);
  const toastEl = document.createElement("div"); toastEl.id = "pv-toast"; document.body.appendChild(toastEl);
  let toastT;
  function toast(msg) { toastEl.textContent = msg; toastEl.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(() => (toastEl.style.opacity = 0), 2000); }
  function tungDeath() {
    sahur.classList.remove("go"); void sahur.offsetWidth; sahur.classList.add("go");
    if (val.tungSound) { tung(1); setTimeout(() => tung(1), 170); setTimeout(() => tung(1), 340); setTimeout(() => tung(0.7), 560); }
  }

  function applyAccent(hex) {
    gui.style.setProperty("--acc", hex);
    gui.style.setProperty("--accA", rgba(hex, 0.6));
    toastEl.style.borderLeftColor = hex;
  }
  applyAccent(val.accent);
  gui.style.setProperty("--ga", val.guiAlpha);

  /* ------------------------------------------------------------------ */
  /*  Modules                                                            */
  /* ------------------------------------------------------------------ */
  const CATS = ["Player", "Render", "Level", "Icon", "Fun", "Sprites", "Macro", "Perf", "Client"];
  const modules = [];
  function mod(cat, name, o = {}) { const m = Object.assign({ cat, name, type: "toggle", settings: [] }, o); modules.push(m); return m; }
  const getOn = (m) => (m.get ? !!m.get() : on(m.name));
  function setOn(m, v) {
    if (m.set) m.set(v); else cfg.on[m.name] = v;
    m.onToggle?.(v);
    if (on("Notifications") && m.cat !== "Client") toast(`${m.name} ${getOn(m) ? "enabled" : "disabled"}`);
    save();
  }
  const S = {
    slider: (label, key, min, max, step, fmt = (v) => v, onChange) => ({ t: "slider", label, key, min, max, step, fmt, onChange }),
    bool: (label, key, onChange) => ({ t: "bool", label, key, onChange }),
    color: (label, get, set) => ({ t: "color", label, get, set }),
    button: (label, fn) => ({ t: "button", label, fn }),
    native: (label, flag) => ({ t: "native", label, flag }),
    thumb: (mode) => ({ t: "thumb", mode }),
  };
  const nativeMod = (cat, name, flag, extra = {}) => mod(cat, name, Object.assign({ get: () => !!W[flag], set: (v) => { W[flag] = v; saveGame(); } }, extra));
  const invNative = (cat, name, flag) => mod(cat, name, { get: () => W[flag] === false, set: (v) => { W[flag] = !v; saveGame(); } });

  // Player
  mod("Player", "Noclip", { desc: "Pass through hazards (no Web Dashers labels)",
    suffix: () => (val.ncAccuracy ? `${ncAcc().toFixed(2)}% ${nc.deaths}` : ""),
    settings: [S.bool("Accuracy", "ncAccuracy"), S.bool("Death Flash", "ncFlash")] });
  mod("Player", "Speedhack", { suffix: () => val.speed.toFixed(2) + "x",
    settings: [S.slider("Speed", "speed", 0.1, 4, 0.05, (v) => v.toFixed(2) + "x")] });
  mod("Player", "AutoClicker", { suffix: () => val.cps + " CPS", settings: [S.slider("CPS", "cps", 1, 30, 1)] });
  mod("Player", "HoldJump", { desc: "Holds jump constantly" });
  mod("Player", "AirJump", { desc: "Jump in mid-air as cube" });
  mod("Player", "InstantRespawn", { suffix: () => val.respawn.toFixed(2) + "s",
    settings: [S.slider("Delay", "respawn", 0, 1, 0.05, (v) => v.toFixed(2) + "s")] });
  mod("Player", "Freeze", { desc: "Stops time (bind it to a key!)" });
  mod("Player", "AutoCheckpoint", { desc: "Places practice checkpoints automatically", suffix: () => val.ckpt + "s",
    settings: [S.slider("Every", "ckpt", 0.5, 10, 0.5, (v) => v.toFixed(1) + "s")] });
  mod("Player", "NoDeathEffect", { desc: "No explosion when you die",
    onToggle: (v) => { if (v) val.prevExplode = W.iconExplode; else if (val.prevExplode !== null) W.iconExplode = val.prevExplode; } });
  nativeMod("Player", "PracticeMusic", "practiceMusicSync");
  mod("Player", "Restart", { type: "action", fn: () => scene()?._restartLevel() });
  mod("Player", "KillSelf", { type: "action", fn: () => { if (playing()) scene()._player.killPlayer(); } });
  mod("Player", "Practice", { type: "action", fn: () => W._kbHandlers?.practice?.fn?.({}) });
  mod("Player", "InstantWin", { type: "action", fn: () => { const s = scene(); if (s && !s._menuActive) s._triggerEndPortal(); } });

  // Render
  nativeMod("Render", "Hitboxes", "showHitboxes", { settings: [S.native("Trail", "showHitboxTrail"), S.native("On Death", "hitboxesOnDeath")] });
  mod("Render", "HidePlayer");
  mod("Render", "PlayerOpacity", { suffix: () => Math.round(val.opacity * 100) + "%",
    settings: [S.slider("Opacity", "opacity", 0, 1, 0.05, (v) => Math.round(v * 100) + "%")] });
  nativeMod("Render", "SolidWave", "solidWave");
  invNative("Render", "NoParticles", "enableParticles");
  invNative("Render", "NoGlow", "showGlow");
  nativeMod("Render", "LowDetail", "enableLDM");
  nativeMod("Render", "Accurate%", "percentageDecimals");
  invNative("Render", "HidePercent", "showPercentage");
  nativeMod("Render", "ProgressBar", "progressBar");
  mod("Render", "ShowFPS", { get: () => !!scene()?._fpsText?.visible, set: (v) => { const s = scene(); if (s?._fpsText) s._fpsText.visible = v; W.showFPS = v; saveGame(); } });
  nativeMod("Render", "ShowCPS", "showCPS");
  mod("Render", "HideAttempts");
  nativeMod("Render", "HidePauseBtn", "hidePauseBtn");
  nativeMod("Render", "HidePracticeUI", "hidePracticeUI");
  mod("Render", "StatusHUD", { desc: "Percent, attempt, mode, speed" });

  // Level
  mod("Level", "UnlockAll", { desc: "Unlock every level, including hidden ones like The Challenge. Reopen the level select after toggling." });
  mod("Level", "CoinESP", { desc: "Boxes, tracers and labels on every coin", suffix: () => coinCount(),
    settings: [S.bool("Boxes", "espBoxes"), S.bool("Tracers", "espTracers"), S.bool("Labels", "espLabels"), S.bool("Show Collected", "espCollected")] });
  mod("Level", "XRay", { desc: "See-through level", suffix: () => Math.round(val.xray * 100) + "%",
    settings: [S.slider("Opacity", "xray", 0.05, 0.9, 0.05, (v) => Math.round(v * 100) + "%")] });
  mod("Level", "Zoom", { suffix: () => val.zoom.toFixed(2) + "x", settings: [S.slider("Zoom", "zoom", 0.4, 2.5, 0.05, (v) => v.toFixed(2) + "x")] });
  mod("Level", "NoBackground");
  mod("Level", "NoGround");
  nativeMod("Level", "SmartStartPos", "smartStartPos");

  // Icon
  mod("Icon", "RainbowIcon", { settings: [S.slider("Speed", "rainbowSpeed", 0.05, 3, 0.05, (v) => v.toFixed(2))] });
  mod("Icon", "Colors", { type: "group", settings: [
    S.color("Primary", () => intToHex(W.mainColor ?? 0x04ff00), (h) => setColor("main", h)),
    S.color("Secondary", () => intToHex(W.secondaryColor ?? 0x00fbff), (h) => setColor("secondary", h)),
    S.color("Glow", () => intToHex(W.iconGlowColor ?? 0x7dff00), (h) => setColor("glow", h)),
    S.button("Swap Colors", () => { const a = intToHex(W.mainColor), b = intToHex(W.secondaryColor); setColor("main", b); setColor("secondary", a); }),
  ] });
  mod("Icon", "IconGlow", { get: () => !!W.iconGlowEnabled, set: (v) => {
    W.iconGlowEnabled = v; localStorage.setItem("iconGlowEnabled", String(v)); applyTints();
    for (const p of players()) try { p.setHidden(true); p.setHidden(false); } catch (e) {}
  } });
  nativeMod("Icon", "StartPosSwitch", "startPosSwitcher");

  // Fun
  mod("Fun", "TungTung", { desc: "Every icon becomes Tung Tung Tung Sahur",
    settings: [S.bool("Ships/UFO Only", "tungShipsOnly"), S.bool("Tung Sound", "tungSound"), S.bool("Sahur On Death", "tungDeath"),
      S.button("Tung!", () => tung(1))] });
  mod("Fun", "DrunkCam", { settings: [S.slider("Intensity", "drunk", 0.2, 4, 0.1, (v) => v.toFixed(1))] });
  mod("Fun", "UpsideDown");
  mod("Fun", "Earthquake", { settings: [S.slider("Intensity", "quake", 0.2, 4, 0.1, (v) => v.toFixed(1))] });
  mod("Fun", "Disco", { desc: "Strobe background + ground colors" });
  mod("Fun", "Spinny", { desc: "Icon spins constantly", settings: [S.slider("Speed", "spin", 0.2, 8, 0.1, (v) => v.toFixed(1))] });
  mod("Fun", "BigIcon", { settings: [S.slider("Scale", "iconScale", 0.3, 3, 0.05, (v) => v.toFixed(2) + "x")] });
  mod("Fun", "Jelly", { desc: "Wobbly squishy icon" });
  mod("Fun", "PartyMode", { desc: "Confetti on every jump and death", settings: [S.slider("Confetti", "confetti", 5, 120, 5)] });
  mod("Fun", "TungRain", { desc: "It is raining Tung Tung Tung Sahurs", settings: [S.slider("Rate", "rainRate", 0.5, 15, 0.5, (v) => v + "/s")] });
  mod("Fun", "ColorJump", { desc: "Random icon colors on every jump" });
  mod("Fun", "DeathBoom", { desc: "Big bass boom when you die" });
  mod("Fun", "MirrorScreen", { desc: "Flips the whole screen (clicks get mirrored too)" });
  mod("Fun", "Inverted");
  mod("Fun", "Noir", { desc: "Black and white" });
  mod("Fun", "HueShift", { desc: "Colors cycle forever" });
  mod("Fun", "VHS", { desc: "Old tape look with scanlines" });
  mod("Fun", "BarrelRoll", { type: "action", fn: () => { rollT = 1; } });

  // Sprites
  mod("Sprites", "CustomSprites", { desc: "Use your own images for icons",
    settings: [S.slider("Size", "spriteSize", 0.3, 2.5, 0.05, (v) => v.toFixed(2) + "x"), S.bool("Keep Aspect", "keepAspect"), S.bool("Cube For All", "cubeForAll")] });
  for (const m of MODES) {
    mod("Sprites", m[0].toUpperCase() + m.slice(1), {
      noList: true,
      get: () => !!spriteSrc[m] && val.spriteOn[m] !== false,
      set: (v) => { if (!spriteSrc[m]) { toast("Right click to set a " + m + " sprite"); return; } val.spriteOn[m] = v; },
      settings: [S.thumb(m),
        S.button("File...", () => pickFile(m)),
        S.button("URL...", () => { const u = prompt("Image URL for " + m + ":"); if (u) setSprite(m, u.trim()).then(() => { toast(m + " sprite set"); refresh(); }).catch((e) => toast(e.message)); }),
        S.button("Clear", () => { clearSprite(m); toast(m + " cleared"); refresh(); })],
    });
  }

  // Macro
  mod("Macro", "Record", { type: "action", fn: () => { scene()._startMacroRecording(); toast("Recording. Restart the level to begin"); } });
  mod("Macro", "StopRecord", { type: "action", fn: () => { scene()._stopMacroRecording(); toast("Recording stopped"); } });
  mod("Macro", "Play", { type: "action", fn: () => {
    const s = scene(), mb = s._macroBot || W.macroBot;
    if (!mb || !mb.frames?.length) return toast("No macro loaded");
    s._startMacroPlayback(mb.exportObject()); toast("Playback armed. Restart the level");
  } });
  mod("Macro", "StopPlay", { type: "action", fn: () => { scene()._stopMacroPlayback(); toast("Playback stopped"); } });
  mod("Macro", "Export", { type: "action", fn: () => scene()._exportMacroFile() });
  mod("Macro", "Import", { type: "action", fn: () => scene()._importMacroFile() });

  // Perf
  mod("Perf", "FPSBoost", { desc: "LDM on, glow off, particles off, tight culling",
    onToggle: (v) => {
      if (v) {
        val.fpsPrev = { enableLDM: !!W.enableLDM, showGlow: W.showGlow !== false, enableParticles: W.enableParticles !== false, cullDistance: W.cullDistance ?? 3 };
        W.enableLDM = true; W.showGlow = false; W.enableParticles = false; W.cullDistance = val.cull;
      } else if (val.fpsPrev) {
        Object.assign(W, val.fpsPrev); val.fpsPrev = null;
      }
      saveGame();
    },
    settings: [S.slider("Cull Distance", "cull", 1, 3, 1, (v) => v, (v) => { if (on("FPSBoost")) { W.cullDistance = v; saveGame(); } })] });
  mod("Perf", "LiteMenu", { desc: "Freeze the black hole animation on the main menu", get: () => !!W.pvLiteMenu, set: (v) => { W.pvLiteMenu = v; } });

  // Client
  mod("Client", "Notifications", { noList: true, desc: "Popup when a module is toggled" });
  mod("Client", "ArrayList", { noList: true, settings: [S.bool("Rainbow", "arrayRainbow"), S.bool("Background", "arrayBg")] });
  mod("Client", "Watermark", { noList: true });
  mod("Client", "HideWDLabels", { noList: true, desc: "Hide Web Dashers' Noclip/Accuracy/Deaths/Botted text" });
  mod("Client", "ClickGUI", { type: "group", settings: [
    S.color("Accent", () => val.accent, (h) => { val.accent = h; applyAccent(h); save(); }),
    S.bool("Rainbow GUI", "guiRainbow", (v) => { if (!v) applyAccent(val.accent); }),
    S.slider("Opacity", "guiAlpha", 0.2, 1, 0.05, (v) => Math.round(v * 100) + "%", (v) => gui.style.setProperty("--ga", v)),
    S.button("Menu Key: ", null),
    S.button("Reset Layout", () => { cfg.pos = {}; cfg.collapsed = {}; save(); layout(); }),
    S.button("Reset Everything", () => {
      if (!confirm("Reset all projectVOID settings and sprites?")) return;
      localStorage.removeItem(CFG_KEY); for (const m of MODES) localStorage.removeItem(SPRITE_KEY(m)); location.reload();
    }),
  ] });

  const fileIn = document.createElement("input");
  fileIn.type = "file"; fileIn.accept = "image/*";
  let pendingMode = null;
  function pickFile(m) { pendingMode = m; fileIn.click(); }
  fileIn.onchange = () => {
    const f = fileIn.files?.[0]; fileIn.value = "";
    if (!f || !pendingMode) return;
    const m = pendingMode, rd = new FileReader();
    rd.onload = () => setSprite(m, rd.result).then(() => { toast(m + " sprite set"); refresh(); }).catch((e) => toast(e.message));
    rd.readAsDataURL(f);
  };

  /* ------------------------------------------------------------------ */
  /*  Build GUI                                                          */
  /* ------------------------------------------------------------------ */
  const refreshers = [];
  const panels = {};
  let listening = null; // {fn}

  function keyName(code) {
    if (!code) return "NONE";
    return code.replace(/^Key/, "").replace(/^Digit/, "").replace(/Left$|Right$/, (s) => s === "Right" ? "R" : "L").toUpperCase();
  }

  function buildSetting(m, s, box) {
    const r = document.createElement("div");
    r.className = "r";
    if (s.t === "slider") {
      r.classList.add("sl");
      r.innerHTML = `<div class="f"></div><span>${s.label}</span><span class="v"></span>`;
      const f = r.querySelector(".f"), v = r.querySelector(".v");
      const upd = () => { const x = val[s.key]; f.style.width = ((x - s.min) / (s.max - s.min)) * 100 + "%"; v.textContent = s.fmt(x); };
      const setFrom = (e) => {
        const rect = r.getBoundingClientRect();
        let x = s.min + Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)) * (s.max - s.min);
        x = Math.round(x / s.step) * s.step;
        x = +Math.max(s.min, Math.min(s.max, x)).toFixed(4);
        val[s.key] = x; s.onChange?.(x); save(); upd();
      };
      r.onpointerdown = (e) => {
        e.preventDefault(); setFrom(e);
        const mv = (ev) => setFrom(ev);
        const up = () => { removeEventListener("pointermove", mv); removeEventListener("pointerup", up); };
        addEventListener("pointermove", mv); addEventListener("pointerup", up);
      };
      refreshers.push(upd); upd();
    } else if (s.t === "bool" || s.t === "native") {
      r.innerHTML = `<span>${s.label}</span><b></b>`;
      const b = r.querySelector("b");
      const get = () => (s.t === "native" ? !!W[s.flag] : !!val[s.key]);
      const upd = () => { b.textContent = get() ? "ON" : "OFF"; b.style.color = get() ? "" : "#777"; };
      r.onclick = () => {
        const nv = !get();
        if (s.t === "native") { W[s.flag] = nv; saveGame(); } else { val[s.key] = nv; s.onChange?.(nv); save(); }
        upd();
      };
      refreshers.push(upd); upd();
    } else if (s.t === "color") {
      r.innerHTML = `<span>${s.label}</span><input type="color">`;
      const inp = r.querySelector("input");
      const upd = () => { if (document.activeElement !== inp) inp.value = s.get(); };
      inp.oninput = () => s.set(inp.value);
      refreshers.push(upd); upd();
    } else if (s.t === "button") {
      r.innerHTML = `<span>${s.label}</span><b>›</b>`;
      if (s.label.startsWith("Menu Key")) {
        const sp = r.querySelector("span");
        const upd = () => (sp.textContent = "Menu Key: " + keyName(cfg.menuKey));
        r.onclick = () => {
          sp.textContent = "Press a key...";
          listening = (code) => { if (code !== "Escape") cfg.menuKey = code; save(); upd(); };
        };
        refreshers.push(upd); upd();
      } else r.onclick = () => { try { s.fn(); } catch (e) { toast("Error: " + e.message); } };
    } else if (s.t === "thumb") {
      r.innerHTML = `<span>Image</span><div class="th"></div>`;
      const th = r.querySelector(".th");
      const upd = () => (th.style.backgroundImage = spriteSrc[s.mode] ? `url(${spriteSrc[s.mode]})` : "none");
      refreshers.push(upd); upd();
    }
    box.appendChild(r);
  }

  function buildModule(m, body) {
    const row = document.createElement("div");
    row.className = "m" + (m.type === "action" ? " act" : "");
    if (m.desc) row.title = m.desc;
    const hasSet = m.settings.length || m.type !== "group";
    row.innerHTML = `<span>${m.name}</span><i>${m.type === "group" ? "+" : hasSet ? "..." : ""}</i>`;
    body.appendChild(row);
    const box = document.createElement("div");
    box.className = "s x";
    body.appendChild(box);
    for (const s of m.settings) buildSetting(m, s, box);
    if (m.type !== "group") {
      // bind row
      const r = document.createElement("div");
      r.className = "r";
      r.innerHTML = `<span>Bind</span><b></b>`;
      const b = r.querySelector("b");
      const upd = () => (b.textContent = keyName(cfg.binds[m.name]));
      r.onclick = () => {
        b.textContent = "...";
        listening = (code) => {
          if (code === "Escape" || code === "Backspace" || code === "Delete") delete cfg.binds[m.name];
          else cfg.binds[m.name] = code;
          save(); upd();
        };
      };
      refreshers.push(upd); upd();
      box.appendChild(r);
    }
    const upd = () => row.classList.toggle("on", m.type === "toggle" && getOn(m));
    row.onclick = () => {
      if (m.type === "group") { box.classList.toggle("x"); row.querySelector("i").textContent = box.classList.contains("x") ? "+" : "-"; return; }
      trigger(m);
      upd();
    };
    row.oncontextmenu = (e) => { e.preventDefault(); box.classList.toggle("x"); };
    refreshers.push(upd); upd();
  }

  function trigger(m) {
    if (m.type === "action") { try { m.fn(); } catch (e) { toast("Error: " + e.message); } }
    else if (m.type === "toggle") setOn(m, !getOn(m));
  }

  function layout() {
    let i = 0;
    const perRow = Math.max(1, Math.floor((innerWidth - 10) / 158));
    for (const cat of CATS) {
      const p = panels[cat];
      const pos = cfg.pos[cat] || { x: 10 + (i % perRow) * 158, y: 10 + Math.floor(i / perRow) * 330 };
      p.style.left = pos.x + "px"; p.style.top = pos.y + "px";
      p.classList.toggle("c", !!cfg.collapsed[cat]);
      i++;
    }
  }

  for (const cat of CATS) {
    const p = document.createElement("div");
    p.className = "p";
    p.innerHTML = `<div class="h"><span>${cat}</span><i></i></div><div class="b"></div>`;
    const h = p.querySelector(".h"), body = p.querySelector(".b");
    const ii = h.querySelector("i");
    const updI = () => (ii.textContent = p.classList.contains("c") ? "+" : "-");
    h.onpointerdown = (e) => {
      if (e.button !== 0) return;
      const sx = e.clientX - p.offsetLeft, sy = e.clientY - p.offsetTop;
      let moved = false;
      const mv = (ev) => {
        moved = true;
        p.style.left = Math.max(0, Math.min(innerWidth - 40, ev.clientX - sx)) + "px";
        p.style.top = Math.max(0, Math.min(innerHeight - 20, ev.clientY - sy)) + "px";
      };
      const up = () => {
        removeEventListener("pointermove", mv); removeEventListener("pointerup", up);
        if (moved) { cfg.pos[cat] = { x: p.offsetLeft, y: p.offsetTop }; save(); }
      };
      addEventListener("pointermove", mv); addEventListener("pointerup", up);
    };
    h.oncontextmenu = (e) => { e.preventDefault(); p.classList.toggle("c"); cfg.collapsed[cat] = p.classList.contains("c"); updI(); save(); };
    for (const m of modules.filter((x) => x.cat === cat)) buildModule(m, body);
    gui.appendChild(p);
    panels[cat] = p;
    refreshers.push(updI);
  }
  layout();

  function refresh() { for (const f of refreshers) try { f(); } catch (e) {} }

  /* ------------------------------------------------------------------ */
  /*  Keys                                                               */
  /* ------------------------------------------------------------------ */
  let open = false;
  function setOpen(v) { open = v; gui.classList.toggle("open", v); if (v) refresh(); }
  addEventListener("keydown", (e) => {
    if (listening) {
      e.preventDefault(); e.stopImmediatePropagation();
      const fn = listening; listening = null; fn(e.code); refresh();
      return;
    }
    const t = document.activeElement;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA") && t.type !== "color") return;
    if (e.code === cfg.menuKey && !e.repeat) {
      e.preventDefault(); e.stopImmediatePropagation();
      setOpen(!open);
      return;
    }
    if (e.repeat) return;
    for (const m of modules) {
      if (cfg.binds[m.name] === e.code) { trigger(m); refresh(); }
    }
  }, true);

  /* ------------------------------------------------------------------ */
  /*  HUD loop: ArrayList, watermark, status, rainbow GUI               */
  /* ------------------------------------------------------------------ */
  let lastSig = "", alRows = [], lastRefresh = 0;
  let rectCache = null, rectT = 0;
  function canvasRect() {
    const now = performance.now();
    if (rectCache && now - rectT < 250) return rectCache;
    rectT = now;
    const c = scene()?.game?.canvas || document.querySelector("canvas");
    rectCache = c ? c.getBoundingClientRect() : { left: 0, top: 0, right: innerWidth, bottom: innerHeight, width: innerWidth, height: innerHeight };
    return rectCache;
  }
  addEventListener("resize", () => { rectCache = null; });

  // effects overlay (confetti + tung rain)
  const fxParts = [];
  const fx = document.createElement("canvas");
  fx.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147482994";
  document.body.appendChild(fx);
  const fxc = fx.getContext("2d");
  let fxDirty = false, rainAcc = 0, tungImg = null, lastFxT = 0;
  function stepFx(t) {
    const dt = Math.min(0.05, (t - lastFxT) / 1000 || 0.016);
    lastFxT = t;
    if (on("TungRain")) {
      tungImg = tungImg || drawTung(128);
      rainAcc += dt * val.rainRate;
      while (rainAcc >= 1) {
        rainAcc--;
        fxParts.push({ k: "t", x: Math.random() * innerWidth, y: -100, vx: (Math.random() - 0.5) * 1.5, vy: 2 + Math.random() * 3,
          r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.12, w: 50 + Math.random() * 60, life: 20 });
      }
    }
    if (!fxParts.length) { if (fxDirty) { fxc.clearRect(0, 0, fx.width, fx.height); fxDirty = false; } return; }
    if (fx.width !== innerWidth || fx.height !== innerHeight) { fx.width = innerWidth; fx.height = innerHeight; }
    fxc.clearRect(0, 0, fx.width, fx.height);
    fxDirty = true;
    const k = dt * 60;
    for (let i = fxParts.length - 1; i >= 0; i--) {
      const q = fxParts[i];
      q.life -= dt;
      if (q.k === "c") { q.vy += 0.25 * k; q.vx *= Math.pow(0.99, k); }
      q.x += q.vx * k; q.y += q.vy * k; q.r += q.vr * k;
      if (q.life <= 0 || q.y > innerHeight + 150) { fxParts.splice(i, 1); continue; }
      fxc.save();
      fxc.translate(q.x, q.y); fxc.rotate(q.r);
      if (q.k === "c") {
        fxc.globalAlpha = Math.min(1, q.life * 1.5);
        fxc.fillStyle = q.col;
        fxc.fillRect(-q.w / 2, -q.h / 2, q.w, q.h);
      } else if (tungImg) {
        fxc.drawImage(tungImg, -q.w / 2, -q.w / 2, q.w, q.w);
      }
      fxc.restore();
    }
    if (fxParts.length > 600) fxParts.splice(0, fxParts.length - 600);
  }

  // screen filters
  const vhs = document.createElement("div");
  vhs.style.cssText = "position:fixed;pointer-events:none;z-index:2147482993;display:none;mix-blend-mode:multiply;" +
    "background:repeating-linear-gradient(to bottom,rgba(0,0,0,.0) 0,rgba(0,0,0,.0) 2px,rgba(0,0,0,.35) 3px,rgba(0,0,0,.0) 4px)";
  document.body.appendChild(vhs);
  let lastFilter = null, lastTransform = null;
  function stepFilters(tt) {
    const c = scene()?.game?.canvas;
    if (!c) return;
    const parts = [];
    if (on("Inverted")) parts.push("invert(1) hue-rotate(180deg)");
    if (on("Noir")) parts.push("grayscale(1) contrast(1.3)");
    if (on("HueShift")) parts.push(`hue-rotate(${Math.round((tt * 90) % 360)}deg)`);
    if (on("VHS")) parts.push("saturate(1.7) contrast(1.15) blur(0.6px)");
    const f = parts.join(" ");
    if (f !== lastFilter) { c.style.filter = f; lastFilter = f; }
    const tr = on("MirrorScreen") ? "scaleX(-1)" : "";
    if (tr !== lastTransform) { c.style.transform = tr; lastTransform = tr; }
    if (on("VHS")) {
      const r = canvasRect();
      vhs.style.display = "";
      vhs.style.left = r.left + "px"; vhs.style.top = r.top + "px"; vhs.style.width = r.width + "px"; vhs.style.height = r.height + "px";
      vhs.style.opacity = 0.75 + Math.random() * 0.25;
    } else vhs.style.display = "none";
  }
  function loop(t) {
    try { hookScene(); } catch (e) {}
    const rect = canvasRect();
    const tt = t / 1000;
    if (val.guiRainbow) applyAccent(intToHex(hsv((tt * 0.12) % 1, 0.7, 1)));

    // ArrayList
    if (on("ArrayList") && scene()) {
      const list = modules.filter((m) => m.type === "toggle" && !m.noList && m.cat !== "Client" && getOn(m))
        .map((m) => ({ m, name: m.name, sfx: m.suffix ? m.suffix() : "" }));
      const sig = list.map((x) => x.name).join("|");
      if (sig !== lastSig) {
        lastSig = sig;
        al.innerHTML = "";
        const meas = document.createElement("canvas").getContext("2d");
        meas.font = "14px Arial";
        list.sort((a, b) => meas.measureText(b.name + " " + b.sfx).width - meas.measureText(a.name + " " + a.sfx).width);
        alRows = list.map((x) => {
          const d = document.createElement("div");
          al.appendChild(d);
          return { d, m: x.m };
        });
      }
      alRows.forEach((r, i) => {
        const sfx = r.m.suffix ? r.m.suffix() : "";
        const html = r.m.name + (sfx ? ` <small>${sfx}</small>` : "");
        if (r.d.__h !== html) { r.d.innerHTML = html; r.d.__h = html; }
        const col = val.arrayRainbow ? `hsl(${(tt * 60 + i * 18) % 360},90%,65%)` : val.accent;
        r.d.style.color = col;
        r.d.style.borderRightColor = col;
        r.d.style.background = val.arrayBg ? "rgba(0,0,0,.45)" : "transparent";
      });
      al.style.display = "";
      al.style.top = rect.top + 4 + "px";
      al.style.right = innerWidth - rect.right + 4 + "px";
    } else al.style.display = "none";

    // Watermark
    if (on("Watermark")) {
      wm.style.display = "";
      wm.style.left = rect.left + 6 + "px"; wm.style.top = rect.top + 4 + "px";
      const c = val.arrayRainbow ? `hsl(${(tt * 60) % 360},90%,65%)` : val.accent;
      wm.innerHTML = `<span style="color:${c}">p</span>rojectVOID`;
    } else wm.style.display = "none";

    // Status HUD
    const s = scene();
    if (on("StatusHUD") && s && s._level && !W.isEditor && !s._menuActive) {
      const st = s._state || {};
      const pct = Math.max(0, Math.min(100, (s._playerWorldX / s._level.endXPos) * 100)) || 0;
      const mode = st.isFlying ? "Ship" : st.isBall ? "Ball" : st.isUfo ? "UFO" : st.isWave ? "Wave" : st.isRobot ? "Robot" : st.isSpider ? "Spider" : st.isSwing ? "Swing" : "Cube";
      stat.textContent = `${pct.toFixed(2)}%  Attempt ${s._levelAttempts ?? "?"}\n${mode}${st.isMini ? " (mini)" : ""}  ${(W.speedHack || 1).toFixed(2)}x`;
      stat.style.left = rect.left + 6 + "px"; stat.style.top = rect.bottom - 40 + "px";
      stat.style.display = "";
    } else stat.style.display = "none";

    try { stepFx(t); stepFilters(tt); } catch (e) {}
    if (open && t - lastRefresh > 300) { lastRefresh = t; refresh(); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();

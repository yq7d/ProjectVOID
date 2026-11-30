// projectVOID theme: black-hole main menu + loading screen.
// Wraps UIScene._createMenuUI and BootScene.preload so the upstream Web Dashers
// code stays (almost) untouched.
(function () {
  "use strict";

  const VOID = { accent: 0xb04dff, accentCss: "#b04dff", glow: "#e2b8ff" };
  window.projectVOID = VOID;
  const ADD = () => (window.Phaser ? Phaser.BlendModes.ADD : 1);
  const rand = (a, b) => a + Math.random() * (b - a);

  /* ------------------------------------------------------------------ */
  /*  Procedural textures (generated once per texture manager)          */
  /* ------------------------------------------------------------------ */
  function canvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h || w;
    return [c, c.getContext("2d")];
  }

  function drawDisk(S) {
    const [c, g] = canvas(S);
    const m = S / 2, ri = S * 0.16, ro = S * 0.5;
    const grad = g.createRadialGradient(m, m, ri, m, m, ro);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.06, "rgba(255,215,255,.95)");
    grad.addColorStop(0.2, "rgba(225,120,255,.8)");
    grad.addColorStop(0.45, "rgba(130,50,235,.45)");
    grad.addColorStop(0.75, "rgba(60,20,160,.15)");
    grad.addColorStop(1, "rgba(10,0,40,0)");
    g.fillStyle = grad;
    g.beginPath(); g.arc(m, m, ro, 0, Math.PI * 2); g.arc(m, m, ri, 0, Math.PI * 2, true); g.fill("evenodd");
    // swirling streaks
    g.globalCompositeOperation = "lighter";
    g.lineCap = "round";
    for (let i = 0; i < 1400; i++) {
      const t = Math.pow(Math.random(), 1.7);
      const r = ri + (ro - ri) * t;
      const a0 = Math.random() * Math.PI * 2;
      const len = rand(0.15, 1.1) * (1 - t * 0.5);
      const hue = 285 - t * 40 + rand(-15, 15);
      const light = 92 - t * 40;
      g.strokeStyle = `hsla(${hue},100%,${light}%,${(1 - t) * 0.35 + 0.03})`;
      g.lineWidth = rand(0.4, 2.4) * (1.4 - t);
      g.beginPath(); g.arc(m, m, r, a0, a0 + len); g.stroke();
    }
    // dark dust lanes
    g.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 120; i++) {
      const r = ri + (ro - ri) * Math.random();
      const a0 = Math.random() * Math.PI * 2;
      g.strokeStyle = `rgba(0,0,0,${rand(0.15, 0.45)})`;
      g.lineWidth = rand(1, 4);
      g.beginPath(); g.arc(m, m, r, a0, a0 + rand(0.3, 1.5)); g.stroke();
    }
    return c;
  }

  function drawHalo(S) {
    const [c, g] = canvas(S);
    const m = S / 2;
    const grad = g.createRadialGradient(m, m, S * 0.26, m, m, S * 0.5);
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(0.08, "rgba(255,255,255,1)");
    grad.addColorStop(0.16, "rgba(240,170,255,.85)");
    grad.addColorStop(0.4, "rgba(150,60,255,.35)");
    grad.addColorStop(1, "rgba(60,0,140,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);
    g.globalCompositeOperation = "destination-out";
    g.beginPath(); g.arc(m, m, S * 0.26, 0, Math.PI * 2); g.fill();
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 300; i++) {
      const r = S * rand(0.28, 0.36);
      const a0 = Math.random() * Math.PI * 2;
      g.strokeStyle = `hsla(${rand(270, 310)},100%,85%,${rand(0.05, 0.25)})`;
      g.lineWidth = rand(0.5, 1.6);
      g.beginPath(); g.arc(m, m, r, a0, a0 + rand(0.2, 0.9)); g.stroke();
    }
    return c;
  }

  function drawGlow(S) {
    const [c, g] = canvas(S);
    const m = S / 2;
    const grad = g.createRadialGradient(m, m, 0, m, m, m);
    grad.addColorStop(0, "rgba(190,90,255,.9)");
    grad.addColorStop(0.25, "rgba(120,40,230,.45)");
    grad.addColorStop(0.6, "rgba(50,10,140,.15)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);
    return c;
  }

  function drawStars(S) {
    const [c, g] = canvas(S);
    g.globalCompositeOperation = "lighter";
    for (let i = 0; i < 7; i++) {
      const x = rand(0, S), y = rand(0, S), r = rand(S * 0.12, S * 0.3);
      const neb = g.createRadialGradient(x, y, 0, x, y, r);
      const hue = rand(250, 320);
      neb.addColorStop(0, `hsla(${hue},90%,45%,.16)`);
      neb.addColorStop(1, "hsla(0,0%,0%,0)");
      g.fillStyle = neb;
      g.fillRect(0, 0, S, S);
    }
    for (let i = 0; i < 1100; i++) {
      const x = rand(0, S), y = rand(0, S);
      const big = Math.random() < 0.05;
      const r = big ? rand(1.2, 2.2) : rand(0.3, 1.1);
      g.fillStyle = `hsla(${rand(200, 320)},${rand(0, 60)}%,${rand(80, 100)}%,${rand(0.35, 1)})`;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      if (big) {
        g.fillStyle = "rgba(255,255,255,.15)";
        g.fillRect(x - r * 4, y - 0.4, r * 8, 0.8);
        g.fillRect(x - 0.4, y - r * 4, 0.8, r * 8);
      }
    }
    return c;
  }

  function drawDot(S) {
    const [c, g] = canvas(S);
    const m = S / 2;
    const grad = g.createRadialGradient(m, m, 0, m, m, m);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.4, "rgba(255,255,255,.5)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, S, S);
    return c;
  }

  function ensureTextures(scene) {
    const T = scene.textures;
    const add = (k, fn) => { if (!T.exists(k)) T.addCanvas(k, fn()); };
    add("pv_disk", () => drawDisk(512));
    add("pv_halo", () => drawHalo(512));
    add("pv_glow", () => drawGlow(256));
    add("pv_stars", () => drawStars(1024));
    add("pv_dot", () => drawDot(16));
  }

  /* ------------------------------------------------------------------ */
  /*  Logo                                                               */
  /* ------------------------------------------------------------------ */
  function makeLogoTexture(scene) {
    if (scene.textures.exists("pv_logo")) return "pv_logo";
    let w = 900, h = 130;
    try {
      const f = scene.textures.getFrame("GJ_WebSheet", "GJ_logo_001.png");
      if (f) { w = f.realWidth || f.width; h = f.realHeight || f.height; }
    } catch (e) {}
    const [c, ctx] = canvas(w, h);
    ctx.textBaseline = "middle";
    const big = Math.floor(h * 0.9);
    const small = Math.floor(big * 0.4);
    const fBig = `900 ${big}px "Arial Black", Impact, sans-serif`;
    const fSmall = `800 italic ${small}px "Arial Black", Impact, sans-serif`;
    ctx.font = fBig;
    const wV = ctx.measureText("V").width, wI = ctx.measureText("I").width, wD = ctx.measureText("D").width;
    const ringD = big * 0.8;
    ctx.font = fSmall;
    const wProj = ctx.measureText("project").width;
    const gap = small * 0.3, sp = big * 0.04;
    const total = wProj + gap + wV + sp + ringD + sp + wI + sp + wD;
    const k = Math.min(1, (w * 0.96) / total);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(k, k);
    let x = -total / 2;

    ctx.font = fSmall;
    ctx.fillStyle = VOID.glow;
    ctx.shadowColor = VOID.accentCss; ctx.shadowBlur = 14;
    ctx.fillText("project", x, big * 0.2);
    x += wProj + gap;

    const letter = (ch, lx) => {
      ctx.font = fBig;
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = "#00e5ff"; ctx.fillText(ch, lx - big * 0.035, 0);
      ctx.fillStyle = "#ff2bd6"; ctx.fillText(ch, lx + big * 0.035, 0);
      ctx.globalAlpha = 1;
      const gr = ctx.createLinearGradient(0, -big / 2, 0, big / 2);
      gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.5, VOID.glow); gr.addColorStop(1, VOID.accentCss);
      ctx.lineWidth = Math.max(4, big * 0.08); ctx.lineJoin = "round";
      ctx.strokeStyle = "#0b0014"; ctx.strokeText(ch, lx, 0);
      ctx.shadowColor = VOID.accentCss; ctx.shadowBlur = 18;
      ctx.fillStyle = gr; ctx.fillText(ch, lx, 0);
    };
    letter("V", x); x += wV + sp;

    // the "O" is a tiny black hole
    const cxO = x + ringD / 2, rO = ringD / 2;
    ctx.shadowBlur = 0;
    const halo = ctx.createRadialGradient(cxO, 0, rO * 0.55, cxO, 0, rO * 1.05);
    halo.addColorStop(0, "rgba(255,255,255,1)");
    halo.addColorStop(0.25, "rgba(240,170,255,1)");
    halo.addColorStop(0.7, "rgba(150,60,255,.8)");
    halo.addColorStop(1, "rgba(80,0,160,0)");
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(cxO, 0, rO * 1.05, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#000";
    ctx.beginPath(); ctx.arc(cxO, 0, rO * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.translate(cxO, 0); ctx.rotate(-0.25); ctx.scale(1, 0.22);
    const disk = ctx.createRadialGradient(0, 0, rO * 0.55, 0, 0, rO * 1.55);
    disk.addColorStop(0, "rgba(255,240,255,1)");
    disk.addColorStop(0.5, "rgba(210,110,255,.85)");
    disk.addColorStop(1, "rgba(90,20,200,0)");
    ctx.fillStyle = disk;
    ctx.beginPath(); ctx.arc(0, 0, rO * 1.55, 0, Math.PI); ctx.arc(0, 0, rO * 0.6, Math.PI, 0, true); ctx.fill();
    ctx.restore();
    x += ringD + sp;

    letter("I", x); x += wI + sp;
    letter("D", x);

    ctx.globalCompositeOperation = "destination-out";
    for (let i = 0; i < 5; i++) {
      const sy = rand(-big / 2, big / 2);
      ctx.fillRect(-total / 2 + wProj + gap, sy, total, rand(1, big * 0.03));
    }
    ctx.restore();
    scene.textures.addCanvas("pv_logo", c);
    return "pv_logo";
  }

  /* ------------------------------------------------------------------ */
  /*  Black hole                                                         */
  /* ------------------------------------------------------------------ */
  function createBlackHole(scene, x, y, R, baseDepth, opts = {}) {
    ensureTextures(scene);
    const objs = [];
    const add = (o) => { o.setScrollFactor?.(0); objs.push(o); return o; };
    const tilt = opts.tilt || 0.3;
    const sw = scene.scale?.width || 1280, sh = scene.scale?.height || 720;

    const stars = add(scene.add.image(x, y, "pv_stars").setDepth(baseDepth)
      .setScale((Math.hypot(sw, sh) * 1.15) / 1024).setAlpha(0.9));
    const glow = add(scene.add.image(x, y, "pv_glow").setDepth(baseDepth + 0.1)
      .setScale((R * 7.5) / 256).setBlendMode(ADD()).setAlpha(0.6));

    const kDisk = (R * 1.15) / (0.16 * 512);
    const backC = add(scene.add.container(x, y).setDepth(baseDepth + 0.2).setScale(1, tilt));
    const diskBack = scene.add.image(0, 0, "pv_disk").setScale(kDisk).setBlendMode(ADD());
    backC.add(diskBack);

    const backDots = add(scene.add.container(0, 0).setDepth(baseDepth + 0.25));
    const halo = add(scene.add.image(x, y, "pv_halo").setDepth(baseDepth + 0.3)
      .setScale((R * 1.08) / (0.3 * 512)).setBlendMode(ADD()));
    const hole = add(scene.add.circle(x, y, R, 0x000000).setDepth(baseDepth + 0.4));

    const frontC = add(scene.add.container(x, y).setDepth(baseDepth + 0.5).setScale(1, tilt));
    const diskFront = scene.add.image(0, 0, "pv_disk").setScale(kDisk).setBlendMode(ADD());
    frontC.add(diskFront);
    try {
      const mg = scene.make.graphics({ add: false });
      mg.fillStyle(0xffffff).fillRect(x - R * 6, y, R * 12, R * 6);
      frontC.setMask(mg.createGeometryMask());
    } catch (e) { frontC.setVisible(false); }
    const frontDots = add(scene.add.container(0, 0).setDepth(baseDepth + 0.55));

    // infalling particles
    const N = opts.particles ?? 140;
    const parts = [];
    const spawn = (p, first) => {
      p.r = R * (first ? rand(1.3, 4.3) : rand(3.6, 4.4));
      p.a = Math.random() * Math.PI * 2;
      p.life = 0;
      p.size = rand(0.25, 0.7);
      p.hue = rand(260, 320);
    };
    for (let i = 0; i < N; i++) {
      const img = scene.make.image({ key: "pv_dot", add: false }).setBlendMode(ADD());
      const p = { img }; spawn(p, true);
      parts.push(p);
    }

    let t = 0, alpha = 1;
    const api = {
      spin: 1, objs,
      update(dt) {
        t += dt;
        const s = api.spin;
        diskBack.rotation += dt * 0.35 * s;
        diskFront.rotation = diskBack.rotation;
        halo.rotation -= dt * 0.12 * s;
        stars.rotation += dt * 0.012 * s;
        const pulse = 0.5 + 0.5 * Math.sin(t * 1.6);
        halo.setAlpha((0.85 + 0.15 * pulse) * alpha);
        glow.setAlpha((0.5 + 0.15 * pulse) * alpha);
        for (const p of parts) {
          p.a += dt * 1.8 * s * Math.pow(R / p.r, 1.5);
          p.r -= dt * R * (0.12 + 0.6 * (R / p.r)) * Math.min(3, s);
          p.life += dt;
          if (p.r < R * 1.04) { spawn(p, false); }
          const px = x + Math.cos(p.a) * p.r;
          const py = y + Math.sin(p.a) * p.r * tilt;
          const front = Math.sin(p.a) > 0;
          const want = front ? frontDots : backDots;
          if (p.img.parentContainer !== want) { p.img.parentContainer?.remove(p.img); want.add(p.img); }
          const near = 1 - Math.min(1, (p.r - R) / (R * 3.4));
          p.img.setPosition(px, py);
          p.img.setScale(p.size * (0.6 + near));
          p.img.setTint(Phaser.Display.Color.HSVToRGB(((p.hue - near * 30) % 360) / 360, 0.6 - near * 0.5, 1).color);
          p.img.setAlpha(Math.min(1, p.life * 2) * (0.35 + near * 0.65) * alpha);
        }
      },
      setAlpha(a) {
        alpha = a;
        for (const o of objs) if (o !== halo && o !== glow) o.setAlpha?.(o === stars ? a * 0.9 : a);
      },
      setVisible(v) { for (const o of objs) o.setVisible(v); if (v && !frontC.mask) frontC.setVisible(false); },
      destroy() { for (const o of objs) try { o.destroy(); } catch (e) {} },
    };
    return api;
  }
  window.pvCreateBlackHole = createBlackHole;

  /* ------------------------------------------------------------------ */
  /*  Main menu                                                          */
  /* ------------------------------------------------------------------ */
  if (typeof UIScene !== "undefined") {
    const origCreate = UIScene.prototype._createMenuUI;
    UIScene.prototype._createMenuUI = function () {
      const ret = origCreate.apply(this, arguments);
      const scene = this;
      try {
        if (scene._logo) scene._logo.setTexture(makeLogoTexture(scene));
        if (scene._menuGlitter) scene._menuGlitter.setVisible(false);
        if (scene._copyrightText) scene._copyrightText.setText("projectVOID · built on Web Dashers · GD © RobTop Games");

        const W = typeof screenWidth !== "undefined" ? screenWidth : scene.scale.width;
        const hole = createBlackHole(scene, W / 2, 320, 92, -9.8);
        let vis = 1;
        const tick = (time, delta) => {
          const dt = Math.min(0.05, delta / 1000);
          const target = scene._menuActive ? 1 : 0;
          vis += (target - vis) * Math.min(1, dt * 6);
          if (vis < 0.01 && !target) { hole.setVisible(false); return; }
          hole.setVisible(true);
          hole.setAlpha(vis);
          if (!window.pvLiteMenu) hole.update(dt);
        };
        scene.events.on("postupdate", tick);
        scene.events.once("shutdown", () => { scene.events.off("postupdate", tick); hole.destroy(); });
      } catch (e) {
        console.warn("[projectVOID] menu theme failed", e);
      }
      return ret;
    };
  }

  /* ------------------------------------------------------------------ */
  /*  Loading screen                                                     */
  /* ------------------------------------------------------------------ */
  const LOADING_LINES = [
    "Falling into the void...",
    "Crossing the event horizon...",
    "Spaghettifying your icon...",
    "Light can't escape. Neither can you.",
    "Compressing spacetime...",
    "Detecting Hawking radiation...",
    "Tung tung tung sahur...",
    "Feeding the black hole...",
    "Bending light around the play button...",
    "Time is slowing down...",
  ];

  function restyleLoading(scene) {
    const cam = scene.cameras.main;
    const W = cam.width, H = cam.height, cx = W / 2, cy = H / 2;
    let logo = null, fill = null, msgObj = null;
    for (const o of scene.children.list.slice()) {
      const key = o.texture?.key, frame = o.frame?.name;
      if (key === "game_bg_01") o.setTint(0x0b0418).setDepth(-10);
      else if (key === "GJ_LaunchSheet" && frame === "RobTopLogoBig_001.png") o.setVisible(false);
      else if (key === "GJ_WebSheet" && frame === "GJ_logo_001.png") logo = o;
      else if (key === "sliderBar") fill = o;
      else if (o.type === "BitmapText") msgObj = o;
    }
    if (logo) logo.setTexture(makeLogoTexture(scene)).setPosition(cx, cy - 205).setScale(1).setDepth(10);
    if (fill) fill.setTint(0xc070ff);
    const hole = createBlackHole(scene, cx, cy - 25, 46, -5, { particles: 90 });

    const line = LOADING_LINES[Math.floor(Math.random() * LOADING_LINES.length)];
    const msg = scene.add.text(cx, msgObj ? msgObj.y : cy + 187, line, {
      fontFamily: "Arial Black, Arial, sans-serif", fontSize: "26px", color: "#efdcff",
      stroke: "#1a0033", strokeThickness: 6,
    }).setOrigin(0.5).setDepth(10);
    if (msgObj) msgObj.setVisible(false);
    const pct = scene.add.text(cx, cy + 140, "0%", {
      fontFamily: "Arial Black, Arial, sans-serif", fontSize: "16px", color: "#c99bff",
      stroke: "#12001f", strokeThickness: 4,
    }).setOrigin(0.5).setDepth(10);

    let progress = 0, t = 0;
    scene.load.on("progress", (v) => { progress = v; pct.setText(Math.round(v * 100) + "%"); });
    scene.load.once("complete", () => { progress = 1; pct.setText("100%"); hole.spin = 10; });
    const tick = (time, delta) => {
      const dt = Math.min(0.05, delta / 1000);
      t += dt;
      hole.spin += ((1 + progress * 5) - hole.spin) * Math.min(1, dt * 2);
      hole.update(dt);
      msg.setAlpha(0.75 + 0.25 * Math.sin(t * 3));
      if (logo) logo.y = cy - 205 + Math.sin(t * 1.4) * 4;
    };
    scene.events.on("update", tick);
    scene.events.once("shutdown", () => { scene.events.off("update", tick); hole.destroy(); });
  }

  if (typeof BootScene !== "undefined") {
    const origPreload = BootScene.prototype.preload;
    BootScene.prototype.preload = function () {
      const r = origPreload.apply(this, arguments);
      const scene = this;
      this.load.once("complete", () => {
        try { restyleLoading(scene); } catch (e) { console.warn("[projectVOID] loading theme failed", e); }
      });
      return r;
    };
  }
})();

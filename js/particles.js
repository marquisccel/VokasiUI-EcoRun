/* Particle disintegration untuk judul "MAKE IT MATTER."
   Teks dirender ke kanvas, di-sampling jadi partikel piksel, lalu:
   - berkumpul membentuk judul saat masuk layar
   - menyingkir dari kursor / jari
   - hancur berhamburan saat diklik / ditap, lalu menyatu lagi */
(function () {
  "use strict";

  var h1 = document.querySelector(".tagline");
  if (!h1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var LINES = ["MAKE IT", "MATTER."];
  var COLORS = ["#1a2fff", "#0a1280", "#6fd400"];

  var canvas = document.createElement("canvas");
  canvas.className = "tagline__canvas";
  canvas.setAttribute("aria-hidden", "true");
  var ctx = canvas.getContext("2d");

  var W = 0, H = 0, dpr = 1, size = 3, radius = 100;
  var n = 0, ox, oy, px, py, vx, vy, col;
  var groups = [];
  var visible = false, revealed = false, running = false, raf = 0, t = 0;
  var mouse = { x: -9999, y: -9999, lx: -9999, ly: -9999, vx: 0, vy: 0 };

  function build() {
    var cs = getComputedStyle(h1);
    var fs = parseFloat(cs.fontSize);
    W = h1.clientWidth;
    H = h1.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    var off = document.createElement("canvas");
    off.width = W; off.height = H;
    var o = off.getContext("2d", { willReadFrequently: true });
    function setFont(f) {
      o.font = "900 " + f + "px Archivo, system-ui, sans-serif";
      if ("fontStretch" in o) o.fontStretch = "semi-expanded";
      if ("letterSpacing" in o) o.letterSpacing = (-0.03 * f) + "px";
    }
    setFont(fs);
    var widest = Math.max.apply(null, LINES.map(function (l) { return o.measureText(l).width; }));
    var lh = H / LINES.length;
    // pas-kan lebar kontainer, tapi jangan melebihi tinggi baris
    var fit = Math.min(fs * (W / widest) * 0.99, lh * 1.02);
    if (Math.abs(fit - fs) > 0.5) { fs = fit; setFont(fs); }

    o.textBaseline = "alphabetic";
    LINES.forEach(function (line, i) {
      o.fillStyle = i === 0 ? "#fff" : "#96ff2b";
      o.fillText(line, 0, i * lh + lh / 2 + fs * 0.34);
    });

    var gap = Math.max(3, Math.round(fs / 28));
    size = gap * 0.8;
    radius = Math.min(Math.max(fs * 0.75, 90), 210);
    var data = o.getImageData(0, 0, W, H).data;

    var tmp = [];
    for (var y = 0; y < H; y += gap) {
      for (var x = 0; x < W; x += gap) {
        var a = data[(y * W + x) * 4 + 3];
        if (a > 140) {
          var line = y < lh ? 0 : 1;
          var c = line === 1 ? 1 : (Math.random() < 0.1 ? 2 : 0);
          tmp.push([x, y, c]);
        }
      }
    }
    tmp.sort(function (a, b) { return a[2] - b[2]; });

    n = tmp.length;
    ox = new Float32Array(n); oy = new Float32Array(n);
    px = new Float32Array(n); py = new Float32Array(n);
    vx = new Float32Array(n); vy = new Float32Array(n);
    col = new Uint8Array(n);
    groups = [];
    var last = -1;
    for (var i = 0; i < n; i++) {
      ox[i] = tmp[i][0]; oy[i] = tmp[i][1]; col[i] = tmp[i][2];
      px[i] = ox[i] + (Math.random() - 0.5) * 220; py[i] = oy[i] + (Math.random() - 0.3) * 220; // mulai tersebar, lalu berkumpul pelan
      if (col[i] !== last) { groups.push({ c: col[i], start: i }); last = col[i]; }
    }
    for (var g = 0; g < groups.length; g++) groups[g].end = g + 1 < groups.length ? groups[g + 1].start : n;

    h1.classList.add("has-canvas");
    if (!canvas.parentNode) h1.appendChild(canvas);
    if (revealed) canvas.classList.add("is-shown");
  }

  function step() {
    t += 0.016;
    var R2 = radius * radius;
    for (var i = 0; i < n; i++) {
      var tx = ox[i] + Math.sin(t * 1.4 + oy[i] * 0.02) * 0.6;
      var ty = oy[i] + Math.cos(t * 1.2 + ox[i] * 0.02) * 0.6;
      var dx = px[i] - mouse.x, dy = py[i] - mouse.y;
      var d2 = dx * dx + dy * dy;
      if (d2 < R2 && d2 > 0.01) {
        var d = Math.sqrt(d2), f = (1 - d / radius);
        var push = f * f * 5;                       // tolakan kuat di dekat kursor
        var swirl = f * 0.9;                        // sedikit putaran supaya terurai organik
        vx[i] += (dx / d) * push - (dy / d) * swirl + mouse.vx * f * 0.18 + (Math.random() - 0.5) * f * 1;
        vy[i] += (dy / d) * push + (dx / d) * swirl + mouse.vy * f * 0.18 + (Math.random() - 0.5) * f * 1;
      }
      vx[i] += (tx - px[i]) * 0.05;               // balik pelan, jadi urai terlihat lama
      vy[i] += (ty - py[i]) * 0.05;
      vx[i] *= 0.88; vy[i] *= 0.88;
      px[i] += vx[i]; py[i] += vy[i];
    }
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (var g = 0; g < groups.length; g++) {
      ctx.fillStyle = COLORS[groups[g].c];
      for (var i = groups[g].start; i < groups[g].end; i++) ctx.fillRect(px[i], py[i], size, size);
    }
  }

  function loop() {
    if (!visible) { running = false; return; }
    // kecepatan kursor (dihaluskan) dipakai untuk "menyapu" partikel
    if (mouse.x < -999 || mouse.lx < -999) {
      mouse.vx = 0; mouse.vy = 0;
    } else {
      mouse.vx = Math.max(-40, Math.min(40, (mouse.x - mouse.lx) * 0.5 + mouse.vx * 0.5));
      mouse.vy = Math.max(-40, Math.min(40, (mouse.y - mouse.ly) * 0.5 + mouse.vy * 0.5));
    }
    mouse.lx = mouse.x; mouse.ly = mouse.y;
    step(); draw();
    raf = requestAnimationFrame(loop);
  }
  function start() { if (!running && n) { running = true; raf = requestAnimationFrame(loop); } }

  function burst() {
    var s = radius * 0.17;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = (0.3 + Math.random()) * s;
      vx[i] += Math.cos(a) * sp;
      vy[i] += Math.sin(a) * sp - s * 0.25; // sedikit terangkat seperti serpihan
    }
  }

  function setMouse(e) {
    var r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  }

  window.addEventListener("pointermove", setMouse, { passive: true });
  document.addEventListener("pointerleave", function () { mouse.x = mouse.y = -9999; });
  canvas.addEventListener("pointerdown", function (e) { setMouse(e); burst(); });
  canvas.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") mouse.x = mouse.y = -9999; });

  new IntersectionObserver(function (entries) {
    visible = entries[0].isIntersecting;
    if (visible) { revealed = true; canvas.classList.add("is-shown"); start(); }
  }, { threshold: 0.2, rootMargin: "0px 0px -25% 0px" }).observe(h1);  // baru muncul setelah di-scroll

  var rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () { build(); if (visible) start(); }, 200);
  });

  var fontReady = document.fonts && document.fonts.load
    ? document.fonts.load("900 100px Archivo").then(function () { return document.fonts.ready; }).catch(function () {})
    : Promise.resolve();
  fontReady.then(function () { build(); if (visible) start(); });
})();

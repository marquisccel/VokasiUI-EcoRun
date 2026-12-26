/* Particle title "MAKE IT MATTER."
   - teks dirender ke kanvas, di-sampling jadi partikel piksel
   - muncul (berkumpul) saat di-scroll ke area pandang
   - menyingkir dari kursor / jari, hancur saat diklik lalu menyatu lagi
   - saat di-scroll balik ke atas: larut piksel demi piksel dengan cepat, lalu muncul lagi saat kembali */
(function () {
  "use strict";

  var h1 = document.querySelector(".tagline");
  if (!h1 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var COLORS = ["#1a2fff", "#45c200"];
  var TOUCH = window.matchMedia("(pointer: coarse)").matches;
  var builtW = 0, builtH = 0;
  var DISSOLVE_MS = 420;

  var canvas = document.createElement("canvas");
  canvas.className = "tagline__canvas";
  canvas.setAttribute("aria-hidden", "true");
  var ctx = canvas.getContext("2d");

  var W = 0, H = 0, dpr = 1, size = 3, radius = 100;
  var n = 0, ox, oy, px, py, vx, vy, dis, rnd;
  var scrubV = window.__taglineV || 0;   // 0 = judul utuh, 1 = hilang (dikendalikan scroll)
  var groups = [];
  var visible = false, revealed = false, dissolving = false, dissolveStart = 0;
  var running = false, t = 0, driftK = 1, idleFrames = 0, lastMs = 0;   // driftK: gerak halus saat diam, memudar lalu animasi berhenti (hemat CPU)

  // kursor dalam koordinat viewport (bukan koordinat kanvas) supaya scroll tidak dianggap gerakan kursor
  var cur = { x: -9999, y: -9999, lx: -9999, ly: -9999, vx: 0, vy: 0 };
  var mouse = { x: -9999, y: -9999 };
  var scrolling = false, scrollTimer = 0;

  function scatter() {
    for (var i = 0; i < n; i++) {
      px[i] = ox[i] + (Math.random() - 0.5) * 220;
      py[i] = oy[i] + (Math.random() - 0.3) * 220;
      vx[i] = 0; vy[i] = 0;
    }
  }

  function build(again) {
    builtW = window.innerWidth; builtH = window.innerHeight;
    if (!again) h1.style.height = "";   // ukur ulang dari tinggi alami
    var fs = parseFloat(getComputedStyle(h1).fontSize);
    W = h1.clientWidth;
    H = h1.clientHeight;
    if (!W || !H) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);

    // layar sempit: dua baris (sesuai CSS), selain itu satu baris
    var firstLine = h1.querySelector(".line");
    var stacked = firstLine && getComputedStyle(firstLine).display === "block";
    var LINES = stacked ? ["MAKE IT", "MATTER."] : ["MAKE IT MATTER."];

    var off = document.createElement("canvas");
    off.width = W; off.height = H;
    var o = off.getContext("2d", { willReadFrequently: true });
    function setFont(f) {
      o.font = "900 " + f + "px Archivo, system-ui, sans-serif";
      if ("fontStretch" in o) o.fontStretch = "semi-expanded";
      if ("letterSpacing" in o) o.letterSpacing = (-0.03 * f) + "px";
    }
    setFont(fs);
    function inkW(l) { var m = o.measureText(l); return m.actualBoundingBoxRight + m.actualBoundingBoxLeft; }   // lebar tinta, tanpa celah huruf
    var widest = Math.max.apply(null, LINES.map(inkW));
    var lh = H / LINES.length;
    var fit = Math.min(fs * (W / widest) * 0.99, lh * 1.02);   // pas lebar, jangan melebihi tinggi baris
    if (Math.abs(fit - fs) > 0.5) { fs = fit; setFont(fs); }

    // dua baris: rapatkan tinggi judul ke ukuran huruf hasil fit (tanpa celah besar antar baris), lalu bangun ulang sekali
    if (stacked && !again) {
      var wantH = Math.round(LINES.length * fs * 0.98);
      if (Math.abs(wantH - H) > 3) { h1.style.height = wantH + "px"; build(true); return; }
    }

    // mode satu baris: "MAKE IT " biru, "MATTER." hijau
    var splitX = stacked ? 0 : o.measureText("MAKE IT ").width + o.measureText(LINES[0]).actualBoundingBoxLeft;

    o.fillStyle = "#000";
    o.textBaseline = "alphabetic";
    LINES.forEach(function (line, i) {
      o.fillText(line, o.measureText(line).actualBoundingBoxLeft, i * lh + lh / 2 + fs * 0.34);   // tepi kiri tinta tepat di x=0
    });

    var gap = Math.max(3, Math.round(fs / 28));
    size = gap * 0.8;
    radius = Math.min(Math.max(fs * 0.75, 90), 210);
    var data = o.getImageData(0, 0, W, H).data;

    var tmp = [];
    for (var y = 0; y < H; y += gap) {
      for (var x = 0; x < W; x += gap) {
        if (data[(y * W + x) * 4 + 3] > 140) {
          var c = stacked ? (y < lh ? 0 : 1) : (x < splitX ? 0 : 1);
          tmp.push([x, y, c]);
        }
      }
    }
    tmp.sort(function (a, b) { return a[2] - b[2]; });

    n = tmp.length;
    ox = new Float32Array(n); oy = new Float32Array(n);
    px = new Float32Array(n); py = new Float32Array(n);
    vx = new Float32Array(n); vy = new Float32Array(n);
    dis = new Float32Array(n).fill(Infinity);
    rnd = new Float32Array(n);
    for (var r = 0; r < n; r++) rnd[r] = Math.random();
    groups = [];
    var last = -1, col = [];
    for (var i = 0; i < n; i++) {
      ox[i] = tmp[i][0]; oy[i] = tmp[i][1]; col[i] = tmp[i][2];
      if (col[i] !== last) { groups.push({ c: col[i], start: i }); last = col[i]; }
    }
    for (var g = 0; g < groups.length; g++) groups[g].end = g + 1 < groups.length ? groups[g + 1].start : n;
    scatter();

    h1.classList.add("has-canvas");
    if (!canvas.parentNode) h1.appendChild(canvas);
    if (revealed) canvas.classList.add("is-shown");
  }

  function step() {
    t += 0.016;
    var R2 = radius * radius;
    var active = mouse.x > -999, energy = 0;
    for (var i = 0; i < n; i++) {
      var tx = ox[i] + Math.sin(t * 1.4 + oy[i] * 0.02) * 0.6 * driftK;
      var ty = oy[i] + Math.cos(t * 1.2 + ox[i] * 0.02) * 0.6 * driftK;
      if (active) {
        var dx = px[i] - mouse.x, dy = py[i] - mouse.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < R2 && d2 > 0.01) {
          var d = Math.sqrt(d2), f = 1 - d / radius;
          var push = f * f * 5, swirl = f * 0.9;
          vx[i] += (dx / d) * push - (dy / d) * swirl + cur.vx * f * 0.18 + (Math.random() - 0.5) * f;
          vy[i] += (dy / d) * push + (dx / d) * swirl + cur.vy * f * 0.18 + (Math.random() - 0.5) * f;
        }
      }
      vx[i] += (tx - px[i]) * 0.05;
      vy[i] += (ty - py[i]) * 0.05;
      vx[i] *= 0.88; vy[i] *= 0.88;
      px[i] += vx[i]; py[i] += vy[i];
      energy += Math.abs(vx[i]) + Math.abs(vy[i]);
    }
    var nowMs = performance.now(), dtMs = Math.min(100, nowMs - (lastMs || nowMs)); lastMs = nowMs;
    driftK = active ? 1 : Math.max(0, driftK - dtMs / 2500);   // gerak halus memudar dalam ±2,5 detik
    return energy / (n || 1);
  }

  function draw(elapsed) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (var g = 0; g < groups.length; g++) {
      ctx.fillStyle = COLORS[groups[g].c];
      for (var i = groups[g].start; i < groups[g].end; i++) {
        if (dis[i] <= elapsed) continue;        // piksel ini sudah larut
        if (rnd[i] < scrubV) continue;          // larut mengikuti scroll
        ctx.fillRect(px[i], py[i], size, size);
      }
    }
  }

  function updatePointer() {
    if (cur.x > -999 && (TOUCH || !scrolling)) {   // di HP jari tetap berpengaruh meski halaman ikut bergeser
      var r = canvas.getBoundingClientRect();
      mouse.x = cur.x - r.left;
      mouse.y = cur.y - r.top;
      if (mouse.x < -radius || mouse.x > W + radius || mouse.y < -radius || mouse.y > H + radius) mouse.x = mouse.y = -9999;   // kursor jauh dari judul: abaikan
      if (cur.lx > -999) {
        cur.vx = Math.max(-40, Math.min(40, (cur.x - cur.lx) * 0.5 + cur.vx * 0.5));
        cur.vy = Math.max(-40, Math.min(40, (cur.y - cur.ly) * 0.5 + cur.vy * 0.5));
      }
      cur.lx = cur.x; cur.ly = cur.y;
    } else {
      mouse.x = mouse.y = -9999;               // saat scroll, kursor tidak mengganggu judul
      cur.vx = cur.vy = 0;
      cur.lx = cur.ly = -9999;
    }
  }

  function loop(now) {
    if (!visible && !dissolving && !(scrubV > 0 && scrubV < 1)) { running = false; return; }
    updatePointer();
    var e = step();
    var elapsed = -1;
    if (dissolving) {
      elapsed = now - dissolveStart;
      if (elapsed > DISSOLVE_MS + 40) {
        finishDissolve();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);   // kosongkan, jangan gambar partikel tersebar
        requestAnimationFrame(loop);
        return;
      }
    }
    draw(elapsed);
    if (!dissolving && mouse.x <= -999 && driftK <= 0 && e < 0.012) {
      if (++idleFrames > 24) { running = false; lastMs = 0; return; }   // judul sudah diam: hentikan loop sampai ada interaksi
    } else idleFrames = 0;
    requestAnimationFrame(loop);
  }
  function start() { if (!running && n) { running = true; requestAnimationFrame(loop); } }

  function startDissolve() {
    if (dissolving || !n) return;
    dissolving = true;
    dissolveStart = performance.now();
    for (var i = 0; i < n; i++) dis[i] = Math.random() * DISSOLVE_MS;   // tiap piksel punya waktu hilang acak
    start();
  }
  function finishDissolve() {
    dissolving = false;
    revealed = false;
    canvas.classList.remove("is-shown");
    dis.fill(Infinity);
    scatter();                                  // siap berkumpul lagi saat muncul berikutnya
  }

  window.__taglineScrub = function (v) { if (v === scrubV) return; scrubV = v; idleFrames = 0; start(); };
  var forcedHidden = false;   // true saat timeline rute sedang menyembunyikan judul
  function reveal() {
    if (forcedHidden) return;
    if (dissolving) { dissolving = false; dis.fill(Infinity); }
    if (!revealed) { scatter(); revealed = true; }
    driftK = 1; idleFrames = 0;
    canvas.classList.add("is-shown");
    start();
  }

  window.addEventListener("pointermove", function (e) {
    if (TOUCH) return;                        // di layar sentuh, geseran jari = scroll
    cur.x = e.clientX; cur.y = e.clientY;
    if (!running && revealed && canvas.parentNode) {   // bangunkan animasi hanya bila kursor dekat judul
      var r = canvas.getBoundingClientRect();
      if (cur.x > r.left - radius && cur.x < r.right + radius && cur.y > r.top - radius && cur.y < r.bottom + radius) { driftK = 1; idleFrames = 0; start(); }
    }
  }, { passive: true });
  /* HP: judul memencar mengikuti jari. Pakai touch event (pasif) karena tetap terkirim selagi halaman di-scroll */
  function touchAt(e) {
    var f = e.touches[0];
    if (!f || !revealed || !canvas.parentNode) return;
    cur.x = f.clientX; cur.y = f.clientY;
    var r = canvas.getBoundingClientRect(), pad = radius * 0.6;
    if (cur.x > r.left - pad && cur.x < r.right + pad && cur.y > r.top - pad && cur.y < r.bottom + pad) { driftK = 1; idleFrames = 0; start(); }
  }
  function touchGone() { cur.x = cur.y = -9999; }
  window.addEventListener("touchstart", touchAt, { passive: true });
  window.addEventListener("touchmove", touchAt, { passive: true });
  window.addEventListener("touchend", touchGone, { passive: true });
  window.addEventListener("touchcancel", touchGone, { passive: true });

  document.addEventListener("pointerleave", function () { if (!TOUCH) cur.x = cur.y = -9999; });
  window.addEventListener("scroll", function () {
    scrolling = true;
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(function () { scrolling = false; }, 140);
  }, { passive: true });

  canvas.addEventListener(TOUCH ? "click" : "pointerdown", function (e) {   // HP: hanya ketukan, bukan awal geseran
    cur.x = e.clientX; cur.y = e.clientY; driftK = 1; idleFrames = 0; start();
    var s = radius * 0.17;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = (0.3 + Math.random()) * s;
      vx[i] += Math.cos(a) * sp;
      vy[i] += Math.sin(a) * sp - s * 0.25;
    }
    if (TOUCH) cur.x = cur.y = -9999;   // ketukan: letupan sekali, lalu menyatu lagi
  });
  canvas.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse" && !TOUCH) cur.x = cur.y = -9999; });

  // dikendalikan dari timeline scroll (route marathon): judul larut lalu muncul lagi
  window.addEventListener("tagline:hide", function () { forcedHidden = true; if (revealed) startDissolve(); });
  window.addEventListener("tagline:show", function () { forcedHidden = false; reveal(); });

  // muncul saat judul masuk area pandang; larut hanya bila hilang lewat sisi BAWAH (scroll balik ke atas)
  new IntersectionObserver(function (entries) {
    var e = entries[0];
    visible = e.isIntersecting;
    if (visible) reveal();
    else if (revealed && e.boundingClientRect.top > 0) startDissolve();
  }, { threshold: 0.2, rootMargin: "0px" }).observe(h1);

  var rt;
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (window.innerWidth === builtW && Math.abs(window.innerHeight - builtH) <= 160) return;
      build(); if (visible) { revealed = false; reveal(); }
    }, 200);
  });

  var fontReady = document.fonts && document.fonts.load
    ? document.fonts.load("900 100px Archivo").then(function () { return document.fonts.ready; }).catch(function () {})
    : Promise.resolve();
  fontReady.then(function () {
    build(); if (visible) { revealed = false; reveal(); }
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();   // tinggi judul baru final sekarang: hitung ulang tata letak
    document.documentElement.classList.remove("booting");               // baru tampilkan isi halaman
  });
})();

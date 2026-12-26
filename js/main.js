(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) {
    document.documentElement.classList.remove("js", "booting");
    document.querySelectorAll(".statement__text").forEach(function (el) { el.style.opacity = 1; });
    return;
  }

  gsap.registerPlugin(ScrollTrigger);
  /* layar sentuh: hindari efek filter/blur (berat saat scroll, dan memicu kotak hitam di WebKit iPhone) */
  var TOUCH = window.matchMedia("(pointer: coarse)").matches;
  /* HP: address bar yang muncul/hilang mengubah tinggi layar; jangan hitung ulang pin karenanya (mencegah lompatan) */
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* Setelah reload selalu mulai dari atas: memulihkan posisi scroll di tengah panggung yang di-pin membuat
     tata letak/judul/garis tidak sinkron di sebagian browser (mis. Brave) */
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  /* Scroll halus (inersia) untuk mouse/trackpad: semua efek berbasis scroll ikut mengalir, ke bawah maupun ke atas.
     Layar sentuh dan keyboard tetap memakai scroll bawaan browser. */
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var target = window.scrollY, current = target, gliding = false;
    var maxScroll = function () { return Math.max(0, document.documentElement.scrollHeight - window.innerHeight); };
    window.addEventListener("wheel", function (e) {
      if (e.ctrlKey || e.defaultPrevented) return;   // zoom / event yang sudah ditangani
      e.preventDefault();
      var d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
      if (!gliding) { target = current = window.scrollY; }
      target = Math.min(maxScroll(), Math.max(0, target + d));
      gliding = true;
    }, { passive: false });
    window.addEventListener("scroll", function () { if (!gliding) { target = current = window.scrollY; } }, { passive: true });   // scrollbar/keyboard/anchor
    gsap.ticker.add(function () {
      if (!gliding) return;
      current += (target - current) * 0.11;
      if (Math.abs(target - current) < 0.4) { current = target; gliding = false; }
      window.scrollTo({ top: current, left: 0, behavior: "instant" });
    });
  }

  /* Header: masuk dengan zoom halus */
  var img = document.querySelector(".site-header img");
  gsap.from(img, { scale: 1.12, duration: 1.6, ease: "power3.out", clearProps: "transform" });

  /* Tagline: tiap baris naik dari mask */
  gsap.from(".tagline .line__inner", {
    yPercent: 110,
    rotate: 4,
    duration: 1.1,
    ease: "power4.out",
    stagger: 0.14,
    scrollTrigger: { trigger: ".tagline", start: "top 85%", toggleActions: "play none none reverse" }
  });

  /* Reveal umum */
  gsap.utils.toArray("[data-reveal]").forEach(function (el) {
    gsap.from(el, {
      y: 40, opacity: 0, duration: 1, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%", toggleActions: "play none none reverse" }
    });
  });


  /* posisi pin dihitung ulang setelah gambar dan font selesai dimuat (agar tetap benar saat reload di tengah halaman) */
  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });

  /* Route marathon: satu panggung di-pin (desktop). Judul larut → garis piksel terbentuk → pelari hijau berlari ke finish → merayakan */
  var route = document.querySelector("[data-route]");
  if (route) {
    var intro = route.closest(".intro") || route;
    var bar = route.querySelector(".route__progress");
    var track = route.querySelector(".route__track");
    var runner = route.querySelector(".route__runner");
    /* "HP": lebar sempit, ATAU layar pendek mendatar (HP dimiringkan). Harus sama dengan media query di style.css */
    var PHONE = "(max-width: 860px), (max-height: 500px) and (orientation: landscape)";
    var DESK = "(min-width: 861px) and (min-height: 501px), (min-width: 861px) and (orientation: portrait)";

    /* ikon pelari: lari + merayakan */
    var spr = document.createElement("div");
    spr.className = "route__sprite";
    spr.innerHTML = '<img class="rs rs--run" src="assets/runner-run.png" alt="" draggable="false">' +
                    '<img class="rs rs--cheer" src="assets/runner-cheer.png" alt="" draggable="false">';
    runner.appendChild(spr);

    var state = { p: 0 };
    function render() {
      var p = state.p, horiz = true, r = ((1 - p) * 100).toFixed(2) + "%";
      bar.style.clipPath = horiz ? "inset(0 " + r + " 0 0)" : "inset(0 0 " + r + " 0)";
      var len = horiz ? bar.offsetWidth : bar.offsetHeight;
      runner.style.transform = horiz ? "translateX(" + (p * len) + "px)" : "translateY(" + (p * len) + "px)";
      runner.classList.toggle("is-live", horiz ? route.classList.contains("is-formed") : p > 0.003);
    }
    var setP = gsap.quickTo(state, "p", { duration: TOUCH ? 0.25 : 0.5, ease: "power3.out", onUpdate: render });
    render();

    /* pelari: kaki bergerak hanya saat scroll berjalan; menghadap kiri saat scroll ke atas */
    var moveT, lastLp = 0;
    function nudge(lp, dir) {
      if (Math.abs(lp - lastLp) < 0.0004) return;
      lastLp = lp;
      spr.classList.add("is-moving");
      spr.classList.toggle("is-back", dir < 0);
      clearTimeout(moveT);
      moveT = setTimeout(function () { spr.classList.remove("is-moving"); }, 180);
    }

    function splitWords(el) {
      var out = [];
      (function walk(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (ch) {
          if (ch.nodeType === 3) {
            var frag = document.createDocumentFragment();
            ch.textContent.split(/(\s+)/).forEach(function (t) {
              if (!t) return;
              if (/^\s+$/.test(t)) { frag.appendChild(document.createTextNode(" ")); return; }
              var s = document.createElement("span"); s.className = "w"; s.textContent = t; frag.appendChild(s); out.push(s);
            });
            node.replaceChild(frag, ch);
          } else if (ch.nodeType === 1) { walk(ch); }
        });
      })(el);
      return out;
    }

    function burst(host, count) {
      var colors = ["#1a2fff", "#45c200", "#96ff2b", "#0b1233"];
      for (var n = 0; n < count; n++) {
        var d = document.createElement("span");
        d.className = "route__pix"; d.style.background = colors[n % colors.length];
        host.appendChild(d);
        var a = Math.random() * Math.PI * 2, rr = 36 + Math.random() * (count > 20 ? 130 : 70);
        gsap.fromTo(d, { x: 0, y: 0, scale: 1, opacity: 1, rotate: 0 }, {
          x: Math.cos(a) * rr, y: Math.sin(a) * rr - 30, rotate: Math.random() * 360, scale: 0.4, opacity: 0,
          duration: 1 + Math.random() * 0.6, ease: "power3.out", onComplete: function () { this.targets()[0].remove(); }
        });
      }
    }

    document.querySelectorAll(".route__body").forEach(function (b) { var s = document.createElement("i"); s.className = "route__specks"; s.setAttribute("aria-hidden", "true"); b.appendChild(s); });
      var stops = Array.prototype.map.call(route.querySelectorAll("[data-stop]"), function (el) {
      var kmEl = el.querySelector(".route__km");
      var s = {
        el: el, on: false, kmEl: kmEl, counter: { v: 0 },
        words: splitWords(el.querySelector("p") || document.createElement("p")),
        kmNum: kmEl ? kmEl.querySelector("b") : null,
        target: kmEl ? parseInt(kmEl.getAttribute("data-km"), 10) : 0,
        finish: el.classList.contains("route__stop--finish")
      };
      if (s.kmNum) s.kmNum.textContent = "0";
      return s;
    });

    /* titik/penanda (tetap menyala setelah dilewati) */
    function setDot(s, on) {
      if (s.dotOn === on) return;
      s.dotOn = on;
      s.el.classList.toggle("is-on", on);
      if (on) {
        if (s.kmNum && s.target > 0) gsap.to(s.counter, { v: s.target, duration: 1.5, ease: "power2.out",
          onUpdate: function () { s.kmNum.textContent = Math.round(s.counter.v); } });
        burst(s.el.querySelector(".route__dot"), s.finish ? 30 : 16);
        if (s.finish) spr.classList.add("is-cheer");
      } else {
        gsap.killTweensOf(s.counter); s.counter.v = 0; if (s.kmNum) s.kmNum.textContent = "0";
        if (s.finish) spr.classList.remove("is-cheer");
      }
    }
    /* kartu teks (di HP hanya satu kartu tampil pada satu waktu) */
    function setText(s, on) {
      if (s.textOn === on) return;
      s.textOn = on;
      s.el.classList.toggle("is-card", on);
      if (!s.words.length) return;
      var from = { opacity: 0, y: 16 }, to = { opacity: 1, y: 0, duration: 0.7, ease: "power3.out", stagger: 0.014, delay: 0.25, overwrite: true };
      if (!TOUCH) { from.filter = "blur(6px)"; to.filter = "blur(0px)"; to.onComplete = function () { gsap.set(s.words, { clearProps: "filter,transform" }); }; }
      if (on) gsap.fromTo(s.words, from, to);
      else { from.overwrite = true; gsap.set(s.words, from); }
    }
    function setStop(s, on) { setDot(s, on); setText(s, on); }
    function resetAll() {
      state.p = 0; lastLp = 0; render();
      stops.forEach(function (s) { setStop(s, false); });
    }

    /* HP: pastikan slogan + garis + kartu terpanjang muat di layar. Bila tidak, teks kartu diperkecil;
       sisa ruang (slack) membatasi seberapa jauh konten boleh turun saat menempel */
    var slack = Infinity, clash = false;
    /* HP tegak: tampilan awal sudah memuat garis start dan kartu pertama; scroll tinggal menjalankan pelari */
    var TALL = "(max-width: 560px) and (orientation: portrait)";
    var cue = document.createElement("button");
    cue.type = "button"; cue.className = "scroll-cue";
    cue.setAttribute("aria-label", "Langsung ke pendaftaran");
    cue.innerHTML = "<span>Scroll</span><i aria-hidden=\"true\"></i>";
    cue.addEventListener("click", function () { if (window.__toTicket) window.__toTicket(); });
    document.body.appendChild(cue);
    function lowCue() { document.body.classList.toggle("scrolled", window.scrollY > 8); }
    window.addEventListener("scroll", lowCue, { passive: true }); lowCue();
    function pageTop(el) { var y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; }
    function fit() {
      route.style.removeProperty("--pfs");
      slack = Infinity; clash = false;
      var tall = window.matchMedia(TALL).matches;
      var avail = window.innerHeight * 0.98 - (tall ? 76 : 14);   /* HP tegak: sisakan tempat penanda scroll */
      var bodies = route.querySelectorAll(".route__stop:not(.route__stop--finish) .route__body");
      function need() {
        var n = 0;
        Array.prototype.forEach.call(bodies, function (b) { n = Math.max(n, pageTop(b) + b.offsetHeight - pageTop(intro)); });
        return n;
      }
      function first() { return pageTop(bodies[0]) + bodies[0].offsetHeight; }
      var base = parseFloat(getComputedStyle(route.querySelector(".route__body p")).fontSize), fs = base;
      function size(v) { route.style.setProperty("--pfs", v + "px"); }
      /* 1) kartu terpanjang harus muat saat menempel */
      while (need() > avail && fs - 0.5 >= 12) size(fs -= 0.5);
      /* 2) HP: kartu pertama sebaiknya muat di layar awal; bila mustahil, ukuran teks dibiarkan dan
            penanda scroll disembunyikan dulu supaya tidak menimpa kartu */
      clash = false;
      if (tall && first() > window.innerHeight - 52) {
        var keep = fs;
        while (first() > window.innerHeight - 52 && fs - 0.5 >= 12) size(fs -= 0.5);
        if (first() > window.innerHeight - 52) { clash = true; size(keep); }
      }
      slack = Math.max(0, avail - need());
    }
    ScrollTrigger.addEventListener("refreshInit", fit);

    function buildStage(mobile) {
      var form = gsap.fromTo(track, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", ease: "steps(72)", paused: true });
      var q = 0, p = 0, formed = false, pre, pin, shiftPx = "";
      function clamp(v) { return Math.min(1, Math.max(0, v)); }
      /* urutan murni mengikuti scroll: judul larut piksel demi piksel (q) → halaman kosong → garis start terbentuk (p) → lari */
      function apply(dir) {
        if (pre) q = pre.progress;      /* selalu baca posisi terbaru dari kedua trigger (aman saat reload di tengah halaman) */
        if (pin) p = pin.progress;
        /* HP/tablet: turunkan setengah sisa ruang supaya berada di tengah; desktop seperti semula (dibatasi ruang yang ada) */
        var drop = window.matchMedia(PHONE).matches ? Math.min(220, slack / 2) : Math.min(150, window.innerHeight * 0.11, slack);
        var sh = (clamp(q) * drop).toFixed(1);
        document.body.classList.toggle("cue-hold", clash && q < 0.8);
        if (sh !== shiftPx) { shiftPx = sh; for (var ci = 0; ci < intro.children.length; ci++) intro.children[ci].style.translate = "0 " + sh + "px"; }
        var v = 0;   /* slogan tetap ada; garis start terbentuk di bawahnya setelah header lewat */
        window.__taglineV = v;
        if (window.__taglineScrub) window.__taglineScrub(v);
        var tall = window.matchMedia(TALL).matches;
        form.progress(tall ? 1 : clamp((p - 0.03) / 0.09));
        var f = tall || p >= 0.12;
        if (f !== formed) { formed = f; route.classList.toggle("is-formed", f); }
        var lp = tall ? clamp((p - 0.02) / 0.72) : clamp((p - 0.12) / 0.62);   /* lari selesai di p≈0.74; sisanya untuk piksel hijau (layar tetap menempel) */
        if (window.__fill) window.__fill(clamp((p - 0.78) / 0.22));
        setP(lp);
        nudge(lp, dir);
        setDot(stops[0], f);
        if (stops[1]) setDot(stops[1], f && lp >= 0.5);
        if (stops[2]) setDot(stops[2], f && lp >= 0.985);
        if (mobile) {
          setText(stops[0], f && lp < 0.5);
          if (stops[1]) setText(stops[1], f && lp >= 0.5);
        } else {
          setText(stops[0], f);
          if (stops[1]) setText(stops[1], f && lp >= 0.5);
        }
      }
      pre = ScrollTrigger.create({
        trigger: intro, start: 0, end: "top 2%", refreshPriority: 3,
        onUpdate: function (self) { q = self.progress; apply(self.direction); }
      });
      pin = ScrollTrigger.create({
        trigger: intro, start: "top 2%", end: "+=420%", pin: true, anticipatePin: 1, refreshPriority: 2,
        onUpdate: function (self) { p = self.progress; apply(self.direction); }
      });
      function onRefresh() { apply(0); }
      ScrollTrigger.addEventListener("refresh", onRefresh);
      fit();
      apply(0);
      return function () {
        ScrollTrigger.removeEventListener("refresh", onRefresh);
        form.kill(); gsap.set(track, { clearProps: "clipPath" });
        route.classList.remove("is-formed"); if (window.__fill) window.__fill(0); window.__taglineV = 0; if (window.__taglineScrub) window.__taglineScrub(0); resetAll();
      };
    }
    var mm = gsap.matchMedia();
    mm.add(DESK, function () { return buildStage(false); });
    mm.add(PHONE, function () { return buildStage(true); });

    /* spotlight lime mengikuti kursor di kartu */
    route.querySelectorAll(".route__body").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.setProperty("--mx", (e.clientX - r.left) + "px");
        b.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  }

  /* Latar pendaftaran: baris miring VOKASI UI (bergerak naik) dan ECO RUN (bergerak turun) berselang-seling.
     Digambar di satu canvas supaya ringan; hanya bergerak selagi bagian pendaftaran terlihat */
  (function () {
    var cta = document.querySelector(".cta");
    if (!cta) return;
    var cv = document.createElement("canvas");
    cv.className = "cta-bg"; cv.setAttribute("aria-hidden", "true");
    cta.insertBefore(cv, cta.firstChild);
    var ctx = cv.getContext("2d"), W = 0, H = 0, D = 0, dpr = 1, pitch = 0, stamps = [], art = null, t = 0, last = 0;

    function stamp(word, size) {
      var s = document.createElement("canvas"), g = s.getContext("2d");
      function font() { g.font = "900 " + size + "px Archivo, system-ui, sans-serif"; if ("fontStretch" in g) g.fontStretch = "semi-expanded"; }
      font();
      var w = Math.ceil(g.measureText(word).width + size * 1.3), h = Math.ceil(size * 1.2);
      s.width = Math.ceil(w * dpr); s.height = Math.ceil(h * dpr);
      g.scale(dpr, dpr); font(); g.textBaseline = "middle"; g.fillStyle = "rgba(255, 255, 255, 0.055)";
      g.fillText(word, 0, h / 2);
      return { img: s, w: w, h: h };
    }
    /* hiasan diam yang senada dengan header: semburat biru-hijau, titik halftone, dan garis lengkung */
    function paintArt() {
      var a = document.createElement("canvas"), g = a.getContext("2d");
      a.width = cv.width; a.height = cv.height;
      g.scale(dpr, dpr);
      function glow(x, y, r, rgb, alpha) {
        var gr = g.createRadialGradient(x, y, 0, x, y, r);
        gr.addColorStop(0, "rgba(" + rgb + "," + alpha + ")"); gr.addColorStop(1, "rgba(" + rgb + ",0)");
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
      }
      var S = Math.min(W, H);
      glow(W, 0, S * 1.15, "40,120,255", 0.75);
      glow(0, H * 0.42, S * 0.9, "8,20,150", 0.55);
      glow(W * 1.02, H, S * 0.95, "150,255,43", 0.55);
      glow(0, H * 1.04, S * 0.7, "40,190,255", 0.35);

      function halftone(cx, cy, w, hh, flip, alpha) {   // segitiga titik, makin ke ujung makin kecil
        var gap = Math.max(11, S * 0.032);
        g.fillStyle = "rgba(255,255,255," + alpha + ")";
        for (var y = 0; y <= hh; y += gap) for (var x = 0; x <= w; x += gap) {
          var u = x / w, v = y / hh;
          if (u + v > 1) continue;
          var rad = gap * 0.27 * (1 - (u + v) * 0.85);
          g.beginPath(); g.arc(cx + (flip ? -x : x), cy + (flip ? y : -y), rad, 0, 6.283); g.fill();
        }
      }
      halftone(W - 6, 6, S * 0.55, S * 0.48, true, 0.5);
      halftone(6, H - 8, S * 0.5, S * 0.42, false, 0.32);

      function swoosh(p, dy) {
        var gr = g.createLinearGradient(p[0], 0, p[6], 0);
        gr.addColorStop(0, "rgba(60,200,255,0.2)"); gr.addColorStop(0.55, "rgba(90,225,200,0.75)"); gr.addColorStop(1, "rgba(190,255,45,0.95)");
        g.strokeStyle = gr; g.lineWidth = 2;
        g.beginPath(); g.moveTo(p[0], p[1] + dy); g.bezierCurveTo(p[2], p[3] + dy, p[4], p[5] + dy, p[6], p[7] + dy); g.stroke();
      }
      var top = [-10, H * 0.17, W * 0.3, H * 0.19, W * 0.34, H * 0.02, W * 0.62, -20];
      var low = [-10, H * 0.93, W * 0.34, H * 0.74, W * 0.62, H * 0.98, W + 10, H * 0.74];
      [0, 13].forEach(function (d) { swoosh(top, d); swoosh(low, d); });
      g.globalCompositeOperation = "destination-out";          // tepi bawah melebur ke biru footer
      var end = g.createLinearGradient(0, H - 70, 0, H);
      end.addColorStop(0, "rgba(0,0,0,0)"); end.addColorStop(1, "rgba(0,0,0,1)");
      g.fillStyle = end; g.fillRect(0, H - 70, W, 70);
      return a;
    }
    function build() {
      var foot = cta.parentNode.querySelector(".site-footer");
      W = cta.clientWidth; H = cta.clientHeight - (foot ? foot.offsetHeight : 0);   // latar berhenti di atas footer
      if (!W || !H) return;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.height = H + "px";
      var size = Math.round(Math.min(150, Math.max(64, Math.min(W, H) * 0.23)));
      pitch = size * 1.75; D = Math.ceil(Math.sqrt(W * W + H * H));
      stamps = [stamp("VOKASI UI", size), stamp("ECO RUN", size)];
      art = paintArt();
      draw();
    }
    function draw() {
      if (!stamps.length) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.translate(W / 2, H / 2); ctx.rotate(-Math.PI / 4);   // baris naik ke kanan atas
      var rows = Math.ceil(D / 2 / pitch);
      for (var r = -rows; r <= rows; r++) {
        var k = Math.abs(r) % 2, s = stamps[k];
        var move = (t * 14 + Math.abs(r) * s.w * 0.37) % s.w;   // 16 px per detik: pelan
        var x = -D / 2 - s.w + (k === 0 ? move : s.w - move);   // VOKASI UI ke atas, ECO RUN ke bawah
        for (; x < D / 2; x += s.w) ctx.drawImage(s.img, x, r * pitch - s.h / 2, s.w, s.h);
      }
      /* pudarkan di belakang isi (tengah) dan menjelang footer, supaya teks utama tetap yang paling terbaca */
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "destination-out";
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(W * 0.62, H * 0.46);
      var mid = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      mid.addColorStop(0, "rgba(0, 0, 0, 0.9)"); mid.addColorStop(0.55, "rgba(0, 0, 0, 0.7)"); mid.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = mid; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
      var low = ctx.createLinearGradient(0, H - 90, 0, H);
      low.addColorStop(0, "rgba(0, 0, 0, 0)"); low.addColorStop(1, "rgba(0, 0, 0, 1)");
      ctx.fillStyle = low; ctx.fillRect(0, H - 90, W, 90);
      ctx.globalCompositeOperation = "destination-over";      // hiasan diam di belakang teks berjalan
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (art) ctx.drawImage(art, 0, 0);
      ctx.globalCompositeOperation = "source-over";
    }
    gsap.ticker.add(function (time) {
      if (!document.body.classList.contains("cta-in")) { last = time; return; }
      if (time - last < 0.032) return;                          // cukup ±30 fps
      t += Math.min(0.1, time - last); last = time;
      draw();
    });
    if (window.ResizeObserver) new ResizeObserver(build).observe(cta);
    if (document.fonts && document.fonts.load) document.fonts.load("900 80px Archivo").then(build, build);
    build();
  })();

  /* Transisi hijau: begitu pelari tiba di finish dan scroll berlanjut, kotak piksel hijau memenuhi layar (overlay tetap);
     setelah penuh, bagian statement (latar hijau) menempel dan narasinya muncul otomatis di tengah */
  (function () {
    var sec = document.querySelector(".statement"), cv = document.querySelector(".statement__fill");
    var intro = document.querySelector(".intro"), st = document.querySelector("[data-words]");
    if (!sec || !cv || !st || !intro) return;
    var ctx = cv.getContext("2d"), cell, cols, rows, thr, W, H, prog = 0, lastW = 0, lastH = 0;

    function build() {
      lastW = window.innerWidth; lastH = window.innerHeight;
      W = cv.width = window.innerWidth; H = cv.height = window.innerHeight;
      cell = Math.max(24, Math.round(W / (W < 700 ? 12 : 30)));
      cols = Math.ceil(W / cell); rows = Math.ceil(H / cell);
      thr = new Float32Array(cols * rows);
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++)
        thr[y * cols + x] = Math.random() * 0.55 + (1 - y / rows) * 0.45;   // dari bawah ke atas, acak
      draw();
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#1536ff";
      if (prog >= 1) { ctx.fillRect(0, 0, W, H); return; }
      for (var y = 0; y < rows; y++) for (var x = 0; x < cols; x++) {
        var k = Math.min(1, Math.max(0, (prog - thr[y * cols + x]) / 0.12));
        if (k <= 0) continue;
        var s = cell * k, o = (cell - s) / 2;
        ctx.fillRect(x * cell + o, y * cell + o, s + 0.6, s + 0.6);
      }
    }

    var words = st.textContent.trim().split(/\s+/);
    st.setAttribute("aria-label", words.join(" "));
    st.innerHTML = words.map(function (w) { return '<span class="w" aria-hidden="true">' + w + "</span>"; }).join(" ");
    var ws = st.querySelectorAll(".w");
    gsap.set(ws, { y: 14 });
    var reveal = gsap.to(ws, { opacity: 1, y: 0, duration: 0.7, ease: "power2.out", stagger: 0.03, paused: true, onComplete: function () { drive(); } });

    build();
    var pinned = false;
    function show() {
      cv.style.display = (prog > 0 && !pinned) ? "block" : "none";
      document.body.classList.toggle("on-green", pinned || prog > 0.3);   /* warna penanda scroll mengikuti latar */
    }

    // diisi dari panggung intro (saat masih menempel): v 0..1
    window.__fill = function (v) { if (v !== prog) { prog = v; draw(); } show(); };
    // statement ditarik naik supaya mulai menempel tepat saat intro selesai (tanpa ruang kosong)
    var wrap = sec.parentElement;   // pembungkus tetap (margin pada elemen yang di-pin akan dipindah ScrollTrigger ke spacer)
    /* layar sentuh: address bar yang naik-turun mengubah tinggi layar, membuat pin JavaScript "patah" di dasar halaman.
       Di sana dipakai position: sticky bawaan browser; ScrollTrigger hanya membaca posisi scroll */
    if (TOUCH) wrap.classList.add("stage-sticky");
    function pull() { wrap.style.marginTop = -Math.round(window.innerHeight * 0.02 + intro.offsetHeight) + "px"; }
    ScrollTrigger.addEventListener("refreshInit", pull);
    pull();
    ScrollTrigger.addEventListener("refresh", function () { if (window.innerWidth !== lastW || Math.abs(window.innerHeight - lastH) > 160) build(); });
    // satu panggung menempel: narasi tampil otomatis; lalu (mengikuti scroll) narasi memudar dan bagian pendaftaran muncul
    var cta = sec.querySelector(".cta"), panel = sec.querySelector(".statement__panel");
    var foot = sec.querySelector(".site-footer");
    var items = cta ? Array.prototype.slice.call(cta.querySelectorAll(".cta__title, .cta__line, .btn, .cta__meta, .docs__title, .docs__text, .docs__row")).concat(foot ? [foot] : []) : [], bg = cta ? cta.querySelector(".cta-bg") : null;
    gsap.set(items, { opacity: 0, y: 36 });
    gsap.set(bg, { opacity: 0 });
    // timeline transisi (narasi memudar → pendaftaran masuk) tidak langsung terikat scroll: dijaga supaya baru jalan
    // setelah narasi selesai muncul, lalu mengejar posisi scroll dengan halus (tidak ada konten yang tiba-tiba lenyap)
    var tl = gsap.timeline({ paused: true });
    tl.to(panel, { opacity: 0, y: -60, duration: 0.4, ease: "power2.in" })
      .to(items, { opacity: 1, y: 0, duration: 0.45, ease: "power3.out" }, 0.3)
      .fromTo(cta.querySelector(".btn"), { scale: 0.86 }, { scale: 1, duration: 0.35, ease: "back.out(1.6)" }, 0.5)
      .to(bg, { opacity: 1, duration: 0.55 }, 0.2);
    var pos = { v: 0 }, st1;
    function drive() {
      if (!st1) return;
      var ready = reveal.progress() >= 1 || reveal.reversed() && reveal.progress() === 0;
      var want = ready ? Math.min(1, Math.max(0, (st1.progress - 0.28) / 0.6)) : 0;
      gsap.to(pos, { v: want, duration: 0.7, ease: "power2.out", overwrite: true, onUpdate: function () {
        tl.progress(pos.v); sec.classList.toggle("is-cta", pos.v > 0.55);
        document.body.classList.toggle("cta-in", pos.v > 0.02);   /* pendaftaran mulai tampak: penanda scroll disembunyikan */
      } });
    }
    st1 = ScrollTrigger.create({
      trigger: TOUCH ? wrap : sec, start: "top top", end: TOUCH ? "bottom bottom" : "+=140%", pin: TOUCH ? false : sec, anticipatePin: TOUCH ? 0 : 1, refreshPriority: 1,
      onEnter: function () { pinned = true; sec.classList.add("is-pinned"); show(); reveal.timeScale(1).play(); },
      onLeaveBack: function () { pinned = false; sec.classList.remove("is-pinned"); show(); reveal.timeScale(2.5).reverse(); },
      onUpdate: drive
    });
    /* lompat ke pendaftaran: piksel biru menyapu layar dari bawah, halaman dipindah di baliknya, lalu piksel memudar */
    var jumping = false;
    window.__toTicket = function () {
      if (jumping) return;
      jumping = true;
      var w = document.createElement("canvas"); w.className = "wipe"; w.setAttribute("aria-hidden", "true");
      document.body.appendChild(w);
      var g = w.getContext("2d"), o = { v: 0 };
      w.width = w.clientWidth; w.height = w.clientHeight;
      var size = Math.round(w.width / 10), nx = Math.ceil(w.width / size), ny = Math.ceil(w.height / size), delay = [];
      for (var y = 0; y < ny; y++) for (var x = 0; x < nx; x++) delay.push(Math.random() * 0.4 + (1 - y / ny) * 0.6);
      function paint() {
        g.clearRect(0, 0, w.width, w.height); g.fillStyle = "#1536ff";
        for (var i = 0; i < delay.length; i++) {
          var k = Math.min(1, Math.max(0, (o.v * 1.15 - delay[i]) / 0.15));
          if (!k) continue;
          var s = size * k, off = (size - s) / 2;
          g.fillRect((i % nx) * size + off, Math.floor(i / nx) * size + off, s + 0.8, s + 0.8);
        }
      }
      gsap.to(o, { v: 1, duration: 0.6, ease: "power2.in", onUpdate: paint, onComplete: function () {
        window.scrollTo({ top: document.documentElement.scrollHeight - window.innerHeight, left: 0, behavior: "instant" });
        ScrollTrigger.update();
        reveal.progress(1);
        pos.v = 1; tl.progress(1); sec.classList.add("is-cta"); document.body.classList.add("cta-in");
        drive();
        /* isi pendaftaran masuk berurutan begitu tirai biru memudar */
        gsap.fromTo(items, { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, ease: "power3.out", stagger: 0.07, delay: 0.15 });
        gsap.to(w, { opacity: 0, duration: 0.45, delay: 0.1, ease: "power1.out", onComplete: function () { w.remove(); jumping = false; } });
      } });
    };
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () {
      if (window.innerWidth !== lastW || Math.abs(window.innerHeight - lastH) > 160) build();   // abaikan address bar HP
    }, 200); });
  })();

  /* Pendaftaran + dokumen + footer harus muat dalam satu layar: bila layarnya pendek, isinya diperkecil seperlunya */
  (function () {
    var sec = document.querySelector(".statement"), cta = sec && sec.querySelector(".cta");
    var inner = cta && cta.querySelector(".cta__inner"), foot = sec && sec.querySelector(".site-footer");
    if (!inner || !foot) return;
    function fitCta() {
      var fh = foot.offsetHeight;
      cta.style.setProperty("--foot", fh + "px");
      cta.style.paddingBottom = fh + "px";
      var avail = cta.clientHeight - fh - 24, need = inner.offsetHeight;
      var s = need > avail && avail > 0 ? avail / need : 1;
      inner.style.transform = s < 1 ? "scale(" + s.toFixed(3) + ")" : "";
    }
    if (window.ResizeObserver) { var ro = new ResizeObserver(fitCta); ro.observe(sec); ro.observe(inner); ro.observe(foot); }
    window.addEventListener("load", fitCta);
    fitCta();
  })();

  /* Beli Tiket: terasa ditekan, lalu memercikkan piksel kecil */
  (function () {
    var b = document.getElementById("ticket-btn");
    if (!b) return;
    var colors = ["#ffffff", "#96ff2b", "#ffffff", "#9fb0ff"];
    function press() { gsap.to(b, { scale: 0.93, duration: 0.1, ease: "power2.out", overwrite: "auto" }); }
    function release() { gsap.to(b, { scale: 1, duration: 0.7, ease: "elastic.out(1, 0.4)", overwrite: "auto" }); }
    function burst() {
      var r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      for (var i = 0; i < 26; i++) {
        var d = document.createElement("i"), a = (i / 26) * Math.PI * 2 + Math.random() * 0.3, far = 40 + Math.random() * 60;
        var x = cx + Math.cos(a) * r.width * 0.46, y = cy + Math.sin(a) * r.height * 0.5;   // mulai dari tepi tombol
        d.className = "btn-pix"; d.setAttribute("aria-hidden", "true");
        d.style.setProperty("--s", (6 + Math.round(Math.random() * 6)) + "px");
        d.style.background = colors[i % colors.length];
        document.body.appendChild(d);
        var t = 0.75 + Math.random() * 0.35;
        gsap.fromTo(d, { x: x, y: y, scale: 1, rotate: 0 },
          { x: x + Math.cos(a) * far, y: y + Math.sin(a) * far, scale: 0.45, rotate: Math.random() * 180, duration: t, ease: "power3.out" });
        gsap.to(d, { opacity: 0, duration: t * 0.45, delay: t * 0.55, ease: "power1.in", onComplete: function () { this.targets()[0].remove(); } });
      }
    }
    b.addEventListener("pointerdown", press);
    ["pointerup", "pointerleave", "pointercancel"].forEach(function (t) { b.addEventListener(t, release); });
    var leaving = false;
    b.addEventListener("click", function (e) {
      burst();
      if (e.detail === 0) { press(); gsap.delayedCall(0.12, release); }   // dipicu lewat keyboard
      var url = b.getAttribute("href");
      if (url === "#") { e.preventDefault(); return; }                    // link tiket belum ada
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (leaving) return;
      leaving = true;
      setTimeout(function () { leaving = false; window.location.assign(url); }, 450);   // beri waktu animasi terlihat
    });
  })();

  /* Tombol CTA magnetik */
  var btn = document.querySelector("[data-magnetic]");
  if (btn && window.matchMedia("(hover: hover)").matches) {
    var bx = gsap.quickTo(btn, "x", { duration: 0.5, ease: "power3.out" });
    var by = gsap.quickTo(btn, "y", { duration: 0.5, ease: "power3.out" });
    btn.addEventListener("mousemove", function (e) {
      var r = btn.getBoundingClientRect();
      bx((e.clientX - (r.left + r.width / 2)) * 0.3);
      by((e.clientY - (r.top + r.height / 2)) * 0.4);
    });
    btn.addEventListener("mouseleave", function () { bx(0); by(0); });
  }

})();

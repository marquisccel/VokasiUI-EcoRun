(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) {
    document.documentElement.classList.remove("js");
    document.querySelectorAll(".statement__text").forEach(function (el) { el.style.opacity = 1; });
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* Setelah reload selalu mulai dari atas: memulihkan posisi scroll di tengah panggung yang di-pin membuat
     tata letak/judul/garis tidak sinkron di sebagian browser (mis. Brave) */
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);

  /* Header: masuk dengan zoom halus */
  var img = document.querySelector(".site-header img");
  gsap.from(img, { scale: 1.12, duration: 1.6, ease: "power3.out" });

  /* Tagline: tiap baris naik dari mask */
  gsap.from(".tagline .line__inner", {
    yPercent: 110,
    rotate: 4,
    duration: 1.1,
    ease: "power4.out",
    stagger: 0.14,
    scrollTrigger: { trigger: ".tagline", start: "top 85%" }
  });

  /* Reveal umum */
  gsap.utils.toArray("[data-reveal]").forEach(function (el) {
    gsap.from(el, {
      y: 40, opacity: 0, duration: 0.9, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%" }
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
    var wide = window.matchMedia("(min-width: 861px)");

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
    var setP = gsap.quickTo(state, "p", { duration: 0.5, ease: "power3.out", onUpdate: render });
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
      if (on) gsap.fromTo(s.words, { opacity: 0, y: 16, filter: "blur(6px)" },
        { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.7, ease: "power3.out", stagger: 0.014, delay: 0.25, overwrite: true });
      else gsap.set(s.words, { opacity: 0, y: 16, filter: "blur(6px)", overwrite: true });
    }
    function setStop(s, on) { setDot(s, on); setText(s, on); }
    function resetAll() {
      state.p = 0; lastLp = 0; render();
      stops.forEach(function (s) { setStop(s, false); });
    }

    /* zoom masuk ke kepala pelari → latar berubah hijau (lanjut ke konten berikutnya) */
    var diveEl = document.createElement("div");
    diveEl.className = "dive"; diveEl.setAttribute("aria-hidden", "true");
    document.body.appendChild(diveEl);
    var head = { x: 0, y: 0, ox: 0, oy: 0, dirty: true };
    function measureHead() {
      var cheer = spr.querySelector(".rs--cheer"), prev = route.style.scale;
      route.style.scale = "none";
      var rr = route.getBoundingClientRect(), cr = cheer.getBoundingClientRect();
      route.style.scale = prev;
      head.x = cr.left + cr.width / 2 + bar.offsetWidth * (1 - state.p);
      head.y = cr.top + cr.height * 0.2;
      head.ox = head.x - rr.left; head.oy = head.y - rr.top;
      route.style.transformOrigin = head.ox + "px " + head.oy + "px";
      head.dirty = false;
    }
    function dive(d) {
      if (d <= 0) {
        if (route.style.scale) { route.style.scale = ""; route.style.opacity = ""; }
        diveEl.style.visibility = "hidden"; head.dirty = true;
        return;
      }
      if (head.dirty) measureHead();
      route.style.scale = Math.exp(d * Math.log(22)).toFixed(3);
      var r = Math.max(0, (d - 0.5) / 0.5);
      var maxR = Math.hypot(window.innerWidth, window.innerHeight) * 1.05;
      var rad = Math.pow(r, 1.5) * maxR;
      diveEl.style.clipPath = "circle(" + rad.toFixed(1) + "px at " + head.x.toFixed(1) + "px " + head.y.toFixed(1) + "px)";
      diveEl.style.visibility = rad > 0 ? "visible" : "hidden";
    }
    ScrollTrigger.addEventListener("refreshInit", function () { head.dirty = true; });

    function buildStage(mobile) {
      var form = gsap.fromTo(track, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", ease: "steps(72)", paused: true });
      var q = 0, p = 0, formed = false, pre, pin;
      function clamp(v) { return Math.min(1, Math.max(0, v)); }
      /* urutan murni mengikuti scroll: judul larut piksel demi piksel (q) → halaman kosong → garis start terbentuk (p) → lari */
      function apply(dir) {
        if (pre) q = pre.progress;      /* selalu baca posisi terbaru dari kedua trigger (aman saat reload di tengah halaman) */
        if (pin) p = pin.progress;
        var v = clamp(q / 0.8);
        window.__taglineV = v;
        if (window.__taglineScrub) window.__taglineScrub(v);
        form.progress(clamp((p - 0.03) / 0.09));
        var f = p >= 0.12;
        if (f !== formed) { formed = f; route.classList.toggle("is-formed", f); }
        var lp = clamp((p - 0.12) / 0.60);
        dive(clamp((p - 0.72) / 0.28));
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
        trigger: intro, start: 0, end: mobile ? "top 9%" : "top 12%",
        onUpdate: function (self) { q = self.progress; apply(self.direction); }
      });
      pin = ScrollTrigger.create({
        trigger: intro, start: mobile ? "top 9%" : "top 12%", end: mobile ? "+=400%" : "+=430%", pin: true, anticipatePin: 1,
        onUpdate: function (self) { p = self.progress; apply(self.direction); }
      });
      function onRefresh() { apply(0); }
      ScrollTrigger.addEventListener("refresh", onRefresh);
      apply(0);
      return function () {
        ScrollTrigger.removeEventListener("refresh", onRefresh); dive(0);
        form.kill(); gsap.set(track, { clearProps: "clipPath" });
        route.classList.remove("is-formed"); window.__taglineV = 0; if (window.__taglineScrub) window.__taglineScrub(0); resetAll();
      };
    }
    var mm = gsap.matchMedia();
    mm.add("(min-width: 861px)", function () { return buildStage(false); });
    mm.add("(max-width: 860px)", function () { return buildStage(true); });
    /* overlay hijau memudar setelah panel statement masuk (dibuat setelah pin agar posisinya dihitung belakangan) */
    ScrollTrigger.create({
      trigger: ".statement", start: "top 45%", end: "top 6%", refreshPriority: -1,
      onUpdate: function (self) { diveEl.style.opacity = (1 - self.progress).toFixed(3); }
    });

    /* spotlight lime mengikuti kursor di kartu */
    route.querySelectorAll(".route__body").forEach(function (b) {
      b.addEventListener("pointermove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.setProperty("--mx", (e.clientX - r.left) + "px");
        b.style.setProperty("--my", (e.clientY - r.top) + "px");
      });
    });
  }

  /* Clip-path reveal: panel lime membuka melingkar mengikuti scroll */
  gsap.fromTo("[data-clip-circle]",
    { clipPath: "circle(0% at 50% 50%)" },
    {
      clipPath: "circle(105% at 50% 50%)", ease: "none",
      scrollTrigger: { trigger: ".statement", start: "top 85%", end: "top 25%", scrub: true }
    });


  /* Statement: kata menyala satu per satu mengikuti scroll */
  var st = document.querySelector("[data-words]");
  if (st) {
    var words = st.textContent.trim().split(/\s+/);
    st.setAttribute("aria-label", words.join(" "));
    st.innerHTML = words.map(function (w) { return '<span class="w" aria-hidden="true">' + w + "</span>"; }).join(" ");
    gsap.to(st.querySelectorAll(".w"), {
      opacity: 1, ease: "none", stagger: 0.1,
      scrollTrigger: { trigger: st, start: "top 80%", end: "bottom 45%", scrub: true }
    });
  }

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
  gsap.from(".btn", {
    scale: 0.6, opacity: 0, duration: 0.9, ease: "back.out(1.7)",
    scrollTrigger: { trigger: ".btn", start: "top 92%" }
  });

  /* Footer: teks besar naik */
  gsap.from(".site-footer__big", {
    yPercent: 40, opacity: 0, duration: 1.2, ease: "power3.out",
    scrollTrigger: { trigger: ".site-footer", start: "top 90%" }
  });
})();

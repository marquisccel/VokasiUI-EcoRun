(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !window.gsap || !window.ScrollTrigger) {
    document.documentElement.classList.remove("js");
    document.querySelectorAll(".statement__text").forEach(function (el) { el.style.opacity = 1; });
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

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


  /* Route marathon: satu panggung di-pin (desktop). Judul larut → garis piksel terbentuk → pelari hijau berlari ke finish → merayakan */
  var route = document.querySelector("[data-route]");
  if (route) {
    var intro = route.closest(".intro") || route;
    var bar = route.querySelector(".route__progress");
    var track = route.querySelector(".route__track");
    var runner = route.querySelector(".route__runner");
    var wide = window.matchMedia("(min-width: 861px)");

    /* sprite pelari (pixel art): lari A, lari B, merayakan */
    var SPR = {
      a: ["......##....", ".....####...", ".....####...", "......##....", "....######..", "...##.##.##.", "..##..##..##", ".##...##....", "......##....", ".....####...", "....##..##..", "...##....##.", "..##......##"],
      b: ["......##....", ".....####...", ".....####...", "......##....", ".....####...", "....##.##.#.", "....#..##..#", "....#..##...", "......##....", ".....####...", ".....#..#...", ".....#..##..", "....##...#.."],
      c: ["#..........#", "##...##...##", ".##.####.##.", "..#.####.#..", "...#.##.#...", "....####....", ".....##.....", ".....##.....", ".....##.....", "....####....", "...##..##...", "...##..##...", "..###..###.."]
    };
    function sprite(rows, cls) {
      var px = 5, rects = "";
      rows.forEach(function (row, y) {
        for (var x = 0; x < row.length; x++) if (row[x] === "#") rects += '<rect x="' + (x * px) + '" y="' + (y * px) + '" width="' + px + '" height="' + px + '"/>';
      });
      return '<svg class="rs ' + cls + '" viewBox="0 0 60 65" fill="#45c200" aria-hidden="true">' + rects + "</svg>";
    }
    var spr = document.createElement("div");
    spr.className = "route__sprite";
    spr.innerHTML = sprite(SPR.a, "rs--a") + sprite(SPR.b, "rs--b") + sprite(SPR.c, "rs--c");
    runner.appendChild(spr);

    var state = { p: 0 };
    function render() {
      var p = state.p, horiz = wide.matches, r = ((1 - p) * 100).toFixed(2) + "%";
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

    function burst(host) {
      var colors = ["#1a2fff", "#45c200", "#96ff2b", "#0b1233"];
      for (var n = 0; n < 30; n++) {
        var d = document.createElement("span");
        d.className = "route__pix"; d.style.background = colors[n % colors.length];
        host.appendChild(d);
        var a = Math.random() * Math.PI * 2, rr = 60 + Math.random() * 130;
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

    function setStop(s, on) {
      if (s.on === on) return;
      s.on = on;
      if (on) {
        s.el.classList.add("is-on");
        if (s.words.length) gsap.fromTo(s.words, { opacity: 0, y: 16, filter: "blur(6px)" },
          { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.7, ease: "power3.out", stagger: 0.014, delay: 0.25, overwrite: true });
        if (s.kmNum && s.target > 0) gsap.to(s.counter, { v: s.target, duration: 1.5, ease: "power2.out",
          onUpdate: function () { s.kmNum.textContent = Math.round(s.counter.v); } });
        if (s.finish) { burst(s.el.querySelector(".route__dot")); spr.classList.add("is-cheer"); }
      } else {
        s.el.classList.remove("is-on");
        if (s.words.length) gsap.set(s.words, { opacity: 0, y: 16, filter: "blur(6px)", overwrite: true });
        gsap.killTweensOf(s.counter); s.counter.v = 0; if (s.kmNum) s.kmNum.textContent = "0";
        if (s.finish) spr.classList.remove("is-cheer");
      }
    }
    function resetAll() {
      state.p = 0; lastLp = 0; render();
      stops.forEach(function (s) { setStop(s, false); });
    }

    var mm = gsap.matchMedia();
    mm.add("(min-width: 861px)", function () {
      var form = gsap.fromTo(track, { clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0% 0 0)", duration: 1.5, ease: "steps(72)", paused: true });
      var formed = false;
      function lpOf(p) { return Math.min(1, Math.max(0, (p - 0.14) / 0.82)); }
      ScrollTrigger.create({
        trigger: intro, start: "center center", end: "+=330%", pin: true, anticipatePin: 1,
        onUpdate: function (self) {
          var p = self.progress, lp = lpOf(p), f = p >= 0.06;
          if (f !== formed) {
            formed = f;
            route.classList.toggle("is-formed", f);
            window.dispatchEvent(new Event(f ? "tagline:hide" : "tagline:show"));
            if (f) form.play(); else form.reverse();
            setStop(stops[0], f);
          }
          setP(lp);
          nudge(lp, self.direction);
          if (stops[1]) setStop(stops[1], lp >= 0.5);
          if (stops[2]) setStop(stops[2], lp >= 0.985);
        }
      });
      return function () {
        form.kill(); gsap.set(track, { clearProps: "clipPath" });
        route.classList.remove("is-formed"); window.dispatchEvent(new Event("tagline:show")); resetAll();
      };
    });
    mm.add("(max-width: 860px)", function () {
      ScrollTrigger.create({
        trigger: route, start: "top 65%", end: "bottom 65%",
        onUpdate: function (self) { setP(self.progress); nudge(self.progress, self.direction); }
      });
      stops.forEach(function (s) {
        ScrollTrigger.create({
          trigger: s.el, start: "top 65%",
          onEnter: function () { setStop(s, true); },
          onLeaveBack: function () { setStop(s, false); }
        });
        if (s.kmEl) gsap.fromTo(s.kmEl, { yPercent: 14 }, { yPercent: -14, ease: "none",
          scrollTrigger: { trigger: s.el, start: "top bottom", end: "bottom top", scrub: true } });
      });
      return resetAll;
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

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


  /* Route: garis start → checkpoint → finish; runner, hitung km, kata muncul, spotlight, confetti pixel */
  var route = document.querySelector("[data-route]");
  if (route) {
    var bar = route.querySelector(".route__progress");
    var runner = route.querySelector(".route__runner");
    var state = { p: 0 };
    function render() {
      var p = state.p;
      bar.style.transform = "scaleY(" + p + ")";
      var h = bar.offsetHeight;
      runner.style.transform = "translateY(" + (p * h) + "px)";
      runner.style.opacity = p > 0.003 && p < 0.985 ? 1 : 0;
    }
    var setP = gsap.quickTo(state, "p", { duration: 0.6, ease: "power3.out", onUpdate: render });
    render();
    ScrollTrigger.create({
      trigger: route, start: "top 65%", end: "bottom 65%",
      onUpdate: function (self) { setP(self.progress); }
    });

    /* pecah kata, tetap mempertahankan <strong>/<em> */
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
      for (var n = 0; n < 26; n++) {
        var d = document.createElement("span");
        d.className = "route__pix"; d.style.background = colors[n % colors.length];
        host.appendChild(d);
        var a = Math.random() * Math.PI * 2, r = 50 + Math.random() * 110;
        gsap.fromTo(d, { x: 0, y: 0, scale: 1, opacity: 1, rotate: 0 }, {
          x: Math.cos(a) * r, y: Math.sin(a) * r - 30, rotate: Math.random() * 360, scale: 0.4, opacity: 0,
          duration: 1 + Math.random() * 0.6, ease: "power3.out", onComplete: function () { this.targets()[0].remove(); }
        });
      }
    }

    route.querySelectorAll("[data-stop]").forEach(function (stop) {
      var words = splitWords(stop.querySelector("p") || document.createElement("p"));
      var kmEl = stop.querySelector(".route__km");
      var kmNum = kmEl ? kmEl.querySelector("b") : null;
      var target = kmEl ? parseInt(kmEl.getAttribute("data-km"), 10) : 0;
      var counter = { v: 0 };
      if (kmNum) kmNum.textContent = "0";

      /* km raksasa bergeser pelan (parallax) */
      if (kmEl) gsap.fromTo(kmEl, { yPercent: 14 }, { yPercent: -14, ease: "none",
        scrollTrigger: { trigger: stop, start: "top bottom", end: "bottom top", scrub: true } });

      ScrollTrigger.create({
        trigger: stop, start: "top 65%",
        onEnter: function () {
          stop.classList.add("is-on");
          if (words.length) gsap.fromTo(words, { opacity: 0, y: 16, filter: "blur(6px)" },
            { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.7, ease: "power3.out", stagger: 0.014, delay: 0.25, overwrite: true });
          if (kmNum && target > 0) gsap.to(counter, { v: target, duration: 1.5, ease: "power2.out",
            onUpdate: function () { kmNum.textContent = Math.round(counter.v); } });
          if (stop.classList.contains("route__stop--finish")) burst(stop.querySelector(".route__dot"));
        },
        onLeaveBack: function () {
          stop.classList.remove("is-on");
          if (words.length) gsap.set(words, { opacity: 0, y: 16, filter: "blur(6px)", overwrite: true });
          counter.v = 0; if (kmNum) kmNum.textContent = "0";
        }
      });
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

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


  /* Route: garis start → checkpoint → finish digambar mengikuti scroll */
  var route = document.querySelector("[data-route]");
  if (route) {
    gsap.fromTo(".route__progress", { scaleY: 0 }, {
      scaleY: 1, ease: "none",
      scrollTrigger: { trigger: route, start: "top 65%", end: "bottom 65%", scrub: 0.4 }
    });
    route.querySelectorAll("[data-stop]").forEach(function (stop) {
      ScrollTrigger.create({
        trigger: stop, start: "top 65%",
        onEnter: function () { stop.classList.add("is-on"); },
        onLeaveBack: function () { stop.classList.remove("is-on"); }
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

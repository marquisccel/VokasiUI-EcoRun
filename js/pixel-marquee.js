/* Marquee teks piksel: teks dirender ke kanvas lalu di-sampling jadi kotak-kotak kecil
   (gaya yang sama dengan partikel judul), kemudian digeser tanpa putus lewat CSS. */
(function () {
  "use strict";

  var marquee = document.querySelector(".marquee");
  if (!marquee) return;

  var ITEMS = ["MAKE IT MATTER", "ZERO PLASTIC WASTE", "5K & 10K", "18 APRIL 2027"];
  var INK = ["#1a2fff", "#0a1280"];   // biru terang & biru tua bergantian
  var SPEED = 55;                     // px per detik

  var canvas = document.createElement("canvas");
  canvas.className = "marquee__canvas";
  canvas.setAttribute("aria-hidden", "true");

  function build() {
    var vw = window.innerWidth;
    var fs = Math.max(30, Math.min(52, vw * 0.032));   // tinggi huruf
    var gap = Math.max(3, Math.round(fs / 11));        // ukuran grid piksel
    var cell = gap * 0.82;
    var H = Math.ceil(fs * 1.3);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);

    // 1) ukur satu set (teks + kotak pemisah)
    var m = document.createElement("canvas").getContext("2d");
    var font = "900 " + fs + "px Archivo, system-ui, sans-serif";
    m.font = font;
    if ("fontStretch" in m) m.fontStretch = "semi-expanded";
    if ("letterSpacing" in m) m.letterSpacing = (fs * 0.05) + "px";
    var sepW = fs * 0.5, spacing = fs * 0.9;
    var setW = 0;
    ITEMS.forEach(function (t) { setW += m.measureText(t).width + spacing + sepW + spacing; });
    setW = Math.ceil(setW);

    // 2) gambar set berulang ke kanvas sementara
    var copies = Math.ceil(vw / setW) + 2;
    var totalW = setW * copies;
    var off = document.createElement("canvas");
    off.width = totalW; off.height = H;
    var o = off.getContext("2d", { willReadFrequently: true });
    o.font = font;
    if ("fontStretch" in o) o.fontStretch = "semi-expanded";
    if ("letterSpacing" in o) o.letterSpacing = (fs * 0.05) + "px";
    o.textBaseline = "alphabetic";
    o.fillStyle = "#000";
    var x = 0;
    for (var c = 0; c < copies; c++) {
      ITEMS.forEach(function (t) {
        o.fillText(t, x, H / 2 + fs * 0.35);
        x +=o.measureText(t).width + spacing;
        o.fillRect(x, H / 2 - sepW / 2, sepW, sepW);
        x += sepW + spacing;
      });
    }
    var data = o.getImageData(0, 0, totalW, H).data;

    // 3) ubah jadi kotak piksel pada kanvas tampilan
    canvas.width = Math.round(totalW * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = totalW + "px";
    canvas.style.height = H + "px";
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, totalW, H);

    // warna bergantian tiap item (teks + pemisah)
    var itemEdges = [], ex = 0;
    for (var cc = 0; cc < copies; cc++) {
      ITEMS.forEach(function (t) {
        var w = m.measureText(t).width + spacing + sepW + spacing;
        itemEdges.push([ex, ex + w]); ex += w;
      });
    }
    for (var y = 0; y < H; y += gap) {
      for (var xx = 0; xx < totalW; xx += gap) {
        if (data[(y * totalW + xx) * 4 + 3] > 140) {
          var idx = 0;
          for (var e = 0; e < itemEdges.length; e++) { if (xx < itemEdges[e][1]) { idx = e; break; } }
          ctx.fillStyle = INK[idx % INK.length];
          ctx.fillRect(xx, y, cell, cell);
        }
      }
    }

    // 4) pasang & jalankan
    canvas.style.setProperty("--shift", setW + "px");
    canvas.style.setProperty("--dur", (setW / SPEED) + "s");
    if (!canvas.parentNode) marquee.appendChild(canvas);
    marquee.classList.add("is-pixel");
  }

  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(build, 250); });

  var ready = document.fonts && document.fonts.load
    ? document.fonts.load("900 40px Archivo").then(function () { return document.fonts.ready; }).catch(function () {})
    : Promise.resolve();
  ready.then(build);
})();

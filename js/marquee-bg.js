/* Latar piksel untuk marquee: kotak-kotak lime yang makin rapat ke bawah dan ke kanan,
   larut ke atas melewati batas banner sehingga tidak ada garis sambungan. */
(function () {
  "use strict";

  var marquee = document.querySelector(".marquee");
  if (!marquee) return;

  var canvas = document.createElement("canvas");
  canvas.className = "marquee__bg";
  canvas.setAttribute("aria-hidden", "true");
  marquee.insertBefore(canvas, marquee.firstChild);

  // pseudo-random deterministik agar pola tidak berubah-ubah tiap resize
  function rnd(i, j) {
    var s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function draw() {
    var W = marquee.clientWidth;
    var base = marquee.clientHeight;                 // tinggi strip teks
    var fade = Math.round(Math.max(90, Math.min(170, W * 0.09))); // zona larut ke atas
    var H = base + fade;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var g = W < 600 ? 8 : 10;                        // ukuran grid piksel
    var cell = g - 1.5;

    canvas.style.height = H + "px";
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    var ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    var rows = Math.ceil(H / g), cols = Math.ceil(W / g);
    for (var r = 0; r < rows; r++) {
      var y = r * g;
      var t = y / fade;                              // 0 di puncak zona larut → 1 di strip teks
      if (y >= fade) t = 1;
      t = Math.min(1, Math.max(0, t));
      for (var c = 0; c < cols; c++) {
        var x = c * g;
        var xr = x / W;                              // sisi kanan lebih pekat (sambung ke lime banner)
        var p = Math.pow(t, 1.7) * (0.55 + 0.45 * xr);
        if (y >= fade) p = 1;
        var k = rnd(c, r);
        if (k < p) {
          ctx.fillStyle = y >= fade ? (k < 0.5 ? "#9bff33" : "#aaff4d") : (k < 0.5 ? "#96ff2b" : "#b9ff6a");
          ctx.fillRect(x, y, cell, cell);
        }
      }
    }
  }

  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(draw, 200); });
  draw();
})();

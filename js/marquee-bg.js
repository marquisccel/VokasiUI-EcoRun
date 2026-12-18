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
    var H = base;                                    // piksel hanya di dalam strip, tidak menimpa teks banner
    var ramp = H * 0.8;                              // rapat penuh di 80% bawah strip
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
      var t = Math.min(1, y / ramp);                 // 0 di tepi atas strip → 1 di bawah
      for (var c = 0; c < cols; c++) {
        var x = c * g;
        var xr = x / W;                              // sisi kanan lebih pekat (sambung ke lime banner)
        var p = t >= 1 ? 1 : Math.pow(t, 1.5) * (0.6 + 0.4 * xr);
        var k = rnd(c, r);
        if (k < p) {
          ctx.fillStyle = t >= 1 ? (k < 0.5 ? "#9bff33" : "#aaff4d") : (k < 0.5 ? "#96ff2b" : "#b9ff6a");
          ctx.fillRect(x, y, cell, cell);
        }
      }
    }
  }

  var rt;
  window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(draw, 200); });
  draw();
})();

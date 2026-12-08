/* Liquid glass lens, after "Liquid Glass Button" by Ali Imam (designali-in).
   https://21st.dev/@designali-in/components/liquid-glass-button
   License listed as unknown.
   A rounded-rect displacement map bends the backdrop at the rim.
   Only Chromium applies an SVG filter inside backdrop-filter; everyone
   else keeps the frosted CSS in css/glass.css. */
(function () {
  function chromium() {
    var brands = navigator.userAgentData && navigator.userAgentData.brands;
    if (brands && brands.length) {
      return brands.some(function (b) {
        return /Chromium|Google Chrome|Microsoft Edge/.test(b.brand);
      });
    }
    return /Chrome|Chromium|Edg\//.test(navigator.userAgent) && !/Firefox/.test(navigator.userAgent);
  }

  if (!chromium() || !(window.CSS && CSS.supports("backdrop-filter", "blur(1px)"))) return;

  var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.cssText = "position:absolute;width:0;height:0";
  document.body.appendChild(svg);

  function lensMap(w, h, radius) {
    var canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext("2d");
    var img = ctx.createImageData(w, h);
    var hw = w / 2;
    var hh = h / 2;
    var bezel = Math.min(14, Math.max(6, Math.min(w, h) * 0.22));
    function sd(x, y) {
      var qx = Math.abs(x) - (hw - radius);
      var qy = Math.abs(y) - (hh - radius);
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - radius;
    }
    var i, j, x, y, d, t, nx, ny, len, m, dx, dy, k;
    for (j = 0; j < h; j++) {
      for (i = 0; i < w; i++) {
        x = i + 0.5 - hw;
        y = j + 0.5 - hh;
        d = sd(x, y);
        dx = 0;
        dy = 0;
        t = -d;
        if (t > 0 && t < bezel) {
          nx = sd(x + 0.6, y) - sd(x - 0.6, y);
          ny = sd(x, y + 0.6) - sd(x, y - 0.6);
          len = Math.hypot(nx, ny) || 1;
          m = Math.pow(1 - t / bezel, 2);
          dx = (-nx / len) * m;
          dy = (-ny / len) * m;
        }
        k = (j * w + i) * 4;
        img.data[k] = Math.round(128 + 127 * dx);
        img.data[k + 1] = Math.round(128 + 127 * dy);
        img.data[k + 2] = 128;
        img.data[k + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL();
  }

  var count = 0;
  function attach(el) {
    var id = "glass-lens-" + (++count);
    var NS = "http://www.w3.org/2000/svg";
    var filter = document.createElementNS(NS, "filter");
    filter.setAttribute("id", id);
    filter.setAttribute("x", "-12%");
    filter.setAttribute("y", "-12%");
    filter.setAttribute("width", "124%");
    filter.setAttribute("height", "124%");
    filter.setAttribute("color-interpolation-filters", "sRGB");
    var feImage = document.createElementNS(NS, "feImage");
    feImage.setAttribute("x", "0");
    feImage.setAttribute("y", "0");
    feImage.setAttribute("width", "100%");
    feImage.setAttribute("height", "100%");
    feImage.setAttribute("result", "map");
    feImage.setAttribute("preserveAspectRatio", "none");
    var feDisp = document.createElementNS(NS, "feDisplacementMap");
    feDisp.setAttribute("in", "SourceGraphic");
    feDisp.setAttribute("in2", "map");
    feDisp.setAttribute("scale", "22");
    feDisp.setAttribute("xChannelSelector", "R");
    feDisp.setAttribute("yChannelSelector", "G");
    filter.appendChild(feImage);
    filter.appendChild(feDisp);
    svg.appendChild(filter);

    function apply() {
      var w = Math.max(1, Math.round(el.offsetWidth));
      var h = Math.max(1, Math.round(el.offsetHeight));
      var radius = Math.min(w, h) / 2;
      var raw = getComputedStyle(el).borderTopLeftRadius;
      var parsed = parseFloat(raw);
      if (parsed) radius = Math.min(radius, parsed);
      var url = lensMap(w, h, radius);
      feImage.setAttribute("href", url);
      feImage.setAttributeNS("http://www.w3.org/1999/xlink", "href", url);
      var filterCss = "url(#" + id + ") blur(8px) saturate(1.75) brightness(1.08)";
      el.style.webkitBackdropFilter = filterCss;
      el.style.backdropFilter = filterCss;
    }
    apply();
    if (window.ResizeObserver) new ResizeObserver(apply).observe(el);
  }

  document.querySelectorAll(".glass").forEach(attach);
  window.addEventListener("resize", function () {
    /* maps rebuild through ResizeObserver */
  });
})();

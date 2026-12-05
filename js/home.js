/* Homepage interactions. Original WebGL ripple, scramble, trail,
   magnetic button, and folder spread. Not copied from the references. */
(function () {
  document.documentElement.classList.add("js");
  var I18N = window.VODEE_I18N || { zh: {}, ja: {} };
  var reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reduced = reducedQuery.matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;
  var hidden = document.hidden;
  var lang = "zh";

  var NOISE = "ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ#$%*+?";
  var PICS = [
    "assets/placeholders/kineo.svg",
    "assets/placeholders/flymedia.svg",
    "assets/placeholders/vr.svg",
    "assets/placeholders/tv.svg",
    "assets/placeholders/mmd.svg",
    "assets/placeholders/game.svg",
    "assets/placeholders/print-first.svg",
    "assets/placeholders/print-bench.svg",
    "assets/placeholders/clients.svg"
  ];

  function dict() { return I18N[lang] || I18N.zh; }

  function readLang() {
    try {
      var saved = localStorage.getItem("vodee-lang");
      if (saved && I18N[saved]) return saved;
    } catch (err) { /* private mode */ }
    return "zh";
  }

  var LATIN_SET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  function glyphsFor(el) {
    return el.getAttribute("data-glyphs") === "latin" ? LATIN_SET : NOISE;
  }

  function noise(final, alphabet) {
    return Array.from(final).map(function (ch) {
      if (ch === " " || ch === "/" || ch === "·") return ch;
      return alphabet[(Math.random() * alphabet.length) | 0];
    }).join("");
  }

  function applyLang(next) {
    lang = I18N[next] ? next : "zh";
    var copy = dict();
    document.documentElement.lang = lang === "ja" ? "ja" : "zh-Hans";
    document.documentElement.setAttribute("data-lang", lang);
    if (copy["home.meta.title"]) document.title = copy["home.meta.title"];
    var desc = document.querySelector('meta[name="description"]');
    if (desc && copy["home.meta.description"]) desc.setAttribute("content", copy["home.meta.description"]);
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (!Object.prototype.hasOwnProperty.call(copy, key)) return;
      el.dataset.final = String(copy[key]);
      if (reduced || el.dataset.locked === "1" || el.dataset.hold === "1") el.textContent = el.dataset.final;
    });
    document.querySelectorAll("[data-i18n-aria]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-aria");
      if (copy[key]) el.setAttribute("aria-label", copy[key]);
    });
    document.querySelectorAll(".lang [data-lang]").forEach(function (btn) {
      btn.setAttribute("aria-pressed", btn.getAttribute("data-lang") === lang ? "true" : "false");
    });
    var pileBtn = document.getElementById("pile-hit");
    var pile = document.getElementById("pile");
    if (pileBtn && pile) {
      var open = pile.classList.contains("is-open");
      pileBtn.setAttribute("aria-label", copy[open ? "home.folders.close" : "home.folders.open"] || "");
    }
    try { localStorage.setItem("vodee-lang", lang); } catch (err) { /* ignore */ }
  }

  document.querySelectorAll("[data-scramble]").forEach(function (el) {
    if (!el.dataset.final) el.dataset.final = el.textContent.trim();
  });

  function decode(el, lockAfter) {
    if (reduced) {
      el.textContent = el.dataset.final || "";
      if (lockAfter) el.dataset.locked = "1";
      return;
    }
    if (el._timer) cancelAnimationFrame(el._timer);
    el.dataset.decoding = "1";
    var final = Array.from(el.dataset.final || "");
    var alphabet = glyphsFor(el);
    var step = 0;
    var goal = 6 + final.length * 3;
    function frame() {
      step += 1;
      el.textContent = final.map(function (ch, i) {
        if (ch === " " || ch === "/" || ch === "·") return ch;
        if (step > 4 + i * 3) return ch;
        return alphabet[(Math.random() * alphabet.length) | 0];
      }).join("");
      if (step < goal) el._timer = requestAnimationFrame(frame);
      else {
        el.textContent = final.join("");
        el._timer = 0;
        el.dataset.decoding = "0";
        if (lockAfter) el.dataset.locked = "1";
      }
    }
    frame();
  }

  var noiseTimer = 0;
  function startNoise() {
    if (reduced || noiseTimer) return;
    noiseTimer = window.setInterval(function () {
      if (hidden) return;
      document.querySelectorAll("[data-scramble]").forEach(function (el) {
        if (el.dataset.locked === "1" || el.dataset.hold === "1" || el.dataset.decoding === "1") return;
        el.textContent = noise(el.dataset.final || "", glyphsFor(el));
      });
    }, 90);
  }
  function stopNoise() {
    if (!noiseTimer) return;
    window.clearInterval(noiseTimer);
    noiseTimer = 0;
  }

  document.querySelectorAll(".nav a").forEach(function (link) {
    var el = link.querySelector("[data-scramble]");
    if (!el) return;
    function on() {
      el.dataset.hold = "1";
      decode(el, false);
    }
    function off() {
      el.dataset.hold = "0";
      if (el._timer) cancelAnimationFrame(el._timer);
      el._timer = 0;
      el.dataset.decoding = "0";
      if (!reduced && el.dataset.locked !== "1") el.textContent = noise(el.dataset.final || "", glyphsFor(el));
    }
    link.addEventListener("pointerenter", on);
    link.addEventListener("pointerleave", off);
    link.addEventListener("focus", on);
    link.addEventListener("blur", off);
  });

  var canvas = document.getElementById("stage");
  var gl = null;
  var shaderFrame = 0;
  var mouse = { x: 0.5, y: 0.48, tx: 0.5, ty: 0.48, amp: 0, tamp: 0 };
  var start = performance.now();
  var draw = function () {};

  function bootShader() {
    if (reduced) return;
    gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return;
    function compile(type, source) {
      var shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return null;
      return shader;
    }
    var vs = compile(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}");
    var fs = compile(gl.FRAGMENT_SHADER, [
      "precision highp float;",
      "uniform vec2 uRes;",
      "uniform vec2 uMouse;",
      "uniform float uTime;",
      "uniform float uAmp;",
      "void main(){",
      "  vec2 p=(gl_FragCoord.xy-uMouse)/uRes.y;",
      "  float d=length(p);",
      "  float t=uTime;",
      "  float r1=pow(0.5+0.5*sin(d*42.0-t*2.1),14.0);",
      "  float r2=pow(0.5+0.5*sin(d*22.0-t*1.25+1.3),9.0);",
      "  float r3=pow(0.5+0.5*sin(d*64.0-t*2.8+0.4),20.0);",
      "  float ang=atan(p.y,p.x);",
      "  vec3 teal=vec3(0.22,0.86,0.78);",
      "  vec3 coral=vec3(1.0,0.36,0.46);",
      "  vec3 amber=vec3(0.98,0.74,0.38);",
      "  vec3 col=vec3(0.025,0.02,0.04);",
      "  float fall=exp(-d*1.15);",
      "  col+=teal*r1*fall;",
      "  col+=coral*r2*(0.35+0.65*fall);",
      "  col+=amber*r3*exp(-d*1.8);",
      "  col+=mix(teal,coral,0.5+0.5*sin(ang*2.0+t*0.35))*0.08*fall;",
      "  col+=vec3(0.95,0.9,1.0)*exp(-d*9.0)*(0.12+uAmp);",
      "  float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);",
      "  col+=(n-0.5)*0.035;",
      "  gl_FragColor=vec4(col,1.0);",
      "}"
    ].join("\n"));
    if (!vs || !fs) { gl = null; return; }
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { gl = null; return; }
    gl.useProgram(prog);
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var uRes = gl.getUniformLocation(prog, "uRes");
    var uMouse = gl.getUniformLocation(prog, "uMouse");
    var uTime = gl.getUniformLocation(prog, "uTime");
    var uAmp = gl.getUniformLocation(prog, "uAmp");

    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      var h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
    }

    draw = function (now) {
      shaderFrame = 0;
      if (hidden || reduced || !gl) return;
      resize();
      mouse.x += (mouse.tx - mouse.x) * 0.08;
      mouse.y += (mouse.ty - mouse.y) * 0.08;
      mouse.amp += (mouse.tamp - mouse.amp) * 0.08;
      mouse.tamp *= 0.96;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, mouse.x * canvas.width, (1 - mouse.y) * canvas.height);
      gl.uniform1f(uTime, (now - start) / 1000);
      gl.uniform1f(uAmp, mouse.amp);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      shaderFrame = requestAnimationFrame(draw);
    };
    window.addEventListener("resize", resize);
    resize();
    shaderFrame = requestAnimationFrame(draw);
  }

  function pointFromEvent(e) {
    mouse.tx = e.clientX / Math.max(1, window.innerWidth);
    mouse.ty = e.clientY / Math.max(1, window.innerHeight);
    mouse.tamp = Math.min(1, mouse.tamp + 0.35);
  }

  var trail = document.getElementById("trail");
  var lastSpawn = { x: -9999, y: -9999, t: 0 };
  var ghosts = [];

  function spawn(x, y) {
    if (reduced || hidden) return;
    var now = performance.now();
    var minGap = finePointer ? 70 : 120;
    var minDist = finePointer ? 40 : 70;
    if (now - lastSpawn.t < minGap) return;
    if (Math.hypot(x - lastSpawn.x, y - lastSpawn.y) < minDist) return;
    lastSpawn.x = x;
    lastSpawn.y = y;
    lastSpawn.t = now;
    var cap = finePointer ? 12 : 7;
    while (ghosts.length >= cap) {
      var old = ghosts.shift();
      if (old && old.parentNode) old.parentNode.removeChild(old);
    }
    var fig = document.createElement("figure");
    fig.className = "ghost";
    fig.style.setProperty("--dx", (Math.random() * 36 - 18).toFixed(1) + "px");
    fig.style.setProperty("--dy", (Math.random() * 28 - 16).toFixed(1) + "px");
    fig.style.setProperty("--rot", (Math.random() * 26 - 13).toFixed(1) + "deg");
    fig.style.left = x + "px";
    fig.style.top = y + "px";
    var img = document.createElement("img");
    img.alt = "";
    img.src = PICS[(Math.random() * PICS.length) | 0];
    var badge = document.createElement("b");
    badge.textContent = dict()["home.ph"] || "占位";
    fig.appendChild(img);
    fig.appendChild(badge);
    trail.appendChild(fig);
    ghosts.push(fig);
    requestAnimationFrame(function () { fig.classList.add("is-on"); });
    window.setTimeout(function () {
      fig.classList.add("is-out");
      window.setTimeout(function () {
        if (fig.parentNode) fig.parentNode.removeChild(fig);
        ghosts = ghosts.filter(function (node) { return node !== fig; });
      }, 420);
    }, 1200);
  }

  window.addEventListener("pointermove", function (e) {
    pointFromEvent(e);
    if (e.pointerType === "mouse") spawn(e.clientX, e.clientY);
  }, { passive: true });
  window.addEventListener("pointerdown", function (e) {
    pointFromEvent(e);
    spawn(e.clientX, e.clientY);
  }, { passive: true });

  var enter = document.getElementById("enter");
  if (finePointer && !reduced) {
    window.addEventListener("pointermove", function (e) {
      var rect = enter.getBoundingClientRect();
      var cx = rect.left + rect.width / 2;
      var cy = rect.top + rect.height / 2;
      var dx = e.clientX - cx;
      var dy = e.clientY - cy;
      var dist = Math.hypot(dx, dy);
      if (dist < 150 && dist > 0.01) {
        var pull = (1 - dist / 150) * 22;
        enter.style.transform = "translate(" + (dx / dist * pull).toFixed(2) + "px," + (dy / dist * pull).toFixed(2) + "px)";
      } else {
        enter.style.transform = "";
      }
    }, { passive: true });
  }

  var pile = document.getElementById("pile");
  var pileBtn = document.getElementById("pile-hit");
  var slips = Array.prototype.slice.call(pile.querySelectorAll(".slip"));

  function setPile(open) {
    pile.classList.toggle("is-open", open);
    pileBtn.setAttribute("aria-expanded", open ? "true" : "false");
    pileBtn.setAttribute("aria-label", dict()[open ? "home.folders.close" : "home.folders.open"] || "");
    slips.forEach(function (slip) {
      slip.tabIndex = open ? 0 : -1;
      if (open) slip.removeAttribute("aria-hidden");
      else slip.setAttribute("aria-hidden", "true");
    });
  }
  setPile(false);
  pileBtn.addEventListener("click", function () { setPile(!pile.classList.contains("is-open")); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setPile(false);
  });
  document.addEventListener("pointerdown", function (e) {
    if (!pile.contains(e.target)) setPile(false);
  });

  document.querySelectorAll(".lang [data-lang]").forEach(function (btn) {
    btn.addEventListener("click", function () { applyLang(btn.getAttribute("data-lang")); });
  });

  document.addEventListener("visibilitychange", function () {
    hidden = document.hidden;
    if (hidden) {
      if (shaderFrame) cancelAnimationFrame(shaderFrame);
      shaderFrame = 0;
      stopNoise();
      return;
    }
    startNoise();
    if (gl && !reduced) {
      if (shaderFrame) cancelAnimationFrame(shaderFrame);
      shaderFrame = requestAnimationFrame(draw);
    }
  });

  applyLang(readLang());
  if (reduced) {
    document.querySelectorAll("[data-scramble]").forEach(function (el) {
      el.textContent = el.dataset.final || el.textContent;
      el.dataset.locked = "1";
    });
  } else {
    startNoise();
    document.querySelectorAll(".mark [data-scramble]").forEach(function (el, index) {
      window.setTimeout(function () { decode(el, true); }, 90 + index * 200);
    });
    bootShader();
  }
})();

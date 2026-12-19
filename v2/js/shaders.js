export const catVertex = /* glsl */ `
attribute vec3 barycentric;
varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vViewPos;
varying vec3 vBary;
varying vec3 vLocalPos;

void main() {
  vBary = barycentric;
  vLocalPos = position;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vViewPos = mv.xyz;
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * mv;
}
`;

export const catFragment = /* glsl */ `
precision highp float;

uniform float uTime;
uniform float uBeat;
uniform float uBlink;
uniform sampler2D uCollage;
uniform vec3 uLightDir;
uniform vec3 uRimColor;

varying vec3 vNormal;
varying vec3 vWorldPos;
varying vec3 vViewPos;
varying vec3 vBary;
varying vec3 vLocalPos;

vec3 triplanar(sampler2D tex, vec3 p, vec3 n, float scale) {
  vec3 bf = pow(abs(n), vec3(4.0));
  bf /= max(dot(bf, vec3(1.0)), 1e-4);
  vec3 x = texture2D(tex, p.zy * scale).rgb;
  vec3 y = texture2D(tex, p.xz * scale).rgb;
  vec3 z = texture2D(tex, p.xy * scale).rgb;
  return x * bf.x + y * bf.y + z * bf.z;
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(-vViewPos);
  vec3 L = normalize(uLightDir);
  float ndl = max(dot(N, L), 0.0);
  float wrap = ndl * 0.65 + 0.35;
  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.6);
  float spec = pow(max(dot(reflect(-L, N), V), 0.0), 42.0);

  float beat = clamp(uBeat, 0.0, 4.0);
  float w0 = 1.0 - smoothstep(0.0, 1.0, beat);
  float w1 = smoothstep(0.0, 1.0, beat) * (1.0 - smoothstep(1.0, 2.0, beat));
  float w2 = smoothstep(1.0, 2.0, beat) * (1.0 - smoothstep(2.0, 3.0, beat));
  float w3 = smoothstep(2.0, 3.0, beat) * (1.0 - smoothstep(3.0, 4.0, beat));
  float w4 = smoothstep(3.0, 4.0, beat);

  vec3 hero = vec3(0.045, 0.045, 0.048) * (0.72 + 0.28 * wrap) + vec3(0.10) * rim * 0.18;

  vec3 asciiLit = vec3(0.38) + vec3(0.62) * pow(wrap, 0.9) + vec3(0.5) * rim;
  asciiLit += spec * 0.3;

  vec3 collage = triplanar(uCollage, vLocalPos * 1.05 + vec3(0.0, uTime * 0.012, 0.0), N, 0.85);
  collage *= 0.78 + 0.22 * wrap;
  float scan = 0.90 + 0.10 * sin((vWorldPos.y * 160.0) + uTime * 7.0);
  collage *= scan;

  float layers = abs(fract(vLocalPos.y * 38.0 + uTime * 0.04) - 0.5);
  float ridge = smoothstep(0.34, 0.49, layers);
  float valley = 1.0 - smoothstep(0.0, 0.16, layers);
  vec3 printCol = vec3(0.08, 0.09, 0.10) + vec3(0.20) * wrap;
  printCol += vec3(0.62, 0.70, 0.78) * ridge * (0.35 + spec * 0.8);
  printCol *= 1.0 - valley * 0.22;

  float gx = abs(fract(vLocalPos.x * 14.0) - 0.5);
  float gy = abs(fract(vLocalPos.y * 14.0) - 0.5);
  float gz = abs(fract(vLocalPos.z * 14.0) - 0.5);
  float gridLine = min(gx, min(gy, gz));
  float wire = 1.0 - smoothstep(0.0, 0.035, gridLine);
  printCol = mix(printCol, vec3(0.82, 0.92, 1.0), wire * 0.9);

  float scanY = fract(uTime * 0.11) * 2.2 - 0.2;
  float band = exp(-pow((vLocalPos.y - scanY) * 8.0, 2.0));
  printCol += vec3(0.50, 0.82, 1.0) * band * 0.7;

  float breath = 0.5 + 0.5 * sin(uTime * 0.7);
  vec3 silhouette = vec3(0.018, 0.019, 0.022);
  silhouette += uRimColor * rim * (0.85 + 0.25 * breath);
  silhouette += vec3(0.05) * wrap * 0.2;

  vec3 color = hero * w0 + asciiLit * w1 + collage * w2 + printCol * w3 + silhouette * w4;

  float grain = hash(gl_FragCoord.xy + uTime * 12.0) * 0.02;
  color += grain - 0.01;

  gl_FragColor = vec4(color, 1.0);
}
`;

export const eyeFragment = /* glsl */ `
precision highp float;
uniform float uTime;
uniform float uBeat;
uniform float uBlink;
varying vec3 vNormal;
varying vec3 vViewPos;

void main() {
  float glow = smoothstep(3.15, 4.0, uBeat);
  float open = 1.0 - uBlink;
  vec3 N = normalize(vNormal);
  vec3 V = normalize(-vViewPos);
  float rim = pow(1.0 - max(dot(N, V), 0.0), 1.6);
  vec3 dark = vec3(0.02);
  vec3 lit = vec3(0.95, 0.86, 0.55) * (0.55 + 0.45 * rim);
  vec3 color = mix(dark, lit, glow * open);
  if (open < 0.18) color = vec3(0.03);
  gl_FragColor = vec4(color, 1.0);
}
`;

export const quadVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

export const frostFragment = /* glsl */ `
precision highp float;
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform vec2 uResolution;
uniform float uTime;
uniform float uNear;
uniform float uFar;
uniform float uPierce;
uniform float uMaxBlur;
varying vec2 vUv;

float linearize(float d) {
  float z = d * 2.0 - 1.0;
  return (2.0 * uNear * uFar) / (uFar + uNear - z * (uFar - uNear));
}

void main() {
  vec2 uv = vUv;
  float pierce = clamp(uPierce, 0.0, 1.0);
  vec2 fromC = uv - 0.5;
  uv = 0.5 + fromC * (1.0 - pierce * 0.18);

  float depth = texture2D(tDepth, uv).r;
  float dist = linearize(depth);
  float isBg = step(0.9995, depth);

  // Closest glass contact stays sharp; farther mass blooms into haze.
  float nearGlass = 3.20;
  float farGlass = 4.35;
  float farFactor = smoothstep(nearGlass, farGlass, dist);
  farFactor = mix(farFactor, 1.0, isBg * 0.0);
  farFactor *= (1.0 - pierce);

  float radius = mix(0.15, uMaxBlur, pow(farFactor, 0.85));
  radius *= 1.0 + 0.05 * sin(uTime * 0.75);

  vec3 sharp = texture2D(tColor, uv).rgb;
  vec3 acc = vec3(0.0);
  float wsum = 0.0;
  const int TAPS = 32;
  for (int i = 0; i < TAPS; i++) {
    float fi = float(i);
    float ang = fi * 2.399963 + uTime * 0.05;
    float r = sqrt((fi + 0.5) / float(TAPS)) * radius;
    vec2 off = vec2(cos(ang), sin(ang)) * r / uResolution;
    // Depth-aware: prefer samples at similar depth so the sharp plane holds.
    float sd = texture2D(tDepth, uv + off).r;
    float w = 1.0 - 0.35 * abs(sd - depth);
    acc += texture2D(tColor, uv + off).rgb * w;
    wsum += w;
  }
  vec3 blurred = acc / max(wsum, 1e-4);

  vec3 bg = mix(vec3(0.965, 0.965, 0.955), vec3(0.02, 0.02, 0.025), pierce);
  vec3 cat = mix(sharp, blurred, smoothstep(0.02, 0.95, farFactor));

  // Farther forms lift toward a light-gray haze against the white glass.
  float haze = farFactor * (1.0 - pierce);
  cat = mix(cat, mix(vec3(0.08), bg, 0.55), haze * 0.72);
  cat = mix(sharp * 0.35, cat, smoothstep(0.0, 0.25, farFactor + 0.001));

  float alpha = 1.0 - isBg;
  // Soft halo around the silhouette.
  float halo = 0.0;
  for (int i = 0; i < 8; i++) {
    float ang = float(i) * 0.785398;
    vec2 off = vec2(cos(ang), sin(ang)) * (6.0 + 18.0 * haze) / uResolution;
    halo += 1.0 - step(0.9995, texture2D(tDepth, uv + off).r);
  }
  halo /= 8.0;
  vec3 color = bg;
  color = mix(color, mix(bg, vec3(0.72), 0.35), halo * haze * 0.85);
  color = mix(color, cat, alpha);

  float sheen = 0.008 * sin((uv.y * 70.0) + uTime * 0.55) * (1.0 - pierce);
  color += sheen;

  float crack = smoothstep(0.2, 0.9, pierce);
  float n = fract(sin(dot(floor(uv * 36.0), vec2(12.9898, 78.233))) * 43758.5453);
  color = mix(color, mix(color, vec3(0.03), 0.25 + n * 0.2), crack * 0.35);

  gl_FragColor = vec4(color, 1.0);
}
`;

export const asciiFragment = /* glsl */ `
precision highp float;
uniform sampler2D tColor;
uniform sampler2D tAscii;
uniform vec2 uResolution;
uniform float uTime;
uniform vec2 uMouse;
uniform float uCell;
uniform float uCols;
uniform float uRows;
uniform float uCount;
varying vec2 vUv;

void main() {
  vec2 res = uResolution;
  vec2 cell = vec2(uCell);
  vec2 grid = floor(vUv * res / cell);
  vec2 cellUv = fract(vUv * res / cell);
  vec2 sampleUv = (grid + 0.5) * cell / res;

  vec3 src = texture2D(tColor, sampleUv).rgb;
  float lum = dot(src, vec3(0.299, 0.587, 0.114));

  float shimmer = 0.045 * sin(uTime * 3.2 + grid.x * 0.37 + grid.y * 0.21);
  float stream = 0.03 * sin(grid.y * 0.55 - uTime * 4.0);
  lum = clamp(lum + shimmer + stream, 0.0, 1.0);

  vec2 m = uMouse;
  float md = distance(vUv, m);
  float ripple = sin(md * 46.0 - uTime * 7.0) * exp(-md * 7.5) * 0.16;
  lum = clamp(lum + ripple, 0.0, 1.0);

  float idx = floor(pow(lum, 0.85) * (uCount - 1.0) + 0.5);
  float col = mod(idx, uCols);
  float row = floor(idx / uCols);
  vec2 atlasUv = vec2((col + cellUv.x) / uCols, 1.0 - (row + (1.0 - cellUv.y)) / uRows);
  float glyph = texture2D(tAscii, atlasUv).r;

  float bgMask = smoothstep(0.03, 0.10, lum);
  vec3 ink = mix(vec3(0.78, 0.84, 0.92), vec3(1.0), lum);
  vec3 color = vec3(0.012, 0.013, 0.016);
  color += ink * glyph * bgMask * 1.15;
  color += ink * glyph * bgMask * 0.35;

  gl_FragColor = vec4(color, 1.0);
}
`;

export const crtFragment = /* glsl */ `
precision highp float;
uniform sampler2D tColor;
uniform vec2 uResolution;
uniform float uTime;
uniform float uGlitch;
varying vec2 vUv;

float hash(float n) { return fract(sin(n) * 43758.5453); }

void main() {
  vec2 uv = vUv;
  float pulse = uGlitch;
  float slice = step(0.965, hash(floor(uv.y * 42.0) + floor(uTime * 7.0)));
  uv.x += slice * pulse * 0.035 * (hash(uv.y * 90.0 + uTime) - 0.5);

  float ca = 0.0018 + pulse * 0.006;
  float r = texture2D(tColor, uv + vec2(ca, 0.0)).r;
  float g = texture2D(tColor, uv).g;
  float b = texture2D(tColor, uv - vec2(ca, 0.0)).b;
  vec3 color = vec3(r, g, b);

  float scan = 0.86 + 0.14 * sin((uv.y * uResolution.y) * 1.35 + uTime * 9.0);
  color *= scan;
  float drift = 0.04 * sin(uv.y * 8.0 - uTime * 1.4);
  color += drift * 0.15;

  float vig = smoothstep(1.15, 0.35, length(uv - 0.5));
  color *= mix(0.72, 1.0, vig);
  color *= vec3(0.95, 0.98, 1.05);

  gl_FragColor = vec4(color, 1.0);
}
`;

export const copyFragment = /* glsl */ `
precision highp float;
uniform sampler2D tColor;
uniform float uTime;
uniform float uVignette;
varying vec2 vUv;

void main() {
  vec3 color = texture2D(tColor, vUv).rgb;
  float vig = smoothstep(1.2, 0.28, length(vUv - 0.5));
  color *= mix(1.0, mix(0.55, 1.0, vig), uVignette);
  float breath = 0.015 * sin(uTime * 0.7);
  color += breath;
  gl_FragColor = vec4(color, 1.0);
}
`;

export const mixFragment = /* glsl */ `
precision highp float;
uniform sampler2D tA;
uniform sampler2D tB;
uniform sampler2D tC;
uniform sampler2D tD;
uniform sampler2D tE;
uniform float uBeat;
varying vec2 vUv;

void main() {
  float beat = clamp(uBeat, 0.0, 4.0);
  float w0 = 1.0 - smoothstep(0.0, 1.0, beat);
  float w1 = smoothstep(0.0, 1.0, beat) * (1.0 - smoothstep(1.0, 2.0, beat));
  float w2 = smoothstep(1.0, 2.0, beat) * (1.0 - smoothstep(2.0, 3.0, beat));
  float w3 = smoothstep(2.0, 3.0, beat) * (1.0 - smoothstep(3.0, 4.0, beat));
  float w4 = smoothstep(3.0, 4.0, beat);

  vec3 color = vec3(0.0);
  color += texture2D(tA, vUv).rgb * w0;
  color += texture2D(tB, vUv).rgb * w1;
  color += texture2D(tC, vUv).rgb * w2;
  color += texture2D(tD, vUv).rgb * w3;
  color += texture2D(tE, vUv).rgb * w4;
  gl_FragColor = vec4(color, 1.0);
}
`;

import { software } from "./software.js";
import * as T from "./three.js";
import { OrbitControls } from "./orbit.js";
const $ = (s) => document.querySelector(s),
  area = $("#scene"),
  scene = new T.Scene(),
  cam = new T.OrthographicCamera(-9, 9, 6, -6, 0.1, 100),
  gpu = !!document.createElement("canvas").getContext("webgl2"),
  gl = gpu ? new T.WebGLRenderer({ alpha: true, antialias: true }) : software();
area.prepend(gl.domElement);
gl.setPixelRatio(Math.min(devicePixelRatio, 2));
const orbit = new OrbitControls(cam, gl.domElement);
orbit.enablePan = false;
orbit.minZoom = 0.58;
orbit.maxZoom = 3.5;
const pi = Math.PI,
  V = T.Vector3,
  rad = pi / 180;
let env = document.createElement("canvas");
env.width = 512;
env.height = 256;
let ctx = env.getContext("2d"),
  grad = ctx.createLinearGradient(0, 0, 0, 256);
[
  "#fff",
  "#f4f9ff",
  "#8393aa",
  "#202636",
  "#fff",
  "#8194aa",
  "#17202c",
  "#eff6ff",
  "#526071",
].forEach((c, i) => grad.addColorStop(i / 8, c));
ctx.fillStyle = grad;
ctx.fillRect(0, 0, 512, 256);
ctx.fillStyle = "white";
for (let x of [45, 120, 320, 420]) ctx.fillRect(x, 20, 32, 120);
scene.environment = new T.CanvasTexture(env);
scene.environment.mapping = T.EquirectangularReflectionMapping;
scene.environment.colorSpace = T.SRGBColorSpace;
scene.add(new T.HemisphereLight(0xffffff, 0xabbdd4, 1.25));
for (let [x, y, z, i] of [
  [4, 9, 3, 1.7],
  [-4, 4, -7, 2],
]) {
  let l = new T.DirectionalLight(0xffffff, i);
  l.position.set(x, y, z);
  scene.add(l);
}
function mat(color, metalness = 0.72, roughness = 0.29) {
  return new T.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    side: T.DoubleSide,
  });
}
const steel = mat(0xbac4d1),
  bright = mat(0xf1f6ff, 0.82, 0.18),
  iron = mat(0x546174),
  dark = mat(0x222933),
  black = mat(0x0e131c, 0.3),
  gold = mat(0xe19b48),
  orange = mat(0xff5214, 0.36),
  white = mat(0xffffff, 0.15);
function place(p, o, x = 0, y = 0, z = 0) {
  p.add(o);
  o.position.set(x, y, z);
  return o;
}
function group(p, ...a) {
  return place(p, new T.Group(), ...a);
}
function mesh(p, g, m, ...a) {
  return place(p, new T.Mesh(g, m), ...a);
}
function cyl(p, m, r, h, x = 0, y = 0, z = 0, axis = "x", n = 48) {
  let o = mesh(
    p,
    new T.CylinderGeometry(r, r, h, gpu ? n : Math.min(n, 24)),
    m,
    x,
    y,
    z,
  );
  if (axis == "x") o.rotation.z = -pi / 2;
  if (axis == "z") o.rotation.x = pi / 2;
  return o;
}
function box(p, m, w, h, d, ...a) {
  return mesh(p, new T.BoxGeometry(w, h, d), m, ...a);
}
function ring(p, m, r, t, x, y = 0, z = 0, axis = "x") {
  let o = mesh(
    p,
    new T.TorusGeometry(r, t, gpu ? 10 : 5, gpu ? 56 : 20),
    m,
    x,
    y,
    z,
  );
  if (axis == "x") o.rotation.y = pi / 2;
  return o;
}
function bolt(p, x, y, z, axis = "x") {
  cyl(p, dark, 0.112, 0.04, x, y, z, axis);
  cyl(p, bright, 0.084, 0.11, x, y, z, axis, 6);
}
let crank = group(scene),
  shell = group(scene),
  units = [];
const shaft = (p, m, r, h, z, x = 0) => cyl(p, m, r, h, x, 0, z, "z");
shaft(crank, iron, 1.54, 0.27, -3.32);
shaft(crank, steel, 1.62, 0.13, -3.43);
for (let i = 0; i < 56; i++) {
  let g = group(crank, 0, 0, -3.39);
  g.rotation.z = (i * pi) / 28;
  box(g, iron, 0.15, 0.105, 0.23, 1.61, 0, 0);
}
shaft(crank, steel, 0.46, 0.6, -3);
shaft(crank, steel, 0.45, 0.68, 3);
for (let i = 0; i < 5; i++)
  shaft(crank, i % 2 ? dark : iron, i % 2 ? 0.84 : 0.91, 0.1, 3.21 + i * 0.1);
shaft(crank, dark, 0.68, 0.08, 3.7);
shaft(crank, bright, 0.38, 0.14, 3.74);
shaft(crank, iron, 0.24, 0.2, 3.78);
for (let i = 0; i < 6; i++)
  bolt(
    crank,
    0.54 * Math.cos((i * pi) / 3),
    0.54 * Math.sin((i * pi) / 3),
    3.76,
    "z",
  );
const colors = ["#299ce9", "#9166d9", "#ff6828", "#85949f"],
  names = ["Впуск", "Сжатие", "Рабочий ход", "Выпуск"],
  desc = [
    "Открыт впускной клапан. Поршень движется к валу и втягивает смесь.",
    "Оба клапана закрыты. Поршень движется к головке и сжимает смесь.",
    "Смесь воспламеняется. Расширяющиеся газы толкают поршень к валу.",
    "Открыт выпускной клапан. Поршень вытесняет отработавшие газы.",
  ];
// Hollow machined parts. Lathe axis Y, rotated to the pin axis Z.
function tube(parent, m, outer, inner, length, x, z) {
  let r = outer,
    b = inner,
    d = length / 2,
    e = Math.min(0.017, (r - b) / 4, d * 0.35);
  let profile = [
    [b, -d + e],
    [b + e, -d],
    [r - e, -d],
    [r, -d + e],
    [r, d - e],
    [r - e, d],
    [b + e, d],
    [b, d - e],
    [b, -d + e],
  ];
  let part = mesh(
    parent,
    new T.LatheGeometry(
      profile.map(([a, h]) => new T.Vector2(a, h)),
      gpu ? 56 : 32,
    ),
    m,
    x,
    0,
    z,
  );
  part.rotation.x = pi / 2;
  return part;
}
function joint(p, rod, s) {
  cyl(p, steel, 1.01, 0.49, 0.4);
  cyl(p, bright, 1.018, 0.08, 0.64);
  for (let j = 0; j < 3; j++) {
    cyl(p, dark, 1.027, 0.062, 0.27 + j * 0.126);
    cyl(p, bright, 1.032, 0.031, 0.28 + j * 0.126);
  }
  // Retain lower skirt, expose both pin bearings
  let path = [
    [0.93, -0.64],
    [1, -0.64],
    [1.01, -0.62],
    [1.01, 0.17],
    [0.93, 0.17],
    [0.93, -0.64],
  ];
  let skirt = mesh(
    p,
    new T.LatheGeometry(
      path.map(([x, y]) => new T.Vector2(x, y)),
      36,
      s > 0 ? 0.39 : pi + 0.39,
      pi - 0.78,
    ),
    steel,
  );
  skirt.rotation.z = -pi / 2;
  let pin = tube(p, mat(0x8093a9, 0.85, 0.21), 0.17, 0.101, 1.876, -0.16, 0),
    clips = [],
    bosses = [];
  for (let q of [-1, 1]) {
    bosses.push(tube(p, steel, 0.329, 0.173, 0.61, -0.16, q * 0.65));
    tube(bosses.at(-1), iron, 0.28, 0.18, 0.022, 0, 0, 0).position.y = q * 0.31;
    bosses.at(-1).children[0].rotation.x = 0;
    let clip = mesh(
      p,
      new T.TorusGeometry(0.184, 0.021, 6, 36, 5.55),
      gold,
      -0.16,
      0,
      q * 0.978,
    );
    clips.push(clip);
  }
  box(rod, iron, 3.18, 0.32, 0.24, 1.745, 0, 0);
  for (let q of [-1, 1]) box(rod, steel, 3.05, 0.08, 0.36, 1.81, q * 0.17, 0);
  shaft(rod, steel, 0.49, 0.6, 0);
  shaft(rod, gold, 0.37, 0.64, 0);
  shaft(rod, iron, 0.287, 0.68, 0);
  ring(rod, bright, 0.46, 0.025, 0, 0, 0.3, "z");
  tube(rod, iron, 0.34, 0.23, 0.54, 3.6, 0);
  tube(rod, gold, 0.232, 0.171, 0.566, 3.6, 0);
  return { pin, clips, bosses };
}
const drive = group(scene),
  D = 7.41,
  loops = [],
  cams = [];
// Two independent chain planes. Solve for a whole number of pitches.
const N = 60;
let R = 0.66,
  A,
  L,
  pitch;
for (let i = 0; i < 12; i++) {
  A = Math.acos(-R / D);
  L = Math.sqrt(D * D - R * R);
  pitch = (2 * L + R * (2 * pi + 2 * A)) / N;
  R = (pitch * 12) / (2 * pi);
}
const arc = R * (2 * pi - 2 * A),
  total = N * pitch;
function pathAt(t) {
  t = ((t % total) + total) % total;
  if (t < arc) return [R * Math.cos(A + t / R), R * Math.sin(A + t / R)];
  t -= arc;
  if (t < L)
    return [
      R * Math.cos(A) + t * Math.sin(A),
      -R * Math.sin(A) + t * Math.cos(A),
    ];
  t -= L;
  if (t < 4 * A * R)
    return [
      D + 2 * R * Math.cos(-A + t / (2 * R)),
      2 * R * Math.sin(-A + t / (2 * R)),
    ];
  t -= 4 * A * R;
  return [
    D + 2 * R * Math.cos(A) - t * Math.sin(A),
    2 * R * Math.sin(A) + t * Math.cos(A),
  ];
}
function gear(g, r, n, zero) {
  shaft(g, iron, r - 0.105, 0.15, 0);
  shaft(g, dark, r - 0.218, 0.17, 0);
  ring(g, steel, r - 0.17, 0.042, 0, 0, 0.085, "z");
  shaft(g, steel, r * 0.4, 0.24, 0);
  shaft(g, gold, r * 0.29, 0.26, 0);
  cyl(g, iron, r * 0.2, 0.31, 0, 0, 0, "z", 6);
  for (let i = 0; i < n; i++) {
    let f = group(g);
    f.rotation.z = zero + ((i + 0.5) * 2 * pi) / n;
    box(f, steel, 0.18, 0.127, 0.135, r - 0.06, 0, 0);
    if (n === 24 && i % 4 === 0) {
      box(f, iron, 0.67, 0.21, 0.19, 0.78, 0, 0);
      bolt(f, 0.76, 0, 0.113, "z");
    }
  }
  box(g, orange, 0.16, 0.075, 0.024, r - 0.24, 0, 0.106);
}
shaft(drive, steel, 0.235, 0.9, 4.17);
for (let s of [1, -1]) {
  let z = s === 1 ? 4.08 : 4.54,
    g = group(drive, 0, 0, z);
  g.rotation.z = s === 1 ? 0 : pi;
  let small = group(g),
    big = group(g, D),
    links = [];
  gear(small, R, 12, A);
  gear(big, 2 * R, 24, -A - (arc + L) / (2 * R));
  let camshaft = group(drive, D * s),
    end = s === 1 ? -1.86 : -3.26;
  shaft(camshaft, steel, 0.19, z - end, (z + end) / 2);
  for (let j of [end + 0.14, end + 1.16, end + 2.55, end + 4.1, z - 0.46]) {
    shaft(camshaft, iron, 0.248, 0.22, j);
    ring(camshaft, gold, 0.24, 0.023, 0, 0, j, "z");
  }
  for (let j = 0; j < N; j++) {
    let link = group(g),
      m = j % 12 === 0 ? orange : j % 2 ? iron : gold;
    for (let q of [-1, 1])
      box(
        link,
        m,
        pitch + 0.025,
        0.155,
        0.055,
        pitch / 2,
        0,
        q * (j % 2 ? 0.121 : 0.169),
      );
    cyl(link, steel, 0.093, 0.374, 0, 0, 0, "z", 10);
    cyl(link, dark, 0.056, 0.405, 0, 0, 0, "z", 8);
    links.push(link);
  }
  loops.push({ small, big, links, camshaft });
}
// The lobe is the convex hull of base and nose circles. Its support
// along the follower normal determines the exact tappet displacement.
const base = 0.43,
  nose = 0.08,
  ecc = (base - nose) * Math.SQRT2;
function lobe(parent, z, offset, k, s) {
  let phase0 = (s === 1 ? pi : 0) + ((offset - (k ? 630 : 90)) * rad) / 2;
  let g = group(parent, 0, 0, z);
  g.rotation.z = phase0;
  let shape = new T.Shape();
  shape.absarc(ecc, 0, nose, -pi / 4, pi / 4, false);
  shape.absarc(0, 0, base, pi / 4, (7 * pi) / 4, false);
  shape.closePath();
  let geo = new T.ExtrudeGeometry(shape, {
    depth: 0.29,
    bevelEnabled: false,
    curveSegments: 18,
  });
  geo.setIndex(
    Array.from({ length: geo.attributes.position.count }, (_, i) => i),
  );
  mesh(g, geo, iron, 0, 0, -0.145);
  shaft(g, k ? orange : blueCam, 0.058, 0.3, 0, 0.415);
}
const blueCam = mat(0x2599e6, 0.28);
let helix = [];
for (let j = 0; j <= 100; j++)
  helix.push(
    new V(j / 100, 0.17 * Math.cos(0.4 * j), 0.17 * Math.sin(0.4 * j)),
  );
const springGeo = new T.TubeGeometry(
  new T.CatmullRomCurve3(helix),
  110,
  0.028,
  6,
  false,
);
let exploded = 0;
function transmission() {
  for (let { small, big, links, camshaft } of loops) {
    small.rotation.z = angle * rad;
    big.rotation.z = camshaft.rotation.z = (angle * rad) / 2;
    links.forEach((link, j) => {
      let t = j * pitch + (angle + revOffset) * rad * R,
        [x, y] = pathAt(t),
        [xx, yy] = pathAt(t + pitch);
      link.position.set(x, y, 0);
      link.rotation.z = Math.atan2(yy - y, xx - x);
    });
  }
}

let rpm = 800,
  limiter = false,
  elapsed = 0,
  fast = false,
  revOffset = 0;
let angle = 394,
  selected = 0,
  playing = true,
  mode = 0;
for (let i = 0; i < 4; i++) {
  let s = i % 2 ? -1 : 1,
    z = 2.1 - i * 1.4,
    offset = [0, 360, 540, 180][i],
    pin = group(crank, 0, 0, z);
  pin.rotation.z = i == 1 || i == 2 ? pi : 0;
  shaft(pin, bright, 0.29, 1, 0, 0.83);
  for (let q of [-1, 1]) {
    shaft(pin, iron, 0.48, 0.22, q * 0.48, 0.83);
    box(pin, iron, 1.27, 0.96, 0.22, 0.22, 0, q * 0.48);
    shaft(pin, iron, 0.69, 0.23, q * 0.48, -0.54);
    shaft(pin, steel, 0.36, 0.25, q * 0.48, 0);
    shaft(pin, steel, 0.33, 0.25, q * 0.63);
  }
  let bank = group(shell, 0, 0, z),
    p = group(scene, 0, 0, z),
    rod = group(scene, 0, 0, z);
  bank.rotation.z = p.rotation.z = s < 0 ? pi : 0;
  function sleeve(m, r, h, x) {
    let a = mesh(
      bank,
      new T.CylinderGeometry(r, r, h, 48, 1, true, s > 0 ? 0 : pi, pi),
      m,
      x,
    );
    a.rotation.z = -pi / 2;
  }
  sleeve(iron, 1.1, 3.75, 3.56);
  sleeve(steel, 1.075, 3.75, 3.56);
  for (let j = 0; j < 13; j++) {
    let x = 1.75 + j * 0.29;
    sleeve(dark, 1.17, 0.082, x);
    sleeve(steel, 1.18, 0.045, x);
    for (let q of [-1, 1]) box(bank, steel, 0.07, 0.04, 0.11, x, 0, q * 1.13);
  }
  for (let q of [-1, 1]) box(bank, iron, 3.8, 0.047, 0.055, 3.6, 0, q * 1.096);
  let head = group(bank),
    cutHead = group(bank);
  for (let [m, r, w, x] of [
    [dark, 1.24, 0.11, 5.54],
    [steel, 1.26, 0.18, 5.68],
    [orange, 1.23, 0.14, 5.82],
    [iron, 1.16, 0.21, 5.99],
    [dark, 1.08, 0.09, 6.13],
  ]) {
    cyl(head, m, r, w, x);
    let profile = [
      [0, -w / 2],
      [r, -w / 2],
      [r, w / 2],
      [0, w / 2],
    ];
    let segment = mesh(
      cutHead,
      new T.LatheGeometry(
        profile.map(([a, b]) => new T.Vector2(a, b)),
        28,
        s > 0 ? 0 : pi,
        pi,
      ),
      m,
      x,
    );
    segment.rotation.z = -pi / 2;
    box(cutHead, m, w, 0.012, 2 * r, x, 0, 0);
  }
  for (let j = 0; j < 8; j++) {
    let y = Math.sin((j * pi) / 4) * 0.98,
      d = Math.cos((j * pi) / 4) * 0.98;
    bolt(head, 6.2, y, d);
    bolt(head, 5.47, y, d);
  }
  let valves = [];
  for (let q of [-1, 1]) {
    let v = group(bank, 0, 0, q * 0.55);
    valves.push(v);
    cyl(v, bright, 0.29, 0.07, 5.44);
    cyl(v, steel, 0.07, 1.52, 6.18);
    cyl(v, iron, 0.235, 0.1, 6.93);
    v.spring = mesh(bank, springGeo, bright, 6.25, 0, q * 0.55);
    cyl(v, steel, 0.385, 0.058, 6.95);
    lobe(loops[i % 2].camshaft, z + q * 0.55, offset, q > 0 ? 1 : 0, s);
    ring(bank, q < 0 ? mat(0x258adc) : iron, 0.29, 0.042, 5.455, 0, q * 0.55);
  }
  cyl(bank, white, 0.133, 0.66, 6.4);
  cyl(bank, gold, 0.16, 0.22, 6.23, 0, 0, "x", 6);
  cyl(bank, gold, 0.09, 0.18, 5.42);
  let spark = mesh(
    bank,
    new T.SphereGeometry(0.12),
    new T.MeshBasicMaterial({ color: 0xfff5ac }),
    5.32,
  );
  let parts = joint(p, rod, s);
  let gas = cyl(bank, mat(0xffffff, 0, 0.47), 1.046, 1);
  gas.material.transparent = true;
  gas.material.depthWrite = false;
  gas.material.side = T.FrontSide;
  units.push({
    parts,
    head,
    cutHead,
    bank,
    p,
    rod,
    gas,
    spark,
    valves,
    s,
    z,
    offset,
  });
  $("#pick").add(new Option("Цилиндр " + (i + 1), i));
}
function motion() {
  transmission();
  units.forEach(({ parts, p, rod, gas, spark, valves, s, z, offset }, i) => {
    let a = (angle + offset) % 720,
      t = a * rad,
      x = 0.83 * Math.cos(t),
      y = 0.83 * Math.sin(t),
      d = x + Math.sqrt(3.6 ** 2 - y * y);
    p.position.x = s * (d + 0.16);
    rod.position.set(s * x, s * y, z);
    rod.rotation.z = Math.atan2(-s * y, s * (d - x));
    gas.scale.y = 5.48 - d - 0.84;
    gas.position.x = 5.48 - gas.scale.y / 2;
    let f = Math.floor(a / 180);
    gas.material.color.set(
      fast ? 0xa9becb : f === 2 && a < 395 ? "#ffac19" : colors[f],
    );
    gas.material.opacity = fast
      ? 0.4
      : f === 1
        ? 0.42 + (0.43 * (a - 180)) / 180
        : f === 2
          ? 0.87
          : 0.56;
    spark.visible = !fast && a >= 358 && a < 383;
    valves.forEach((v, k) => {
      let lift = Math.max(
        0,
        ecc * Math.cos(((a - (k ? 630 : 90)) * rad) / 2) + nose - base,
      );
      v.position.x = -lift;
      v.spring.scale.x = 0.63 - lift;
    });
    let spread = mode === 3 ? exploded : 0;
    parts.pin.position.z = spread * 1.64;
    parts.bosses[1].position.z = 0.65 + spread * 2.36;
    parts.clips[1].position.z = 0.978 + spread * 2.52;
    parts.clips[0].position.z = -0.978 - spread * 0.36;
  });
  crank.rotation.z = angle * rad;
}
const tags = ["Поршень", "Шатун", "Коленвал", "Клапаны"].map((name, i) => {
  let b = document.createElement("div");
  b.className = "tag";
  b.textContent = name;
  $("#labels").append(b);
  let line = document.createElementNS("http://www.w3.org/2000/svg", "path");
  line.setAttribute("stroke", "#637387");
  line.setAttribute("stroke-width", "1");
  $("#wires").append(line);
  return { b, line };
});
let w, h;
function resize() {
  w = area.clientWidth;
  h = area.clientHeight;
  gl.setSize(w, h);
  let width =
    mode === 3
      ? Math.max(6.6, (5.5 * w) / h)
      : mode === 5
        ? Math.max(6.8, (6.3 * w) / h)
        : Math.max(w < 760 ? 19.7 : 21, ((mode === 4 ? 9.8 : 13.5) * w) / h);
  cam.left = -width / 2;
  cam.right = width / 2;
  cam.top = (width * h) / w / 2;
  cam.bottom = -cam.top;
  cam.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(area);
resize();
function view(i) {
  for (let loop of loops) {
    loop.small.parent.visible = i !== 5;
    loop.camshaft.visible = i !== 5 || loop === loops[selected % 2];
  }
  for (let u of units) {
    u.gas.visible = u.head.visible = i !== 5;
    u.cutHead.visible = i === 5;
  }
  mode = i;
  if (i !== 3) {
    exploded = 0;
    $("#pull input").value = 0;
  }
  resize();
  shell.visible = i !== 1 && i !== 3;
  drive.visible = i !== 1 && i !== 3;
  crank.visible = i !== 3 && i !== 5;
  units.forEach((u, j) => {
    u.p.visible = u.rod.visible = (i !== 3 && i !== 5) || j === selected;
    u.bank.visible = i !== 5 || j === selected;
  });
  $("#detail").hidden = i < 3;
  $("#pull").hidden = i !== 3;
  $("#detail strong").textContent = [
    "",
    "",
    "",
    "Поршневой палец",
    "Цепной привод ГРМ",
    "Клапанный механизм",
  ][i];
  $("#detail p").textContent = [
    "",
    "",
    "",
    "Палец соединяет бобышки поршня с верхней головкой шатуна. Бронзовая втулка позволяет шатуну качаться.",
    "Две цепи приводят по одному распредвалу на каждый ряд цилиндров. Звёздочки на 12 и 24 зуба дают отношение 2 к 1.",
    "Кулачок нажимает на толкатель, открывая клапан. Пружина возвращает клапан в седло. Синяя метка обозначает впуск, оранжевая — выпуск.",
  ][i];
  let u = units[selected];
  motion();
  orbit.target.copy(target());
  cam.position
    .copy(orbit.target)
    .add(
      new V(
        ...(i === 2
          ? [0, 21, 0.001]
          : i === 3
            ? [-6 * u.s, 18, 8]
            : i === 4
              ? [1, 6, 22]
              : i === 5
                ? [u.s * 4, 18, 8]
                : [5, 16, 13]),
      ),
    );
  cam.zoom = 1;
  orbit.update();
  cam.updateProjectionMatrix();
  document
    .querySelectorAll("nav button")
    .forEach((b, j) => b.classList.toggle("on", i === j));
}
function target() {
  let u = units[selected];
  if (mode === 3)
    return new V(u.p.position.x - u.s * 0.53, 0, u.z + exploded * 0.96);
  if (mode === 4) return new V(0, 0.25, 3.6);
  if (mode === 5) return new V(6.49 * u.s, 0.15, u.z);
  return new V(0, w < 760 ? 0 : 0.55, 0.35);
}
view(0);
function labels() {
  let u = units[selected],
    a = units[3];
  let titles = ["Поршень № " + (selected + 1), "Шатун", "Коленвал", "Клапаны"];
  let pos = null;
  let points = [
    new V(u.p.position.x, 1, u.z),
    a.rod.localToWorld(new V(1.8, 0.2, 0)),
    new V(0, 0, 4.6),
    new V(6.54, 0.18, -1.25),
  ];
  if (mode === 3) {
    titles = ["Палец", "Шатун", "Втулка", "Стопорное кольцо"];
    points = [
      u.p.localToWorld(new V(-0.16, 0.13, exploded * 1.64 + 0.89)),
      u.rod.localToWorld(new V(2.24, 0.17, 0)),
      u.rod.localToWorld(new V(3.6, 0.175, 0.28)),
      u.p.localToWorld(new V(-0.16, 0.19, 0.978 + exploded * 2.52)),
    ];
    pos = [
      [0.45, 0.78],
      [u.s > 0 ? 0.26 : 0.81, 0.81],
      [0.47, 0.19],
      [0.79, 0.72],
    ];
    if (u.s < 0) pos[1] = [0.81, 0.39];
  } else if (mode === 4) {
    titles = ["Цепь", "Распредвал", "Коленвал", "Звёздочка"];
    points = [
      new V(3.2, 1, 4.08),
      new V(-D, 0, 4.58),
      new V(0, 0, 4.68),
      new V(D, 0.87, 4.2),
    ];
    pos = [
      [0.64, 0.19],
      [0.22, 0.8],
      [0.48, 0.81],
      [0.8, 0.25],
    ];
  } else if (mode === 5) {
    titles = ["Распредвал", "Пружина", "Толкатель", "Кулачок"];
    points = [
      new V(D * u.s, 0, u.z - 1),
      new V(6.5 * u.s, 0.15, u.z + 0.55),
      new V((6.95 + u.valves[1].position.x) * u.s, 0.34, u.z + 0.55),
      new V(D * u.s, 0.25, u.z - 0.55),
    ];
    pos = [
      [0.5, 0.15],
      [0.33, 0.8],
      [0.67, 0.8],
      [u.s > 0 ? 0.77 : 0.23, 0.35],
    ];
  }
  tags.forEach(({ b, line }, i) => {
    if (b.textContent !== titles[i]) b.textContent = titles[i];
    let v = points[i].project(cam),
      x = ((v.x + 1) * w) / 2,
      y = ((1 - v.y) * h) / 2;
    let hide = (mode === 1 && i === 3) || x < 0 || x > w || y < 0 || y > h;
    b.hidden = hide;
    line.style.display = hide ? "none" : "";
    if (hide) return;
    let dx = i === 0 ? u.s * 0.37 : [-1, -0.09, -0.17, 0.31][i],
      dy = i === 0 ? (u.z > 0 ? 0.76 : 0.32) : [0, 0.16, 0.85, 0.26][i];
    if (pos) {
      dx = pos[i][0] - 0.5;
      dy = pos[i][1];
    }
    let margin = b.offsetWidth / 2 + 6;
    let X = Math.max(margin, Math.min(w - margin, w * (0.5 + dx))),
      Y = Math.max(24, Math.min(h - 40, h * dy));
    b.style.left = X + "px";
    b.style.top = Y + "px";
    line.setAttribute(
      "d",
      `M${X} ${Y} L${x} ${y} m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0`,
    );
    line.style.fill = "#fff";
  });
}
document
  .querySelectorAll("nav button")
  .forEach((b, i) => (b.onclick = () => view(i)));
$("#reset").onclick = () => view(0);
$("#tags").onclick = (e) => {
  $("#labels").style.display = $("#wires").style.display =
    e.currentTarget.classList.toggle("on") ? "block" : "none";
};
document.querySelectorAll("#zoom button").forEach(
  (b, i) =>
    (b.onclick = () => {
      cam.zoom = T.MathUtils.clamp(cam.zoom * (i ? 0.8 : 1.25), 0.58, 3.5);
      cam.updateProjectionMatrix();
    }),
);
function run(v) {
  if (v && !rpm) {
    rpm = 800;
    rpmBox.value = 800;
  }
  last = performance.now();
  if (v && mode === 3 && exploded) {
    exploded = 0;
    $("#pull input").value = 0;
  }
  playing = v;
  $("#play").innerHTML =
    '<svg viewBox="0 0 24 24"><path d="' +
    (v ? "M6 4h4v16H6zM14 4h4v16h-4z" : "M6 3l14 9-14 9z") +
    '"/></svg>';
  $("#play").ariaLabel = v ? "Пауза" : "Пуск";
}
let last = performance.now();
const rpmBox = $("#rpm"),
  speed = $("#speed");
function choose(value, cut = false) {
  rpm = Math.max(0, Math.min(7000, Math.round(value)));
  limiter = cut;
  elapsed = 0;
  rpmBox.value = rpm;
  speed.value = "1";
  run(rpm > 0);
}
rpmBox.onfocus = () => rpmBox.select();
rpmBox.onchange = () => {
  if (rpmBox.value === "") {
    rpmBox.value = rpm;
    return;
  }
  choose(rpmBox.valueAsNumber);
};
rpmBox.onkeydown = (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    if (rpmBox.value !== "") choose(rpmBox.valueAsNumber);
    rpmBox.blur();
  }
  if (e.key === "Escape") {
    rpmBox.value = rpm;
    rpmBox.blur();
  }
};
$("#idle").onclick = () => choose(800);
$("#limit").onclick = () => choose(7000, true);
speed.onchange = () => {
  if (rpm) run(true);
};
document.addEventListener("visibilitychange", () => (last = performance.now()));
run(true);
$("#play").onclick = () => run(!playing);
let phase = () => (angle + units[selected].offset) % 720;
function seek(t) {
  run(false);
  angle = (t + 720 - units[selected].offset) % 720;
  update(t);
}
$("#angle").oninput = (e) => seek(+e.target.value);
$("#pick").onchange = (e) => {
  selected = +e.target.value;
  if (mode === 3 || mode === 5) view(mode);
  update(phase());
};
names.forEach((n, i) => {
  let b = document.createElement("button");
  b.textContent = n;
  b.style.setProperty("--c", colors[i]);
  b.onclick = () => seek(i * 180 + 85);
  $("footer").append(b);
  $("#rail").innerHTML += '<i style="--c:' + colors[i] + '"></i>';
});
function update(t) {
  if (fast && playing) {
    $("#caption").textContent =
      "Из-за частоты кадров вал может казаться неподвижным или вращаться назад. Выберите замедление.";
    $("output").textContent = "—";
    document
      .querySelectorAll("footer button")
      .forEach((b) => b.classList.remove("active"));
    return;
  }
  $("#angle").value = Math.floor(t);
  $("output").textContent = Math.floor(t) + "°";
  let f = Math.floor((t % 720) / 180);
  $("#caption").textContent = desc[f];
  document
    .querySelectorAll("footer button")
    .forEach((b, i) => b.classList.toggle("active", i === f));
}
onkeydown = (e) => {
  if ($("#help").open || e.target.matches("select,button,input")) return;
  if (e.code === "Space") {
    e.preventDefault();
    run(!playing);
  }
  if (e.key.startsWith("Arrow"))
    seek((phase() + (e.key === "ArrowRight" ? 5 : 715)) % 720);
};
$("#pull input").oninput = (e) => {
  exploded = e.target.value / 100;
  if (exploded) run(false);
};
let state = "";
let lastDial = -1000;
function frame(now) {
  const dt = Math.max(0, now - last);
  last = now;
  const scale =
    speed.value === "demo"
      ? Math.min(1, 15 / Math.max(1, rpm))
      : Number(speed.value);
  const oldFast = fast;
  fast = playing && rpm * scale > 100;
  if (oldFast !== fast) $("article").classList.toggle("fast", fast);
  if (playing) {
    const prev = elapsed;
    elapsed += dt * scale;
    // Integrate the sinusoidal speed exactly, independently of frame rate.
    const k = (2 * pi) / 300;
    const advance =
      0.006 *
      (limiter
        ? 6850 * (elapsed - prev) +
          (150 * (Math.sin(k * elapsed) - Math.sin(k * prev))) / k
        : rpm * (elapsed - prev));
    const next = angle + advance;
    revOffset = (revOffset + 720 * Math.floor(next / 720)) % 3600;
    angle = next % 720;
  }
  if ((playing && !fast) || oldFast !== fast) update(phase());
  if (now - lastDial >= 65 || !playing) {
    let current = limiter
      ? Math.round(6850 + 150 * Math.cos((2 * pi * elapsed) / 300))
      : rpm;
    if (document.activeElement !== rpmBox && limiter) rpmBox.value = current;
    $(".gauge i").style.width = 100 - current / 70 + "%";
    $("#idle").setAttribute(
      "aria-pressed",
      rpm === 800 && speed.value === "1" && playing,
    );
    $("#limit").setAttribute("aria-pressed", limiter);
    lastDial = now;
  }
  motion();
  if (mode === 3) {
    let t = target();
    cam.position.add(t.clone().sub(orbit.target));
    orbit.target.copy(t);
  }
  let key = [
    angle,
    revOffset,
    fast,
    mode,
    selected,
    exploded,
    w,
    h,
    cam.zoom,
    ...cam.position.toArray(),
    ...cam.quaternion.toArray(),
  ].join(",");
  if (key !== state) {
    gl.render(scene, cam);
    labels();
    state = key;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

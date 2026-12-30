const $ = (id) => document.getElementById(id),
  fmt = (x) => x.toFixed(1).replace(".", ","),
  colors = ["#1684cf", "#dc5824"];
const clip = (x) => Math.max(0, Math.min(1, x)),
  ramp = (t, a, b) => {
    let x = clip((t - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
let mode = 3,
  t = 0,
  playing = true,
  pressure = 9,
  last = performance.now(),
  flowTime = 0;
$("branches").innerHTML = colors
  .map((c, i) => {
    let y = 105 + 164 * i,
      letter = "AB"[i];
    return `<g transform="translate(0 ${y})">
<path id="drain${i}" d="M486 19${i ? "" : "V82H545"}V${357 - y}H158" fill="none" stroke="#6a8096" stroke-width="3" stroke-dasharray="7 10"/>
<rect x="250" y="-26" width="112" height="52" rx="8" fill="#233749"/>
<rect x="261" y="-19" width="84" height="38" fill="url(#metal)"/>
<g id="coil${i}">${Array.from({ length: 10 }, (_, j) => `<rect x="${262 + 8 * j}" y="-20" width="6" height="40" rx="3" fill="${c}"/>`).join("")}</g>
<rect x="389" y="-23" width="150" height="46" rx="6" fill="#fff" stroke="#718498" stroke-width="3"/>
<path d="M421 -35V-13" stroke="#f1b24e" stroke-width="11"/>
<path d="M486 12V35" stroke="#b6c5d1" stroke-width="10"/>
<path d="M455 0V-35H564V0H730" stroke="#dbe4ea" stroke-width="13" fill="none" stroke-linejoin="round"/>
<path id="oil${i}" d="M455 0V-35H564V0H730" stroke="${c}" stroke-width="12" fill="none" stroke-linejoin="round"/>
<path id="flow${i}" d="M455 0V-35H564V0H730" stroke="white" stroke-width="3" fill="none" stroke-dasharray="6 11" stroke-linecap="round"/>
<path id="route${i}" fill="none" stroke="${c}" stroke-width="10"/>
<g id="spool${i}"><rect x="339" y="-5" width="171" height="10" fill="url(#metal)" stroke="#536574"/>
${[403, 475].map((x) => `<rect x="${x}" y="-20" width="23" height="40" rx="3" fill="url(#metal)" stroke="#54687b"/>`).join("")}</g>
<path id="spring${i}" fill="none" stroke="#40556c" stroke-width="2"/>
<text x="306" y="48" text-anchor="middle" font-weight="bold" id="act${i}"></text>
<circle cx="594" cy="-32" r="14" fill="${c}"/><text x="594" y="-27" text-anchor="middle" style="fill:white;font-weight:bold">${letter}</text>
<text x="615" y="-24" class="val" id="bar${i}" style="fill:${c}"></text>
<text x="646" y="36" text-anchor="middle" class="tiny" id="state${i}"></text>
<path d="M718 -6V-56H952V-43H730V-6M718 6V56H952V43H730V6" fill="url(#hatch)" stroke="#899bac"/>
<rect id="cavity${i}" x="729" y="-43" height="86" fill="${c}"/>
<g id="ram${i}"><path d="M0 -43H17V-32H28V32H17V43H0Z" fill="url(#piston)" stroke="#415366"/><path d="M5 -39H14M5 39H14" stroke="#1f2d3e" stroke-width="6"/></g>
<rect x="859" y="-10" width="94" height="20" fill="url(#metal)" stroke="#7f91a2"/>
<path id="return${i}" stroke="#5c7082" stroke-width="2" fill="none"/>
<rect x="937" y="-43" width="15" height="86" fill="url(#piston)" stroke="#43596a"/>
${Array.from({ length: 9 }, (_, j) => `<g id="disc${i}_${j}">${[-1, 1].map((s) => `<g transform="scale(1 ${s})"><rect x="0" y="${j % 2 ? 10 : 15}" width="10" height="${j % 2 ? 27 : 30}" rx="1" stroke="${j % 2 ? "#934718" : "#475c6d"}" fill="${j % 2 ? "#d58943" : "url(#piston)"}"/>${j % 2 ? '<path d="M2 12v23M8 12v23" stroke="#84451b" stroke-width="2"/>' : ""}</g>`).join("")}</g>`).join("")}
<text id="gap${i}" x="839" y="76" class="tiny" text-anchor="middle"></text>
<text id="force${i}" x="1035" y="-14" text-anchor="middle" class="val"></text>
<rect x="975" y="0" width="120" height="9" rx="4" fill="#e0e8ee"/>
<rect x="975" y="0" width="0" id="meter${i}" height="9" rx="4" fill="${c}"/>
<text id="lock${i}" x="1035" y="35" text-anchor="middle" font-weight="bold"></text></g>`;
  })
  .join("");
function pressures(ms) {
  let h = pressure,
    k = 1.5;
  let fill = k * ramp(ms, 35, 340),
    take = ramp(ms, 340, 760);
  let incoming = fill + (h - k) * (0.68 * take + 0.32 * ramp(ms, 760, 1040));
  let outgoing = k + (h - k) * (1 - take) - k * ramp(ms, 760, 960);
  if (mode === 0) return [h * (1 - ramp(ms, 0, 470)), 0];
  if (mode === 1) return [incoming, 0];
  if (mode === 2) return [0, incoming];
  return mode === 3 ? [outgoing, incoming] : [incoming, outgoing];
}
const X = (ms) => 35 + (ms * 555) / 1200,
  Y = (p) => 104 - (p * 92) / 14;
function chart() {
  let s = "";
  for (let p of [0, 7, 14])
    s += `<path d="M35 ${Y(p)}H590" stroke="#dce4ea"/><text x="24" y="${Y(p) + 4}" text-anchor="end">${p}</text>`;
  for (let m = 0; m <= 1200; m += 300)
    s += `<text x="${X(m)}" y="124" text-anchor="${m === 1200 ? "end" : "middle"}">${m === 0 ? "0" : (m / 1000).toFixed(1).replace(".", ",") + " с"}</text>`;
  s += `<path d="M35 ${Y(1.5)}H590" stroke="#8b9baa" stroke-dasharray="3 4"/>`;
  for (let i of [0, 1]) {
    let d = "";
    for (let m = 0; m <= 1200; m += 5)
      d += (m ? "L" : "M") + X(m) + " " + Y(pressures(m)[i]);
    s += `<path d="${d}" stroke="${colors[i]}" stroke-width="3" fill="none"/>`;
  }
  $("plot").innerHTML =
    s +
    '<path d="M0 4V105" stroke="#233749" stroke-width="1.5" id="cursor"/>' +
    colors
      .map(
        (c, i) =>
          `<circle id="dot${i}" r="5" fill="${c}" stroke="white" stroke-width="2"/>`,
      )
      .join("");
}
function spring(a, b, y, n, r) {
  let d = "M" + a + " " + y;
  for (let i = 1; i < 2 * n; i++)
    d += "L" + (a + ((b - a) * i) / (2 * n)) + " " + (y + (i % 2 ? r : -r));
  return d + "L" + b + " " + y;
}
function attr(id, k, v) {
  $(id).setAttribute(k, v);
}
function show(id, v) {
  if ($(id).textContent !== v) $(id).textContent = v;
}
function render() {
  let p = pressures(t),
    q = pressures(Math.max(0, t - 2)),
    next = pressures(t + 2);
  show("lineN", fmt(pressure) + " бар");
  show("pressure", fmt(pressure) + " бар");
  show("clock", (t / 1000).toFixed(2).replace(".", ",") + " / 1,20 с");
  $("timeline").value = t;
  attr("cursor", "transform", "translate(" + X(t) + " 0)");
  attr("rotor", "transform", "rotate(" + flowTime * 0.19 + " 100 281)");
  attr("feed", "stroke-dashoffset", -flowTime * 0.035);
  p.forEach((v, i) => {
    let delta = next[i] - q[i],
      feed = delta > 0,
      drain = delta < 0 || v === 0,
      move = feed ? -12 : drain ? 17 : 0;
    let travel = clip(v / 1.5),
      force = Math.max(0, (v - 1.5) * 0.5),
      stroke = 56 * travel;
    attr("dot" + i, "cx", X(t));
    attr("dot" + i, "cy", Y(v));
    attr("coil" + i, "opacity", feed ? 1 : drain ? 0.13 : 0.55);
    attr("spool" + i, "transform", "translate(" + move + " 0)");
    attr("spring" + i, "d", spring(498 + move, 536, 0, 5, 8));
    attr(
      "route" + i,
      "d",
      feed ? "M421 -19V-10H455V-19" : drain ? "M455 -17V11H486V21" : "",
    );
    attr("oil" + i, "opacity", v === 0 ? 0 : 0.27 + (0.73 * v) / 14);
    attr("flow" + i, "opacity", delta ? 1 : 0);
    attr("flow" + i, "stroke-dashoffset", flowTime * (feed ? -0.09 : 0.09));
    attr("drain" + i, "opacity", delta < 0 ? 1 : 0);
    attr("drain" + i, "stroke-dashoffset", -flowTime * 0.09);
    show("act" + i, feed ? "Подача" : drain ? "Слив" : "Удержание");
    show("bar" + i, fmt(v) + " бар");
    show(
      "state" + i,
      v === 0
        ? "Без давления"
        : delta < 0
          ? "Разгрузка"
          : feed
            ? travel < 1
              ? "Заполнение"
              : "Рост давления"
            : "Под давлением",
    );
    attr("cavity" + i, "width", 34 + stroke);
    attr("cavity" + i, "opacity", 0.09 + (0.82 * v) / 14);
    attr("ram" + i, "transform", "translate(" + (763 + stroke) + " 0)");
    attr("return" + i, "d", spring(791 + stroke, 859, 0, 5, 7));
    for (let j = 0; j < 9; j++)
      attr(
        "disc" + i + "_" + j,
        "transform",
        "translate(" + (791 + stroke + j * (10 + (56 - stroke) / 9)) + " 0)",
      );
    show(
      "gap" + i,
      travel < 1
        ? "Ход поршня " + Math.round(travel * 100) + " %"
        : "Зазор выбран",
    );
    show("force" + i, force.toFixed(2).replace(".", ",") + " кН");
    attr("meter" + i, "width", (120 * force) / 6.25);
    show(
      "lock" + i,
      force > 0.001
        ? delta < 0
          ? "Ослабление"
          : feed
            ? "Прижим"
            : "Зажат"
        : travel === 1
          ? "Касание"
          : "Разомкнут",
    );
  });
  let a = mode === 3 ? "A" : "B",
    b = mode === 1 || mode === 4 ? "A" : "B";
  let info =
    mode === 0
      ? t < 470
        ? [
            "Сброс давления",
            "Канал A соединён со сливом. Усилие падает, и возвратная пружина отводит поршень.",
          ]
        : [
            "Нейтраль",
            "Оба пакета разомкнуты. Насос продолжает поддерживать давление в общей линии.",
          ]
      : t < 340
        ? [
            "Заполнение пакета " + b,
            "Масло перемещает поршень. До 1,5 бар он выбирает зазоры между дисками. Сила прижима пока равна нулю.",
          ]
        : t < 760
          ? mode >= 3
            ? [
                "Передача нагрузки",
                "Давление в пакете " +
                  a +
                  " падает, а в пакете " +
                  b +
                  " растёт. Прижим плавно переходит от одного пакета к другому.",
              ]
            : [
                "Начало прижима",
                "Поршень дошёл до дисков. Теперь рост давления увеличивает силу, с которой фрикционы прижимаются к стальным дискам.",
              ]
          : t < 1040
            ? [
                "Усиление прижима",
                (mode >= 3 ? "Пакет " + a + " отпущен. " : "") +
                  "Давление в пакете " +
                  b +
                  " приближается к давлению линии. Диски уже соприкасаются.",
              ]
            : [
                (b === "A" ? "Первая" : "Вторая") + " передача",
                "Пакет " +
                  b +
                  " зажат. Золотник удерживает давление. Измените давление в линии и сравните усилие прижима.",
              ];
  show(
    "step",
    ["1 → N", "N → 1", "N → 2", "1 → 2", "2 → 1"][mode] +
      "  /  " +
      (t === 1200 ? "ЗАВЕРШЕНО" : playing ? "ПЕРЕКЛЮЧЕНИЕ" : "ПАУЗА"),
  );
  show("stage", info[0]);
  show("explain", info[1]);
  show("play", playing ? "Ⅱ  Пауза" : t >= 1200 ? "Повторить" : "▶ Пуск");
}
function start() {
  t = 0;
  playing = true;
  last = performance.now();
  render();
}
let modes = [...$("modes").children];
modes.forEach(
  (btn, i) =>
    (btn.onclick = () => {
      mode = i;
      modes.forEach((b) => b.classList.toggle("on", btn === b));
      chart();
      start();
    }),
);
$("line").oninput = (e) => {
  pressure = +e.target.value;
  chart();
  render();
};
$("play").onclick = () => {
  if (t === 1200) return start();
  playing = !playing;
  last = performance.now();
  render();
};
$("replay").onclick = start;
function seek(v) {
  playing = false;
  t = Math.round(v);
  render();
}
$("timeline").oninput = (e) => seek(+e.target.value);
function point(e) {
  let r = $("plot").getBoundingClientRect();
  seek(1200 * clip((((e.clientX - r.left) * 600) / r.width - 35) / 555));
}
$("plot").onpointerdown = (e) => {
  $("plot").setPointerCapture(e.pointerId);
  point(e);
};
$("plot").onpointermove = (e) => {
  if ($("plot").hasPointerCapture(e.pointerId)) point(e);
};
function tick(now) {
  let dt = Math.min(100, now - last);
  last = now;
  if (playing && !$("help").open) {
    flowTime += dt;
    t = Math.min(1200, t + dt * Number($("rate").value));
    if (t >= 1200) playing = false;
    render();
  }
  requestAnimationFrame(tick);
}
chart();
render();
requestAnimationFrame(tick);

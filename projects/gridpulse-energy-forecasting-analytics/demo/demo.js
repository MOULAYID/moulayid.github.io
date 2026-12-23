const period = document.querySelector("#period");
const point = document.querySelector("#point");
const reading = document.querySelector("#reading");
const canvas = document.querySelector("#demand-chart");
const context = canvas.getContext("2d");
const labels = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const times = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
const number = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 2 });
const daySize = 48;
const pad = { left: 47, right: 12, top: 16, bottom: 30 };

let observations = [];
let visible = [];

function summarize(values) {
  const total = values.reduce((sum, row) => sum + row.mw, 0);
  return { peak: Math.max(...values.map(row => row.mw)), average: total / values.length, energy: total / 2000 };
}

function draw() {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height || !visible.length) return;
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);

  const plotWidth = width - pad.left - pad.right;
  const plotHeight = height - pad.top - pad.bottom;
  const values = visible.map(row => row.mw / 1000);
  const low = Math.floor(Math.min(...values) / 5) * 5 - 2;
  const high = Math.ceil(Math.max(...values) / 5) * 5 + 2;
  const x = index => pad.left + index * plotWidth / (values.length - 1);
  const y = value => pad.top + (high - value) * plotHeight / (high - low);

  context.font = "11px monospace";
  context.fillStyle = "#b2bfd2";
  context.strokeStyle = "#273244";
  context.textAlign = "right";
  context.textBaseline = "middle";
  for (let tick = Math.ceil(low / 5) * 5; tick < high; tick += 5) {
    const lineY = y(tick);
    context.beginPath();
    context.moveTo(pad.left, lineY);
    context.lineTo(width - pad.right, lineY);
    context.stroke();
    context.fillText(tick + " GW", pad.left - 6, lineY);
  }
  context.textAlign = "center";
  const labelStep = visible.length === daySize ? 12 : (width < 560 ? daySize * 2 : daySize);
  for (let i = 0; i < visible.length; i += labelStep) {
    const date = visible[i].date;
    context.fillText(visible.length === daySize ? times.format(date) : labels.format(date), x(i), height - 12);
  }

  context.beginPath();
  values.forEach((value, index) => {
    if (index === 0) context.moveTo(x(index), y(value));
    else context.lineTo(x(index), y(value));
  });
  const gradient = context.createLinearGradient(0, pad.top, 0, height - pad.bottom);
  gradient.addColorStop(0, "#80f8cd45");
  gradient.addColorStop(1, "#80f8cd00");
  context.lineTo(x(values.length - 1), height - pad.bottom);
  context.lineTo(x(0), height - pad.bottom);
  context.fillStyle = gradient;
  context.fill();

  context.beginPath();
  values.forEach((value, index) => {
    if (index === 0) context.moveTo(x(index), y(value));
    else context.lineTo(x(index), y(value));
  });
  context.lineWidth = 2;
  context.strokeStyle = "#80f8cd";
  context.stroke();

  const selected = Number(point.value);
  context.beginPath();
  context.arc(x(selected), y(values[selected]), 4, 0, Math.PI * 2);
  context.fillStyle = "#f0f3fa";
  context.fill();
}

function inspect() {
  const row = visible[Number(point.value)];
  const label = labels.format(row.date) + " · " + times.format(row.date) + " UTC · " + number.format(row.mw / 1000) + " GW";
  reading.textContent = label;
  point.setAttribute("aria-valuetext", label);
  draw();
}

function showPeriod() {
  const first = period.value === "all" ? 0 : Number(period.value) * daySize;
  visible = period.value === "all" ? observations : observations.slice(first, first + daySize);
  const { peak, average, energy } = summarize(visible);
  document.querySelector("#peak").textContent = number.format(peak / 1000) + " GW";
  document.querySelector("#average").textContent = number.format(average / 1000) + " GW";
  document.querySelector("#energy").textContent = number.format(energy) + " GWh";
  const expected = period.value === "all" ? 7 * daySize : daySize;
  document.querySelector("#coverage").textContent = visible.length + " / " + expected;
  const daily = document.querySelector("#daily");
  daily.replaceChildren();
  for (let i = 0; i < visible.length; i += daySize) {
    const day = visible.slice(i, i + daySize);
    const summary = summarize(day);
    const row = daily.insertRow();
    for (const value of [labels.format(day[0].date), number.format(summary.peak / 1000), number.format(summary.energy), day.length + " / " + daySize]) {
      row.insertCell().textContent = value;
    }
  }
  point.max = visible.length - 1;
  point.value = visible.findIndex(row => row.mw === peak);
  inspect();
}

async function start() {
  const status = document.querySelector("#load-status");
  try {
    const response = await fetch("demand.json");
    if (!response.ok) throw new Error("Cannot load the snapshot");
    const { start, stepMinutes, demandMw } = await response.json();
    if (!context || !Number.isFinite(Date.parse(start)) || stepMinutes !== 30 || demandMw.length !== daySize * 7 ||
        demandMw.some(mw => !Number.isFinite(mw) || mw <= 0)) throw new Error("Invalid snapshot or unavailable chart");
    observations = demandMw.map((mw, index) => ({ mw, date: new Date(Date.parse(start) + index * stepMinutes * 60000) }));
    for (let i = 0; i < observations.length; i += daySize) period.add(new Option(labels.format(observations[i].date), i / daySize));
    document.querySelector("#dashboard").hidden = false;
    document.querySelector("#period-control").hidden = false;
    status.hidden = true;
    showPeriod();
    period.addEventListener("change", showPeriod);
    point.addEventListener("input", inspect);
    canvas.addEventListener("click", event => {
      const bounds = canvas.getBoundingClientRect();
      const position = (event.clientX - bounds.left - pad.left) / (bounds.width - pad.left - pad.right);
      point.value = Math.max(0, Math.min(visible.length - 1, Math.round(position * (visible.length - 1))));
      inspect();
    });
    new ResizeObserver(draw).observe(canvas);
  } catch {
    status.textContent = "The demand snapshot could not be loaded. Reload to try again.";
  }
}

start();

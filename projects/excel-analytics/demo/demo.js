const get = id => document.getElementById(id);
const study = get("study");
const segment = get("segment");
const metric = get("metric");
const chart = get("chart");
const ctx = chart.getContext("2d");
const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const count = new Intl.NumberFormat("en");
const pounds = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
let datasets = [];
let series = [];

function draw() {
  const { width, height } = chart.getBoundingClientRect();
  if (!width || !height || !series.length) return;
  const scale = window.devicePixelRatio || 1;
  chart.width = Math.round(width * scale);
  chart.height = Math.round(height * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const ceiling = Math.max(...series.map(([, value]) => value), 1);
  const left = 43;
  const bottom = height - 33;
  const plotHeight = bottom - 21;
  const bin = (width - left - 12) / series.length;
  const showEvery = Math.ceil(62 / bin);
  ctx.font = "11px monospace";
  for (let tick = 0; tick <= 4; tick++) {
    const y = bottom - plotHeight * tick / 4;
    ctx.strokeStyle = "#273244";
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(width - 12, y);
    ctx.stroke();
    ctx.fillStyle = "#b2bfd2";
    ctx.textAlign = "right";
    ctx.fillText(compact.format(ceiling * tick / 4), left - 6, y + 4);
  }
  series.forEach(([label, value], index) => {
    const x = left + index * bin;
    const barHeight = plotHeight * value / ceiling;
    ctx.fillStyle = value === ceiling ? "#80f8cd" : "#438e86";
    ctx.fillRect(x + bin * .14, bottom - barHeight, bin * .72, barHeight);
    if (index % showEvery === 0) {
      ctx.fillStyle = "#b2bfd2";
      ctx.textAlign = "center";
      ctx.fillText(label, x + bin / 2, height - 12);
    }
  });
}

function render() {
  const selected = datasets[Number(study.value)];
  const index = Number(metric.value);
  const name = selected.metrics[index];
  const format = selected.currency ? pounds : count;
  series = selected.series[segment.value].map(row => [row[0], row[index + 1]]);
  const peak = series.reduce((best, row) => row[1] > best[1] ? row : best);
  get("total").textContent = format.format(series.reduce((sum, row) => sum + row[1], 0));
  get("peak").textContent = peak[0];
  get("peak-value").textContent = format.format(peak[1]);
  get("chart-title").textContent = (selected.axis === "Hour" && index > 0 ? "Pickups on " + name : selected.axis === "Hour" ? "Pickups" : name) + " by " + selected.axis.toLowerCase();
  get("axis-label").textContent = selected.axis;
  get("value-label").textContent = selected.axis === "Hour" ? "Pickups" : name;
  const table = get("values");
  table.replaceChildren();
  for (const [label, value] of series) {
    const row = table.insertRow();
    row.insertCell().textContent = label;
    row.insertCell().textContent = format.format(value);
  }
  draw();
}

function setStudy() {
  const selected = datasets[Number(study.value)];
  get("period").textContent = selected.period;
  get("segment-label").textContent = selected.group;
  get("source").href = selected.url;
  get("source").textContent = selected.attribution;
  segment.replaceChildren(...Object.keys(selected.series).map(label => new Option(label, label)));
  metric.replaceChildren(...selected.metrics.map((label, index) => new Option(label, index)));
  render();
}

async function start() {
  const status = get("load-status");
  try {
    const response = await fetch("summary.json");
    if (!response.ok) throw new Error("Cannot load workbook summaries");
    datasets = await response.json();
    if (!ctx || datasets.length !== 3) throw new Error("Unavailable chart or summaries");
    datasets.forEach((item, index) => study.add(new Option(item.title, index)));
    const requestedStudy = new URLSearchParams(location.search).get("study");
    const studySlugs = new Map([
      ["Retail sales and cancellations", "retail"],
      ["NYC yellow taxi pickups", "nyc-taxi"],
      ["CFPB credit card complaints", "cfpb"]
    ]);
    const requestedIndex = datasets.findIndex(item => studySlugs.get(item.title) === requestedStudy);
    if (requestedIndex >= 0) study.selectedIndex = requestedIndex;
    get("workbook").hidden = false;
    status.hidden = true;
    setStudy();
    study.addEventListener("change", setStudy);
    segment.addEventListener("change", render);
    metric.addEventListener("change", render);
    new ResizeObserver(draw).observe(chart);
  } catch {
    get("workbook").hidden = true;
    status.hidden = false;
    status.textContent = "The workbook summaries could not be loaded. Reload to try again.";
  }
}

start();

const get = id => document.getElementById(id);
const instance = get("instance");
const method = get("method");
const budget = get("budget");
const chart = get("chart");
const ctx = chart.getContext("2d");
const number = new Intl.NumberFormat("en");
let data = {};
let points = [];

function draw() {
  const { width, height } = chart.getBoundingClientRect();
  if (!width || !height || !points.length) return;
  const scale = window.devicePixelRatio || 1;
  chart.width = Math.round(width * scale);
  chart.height = Math.round(height * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  const all = Object.values(data[instance.value]).flat();
  const costs = all.map(([cost]) => cost);
  const slots = all.map(([, slot]) => slot);
  const minCost = Math.floor(Math.min(...costs) / 50) * 50 - 20;
  const maxCost = Math.ceil(Math.max(...costs) / 50) * 50 + 20;
  const maxSlot = Math.ceil(Math.max(...slots) / 5) * 5 + 2;
  const left = 43;
  const right = width - 18;
  const top = 27;
  const bottom = height - 36;
  const x = cost => left + (cost - minCost) * (right - left) / (maxCost - minCost);
  const y = slot => bottom - slot * (bottom - top) / maxSlot;

  ctx.font = "11px monospace";
  ctx.fillStyle = "#b2bfd2";
  ctx.textAlign = "left";
  ctx.fillText("Peak slot", left, 14);
  ctx.textAlign = "right";
  for (let slot = 0; slot < maxSlot; slot += 5) {
    ctx.beginPath();
    ctx.strokeStyle = "#273244";
    ctx.moveTo(left, y(slot));
    ctx.lineTo(right, y(slot));
    ctx.stroke();
    ctx.fillText(slot, left - 6, y(slot) + 4);
  }
  ctx.textAlign = "center";
  const xStep = Math.max(50, Math.ceil((maxCost - minCost) / (width < 560 ? 4 : 7) / 50) * 50);
  for (let cost = Math.ceil(minCost / xStep) * xStep; cost < maxCost; cost += xStep) {
    ctx.fillText(number.format(cost), x(cost), bottom + 15);
  }
  ctx.fillText("Routing cost", (left + right) / 2, height - 4);

  const limit = Number(budget.value);
  ctx.beginPath();
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = "#f9d99d";
  ctx.moveTo(left, y(limit));
  ctx.lineTo(right, y(limit));
  ctx.stroke();
  ctx.setLineDash([]);
  for (const [cost, slot] of points) {
    ctx.beginPath();
    ctx.fillStyle = slot <= limit ? "#80f8cd" : "#74839a";
    ctx.arc(x(cost), y(slot), 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function render() {
  points = data[instance.value][method.value];
  const limit = Number(budget.value);
  const visible = points.filter(([, slot]) => slot <= limit).sort((a, b) => a[0] - b[0]);
  get("slot-value").textContent = limit;
  get("count").textContent = visible.length + " / " + points.length;
  get("cheapest").textContent = visible.length ? number.format(visible[0][0]) : "—";
  get("lowest").textContent = Math.min(...points.map(([, slot]) => slot));
  get("empty").hidden = visible.length > 0;
  get("points-table").hidden = visible.length === 0;
  const table = get("points");
  table.replaceChildren();
  for (const [cost, slot] of visible) {
    const row = table.insertRow();
    row.insertCell().textContent = number.format(cost);
    row.insertCell().textContent = slot;
  }
  draw();
}

function setInstance() {
  budget.max = Math.max(...Object.values(data[instance.value]).flat().map(([, slot]) => slot));
  budget.value = budget.max;
  render();
}

async function start() {
  const status = get("load-status");
  try {
    const response = await fetch("fronts.json");
    if (!response.ok) throw new Error("Cannot load benchmark");
    data = await response.json();
    if (!ctx || Object.keys(data).length !== 6) throw new Error("Incomplete benchmark or unavailable chart");
    for (const name of Object.keys(data)) instance.add(new Option(name.replaceAll("_", " "), name));
    instance.value = "20_demands_1";
    get("explorer").hidden = false;
    status.hidden = true;
    setInstance();
    instance.addEventListener("change", setInstance);
    method.addEventListener("change", render);
    budget.addEventListener("input", render);
    new ResizeObserver(draw).observe(chart);
  } catch {
    get("explorer").hidden = true;
    status.hidden = false;
    status.textContent = "The benchmark could not be loaded. Reload to try again.";
  }
}

start();

const filterGroup = document.querySelector(".filters");
const filters = [...filterGroup.querySelectorAll("button")];
const projects = [...document.querySelectorAll("[data-category]")];
const status = document.querySelector("#filter-status");

filterGroup.hidden = false;
filterGroup.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-filter]");
  if (!button) return;
  for (const filter of filters) filter.setAttribute("aria-pressed", String(filter === button));
  const category = button.dataset.filter;
  for (const project of projects) {
    project.hidden = category !== "all" && !project.dataset.category.split(" ").includes(category);
  }
  const visible = projects.filter((project) => !project.hidden).length;
  status.textContent = visible === 1 ? "1 project shown" : visible + " projects shown";
});

const canvas = document.querySelector("#terrain");
const context = canvas.getContext("2d");

function drawTerrain() {
  const { width, height } = canvas.getBoundingClientRect();
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.setTransform(scale, 0, 0, scale, 0, 0);

  const extent = Math.min(width, height * 1.5);
  for (let row = 0; row <= 42; row++) {
    for (let column = 0; column <= 63; column++) {
      const u = column / 63 - 0.5;
      const v = row / 42 - 0.5;
      const ridge = Math.sin(u * 10 + v * 5) * 0.105 + Math.cos(v * 11 - u * 5) * 0.095;
      const x = width * 0.52 + extent * (u * 1.12 + v * 0.27);
      const y = height * 0.56 + extent * (v * 0.45 - u * 0.13 - ridge);
      const fade = Math.max(0, 1 - (u * u + v * v) * 2.45);
      const alpha = fade * (0.32 + (ridge + 0.2) * 1.25);
      const radius = (0.6 + fade * 0.9) * Math.max(0.65, extent / 850);
      context.fillStyle = "rgba(201, 248, 142, " + alpha + ")";
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    }
  }
}

if (context) {
  drawTerrain();
  window.addEventListener("resize", drawTerrain);
}

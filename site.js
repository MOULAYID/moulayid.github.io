const filterGroup = document.querySelector(".filters");

if (filterGroup) {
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
}

const viewer = document.querySelector("#screenshot-viewer");

if (viewer) {
  const viewerImage = viewer.querySelector("img");
  const viewerCaption = viewer.querySelector("#screenshot-caption");

  for (const preview of document.querySelectorAll("a.preview")) {
    preview.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !viewer.showModal) return;
      event.preventDefault();
      viewerCaption.textContent = preview.querySelector("img").alt;
      viewerImage.src = preview.href;
      viewer.showModal();
    });
  }

  viewer.addEventListener("click", (event) => {
    if (event.target === viewer) viewer.close();
  });
}

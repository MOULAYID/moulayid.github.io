const controls = document.querySelector(".project-controls");

if (controls) {
  const search = controls.querySelector("input[type=search]");
  const statusFilter = controls.querySelector("#project-status");
  const filters = [...controls.querySelectorAll("button[data-filter]")];
  const status = controls.querySelector("#filter-status");
  const groups = [...document.querySelectorAll(".selected-work, .catalogue")];
  const categoryNames = new Map(filters.map((button) => [button.dataset.filter, button.textContent]));

  const normalize = (text) => text.toLowerCase().normalize("NFD")
    .replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

  const projects = groups.flatMap((group) => [...group.querySelectorAll("[data-category]")].map((element) => {
    const categories = element.dataset.category.split(" ");
    const content = element.querySelector(".card") || element.firstElementChild;
    const projectPath = content.querySelector("h4 a").getAttribute("href");
    const categoryText = categories.map((category) => categoryNames.get(category)).join(" ");
    const keywords = element.dataset.keywords || "";
    const statusLabel = element.querySelector(".status-badge");
    const projectStatus = statusLabel.textContent.trim();
    const text = normalize([content.textContent, projectPath, categoryText, keywords, projectStatus].join(" "));

    const badge = document.createElement("button");
    badge.type = "button";
    badge.className = statusLabel.className;
    badge.textContent = projectStatus;
    badge.title = statusLabel.title;
    badge.setAttribute("aria-label", "Filter by status: " + projectStatus);
    badge.addEventListener("click", () => {
      statusFilter.value = statusFilter.value === projectStatus ? "all" : projectStatus;
      updateResults();
      statusFilter.focus();
    });
    statusLabel.replaceWith(badge);

    return { element, group, categories, text, badge, projectStatus };
  }));

  const statuses = [...new Set(projects.map(({ projectStatus }) => projectStatus))];
  for (const projectStatus of statuses.sort((a, b) => a.localeCompare(b))) {
    statusFilter.add(new Option(projectStatus, projectStatus));
  }

  let activeCategory = "all";

  function updateResults() {
    const query = normalize(search.value);
    const terms = query ? query.split(" ") : [];
    const visibleGroups = new Set();
    let count = 0;

    const selectedStatus = statusFilter.value;
    for (const { element, group, categories, text, badge, projectStatus } of projects) {
      const inCategory = activeCategory === "all" || categories.includes(activeCategory);
      const statusSelected = projectStatus === selectedStatus;
      const inStatus = selectedStatus === "all" || statusSelected;
      const matches = inCategory && inStatus && terms.every((term) => text.includes(term));
      badge.setAttribute("aria-pressed", String(statusSelected));
      element.hidden = !matches;
      if (matches) {
        count++;
        visibleGroups.add(group);
      }
    }

    for (const group of groups) group.hidden = !visibleGroups.has(group);
    status.textContent = count
      ? (count === 1 ? "1 project" : count + " projects")
      : "No matching projects. Try a different search or reset the filters.";
  }

  function selectCategory(category) {
    activeCategory = category;
    for (const button of filters) button.setAttribute("aria-pressed", String(button.dataset.filter === category));
    updateResults();
  }

  controls.hidden = false;
  search.addEventListener("input", updateResults);
  statusFilter.addEventListener("change", updateResults);
  for (const button of filters) {
    button.addEventListener("click", () => selectCategory(button.dataset.filter));
  }
  controls.querySelector(".reset-filters").addEventListener("click", () => {
    search.value = "";
    statusFilter.value = "all";
    selectCategory("all");
    search.focus();
  });
  updateResults();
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

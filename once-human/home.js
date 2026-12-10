
document.addEventListener("DOMContentLoaded", () => {
  const buildGrid = document.getElementById("build-grid");
  const buildSearch = document.getElementById("build-search");
  const buildCount = document.getElementById("build-count");

  let allBuilds = [];

  // Prevent JSON data from being interpreted as HTML.
  function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, character => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    })[character]);
  }

  function renderBuilds(builds) {
    if (!buildGrid) return;

    if (buildCount) {
      buildCount.textContent = builds.length;
    }

    if (builds.length === 0) {
      buildGrid.innerHTML = `
        <p class="no-results">No builds found. Try another search.</p>
      `;
      return;
    }

    buildGrid.innerHTML = builds.map(build => {
      const image = escapeHTML(build.image || "");
      const name = escapeHTML(build.name || "Unnamed Build");
      const weapon = escapeHTML(build.weapon || "Unknown Weapon");
      const category = escapeHTML(build.category || "General");
      const description = escapeHTML(build.description || "No description available.");
      const difficulty = escapeHTML(build.difficulty || "Not specified");
      const id = encodeURIComponent(build.id || "");

      return `
        <article class="build-card">
          <div class="build-card-image">
            <img
              src="${image}"
              alt="${name}"
              loading="lazy"
              onerror="this.style.display='none';"
            >
          </div>

          <div class="build-card-content">
            <div class="build-card-tags">
              <span class="build-tag">${weapon}</span>
              <span class="build-tag">${category}</span>
            </div>

            <h3>${name}</h3>

            <p>${description}</p>

            <div class="build-card-tags">
              <span class="build-tag">${difficulty}</span>
            </div>

            <a class="build-card-link" href="build.html?id=${id}">
              View Build →
            </a>
          </div>
        </article>
      `;
    }).join("");
  }

  function filterBuilds() {
    const searchTerm = buildSearch.value.trim().toLowerCase();

    const filteredBuilds = allBuilds.filter(build => {
      const searchableText = [
        build.name,
        build.weapon,
        build.category,
        build.playstyle,
        build.description
      ].join(" ").toLowerCase();

      return searchableText.includes(searchTerm);
    });

    renderBuilds(filteredBuilds);
  }

  async function loadBuilds() {
    try {
      const response = await fetch("builds.json");

      if (!response.ok) {
        throw new Error(`HTTP error: ${response.status}`);
      }

      const data = await response.json();

      if (!Array.isArray(data.builds)) {
        throw new Error("Invalid builds.json structure.");
      }

      allBuilds = data.builds;

      renderBuilds(allBuilds);

    } catch (error) {
      console.error("Failed to load builds:", error);

      if (buildGrid) {
        buildGrid.innerHTML = `
          <p class="no-results">
            Unable to load builds. Please try refreshing the page.
          </p>
        `;
      }

      if (buildCount) {
        buildCount.textContent = "0";
      }
    }
  }

  if (buildSearch) {
    buildSearch.addEventListener("input", filterBuilds);
  }

  loadBuilds();
});


  // ========================================
  // 2. CUSTOM CURSOR
  // Matches the main SkeleGG homepage
  // ========================================

  const finePointer = window.matchMedia(
    "(hover: hover) and (pointer: fine)"
  ).matches;

  if (finePointer) {

    const cursor = document.createElement("div");
    const cursorRing = document.createElement("div");

    cursor.className = "custom-cursor";
    cursorRing.className = "custom-cursor-ring";

    cursor.setAttribute("aria-hidden", "true");
    cursorRing.setAttribute("aria-hidden", "true");

    document.body.append(cursorRing, cursor);

    let mouseX = 0;
    let mouseY = 0;
    let ringX = 0;
    let ringY = 0;

    let hasMoved = false;
    let shown = false;

    function showCursor() {
      if (!hasMoved || shown) return;

      shown = true;

      ringX = mouseX;
      ringY = mouseY;

      cursor.classList.add("visible");
      cursorRing.classList.add("visible");
    }

    document.addEventListener("mousemove", (event) => {

      mouseX = event.clientX;
      mouseY = event.clientY;
      hasMoved = true;

      cursor.style.transform =
        `translate3d(${mouseX}px, ${mouseY}px, 0)`;

      document.documentElement.classList.add(
        "has-custom-cursor"
      );

      showCursor();
    });

    // Hide cursor when mouse leaves the browser window
    document.documentElement.addEventListener("mouseleave", () => {

      shown = false;

      cursor.classList.remove("visible");
      cursorRing.classList.remove("visible");

      document.documentElement.classList.remove(
        "has-custom-cursor"
      );
    });

    // Smooth trailing ring animation
    function animateCursor() {

      ringX += (mouseX - ringX) * 0.15;
      ringY += (mouseY - ringY) * 0.15;

      cursorRing.style.transform =
        `translate3d(${ringX}px, ${ringY}px, 0)`;

      requestAnimationFrame(animateCursor);
    }

    animateCursor();

    // Hover effects for links, buttons and search input
    const interactiveSelector = "a, button, input";

    document.addEventListener("mouseover", (event) => {

      if (event.target.closest(interactiveSelector)) {
        cursorRing.classList.add("cursor-hover");
      }

    });

    document.addEventListener("mouseout", (event) => {

      const current = event.target.closest(interactiveSelector);
      const next = event.relatedTarget?.closest(interactiveSelector);

      if (current && current !== next) {
        cursorRing.classList.remove("cursor-hover");
      }

    });

  }

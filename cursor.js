
/* SKELEGG — SHARED CUSTOM CURSOR */

(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        return;
    }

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

    // Only index.html waits for the intro.
    const isLandingPage =
        window.location.pathname.endsWith("/index.html") ||
        window.location.pathname === "/" ||
        !window.location.pathname.split("/").pop().includes(".");

    function canShowCursor() {
        return !isLandingPage ||
            document.documentElement.classList.contains("intro-done");
    }

    function showCursor() {
        if (hasMoved && canShowCursor()) {
            cursor.classList.add("visible");
            cursorRing.classList.add("visible");
        }
    }

    document.addEventListener("mousemove", event => {
        mouseX = event.clientX;
        mouseY = event.clientY;
        hasMoved = true;

        cursor.style.transform =
            `translate3d(${mouseX}px, ${mouseY}px, 0)`;

        if (canShowCursor()) {
            document.documentElement.classList.add("has-custom-cursor");
        }

        showCursor();
    });

    // Hide cursor when leaving the browser window.
    document.documentElement.addEventListener("mouseleave", () => {
        cursor.classList.remove("visible");
        cursorRing.classList.remove("visible");
        document.documentElement.classList.remove("has-custom-cursor");
    });

    // Show it again when returning.
    document.documentElement.addEventListener("mouseenter", showCursor);

    // Watch for the landing page intro to finish.
    if (isLandingPage) {
        const observer = new MutationObserver(showCursor);

        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ["class"]
        });
    }

    function animateCursor() {
        ringX += (mouseX - ringX) * 0.15;
        ringY += (mouseY - ringY) * 0.15;

        cursorRing.style.transform =
            `translate3d(${ringX}px, ${ringY}px, 0)`;

        requestAnimationFrame(animateCursor);
    }

    animateCursor();

    const interactiveSelector =
        "a, button, input, textarea, select, [role='button']";

    document.addEventListener("mouseover", event => {
        if (event.target.closest(interactiveSelector)) {
            cursorRing.classList.add("cursor-hover");
        }
    });

    document.addEventListener("mouseout", event => {
        const current = event.target.closest(interactiveSelector);
        const next = event.relatedTarget?.closest(interactiveSelector);

        if (current && current !== next) {
            cursorRing.classList.remove("cursor-hover");
        }
    });
})();

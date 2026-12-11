
/* =================================
   SKELEGG — SHARED CUSTOM CURSOR
================================= */

(() => {
    const root = document.documentElement;

    const finePointer = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    ).matches;

    if (!finePointer) return;

    // Homepage waits for intro.
    // Other pages activate immediately.
    const introControlled = root.classList.contains(
        "cursor-after-intro"
    );

    let introFinished = !introControlled;
    let hasMoved = false;
    let mouseInside = false;

    let mouseX = 0;
    let mouseY = 0;
    let ringX = 0;
    let ringY = 0;

    const cursor = document.createElement("div");
    const ring = document.createElement("div");

    cursor.className = "custom-cursor";
    ring.className = "custom-cursor-ring";

    cursor.setAttribute("aria-hidden", "true");
    ring.setAttribute("aria-hidden", "true");

    document.body.append(ring, cursor);

    function showCursor() {
        if (!hasMoved || !mouseInside || !introFinished) return;

        cursor.classList.add("visible");
        ring.classList.add("visible");
        root.classList.add("has-custom-cursor");
    }

    function hideCursor() {
        mouseInside = false;

        cursor.classList.remove("visible");
        ring.classList.remove("visible");
        ring.classList.remove("cursor-hover");

        root.classList.remove("has-custom-cursor");
    }

    // Mouse movement
    document.addEventListener("mousemove", event => {
        mouseX = event.clientX;
        mouseY = event.clientY;

        hasMoved = true;
        mouseInside = true;

        // Initialise ring position only on first movement.
        if (ringX === 0 && ringY === 0) {
            ringX = mouseX;
            ringY = mouseY;
        }

        cursor.style.transform =
            `translate3d(${mouseX}px, ${mouseY}px, 0)`;

        showCursor();
    });

    // Window boundaries
    document.addEventListener("mouseleave", hideCursor);

    document.addEventListener("mouseenter", () => {
        mouseInside = true;
        showCursor();
    });

    // Smooth trailing ring — same 0.15 interpolation
    // as your original index.html cursor.
    function animateCursor() {
        ringX += (mouseX - ringX) * 0.15;
        ringY += (mouseY - ringY) * 0.15;

        ring.style.transform =
            `translate3d(${ringX}px, ${ringY}px, 0)`;

        requestAnimationFrame(animateCursor);
    }

    animateCursor();

    // Hover effects
    const interactiveSelector =
        "a, button, input, textarea, select, [role='button']";

    document.addEventListener("mouseover", event => {
        if (
            introFinished &&
            event.target.closest(interactiveSelector)
        ) {
            ring.classList.add("cursor-hover");
        }
    });

    document.addEventListener("mouseout", event => {
        const current = event.target.closest(interactiveSelector);
        const next = event.relatedTarget?.closest(interactiveSelector);

        if (current && current !== next) {
            ring.classList.remove("cursor-hover");
        }
    });

    // Homepage intro detection
    if (introControlled) {
        const observer = new MutationObserver(() => {
            if (root.classList.contains("intro-done")) {
                introFinished = true;
                observer.disconnect();
                showCursor();
            }
        });

        observer.observe(root, {
            attributes: true,
            attributeFilter: ["class"]
        });

        if (root.classList.contains("intro-done")) {
            introFinished = true;
            observer.disconnect();
        }
    }
})();

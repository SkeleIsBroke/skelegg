
/* =================================
   SKELEGG — SHARED CUSTOM CURSOR
================================= */

(() => {
    // Only run on devices with a proper mouse
    const finePointer = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    ).matches;

    if (!finePointer) return;

    const root = document.documentElement;

    // Homepage uses intro-controlled cursor.
    // Other pages show the cursor immediately.
    const introControlled = root.classList.contains(
        "cursor-after-intro"
    );

    let introFinished = !introControlled;
    let hasMoved = false;

    let mouseX = 0;
    let mouseY = 0;
    let ringX = 0;
    let ringY = 0;

    // Create cursor elements
    const cursor = document.createElement("div");
    const ring = document.createElement("div");

    cursor.className = "custom-cursor";
    ring.className = "custom-cursor-ring";

    cursor.setAttribute("aria-hidden", "true");
    ring.setAttribute("aria-hidden", "true");

    document.body.append(ring, cursor);

    // Show cursor only when allowed
    function showCursor() {
        if (!hasMoved || !introFinished) return;

        cursor.style.transform =
            `translate3d(${mouseX}px, ${mouseY}px, 0)`;

        ringX = mouseX;
        ringY = mouseY;

        ring.style.transform =
            `translate3d(${ringX}px, ${ringY}px, 0)`;

        cursor.classList.add("visible");
        ring.classList.add("visible");

        root.classList.add("has-custom-cursor");
    }

    // Hide cursor and restore native cursor
    function hideCursor() {
        cursor.classList.remove("visible");
        ring.classList.remove("visible");

        root.classList.remove("has-custom-cursor");
    }

    // Track mouse movement
    document.addEventListener("mousemove", event => {
        mouseX = event.clientX;
        mouseY = event.clientY;
        hasMoved = true;

        if (introFinished) {
            showCursor();
        }
    });

    // Hide when mouse leaves the browser window
    document.addEventListener("mouseleave", hideCursor);

    // Restore when mouse returns
    document.addEventListener("mouseenter", showCursor);

    // Smooth ring animation
    function animateCursor() {
        if (introFinished && hasMoved) {
            ringX += (mouseX - ringX) * 0.15;
            ringY += (mouseY - ringY) * 0.15;

            ring.style.transform =
                `translate3d(${ringX}px, ${ringY}px, 0)`;
        }

        requestAnimationFrame(animateCursor);
    }

    animateCursor();

    // Interactive hover detection
    const interactiveSelector =
        "a, button, input, textarea, select, [role='button']";

    document.addEventListener("pointerover", event => {
        if (!introFinished) return;

        if (event.target.closest(interactiveSelector)) {
            ring.classList.add("cursor-hover");
        }
    });

    document.addEventListener("pointerout", event => {
        const current = event.target.closest(interactiveSelector);
        const next = event.relatedTarget?.closest(interactiveSelector);

        if (current && current !== next) {
            ring.classList.remove("cursor-hover");
        }
    });

    // Watch for homepage intro completion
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

        // In case the intro already finished
        if (root.classList.contains("intro-done")) {
            introFinished = true;
            observer.disconnect();
        }
    }

    // If intro was already finished, show on next mouse movement
    if (introFinished && hasMoved) {
        showCursor();
    }
})();

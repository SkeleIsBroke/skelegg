
/* SKELEGG — SHARED CUSTOM CURSOR */

(() => {
    const finePointer = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    ).matches;

    if (!finePointer) return;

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

    function showCursor() {
        if (hasMoved) {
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

        document.documentElement.classList.add(
            "has-custom-cursor"
        );

        showCursor();
    });

    document.addEventListener("mouseleave", () => {
        cursor.classList.remove("visible");
        cursorRing.classList.remove("visible");
        document.documentElement.classList.remove(
            "has-custom-cursor"
        );
    });

    document.addEventListener("mouseenter", () => {
        if (hasMoved) showCursor();
    });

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

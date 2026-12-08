// ========================================
// SkeleGG — Interactive Experience
// ========================================

// ----------------------------------------
// EDIT YOUR PROJECTS HERE
// link: leave "" if the project has no page yet (card won't be clickable)
// ----------------------------------------
const PROJECTS = [
  {
    title: "Project One",
    description: "A short description of what this project is and why you made it.",
    tags: ["HTML", "CSS", "JavaScript"],
    link: ""
  },
  {
    title: "Project Two",
    description: "Another thing you built, broke, or fixed along the way.",
    tags: ["Design", "Gaming"],
    link: ""
  },
  {
    title: "Project Three",
    description: "Replace these placeholders with your real work.",
    tags: ["Experiment"],
    link: ""
  },
  {
    title: "Project Four",
    description: "Add as many cards as you like. The grid adjusts automatically.",
    tags: ["Tools"],
    link: ""
  }
];

document.addEventListener("DOMContentLoaded", () => {

  // 1. FAKE "404" INTRO
  // The CSS plays the whole sequence (error page -> glitch -> fade out).
  // It only starts after the visitor picks an option on the flashing-lights
  // warning (the small script in index.html adds .intro-go and fires the
  // "intro-go" event). This part fills in the real address, sets a "404"
  // tab title while the intro plays, and removes the overlay afterwards.
  const root = document.documentElement;
  const loader = document.querySelector("#loader");
  let introDone = !loader;

  if (loader) {
    const originalTitle = document.title;

    const errorUrl = document.querySelector("#error-url");
    if (errorUrl) errorUrl.textContent = location.href.split("#")[0];

    const removeLoader = () => {
      if (!loader.isConnected) return;
      loader.remove();
      document.title = originalTitle;

      introDone = true;
      document.dispatchEvent(new Event("intro-done"));
    };

    // animationend bubbles up from child elements, so check it's the loader's own
    loader.addEventListener("animationend", (event) => {
      if (event.target === loader && event.animationName === "loaderExit") {
        removeLoader();
      }
    });

    const onIntroStart = () => {
      // "Skip" was chosen: no intro at all
      if (root.classList.contains("intro-skip")) {
        removeLoader();
        return;
      }

      document.title = "404 Not Found";

      // Safety net in case the animation event never fires
      setTimeout(removeLoader, 12000);
    };

    if (root.classList.contains("intro-go")) {
      onIntroStart();
    } else {
      document.addEventListener("intro-go", onIntroStart, { once: true });
    }
  }


  // 2. LIVE NEPAL CLOCK (own element, so the "EST. 2026" text stays)
  const clockElement = document.querySelector("#nepal-clock");

  function updateClock() {
    if (!clockElement) return;

    const time = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Kathmandu",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    }).format(new Date());

    clockElement.textContent = `· ${time} NPT`;
  }

  updateClock();
  setInterval(updateClock, 1000);


  // 3. PROJECT CARDS
  const projectGrid = document.querySelector("#project-grid");

  if (projectGrid) {
    PROJECTS.forEach((project) => {
      // Use <a> only when there is a real link, otherwise <article>
      const card = document.createElement(project.link ? "a" : "article");
      card.className = "project-card";

      if (project.link) {
        card.href = project.link;
        card.target = "_blank";
        card.rel = "noopener noreferrer";
      }

      const title = document.createElement("h3");
      title.textContent = project.title;

      const description = document.createElement("p");
      description.textContent = project.description;

      const tags = document.createElement("div");
      tags.className = "project-tags";

      (project.tags || []).forEach((tagName) => {
        const tag = document.createElement("span");
        tag.textContent = tagName;
        tags.append(tag);
      });

      const body = document.createElement("div");
      body.append(title, description);

      card.append(body, tags);
      projectGrid.append(card);
    });
  }


  // 4. CUSTOM CURSOR
  // The normal cursor is used during the 404 intro. The ring + dot take
  // over once the intro is gone and the page is visible.
  const finePointer = window.matchMedia(
    "(hover: hover) and (pointer: fine)"
  ).matches;

  if (finePointer) {
    const cursor = document.createElement("div");
    const cursorRing = document.createElement("div");

    cursor.className = "custom-cursor";
    cursorRing.className = "custom-cursor-ring";

    document.body.append(cursorRing, cursor);

    let mouseX = 0;
    let mouseY = 0;
    let ringX = 0;
    let ringY = 0;
    let hasMoved = false;
    let enabled = false;
    let shown = false;

    function showCursor() {
      if (!enabled || !hasMoved || shown) return;

      shown = true;

      // Snap the ring to the pointer (no fly-in from the corner)
      ringX = mouseX;
      ringY = mouseY;

      cursor.classList.add("visible");
      cursorRing.classList.add("visible");
    }

    function enableCursor() {
      enabled = true;
      document.documentElement.classList.add("has-custom-cursor");
      showCursor();
    }

    document.addEventListener("mousemove", (event) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      hasMoved = true;

      cursor.style.transform =
        `translate3d(${mouseX}px, ${mouseY}px, 0)`;

      showCursor();
    });

    // Hide the custom cursor when the mouse leaves the window
    // (it comes back on the next mouse move)
    document.documentElement.addEventListener("mouseleave", () => {
      shown = false;
      cursor.classList.remove("visible");
      cursorRing.classList.remove("visible");
    });

    function animateCursor() {
      ringX += (mouseX - ringX) * 0.15;
      ringY += (mouseY - ringY) * 0.15;

      cursorRing.style.transform =
        `translate3d(${ringX}px, ${ringY}px, 0)`;

      requestAnimationFrame(animateCursor);
    }

    animateCursor();

    // Event delegation: also works for links/cards created by JS
    const interactiveSelector = "a, button";

    document.addEventListener("mouseover", (event) => {
      if (event.target.closest(interactiveSelector)) {
        cursorRing.classList.add("cursor-hover");
      }
    });

    document.addEventListener("mouseout", (event) => {
      if (event.target.closest(interactiveSelector)) {
        cursorRing.classList.remove("cursor-hover");
      }
    });

    // Switch on after the intro (or right away if there is no intro)
    if (introDone) {
      enableCursor();
    } else {
      document.addEventListener("intro-done", enableCursor, { once: true });
    }
  }


  // 5. SCROLL REVEAL (text slides in from the right, one piece at a time)
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if ("IntersectionObserver" in window && !reduceMotion) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        const element = entry.target;
        observer.unobserve(element);
        element.classList.add("revealed");

        // After the slide finishes, drop the reveal classes so they don't
        // interfere with hover effects (e.g. on the project cards)
        const delay = parseFloat(element.style.transitionDelay) || 0;
        setTimeout(() => {
          element.classList.remove("reveal", "revealed");
          element.style.transitionDelay = "";
        }, (delay + 1.2) * 1000);
      });
    }, {
      threshold: 0.15,
      rootMargin: "0px 0px -5% 0px"
    });

    document.querySelectorAll(".section").forEach((section) => {
      const items = section.querySelectorAll(
        ":scope > .section-label, :scope > h2, :scope > p, :scope > a, .project-card"
      );

      let textIndex = 0;
      let cardIndex = 0;

      items.forEach((element) => {
        const isCard = element.classList.contains("project-card");
        const step = isCard ? cardIndex++ : textIndex++;

        element.classList.add("reveal");
        element.style.transitionDelay = `${step * 0.12}s`;
        observer.observe(element);
      });
    });
  }
  // If IntersectionObserver is missing or motion is reduced, nothing is
  // hidden, so content always stays visible.


  // 6. ACTIVE NAVIGATION
  const sections = document.querySelectorAll("main section[id]");
  const navLinks = document.querySelectorAll(".navigation a");

  if ("IntersectionObserver" in window) {
    const navObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          navLinks.forEach((link) => {
            link.classList.toggle(
              "active",
              link.getAttribute("href") === `#${entry.target.id}`
            );
          });
        }
      });
    }, {
      rootMargin: "-30% 0px -60% 0px"
    });

    sections.forEach((section) => {
      navObserver.observe(section);
    });
  }


  // 7. HERO MOUSE PARALLAX
  const hero = document.querySelector(".hero");
  const heroTitle = document.querySelector(".hero-title");

  if (finePointer && hero && heroTitle && !reduceMotion) {
    hero.addEventListener("mousemove", (event) => {
      const rect = hero.getBoundingClientRect();

      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;

      heroTitle.style.transform =
        `translate(${x * 12}px, ${y * 8}px)`;
    });

    hero.addEventListener("mouseleave", () => {
      heroTitle.style.transform = "translate(0, 0)";
    });
  }


  // 8. SMOOTH NAVIGATION
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const href = link.getAttribute("href");

      // A bare "#" is not a valid selector, so scroll to top instead
      if (href === "#") {
        event.preventDefault();
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
        return;
      }

      const target = document.querySelector(href);
      if (!target) return;

      event.preventDefault();

      target.scrollIntoView({
        behavior: reduceMotion ? "auto" : "smooth",
        block: "start"
      });
    });
  });


  console.log("SkeleGG experience initialized.");
});

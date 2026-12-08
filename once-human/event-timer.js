/* =========================================
   SKELEGG — ONCE HUMAN EVENT TIMER
   SERVER: SOUTHEAST ASIA (UTC+8)
   DISPLAY: LOCAL TIME (NEPAL)
   CLOCK: synced to the web server, NOT the device clock
   ========================================= */

// Always start at the top when the page loads
if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
}

window.scrollTo(0, 0);

document.addEventListener("DOMContentLoaded", () => {

    const HOUR = 60 * 60 * 1000;
    const MINUTE = 60 * 1000;

    const SEA_OFFSET = 8 * HOUR;
    const NPT_OFFSET = 5 * HOUR + 45 * MINUTE;

    const soundToggle = document.getElementById("sound-toggle");
    const testSound = document.getElementById("test-sound");
    const syncStatus = document.getElementById("sync-status"); // optional

    let soundEnabled =
        localStorage.getItem("oh-sound-enabled") === "true";

    const alerted = new Set();

    // =====================================
    // TRUSTED CLOCK
    //
    // Date.now() is the DEVICE clock, which can be wrong.
    // Instead we ask the server what time it is, work out how far
    // the device is off ("offset"), and correct every reading by it.
    //
    // Source 1: /api/time        (Cloudflare Pages Function, ms accuracy)
    // Source 2: HTTP "Date" header of this site (works with no setup,
    //           about +/- 0.5s accuracy because it only has whole seconds)
    // If both fail we fall back to the device clock.
    // =====================================

    const SYNC_INTERVAL = 5 * MINUTE;   // re-sync every 5 minutes
    const REQUEST_TIMEOUT = 4000;       // give up on a request after 4s
    const MAX_ROUND_TRIP = 3000;        // ignore very slow, inaccurate samples

    let clockOffset = 0;                // trusted time minus device time (ms)
    let clockSource = "device";         // "server" or "device"
    let clockReady = false;             // true after the first sync attempt

    // Use this everywhere instead of Date.now()
    function serverNow() {
        return Date.now() + clockOffset;
    }

    function fetchWithTimeout(url, options = {}) {

        const controller = new AbortController();

        const timeout = setTimeout(
            () => controller.abort(),
            REQUEST_TIMEOUT
        );

        return fetch(url, { ...options, signal: controller.signal })
            .finally(() => clearTimeout(timeout));
    }

    // Source 1: exact milliseconds from /api/time
    async function sampleApiTime() {

        const t0 = Date.now();

        const response = await fetchWithTimeout(
            `/api/time?_=${t0}`,
            { cache: "no-store" }
        );

        const t1 = Date.now();

        if (!response.ok) throw new Error("/api/time not available");

        // If the function isn't deployed, the site may answer with HTML;
        // json() then throws and we move on to source 2.
        const data = await response.json();

        if (typeof data.now !== "number") throw new Error("bad data");
        if (t1 - t0 > MAX_ROUND_TRIP) throw new Error("too slow");

        // The server answered roughly halfway between t0 and t1
        return data.now - (t0 + t1) / 2;
    }

    // Source 2: the "Date" header Cloudflare adds to every response
    async function sampleDateHeader() {

        const t0 = Date.now();

        const response = await fetchWithTimeout(
            `${location.pathname}?_=${t0}`,
            { method: "HEAD", cache: "no-store" }
        );

        const t1 = Date.now();

        const header = response.headers.get("Date");

        if (!header) throw new Error("no Date header");
        if (t1 - t0 > MAX_ROUND_TRIP) throw new Error("too slow");

        // A cached copy would carry an old time, so reject it
        const age = Number(response.headers.get("Age") || 0);
        if (age > 2) throw new Error("cached response");

        // The header only has whole seconds, so add half a second
        const serverMs = new Date(header).getTime() + 500;

        return serverMs - (t0 + t1) / 2;
    }

    function updateSyncStatus() {

        if (!syncStatus) return;

        syncStatus.textContent = clockSource === "server"
            ? "Synced to server time"
            : "Using device clock (couldn't reach server)";
    }

    async function syncClock() {

        for (const sample of [sampleApiTime, sampleDateHeader]) {

            try {

                clockOffset = await sample();
                clockSource = "server";
                break;

            } catch (error) {
                // try the next source
            }
        }

        clockReady = true;

        updateSyncStatus();
        updateTimers();
    }

    // =====================================
    // AUDIO SYSTEM
    // =====================================

    let audioContext;

    function playBeep(double = false) {

        try {

            const AudioContextClass =
                window.AudioContext || window.webkitAudioContext;

            if (!AudioContextClass) return;

            if (!audioContext) {
                audioContext = new AudioContextClass();
            }

            if (audioContext.state === "suspended") {
                audioContext.resume();
            }

            function playTone(startTime) {

                const oscillator = audioContext.createOscillator();
                const gain = audioContext.createGain();

                oscillator.type = "sine";
                oscillator.frequency.value = 880;

                gain.gain.setValueAtTime(0.0001, startTime);

                gain.gain.exponentialRampToValueAtTime(
                    0.25,
                    startTime + 0.02
                );

                gain.gain.exponentialRampToValueAtTime(
                    0.0001,
                    startTime + 0.25
                );

                oscillator.connect(gain);
                gain.connect(audioContext.destination);

                oscillator.start(startTime);
                oscillator.stop(startTime + 0.27);
            }

            const now = audioContext.currentTime;

            playTone(now);

            if (double) {
                playTone(now + 0.35);
            }

        } catch (error) {
            console.error("Audio error:", error);
        }
    }

    // =====================================
    // CUSTOM SOUND FILES
    // Put your own files in assets/sounds/ and set the paths here.
    // If a file is missing or can't play, the built-in beep is used.
    // =====================================

    const SOUND_FILES = {
        warning: "warning.mp3",  // 5-minute warning
        start: "start.mp3"       // event starts
    };

    const SOUND_VOLUME = 1;                      // 0 (silent) to 1 (full)

    const audioFiles = {};

    Object.entries(SOUND_FILES).forEach(([name, src]) => {

        const audio = new Audio(src);

        audio.preload = "auto";
        audio.volume = SOUND_VOLUME;

        audio.addEventListener("error", () => {
            console.warn(
                `Sound file "${src}" failed to load. ` +
                "Open that address in the browser to check it exists."
            );
        });

        audioFiles[name] = audio;
    });

    function playSound(name) {

        const audio = audioFiles[name];

        if (!audio) {
            playBeep(name === "start");
            return;
        }

        audio.currentTime = 0;

        audio.play().catch((error) => {
            // File missing, unsupported, or blocked: use the beep instead
            console.warn(
                `Could not play "${name}" (${SOUND_FILES[name]}):`,
                error.name,
                error.message
            );

            playBeep(name === "start");
        });
    }

    // =====================================
    // SOUND SETTINGS
    // =====================================

    function updateSoundButton() {

        if (!soundToggle) return;

        soundToggle.textContent = soundEnabled
            ? "Disable Sound"
            : "Enable Sound";
    }

    if (soundToggle) {

        soundToggle.addEventListener("click", () => {

            soundEnabled = !soundEnabled;

            localStorage.setItem(
                "oh-sound-enabled",
                soundEnabled
            );

            updateSoundButton();

            if (soundEnabled) {
                playSound("warning");
            }

        });
    }

    if (testSound) {

        testSound.addEventListener("click", () => {
            playSound("start");
        });

    }

    updateSoundButton();

    // =====================================
    // COUNTDOWN FORMAT
    // HH:MM:SS
    // 5d HH:MM:SS
    // =====================================

    function formatTime(milliseconds) {

        const totalSeconds = Math.max(
            0,
            Math.ceil(milliseconds / 1000)
        );

        const days = Math.floor(totalSeconds / 86400);

        const hours = Math.floor(
            (totalSeconds % 86400) / 3600
        );

        const minutes = Math.floor(
            (totalSeconds % 3600) / 60
        );

        const seconds = totalSeconds % 60;

        const pad = number =>
            String(number).padStart(2, "0");

        const time =
            `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;

        return days > 0
            ? `${days}d ${time}`
            : time;
    }

    // =====================================
    // SEA SERVER DAILY RESET
    // Every day at 06:00 UTC+8
    // =====================================

    function nextDailyReset(now) {

        const seaTime = new Date(now + SEA_OFFSET);

        let next = Date.UTC(
            seaTime.getUTCFullYear(),
            seaTime.getUTCMonth(),
            seaTime.getUTCDate(),
            6, 0, 0
        );

        next -= SEA_OFFSET;

        if (next <= now) {
            next += 24 * HOUR;
        }

        return next;
    }

    // =====================================
    // SEA SERVER WEEKLY RESET
    // Monday at 06:00 UTC+8
    // =====================================

    function nextWeeklyReset(now) {

        const seaTime = new Date(now + SEA_OFFSET);

        const day = seaTime.getUTCDay();

        const daysUntilMonday = (8 - day) % 7;

        let next = Date.UTC(
            seaTime.getUTCFullYear(),
            seaTime.getUTCMonth(),
            seaTime.getUTCDate() + daysUntilMonday,
            6, 0, 0
        );

        next -= SEA_OFFSET;

        if (next <= now) {
            next += 7 * 24 * HOUR;
        }

        return next;
    }

    // =====================================
    // LOOT RESET
    // Every 4 hours (UTC)
    // =====================================

    function nextLootReset(now) {

        const utc = new Date(now);

        const midnight = Date.UTC(
            utc.getUTCFullYear(),
            utc.getUTCMonth(),
            utc.getUTCDate()
        );

        const elapsed = now - midnight;

        return midnight +
            (Math.floor(elapsed / (4 * HOUR)) + 1) *
            (4 * HOUR);
    }

    // =====================================
    // ECHO WAR
    // Kathmandu Time (UTC+5:45)
    //
    // 10:15 - 10:45  ONGOING
    // 10:45 - 11:15  COOLDOWN
    // 11:15 - 11:45  ONGOING
    // 11:45 - 12:15  COOLDOWN
    //
    // Repeats every hour.
    // =====================================

    function getEchoWar(now) {

        const nepalTime = new Date(now + NPT_OFFSET);

        const startMinutes = 10 * 60 + 15;

        const cycleMinutes = 60;

        const durationMinutes = 30;

        const currentMinutes =
            nepalTime.getUTCHours() * 60 +
            nepalTime.getUTCMinutes();

        const currentSeconds =
            nepalTime.getUTCSeconds() * 1000 +
            nepalTime.getUTCMilliseconds();

        const elapsed =
            (currentMinutes - startMinutes + 1440) % 1440;

        const cyclePosition = elapsed % cycleMinutes;

        let status;
        let remaining;

        if (cyclePosition < durationMinutes) {

            status = "ongoing";

            remaining =
                (durationMinutes - cyclePosition) * MINUTE
                - currentSeconds;

        } else {

            status = "cooldown";

            remaining =
                (cycleMinutes - cyclePosition) * MINUTE
                - currentSeconds;

        }

        return {
            status,
            remaining: Math.max(0, remaining)
        };
    }

    // =====================================
    // SOUND ALERT SYSTEM
    // 5-minute warning
    // Event start notification
    // =====================================

    function checkAlert(id, eventTime, remaining) {

        if (!soundEnabled) return;

        const warningKey = `${id}-${eventTime}-5m`;

        const startKey = `${id}-${eventTime}-start`;

        // 5-minute warning

        if (
            remaining <= 5 * MINUTE &&
            remaining > 1000 &&
            !alerted.has(warningKey)
        ) {

            alerted.add(warningKey);

            playSound("warning");
        }

        // Event starts

        if (
            remaining <= 1000 &&
            !alerted.has(startKey)
        ) {

            alerted.add(startKey);

            playSound("start");
        }
    }

    // =====================================
    // STANDARD TIMERS
    // =====================================

    const timers = [
        {
            id: "loot",
            element: "loot-timer",
            getNext: nextLootReset
        },
        {
            id: "daily",
            element: "daily-timer",
            getNext: nextDailyReset
        },
        {
            id: "weekly",
            element: "weekly-timer",
            getNext: nextWeeklyReset
        }
    ];

    // =====================================
    // UPDATE ALL TIMERS
    // =====================================

    function updateTimers() {

        // Wait for the first clock sync so we never flash a wrong time
        if (!clockReady) return;

        const now = serverNow();

        // Standard timers

        timers.forEach(timer => {

            const element =
                document.getElementById(timer.element);

            if (!element) return;

            const nextEvent = timer.getNext(now);

            const remaining = nextEvent - now;

            element.textContent = formatTime(remaining);

            checkAlert(
                timer.id,
                nextEvent,
                remaining
            );

        });

        // =================================
        // ECHO WAR TIMER
        // =================================

        const echoTimer =
            document.getElementById("echo-timer");

        const echoStatus =
            document.getElementById("echo-status");

        if (echoTimer && echoStatus) {

            const echo = getEchoWar(now);

            echoTimer.textContent =
                formatTime(echo.remaining);

            let nextStart;

            if (echo.status === "ongoing") {

                // Counting down to the END of the current Echo War
                echoStatus.textContent =
                    "Echo War Ongoing — Time Remaining";

                echoStatus.style.color = "#27d17f";

                // Current event ends in `remaining`.
                // Next event starts 30 min after that.

                nextStart =
                    now + echo.remaining + 30 * MINUTE;

            } else {

                // Counting down to the START of the next Echo War
                echoStatus.textContent =
                    "Cooldown — Time Until Next Echo War";

                echoStatus.style.color = "#e31f28";

                nextStart =
                    now + echo.remaining;
            }

            // Alerts only for the NEXT START,
            // not when the current event ends.

            checkAlert(
                "echo",
                nextStart,
                nextStart - now
            );
        }
    }

    // =====================================
    // INITIALIZE
    // =====================================

    updateSoundButton();

    syncClock();                              // first sync, then timers show
    setInterval(updateTimers, 1000);          // tick every second
    setInterval(syncClock, SYNC_INTERVAL);    // keep correcting drift

    // Re-sync when the tab becomes visible again (e.g. after the laptop slept)
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) syncClock();
    });

    window.addEventListener("online", syncClock);

    // =====================================
    // CUSTOM CURSOR
    // Same ring + dot as the home page.
    // Only on devices with a real mouse (not phones/tablets).
    // =====================================

    const finePointer = window.matchMedia(
        "(hover: hover) and (pointer: fine)"
    ).matches;

    if (finePointer) {

        const cursor = document.createElement("div");
        const cursorRing = document.createElement("div");

        cursor.className = "custom-cursor";
        cursorRing.className = "custom-cursor-ring";

        document.body.append(cursorRing, cursor);

        // Hide the normal mouse arrow
        document.documentElement.classList.add("has-custom-cursor");

        let mouseX = 0;
        let mouseY = 0;
        let ringX = 0;
        let ringY = 0;
        let hasMoved = false;

        document.addEventListener("mousemove", (event) => {

            mouseX = event.clientX;
            mouseY = event.clientY;

            // First move (or coming back into the window):
            // snap the ring to the pointer instead of flying in from a corner
            if (!hasMoved) {
                hasMoved = true;
                ringX = mouseX;
                ringY = mouseY;

                cursor.classList.add("visible");
                cursorRing.classList.add("visible");
            }

            cursor.style.transform =
                `translate3d(${mouseX}px, ${mouseY}px, 0)`;
        });

        // Hide when the mouse leaves the window
        document.documentElement.addEventListener("mouseleave", () => {
            hasMoved = false;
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

        // Ring grows over links and buttons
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
    }

});

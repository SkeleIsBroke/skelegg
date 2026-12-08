
/* =========================================
   SKELEGG — ONCE HUMAN EVENT TIMER
   ========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const HOUR = 60 * 60 * 1000;
    const MINUTE = 60 * 1000;

    const soundToggle = document.getElementById("sound-toggle");
    const testSound = document.getElementById("test-sound");

    let soundEnabled =
        localStorage.getItem("oh-sound-enabled") === "true";

    const alerted = new Set();

    // -------------------------------------
    // AUDIO SYSTEM
    // -------------------------------------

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

            const playTone = (startTime) => {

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
            };

            const now = audioContext.currentTime;

            playTone(now);

            if (double) {
                playTone(now + 0.35);
            }

        } catch (error) {
            console.error("Audio error:", error);
        }
    }

    // -------------------------------------
    // SOUND SETTINGS
    // -------------------------------------

    function updateSoundButton() {

        soundToggle.textContent = soundEnabled
            ? "Disable Sound"
            : "Enable Sound";

    }

    soundToggle.addEventListener("click", () => {

        soundEnabled = !soundEnabled;

        localStorage.setItem(
            "oh-sound-enabled",
            soundEnabled
        );

        updateSoundButton();

        if (soundEnabled) {
            playBeep();
        }

    });

    testSound.addEventListener("click", () => {
        playBeep(true);
    });

    updateSoundButton();

    // -------------------------------------
    // TIME CALCULATIONS
    // All schedules use UTC.
    // -------------------------------------

    function nextLootReset(now) {

        const utc = new Date(now);

        const midnight = Date.UTC(
            utc.getUTCFullYear(),
            utc.getUTCMonth(),
            utc.getUTCDate()
        );

        const elapsed = now - midnight;

        const next =
            midnight +
            (Math.floor(elapsed / (4 * HOUR)) + 1) *
            (4 * HOUR);

        return next;
    }

    function nextDailyReset(now) {

        const utc = new Date(now);

        let next = Date.UTC(
            utc.getUTCFullYear(),
            utc.getUTCMonth(),
            utc.getUTCDate(),
            6, 0, 0
        );

        if (next <= now) {
            next += 24 * HOUR;
        }

        return next;
    }

    function nextWeeklyReset(now) {

        const utc = new Date(now);

        const day = utc.getUTCDay();

        const daysUntilMonday = (8 - day) % 7;

        let next = Date.UTC(
            utc.getUTCFullYear(),
            utc.getUTCMonth(),
            utc.getUTCDate() + daysUntilMonday,
            6, 0, 0
        );

        if (next <= now) {
            next += 7 * 24 * HOUR;
        }

        return next;
    }

    function nextCortexDrop(now) {

        // Next full UTC hour
        let next = Math.floor(now / HOUR) * HOUR + HOUR;

        // Eligible hours: 08:00 through 23:00 UTC
        for (let i = 0; i < 48; i++) {

            const hour = new Date(next).getUTCHours();

            if (hour >= 8 && hour <= 23) {
                return next;
            }

            next += HOUR;

        }

        return next;
    }

    // -------------------------------------
    // COUNTDOWN FORMAT
    // -------------------------------------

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

        return days > 0 ? `${days}d ${time}` : time;

    }

    // -------------------------------------
    // ALERT SYSTEM
    // -------------------------------------

    function checkAlert(id, eventTime, remaining) {

        if (!soundEnabled) return;

        const fiveMinuteKey = `${id}-${eventTime}-5m`;
        const resetKey = `${id}-${eventTime}-reset`;

        // Alert 5 minutes before
        if (
            remaining <= 5 * MINUTE &&
            remaining > 1000 &&
            !alerted.has(fiveMinuteKey)
        ) {

            alerted.add(fiveMinuteKey);
            playBeep();

        }

        // Alert when reset arrives
        if (
            remaining <= 1000 &&
            !alerted.has(resetKey)
        ) {

            alerted.add(resetKey);
            playBeep(true);

        }

    }

    // -------------------------------------
    // TIMER ENGINE
    // -------------------------------------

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
        },
        {
            id: "cortex",
            element: "cortex-timer",
            getNext: nextCortexDrop
        }
    ];

    function updateTimers() {

        const now = Date.now();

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

    }

    // -------------------------------------
    // START
    // -------------------------------------

    updateTimers();

    setInterval(updateTimers, 1000);

});

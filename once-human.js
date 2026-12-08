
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
                playBeep();
            }

        });

    }

    if (testSound) {

        testSound.addEventListener("click", () => {
            playBeep(true);
        });

    }

    updateSoundButton();

    // =====================================
    // UTC RESET CALCULATIONS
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

    // =====================================
    // ECHO WAR SCHEDULE
    // Nepal Time: UTC+5:45
    //
    // Starts: 10:45 NPT
    // Duration: 30 minutes
    // Cooldown: 30 minutes
    // Repeats every 60 minutes
    // =====================================

    function getEchoWar(now) {

        const nepalNow = new Date(
            now + (5 * HOUR) + (45 * MINUTE)
        );

        const startMinutes = 10 * 60 + 45;
        const cycleMinutes = 60;
        const durationMinutes = 30;

        const currentMinutes =
            nepalNow.getUTCHours() * 60 +
            nepalNow.getUTCMinutes();

        const currentSeconds =
            nepalNow.getUTCSeconds() * 1000 +
            nepalNow.getUTCMilliseconds();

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
    // COUNTDOWN FORMAT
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

        return days > 0 ? `${days}d ${time}` : time;
    }

    // =====================================
    // SOUND ALERT SYSTEM
    // 5-minute warning
    // Event start notification
    // =====================================

    function checkAlert(id, eventTime, remaining) {

        if (!soundEnabled) return;

        const warningKey = `${id}-${eventTime}-5m`;
        const resetKey = `${id}-${eventTime}-start`;

        // Five-minute warning

        if (
            remaining <= 5 * MINUTE &&
            remaining > 1000 &&
            !alerted.has(warningKey)
        ) {

            alerted.add(warningKey);

            playBeep();
        }

        // Event starts

        if (
            remaining <= 1000 &&
            !alerted.has(resetKey)
        ) {

            alerted.add(resetKey);

            playBeep(true);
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

        const now = Date.now();

        // Standard reset timers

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

            if (echo.status === "ongoing") {

                echoStatus.textContent =
                    "Cooldown — Time Until Next Echo War";
               
                echoStatus.style.color = "#27d17f";

            } else {

                echoStatus.textContent =
                    "Echo War Ongoing — Time Remaining";

                echoStatus.style.color = "#f4822a";

            }

            // Alert when the current phase ends.
            // During cooldown this signals the next start.
            const echoPhaseEnd = now + echo.remaining;

            checkAlert(
                "echo",
                echoPhaseEnd,
                echo.remaining
            );
        }
    }

    // =====================================
    // START TIMER ENGINE
    // =====================================

    updateTimers();

    setInterval(updateTimers, 1000);

});

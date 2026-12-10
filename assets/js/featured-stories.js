(() => {
    const section = document.getElementById("featured-stories");
    if (!section) return;
    const track = section.querySelector(".featured-stories-grid");
    const cards = Array.from(track.querySelectorAll(".story-card"));
    if (cards.length < 2) return;

    const controls = section.querySelector(".story-controls");
    const toggle = controls.querySelector('[data-story-action="toggle"]');
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let playing = !reducedMotion.matches;
    let navigation;

    section.classList.add("is-carousel");
    controls.hidden = false;

    // Repeat the sequence so wrapping back to its beginning is visually seamless.
    const copies = cards.map((card) => {
        const copy = card.cloneNode(true);
        copy.setAttribute("aria-hidden", "true");
        copy.setAttribute("tabindex", "-1");
        track.appendChild(copy);
        return copy;
    });

    function cycleWidth() {
        return copies[0].offsetLeft - cards[0].offsetLeft;
    }

    function updateToggle() {
        toggle.textContent = playing ? "Pause automatic scrolling" : "Start automatic scrolling";
    }

    function advance(direction) {
        const cycle = cycleWidth();
        if (cycle < 2) return;
        const step = cards[1].offsetLeft - cards[0].offsetLeft;
        let from = track.scrollLeft % cycle;
        if (direction < 0 && from < step) from += cycle;
        const target = from + direction * step;
        if (reducedMotion.matches) {
            track.scrollLeft = target;
        } else {
            track.scrollLeft = from;
            navigation = { from, target, start: performance.now() };
        }
    }

    controls.addEventListener("click", (event) => {
        const button = event.target.closest("button[data-story-action]");
        if (!button) return;
        if (button.dataset.storyAction === "toggle") {
            playing = !playing;
        } else {
            advance(button.dataset.storyAction === "next" ? 1 : -1);
        }
        updateToggle();
    });

    function pauseForManualScroll() {
        navigation = undefined;
        playing = false;
        updateToggle();
    }
    track.addEventListener("pointerdown", pauseForManualScroll, { passive: true });
    track.addEventListener("wheel", pauseForManualScroll, { passive: true });
    reducedMotion.addEventListener("change", () => {
        if (reducedMotion.matches) pauseForManualScroll();
    });

    let position = track.scrollLeft;
    let previousTime;
    const pixelsPerSecond = 30;

    function animate(time) {
        const elapsed = previousTime === undefined ? 0 : Math.min(time - previousTime, 50);
        previousTime = time;
        const bounds = section.getBoundingClientRect();
        const visible = bounds.top < window.innerHeight && bounds.bottom > 0;
        const keyboardFocused = section.querySelector(":focus-visible") !== null;
        if (navigation) {
            const progress = Math.min(1, Math.max(0, (time - navigation.start) / 250));
            const eased = 1 - Math.pow(1 - progress, 3);
            position = navigation.from + (navigation.target - navigation.from) * eased;
            track.scrollLeft = position;
            if (progress === 1) navigation = undefined;
        } else if (playing && visible && !document.hidden && !keyboardFocused) {
            const cycle = cycleWidth();
            if (cycle > 0) {
                position = (position + pixelsPerSecond * elapsed / 1000) % cycle;
                track.scrollLeft = position;
            }
        } else {
            position = track.scrollLeft;
        }
        window.requestAnimationFrame(animate);
    }

    updateToggle();
    window.requestAnimationFrame(animate);
})();

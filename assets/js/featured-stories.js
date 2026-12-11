(() => {
    const section = document.getElementById("featured-stories");
    if (!section) return;
    const track = section.querySelector(".featured-stories-grid");
    const cards = Array.from(track.querySelectorAll(".story-card"));
    if (cards.length < 2) return;

    // Repeating the sequence makes the end and beginning visually identical.
    const copies = cards.map((card) => {
        const copy = card.cloneNode(true);
        copy.setAttribute("aria-hidden", "true");
        copy.setAttribute("tabindex", "-1");
        track.appendChild(copy);
        return copy;
    });

    section.classList.add("is-carousel");
    function sizeConveyor() {
        const distance = copies[0].offsetLeft - cards[0].offsetLeft;
        track.style.setProperty("--conveyor-distance", `${distance}px`);
        track.style.setProperty("--conveyor-duration", `${distance / 30}s`);
    }
    sizeConveyor();
    new ResizeObserver(sizeConveyor).observe(track);
})();

(() => {
    const icon = document.querySelector('link[rel="icon"]');
    if (!icon) return;
    const originalHref = icon.href;
    const originalType = originalHref.split("?")[0].endsWith(".svg") ? "image/svg+xml" : icon.type;
    const originalSizes = icon.getAttribute("sizes");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const context = canvas.getContext("2d");
    if (!context || !context.roundRect) return;

    let frames = [];
    let frame = 0;
    let timer;

    function restore() {
        window.clearInterval(timer);
        timer = undefined;
        icon.href = originalHref;
        icon.type = originalType;
        if (originalSizes === null) icon.removeAttribute("sizes");
        else icon.setAttribute("sizes", originalSizes);
    }

    function update() {
        restore();
        if (reducedMotion.matches || document.hidden || !frames.length) return;
        icon.type = "image/png";
        icon.setAttribute("sizes", "64x64");
        function draw() {
            icon.href = frames[frame];
            frame = (frame + 1) % frames.length;
        }
        draw();
        timer = window.setInterval(draw, 250);
    }

    const source = new Image();
    source.onload = () => {
        try {
            frames = Array.from({ length: 16 }, (_, index) => {
                context.clearRect(0, 0, 64, 64);
                context.drawImage(source, 0, 0, 64, 64);
                const pulse = (1 - Math.cos(index / 16 * Math.PI * 2)) / 2;
                context.strokeStyle = `rgba(98, 213, 196, ${0.15 + pulse * 0.8})`;
                context.lineWidth = 2.5;
                context.beginPath();
                context.roundRect(3, 3, 58, 58, 10);
                context.stroke();
                return canvas.toDataURL("image/png");
            });
            update();
        } catch (_error) {
            restore();
        }
    };
    source.onerror = restore;
    reducedMotion.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    source.src = originalHref;
})();

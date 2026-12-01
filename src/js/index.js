/* ===== ضوء يتبع المؤشر داخل البطاقات (بطاقة واحدة فعّالة) ===== */
var activeCard = null,
    raf = null;
document.querySelectorAll(".card").forEach(function (card) {
    card.addEventListener("pointerenter", function (e) {
        activeCard = card;
        card.style.setProperty("--mx", e.offsetX + "px");
        card.style.setProperty("--my", e.offsetY + "px");
    });
    card.addEventListener("pointermove", function (e) {
        if (activeCard !== card) return;
        if (raf) return;
        raf = requestAnimationFrame(function () {
            card.style.setProperty("--mx", e.offsetX + "px");
            card.style.setProperty("--my", e.offsetY + "px");
            raf = null;
        });
    });
    card.addEventListener("pointerleave", function () {
        if (activeCard === card) activeCard = null;
    });
});

(function () {
    var year = document.getElementById("year");
    if (year) year.textContent = new Date().getFullYear();

    /* ===== الوضع الليلي: انتقال دائري ناعم (View Transitions) ===== */
    var btn = document.getElementById("theme-toggle");
    var root = document.documentElement;

    function applyTheme(dark, animate) {
        var doSwitch = function () {
            root.classList.add("theme-transition");
            if (dark) {
                root.setAttribute("data-theme", "dark");
            } else {
                root.removeAttribute("data-theme");
            }
            try {
                localStorage.setItem("woi-theme", dark ? "dark" : "light");
            } catch (e) {}
            btn.setAttribute("aria-pressed", String(dark));
            setTimeout(function () {
                root.classList.remove("theme-transition");
            }, 650);
        };
        if (animate && document.startViewTransition) {
            document.startViewTransition(doSwitch);
        } else {
            doSwitch();
        }
    }

    if (btn) {
        btn.setAttribute("aria-pressed", String(root.getAttribute("data-theme") === "dark"));
        btn.addEventListener("click", function () {
            var icon = btn.querySelector("svg");
            if (icon) {
                icon.classList.remove("spin");
                void icon.offsetWidth;
                icon.classList.add("spin");
            }
            applyTheme(root.getAttribute("data-theme") !== "dark", true);
        });
    }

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
})();
// تطبيق الثيم المحفوظ قبل الرسم (منع الوميض)
(function () {
    try {
        var t = localStorage.getItem("woi-theme");
        if (t === "dark") document.documentElement.setAttribute("data-theme", "dark");
    } catch (e) {}
})();

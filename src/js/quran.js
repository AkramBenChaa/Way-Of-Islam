// إنشاء أزرار السور من البيانات
import {surahs} from "../../data/surahs-data.js";

(() => {
    const SVG_NS = "http://www.w3.org/2000/svg";
    const ICON_PATH = "M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zv14";
    const MAX_TILT = 9; // أقصى درجة ميلان

    const grid = document.querySelector(".surah-grid");
    if (!grid) {
        console.error("العنصر .surah-grid غير موجود في الصفحة");
        return;
    }

    // عنصر مع class ونص (textContent آمن)
    const createSpan = (className, text) => {
        const span = document.createElement("span");
        span.className = className;
        if (text !== undefined) span.textContent = text;
        return span;
    };

    // أيقونة الكتاب
    const createIcon = () => {
        const svg = document.createElementNS(SVG_NS, "svg");
        const attributes = {
            viewBox: "0 0 24 24",
            fill: "none",
            stroke: "currentColor",
            "stroke-width": "1.8",
            "stroke-linejoin": "round",
            "aria-hidden": "true",
        };
        Object.entries(attributes).forEach(([key, value]) => svg.setAttribute(key, value));

        const path = document.createElementNS(SVG_NS, "path");
        path.setAttribute("d", ICON_PATH);
        svg.append(path);
        return svg;
    };

    // 3 إلى 10: آيات، والباقي: آية
    const formatAyahCount = (count) => {
        const rest = count % 100;
        return `${count} ${rest >= 3 && rest <= 10 ? "آيات" : "آية"}`;
    };

    const createCard = ({id, name, ayahCount}) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "surah-card";
        card.dataset.surahId = id;

        const head = createSpan("surah-head");
        head.append(
            createSpan("surah-number", String(id).padStart(2, "0")),
            createSpan("surah-name", `سُورَةُ ${name}`)
        );

        const verses = createSpan("surah-verses");
        verses.append(createIcon(), formatAyahCount(ayahCount));

        card.append(head, verses);
        return card;
    };

    // نجمع كل الأزرار ثم نضيفها مرة واحدة
    const fragment = document.createDocumentFragment();
    surahs.forEach((surah) => fragment.append(createCard(surah)));
    grid.replaceChildren(fragment);

    /* Event Delegation: مستمع واحد للشبكة كلها */

    // اختيار سورة: لا يحدث شيء حاليا، فقط نرسل رقمها لمن يريد استعماله
    grid.addEventListener("click", (e) => {
        const card = e.target.closest(".surah-card");
        if (!card) return;

        grid.dispatchEvent(
            new CustomEvent("surah:select", {
                detail: {id: Number(card.dataset.surahId)},
            })
        );
    });

    // الميلان ثلاثي الأبعاد
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

    grid.addEventListener("pointermove", (e) => {
        const card = e.target.closest(".surah-card");
        if (!card || e.pointerType !== "mouse" || reduce.matches) return;

        const box = card.getBoundingClientRect();
        const x = (e.clientX - box.left) / box.width;
        const y = (e.clientY - box.top) / box.height;

        card.style.setProperty("--ry", `${(x - 0.5) * 2 * MAX_TILT}deg`);
        card.style.setProperty("--rx", `${(0.5 - y) * 2 * MAX_TILT}deg`);
        card.style.setProperty("--mx", `${x * 100}%`);
        card.style.setProperty("--my", `${y * 100}%`);
    });

    grid.addEventListener("pointerout", (e) => {
        const card = e.target.closest(".surah-card");
        if (!card || card.contains(e.relatedTarget)) return;
        ["--rx", "--ry", "--mx", "--my"].forEach((p) => card.style.removeProperty(p));
    });
})();

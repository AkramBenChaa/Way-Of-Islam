/**
 * footer.js — مكوّن الفوتر لموقع Way Of Islam
 * ينشئ الفوتر بالكامل عبر DOM API ويضيفه في آخر body
 * ويحمّل ملف footer.css تلقائياً
 */
(function () {
    ("use strict");

    // =====================================================
    // ===== المحتوى والإعدادات: عدّل هنا فقط ✏️ =====
    // =====================================================

    // ----- النصوص -----
    const DIVIDER_SYMBOL = "۞";
    const DESCRIPTION_TEXT =
        "منصة إسلامية تجمع لك القرآن والتفسير والحديث والعبادات في مكان واحد، بتصميم يليق بالمحتوى.";
    const BRAND_NAME = "Way Of Islam";

    // ----- الروابط -----
    const INSTAGRAM_URL = "https://www.instagram.com/akram.ben.chaa/";
    const TWITTER_URL = "https://x.com/akram_livaye";
    const LINKEDIN_URL = "https://www.linkedin.com/in/akram-ben-chaa-b75256439";

    // ----- الأيقونات -----
    const ICONS_PATH = "../../../assests/icons/"; // نسبةً لمكان footer.js
    const INSTAGRAM_ICON = "instagram.png";
    const TWITTER_ICON = "twitter.png";
    const LINKEDIN_ICON = "linkedin.png";
    const ICON_SIZE = "24";

    // ----- إعدادات تقنية -----
    const CSS_PATH = "../../css/components/footer.css"; // يوصل لـ src/css/footer.css
    const FOOTER_ID = "site-footer";
    // ----- قائمة التواصل (تتبنى من المتغيرات اللي فوق) -----
    const SOCIAL_LINKS = [
        {label: "Instagram", url: INSTAGRAM_URL, icon: INSTAGRAM_ICON, alt: "instagram"},
        {label: "X (Twitter)", url: TWITTER_URL, icon: TWITTER_ICON, alt: "twitter"},
        {label: "LinkedIn", url: LINKEDIN_URL, icon: LINKEDIN_ICON, alt: "linkedin"},
    ];

    // =====================================================
    // ===== من هنا ولتحت: منطق المكوّن (ما يحتاجش تعديل) =====
    // =====================================================

    // منع التكرار: إذا تحمّل الملف أكثر من مرة، نخرجو مباشرة
    if (window.__wayOfIslamFooterLoaded) return;
    window.__wayOfIslamFooterLoaded = true;

    // نحفظ رابط هذا الملف الآن، لأن currentScript يولّي null بعد التنفيذ
    const SCRIPT_URL = (document.currentScript && document.currentScript.src) || document.baseURI;

    // ===== أدوات مساعدة =====

    // نحوّل المسار النسبي إلى مسار كامل انطلاقاً من مكان footer.js
    // هكذا يخدم من أي صفحة وفي أي مجلد، وعلى GitHub Pages بلا مشاكل
    function resolvePath(relativePath) {
        try {
            return new URL(relativePath, SCRIPT_URL).href;
        } catch (error) {
            return relativePath;
        }
    }

    // إنشاء عنصر مع خصائصه ونصه في سطر واحد
    function createElement(tagName, attributes = {}, text = "") {
        const element = document.createElement(tagName);

        for (const [name, value] of Object.entries(attributes)) {
            element.setAttribute(name, value);
        }

        if (text) {
            element.textContent = text;
        }

        return element;
    }

    // ===== تحميل ملف CSS =====
    function loadStylesheet() {
        // ما نزيدوش الملف إذا كان محمّل من قبل
        if (document.querySelector('link[data-component="footer"]')) return;

        const link = createElement("link", {
            rel: "stylesheet",
            href: resolvePath(CSS_PATH),
            "data-component": "footer",
        });

        const target = document.head || document.documentElement;
        target.appendChild(link);
    }

    // ===== بناء أجزاء الفوتر =====

    function createDivider() {
        const divider = createElement("div", {class: "divider", "aria-hidden": "true"});
        const symbol = createElement("span", {}, DIVIDER_SYMBOL);

        divider.appendChild(symbol);
        return divider;
    }

    function createDescription() {
        return createElement("p", {class: "description"}, DESCRIPTION_TEXT);
    }

    function createSocialItem(social) {
        const item = createElement("li");

        const link = createElement("a", {
            href: social.url,
            class: "icon-btn",
            target: "_blank",
            rel: "noopener noreferrer",
            "aria-label": social.label,
        });

        const icon = createElement("img", {
            src: resolvePath(ICONS_PATH + social.icon),
            alt: social.alt,
            width: ICON_SIZE,
            height: ICON_SIZE,
            loading: "lazy",
        });

        link.appendChild(icon);
        item.appendChild(link);
        return item;
    }

    function createSocialList() {
        const list = createElement("ul", {class: "social"});

        SOCIAL_LINKS.forEach((social) => {
            list.appendChild(createSocialItem(social));
        });

        return list;
    }

    function createCopyright() {
        const copyright = createElement("p", {class: "copyright"});

        // السنة تتبدّل وحدها كل عام
        const year = createElement("span", {id: "year"}, String(new Date().getFullYear()));

        copyright.appendChild(document.createTextNode("© "));
        copyright.appendChild(year);
        copyright.appendChild(document.createTextNode(" " + BRAND_NAME));

        return copyright;
    }

    function createFooter() {
        const footer = createElement("footer", {class: "footer", id: FOOTER_ID});

        footer.appendChild(createDivider());
        footer.appendChild(createDescription());
        footer.appendChild(createSocialList());
        footer.appendChild(createCopyright());

        return footer;
    }

    // ===== إضافة الفوتر إلى الصفحة =====
    function mountFooter() {
        try {
            // نعتبرو الفوتر موجود إذا كان ابن مباشر لـ body أو عندو نفس الـ id
            if (document.querySelector("body > footer, #" + FOOTER_ID)) return;

            if (!document.body) {
                console.warn("footer.js: عنصر body غير موجود، لم تتم إضافة الفوتر.");
                return;
            }

            loadStylesheet();
            document.body.appendChild(createFooter());
        } catch (error) {
            console.error("footer.js: حدث خطأ أثناء إنشاء الفوتر.", error);
        }
    }

    // ننتظرو الصفحة تكمل التحميل إذا body مازال ما جاش
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", mountFooter, {once: true});
    } else {
        mountFooter();
    }
})();

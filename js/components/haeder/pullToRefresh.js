/**
 * خاصية السحب للتحديث (Pull to Refresh)
 * طريق الإسلام | Way Of Islam
 */

// ========== الإعدادات القابلة للتعديل ==========
const CONFIG = {
    threshold: 70, // المسافة المرئية لتفعيل التحديث (px)
    maxPull: 110, // أقصى نزول للمؤشر (px)
    resistance: 0.5, // مقاومة السحب: 0.5 تعني أن المؤشر يتحرك نصف حركة الإصبع
    refreshDelay: 500, // مهلة ظهور الدوران قبل إعادة التحميل (ms)
};

// عناصر لا يبدأ السحب من داخلها (النوافذ المنبثقة والحقول)
const IGNORE_SELECTOR =
    'dialog, [role="dialog"], [aria-modal="true"], .swal2-container, input, textarea, select, [data-no-ptr]';

function initPullToRefresh() {
    // الأجهزة التي لا تدعم اللمس: لا نضيف أي شيء
    if (!("ontouchstart" in window) && navigator.maxTouchPoints === 0) return;

    const indicator = createIndicator();
    const arc = indicator.querySelector(".ptr__arc");

    let startX = 0;
    let startY = 0;
    let distance = 0;
    let isTracking = false; // لمسة مرشحة لأن تكون سحباً
    let isPulling = false; // تأكدنا أنها سحب للأسفل
    let isRefreshing = false;
    let frameId = null;

    // يعطل السحب الأصلي في المتصفح (يُفعّل فقط عند عمل هذا الملف)
    document.documentElement.classList.add("ptr-enabled");

    // ---------- شروط البدء ----------
    function isAtTop() {
        return window.scrollY <= 0;
    }

    function isZoomed() {
        return (window.visualViewport?.scale ?? 1) > 1.01;
    }

    // هل الصفحة مقفلة التمرير؟ (قائمة أو نافذة مفتوحة)
    function isScrollLocked() {
        return [document.documentElement, document.body].some((el) => getComputedStyle(el).overflowY === "hidden");
    }

    // هل اللمسة داخل عنصر له تمرير خاص به؟
    function isInsideScrollable(element) {
        while (element && element !== document.body && element !== document.documentElement) {
            const {overflowY} = getComputedStyle(element);
            const canScroll = overflowY === "auto" || overflowY === "scroll";
            if (canScroll && element.scrollHeight > element.clientHeight) return true;
            element = element.parentElement;
        }
        return false;
    }

    function canStart(event) {
        const target = event.target instanceof Element ? event.target : null;
        return (
            target !== null &&
            !isRefreshing &&
            event.touches.length === 1 &&
            isAtTop() &&
            !isZoomed() &&
            !target.closest(IGNORE_SELECTOR) &&
            !isScrollLocked() &&
            !isInsideScrollable(target)
        );
    }

    // ---------- الرسم ----------
    function render() {
        frameId = null;
        const progress = Math.min(distance / CONFIG.threshold, 1);

        indicator.style.transform = `translateY(${distance}px)`;
        indicator.style.opacity = progress;
        arc.style.strokeDashoffset = 100 - progress * 75;
        arc.style.transform = `rotate(${distance * 3}deg)`;
        indicator.classList.toggle("ptr--ready", progress === 1);
    }

    // تحديث واحد للواجهة في كل إطار
    function scheduleRender() {
        if (frameId === null) frameId = requestAnimationFrame(render);
    }

    // إلغاء العملية وإعادة المؤشر إلى مكانه
    function reset() {
        if (frameId !== null) cancelAnimationFrame(frameId);
        frameId = null;
        isTracking = false;
        isPulling = false;
        distance = 0;

        indicator.classList.remove("ptr--dragging", "ptr--ready", "ptr--refreshing");
        indicator.style.transform = "";
        indicator.style.opacity = "";
        arc.style.strokeDashoffset = "";
        arc.style.transform = "";
    }

    function refresh() {
        isRefreshing = true;
        isTracking = false;
        isPulling = false;
        if (frameId !== null) cancelAnimationFrame(frameId);
        frameId = null;

        indicator.classList.remove("ptr--dragging");
        indicator.classList.add("ptr--ready", "ptr--refreshing");
        indicator.style.transform = `translateY(${CONFIG.threshold}px)`;
        indicator.style.opacity = "1";
        arc.style.strokeDashoffset = "25";
        arc.style.transform = "";

        setTimeout(() => window.location.reload(), CONFIG.refreshDelay);
    }

    // ---------- أحداث اللمس ----------
    function onTouchStart(event) {
        if (isRefreshing) return;

        // إصبع ثانٍ (تكبير) يلغي السحب
        if (!canStart(event)) {
            reset();
            return;
        }

        startX = event.touches[0].clientX;
        startY = event.touches[0].clientY;
        isTracking = true;
    }

    function onTouchMove(event) {
        if (!isTracking) return;

        if (event.touches.length !== 1 || !event.cancelable) {
            reset();
            return;
        }

        const deltaX = event.touches[0].clientX - startX;
        const deltaY = event.touches[0].clientY - startY;

        if (!isPulling) {
            if (deltaX === 0 && deltaY === 0) return;

            // حركة للأعلى أو أفقية: نترك المتصفح يتصرف
            if (deltaY <= 0 || Math.abs(deltaX) > deltaY || !isAtTop()) {
                reset();
                return;
            }

            isPulling = true;
            indicator.classList.add("ptr--dragging");
        }

        // نمنع التمرير والسحب الأصلي أثناء سحبنا فقط
        event.preventDefault();
        distance = Math.min(Math.max(deltaY, 0) * CONFIG.resistance, CONFIG.maxPull);
        scheduleRender();
    }

    function onTouchEnd() {
        if (!isTracking) return;

        // دون اتصال لا نعيد التحميل حتى لا تضيع الصفحة الحالية
        if (isPulling && distance >= CONFIG.threshold && navigator.onLine) {
            refresh();
        } else {
            reset();
        }
    }

    document.addEventListener("touchstart", onTouchStart, {passive: true});
    // passive: false ضرورية لكي يعمل preventDefault
    document.addEventListener("touchmove", onTouchMove, {passive: false});
    document.addEventListener("touchend", onTouchEnd, {passive: true});
    document.addEventListener("touchcancel", () => !isRefreshing && reset(), {passive: true});
}

// إنشاء عنصر المؤشر وإضافته إلى الصفحة
function createIndicator() {
    const indicator = document.createElement("div");
    indicator.className = "ptr";
    indicator.setAttribute("aria-hidden", "true");
    indicator.innerHTML = `
        <svg class="ptr__spinner" viewBox="0 0 24 24">
            <circle class="ptr__arc" cx="12" cy="12" r="9" pathLength="100" />
        </svg>`;
    document.body.appendChild(indicator);
    return indicator;
}

initPullToRefresh();

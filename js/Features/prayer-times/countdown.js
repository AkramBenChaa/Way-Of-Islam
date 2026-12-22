export function formatDurationHHMMSS(remainingMs) {
    const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return [hours, minutes, seconds].map((n) => String(n).padStart(2, "0")).join(":");
}

// إذا تأخرنا أكثر من هذا (جهاز كان نائما مثلا) فلا نشغل الأذان
// دقيقتان لأن المتصفح قد يبطئ المؤقتات في التبويبات الخلفية إلى مرة كل دقيقة
const MAX_LATE_MS = 2 * 60 * 1000;

export class PrayerCountdown {
    constructor({
        timeLeftEl,
        audioSrc = "",
        onComplete = null,
        swalFn = globalThis.Swal,
        audioFactory = (src) => new Audio(src),
    } = {}) {
        this.timeLeftEl = timeLeftEl;
        this.audioSrc = audioSrc;
        this.onComplete = onComplete;
        this.swalFn = swalFn;
        this.audioFactory = audioFactory;

        this.targetTimestamp = null;
        this.prayerLabel = "";
        this.intervalId = null;
        this.hasTriggeredZero = false;
        this.currentAudio = null; // الأذان الذي يعمل الآن، حتى نستطيع إيقافه
        this.boundVisibilityHandler = () => this.tick();

        if (typeof document !== "undefined") {
            document.addEventListener("visibilitychange", this.boundVisibilityHandler);
        }
    }

    setAudioSrc(src) {
        this.audioSrc = src || "";
        if (!this.audioSrc) this.stopAudio();
    }

    start(targetTimestamp, prayerLabel = "") {
        this.stop();
        this.targetTimestamp = targetTimestamp;
        this.prayerLabel = prayerLabel;
        this.hasTriggeredZero = false;
        this.tick();

        this.intervalId = setInterval(() => this.tick(), 1000);
    }

    // يوقف العد فقط، ولا يوقف الأذان لأن start() يستدعيه عند الانتقال للصلاة التالية
    stop() {
        if (this.intervalId !== null) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    }

    stopAudio() {
        this.currentAudio?.pause?.();
        this.currentAudio = null;
    }

    destroy() {
        this.stop();
        this.stopAudio();
        if (typeof document !== "undefined") {
            document.removeEventListener("visibilitychange", this.boundVisibilityHandler);
        }
    }

    playConfiguredAudio() {
        this.stopAudio();
        if (!this.audioSrc) return; // "بدون أذان"
        try {
            const audio = this.audioFactory(this.audioSrc);
            this.currentAudio = audio;
            const promise = audio?.play?.();
            if (promise && typeof promise.catch === "function") {
                promise.catch(() => {});
            }
        } catch {
            // تجاهل أخطاء التشغيل التلقائي أو غياب الملف
        }
    }

    showAlert(label) {
        const title = label ? `حان وقت ${label}` : "انتهى العد التنازلي";
        if (this.swalFn && typeof this.swalFn.fire === "function") {
            const audio = this.currentAudio;
            const result = this.swalFn.fire({
                icon: "info",
                title,
                confirmButtonText: audio ? "إيقاف الأذان" : "حسنًا",
            });
            // إغلاق النافذة يوقف أذان هذه الصلاة
            result?.then?.(() => {
                if (this.currentAudio === audio) this.stopAudio();
            });
        } else if (typeof globalThis.alert === "function") {
            globalThis.alert(title);
        }
    }

    tick(nowMs = Date.now()) {
        if (!Number.isFinite(this.targetTimestamp)) return;
        const remainingMs = Math.max(0, this.targetTimestamp - nowMs);
        if (this.timeLeftEl) {
            this.timeLeftEl.textContent = formatDurationHHMMSS(remainingMs);
        }

        if (remainingMs === 0 && !this.hasTriggeredZero) {
            this.hasTriggeredZero = true;
            this.stop();
            if (nowMs - this.targetTimestamp <= MAX_LATE_MS) {
                // يوقف تجربة الأذان إن كانت تعمل
                globalThis.document?.dispatchEvent(new CustomEvent("woi:prayer-time"));
                this.playConfiguredAudio();
                this.showAlert(this.prayerLabel);
            }
            if (typeof this.onComplete === "function") {
                this.onComplete();
            }
        }
    }
}

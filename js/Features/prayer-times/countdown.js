export function formatDurationHHMMSS(remainingMs) {
    const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return [hours, minutes, seconds].map((n) => String(n).padStart(2, "0")).join(":");
}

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
        this.boundVisibilityHandler = () => this.tick();

        if (typeof document !== "undefined") {
            document.addEventListener("visibilitychange", this.boundVisibilityHandler);
        }
    }

    setAudioSrc(src) {
        this.audioSrc = src || "";
    }

    start(targetTimestamp, prayerLabel = "") {
        this.stop();
        this.targetTimestamp = targetTimestamp;
        this.prayerLabel = prayerLabel;
        this.hasTriggeredZero = false;
        this.tick();

        this.intervalId = setInterval(() => this.tick(), 1000);
    }

    stop() {
        if (this.intervalId !== null) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
    }

    destroy() {
        this.stop();
        if (typeof document !== "undefined") {
            document.removeEventListener("visibilitychange", this.boundVisibilityHandler);
        }
    }

    playConfiguredAudio() {
        const src = this.audioSrc || this.timeLeftEl?.dataset?.audioSrc || "";
        if (!src) return;
        try {
            const audio = this.audioFactory(src);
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
            this.swalFn.fire({
                icon: "info",
                title,
                confirmButtonText: "حسنًا",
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
            this.playConfiguredAudio();
            this.showAlert(this.prayerLabel);
            if (typeof this.onComplete === "function") {
                this.onComplete();
            }
        }
    }
}

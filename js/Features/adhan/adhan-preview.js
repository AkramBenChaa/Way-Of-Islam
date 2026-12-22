// تجربة صوت الأذان: مشغل مستقل لا يلمس صوت العد التنازلي
export class AdhanPreview {
    constructor({button, onError} = {}) {
        this.button = button;
        this.onError = onError;
        this.audio = new Audio();
        this.audio.preload = "none"; // لا نحمل الملف إلا عند الطلب
        this.playing = false;

        this.audio.addEventListener("ended", () => this.stop());
        this.render();
    }

    async toggle(src) {
        if (this.playing) {
            this.stop();
            return;
        }
        if (!src) return;

        this.audio.src = src;
        this.playing = true;
        this.render();

        try {
            await this.audio.play();
        } catch (err) {
            // AbortError يعني أننا أوقفناه بأنفسنا قبل أن يبدأ
            if (err.name === "AbortError") return;
            this.stop();
            this.onError?.(err);
        }
    }

    stop() {
        this.audio.pause();
        if (this.audio.readyState > 0) this.audio.currentTime = 0;
        this.playing = false;
        this.render();
    }

    render() {
        if (!this.button) return;
        const icon = document.createElement("span");
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = this.playing ? "■" : "▶";
        this.button.replaceChildren(icon, this.playing ? " إيقاف التجربة" : " تجربة الأذان");
        this.button.setAttribute("aria-pressed", String(this.playing));
    }
}

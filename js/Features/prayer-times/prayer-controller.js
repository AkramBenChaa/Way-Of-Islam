// Import Filse:
import {renderError, createAppError, ERROR_TYPES} from "./error-handler.js";
import {requestCurrentLocation, openManualCityFallback} from "./location.js";
import {fetchPrayerTimes} from "./prayer-api.js";
import {getNextPrayer} from "./prayer-scheduler.js";
import {PrayerCountdown} from "./countdown.js";

export class PrayerController {
    constructor(config = {}) {
        this.method = config.method ?? 19;
        this.school = config.school ?? 0;
        this.audioSrc = config.audioSrc ?? "";
        this.deps = config.deps || {};

        this.container = null;
        this.nextPrayerEl = null;
        this.timeLeftEl = null;
        this.countdown = null;

        this.initialized = false;
        this.isRequesting = false;
        this.currentLocation = null;
        this.currentSchedule = null;
        this.dayWatchInterval = null;
        this.domObserver = null;
        this.boundTriggerClick = () => this.onUserRequestPrayerTimes();
    }

    init() {
        if (this.initialized || this.tryBindElements()) return;

        // انتظار header.js حتى ينتهي من تحميل Header.html وحقنه في الصفحة
        this.domObserver = new MutationObserver(() => {
            if (this.tryBindElements() && this.domObserver) {
                this.domObserver.disconnect();
                this.domObserver = null;
            }
        });

        this.domObserver.observe(document.body, {childList: true, subtree: true});
    }

    tryBindElements() {
        if (this.initialized) return true;

        this.container = document.getElementById("prayer-time");
        this.nextPrayerEl = document.getElementById("next-prayer");
        this.timeLeftEl = document.getElementById("time-left");

        if (!this.container || !this.nextPrayerEl || !this.timeLeftEl) {
            return false;
        }

        this.countdown = new PrayerCountdown({
            timeLeftEl: this.timeLeftEl,
            audioSrc: this.audioSrc,
            onComplete: () => this.handleCountdownComplete(),
        });

        this.container.style.cursor = "pointer";
        this.container.removeEventListener("click", this.boundTriggerClick);
        this.container.addEventListener("click", this.boundTriggerClick);

        this.dayWatchInterval = setInterval(() => this.checkDayOrCacheRollover(), 60000);
        this.initialized = true;

        this.onUserRequestPrayerTimes();
        return true;
    }

    async onUserRequestPrayerTimes() {
        if (this.isRequesting) return;
        this.isRequesting = true;

        try {
            const loc = await (this.deps.requestLocation || requestCurrentLocation)();
            await this.loadForLocation(loc);
        } catch (err) {
            renderError(err, {
                container: this.container,
                nextPrayer: this.nextPrayerEl,
                timeLeft: this.timeLeftEl,
            });

            if (
                err?.type === ERROR_TYPES.LOCATION_DENIED ||
                err?.type === ERROR_TYPES.LOCATION_UNAVAILABLE ||
                err?.type === ERROR_TYPES.LOCATION_TIMEOUT
            ) {
                (this.deps.openFallback || openManualCityFallback)(async (manualLoc) => {
                    try {
                        await this.loadForLocation(manualLoc);
                    } catch (fallbackErr) {
                        renderError(fallbackErr, {
                            container: this.container,
                            nextPrayer: this.nextPrayerEl,
                            timeLeft: this.timeLeftEl,
                        });
                    }
                });
            }
        } finally {
            this.isRequesting = false;
        }
    }

    async loadForLocation(location) {
        this.currentLocation = location;
        const now = new Date();
        const fetcher = this.deps.fetchPrayerTimes || fetchPrayerTimes;

        const schedule = await fetcher({
            lat: location.lat,
            lon: location.lon,
            date: now,
            method: this.method,
            school: this.school,
        });

        this.currentSchedule = schedule;
        this.applyNextPrayer(now.getTime());
    }

    applyNextPrayer(nowMs = Date.now()) {
        const next = getNextPrayer(this.currentSchedule, nowMs);
        if (!next) {
            renderError(createAppError(ERROR_TYPES.INVALID_DATA), {
                container: this.container,
                nextPrayer: this.nextPrayerEl,
                timeLeft: this.timeLeftEl,
            });
            return;
        }

        this.nextPrayerEl.textContent = next.nameAr;
        this.countdown.start(next.targetTimestamp, next.nameAr);
    }

    handleCountdownComplete() {
        if (!this.currentSchedule) return;
        const now = new Date();
        const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
            now.getDate()
        ).padStart(2, "0")}`;
        if (this.currentSchedule.dateKey !== todayKey && this.currentLocation) {
            this.loadForLocation(this.currentLocation);
            return;
        }
        this.applyNextPrayer(Date.now() + 1000);
    }

    checkDayOrCacheRollover() {
        if (!this.currentLocation || !this.currentSchedule) return;
        const now = new Date();
        const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
            now.getDate()
        ).padStart(2, "0")}`;
        if (this.currentSchedule.dateKey !== todayKey) {
            this.loadForLocation(this.currentLocation);
        }
    }

    destroy() {
        if (this.domObserver) {
            this.domObserver.disconnect();
            this.domObserver = null;
        }
        if (this.container) {
            this.container.removeEventListener("click", this.boundTriggerClick);
        }
        if (this.dayWatchInterval) {
            clearInterval(this.dayWatchInterval);
            this.dayWatchInterval = null;
        }
        if (this.countdown) {
            this.countdown.destroy();
        }
        this.initialized = false;
    }
    setAdhanSource(src) {
        this.audioSrc = src || "";

        if (this.countdown) {
            this.countdown.setAudioSrc(this.audioSrc);
        }
    }
}

import {createAppError, ERROR_TYPES} from "./error-handler.js";

export const PRESET_ALGERIA_CITIES = Object.freeze([
    {id: "algiers", nameAr: "الجزائر", lat: 36.7538, lon: 3.0588, timezone: "Africa/Algiers"},
    {id: "oran", nameAr: "وهران", lat: 35.6971, lon: -0.6308, timezone: "Africa/Algiers"},
    {id: "constantine", nameAr: "قسنطينة", lat: 36.365, lon: 6.6147, timezone: "Africa/Algiers"},
    {id: "annaba", nameAr: "عنابة", lat: 36.9, lon: 7.7667, timezone: "Africa/Algiers"},
    {id: "setif", nameAr: "سطيف", lat: 36.1911, lon: 5.4137, timezone: "Africa/Algiers"},
    {id: "ouargla", nameAr: "ورقلة", lat: 31.9527, lon: 5.3335, timezone: "Africa/Algiers"},
]);

export function requestCurrentLocation(options = {}) {
    const timeoutMs = options.timeoutMs ?? 10000;
    const maximumAgeMs = options.maximumAgeMs ?? 300000;

    if (typeof navigator === "undefined" || !navigator.geolocation) {
        return Promise.reject(createAppError(ERROR_TYPES.LOCATION_UNAVAILABLE, "المتصفح لا يدعم تحديد الموقع."));
    }

    return new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const {latitude, longitude} = pos.coords || {};
                if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
                    reject(createAppError(ERROR_TYPES.LOCATION_UNAVAILABLE));
                    return;
                }
                resolve({
                    lat: latitude,
                    lon: longitude,
                    source: "geolocation",
                    timestamp: Date.now(),
                });
            },
            (err) => {
                if (err && err.code === err.PERMISSION_DENIED) {
                    reject(createAppError(ERROR_TYPES.LOCATION_DENIED));
                } else if (err && err.code === err.TIMEOUT) {
                    reject(createAppError(ERROR_TYPES.LOCATION_TIMEOUT));
                } else {
                    reject(createAppError(ERROR_TYPES.LOCATION_UNAVAILABLE));
                }
            },
            {
                enableHighAccuracy: false,
                timeout: timeoutMs,
                maximumAge: maximumAgeMs,
            }
        );
    });
}

export function selectManualCity(cityId) {
    const city = PRESET_ALGERIA_CITIES.find((c) => c.id === cityId);
    if (!city) {
        throw createAppError(ERROR_TYPES.LOCATION_UNAVAILABLE, "المدينة المختارة غير معروفة.");
    }
    return {
        lat: city.lat,
        lon: city.lon,
        cityNameAr: city.nameAr,
        timezone: city.timezone,
        source: "manual",
        timestamp: Date.now(),
    };
}

export function openManualCityFallback(onSelect) {
    if (typeof document === "undefined") return;
    const existing = document.getElementById("woi-manual-city-picker");
    if (existing) existing.remove();

    const wrapper = document.createElement("div");
    wrapper.id = "woi-manual-city-picker";
    wrapper.style.cssText = "margin-top:8px;display:flex;gap:6px;align-items:center;font-family:inherit;";

    const select = document.createElement("select");
    select.setAttribute("aria-label", "اختر المدينة");
    PRESET_ALGERIA_CITIES.forEach((city) => {
        const opt = document.createElement("option");
        opt.value = city.id;
        opt.textContent = city.nameAr;
        select.appendChild(opt);
    });

    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "تأكيد المدينة";

    btn.addEventListener("click", () => {
        const locationData = selectManualCity(select.value);
        wrapper.remove();
        if (typeof onSelect === "function") onSelect(locationData);
    });

    wrapper.append(select, btn);
    const anchor = document.getElementById("prayer-time");
    if (anchor && anchor.parentNode) {
        anchor.parentNode.insertBefore(wrapper, anchor.nextSibling);
    }
}

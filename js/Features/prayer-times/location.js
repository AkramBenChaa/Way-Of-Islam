import {createAppError, ERROR_TYPES} from "./error-handler.js";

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

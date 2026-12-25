export const ERROR_TYPES = Object.freeze({
    LOCATION_DENIED: "LOCATION_DENIED",
    LOCATION_UNAVAILABLE: "LOCATION_UNAVAILABLE",
    LOCATION_TIMEOUT: "LOCATION_TIMEOUT",
    API_FAILURE: "API_FAILURE",
    INVALID_DATA: "INVALID_DATA",
    GENERAL: "GENERAL",
});

const ARABIC_MESSAGES = Object.freeze({
    [ERROR_TYPES.LOCATION_DENIED]: "تم رفض إذن الموقع. فعّل إذن الموقع في المتصفح ثم أعد المحاولة.",
    [ERROR_TYPES.LOCATION_UNAVAILABLE]: "تعذّر تحديد الموقع الجغرافي حاليًا. أعد المحاولة لاحقًا.",
    [ERROR_TYPES.LOCATION_TIMEOUT]: "انتهت مهلة تحديد الموقع. أعد المحاولة.",
    [ERROR_TYPES.API_FAILURE]: "تعذّر جلب مواقيت الصلاة من المزوّدات حاليًا.",
    [ERROR_TYPES.INVALID_DATA]: "وردت بيانات مواقيت غير صالحة ولم يتم اعتمادها.",
    [ERROR_TYPES.GENERAL]: "حدث خطأ غير متوقع أثناء تحديث مواقيت الصلاة.",
});

export function createAppError(type, message, details = null) {
    const error = new Error(message || ARABIC_MESSAGES[type] || ARABIC_MESSAGES[ERROR_TYPES.GENERAL]);
    error.type = type;
    error.details = details;
    return error;
}

export function getArabicErrorMessage(error) {
    if (error && error.type && ARABIC_MESSAGES[error.type]) {
        return error.arabicMessage || ARABIC_MESSAGES[error.type];
    }
    return ARABIC_MESSAGES[ERROR_TYPES.GENERAL];
}

export function renderError(error, domRefs = {}) {
    const container = domRefs.container || document.getElementById("prayer-time");
    const nextPrayerEl = domRefs.nextPrayer || document.getElementById("next-prayer");
    const timeLeftEl = domRefs.timeLeft || document.getElementById("time-left");

    const message = getArabicErrorMessage(error);
    if (nextPrayerEl) {
        nextPrayerEl.textContent = "تنبيه";
    }
    if (timeLeftEl) {
        timeLeftEl.textContent = "--:--:--";
    }
    if (container) {
        container.setAttribute("title", message);
        container.dataset.prayerError = error?.type || ERROR_TYPES.GENERAL;
    }
    return message;
}

export const PRAYER_SEQUENCE = Object.freeze([
    {key: "Fajr", nameAr: "الفجر"},
    {key: "Sunrise", nameAr: "الشروق"},
    {key: "Dhuhr", nameAr: "الظهر"},
    {key: "Asr", nameAr: "العصر"},
    {key: "Maghrib", nameAr: "المغرب"},
    {key: "Isha", nameAr: "العشاء"},
]);

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function getNextPrayer(schedule, nowMs = Date.now()) {
    if (!schedule || !schedule.prayers) {
        return null;
    }

    for (const prayer of PRAYER_SEQUENCE) {
        const ts = schedule.prayers[prayer.key];
        if (Number.isFinite(ts) && ts > nowMs) {
            return {
                key: prayer.key,
                nameAr: prayer.nameAr,
                targetTimestamp: ts,
                isNextDay: false,
            };
        }
    }

    const nextFajrBase = schedule.prayers.Fajr;
    if (!Number.isFinite(nextFajrBase)) return null;

    return {
        key: "Fajr",
        nameAr: "الفجر",
        targetTimestamp: nextFajrBase + MS_PER_DAY,
        isNextDay: true,
    };
}

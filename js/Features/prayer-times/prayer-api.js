import {createAppError, ERROR_TYPES} from "./error-handler.js";

const CACHE_PREFIX = "woi_prayer_cache_v1_";
const PRAYER_KEYS = ["Fajr", "Sunrise", "Dhuhr", "Asr", "Maghrib", "Isha"];

function formatDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function roundCoord(value) {
    return Number(value).toFixed(2);
}

function parseTimeToTimestamp(dateKey, rawTime) {
    if (typeof rawTime !== "string") return null;
    const match = rawTime.match(/(\d{1,2}):(\d{2})/);
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;

    const [year, month, day] = dateKey.split("-").map(Number);
    return new Date(year, month - 1, day, hours, minutes, 0, 0).getTime();
}

export function normalizeTimings(rawTimings, meta = {}) {
    if (!rawTimings || typeof rawTimings !== "object") {
        throw createAppError(ERROR_TYPES.INVALID_DATA);
    }
    const dateKey = meta.dateKey || formatDateKey();
    const prayers = {};

    for (const key of PRAYER_KEYS) {
        const ts = parseTimeToTimestamp(dateKey, rawTimings[key]);
        if (!Number.isFinite(ts)) {
            throw createAppError(ERROR_TYPES.INVALID_DATA, `وقت غير صالح لـ ${key}`);
        }
        prayers[key] = ts;
    }

    return {
        dateKey,
        method: meta.method ?? 19,
        school: meta.school ?? 0,
        provider: meta.provider || "unknown",
        timezone: meta.timezone || "Africa/Algiers",
        cachedAt: Date.now(),
        prayers,
    };
}

function buildCacheKey({lat, lon, dateKey, method, school}) {
    return `${CACHE_PREFIX}${roundCoord(lat)}_${roundCoord(lon)}_${dateKey}_m${method}_s${school}`;
}

export function readCachedPrayers(params, storage = globalThis.localStorage) {
    if (!storage) return null;
    const key = buildCacheKey(params);
    try {
        const raw = storage.getItem(key);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed?.dateKey !== params.dateKey || !parsed?.prayers) return null;
        for (const k of PRAYER_KEYS) {
            if (!Number.isFinite(parsed.prayers[k])) return null;
        }
        return parsed;
    } catch {
        return null;
    }
}

export function writeCachedPrayers(params, data, storage = globalThis.localStorage) {
    if (!storage) return;
    const key = buildCacheKey(params);
    try {
        storage.setItem(key, JSON.stringify(data));
    } catch {
        // تجاهل أخطاء امتلاء التخزين
    }
}

async function fetchWithTimeout(url, timeoutMs, fetchImpl) {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
        const res = await fetchImpl(url, controller ? {signal: controller.signal} : undefined);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return await res.json();
    } finally {
        if (timer) clearTimeout(timer);
    }
}

export async function fetchPrayerTimes(
    {lat, lon, date = new Date(), method = 19, school = 0, timeoutMs = 8000},
    deps = {}
) {
    const dateKey = formatDateKey(date);
    const params = {lat, lon, dateKey, method, school};
    const storage = deps.storage ?? globalThis.localStorage;
    const fetchImpl = deps.fetchImpl ?? globalThis.fetch;

    const cached = readCachedPrayers(params, storage);
    if (cached) return cached;

    if (typeof fetchImpl !== "function") {
        throw createAppError(ERROR_TYPES.API_FAILURE);
    }

    const [dd, mm, yyyy] = [
        String(date.getDate()).padStart(2, "0"),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getFullYear()),
    ];

    const primaryUrl =
        deps.primaryUrl ||
        `https://api.aladhan.com/v1/timings/${dd}-${mm}-${yyyy}?latitude=${encodeURIComponent(
            lat
        )}&longitude=${encodeURIComponent(lon)}&method=${method}&school=${school}`;

    const secondaryUrl =
        deps.secondaryUrl ||
        `https://api.aladhan.com/v1/timingsByCity/${dd}-${mm}-${yyyy}?city=Algiers&country=Algeria&method=${method}&school=${school}`;

    const providers = [
        {name: "aladhan-coords", url: primaryUrl},
        {name: "aladhan-fallback", url: secondaryUrl},
    ];

    let lastError = null;
    for (const provider of providers) {
        try {
            const payload = await fetchWithTimeout(provider.url, timeoutMs, fetchImpl);
            const normalized = normalizeTimings(payload?.data?.timings, {
                dateKey,
                method,
                school,
                provider: provider.name,
                timezone: payload?.data?.meta?.timezone || "Africa/Algiers",
            });
            writeCachedPrayers(params, normalized, storage);
            return normalized;
        } catch (err) {
            lastError = err;
        }
    }

    throw createAppError(ERROR_TYPES.API_FAILURE, undefined, lastError);
}

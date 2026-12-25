// المصدر الوحيد لقائمة الأذان: أي أذان جديد يضاف هنا وفي <select> فقط
export const ADHAN_SOURCES = Object.freeze({
    makkah: "../../../assets/audio/458028.mp3",
    madinah: "../../../assets/audio/54944191e2e2.mp3",
    aqsa: "../../../assets/audio/349248.mp3",
    none: "",
});

const STORAGE_KEY = "woi-adhan";
const DEFAULT_ADHAN = "makkah";

export function getAdhanSrc(id) {
    return ADHAN_SOURCES[id] ?? "";
}

export function getSavedAdhan() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return Object.hasOwn(ADHAN_SOURCES, saved) ? saved : DEFAULT_ADHAN;
    } catch {
        // التخزين قد يكون محظورا (بعض أوضاع التصفح الخاص)
        return DEFAULT_ADHAN;
    }
}

export function saveAdhan(id) {
    try {
        localStorage.setItem(STORAGE_KEY, id);
        return true;
    } catch {
        return false;
    }
}

// نظام التذكير العشوائي - Way Of Islam | طريق الإسلام

// المسار محسوب من موقع هذا الملف، فلا يتأثر بمكان صفحة HTML
const DATA_URL = new URL("../../../data/content.json", import.meta.url);

// أنواع المحتوى المقبولة والاسم العربي لكل منها
const TYPE_LABELS = {
    ayah: "آية قرآنية",
    hadith: "حديث نبوي",
    dhikr: "ذكر",
};

function isNonEmptyString(value) {
    return typeof value === "string" && value.trim() !== "";
}

function isValidItem(item) {
    return (
        Boolean(item) &&
        Object.hasOwn(TYPE_LABELS, item.type) &&
        isNonEmptyString(item.text) &&
        isNonEmptyString(item.source)
    );
}

// جلب البيانات مع استبعاد العناصر غير الصالحة
async function loadItems() {
    const response = await fetch(DATA_URL);

    if (!response.ok) {
        throw new Error(`تعذر تحميل الملف (HTTP ${response.status})`);
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
        throw new Error("يجب أن يحتوي ملف JSON على قائمة (Array)");
    }

    const validItems = data.filter(isValidItem);

    if (validItems.length === 0) {
        throw new Error("القائمة فارغة أو لا تحتوي على عناصر صالحة");
    }

    return validItems;
}

function getRandomItem(items) {
    const randomIndex = Math.floor(Math.random() * items.length);
    return items[randomIndex];
}

async function initDailyReminder() {
    const card = document.querySelector(".daily-reminder");

    // الصفحة لا تحتوي على البطاقة
    if (!card) return;

    const typeElement = card.querySelector(".daily-reminder-type");
    const textElement = card.querySelector(".daily-reminder-text");
    const sourceElement = card.querySelector(".daily-reminder-source");
    const button = card.querySelector(".daily-reminder-button");

    if (!typeElement || !textElement || !sourceElement || !button) {
        console.error("التذكير العشوائي: أحد عناصر البطاقة غير موجود");
        return;
    }

    try {
        const items = await loadItems();

        const showRandomItem = () => {
            const item = getRandomItem(items);

            typeElement.textContent = TYPE_LABELS[item.type];
            textElement.textContent = item.text;
            sourceElement.textContent = item.source;
        };

        button.addEventListener("click", showRandomItem);
        showRandomItem();
    } catch (error) {
        // يبقى المحتوى الافتراضي المكتوب في HTML، ويُعطل الزر فقط
        button.disabled = true;
        console.error("التذكير العشوائي:", error);
    }
}

initDailyReminder();

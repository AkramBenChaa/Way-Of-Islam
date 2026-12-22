// اختيار الأذان وحفظه وتطبيقه
import {getAdhanSrc, getSavedAdhan, saveAdhan} from "./adhan-config.js";
import {AdhanPreview} from "./adhan-preview.js";

const IDS = ["settings-menu", "adhan-select", "preview-adhan", "save-adhan", "adhan-status"];

export function initAdhanSelector({onApply} = {}) {
    onApply?.(getAdhanSrc(getSavedAdhan())); // طبق الاختيار المحفوظ فورا
    if (bind(onApply)) return;

    // الهيدر يحقن لاحقا بواسطة header.js، فننتظر ظهور العناصر
    const observer = new MutationObserver(() => {
        if (bind(onApply)) observer.disconnect();
    });
    observer.observe(document.body, {childList: true, subtree: true});
}

function bind(onApply) {
    const [menu, select, previewButton, saveButton, status] = IDS.map((id) => document.getElementById(id));
    if (!menu || !select || !previewButton || !saveButton || !status) return false;

    const preview = new AdhanPreview({
        button: previewButton,
        onError: () => (status.textContent = "تعذر تشغيل الملف الصوتي"),
    });

    let savedId = getSavedAdhan();
    select.value = savedId;

    const refresh = () => {
        previewButton.disabled = !getAdhanSrc(select.value);
        saveButton.disabled = select.value === savedId;
    };

    select.addEventListener("change", () => {
        preview.stop();
        status.textContent = select.value === savedId ? "" : "لم يتم حفظ الاختيار بعد";
        refresh();
    });

    previewButton.addEventListener("click", () => {
        preview.toggle(getAdhanSrc(select.value));
    });

    saveButton.addEventListener("click", () => {
        preview.stop();
        savedId = select.value;
        const stored = saveAdhan(savedId);
        onApply?.(getAdhanSrc(savedId));
        status.textContent = stored ? "تم الحفظ والتطبيق ✓" : "تم التطبيق لهذه الزيارة فقط (المتصفح يمنع الحفظ)";
        refresh();
    });

    // إيقاف التجربة عند إغلاق القائمة
    new MutationObserver(() => {
        if (menu.hidden) preview.stop();
    }).observe(menu, {attributes: true, attributeFilter: ["hidden"]});

    // إيقاف التجربة عند دخول وقت الصلاة حتى لا يتداخل الصوتان
    document.addEventListener("woi:prayer-time", () => preview.stop());

    refresh();
    return true;
}

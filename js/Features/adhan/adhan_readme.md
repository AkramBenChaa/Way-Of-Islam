# ميزة إعدادات الأذان (`adhan`)

توثيق تقني لميزة اختيار صوت الأذان، تجربته (معاينته)، حفظه في المتصفح، وتطبيقه على عدّاد مواقيت الصلاة دون تداخل بين الأصوات.

المسار داخل المشروع:
```text
js/Features/adhan/
├── adhan-config.js     # قائمة أصوات الأذان والتعامل مع localStorage
├── adhan-preview.js    # مشغل صوت مستقل لمعاينة الأذان
└── adhan-selector.js   # ربط واجهة الإعدادات بالحفظ والتطبيق والحدث woi:prayer-time
```

---

## تدفق العمل (Architecture Flow)

```mermaid
flowchart TD
    A["initAdhanSelector({ onApply })"] --> B["تطبيق الاختيار المحفوظ فورًا عبر onApply"]
    A --> C{"هل عناصر DOM جاهزة؟"}
    C -- "لا (انتظار Header.html)" --> D["MutationObserver يراقب body"]
    D --> C
    C -- "نعم" --> E["إنشاء AdhanPreview وربط الأحداث"]
    E --> F["تغيير <select>"]
    F --> G["إيقاف المعاينة + إظهار: لم يتم حفظ الاختيار بعد"]
    E --> H["زر تجربة الأذان"]
    H --> I["preview.toggle(src) — preload='none'"]
    E --> J["زر الحفظ"]
    J --> K["إيقاف المعاينة + saveAdhan() + onApply(src)"]
    L["إغلاق قائمة #settings-menu (hidden)"] --> M["preview.stop()"]
    N["دخول وقت الصلاة (حدث woi:prayer-time)"] --> M
```

---

## متطلبات DOM والاعتمادات

تتوقع الميزة وجود العناصر التالية في الصفحة (تُحقن عبر `header.js` من `Header.html`):

| المعرّف (`id`) | الدور |
| :--- | :--- |
| `#settings-menu` | حاوية قائمة الإعدادات؛ يُراقب تغيّر السمة `hidden` فيها لإيقاف التجربة عند إغلاق القائمة. |
| `#adhan-select` | قائمة `<select>` التي تحتوي على خيارات الأذان (مطابقة لمفاتيح `ADHAN_SOURCES`). |
| `#preview-adhan` | زر تشغيل وإيقاف تجربة الأذان (`aria-pressed`). |
| `#save-adhan` | زر حفظ وتطبيق الاختيار الحالي. |
| `#adhan-status` | عنصر نصي لعرض حالة الحفظ أو رسائل الخطأ. |

**الربط مع ميزة `prayer-times`:**
- تستقبل `initAdhanSelector({ onApply })` دالة callback تُمرَّر عادةً إلى `prayerController.setAdhanSource(src)`.
- تستمع إلى الحدث المخصص `woi:prayer-time` الذي يطلقه `countdown.js` لإيقاف تجربة الأذان تلقائيًا فور دخول وقت الصلاة.

---

## شرح الوحدات (Modules)

### 1. `adhan-config.js`
المصدر الوحيد (Single Source of Truth) لأسماء ومسارات أصوات الأذان وإدارة الحفظ المحلي.

- **`ADHAN_SOURCES` (كائن مجمّد `Object.freeze`):**
  | المفتاح (`id`) | المسار |
  | :--- | :--- |
  | `makkah` | `/assets/audio/349248.mp3` |
  | `madinah` | `/assets/audio/456572.mp3` |
  | `aqsa` | `/assets/audio/54944191e2e2.mp3` |
  | `none` | `""` (بدون أذان) |
- **الثوابت:**
  - `STORAGE_KEY = "woi-adhan"`
  - `DEFAULT_ADHAN = "makkah"`
- **الدوال:**
  - `getAdhanSrc(id)`: يرجع مسار الملف الصوتي أو `""` إذا كان المعرّف غير موجود.
  - `getSavedAdhan()`: يقرأ من `localStorage` ويتحقق من صلاحية المفتاح عبر `Object.hasOwn(ADHAN_SOURCES, saved)`. يعود إلى `"makkah"` إذا لم يوجد حفظ مسبق أو كان التخزين محظورًا (مثل بعض أوضاع التصفح الخاص).
  - `saveAdhan(id)`: يحفظ الاختيار في `localStorage` ويعيد `true` عند النجاح أو `false` عند الفشل.

### 2. `adhan-preview.js`
الكلاس `AdhanPreview` — مشغل صوت مستقل تمامًا عن صوت العد التنازلي.

- **التهيئة:** `new AdhanPreview({ button, onError })`
  - يضبط `audio.preload = "none"` لتفادي تحميل ملفات الصوت إلا عند طلب المستخدم.
  - يستمع إلى حدث `ended` لإرجاع الزر والحالة تلقائيًا إلى وضع التوقف.
- **الدوال:**
  - `async toggle(src)`: يبدّل بين التشغيل والإيقاف. يتجاهل خطأ `AbortError` (لأنه ناتج عن إيقاف التشغيل قبل بدئه)، وعند أي خطأ آخر يوقف المشغل ويستدعي `onError(err)`.
  - `stop()`: يوقف الصوت ويعيد `currentTime = 0` إن كان الصوت قد بدأ التحميل (`readyState > 0`)، ثم يعيد رسم الزر.
  - `render()`: يحدّث نص الزر (`■ إيقاف التجربة` أو `▶ تجربة الأذان`) مع ضبط `aria-hidden="true"` للأيقونة و`aria-pressed` للزر لدعم إمكانية الوصول (Accessibility).

### 3. `adhan-selector.js`
المنسّق الذي يربط عناصر واجهة الإعدادات بـ `adhan-config.js` و`adhan-preview.js`.

- **`initAdhanSelector({ onApply })`:**
  1. يستدعي `onApply` فورًا بالاختيار المحفوظ حتى لا ينتظر العداد تحميل الهيدر.
  2. يحاول ربط العناصر عبر `bind(onApply)`؛ وإن لم تظهر بعد في DOM ينتظرها عبر `MutationObserver` على `document.body` ثم يفصل المراقب.
- **سلوك التفاعل (`bind`):**
  - `refresh()`: يعطّل زر التجربة عند اختيار «بدون أذان»، ويعطّل زر الحفظ إذا لم يتغيّر الاختيار عن القيمة المحفوظة.
  - `change` على `#adhan-select`: يوقف التجربة الجارية ويعرض `"لم يتم حفظ الاختيار بعد"` عند التغيير.
  - `click` على `#preview-adhan`: يستدعي `preview.toggle(getAdhanSrc(select.value))`.
  - `click` على `#save-adhan`: يوقف التجربة، يحفظ الاختيار، يستدعي `onApply(src)`، ويعرض:
    - `"تم الحفظ والتطبيق ✓"` عند نجاح الحفظ في `localStorage`.
    - `"تم التطبيق لهذه الزيارة فقط (المتصفح يمنع الحفظ)"` إذا رفض المتصفح الكتابة في التخزين.
  - **مراقبتا الإيقاف التلقائي:**
    - `MutationObserver` على السمة `hidden` في `#settings-menu` لإيقاف التجربة عند إغلاق القائمة.
    - مستمع `document.addEventListener("woi:prayer-time", ...)` لإيقاف التجربة عند دخول وقت الصلاة ومنع تداخل الصوتين.

---

## مثال استخدام وربط مع `PrayerController`

```javascript
import { PrayerController } from "./js/Features/prayer-times/prayer-controller.js";
import { initAdhanSelector } from "./js/Features/adhan/adhan-selector.js";

const prayerController = new PrayerController({
    method: 19,
    school: 0,
});

initAdhanSelector({
    onApply: (src) => prayerController.setAdhanSource(src),
});

prayerController.init();
```

---

## ملاحظات مهمة للتطوير

1. **إضافة صوت أذان جديد:** أضف المفتاح والمسار في `ADHAN_SOURCES` داخل `adhan-config.js`، ثم أضف `<option value="new-key">` بنفس المفتاح داخل `#adhan-select` في `Header.html`.
2. **استخدام المسار المطلق:** المسارات في `ADHAN_SOURCES` تبدأ بـ `/` (مثل `/assets/audio/349248.mp3`)، لذا يجب تقديم المشروع من خادم محلي أو استضافة يكون فيها مجلد `assets` في الجذر حتى تعمل الأصوات في جميع الصفحات الفرعية.
3. **إدارة الحماية في المتصفح:** إذا كان `localStorage` محظورًا، تستمر الميزة بالعمل بسلاسة باستخدام الأذان الافتراضي `"makkah"` وتطبق أي تغيير خلال الجلسة الحالية فقط.
4. **الملفات الصوتية الإضافية:** يحتوي `assets/audio/` على ملفين غير مُسجلين بعد في `ADHAN_SOURCES` (`458028.mp3` و`3b44ab2cf844.mp3`)؛ يمكن إضافتهما بنفس الطريقة إذا رغبت.

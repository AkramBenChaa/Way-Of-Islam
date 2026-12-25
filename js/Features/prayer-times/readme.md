# ميزة مواقيت الصلاة (`prayer-times`)

توثيق تقني لميزة جلب مواقيت الصلاة، تحديد الصلاة القادمة، تشغيل العد التنازلي، وإطلاق تنبيه الأذان داخل المشروع.

المسار داخل المشروع:
```text
js/Features/prayer-times/
├── prayer-controller.js   # المنسّق الرئيسي (Controller)
├── location.js            # تحديد الموقع الجغرافي والبديل اليدوي
├── prayer-api.js          # جلب البيانات من Aladhan API والتخزين المؤقت
├── prayer-scheduler.js    # حساب الصلاة القادمة
├── countdown.js           # العد التنازلي وتشغيل الأذان والتنبيهات
└── error-handler.js       # تصنيف الأخطاء وعرض الرسائل بالعربية
```

---

## تدفق العمل (Architecture Flow)

```mermaid
flowchart TD
    A["تهيئة PrayerController.init()"] --> B{"هل عناصر DOM جاهزة؟"}
    B -- "لا (انتظار Header.html)" --> C["MutationObserver يراقب body"]
    C --> B
    B -- "نعم" --> D["ربط DOM + إنشاء PrayerCountdown"]
    D --> E["onUserRequestPrayerTimes()"]
    E --> F["requestCurrentLocation()"]
    F -- "نجاح" --> G["fetchPrayerTimes()"]
    F -- "فشل / رفض الإذن" --> H["renderError() + openManualCityFallback()"]
    H --> G
    G --> I{"موجودة في localStorage؟"}
    I -- "نعم" --> J["normalize / return cache"]
    I -- "لا" --> K["API الأساسي: timings بالإحداثيات"]
    K -- "فشل" --> L["API الاحتياطي: timingsByCity (Algiers)"]
    K -- "نجاح" --> M["حفظ في localStorage"]
    L -- "نجاح" --> M
    M --> J
    J --> N["getNextPrayer()"]
    N --> O["countdown.start(targetTimestamp, nameAr)"]
    O --> P{"وصول العداد إلى 00:00:00"}
    P -- "التأخير ≤ دقيقتين" --> Q["إطلاق حدث woi:prayer-time + تشغيل الأذان + تنبيه Swal"]
    P --> R["onComplete → الانتقال للصلاة التالية أو تحديث جدول اليوم"]
```

---

## متطلبات DOM والاعتمادات

تتوقع الميزة وجود العناصر التالية في الصفحة (تُحقن عادة عبر `header.js` من `Header.html`):

| المعرّف (`id`) | الدور |
| :--- | :--- |
| `#prayer-time` | الحاوية الرئيسية؛ قابلة للنقر لإعادة طلب المواقيت، وتستقبل `title` و`data-prayer-error` عند الأخطاء. |
| `#next-prayer` | يعرض اسم الصلاة القادمة بالعربية (أو كلمة `"تنبيه"` عند الخطأ). |
| `#time-left` | يعرض العد التنازلي بصيغة `HH:MM:SS` (أو `"--:--:--"` عند الخطأ). |

**اعتمادات اختيارية:**
- `SweetAlert2` (`globalThis.Swal`): لعرض نافذة التنبيه مع زر `"إيقاف الأذان"`. في حال غيابه يستخدم الكود `globalThis.alert`.
- ميزة الأذان (`js/Features/adhan/`): ترتبط عبر الدالة `setAdhanSource(src)` والحدث المخصص `woi:prayer-time`.

---

## شرح الوحدات (Modules)

### 1. `prayer-controller.js`
المنسّق الرئيسي للميزة عبر الكلاس `PrayerController`.

- **الإعدادات (`constructor(config)`):**
  - `method` (الافتراضي: `19`): طريقة حساب المواقيت المعتمدة في Aladhan API.
  - `school` (الافتراضي: `0`): المذهب الفقهي لحساب العصر.
  - `audioSrc` (الافتراضي: `""`): مسار ملف الأذان.
  - `deps`: كائن اختياري لحقن التبعيات (`requestLocation`, `openFallback`, `fetchPrayerTimes`) لتسهيل الاختبارات.
- **الربط المتأخر بالـ DOM:** يستخدم `MutationObserver` لانتظار حقن `Header.html` دون أخطاء، ثم يفصل المراقب فور العثور على العناصر.
- **منع التكرار:** المتغير `isRequesting` يمنع تنفيذ عدة طلبات متزامنة عند النقر المتكرر.
- **مراقبة تغيّر اليوم:** `dayWatchInterval` يعمل كل `60000ms` (دقيقة) للتحقق من تغيّر `dateKey` وإعادة جلب مواقيت اليوم الجديد تلقائيًا.
- **الواجهات العامة:**
  - `init()`: بدء التهيئة.
  - `onUserRequestPrayerTimes()`: طلب الموقع وتحميل المواقيت.
  - `loadForLocation(location)`: جلب المواقيت لموقع محدد.
  - `setAdhanSource(src)`: تحديث صوت الأذان وتمريره للعداد فورًا.
  - `destroy()`: إيقاف المراقب، إزالة مستمع النقر، وإيقاف جميع المؤقتات والصوت.

### 2. `location.js`
مسؤول عن الحصول على الإحداثيات الجغرافية مع بديل يدوي.

- `PRESET_ALGERIA_CITIES`: قائمة ثابتة تضم 6 مدن جزائرية (`algiers`, `oran`, `constantine`, `annaba`, `setif`, `ouargla`) بإحداثياتها والمنطقة الزمنية `Africa/Algiers`.
- `requestCurrentLocation({ timeoutMs = 10000, maximumAgeMs = 300000 })`: يطلب الإحداثيات عبر `navigator.geolocation.getCurrentPosition` (`enableHighAccuracy: false`) ويرمي أخطاء مصنفة عند الرفض أو انتهاء المهلة أو عدم الدعم.
- `selectManualCity(cityId)`: يعيد بيانات المدينة المختارة مع `source: "manual"`.
- `openManualCityFallback(onSelect)`: يحقن عنصر `<div id="woi-manual-city-picker">` بعد `#prayer-time` يحتوي على `<select>` وزر `"تأكيد المدينة"`.

### 3. `prayer-api.js`
مسؤول عن جلب المواقيت من الإنترنت، توحيد صيغتها، وتخزينها محليًا.

- **مفتاح الكاش في `localStorage`:**
  ```text
  woi_prayer_cache_v1_<lat>_<lon>_<YYYY-MM-DD>_m<method>_s<school>
  ```
  حيث تُقرّب الإحداثيات إلى منزلتين عشريتين (`toFixed(2)`).
- **المفاتيح المدعومة (`PRAYER_KEYS`):** `Fajr`, `Sunrise`, `Dhuhr`, `Asr`, `Maghrib`, `Isha`.
- **`normalizeTimings(rawTimings, meta)`:** يحوّل النصوص (`HH:MM`) إلى طوابع زمنية رقمية بالمللي ثانية (Timestamps) ويرمي `INVALID_DATA` عند أي وقت غير صالح.
- **`fetchPrayerTimes(options, deps)`:**
  1. يقرأ من `localStorage` أولًا.
  2. عند غياب الكاش، يطلب من المزوّد الأساسي (`aladhan-coords`) بمهلة `8000ms` عبر `AbortController`:
     `https://api.aladhan.com/v1/timings/{DD-MM-YYYY}?latitude=...&longitude=...&method=...&school=...`
  3. عند فشل الأساسي، يجرب المزوّد الاحتياطي (`aladhan-fallback`):
     `https://api.aladhan.com/v1/timingsByCity/{DD-MM-YYYY}?city=Algiers&country=Algeria&method=...&school=...`
  4. يحفظ النتيجة الصالحة في `localStorage` ثم يرجعها.

### 4. `prayer-scheduler.js`
وحدة حسابية خالصة (Pure Function) بدون اعتماديات على DOM.

- `PRAYER_SEQUENCE`: الترتيب الزمني مع الأسماء العربية (`الفجر`, `الشروق`, `الظهر`, `العصر`, `المغرب`, `العشاء`).
- `getNextPrayer(schedule, nowMs)`: يعيد أول صلاة توقيتها أكبر من `nowMs`. إذا مضت جميع مواقيت اليوم (بعد العشاء)، يعيد صلاة الفجر لليوم التالي (`Fajr + 86400000ms`) مع `isNextDay: true`.

### 5. `countdown.js`
إدارة العد التنازلي وتشغيل صوت الأذان عبر الكلاس `PrayerCountdown`.

- `formatDurationHHMMSS(remainingMs)`: يحوّل المللي ثانية إلى صيغة `HH:MM:SS`.
- `MAX_LATE_MS = 2 * 60 * 1000` (دقيقتان): يمنع تشغيل الأذان إذا تأخر المؤقت أكثر من دقيقتين (مثل استيقاظ الجهاز من وضع السكون)، مع السماح بالتأخير البسيط الناتج عن إبطاء المتصفح للتبويبات الخلفية.
- **مراقبة رؤية التبويب:** يستمع إلى `visibilitychange` لاستدعاء `tick()` فور عودة المستخدم للتبويب.
- **عند بلوغ الصفر:**
  1. يوقف `setInterval` فقط (ولا يوقف الصوت عند استدعاء `start()` للصلاة التالية).
  2. يبث الحدث `woi:prayer-time` على `document` لإيقاف معاينة الأذان إن كانت تعمل.
  3. يشغّل `audioSrc` (ويتجاهل أخطاء التشغيل التلقائي إن منعها المتصفح).
  4. يعرض تنبيه `Swal.fire` مع زر `"إيقاف الأذان"` (أو `"حسنًا"` عند اختيار بدون أذان)، وإغلاق النافذة يوقف صوت هذه الصلاة فقط.
  5. يستدعي `onComplete()` للانتقال للصلاة التالية.

### 6. `error-handler.js`
إدارة الأخطاء الموحدة وعرضها بالعربية.

| الرمز (`ERROR_TYPES`) | الرسالة المعروضة |
| :--- | :--- |
| `LOCATION_DENIED` | تم رفض إذن الموقع. فعّل الموقع أو اختر مدينتك يدويًا. |
| `LOCATION_UNAVAILABLE` | تعذّر تحديد الموقع الجغرافي حاليًا. جرّب اختيار المدينة يدويًا. |
| `LOCATION_TIMEOUT` | انتهت مهلة تحديد الموقع. أعد المحاولة أو اختر مدينتك يدويًا. |
| `API_FAILURE` | تعذّر جلب مواقيت الصلاة من المزوّدات حاليًا. |
| `INVALID_DATA` | وردت بيانات مواقيت غير صالحة ولم يتم اعتمادها. |
| `GENERAL` | حدث خطأ غير متوقع أثناء تحديث مواقيت الصلاة. |

---

## مثال استخدام (Quick Start)

```javascript
import { PrayerController } from "./js/Features/prayer-times/prayer-controller.js";

const prayerController = new PrayerController({
    method: 19,
    school: 0,
    audioSrc: "./assets/audio/349248.mp3",
});

prayerController.init();

// لتغيير صوت الأذان لاحقًا من إعدادات الهيدر:
// prayerController.setAdhanSource("./assets/audio/456572.mp3");
// أو إيقافه ("بدون أذان"):
// prayerController.setAdhanSource("");
```

---

## ملاحظات مهمة للتطوير والاختبار

1. **الربط مع `adhan-preview.js`:** يجب أن يستمع ملف معاينة الأذان للحدث التالي لإيقاف المعاينة فور دخول وقت الصلاة:
   ```javascript
   document.addEventListener("woi:prayer-time", () => {
       // إيقاف صوت المعاينة
   });
   ```
2. **حقن التبعيات في الاختبارات:** يقبل كل من `PrayerController` و`fetchPrayerTimes` و`PrayerCountdown` كائنات بديلة (`deps`, `storage`, `fetchImpl`, `swalFn`, `audioFactory`)، مما يتيح كتابة اختبارات وحدة دون الاعتماد على الشبكة أو `localStorage` أو الصوت الحقيقي.
3. **إضافة مدن جديدة:** أضف كائنًا جديدًا إلى `PRESET_ALGERIA_CITIES` في `location.js` يضم `id`, `nameAr`, `lat`, `lon`, `timezone`.
4. **المزوّد الاحتياطي:** `secondaryUrl` في `prayer-api.js` مضبوط حاليًا بشكل ثابت على `Algiers, Algeria` كحل أخير عند فشل الاتصال بالإحداثيات.
5. **الانتقال عند الصفر:** يضيف `handleCountdownComplete()` قيمة `+ 1000ms` إلى الوقت الحالي قبل حساب الصلاة التالية لتفادي إعادة اختيار نفس الصلاة عند نفس الثانية.

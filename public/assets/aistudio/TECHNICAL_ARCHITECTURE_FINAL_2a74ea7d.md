<div dir="rtl">

# TECHNICAL_ARCHITECTURE — موقع ولوحة تحكم «فندق القصر» (Hotel Palace)

| | |
|---|---|
| **إصدار الوثيقة** | 1.1 (نسخة تسليم للتنفيذ) |
| **مبنية على** | PRD v1.0 |
| **التاريخ** | 2026-12-09 |
| **الجمهور** | المهندس المنفّذ (Google AI Studio) + المراجع التقني |
| **القاعدة الحاكمة** | لا وظائف جديدة. أي قرار في PRD رأيتُه غير مناسب **لم أغيّره**؛ وُثّق في القسم 0 بانتظار موافقتك. |

> **كيف تُقرأ:** الأقسام 1–21 هي المواصفات التقنية المعتمدة للتنفيذ. كل قسم يوضح آلية العمل والملفات والعلاقات والمكتبات والمخاطر. الوسم ⚠R# يشير إلى قرار تقني موضح في القسم 0، والوسم ⚠C# يشير إلى معلومة ناقصة في PRD يجب عدم افتراضها.

---

## 0. الملخص التنفيذي ومراجعة قرارات PRD

### 0.1 الملخص

نظام **Serverless بالكامل**: تطبيق React واحد (SPA) يُخدَّم كملفات ثابتة، ويتحدث مباشرة مع Firestore وFirebase Auth وCloudinary. لا يوجد خادم، لذلك **Firestore Security Rules هي الـ Backend الفعلي** وكل ما في المتصفح يُعدّ غير موثوق. التطبيق مقسوم إلى حزمتين: **الموقع العام** (خفيف، بلا Auth SDK، يستخدم Firestore Lite) و**لوحة التحكم** (محمّلة كسولاً، Auth + Firestore الكامل). الواجهة لا تلمس Firebase مباشرة، بل عبر طبقة Repositories، فيبقى بديل Supabase المذكور في PRD ممكناً دون إعادة كتابة الواجهة.

### 0.2 مراجعة القرارات التقنية في PRD (بانتظار موافقتك)

لم يُغيَّر أي قرار. المعمارية أدناه تلتزم بـ PRD كما هو، والبدائل اختيارية.

| # | القرار في PRD | لماذا هو غير مناسب أو ناقص | الخطورة | البديل المقترح |
|---|---|---|:-:|---|
| **R1** | حماية النماذج بـ honeypot + «رسالة كل 5 دقائق من المتصفح» (§4.3) | الحد الزمني من المتصفح يتجاوزه أي سكربت يكتب مباشرة على Firestore REST. المجموعات `messages` و`reviews` و`bookingClicks` مفتوحة للكتابة العامة، فيمكن إغراقها (spam)، ومع حصة Spark (≈20 ألف كتابة/يوم) قد يتوقف الموقع كله. | عالية | **Firebase App Check** (reCAPTCHA v3/Enterprise) مع تفعيل Enforcement على Firestore. لا يحتاج خادماً. يبقى honeypot والحدود كطبقة ثانية. |
| **R2** | SEO لتطبيق SPA (§10): `hreflang` وOpen Graph وsitemap وJSON-LD | الزواحف الاجتماعية (واتساب، فيسبوك) لا تنفّذ JavaScript، فلن ترى OG الخاص بكل غرفة. `sitemap.xml` ثابت لا يعرف الغرف الديناميكية. بيانات الغرف في Firestore فلا تُمرَّر إلى HTML ثابت. | عالية (فندق يعتمد على الظهور) | **v1:** `index.html` يحمل meta وJSON-LD افتراضيين + تحديث وقت التشغيل بـ react-helmet-async + sitemap يُولَّد وقت البناء. **المرحلة 2:** Cloudflare Pages Function صغيرة (HTMLRewriter) تحقن meta لكل مسار. هي ليست «خادماً» بالمعنى الحالة، لكنها تخالف نص «لا خادم» فتحتاج موافقتك. |
| **R3** | رفع Cloudinary بـ preset **unsigned** من المتصفح | اسم الـ preset ظاهر في الحزمة، فيستطيع أي شخص الرفع إلى حسابك واستهلاك حصتك. لا يمكن حصره بـ Origin. | متوسطة | **مقبول في v1** مع قيود الـ preset (القسم 10) + مراقبة الاستهلاك. **بديل:** رفع موقّع عبر Pages Function (يتطلب موافقتك على نقطة خادمية). |
| **R4** | خطة Spark المجانية + «تغيير يظهر **فوراً**» (معيار القبول 1) | (أ) Spark تتوقف عند بلوغ الحصة (لا تحصيل تلقائي). (ب) «فوراً» يتعارض مع التخزين المؤقت الضروري لتوفير القراءات. (ج) النسخ الاحتياطي المُدار وPITR يتطلبان Blaze. | متوسطة | تعريف «فوراً» = **≤ دقيقتين على الموقع العام، وفوري في متصفح المحرر**. تنبيه استهلاك. نسخ احتياطي عبر سكربت محلي دوري (القسم 21). ويُنصح بـ Blaze مع حد ميزانية (Budget Alert) متى تيسّر. |
| **R5** | «إضافة مستخدم (إيميل + كلمة مرور)» من اللوحة، مع **عدم وجود Cloud Functions** | إنشاء مستخدم بالـ Client SDK يسجّل دخول المستخدم الجديد ويُخرج المدير. وتعطيل الحساب ممكن في `users.active` فقط، أما حساب Auth فيبقى. | متوسطة | **مقبول بحل بديل داخلي:** نسخة Firebase ثانوية (secondary app) للإنشاء (القسم 7). البديل الأنظف هو Cloud Functions (يتطلب Blaze). |
| **R6** | الاعتماد على `get()` على مستند `users` داخل كل قاعدة | كل طلب يستهلك قراءة إضافية من الحصة ويزيد زمن الاستجابة قليلاً. | منخفضة–متوسطة | **مقبول** (لا بديل دون Custom Claims، وهي تحتاج Admin SDK). فائدته: إلغاء الصلاحية فوري. تُقلَّل التكلفة بقراءة المستند مرة واحدة لكل قاعدة. |
| **R7** | `logActivity()` من العميل | سجل المراجعة يكتبه المتصفح، فقد يفشل بعد نجاح العملية، وقد يُزوَّر `userName`. | منخفضة–متوسطة | تنفيذ العملية والسجل في **writeBatch واحد** + قاعدة تتحقق من `userName` مقابل `users/{uid}` واختيارياً `getAfter()`. |
| **R8** | `slug` للغرفة دون تحديد التفرّد | Firestore لا يملك قيد تفرّد؛ تكرار الـ slug يكسر الروابط وتغييره بعد النشر يكسر SEO. | منخفضة | `slug` يُولَّد عند الإنشاء ويُفحص تفرّده باستعلام، ثم **يصبح غير قابل للتعديل** (تفرضه القواعد). |
| **R9** | تسجيل الدخول بإيميل/كلمة مرور فقط للمدير | لا توجد مصادقة ثنائية (تتطلب Identity Platform المدفوع). | منخفضة–متوسطة | سياسة كلمات مرور قوية + Email enumeration protection + تقييد مفتاح API بالـ Referrers + عدد مديرين محدود. |
| **R10** | الاعتماد على Firebase وCloudinary وCloudflare من موقع في القامشلي | قد تتغير إتاحة خدمات Google للمطورين والزوار في سوريا بتغيّر العقوبات. لا أستطيع الجزم بحالتها وقت التنفيذ. | **تشغيلية** | تحقق قبل البدء من الوصول إلى Firebase Console وAuth وFirestore والصور من شبكة محلية، وجرّب الموقع من داخل سوريا. بديل Supabase الموجود في PRD يبقى خطة طوارئ (لذلك طبقة Repositories). |

### 0.3 فجوات وتناقضات في PRD (تحتاج حسمك)

| # | الفجوة | الاقتراح (لم يُطبَّق بعد) |
|---|---|---|
| **C1** | صفحة «المعرض» تذكر «تصنيف اختياري» لكن مجموعة `gallery` لا تحتوي حقل تصنيف | إضافة `category: {ar,en} \| null` اختياري، أو حذف التصنيف من الصفحة. |
| **C2** | «رابط الخريطة الافتراضي» و Plus Code `26WG+7VX` معرّفان في PRD، لكن «لا بيانات فندق بالكود» | القيمة الافتراضية تعمل كـ **قيمة ابتدائية في نموذج الإعدادات** عند غياب `settings/hotel`، لا كثابت يُعرض للزوار. وإضافة حقل اختياري `plusCode` في settings أو عدم عرضه. |
| **C3** | حقول `pages/home` و`pages/about` غير محددة | اقتراح: `home{heroTitle, heroSubtitle, aboutTitle, aboutText, aboutImage}` و`about{title, body, images[]}` كلها `{ar,en}` حيث ينطبق. |
| **C4** | مفاتيح `social{}` غير محددة | اقتراح: `facebook, instagram, x, youtube, tiktok` كلها اختيارية (رابط https فقط). |
| **C5** | أنواع `nearby.distance` و`rooms.beds` غير محددة | `nearby.distance`: نص ثنائي اللغة `{ar,en}` (مثل «500 م»). `rooms.beds`: `{ar,en}` نصي. |
| **C6** | لوحة «الملخص» تعرض 3 مؤشرات لكن لكل دور صلاحيات مختلفة | كل دور يرى فقط المؤشرات المسموحة له (وإلا ظهرت أخطاء permission-denied). مفصّل في القسم 8. |
| **C7** | `lat/lng` مطلوبان للخريطة، لكن روابط `maps.app.goo.gl` المختصرة لا يمكن فكّها من المتصفح (CORS) | يُدخل المدير الإحداثيات يدوياً مع تحقق من النطاق. |
| **C8** | الرأي له لغة واحدة (`lang`) لا ثنائي اللغة | يُعرض كما كُتب في كل الواجهتين، مع وسم لغته اختيارياً. |
| **C9** | الصورة المخزنة `{url, publicId}` دون أبعاد | إضافة `width,height` اختياريين لتفادي CLS. |
| **C10** | لا توجد إشعارات للموظفين عند وصول رسالة (لا خادم ولا بريد) | **مخاطرة مقبولة:** يعتمد الاستقبال على فتح اللوحة. شارة «رسائل جديدة» تتحدّث كل دقيقة. |

### 0.4 تعليمات تسليم إلى Google AI Studio

1. اعتبر الأقسام 1–21 المرجع التقني للمشروع، والتزم بنطاق PRD دون إضافة وظائف من عندك.
2. لا تتجاوز أي متطلب أمني أو صلاحية أو تحقق موضح في الوثيقة بهدف تسريع التنفيذ.
3. البنود الموسومة ⚠R# أو ⚠C# ليست إذناً بالتخمين: استخدم التوصية المكتوبة في الوثيقة كخيار مقترح، وإذا كان تنفيذها يتطلب اعتماداً أو معلومة غير متاحة فتوقف عند هذه النقطة، واشرح المطلوب قبل المتابعة.
4. لا تضع مفاتيح سرية أو Firebase Admin SDK داخل كود المتصفح. أي سكربت إداري محلي يجب أن يبقى منفصلاً عن حزمة الواجهة.
5. نفّذ المشروع على مراحل صغيرة، واختبر كل مرحلة قبل الانتقال إلى التالية. لا تعتبر المشروع مكتملاً لمجرد نجاح البناء؛ يجب اجتياز اختبارات الصلاحيات والأمان والوظائف.
6. قبل النشر الفعلي، يجب التحقق يدوياً من إتاحة Firebase وCloudinary والخدمات الخارجية من شبكة المستخدم المستهدفة، ومن إعداد المشاريع والمفاتيح والنطاقات.

### 0.5 فرضيات

- لغة الوثيقة عربية والمصطلحات التقنية بالإنجليزية.
- الإصدارات: يُثبَّت **آخر إصدار مستقر وقت إنشاء المشروع** (exact versions في package-lock)، ولا أحدد أرقاماً قد تتقادم.
- بيئات: Local (Emulators) / Staging / Production، كل بيئة بمشروع Firebase مستقل.

---

## 1. System Architecture

### كيف يعمل

```mermaid
flowchart LR
  V["Visitor Browser"] -->|"static files"| CF["Cloudflare Pages SPA"]
  S["Staff Browser /admin"] -->|"static files"| CF
  V -->|"Firestore Lite: read + limited write"| FS[("Cloud Firestore + Security Rules")]
  S -->|"Auth + full Firestore"| FS
  S --> FA["Firebase Auth"]
  S -->|"unsigned upload"| CL["Cloudinary"]
  V -->|"image delivery via CDN"| CL
  V -->|"wa.me link"| WA["WhatsApp"]
  V -->|"iframe"| GM["Google Maps"]
  AC["App Check"] -.->|"token check"| FS
```

**المبادئ الحاكمة:**

1. **Rules-as-Backend:** كل صلاحية تُفرض في Security Rules، والواجهة تخفي فقط.
2. **المحتوى من قاعدة البيانات:** لا نص فندقي ولا سعر ولا رقم في الكود.
3. **حزمتان منفصلتان:** الموقع العام لا يحمّل Auth ولا مكتبات اللوحة.
4. **Repository Layer:** المكوّنات لا تستورد Firebase.
5. **تفعيل الأقسام بمفاتيح** (`sections.faq`, `sections.nearby`) تُقرأ من الإعدادات.
6. **فشل آمن:** تسجيل ضغطة الحجز وسجل الزيارات لا يعطّل فتح واتساب.

**مجال النظام (Boundaries):** لا حجز أونلاين ولا دفع ولا عروض ولا مدونة ولا مطعم (خارج النطاق v1).

### الملفات المسؤولة
`src/app/*` (التركيب)، `src/app/config/*` (التهيئة)، `firebase.json`، `firestore.rules`، `public/_headers`.

### العلاقات
هذا القسم يلخّص ما تفصّله الأقسام 4–11 و21.

### المكتبات
موضحة في القسم 2.

### المخاطر
- تركيز المنطق الأمني في ملف Rules واحد: خطأ فيه يعني ثغرة (تُعالج باختبارات القسم 20).
- الاعتماد على 4 مزوّدين خارجيين (⚠R10).

---

## 2. Technology Stack

| الطبقة | الاختيار | الغرض |
|---|---|---|
| UI | React، TypeScript (strict)، Vite | أساس PRD |
| التنسيق | Tailwind CSS مع **Logical Properties** (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`) | RTL/LTR دون ازدواج الأنماط |
| التوجيه | react-router-dom | مسارات `/:lang/...` و `/admin/...` |
| i18n | i18next + react-i18next | الترجمات الثابتة (واجهة/أخطاء) |
| بيانات الخادم | @tanstack/react-query | تخزين مؤقت، إعادة محاولة، إبطال |
| النماذج | react-hook-form + zod + @hookform/resolvers | التحقق في العميل (يطابق القواعد) |
| Firebase | `firebase` (modular): `firestore/lite` للموقع، `firestore` الكامل وAuth للّوحة، App Check | قاعدة البيانات والدخول |
| الصور | browser-image-compression (ضغط/تصغير/إزالة EXIF) | قبل الرفع إلى Cloudinary |
| الترتيب | @dnd-kit/core + @dnd-kit/sortable (+ أزرار أعلى/أسفل) | سحب وإفلات متاح للوصول |
| SEO | react-helmet-async | meta وJSON-LD وقت التشغيل |
| الأيقونات | lucide-react (عبر خريطة أسماء مسموحة) | أيقونات الخدمات |
| المعرض | معرض lightbox خفيف (مكوّن داخلي أو yet-another-react-lightbox) | صور مكبّرة |
| الإشعارات | sonner | رسائل نجاح/خطأ |
| الخطوط | @fontsource (Amiri، Cairo، Playfair Display، Inter) **مستضافة ذاتياً** | أداء وCSP أبسط |
| أدوات | clsx، tailwind-merge | دمج الأصناف |
| الجودة | ESLint (+ `no-restricted-imports`)، Prettier، husky + lint-staged | حدود الطبقات |
| الاختبار | Vitest، Testing Library، `@firebase/rules-unit-testing`، firebase-tools (Emulators)، Playwright، @axe-core/playwright، @lhci/cli | القسم 20 |

**مستبعد عمداً (يخالف «بدون مكتبات ثقيلة»):** framer-motion، MUI/Ant، moment، lodash كاملة، Redux. الحركة بـ CSS + IntersectionObserver.

**المخاطر:** تعدّد المكتبات يرفع حجم الحزمة، فتُفرض ميزانية حجم (القسم 18).

---

## 3. Project Folder Structure

### كيف يعمل
تنظيم **حسب الميزة (feature-based)** مع طبقة مشتركة. إضافة ميزة جديدة = مجلد واحد، دون لمس البقية.

```
hotel-palace/
├── .env.example                  # VITE_FIREBASE_*, VITE_CLOUDINARY_*, VITE_APPCHECK_SITE_KEY
├── .github/workflows/            # ci.yml, deploy-staging.yml, deploy-prod.yml, rules-deploy.yml
├── firebase.json                 # emulators + rules/indexes paths
├── firestore.rules
├── firestore.indexes.json
├── index.html                    # meta + JSON-LD افتراضيان (⚠R2)
├── public/
│   ├── _headers                  # CSP + Cache-Control
│   ├── _redirects                # /*  /index.html  200
│   ├── robots.txt
│   └── og-default.jpg
├── scripts/
│   ├── generate-sitemap.ts       # وقت البناء (⚠R2)
│   └── backup-firestore.ts       # نسخ احتياطي محلي (⚠R4)
├── tests/
│   ├── rules/                    # *.rules.test.ts (Emulator)
│   ├── e2e/                      # *.spec.ts (Playwright)
│   └── fixtures/
└── src/
    ├── main.tsx
    ├── app/
    │   ├── App.tsx
    │   ├── providers/            # QueryProvider, I18nProvider, SettingsProvider, SeoProvider
    │   ├── router/               # routes.tsx, SiteLayout.tsx, guards/{LangGuard,SectionGate,AuthGate,RoleGate}
    │   └── config/               # env.ts, firebase.public.ts, firebase.admin.ts, cloudinary.ts, constants.ts
    ├── domain/
    │   ├── enums.ts              # Role, ReviewStatus, MessageStatus, Action, Entity
    │   ├── permissions.ts        # مصفوفة الصلاحيات (مصدر الحقيقة للواجهة والاختبار)
    │   └── localized.ts          # LocalizedText, fallback
    ├── features/
    │   ├── settings/  pages-content/  rooms/  services/  gallery/
    │   ├── reviews/   messages/       booking/ faq/      nearby/
    │   ├── users/     activity/       auth/    dashboard/ media/
    │   └── <feature>/
    │       ├── <feature>.schema.ts       # zod + types + converters
    │       ├── <feature>.repository.ts   # الوحيد الذي يستورد Firebase
    │       ├── <feature>.queries.ts      # hooks React Query
    │       └── components/
    ├── pages/
    │   ├── site/                 # Home, Rooms, RoomDetail, Services, Gallery, Reviews, About, Contact, Faq, Nearby, NotFound
    │   └── admin/                # Login, Dashboard, RoomsList, RoomEdit, ... Settings, Users, ActivityLog
    ├── shared/
    │   ├── ui/                   # Button, Input, Modal, Tabs, Skeleton, Badge, ...
    │   ├── components/           # LocalizedTextInput, ImageUploader, SortableList, ConfirmDialog, EmptyState, QueryState, SeoHead
    │   ├── hooks/                # useLocalized, useLang, useCan, useOnlineStatus
    │   ├── lib/                  # cloudinaryUrl, whatsapp, slugify, format, sanitizeUrl, logger
    │   └── errors/               # AppError, mapFirebaseError, ErrorBoundary
    ├── i18n/
    │   ├── index.ts
    │   └── locales/{ar,en}/{common,site,admin,errors}.json
    └── styles/                   # tokens.css (متغيرات theme-site / theme-admin), fonts.css
```

### الملفات المسؤولة
الهيكل نفسه + `eslint.config.js` الذي يفرض الحدود.

### العلاقات (قواعد الاستيراد المفروضة آلياً)
- `pages` ← `features` ← `shared` ← `domain`.
- **Firebase يُستورد فقط** داخل `*.repository.ts` و`app/config/*`.
- `features/A` لا يستورد من `features/B` إلا عبر ملف `index.ts` عام.
- `shared` لا يعرف أي `feature`.

### المكتبات
ESLint (`no-restricted-imports` أو eslint-plugin-boundaries).

### المخاطر
- AI Studio قد يولّد ملفات خارج الهيكل: تُفرض القواعد في CI.
- تضخم `shared`: أي شيء يُستخدم من ميزة واحدة يبقى داخلها.

---

## 4. Database Architecture (Firestore)

### كيف يعمل
- **Firestore Native mode**، قاعدة واحدة لكل بيئة.
- **الموقع الجغرافي لا يتغير بعد الإنشاء:** يُختار بعناية (مرشّح: `eur3` أو أقرب منطقة متاحة مثل `me-central1`) بعد التأكد من انطباق الحصة المجانية (⚠R10).
- **مبدأ التصميم:** مجموعات مسطحة (flat)، بلا subcollections، لأن القواعد والاستعلامات العامة أبسط، ولا حاجة لـ collection-group queries.
- **ثنائي اللغة:** `{ar, en}`. قاعدة العرض: اللغة المطلوبة، وإن كانت فارغة فالعربية.
- **الصور:** `{url, publicId[, width, height]}` (⚠C9).
- **Denormalization مقصود:** `bookingClicks.roomName` و`activityLog.userName` (لأن السجل تاريخي ولا يتبدّل بتغيير الاسم).
- **الحذف:** فعلي (hard delete) كما في PRD، دون Cascade: حذف غرفة لا يمس `bookingClicks` القديمة.
- **الترتيب:** حقل `order` رقمي. إعادة الترتيب = `writeBatch` (≤ 500 عملية) تعيد ترقيم المتأثر فقط.
- **الترقيم (Pagination):** `limit + startAfter` بحجم صفحة 20 للرسائل والآراء والسجل.
- **العدّادات:** `getCountFromServer` (قراءة واحدة لكل ≈1000 مدخل فهرس) للملخص بدل جلب المستندات.

**الفهارس المركبة المطلوبة (`firestore.indexes.json`):**

| المجموعة | الحقول | الاستخدام |
|---|---|---|
| rooms | `visible` ↑ + `order` ↑ | قائمة الغرف العامة |
| rooms | `visible` ↑ + `featured` ↑ + `order` ↑ | الغرف المميزة |
| services / gallery / faq / nearby | `visible` ↑ + `order` ↑ | القوائم العامة |
| reviews | `status` ↑ + `createdAt` ↓ | تبويبات الآراء والمعتمدة عامة |
| messages | `status` ↑ + `createdAt` ↓ | الرسائل + عدّاد الجديدة |
| bookingClicks | `createdAt` ↓ (فهرس تلقائي) + `roomId` ↑ + `createdAt` ↓ | سجل الحجز وآخر 7 أيام |
| activityLog | `uid`+`createdAt` ↓، `entity`+`createdAt` ↓، `uid`+`entity`+`createdAt` ↓ | فلترة السجل |

### الملفات المسؤولة
`firestore.indexes.json`، `src/features/*/*.schema.ts`، `*.repository.ts`، `src/domain/localized.ts`.

### العلاقات
تقرؤه الـ Repositories، وتحميه القواعد (القسم 9)، وتغذّي صوره Cloudinary (القسم 10).

### المكتبات
firebase، zod (المحوّلات converters).

### المخاطر
- **الحصة (Spark):** 50 ألف قراءة/يوم، 20 ألف كتابة/يوم، 1 جيجا تخزين. معالجة: التخزين المؤقت + `limit` + الفهارس (⚠R4).
- **حجم المستند 1MB:** غرفة بمئات الصور ممكن لكنها غير متوقعة؛ يحدد التحقق حداً أقصى للصور (مقترح 30).
- **فهرس ناقص** يظهر كخطأ `failed-precondition` وقت التشغيل: تُختبر كل الاستعلامات على Emulator.
- **عدم وجود نسخ احتياطي تلقائي على Spark** (⚠R4).

---

## 5. Database Collections & Schemas

**الأنواع المشتركة:** `LocalizedText = {ar: string, en: string}` · `Img = {url: string, publicId: string, width?: number, height?: number}` · `Timestamps = {createdAt, updatedAt}` (تُعيَّن بـ `serverTimestamp()` فقط).

| المجموعة / المستند | الحقول (النوع، القيد) | ملاحظات |
|---|---|---|
| **`settings/hotel`** | `name` LocalizedText (≤100) · `stars` int 1–5 · `whatsapp` string أرقام فقط بصيغة دولية بلا `+` · `phone` · `email` · `address` LocalizedText · `mapsUrl` https · `lat` [-90,90] · `lng` [-180,180] · `checkIn`/`checkOut` "HH:mm" · `social` map (⚠C4) · `logo` Img\|null · `heroImage` Img\|null · `sections{faq:bool, nearby:bool}` | مستند وحيد؛ غيابه = حالة فارغة ودّية (⚠C2). |
| **`pages/home`**, **`pages/about`** | حقول نصية `LocalizedText` + صور (⚠C3) | مستندان ثابتا المعرّف. |
| **`rooms/{id}`** | `slug` (فريد، `^[a-z0-9-]{3,60}$`، **غير قابل للتعديل** ⚠R8) · `name` · `description` LocalizedText · `priceUsd` number ≥0 · `hidePrice` bool · `adults` int ≥1 · `children` int ≥0 · `areaM2` number>0 · `beds` LocalizedText (⚠C5) · `amenities` `LocalizedText[]` (≤40) · `images` `Img[]` (≤30) · `cover` string = `publicId` لإحدى الصور · `featured` bool · `visible` bool · `order` int | الغلاف بالـ `publicId` ليبقى صحيحاً بعد إعادة ترتيب الصور. |
| **`services/{id}`** | `name`, `description` LocalizedText · `icon` string (**مفتاح من قائمة مسموحة**، لا اسم عشوائي) · `visible` · `order` | |
| **`gallery/{id}`** | `image` Img · `caption` LocalizedText (اختياري) · `category` (⚠C1) · `visible` · `order` | |
| **`faq/{id}`** | `q`, `a` LocalizedText · `visible` · `order` | تظهر فقط إن فُعّل `sections.faq`. |
| **`nearby/{id}`** | `name`, `description` LocalizedText · `distance` LocalizedText (⚠C5) · `mapUrl` https · `visible` · `order` | |
| **`reviews/{id}`** | `name` (≤80) · `rating` int 1–5 · `text` (≤1000) · `lang` `ar\|en` · `source` `admin\|guest` · `status` `pending\|approved\|rejected` | الزائر ينشئ فقط `pending`+`guest`. |
| **`messages/{id}`** | `name` (≤100) · `phone` (≤30) · `email` (≤120، اختياري) · `message` (≤2000) · `lang` · `status` `new\|read\|replied` | |
| **`bookingClicks/{id}`** | `roomId` string\|null · `roomName` string\|null · `lang` | `createdAt` فقط. بلا تعديل. |
| **`users/{uid}`** | `email` · `name` · `role` `admin\|editor\|reception` · `active` bool | معرّف المستند = `uid` في Auth. |
| **`activityLog/{id}`** | `uid` · `userName` · `action` `create\|update\|delete` · `entity` (اسم المجموعة) · `entityId` · `summary` (≤200، نص محايد كاسم/slug؛ تُترجم الواجهة الفعل والكيان) | لا تعديل ولا حذف. |

### الملفات المسؤولة
`src/features/<name>/<name>.schema.ts` (zod + types)، ويُشتق منها محوّل Firestore ↔ Model.

### العلاقات
مصدر واحد للأنواع يُستخدم في النماذج (react-hook-form)، والمحوّلات، واختبارات القواعد (fixtures).

### المكتبات
zod.

### المخاطر
- **انجراف المخطط بين zod والقواعد:** يُعالج باختبارات الرفض (القسم 20).
- **حقول مفقودة في مستندات قديمة** عند إضافة حقل جديد: كل `schema` يعطي قيمة افتراضية آمنة (`visible=false`، `hidePrice=false`).

---

## 6. Entity Relationships

### كيف يعمل

```mermaid
erDiagram
  USERS ||--o{ ACTIVITY_LOG : "uid (soft ref)"
  ROOMS ||--o{ BOOKING_CLICKS : "roomId (soft ref)"
  SETTINGS ||--o{ FAQ : "sections.faq gates visibility"
  SETTINGS ||--o{ NEARBY : "sections.nearby gates visibility"
  ROOMS ||--o{ IMAGE : "images[] embedded"
  GALLERY ||--|| IMAGE : "image embedded"
  REVIEWS }o--|| USERS : "approved by staff (not stored)"
```

- **كل العلاقات مرجعية ناعمة (Soft refs):** لا Foreign Keys، لذا الحذف لا يتتالى.
- `IMAGE` ليست مجموعة، بل كائن مضمّن يشير إلى أصل في Cloudinary.
- `settings.sections` علاقة **تحكّم بالظهور** لا علاقة بيانات.
- **ما يحدث عند الحذف:**

| الحذف | الأثر |
|---|---|
| غرفة | `bookingClicks` تبقى بـ `roomName` المخزّن؛ الصور تبقى في Cloudinary (يتيمة، تُحذف يدوياً). |
| مستخدم | لا يُحذف حساب Auth من العميل؛ يُعطَّل `active=false`؛ السجل يبقى. |
| رأي | لا أثر. |

### الملفات المسؤولة
`*.schema.ts`، `*.repository.ts`.

### المخاطر
- مراجع يتيمة (غرفة محذوفة) في السجل: مقبول ومقصود.
- لا يمكن فرض سلامة مرجعية: الواجهة تتعامل مع `roomId` غير موجود دون انهيار.

---

## 7. Authentication Architecture

### كيف يعمل
- **Firebase Auth (Email/Password)**، بلا تسجيل عام (مُعطَّل في الواجهة، ويُفضَّل عدم الاعتماد على إعداد المشروع وحده).
- **الاستدعاء كسول:** `AuthProvider` يوجد داخل شجرة `/admin` فقط (lazy chunk)، فلا يُحمَّل Auth SDK في الموقع العام.
- **تدفق الدخول:**
  1. `signInWithEmailAndPassword`.
  2. `onAuthStateChanged` يعيد المستخدم.
  3. قراءة `users/{uid}` ثم الاشتراك بها (`onSnapshot`) لالتقاط تغيّر الدور أو التعطيل فوراً.
  4. إن غاب المستند أو `active=false`: `signOut` + رسالة «لا تملك صلاحية».
  5. الدور يُخزَّن في `AuthContext` (للعرض فقط؛ الفرض في القواعد).
- **الدور ليس Custom Claim:** يُقرأ من Firestore في كل طلب (⚠R6). الميزة: سحب الصلاحية فوري.
- **إعادة تعيين كلمة المرور:** `sendPasswordResetEmail`.
- **إنشاء المستخدم من اللوحة (⚠R5):** تهيئة نسخة Firebase **ثانوية** (`provisioner`) → `createUserWithEmailAndPassword` عليها (لا تغيّر جلسة المدير) → `signOut` منها → كتابة `users/{uid}` + سجل النشاط بـ batch من جلسة المدير.
- **المدير الأول:** يدوياً من Console (مستخدم Auth + مستند `users/{uid}` بـ `role=admin, active=true`).
- **الجلسة:** `browserLocalPersistence` الافتراضي. الخروج صريح.
- حماية المسارات: `AuthGate` ثم `RoleGate` (القسم 13).

### الملفات المسؤولة
`features/auth/{auth.service.ts, AuthProvider.tsx, useAuth.ts, LoginPage}`، `features/users/users.repository.ts`، `app/config/firebase.admin.ts`، `app/router/guards/*`.

### العلاقات
يغذّي RBAC (القسم 8) ويعتمد عليه سجل النشاط (`uid`) والقواعد (`request.auth`).

### المكتبات
`firebase/auth`.

### المخاطر
- **يتيم Auth:** نجح إنشاء حساب Auth وفشلت كتابة `users/{uid}`: يعرض الخطأ زر «إكمال التفعيل» (إعادة محاولة الكتابة).
- **لا مصادقة ثنائية** (⚠R9).
- **تعطيل ≠ حذف:** حساب معطّل يستطيع تسجيل الدخول لـ Auth لكن القواعد ترفض كل شيء؛ والواجهة تُخرجه.
- **إغلاق المدير الأخير نفسه:** تمنعه الواجهة والقواعد (لا يستطيع المدير تعديل دوره أو `active` لنفسه).
- مفتاح Firebase API علني بطبيعته: يُقيَّد بالـ Referrers في Google Cloud Console.

---

## 8. Role-Based Access Control (RBAC)

### كيف يعمل
**مصدر الحقيقة:** `domain/permissions.ts` يحوي مصفوفة `capability → roles[]`، وتشتق منها: الواجهة (`useCan`, `RoleGate`, قائمة التنقل) واختبارات القواعد (توليد حالات الاختبار منها). وتُنفَّذ **القواعد يدوياً** بالتوازي في `firestore.rules`، واختبار يقارن بينهما.

| القدرة (Capability) | admin | editor | reception |
|---|:-:|:-:|:-:|
| `rooms.write`, `gallery.write`, `services.write`, `faq.write`, `nearby.write`, `pages.write` | ✅ | ✅ | ❌ |
| `reviews.moderate` / `reviews.createManual` | ✅ | ✅ | ❌ |
| `messages.read/update` | ✅ | ❌ | ✅ |
| `messages.delete` | ✅ | ❌ | ❌ |
| `bookingClicks.read` | ✅ | ❌ | ✅ |
| `settings.write` | ✅ | ❌ | ❌ |
| `users.manage`, `activity.read` | ✅ | ❌ | ❌ |

**لوحة الملخص حسب الدور (⚠C6):**

| المؤشر | admin | editor | reception |
|---|:-:|:-:|:-:|
| رسائل جديدة | ✅ | ❌ | ✅ |
| آراء بانتظار الموافقة | ✅ | ✅ | ❌ |
| ضغطات الحجز آخر 7 أيام | ✅ | ❌ | ✅ |

كل مؤشر يُستعلم عنه فقط إن كان الدور مسموحاً، وإلا يُرفض الاستعلام من القواعد وتظهر أخطاء.

**قيود إضافية:**
- `settings` الكتابة: admin فقط، مع قراءة عامة.
- المستخدم لا يعدّل `role` ولا `active` لنفسه.
- `reception` يعدّل في `messages` حقل `status` فقط.

### الملفات المسؤولة
`domain/permissions.ts`، `shared/hooks/useCan.ts`، `app/router/guards/RoleGate.tsx`، `pages/admin/AdminNav.config.ts`، `firestore.rules`، `tests/rules/*`.

### العلاقات
يقرأ الدور من القسم 7، ويُترجم إلى قواعد القسم 9، ويخدم القسم 13 (guards).

### المكتبات
لا شيء إضافي (TypeScript وحده).

### المخاطر
- **ازدواج التعريف** (الواجهة + القواعد): يُعالج باختبار مصفوفي.
- **الاعتماد على إخفاء الواجهة** كأمان: ممنوع؛ كل مسار مرفوض يجب أن يُختبر مباشرة على Emulator (معيار القبول 3).
- **تصعيد الدور:** تمنعه القواعد (تعديل `users` للمدير فقط، وبلا تعديل الذات).

---

## 9. Firebase Security Rules Architecture

### كيف يعمل
ملف `firestore.rules` واحد (القواعد لا تدعم الاستيراد)، مقسّم إلى ثلاثة أقسام: **Helpers** ثم **Validators** ثم **Collections**. السياسة الافتراضية: **رفض كامل لأي مسار غير مذكور**.

**Helpers**

| الدالة | الوظيفة |
|---|---|
| `signedIn()` | `request.auth != null` |
| `me()` | قراءة `users/{uid}` مرة واحدة |
| `isActive()` | المستند موجود و`active==true` |
| `role()` | `me().role` |
| `isAdmin()/isEditor()/isReception()` | مركّبة من `isActive()` + `role()` |
| `staff()` | أي موظف نشط |
| `onlyKeys(list)` | `keys().hasOnly(list)` لمنع الحقول الزائدة |
| `ts()` | `createdAt == request.time` |
| `unchanged(fields)` | منع تعديل حقول (مثل `slug`, `createdAt`, `uid`) |

**Validators:** `validRoom()`, `validReviewGuest()`, `validMessageGuest()`, `validBookingClick()`, `validUser()`, `validLogEntry()` — تتحقق من الأنواع والأطوال والنطاقات والقيم المسموحة (`rating` 1–5، `lang`، `status`...)، وأن `createdAt`/`updatedAt` = `request.time`.

**مصفوفة المجموعات (تمتد من §8 في PRD):**

| المجموعة | قراءة | إنشاء | تعديل | حذف |
|---|---|---|---|---|
| `settings`, `pages` | عام | admin (pages: + editor) | نفسه | admin |
| `rooms`, `services`, `gallery`, `faq`, `nearby` | عام إن `visible==true`، والموظفون النشطون الكل (حسب الدور) | admin, editor + validator | admin, editor + `slug` ثابت للغرف | admin, editor |
| `reviews` | عام إن `approved`؛ admin/editor الكل | زائر: `pending` + `guest` + `onlyKeys` + حدود؛ admin/editor: أي حالة | admin, editor | admin, editor |
| `messages` | admin, reception | زائر: `status=='new'` + `onlyKeys` + حدود | admin/reception: **`status` فقط** | admin |
| `bookingClicks` | admin, reception | عام: `onlyKeys` محدد | ❌ | ❌ |
| `users` | نفسه أو admin | admin | admin، ولا `role/active` لنفسه | ❌ |
| `activityLog` | admin | موظف نشط: `uid==auth.uid` و`userName==me().name` | ❌ | ❌ |
| أي مجموعة أخرى | ❌ | ❌ | ❌ | ❌ |

**قواعد مرجعية:**
- القواعد **ليست مرشِّحات**: الاستعلامات العامة يجب أن تتضمن `where('visible','==',true)` أو `where('status','==','approved')`، وإلا تُرفض كلها.
- الطوابع الزمنية يفرضها الخادم (`request.time`) ولا يقبل من العميل.
- حدود الأطوال المقترحة قابلة للتعديل: اسم 100، رسالة 2000، رأي 1000.
- (خياري، ⚠R7) `getAfter()` للتأكد من وجود سجل نشاط مرافق للعملية في نفس الـ batch.

### الملفات المسؤولة
`firestore.rules`، `firestore.indexes.json`، `firebase.json`، `tests/rules/*.rules.test.ts`، `.github/workflows/rules-deploy.yml`.

### العلاقات
تنفّذ مصفوفة القسم 8، وتحمي المخطط في القسم 5، وتعتمد عليها استعلامات الـ Repositories (يجب أن تطابق الشروط).

### المكتبات
firebase-tools، `@firebase/rules-unit-testing`.

### المخاطر
- **تكلفة `get()`** (⚠R6): قراءة إضافية لكل عملية موظف.
- **قاعدة مرنة زائدة = ثغرة:** كل `allow` يحتاج اختبار رفض مقابل.
- **انجراف** بين القواعد في المستودع والمنشورة: النشر يتم من CI فقط.
- **كتابة عامة** (⚠R1): تُخفَّف بـ App Check والحدود.

---

## 10. Cloudinary Integration Architecture

### كيف يعمل
**الرفع (Unsigned):**
1. المستخدم يختار الملفات؛ تحقق عميل: النوع (jpg/png/webp) والحجم.
2. **ضغط وتصغير** (أقصى 2000px)، وإعادة ترميز عبر canvas مما **يزيل EXIF** (بما فيه الموقع الجغرافي).
3. `POST` إلى `https://api.cloudinary.com/v1_1/{cloud}/image/upload` بـ `FormData(file, upload_preset)` عبر **XMLHttpRequest** (لإظهار التقدم).
4. من الاستجابة: `secure_url → url`, `public_id → publicId`, `width`, `height`.
5. تُحفظ مع المستند الأب عند «حفظ». رفع الصور يسبق الحفظ، ولا يُنشئ مستنداً.

**قيود الـ Preset (⚠R3):** مجلد ثابت `hotel-palace/`، صيغ `jpg,png,webp`، حد حجم أقصى، `unique_filename=true`، `overwrite=false`، incoming transformation `c_limit,w_2000,h_2000`، بلا eager transformations، وتعطيل أي إضافات مدفوعة.

**العرض:** بناء الروابط من `publicId`:
`https://res.cloudinary.com/{cloud}/image/upload/f_auto,q_auto,w_{size}/{publicId}`، مع `srcset` بعدة عروض (مثل 400/800/1200/1600)، و`sizes`، و`loading="lazy"` (ماعدا صورة الـ Hero: `fetchpriority="high"`)، وسمات `width/height` لمنع CLS.

**الحذف:** فك الارتباط فقط. يُسجَّل `publicId` المحذوف في `summary` سجل النشاط لتسهيل التنظيف اليدوي.

**ضبط التزامن:** حد أقصى 3 رفعات متوازية، وإعادة محاولة مرتين بتأخير متصاعد، وإمكانية الإلغاء (`AbortController`/`xhr.abort`).

### الملفات المسؤولة
`features/media/{media.service.ts, compress.ts}`، `shared/lib/cloudinaryUrl.ts`، `shared/components/{ImageUploader, CldImage}.tsx`، `app/config/cloudinary.ts`.

### العلاقات
تُنتج كائنات `Img` التي تُخزَّن في Firestore (القسم 5)، وتخدم الأداء (القسم 18) وSEO (OG image)، وتحتاج قاعدة CSP (القسم 17).

### المكتبات
browser-image-compression (والباقي fetch/XHR أصلي).

### المخاطر
- **إساءة استخدام الـ preset** (⚠R3): مراقبة لوحة Cloudinary، وإمكانية تدوير اسم الـ preset.
- **صور يتيمة** تستهلك الحصة.
- **حصة Cloudinary المجانية** محدودة (تحويلات/تخزين/نطاق ترددي): `f_auto,q_auto` وعروض محدودة لتقليل الاستهلاك.
- **فشل منتصف الرفع** لصور متعددة: تُحفظ الناجحة في الحالة المحلية ويُعاد الفاشل فقط.

---

## 11. Frontend Architecture

### كيف يعمل
**طبقات (اتجاه واحد):**

```
Pages  →  Feature components  →  Query hooks  →  Repositories  →  Firebase SDK
                      ↘ shared/ui  ↘ shared/lib  ↘ domain
```

- **حزمتان:** `site` (Firestore Lite، بلا Auth) و`admin` (Auth + Firestore كامل) بتقسيم `React.lazy` على مستوى الجذر.
- **التصميم (Theming):** متغيرات CSS في `tokens.css`، صنفان على الجذر `theme-site` (داكن: `#0B0B0B`/`#151515`/`#C9A24B`/`#F5F1E6`/`#A8A39A`) و`theme-admin` (فاتح: `#F7F6F3`/`#1A1A1A`).
- **RTL/LTR:** `html[lang][dir]` يُضبط من `LangGuard` حسب المسار؛ تُستخدم خصائص منطقية فقط، وتنعكس الأيقونات الاتجاهية بـ `rtl:` variant.
- **الخطوط:** عناوين Amiri/Playfair، نص Cairo/Inter، مستضافة ذاتياً مع `font-display: swap` وتحميل مسبق للخط الحرج.
- **الأرقام:** أرقام لاتينية للأسعار والهاتف (`Intl` مع `numberingSystem: 'latn'`)، والسعر `$85` عبر `Intl.NumberFormat`.
- **المحتوى ثنائي اللغة:** hook `useLocalized()` يختار اللغة مع fallback للعربية.
- **تفعيل الأقسام:** `SectionGate` يقرأ `settings.sections`، فيمنع المسار ويحذف عنصر التنقل.
- **النماذج:** react-hook-form + zod؛ حقول ثنائية اللغة عبر `LocalizedTextInput` (تبويب AR/EN).
- **واتساب:** دالة نقية `buildWhatsAppUrl({number, lang, roomName?})` تبني الرسائل الواردة في PRD §4.1، وتُسجّل الضغطة قبل الفتح (fire-and-forget)، وتُخفي الزر إن غاب الرقم.

### الملفات المسؤولة
`src/app/*`، `src/pages/*`، `src/shared/*`، `src/styles/*`.

### العلاقات
تستهلك الأقسام 12–16 (مكوّنات، مسارات، حالة، تدفقات، أخطاء).

### المكتبات
React، Vite، Tailwind، react-router، react-i18next.

### المخاطر
- **تسرّب قواعد RTL** (هوامش/أيقونات): يُكتشف باختبارات بصرية للاتجاهين.
- **اختلاف SDK Lite والكامل** في بعض الواجهات: تُغلَّف خلف Repositories بنفس الواجهة.
- **ضخامة ملف CSS** إن لم يُنظَّف: Tailwind يزيل غير المستخدم.

---

## 12. Component Architecture

### كيف يعمل
| الطبقة | الأمثلة | قاعدة |
|---|---|---|
| **UI Primitives** `shared/ui` | Button, Input, Select, Modal, Tabs, Badge, Skeleton, Toast | بلا منطق أعمال ولا Firebase |
| **Shared Components** `shared/components` | `LocalizedTextInput`, `ImageUploader`, `CldImage`, `SortableList`, `ConfirmDialog`, `EmptyState`, `QueryState`, `SeoHead`, `RoleGate` | عامة وقابلة لإعادة الاستخدام |
| **Feature Components** `features/*/components` | `RoomCard`, `RoomGallery`, `RoomForm`, `ReviewForm`, `ReviewsList`, `ContactForm`, `MapEmbed`, `WhatsAppButton`, `MessageRow` | تعرف نوع الميزة وتستدعي hooks فقط |
| **Layouts** | `SiteLayout` (Header, Footer, WhatsAppFloating, LanguageSwitcher)، `AdminLayout` (Sidebar حسب الدور) | |
| **Pages** | تجمع المكوّنات وتحدد SEO | لا استدعاء Firestore |

**أنماط مهمة:**
- **`QueryState`**: يوحّد الحالات: تحميل (Skeleton) / فارغ (EmptyState ودّية) / خطأ (رسالة + إعادة محاولة).
- **`ImageUploader`** يحتفظ بحالة كل ملف (انتظار/تقدّم/نجاح/خطأ) ويدعم اختيار الغلاف والترتيب.
- **`SortableList`** يوفر سحب وإفلات **وأزرار أعلى/أسفل** (إتاحة لوحة المفاتيح).
- **`ConfirmDialog`** إلزامي لكل حذف.
- **أيقونات الخدمات:** خريطة `iconKey → Component` مسموحة ومحدودة (لا استيراد ديناميكي لكل الأيقونات).
- **الوصول:** `alt` من `caption` أو اسم الغرفة، `aria-label` للأزرار الأيقونية، تركيز مُدار في Modals وlightbox.

### الملفات المسؤولة
`src/shared/ui`، `src/shared/components`، `src/features/*/components`.

### العلاقات
تعتمد على hooks القسم 14، وتُركَّب في مسارات القسم 13.

### المكتبات
lucide-react، clsx، tailwind-merge، @dnd-kit، sonner.

### المخاطر
- **تضخم المكوّنات الكبيرة** (`RoomForm`): تُقسَّم لأقسام (معلومات، صور، تجهيزات).
- **ازدواج المكوّنات** بين الموقع واللوحة: تُمنع بوضع المشترك في `shared`.

---

## 13. Routing Architecture

### كيف يعمل
**الموقع العام** (تحت `/:lang(ar|en)`):

| المسار | الصفحة | الحماية |
|---|---|---|
| `/` | إعادة توجيه إلى `/ar` (أو آخر لغة محفوظة) | — |
| `/:lang` | الرئيسية | `LangGuard` |
| `/:lang/rooms` | الغرف | |
| `/:lang/rooms/:slug` | صفحة غرفة | 404 إن لم توجد أو `visible=false` |
| `/:lang/services` | الخدمات | |
| `/:lang/gallery` | المعرض | |
| `/:lang/reviews` | الآراء + نموذج الرأي | |
| `/:lang/about` | عن الفندق | |
| `/:lang/contact` | التواصل | |
| `/:lang/faq` | الأسئلة الشائعة | `SectionGate(faq)` |
| `/:lang/nearby` | أماكن قريبة | `SectionGate(nearby)` |
| `*` | 404 | `noindex` |

**اللوحة** (`/admin/*`، حزمة منفصلة، بلا بادئة لغة، لغتها من التخزين المحلي):

| المسار | الدور المسموح |
|---|---|
| `/admin/login` | عام |
| `/admin` (الملخص) | كل الأدوار (مؤشرات حسب الدور) |
| `/admin/rooms`، `/rooms/new`، `/rooms/:id` | admin, editor |
| `/admin/gallery`, `/services`, `/faq`, `/nearby`, `/pages` | admin, editor |
| `/admin/reviews` | admin, editor |
| `/admin/messages`، `/booking-log` | admin, reception |
| `/admin/settings`, `/users`, `/activity` | admin |
| `/admin/*` | 404 لوحة |

**آليات:**
- **تبديل اللغة** يستبدل المقطع الأول من المسار ويحافظ على باقي المسار والـ query.
- **تقسيم الكود:** كل صفحة `React.lazy` + `Suspense` بـ Skeleton.
- **الحراس:** `LangGuard` (يتحقق من `ar|en` ويضبط `lang/dir`)، `SectionGate`، `AuthGate`، `RoleGate`. المستخدم المصرَّح له بدور آخر يرى صفحة «غير مسموح»، لا خطأ فارغ.
- **الحالة في الرابط:** التبويبات والترقيم والفلاتر عبر `searchParams`.
- **`hreflang`/`canonical`** يُشتقان من المسار الحالي (القسم 19).

### الملفات المسؤولة
`src/app/router/{routes.tsx, guards/*, SiteLayout.tsx}`، `public/_redirects`.

### العلاقات
تعتمد الحراس على القسمين 7 و8 وعلى `settings.sections`، وتغذّي SEO (القسم 19).

### المكتبات
react-router-dom.

### المخاطر
- **Soft 404:** الاستضافة تُرجع 200 لكل مسار (SPA fallback)؛ نعالجها بـ `noindex` في صفحة 404 (⚠R2).
- **روابط قديمة بلا لغة** (`/rooms/x`): إعادة توجيه إلى `/ar/rooms/x`.
- **تغيّر slug** يكسر الروابط (⚠R8).

---

## 14. State Management Strategy

### كيف يعمل
**لا مكتبة حالة عامة (لا Redux/Zustand).** كل نوع حالة له مكان محدد:

| نوع الحالة | الأداة | تفاصيل |
|---|---|---|
| بيانات الخادم | **React Query** | مفاتيح مُنظَّمة `['rooms', {scope:'public'}]`؛ الموقع العام: `staleTime` ≈ 2 دقيقة، `refetchOnWindowFocus`. اللوحة: `staleTime: 0` + **إبطال (invalidate)** بعد كل mutation (ويعني «فوراً» لدى المحرر، ⚠R4). |
| الدخول والدور | `AuthContext` | `onAuthStateChanged` + اشتراك على `users/{uid}`. |
| الإعدادات العامة | `SettingsProvider` | مستند واحد يُحمَّل عند البدء ويُستخدم في الترويسة/التذييل/واتساب/SEO/حراس الأقسام. |
| اللغة | **الرابط هو المصدر**؛ i18next يتبعه | اللغة الأخيرة تُحفظ في `localStorage` لاستخدامها عند `/`. |
| حالة النماذج | react-hook-form | محلية للمكوّن. |
| حالة الواجهة | `useState`/`useReducer` محلية | Modals, Lightbox, ... |
| التصفح | `searchParams` | |

**Mutations:** كل mutation = `writeBatch` (العملية + `activityLog`، ⚠R7) ثم `invalidateQueries` للمفاتيح المعنية. للترتيب: تحديث متفائل (optimistic) مع تراجع عند الفشل.

**شارة «رسائل جديدة»:** استعلام `count` بـ `refetchInterval` = 60 ثانية (لا `onSnapshot` لتوفير القراءات).

### الملفات المسؤولة
`app/providers/*`، `features/*/*.queries.ts`، `features/auth/AuthProvider.tsx`.

### العلاقات
تُغذّي الـ Repositories (القسم 11) وتحدد تكلفة القراءات (القسم 4) وتتأثر بقرار «فوراً» (⚠R4).

### المكتبات
@tanstack/react-query.

### المخاطر
- **بيانات قديمة** عند الزائر حتى دقيقتين (مقصود).
- **مفاتيح استعلام غير متسقة** تُنتج إبطالاً ناقصاً: تُنتج المفاتيح من دوال مصنع في ملف واحد لكل ميزة.
- **سباق التحديث المتفائل:** يُقتصر على الترتيب.

---

## 15. Data Flow Diagrams

### 15.1 تحميل صفحة عامة

```mermaid
sequenceDiagram
  participant B as Browser
  participant CF as Cloudflare Pages
  participant FS as Firestore
  B->>CF: GET /ar/rooms
  CF-->>B: index.html + JS chunks
  B->>FS: settings/hotel (once)
  B->>FS: rooms where visible==true order by order
  FS-->>B: documents (rules check visible)
  B->>B: render RoomCards, images from Cloudinary
```

### 15.2 زر الحجز (واتساب)

```mermaid
sequenceDiagram
  participant U as Visitor
  participant App as WhatsAppButton
  participant FS as Firestore
  participant WA as wa.me
  U->>App: click Book
  App->>FS: addDoc bookingClicks (fire and forget)
  App->>WA: window.open wa.me/number?text=encoded
  Note over App,FS: failure of the write never blocks opening WhatsApp
```

### 15.3 رأي زائر ← موافقة ← ظهور

```mermaid
sequenceDiagram
  participant V as Visitor
  participant FS as Firestore
  participant E as Editor or Admin
  V->>FS: create review status=pending source=guest
  FS-->>V: allowed by rules
  Note over FS: not visible publicly
  E->>FS: read all reviews
  E->>FS: batch update status=approved + activityLog
  V->>FS: read where status==approved
  FS-->>V: includes the approved review
```

### 15.4 رفع صور وحفظ غرفة (لوحة)

```mermaid
sequenceDiagram
  participant A as Staff
  participant UI as RoomForm
  participant CL as Cloudinary
  participant FS as Firestore
  A->>UI: choose images
  UI->>UI: compress, strip EXIF, max 2000px
  UI->>CL: unsigned upload (max 3 parallel)
  CL-->>UI: url, public_id, width, height
  A->>UI: Save
  UI->>FS: writeBatch (room + activityLog)
  UI->>UI: invalidate queries
```

### 15.5 الدخول وتحديد الدور

```mermaid
sequenceDiagram
  participant A as Staff
  participant Auth as Firebase Auth
  participant FS as Firestore
  A->>Auth: email and password
  Auth-->>A: user uid
  A->>FS: get users/uid
  alt missing or inactive
    A->>Auth: signOut and show no-access
  else active
    A->>A: AuthContext role set, routes filtered
  end
```

### 15.6 إنشاء مستخدم من اللوحة

```mermaid
sequenceDiagram
  participant Ad as Admin
  participant P as Secondary Firebase App
  participant FS as Firestore
  Ad->>P: createUserWithEmailAndPassword
  P-->>Ad: new uid (admin session unchanged)
  Ad->>P: signOut
  Ad->>FS: batch set users/uid + activityLog (as admin)
```

### الملفات المسؤولة
`booking.service.ts`، `reviews.repository.ts`، `media.service.ts`، `auth.service.ts`، `users.service.ts`.

### المخاطر
- فشل جزئي في 15.4 و15.6 (القسمان 10 و7).

---

## 16. Error Handling Strategy

### كيف يعمل
**نموذج موحّد:** `AppError { code, kind, messageKey, cause?, retryable }`. تُحوِّل `mapFirebaseError()` كل خطأ خام إلى `AppError` داخل الـ Repository، فلا تصل أخطاء Firebase إلى الواجهة.

| المصدر | الرمز | التعامل |
|---|---|---|
| Firestore | `permission-denied` | في اللوحة: صفحة «غير مسموح» + إعادة جلب الدور. في الموقع: خطأ عام (يدل على خلل إعدادات). |
| Firestore | `resource-exhausted` (حصة) | رسالة «الخدمة غير متاحة مؤقتاً» + بدون إعادة محاولة تلقائية. |
| Firestore | `unavailable` / شبكة | إعادة محاولة تلقائية (React Query، 2 مرات) + شريط «لا اتصال». |
| Firestore | `failed-precondition` (فهرس) | يُسجَّل في الكونسول ويُعامَل كخطأ داخلي (يجب ألا يحدث بعد الاختبارات). |
| Firestore | `not-found` / مستند غائب | 404 للغرفة، حالة فارغة للباقي. |
| Auth | `auth/invalid-credential`، `too-many-requests`، `network-request-failed` | رسالة مترجمة؛ لا تكشف أي حقل أخطأ المستخدم. |
| Cloudinary | نوع/حجم/4xx/شبكة | رسالة لكل ملف مع «إعادة المحاولة» للفاشل فقط. |
| النماذج | zod | أخطاء بجانب الحقول. |

**الطبقات:**
1. **Repository:** يحوّل ويرمي `AppError`.
2. **QueryState / نماذج:** يعرض الخطأ محلياً مع إعادة المحاولة.
3. **ErrorBoundary** على مستوى المسار: يمنع انهيار الصفحة كلها (ويعرض بطاقة خطأ ودّية).
4. **Toast** للعمليات (نجاح/فشل حفظ، حذف).
5. **Fire-and-forget:** `bookingClicks` تبتلع أخطاءها (تسجّل في الكونسول فقط).
6. **رسائل مترجمة** من `locales/*/errors.json`، دون كشف تفاصيل تقنية للزائر.
7. **`logger`** نقطة واحدة (console في التطوير) تسمح لاحقاً بربط أداة مراقبة دون تعديل المكوّنات.

**الأخطاء المتوقعة الخاصة بالمشروع:** تغيّر الدور أثناء العمل، حذف غرفة في تبويب آخر، تجاوز حدود الطول، رفع ملف غير صالح، فقدان الاتصال أثناء الحفظ.

### الملفات المسؤولة
`shared/errors/*`، `shared/components/QueryState.tsx`، `app/providers/QueryProvider.tsx`، `locales/*/errors.json`.

### العلاقات
تلفّ جميع الـ Repositories (القسم 11) والرفع (القسم 10) والدخول (القسم 7).

### المكتبات
sonner، react-query، zod.

### المخاطر
- **ابتلاع أخطاء مهمة** بالخطأ: تُراجع كل `catch` بالمراجعة.
- **بدون مراقبة إنتاج** لن نعرف بالأعطال: خيار مستقبلي (خارج PRD).

---

## 17. Security Architecture

### كيف يعمل
**مبدأ:** المتصفح غير موثوق. الأمان = **Rules + App Check + تحقق مدخلات + رؤوس HTTP + أقل صلاحية**.

| التهديد | التحكم |
|---|---|
| تجاوز صلاحيات الدور | Rules + اختبارات رفض على Emulator (القسم 9 و20) |
| إغراق النماذج/الحجز (spam) | App Check + honeypot + حدود طول + حد زمني عميل (⚠R1) |
| XSS | React يهرب المحتوى، لا `dangerouslySetInnerHTML`، CSP صارم، النصوص تُعرض كنص |
| روابط خبيثة من محتوى الإدارة (`javascript:`) | `sanitizeUrl()` يسمح بـ `https:` فقط (خريطة، سوشال، mapUrl) و`rel="noopener noreferrer"` |
| حقن رقم واتساب | الرقم أرقام فقط (قاعدة + zod)، والنص يمر بـ `encodeURIComponent` |
| Clickjacking | `frame-ancestors 'none'` في `_headers` |
| سرقة مفاتيح | لا أسرار في الكود؛ مفاتيح Firebase علنية بطبيعتها فتُقيَّد بالـ Referrers وApp Check |
| إساءة استخدام Cloudinary | قيود الـ preset + مراقبة (⚠R3) |
| تصعيد الدور | القواعد تمنع تعديل الدور لغير المدير، وللمدير نفسه |
| تسريب بيانات شخصية (الرسائل: هاتف/إيميل) | قراءة مقيدة بـ admin/reception؛ سياسة حذف دورية يديرها المدير |
| اعتماد قديم/ثغرات مكتبات | Dependabot + `npm audit` في CI |
| الإعدادات الخاطئة | فصل مشاريع Firebase (staging/prod) |
| سجل الأنشطة المزوّر | batch + تحقق `userName` (⚠R7) |

**CSP المقترحة (مفاهيمياً):** `default-src 'self'`؛ `img-src 'self' https://res.cloudinary.com data:`؛ `connect-src` يشمل نطاقات Firestore وAuth/IdentityToolkit وSecureToken وCloudinary API وApp Check؛ `frame-src https://www.google.com` للخريطة؛ `script-src 'self'` (+ نطاق reCAPTCHA عند تفعيل App Check)؛ الخطوط ذاتية الاستضافة فلا حاجة لنطاقات Google Fonts. وتُختبر بدقة لأن CSP الخاطئة تكسر Firebase.

**الخريطة:** `iframe` من `https://www.google.com/maps?q={lat},{lng}&output=embed` (دون مفتاح API) مع `loading="lazy"` و`referrerpolicy`.

### الملفات المسؤولة
`firestore.rules`، `public/_headers`، `shared/lib/sanitizeUrl.ts`، `shared/lib/whatsapp.ts`، `app/config/firebase.public.ts` (App Check)، `.github/dependabot.yml`.

### العلاقات
يحيط بكل الأقسام؛ يعتمد على 7 و8 و9 و10.

### المكتبات
firebase (App Check)، zod، DOMPurify **غير مطلوبة** (لا HTML من المستخدم).

### المخاطر
- **App Check** يضيف اعتماداً على reCAPTCHA وقد يحجب زواراً حقيقيين نادراً: يُفعَّل أولاً بوضع **المراقبة** ثم Enforcement.
- **CSP** قد تحجب خدمة مشروعة: تُجرَّب على staging.
- **بيانات شخصية:** على المالك تحديد مدة الاحتفاظ بالرسائل.

---

## 18. Performance Optimization

### كيف يعمل
**الهدف:** سلاسة على الإنترنت البطيء (PRD §10).

| المحور | التقنية |
|---|---|
| حجم الحزمة | موقع/لوحة في Chunks منفصلة؛ Route-level lazy؛ **Firestore Lite وبلا Auth في الموقع العام**؛ استيراد modular فقط؛ بلا مكتبات ثقيلة. **ميزانية:** JS الأولي للموقع ≤ ~150KB gzip (هدف تُراقبه CI). |
| الصور | `f_auto,q_auto,w_*` + `srcset/sizes` + `loading="lazy"` + `width/height` + `fetchpriority="high"` للـ Hero فقط + خلفية لونية/Skeleton أثناء التحميل |
| الخطوط | استضافة ذاتية، تجزئة عربي/لاتيني (subsets)، أوزان محدودة، `font-display: swap`، Preload للخط الحرج |
| البيانات | `limit` على كل قائمة، فهارس، `staleTime` عام ≈ دقيقتين، إعدادات تُقرأ مرة واحدة، `getCountFromServer` للعدّادات |
| العرض | Skeletons، `React.memo` للبطاقات، تجنّب re-render بتقسيم السياق |
| الحركة | CSS (transform/opacity) + IntersectionObserver، وتحترم `prefers-reduced-motion` |
| التخزين المؤقت (CDN) | `/assets/*` بـ `Cache-Control: public, max-age=31536000, immutable`؛ `index.html` بـ `no-cache` |
| الضغط | Brotli/gzip من CDN |
| اللوحة | رفع الصور بعد الضغط؛ ترقيم الصفحات؛ سحب وإفلات بـ dnd-kit (خفيف) |

**القياس:** Lighthouse CI بعتبات (Performance ≥ 90 على الجوال للرئيسية والغرفة؛ LCP < 2.5s؛ CLS < 0.1) + تقرير حجم الحزمة في كل PR.

### الملفات المسؤولة
`vite.config.ts` (manualChunks)، `public/_headers`، `shared/components/CldImage.tsx`، `styles/fonts.css`، `lighthouserc.json`.

### العلاقات
يتقاطع مع Cloudinary (10) وSEO (19) والاستضافة (21) والحالة (14).

### المكتبات
@lhci/cli، (اختياري) rollup-plugin-visualizer لتحليل الحزمة.

### المخاطر
- **تحسين مبكر مفرط:** يُقاس قبل التعقيد.
- **تعارض حدّ القراءات مع الحداثة** (⚠R4).
- **ازدواج SDK** (Lite + كامل) يرفع حجم اللوحة: مقبول لأنها حزمة منفصلة.

---

## 19. SEO Architecture

### كيف يعمل
- **العنوان والوصف** لكل صفحة ولغة عبر `SeoHead` (react-helmet-async)، المصدر: `settings` (اسم الفندق) و`pages` (نصوص) وبيانات الغرفة.
- **`hreflang`:** `ar`، `en`، و`x-default` (= `/ar`) لكل صفحة لها نظير، و`canonical` للمسار الحالي.
- **`<html lang dir>`** يُضبط دائماً.
- **Open Graph / Twitter Card:** `og:title/description/image(Cloudinary w_1200)/url/locale`.
- **JSON-LD `Hotel`** من الإعدادات: `name`, `address`, `geo(lat,lng)`, `telephone`, `starRating`, `checkinTime`, `checkoutTime`, `image`, `url`, `sameAs` (السوشال). (يُحقن في الرئيسية والتواصل.)
- **`robots.txt`:** `Disallow: /admin`، ورابط الـ sitemap. وصفحات اللوحة `noindex`.
- **`sitemap.xml`:** يولَّده `scripts/generate-sitemap.ts` وقت البناء: الصفحات الثابتة × اللغتين مع `xhtml:link` للنظير، وغرف `visible` (يقرأها من Firestore عبر REST العام). **الحد:** غرفة جديدة لا تدخل الـ sitemap حتى إعادة البناء (⚠R2).
- **الأقسام المعطّلة** (`faq`, `nearby`) خارج الـ sitemap والتنقل.
- **صفحة 404:** `noindex`.

**الحدود الموثّقة (⚠R2):** لأنه SPA، فالـ meta الخاص بكل غرفة يُحقن بعد التنفيذ: يلتقطه Googlebot غالباً، **لكن لا تلتقطه معاينات واتساب/فيسبوك** (ستعرض الـ meta الافتراضي). الحل الكامل في المرحلة 2 (Pages Function).

### الملفات المسؤولة
`index.html`، `shared/components/SeoHead.tsx`، `app/providers/SeoProvider.tsx`، `shared/lib/jsonld.ts`، `scripts/generate-sitemap.ts`، `public/robots.txt`.

### العلاقات
تقرأ من `SettingsProvider` وصفحات الغرف، وتعتمد على التوجيه (13) وصور Cloudinary (10) وخط أنابيب البناء (21).

### المكتبات
react-helmet-async.

### المخاطر
- **عدم فهرسة صحيحة** لمحتوى ديناميكي (⚠R2).
- **sitemap قديم** حتى إعادة البناء: يمكن جدولة بناء ليلي من CI.
- **تعارض hreflang** إن تغيّر slug (⚠R8).

---

## 20. Testing Architecture

### كيف يعمل

| المستوى | الأداة | ما يغطّيه |
|---|---|---|
| **Unit** | Vitest | `buildWhatsAppUrl`، `cloudinaryUrl`، `slugify`، `useLocalized`، `sanitizeUrl`، مصفوفة الصلاحيات، مخططات zod، `mapFirebaseError` |
| **Component** | Testing Library | `RoomCard` (سعر/«السعر عند الاستفسار»)، `WhatsAppButton` (إخفاء عند غياب الرقم)، `RoleGate`، نماذج الزوار (honeypot)، `QueryState` |
| **Rules** | `@firebase/rules-unit-testing` + Emulator | **أهم طبقة.** كل مجموعة × كل دور × كل عملية: يُولَّد من `permissions.ts`؛ إضافة حالات رفض (حقول زائدة، `status` مرفوض، تصعيد دور، تعديل `slug`/`createdAt`، قراءة غير `visible`) |
| **Integration** | Vitest + Emulator | الـ Repositories (استعلامات + فهارس) |
| **E2E** | Playwright + Emulators | السيناريوهات أدناه |
| **Accessibility** | @axe-core/playwright | الصفحات الرئيسية في العربية والإنجليزية |
| **بصري/اتجاه** | Playwright (عرض 360px و1280px) | سلامة RTL/LTR وعدم الكسر عند التبديل |
| **أداء** | Lighthouse CI | الميزانيات (القسم 18) |

**تتبّع معايير القبول:**

| معيار PRD | الاختبار |
|---|---|
| 1. تعديل غرفة يظهر بالموقع | E2E: محرر يعدّل السعر ← الزائر يرى القيمة (بعد انتهاء `staleTime` أو إعادة تحميل) |
| 2. زر الحجز | E2E: يعترض `window.open` ويتحقق من الرابط بلغة الصفحة + مستند `bookingClicks` |
| 3. صلاحيات الأدوار «حتى مباشرة عبر Firestore» | Rules tests (editor ⇢ messages/settings مرفوض، reception ⇢ rooms مرفوض) |
| 4. الرأي لا يظهر قبل الموافقة | Rules + E2E |
| 5. تعطيل الأسئلة الشائعة | E2E: يختفي المسار والتنقل |
| 6. سجل النشاط | Integration + E2E |
| 7. RTL على الجوال والتبديل | بصري + E2E |

**البيانات الاختبارية:** `tests/fixtures` (مستخدمون بالأدوار الثلاثة، غرف ظاهرة ومخفية...). بدون بيانات إنتاج.

**في CI (كل PR):** Lint → Typecheck → Unit/Component → Rules + Integration (Emulator) → Build → E2E smoke → Lighthouse (اختياري ليلي).

### الملفات المسؤولة
`tests/*`، `vitest.config.ts`، `playwright.config.ts`، `firebase.json` (emulators)، `.github/workflows/ci.yml`.

### العلاقات
يحرس القسم 9 (القواعد) والقسم 8 (المصفوفة) ومعايير PRD §11.

### المكتبات
vitest، @testing-library/react، jsdom، @firebase/rules-unit-testing، firebase-tools، @playwright/test، @axe-core/playwright، @lhci/cli.

### المخاطر
- **بطء E2E مع Emulator:** يُحصر على سيناريوهات القبول.
- **اختبارات هشّة على النصوص:** تعتمد على `data-testid` لا على النص.
- **التقاط App Check في الاختبار:** يُعطَّل في بيئة الاختبار.

---

## 21. Deployment Architecture

### كيف يعمل
**البيئات:**

| البيئة | Firebase | Cloudinary | الاستضافة |
|---|---|---|---|
| Local | Emulators | preset تطوير | `vite dev` |
| Staging | مشروع مستقل | preset/مجلد مستقل | Cloudflare Pages (Preview/فرع) |
| Production | مشروع مستقل | preset الإنتاج (`hotel-palace/`) | Cloudflare Pages |

(اختيار Cloudflare Pages من بين خياري PRD: نطاق ترددي غير محدود في الخطة المجانية ودعم `_headers/_redirects`. Netlify بديل مكافئ.)

**خط الأنابيب:**
1. **PR:** lint، typecheck، اختبارات، Rules، build، E2E smoke.
2. **دمج في `main`:** نشر تلقائي إلى **Staging**.
3. **وسم إصدار:** نشر إلى **Production** بعد **موافقة يدوية**.
4. **القواعد والفهارس:** وظيفة منفصلة `rules-deploy` (`firebase deploy --only firestore:rules,firestore:indexes`) تُنفَّذ **قبل** نشر الواجهة عند تغيّرها، ولا تُنشر يدوياً.
5. **بناء ليلي (اختياري):** لتحديث `sitemap.xml` (⚠R2).

**الإعداد:**
- متغيرات `VITE_*` تُضبط في إعدادات الاستضافة لكل بيئة (وتُدمج وقت البناء؛ تغييرها = إعادة بناء).
- `public/_redirects`: `/* /index.html 200` (SPA fallback).
- `public/_headers`: رؤوس الأمان + CSP + التخزين المؤقت (القسمان 17 و18).
- النطاق وTLS من الاستضافة.

**التراجع (Rollback):** Cloudflare Pages يتيح العودة لنشر سابق فوراً؛ القواعد تُعاد من Git (إصدار سابق + نشر).

**تشغيل أولي (Runbook):**
1. إنشاء مشروع Firebase + قاعدة Firestore (اختيار الموقع بعناية، ⚠R10) + تفعيل Email/Password.
2. إنشاء المدير الأول (Auth + `users/{uid}` من Console).
3. نشر القواعد والفهارس.
4. إنشاء Cloudinary preset (القسم 10).
5. تفعيل App Check (مراقبة ثم Enforcement) وتقييد مفتاح API بالـ Referrers.
6. ضبط متغيرات البيئة ونشر الواجهة.
7. إدخال إعدادات الفندق من اللوحة (الواتساب، الإحداثيات، الأقسام...).

**النسخ الاحتياطي (⚠R4):** `scripts/backup-firestore.ts` يُشغَّل محلياً (Admin SDK بمفتاح خدمة **خارج المستودع**) لتصدير JSON دوري (شهرياً مبدئياً). التصدير المُدار وPITR يتطلبان Blaze.

**المراقبة:** تنبيهات استهلاك Firebase وCloudinary، وفحص يدوي أسبوعي للحصة في البداية.

### الملفات المسؤولة
`.github/workflows/*`، `firebase.json`، `public/_headers`، `public/_redirects`، `scripts/*`، `.env.example`.

### العلاقات
ينفّذ ما في 9 و17 و18 و19، ويعتمد على 20 كبوابة جودة.

### المكتبات
firebase-tools، (Wrangler اختياري لـ Cloudflare).

### المخاطر
- **ترتيب النشر:** واجهة جديدة تحتاج قاعدة/فهرس لم يُنشر بعد ← أخطاء. لذلك القواعد أولاً.
- **متغيرات بيئة خاطئة بين البيئات:** فصل المشاريع يمنع كتابة staging على الإنتاج.
- **مفتاح الخدمة** الخاص بالنسخ الاحتياطي: يُحفظ خارج المستودع ويُحدَّد بصلاحية قراءة فقط.
- **حصة Spark** (⚠R4) والتوقف المفاجئ.
- **إتاحة الخدمات من سوريا** (⚠R10).

---

</div>

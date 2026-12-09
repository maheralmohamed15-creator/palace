# دليل الإعداد والنشر — فندق القصر (Hotel Palace)

## 1. إعداد Firebase (مجهّز عبر AI Studio)
- تم إنشاء قاعدة بيانات Cloud Firestore ونشر قواعد الأمان (`firestore.rules`) تلقائياً.
- أول مدير نظام معرّف مسبقاً في قواعد الأمان يمكنه تسجيل الدخول بحساب Google (`maheralmohamed15@gmail.com`) في `/admin/login` ليتم إنشاء ملفه تلقائياً كـ `admin`.
- **تفعيل البريد وكلمة المرور (اختياري لإضافة موظفين بالبريد):** افتح Firebase Console → Authentication → Sign-in method → فعّل **Email/Password** بالإضافة إلى **Google**.
- **نشر الفهارس المركبة (للإنتاج مع بيانات كبيرة):**
  ```bash
  firebase deploy --only firestore:indexes
  ```

## 2. إعداد تخزين ورفع الصور (ImageKit)
يستخدم الموقع خدمة **ImageKit** لتخزين الصور وعرضها، مع حفظ الروابط وبيانات الصور فقط في Firestore (دون استخدام Firebase Storage).

1. من لوحة تحكم ImageKit → **Developer Options**، انسخ القيم الثلاث التالية وأضفها في متغيرات البيئة / Secrets:
   - `VITE_IMAGEKIT_PUBLIC_KEY` (المفتاح العام — متاح للواجهة الأمامية)
   - `VITE_IMAGEKIT_URL_ENDPOINT` (نقطة النهاية، مثال: `https://ik.imagekit.io/your_id`)
   - `IMAGEKIT_PRIVATE_KEY` (المفتاح الخاص — **على الخادم فقط**، يُمنع إضافته ببادئة `VITE_`)
2. تنظيم المجلدات التلقائي داخل ImageKit:
   - `hotel-palace/rooms` — صور الغرف والأجنحة
   - `hotel-palace/gallery` — صور المعرض العام
   - `hotel-palace/facilities` — صور المرافق وصفحة عن الفندق
   - `hotel-palace/general` — الشعار وصورة الغلاف الرئيسية وصورة النبذة
3. نقاط الخادم الآمنة (`server.ts`):
   - `GET /api/media/imagekit-auth`: يتحقق من جلسة الموظف ودوره (`admin` أو `editor`) عبر Firebase ثم يولّد توقيع الرفع المؤقت باستخدام `IMAGEKIT_PRIVATE_KEY`.
   - `POST /api/media/imagekit-delete`: يتحقق من صلاحيات الموظف ويحذف الصورة من ImageKit بأمان من جهة الخادم.
4. متغيرات اختيارية إضافية:
   - `VITE_SITE_URL` (رابط الموقع الرسمي لتوليد `canonical` و `sitemap.xml`)
   - `VITE_APPCHECK_SITE_KEY` (اختياري لتفعيل Firebase App Check مع reCAPTCHA v3)

## 3. البناء والتشغيل
- التطوير: `npm run dev` (يشغّل خادم Express مع Vite على المنفذ `3000`)
- البناء: `npm run build`
- التشغيل في الإنتاج: `npm start` (`NODE_ENV=production node server.ts`)
- لتحديث `sitemap.xml` قبل النشر:
  ```bash
  npx tsx scripts/generate-sitemap.ts
  ```

## 4. الاختبارات والتحقق
```bash
npm test
npm run lint:rules
npm run build
```

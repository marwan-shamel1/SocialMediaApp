# SocialMediaApp Backend

Backend تعليمي مبني بـNode.js ES modules وExpress 5 وMariaDB/MySQL باستخدام `mysql2/promise` وPromise Pool.

## التشغيل المحلي

1. ثبّت dependencies باستخدام `npm install`.
2. انسخ `.env.example` إلى `.env`، ثم اضبط بيانات قاعدة البيانات و`JWT_SECRET`.
3. تأكد أن قاعدة البيانات `blogapp` موجودة، وأن migrations الموجودة في `src/DB/migrations` طُبقت.
4. شغّل الخادم بـ`npm run start:dev`.
5. شغّل الاختبارات بـ`npm test`.

الخادم لا يبدأ الاستماع على `PORT` قبل نجاح اختبار اتصال قاعدة البيانات. لا ترفع ملف `.env` إلى Git. `DB_PASSWORD` يمكن أن تكون فارغة فقط إذا كانت قاعدة البيانات المحلية مضبوطة بدون كلمة مرور.

## متغيرات البيئة

| المتغير | الاستخدام |
| --- | --- |
| `JWT_SECRET` | سر عشوائي قوي وفريد، لا يقل عن 32 bytes. |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | إعدادات قاعدة البيانات. |
| `DB_CONNECTION_LIMIT` | الحد الأعلى لاتصالات الـPool؛ الافتراضي 10. |
| `PORT` | منفذ Express؛ الافتراضي 3000. |
| `CORS_ORIGINS` | Origins مسموحة مفصولة بفواصل؛ الافتراضي `http://localhost:5173,http://127.0.0.1:5173`. |
| `JSON_BODY_LIMIT` | أقصى حجم JSON body؛ الافتراضي `1mb`. |

## Authentication وSecurity

المسارات المحمية تتطلب Header بالشكل `Authorization: Bearer <accessToken>`. الـJWT يتحقق باستخدام HS256. `GET /user/:id/profile` و`GET /user/:id/blogs` يدعمان Token اختياريًا؛ لو أُرسل Token غير صالح يرجع endpoint خطأ مصادقة.

تُطبّق CORS وفق `CORS_ORIGINS`، وتُضاف security headers بواسطة Helmet. يوجد حد 10 طلبات لكل IP خلال 15 دقيقة على `POST /auth/signup` و`POST /auth/login`. أخطاء التطبيق والـMalformed JSON والـ404 ترجع JSON موحدًا، وأخطاء 5xx لا تكشف تفاصيل داخلية للعميل.

## API Routes

### Authentication

- `POST /auth/signup` — إنشاء حساب. Body: `firstName`, `middleName`, `lastName`, `email`, `password`, `confirmpassword`.
- `POST /auth/login` — تسجيل دخول. Body: `email`, `password`؛ الاستجابة الناجحة تتضمن `accessToken` وبيانات مستخدم آمنة.

### Users وFollows

- `GET /user/search?searchKey=<text>&page=1&limit=10` — بحث المستخدمين مع Pagination.
- `GET /user/:id/profile` — الملف الشخصي، عدد المتابعين والمتابَعين، و`isFollowing` عند إرسال Token صالح.
- `GET /user/:id/blogs?page=1&limit=10` — منشورات مستخدم محدد؛ `isLiked` متاح مع Token صالح.
- `GET /user/me/blogs?page=1&limit=10` — منشورات صاحب الـToken.
- `PATCH /user/:id` و`DELETE /user/:id` — تعديل أو حذف الحساب نفسه فقط.
- `POST /user/:id/follow` و`DELETE /user/:id/follow` — متابعة أو إلغاء متابعة.
- `GET /user/:id/followers?page=1&limit=10` و`GET /user/:id/following?page=1&limit=10` — قوائم العلاقات مع Pagination.

### Blogs وFeed وInteractions

- `POST /blog/create` — إنشاء Blog (JWT مطلوب). Body: `title`, `content`.
- `GET /blog/list?page=1&limit=10` — قائمة المنشورات؛ Token اختياري لإضافة `isLiked`.
- `GET /blog/search?searchKey=<text>&page=1&limit=10` — بحث المنشورات.
- `GET /blog/feed?page=1&limit=10` — Feed منشورات الحسابات التي يتابعها المستخدم (JWT مطلوب).
- `GET /blog/:id` — منشور واحد؛ Token اختياري.
- `PATCH /blog/:id` و`DELETE /blog/:id` — تعديل/حذف منشور صاحبه فقط.
- `POST /blog/:id/like` و`DELETE /blog/:id/like` — Like أو إزالته (JWT مطلوب).
- `GET /blog/:id/likes?page=1&limit=10` — قائمة الـLikes لمنشور واحد.
- `GET /blog/:id/comments?page=1&limit=10` — تعليقات منشور واحد.
- `POST /blog/:id/comments` — إضافة تعليق (Body: `content`, JWT مطلوب).
- `PATCH /blog/comments/:commentId` — تعديل تعليق صاحبه (Body: `content`, JWT مطلوب).
- `DELETE /blog/comments/:commentId` — حذف تعليق صاحبه أو صاحب المنشور (JWT مطلوب).

### Notifications

كل مسارات الإشعارات تتطلب JWT:

- `GET /notification/list?page=1&limit=10` — إشعارات المستخدم الحالي فقط.
- `GET /notification/unread-count` — عدد غير المقروء.
- `PATCH /notification/:id/read` — تعليم إشعار واحد للمستخدم الحالي كمقروء.
- `PATCH /notification/read-all` — تعليم كل إشعارات المستخدم الحالي كمقروءة.

### Pagination وResponses

`page` و`limit` اختياريان؛ الافتراضي `page=1&limit=10` والحد الأعلى `limit=100`. استجابات القوائم تتضمن عادةً `data` وبيانات `pagination` مثل `totalItems` و`totalPages`. معظم الاستجابات تتضمن `message`. أخطاء التحقق ترجع HTTP 400، وأخطاء الملكية التي يجب ألا تكشف وجود مورد لشخص آخر ترجع 404.

## الاختبارات

تشغّل `npm test` اختبارات Node.js المدمجة، وتشمل JWT required/optional، CORS preflight، security headers، malformed JSON، JSON 404، وRate Limiting. اختبار الـRate Limiting يرسل محاولات Login فعلية لا تُنشئ بيانات، لذلك يجب أن تكون MariaDB شغالة وأن تكون إعدادات `.env` صحيحة. الاختبارات الحالية لا تنشئ حسابات أو Blogs تجريبية؛ اختبارات التكامل الشاملة لعمليات CRUD والصلاحيات تظل خطوة إضافية قبل الإطلاق.

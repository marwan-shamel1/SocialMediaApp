# خيارات استضافة MySQL لمشروع SocialMediaApp على Vercel

**أنسب بداية قليلة التكلفة للمشروع هي TiDB Cloud Starter**؛ فهو يقبل MySQL protocol ويقدم حصة مجانية، لكن TiDB ليس MySQL Server حرفيًا، لذلك يجب اختبار الـschema والاستعلامات قبل نقل قاعدة البيانات. لو شرطك قاعدة MySQL فعلية، Railway أبسط للتجربة، وDigitalOcean خيار مُدار مدفوع بسعر معلن.

## المقارنة

| الخدمة | نوع قاعدة البيانات والتكلفة المعلنة | ملاءمتها للمشروع | القيود المهمة |
|---|---|---|---|
| **TiDB Cloud Starter** | قاعدة مُدارة متوافقة مع MySQL protocol. الخطة المجانية تشمل حتى 5 GiB من row storage و50 مليون Request Units شهريًا لكل instance مؤهل، ولا تتطلب بطاقة ائتمان ضمن الحصة. [1] | أفضل نقطة بداية لتجربة نشر الـAPI على Vercel من غير اشتراك قاعدة بيانات شهري. يمكن الاتصال بها باستخدام MySQL client مع TLS. [1] [3] | ليست MySQL مطابقة بالكامل؛ بعض خصائص MySQL غير مدعومة. الوصول للحصة قد يمنع اتصالات جديدة حتى تجديد الحصة أو رفع حد الإنفاق. تتطلب TLS وusername مسبوقًا بالـinstance prefix، ولذلك يلزم ضبط الاتصال واختبار استيراد الـschema. [2] [3] [4] |
| **Railway MySQL** | MySQL منشورة من صورة MySQL الرسمية. خطة Railway المجانية قيمتها $0 وبها $5 استخدام شهري، لكن مواردها محدودة ويمكن للخدمات أن تنام عند الخمول. خطة Hobby سعرها $5 شهريًا، ويُحسب ما يزيد عن الرصيد المضمن حسب الاستهلاك. [5] [6] | أقرب خيار لقاعدة MySQL فعلية وسهل التجهيز. يمكن فتح TCP Proxy للاتصال بها من خارج Railway، مثل Vercel. [5] [7] | فتح TCP Proxy يجعل قاعدة البيانات متاحة عبر الإنترنت ويُحسب عليه network egress. الخطة المجانية مناسبة للتجربة، لا أفترض منها توافرًا دائمًا أو تكلفة صفرية مضمونة. [5] [6] |
| **DigitalOcean Managed MySQL** | قاعدة MySQL مُدارة. تبدأ Standard single-node من **$15 شهريًا** لعقدة بذاكرة 1 GiB؛ هذا الخيار ليس عالي التوافر. [8] | مناسبة لو تريد MySQL مُدارة مع سعر شهري واضح بدلًا من إدارة MySQL بنفسك. | عليها تكلفة شهرية من البداية؛ خيارها الاقتصادي ليس إعداد High Availability. ستظل بحاجة إلى إعداد الوصول الآمن من Vercel وإدارة بيانات الاتصال. [8] |

## التوصية للمشروع

ابدأ بـ**TiDB Cloud Starter** لو الأولوية أن تنشر نسخة تعليمية بأقل تكلفة وتحافظ على استخدام `mysql2` وMySQL protocol. قبل نقل البيانات، أنشئ نسخة تجريبية واختبر جداول المشروع وعمليات التسجيل، المنشورات، المتابعة، اللايكات والتعليقات. TiDB يوثق توافقًا واسعًا مع MySQL، لكنه يذكر أيضًا خصائص غير مدعومة، فلا ننقل قاعدة البيانات الأصلية مباشرة قبل الاختبار. [1] [3]

لو هدفك أن تتعلم على **MySQL Server نفسه** وتقبل احتمالية قيود النوم والاستخدام في الخطة المجانية، جرّب Railway. لو تحتاج خدمة MySQL مُدارة مدفوعة بسعر منشور وتقبل بدء التكلفة عند $15 شهريًا، اختَر DigitalOcean.

## ما يلزم قبل النشر

إعداد المشروع المحلي الحالي يستخدم `DB_HOST=localhost`، لذلك نسخة Vercel لن تتمكن من الوصول إلى قاعدة البيانات الموجودة على جهازك. بعد اختيار الاستضافة، نحتاج نقل الـschema والبيانات المطلوبة إلى قاعدة خارجية، ثم إضافة إعدادات DB و`JWT_SECRET` في Environment Variables بمشروع الـBackend على Vercel، وليس في Git أو ملف `.env` مرفوع.

كود المشروع يستخدم `mysql2/promise` مع connection pool حدّه الافتراضي 10. Vercel Functions قد تنشئ أكثر من instance وتتعامل مع طلبات متزامنة؛ لذلك نضبط حجم الـpool والـregion لتقليل الاتصالات والـlatency، ونستخدم TLS إذا اخترنا TiDB Starter. Vercel يوصي بتشغيل الـFunctions في منطقة قريبة من قاعدة البيانات. [4] [9] [10]

بعد تجهيز القاعدة، يكون ترتيب النشر: استيراد نسخة اختبارية، ضبط أسرار الـBackend، نشر واختبار `/health`، ثم ضبط `CORS_ORIGINS` بعنوان الواجهة، ونشر الـFrontend مع `VITE_API_BASE_URL` الذي يشير إلى رابط الـAPI.

## المراجع

[1]: https://docs.pingcap.com/tidbcloud/select-cluster-tier/ "TiDB Cloud plan selection and free quotas"
[2]: https://docs.pingcap.com/tidbcloud/serverless-limitations/ "TiDB Cloud Starter limitations and quotas"
[3]: https://docs.pingcap.com/tidb/stable/mysql-compatibility/ "TiDB MySQL compatibility"
[4]: https://docs.pingcap.com/tidbcloud/secure-connections-to-serverless-clusters/ "TLS connections to TiDB Cloud Starter"
[5]: https://docs.railway.com/databases/mysql "Railway MySQL database"
[6]: https://docs.railway.com/pricing/plans "Railway pricing plans"
[7]: https://docs.railway.com/networking/tcp-proxy "Railway TCP Proxy"
[8]: https://docs.digitalocean.com/products/databases/mysql/details/pricing/ "DigitalOcean Managed MySQL pricing"
[9]: https://vercel.com/docs/functions "Vercel Functions"
[10]: https://vercel.com/docs/functions/configuring-functions/region "Configuring Vercel Function regions"

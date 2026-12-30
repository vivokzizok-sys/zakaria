# ZAKARIA STUDIO · Z — Digital Universe

موقع شخصي عربي لزكرياء من الجزائر مع واجهتين إنجليزية وفرنسية. يبدأ بشعار Z ثلاثي الأبعاد، ويمرّ بتجارب الخدمات، ثم معرض أعمال وطلب مشروع. تُعرض تجارب Studio Lab عند عدم وجود أعمال منشورة. لا تُضاف أعمال افتراضية إلى قاعدة البيانات.

[معاينة Vercel المحمية](https://zakaria-kmyhmtmt6-zak-d540.vercel.app/) · [دخول المالك](https://zakaria-kmyhmtmt6-zak-d540.vercel.app/admin/login) · [حالة التنفيذ](PROJECT_STATUS.md)

## تشغيل محلي

استخدم Node.js 24 وnpm من جذر المستودع.

```sh
npm ci
npm run dev
```

افتح [الموقع المحلي](http://localhost:3000) أو [الإدارة](http://localhost:3000/admin). يعمل التصفح بلا بيانات اعتماد. الحفظ والمصادقة يتطلبان ربط Firebase. لا تُكتب طلبات العميل ولا تُرسل رسائل عندما تكون الخدمة غير مهيأة. يمكن للزائر نسخ الملخص.

```sh
npm run typecheck
npm test
npm run build
npm start
```

## إضافة عمل

من إعدادات الإدارة يمكن حفظ رقم واتساب بالصيغة الدولية. دون رقم يعرض قسم التواصل خيار مشاركة رابط الصفحة عبر واتساب، أو مشاركة الملخص عند مراجعة الطلب. مع الرقم يتحول الزر إلى محادثة مباشرة مع المالك.

بعد استكمال [الربط](docs/firebase-setup.md) سجّل دخول المالك عبر `/admin`، ثم اختر **المشاريع ← إضافة مشروع**. أدخل رابط HTTPS عامًا إذا أردت جلب البيانات. راجع الغلاف، واكتب اسمًا ومسارًا فريدًا ووصفًا وتصنيفًا ونصًا بديلًا. أضف الوسائط والتقنيات والتفاصيل، ثم احفظ كمسودة أو انشر. يُنشئ النشر رابطًا من نوع `/work/[slug]` ويضيفه إلى خريطة الموقع. راجع [دليل المالك](docs/admin-guide.md) لباقي العمليات.

## الرسم

تُعرض صورة WebP من Blender لحين جاهزية الرسم التفاعلي أو عند تعذره. شغّل من جذر المشروع مع Blender 4.5 LTS المضاف إلى المسار.

```sh
blender -b --factory-startup --python-exit-code 1 -P scripts/blender/core.py
node -e "require('sharp')('assets/renders/core.png').webp({quality:94}).toFile('public/core.webp')"
node scripts/social.mjs
```

يحفظ السكريبت ملف المصدر في `assets/blender` وينتج GLB في `assets/models` و`public/assets`. يحتاج توليد صورة المشاركة إلى Chrome. يحوي [وصف البنية](docs/architecture.md) منطق الكاميرا وتوليد الخامات.

## الاختبارات

مع الخادم المحلي وChrome على الجهاز، نفّذ في نافذة أخرى.

```sh
node tests/site.mjs
node tests/work-browser.mjs
node scripts/sheets.mjs
node scripts/type-study.mjs
```

تُحفظ اللقطات والتقارير الخام في `qa/cinematic/` خارج Git. يستخدم اختبار المعرض بيانات مصطنعة ومسارات معزولة. راجع [دليل المحاكيات](docs/firebase-setup.md) لتهيئة Java وFirebase CLI. لا تُشغّل اختبارات الإدارة على الإنتاج.

## التوثيق

- [المراجع](docs/design-research.md) و[الإخراج الفني](docs/creative-direction.md) و[الأصول والرخص](docs/assets-licenses.md)
- [الأمان](docs/security-report.md) و[الأداء](docs/performance-report.md) و[نتائج القبول](docs/testing-report.md)
- [النشر والاسترجاع](docs/deployment.md) و[القيود المتبقية](docs/remaining-blockers.md)

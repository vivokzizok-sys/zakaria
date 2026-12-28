# مراجع تجربة التمرير

- [Libraries.dev](https://libraries.dev/beam) استخدمت حزمة border-beam 1.4.1 مباشرة في beam.js، بترخيص MIT مرفق في public/border-beam-LICENSE.txt.
- [beUI](https://beui.dev/components/motion/tilt-card) أعدت تنفيذ نمط ميل البطاقة والانعكاس وفق موضع المؤشر باستخدام DOM و CSS.
- [HorizonX](https://horizonx.so/blog/scroll-animation-without-scroll-hijacking) تمرير طبيعي ومعرض مثبت ومسار مختصر للخروج منه.
- [Transitions.dev](https://transitions.dev/) و[Bencho](https://bencho.dev/) تداخل البطاقات وظهور النصوص.
- [BoardUI](https://www.boardui.com/) و[UIArc](https://uiarc.dev/) اختيار الثيمات على شكل خيارات واضحة.
- [MotionSites](https://motionsites.co/) و[Kobra](https://kobra.systems/) مراجعة للمشهد الافتتاحي وتفاعل البطاقات.
- [EvilCharts](https://evilcharts.com/docs) مرجع بصري لمؤشر النسب الدائري في حاسبة الأتمتة. الحساب والرسم محليان.

المجسمات الخمسة مرسومة داخل models.js باستخدام Three.js. لا تتطلب تحميل أصول خارجية. عند طلب تقليل الحركة تتوقف حركة التمرير وتظل الأسهم وأزرار اختيار الخدمة متاحة.

## رحلة رائد الفضاء

استُخدمت GSAP وScrollTrigger لربط حركة الكاميرا والرائد بموضع التمرير الطبيعي عبر الأقسام، مع الاستفادة من [أمثلة HorizonX](https://horizonx.so/collections/gsap-animations) ودليل التمرير المذكور أعلاه. مسار الحركة والمجسّم المفصلي في voyage.js وpilot.js من تنفيذ المشروع. يبدأ المشهد بصورة مقربة ويعبر ومضة إلى مجسّم WebGL. إذا كان تقليل الحركة مفعّلًا أو WebGL غير متاح، يظل المحتوى قابلًا للتصفّح دون الرحلة المتحركة.

/* NutFit — lab reference ranges, unit conversion, classification and nutrition advice (adults, non-pregnant).
   Pure data + functions (also loadable in Node for tests). Sources listed in REFS and on references.html. */
(function (root) {
  'use strict';
  const n = v => { v = String(v == null ? '' : v).trim().replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
    if (/^\d{1,3}([,،٬]\d{3})+$/.test(v)) v = v.replace(/[,،٬]/g, ''); // thousands separator: 1,250 → 1250
    v = parseFloat(v.replace(/[٫،,]/g, '.')); return isFinite(v) ? v : NaN; };
  const normU = u => String(u || '').toLowerCase().replace(/\s+/g, '').replace(/[µμ]/g, 'u').replace('mcg', 'ug').replace('iu/ml', 'iu/ml').replace('/litre', '/l').replace('/liter', '/l');
  // unit: [id, label, toStd(v)]
  const MGDL = (f, lbl = 'mmol/L') => [['mg/dL', 'mg/dL', v => v], [lbl, lbl, v => v * f]];
  // tips library (deduplicated in the combined plan)
  const T = {
    weight: 'لو عندك وزن زيادة، نزول ٥–١٠٪ من وزنك بيحسّن السكر والدهون والكبد بشكل واضح. ابدأ بـ<a href="today.html">يومي</a> و<a href="diary.html">يوميات الأكل</a>.',
    sugar: 'قلل السكر المضاف: العصائر، والمشروبات الغازية والمحلاة، والحلويات.',
    refined: 'بدّل النشويات البيضاء (العيش الأبيض، والأرز الأبيض، والمكرونة) بالحبوب الكاملة (عيش بلدي أو أسمر، شوفان، برغل)، وخليها ربع الطبق.',
    fiber: 'زوّد الألياف لحد ٢٥–٣٠ جم في اليوم: خضار في كل وجبة، وبقوليات (فول، عدس، حمص)، وفاكهة بقشرها.',
    walk: 'امشي ١٠–١٥ دقيقة بعد الوجبات، وخلي نشاطك ١٥٠ دقيقة في الأسبوع على الأقل. شوف <a href="steps.html">عدّاد الخطوات</a> و<a href="hiit.html">HIIT</a>.',
    protein: 'ابدأ الوجبة بالخضار والبروتين قبل النشويات، ده بيقلل ارتفاع السكر بعد الأكل.',
    satfat: 'قلل الدهون المشبعة: السمن، والزبدة، والقشطة، واللحوم المصنعة، وجلد الفراخ، واطبخ بزيت الزيتون بدالها.',
    solfiber: 'كل ألياف ذائبة كل يوم: طبق شوفان، أو بقوليات، أو تفاحة أو جوافة. بتساعد تنزّل الكوليسترول الضار.',
    fish: 'كل سمك دهني (سلمون، سردين، ماكريل) مرتين في الأسبوع.',
    nuts: 'حفنة مكسرات غير مملحة (حوالي ٣٠ جم) في اليوم بدل التسالي.',
    smoke: 'لو بتدخن، الإقلاع عن التدخين بيرفع الكوليسترول النافع وبيحمي القلب.',
    sun: 'اتعرض للشمس ١٠–٢٠ دقيقة على الدراعين والرجلين كذا مرة في الأسبوع، مع الحذر من حروق الشمس.',
    vitdfood: 'أكلات فيها فيتامين د: السمك الدهني، وصفار البيض، والألبان المدعمة.',
    vitdhigh: 'لو بتاخد مكمل فيتامين د، راجع الجرعة مع دكتورك أو الصيدلي، لأن الجرعات العالية لفترة طويلة ممكن تضر.',
    iron: 'مصادر الحديد: لحوم حمراء قليلة الدهن، وكبدة مرة في الأسبوع، وعدس وفول وحمص وسبانخ.',
    vitc: 'كل فيتامين سي مع أكل الحديد (ليمون، برتقال، فلفل، جوافة)، لأنه بيزوّد امتصاصه.',
    tea: 'اشرب الشاي والقهوة بعد الأكل بساعة على الأقل، لأنهم بيقللوا امتصاص الحديد.',
    ironhigh: 'ماتاخدش مكملات حديد أو فيتامينات فيها حديد من غير ما دكتورك يطلب.',
    b12food: 'فيتامين B12 موجود في الأكل الحيواني بس: لحوم، وكبدة، وسمك، وبيض، وألبان. لو نباتي هتحتاج مكمل.',
    purine: 'قلل الكبدة والكلاوي واللحوم الحمراء والمأكولات البحرية، والمشروبات المحلاة.',
    water: 'اشرب مية كفاية على مدار اليوم. هدفك محسوب في <a href="today.html#water">يومي</a>.',
    dairy: 'الألبان قليلة الدسم اختيار كويس لو حمض اليوريك عالي.',
    gradual: 'نزّل وزنك بالتدريج، ابعد عن الرجيم القاسي والصيام الطويل جدًا لأنهم ممكن يرفعوا اليوريك.',
    fructose: 'قلل الفركتوز (العصائر، والمشروبات المحلاة، والعسل الكتير)، لأنه بيتحول لدهون في الكبد.',
    coffee: 'القهوة من غير سكر (٢–٣ فناجين في اليوم) مرتبطة بصحة أحسن للكبد، لو مفيش مانع طبي.',
    herbs: 'ابعد عن أعشاب ومكملات «التخسيس» من غير استشارة، لأن بعضها بيأذي الكبد.',
    protcare: 'ماتزوّدش البروتين ولا تاخد مكملات بروتين أو كرياتين قبل ما دكتورك يطمنك على الكلى.',
    nsaid: 'ابعد عن المسكنات زي الإيبوبروفين والديكلوفيناك من غير استشارة، لأنها ممكن تأثر على الكلى.',
    salt: 'قلل الملح والمخللات والجبن المالح والشوربة الجاهزة.',
    biotin: 'لو بتاخد بيوتين أو مكملات شعر وأظافر، قول لدكتورك قبل تحليل الغدة. البيوتين ممكن يغيّر النتيجة، واسأل الصيدلي توقفه قبلها بقد إيه.',
    thymed: 'لو بتاخد دوا الغدة: خده على الريق بمية، وافطر بعده بـ٣٠–٦٠ دقيقة، وخلي بينه وبين القهوة واللبن والكالسيوم والحديد ٤ ساعات.',
    iodine: 'استخدم ملح مدعم باليود، بس باعتدال.',
    hypo: 'لو بتحس برعشة أو عرق أو دوخة مع الجوع، أو بتاخد علاج سكر، كلم دكتورك. ماتطوّلش الصيام، وخلي وجباتك منتظمة وفيها بروتين.',
  };
  const M = [
    { k: 'hba1c', n: 'السكر التراكمي', en: 'HbA1c', u: [['%', '%', v => v], ['mmol/mol', 'mmol/mol', v => 0.09148 * v + 2.152]], std: '%', d: 1, lim: [3, 20], auto: v => v > 20 ? 'mmol/mol' : '%', bar: [4, 10],
      cls(v) { return v >= 6.5 ? [2, 'في نطاق السكر', 'high'] : v >= 5.7 ? [1, 'مقدمات سكر', 'high'] : [0, 'طبيعي', 'ok']; },
      info: 'متوسط السكر في آخر ٢–٣ شهور.',
      high: ['sugar', 'refined', 'fiber', 'protein', 'walk', 'weight'],
      doc: 'رقم ٦٫٥٪ أو أكتر في نطاق السكر. لازم دكتور يأكده بتحليل تاني ويقرر الخطة. ولو انت متشخّص سكر، هدفك اللي يحدده دكتورك (غالبًا أقل من ٧٪).' },
    { k: 'fbg', n: 'سكر صائم', en: 'Fasting glucose', u: MGDL(18.016), std: 'mg/dL', d: 0, lim: [20, 700], auto: v => v < 35 ? 'mmol/L' : 'mg/dL', bar: [50, 200],
      cls(v) { return v < 54 ? [2, 'منخفض جدًا', 'low'] : v < 70 ? [1, 'منخفض', 'low'] : v >= 126 ? [2, 'في نطاق السكر', 'high'] : v >= 100 ? [1, 'مقدمات سكر', 'high'] : [0, 'طبيعي', 'ok']; },
      info: 'سكر الدم بعد صيام ٨ ساعات على الأقل.',
      high: ['sugar', 'refined', 'fiber', 'protein', 'walk', 'weight'], low: ['hypo'],
      doc: 'السكر الصائم ١٢٦ أو أكتر (أو أقل من ٥٤) محتاج دكتور يقيّمه ويأكده.' },
    { k: 'tc', n: 'الكوليسترول الكلي', en: 'Total cholesterol', u: MGDL(38.67), std: 'mg/dL', d: 0, lim: [50, 600], auto: v => v < 20 ? 'mmol/L' : 'mg/dL', bar: [120, 300],
      cls(v) { return v >= 240 ? [1, 'مرتفع', 'high'] : v >= 200 ? [1, 'حدّي', 'high'] : [0, 'مرغوب', 'ok']; },
      info: 'مجموع الكوليسترول. الأهم منه تفاصيله: الضار (LDL) والنافع (HDL).',
      high: ['satfat', 'solfiber', 'nuts', 'fish', 'weight'] },
    { k: 'ldl', n: 'الكوليسترول الضار', en: 'LDL', u: MGDL(38.67), std: 'mg/dL', d: 0, lim: [10, 500], auto: v => v < 15 ? 'mmol/L' : 'mg/dL', bar: [50, 220],
      cls(v) { return v >= 190 ? [2, 'مرتفع جدًا', 'high'] : v >= 160 ? [1, 'مرتفع', 'high'] : v >= 130 ? [1, 'حدّي', 'high'] : v >= 100 ? [0, 'قريب من المثالي', 'ok'] : [0, 'مثالي', 'ok']; },
      info: 'الكوليسترول اللي بيترسّب في الشرايين. كل ما يقل أحسن للقلب.',
      high: ['satfat', 'solfiber', 'nuts', 'fish', 'weight'],
      doc: 'LDL ١٩٠ أو أكتر ممكن يكون وراثي ومحتاج دكتور وعلاج، مش أكل بس. ولو عندك سكر أو مرض قلب، الهدف بيكون أقل بكتير وبيحدده دكتورك.' },
    { k: 'hdl', n: 'الكوليسترول النافع', en: 'HDL', u: MGDL(38.67), std: 'mg/dL', d: 0, lim: [5, 150], auto: v => v < 5 ? 'mmol/L' : 'mg/dL', bar: [20, 90],
      cls(v, s) { const lo = s === 'f' ? 50 : 40; return v < lo ? [1, 'منخفض', 'low'] : v >= 60 ? [0, 'ممتاز', 'ok'] : [0, 'طبيعي', 'ok']; },
      info: 'الكوليسترول اللي بيشيل الدهون من الشرايين. كل ما يزيد أحسن.',
      low: ['walk', 'weight', 'smoke', 'nuts', 'fish', 'refined'] },
    { k: 'tg', n: 'الدهون الثلاثية', en: 'Triglycerides', u: MGDL(88.57), std: 'mg/dL', d: 0, lim: [20, 5000], auto: v => v < 20 ? 'mmol/L' : 'mg/dL', bar: [50, 400],
      cls(v) { return v >= 500 ? [2, 'مرتفعة جدًا', 'high'] : v >= 200 ? [1, 'مرتفعة', 'high'] : v >= 150 ? [1, 'حدّية', 'high'] : [0, 'طبيعية', 'ok']; },
      info: 'بتتأثر جدًا بالسكريات والنشويات المكررة.',
      high: ['sugar', 'refined', 'fish', 'walk', 'weight'],
      doc: 'الدهون الثلاثية ٥٠٠ أو أكتر بترفع خطر التهاب البنكرياس، ومحتاجة دكتور بسرعة.' },
    { k: 'vitd', n: 'فيتامين د', en: '25-OH Vitamin D', u: [['ng/mL', 'ng/mL', v => v], ['nmol/L', 'nmol/L', v => v * 0.4]], std: 'ng/mL', d: 1, lim: [2, 200], auto: v => v > 150 ? 'nmol/L' : 'ng/mL', bar: [5, 80],
      cls(v) { return v < 12 ? [2, 'نقص', 'low'] : v < 20 ? [1, 'غير كافي', 'low'] : v > 100 ? [2, 'مرتفع جدًا', 'high'] : v > 50 ? [1, 'أعلى من اللازم', 'high'] : [0, 'كافي', 'ok']; },
      info: 'مهم للعظام والعضلات والمناعة.',
      low: ['sun', 'vitdfood'], high: ['vitdhigh'],
      doc: 'النقص الواضح (أقل من ١٢) أو الارتفاع الكبير محتاج دكتور أو صيدلي يحدد جرعة العلاج ومدته.' },
    { k: 'b12', n: 'فيتامين B12', en: 'Vitamin B12', u: [['pg/mL', 'pg/mL', v => v], ['pmol/L', 'pmol/L', v => v * 1.355]], std: 'pg/mL', d: 0, lim: [50, 3000], auto: () => 'pg/mL', bar: [100, 900],
      cls(v) { return v < 200 ? [2, 'نقص', 'low'] : v < 300 ? [1, 'حدّي', 'low'] : [0, 'طبيعي', 'ok']; },
      info: 'مهم للأعصاب وتكوين الدم.',
      low: ['b12food'],
      doc: 'نقص B12 محتاج دكتور يعرف السبب ويحدد العلاج (أقراص أو حقن). ولو النتيجة حدّية، ممكن يطلب تحليل MMA للتأكيد.' },
    { k: 'ferritin', n: 'مخزون الحديد', en: 'Ferritin', u: [['ng/mL', 'ng/mL أو µg/L', v => v]], std: 'ng/mL', d: 0, lim: [1, 5000], auto: () => 'ng/mL', bar: [5, 400],
      cls(v, s) { const hi = s === 'f' ? 150 : 200; return v < 15 ? [2, 'المخزون خلص', 'low'] : v < 30 ? [1, 'مخزون منخفض', 'low'] : v > 500 ? [2, 'مرتفع جدًا', 'high'] : v > hi ? [1, 'مرتفع', 'high'] : [0, 'طبيعي', 'ok']; },
      info: 'بيقيس مخزون الحديد في الجسم. بيرتفع كمان مع الالتهابات والكبد الدهني.',
      low: ['iron', 'vitc', 'tea'], high: ['ironhigh', 'weight', 'fructose'],
      doc: 'مخزون الحديد الخالص أو المرتفع جدًا محتاج دكتور يعرف السبب، ويحدد جرعة الحديد لو محتاج. والفيريتين العالي لوحده مش كفاية لتشخيص زيادة الحديد.' },
    { k: 'hb', n: 'الهيموجلوبين', en: 'Hemoglobin', u: [['g/dL', 'g/dL', v => v], ['g/L', 'g/L', v => v / 10], ['mmol/L', 'mmol/L', v => v * 1.611]], std: 'g/dL', d: 1, lim: [3, 25], auto: v => v > 30 ? 'g/L' : 'g/dL', bar: [8, 19],
      cls(v, s) { const lo = s === 'f' ? 12 : 13, hi = s === 'f' ? 16 : 17.5; return v < 11 ? [2, 'أنيميا', 'low'] : v < lo ? [1, 'أنيميا بسيطة', 'low'] : v > hi ? [1, 'مرتفع', 'high'] : [0, 'طبيعي', 'ok']; },
      info: 'البروتين اللي بيشيل الأكسجين في الدم.',
      low: ['iron', 'vitc', 'tea', 'b12food'], high: ['water', 'smoke'],
      doc: 'الأنيميا المتوسطة لازم دكتور يعرف سببها: نقص حديد ولا B12 ولا سبب تاني. والهيموجلوبين العالي محتاج تقييم برضه.' },
    { k: 'tsh', n: 'هرمون الغدة الدرقية', en: 'TSH', u: [['mIU/L', 'mIU/L أو µIU/mL', v => v]], std: 'mIU/L', d: 2, lim: [0.005, 200], auto: () => 'mIU/L', bar: [0.1, 8],
      cls(v) { return v < 0.1 || v > 10 ? [2, v < 0.1 ? 'منخفض جدًا' : 'مرتفع جدًا', v < 0.1 ? 'low' : 'high'] : v < 0.4 ? [1, 'منخفض', 'low'] : v > 4 ? [1, 'مرتفع', 'high'] : [0, 'طبيعي', 'ok']; },
      info: 'بيعكس شغل الغدة الدرقية. المرتفع غالبًا معناه خمول، والمنخفض نشاط زيادة. الحدود بتختلف شوية حسب المعمل والسن والحمل.',
      low: ['biotin', 'thymed'], high: ['biotin', 'thymed', 'iodine'],
      doc: 'أي نتيجة غدة برة الطبيعي محتاجة دكتور. الأكل لوحده مابيعالجش الغدة.' },
    { k: 'alt', n: 'إنزيم الكبد', en: 'ALT (SGPT)', u: [['U/L', 'U/L أو IU/L', v => v]], std: 'U/L', d: 0, lim: [2, 3000], auto: () => 'U/L', bar: [5, 120],
      cls(v, s) { const up = s === 'f' ? 25 : 33; return v > 120 ? [2, 'مرتفع جدًا', 'high'] : v > up ? [1, 'أعلى من المثالي', 'high'] : [0, 'طبيعي', 'ok']; },
      info: 'المعامل غالبًا بتعتبر الطبيعي لحد ٤٠–٥٥، لكن الكلية الأمريكية لأمراض الجهاز الهضمي بتعتبر الطبيعي الصحي ٢٩–٣٣ للرجالة و١٩–٢٥ للستات. أشهر سبب للارتفاع البسيط هو الكبد الدهني.',
      high: ['weight', 'fructose', 'sugar', 'coffee', 'herbs', 'walk'],
      doc: 'إنزيم الكبد العالي جدًا (أكتر من ٣ أضعاف الطبيعي) محتاج دكتور بسرعة يعرف السبب.' },
    { k: 'uric', n: 'حمض اليوريك', en: 'Uric acid', u: [['mg/dL', 'mg/dL', v => v], ['umol/L', 'µmol/L', v => v / 59.48]], std: 'mg/dL', d: 1, lim: [0.5, 20], auto: v => v > 30 ? 'umol/L' : 'mg/dL', bar: [2, 11],
      cls(v, s) { const hi = s === 'f' ? 6 : 7; return v >= 10 ? [2, 'مرتفع جدًا', 'high'] : v > hi ? [1, 'مرتفع', 'high'] : [0, 'طبيعي', 'ok']; },
      info: 'لو عالي ممكن يسبب نقرس أو حصوات.',
      high: ['purine', 'sugar', 'water', 'dairy', 'gradual'],
      doc: 'لو عندك ألم أو تورم مفاجئ في المفاصل (خصوصًا صباع الرجل الكبير)، أو اليوريك عالي جدًا، كلم دكتورك.' },
    { k: 'creat', n: 'الكرياتينين (وظائف الكلى)', en: 'Creatinine', u: [['mg/dL', 'mg/dL', v => v], ['umol/L', 'µmol/L', v => v / 88.4]], std: 'mg/dL', d: 2, lim: [0.2, 20], auto: v => v > 20 ? 'umol/L' : 'mg/dL', bar: [0.4, 2],
      cls(v, s) { const hi = s === 'f' ? 1.1 : 1.3; return v > 1.5 ? [2, 'مرتفع', 'high'] : v > hi ? [1, 'أعلى من الطبيعي', 'high'] : [0, 'طبيعي', 'ok']; },
      info: 'بيعكس شغل الكلى. ممكن يعلى شوية مع العضلات الكبيرة، أو مكملات الكرياتين، أو الأكل الغني باللحوم قبل التحليل.',
      high: ['protcare', 'nsaid', 'salt', 'water'],
      doc: 'اسأل دكتورك عن «معدل ترشيح الكلى» (eGFR). وماتعتمدش على النظام عالي البروتين قبل ما يطمنك.' },
  ];
  const BY = Object.fromEntries(M.map(m => [m.k, m]));
  const MEDS = [['metformin', 'متفورمين (جلوكوفاج)'], ['ppi', 'دوا حموضة (أوميبرازول، إيزوميبرازول…)'], ['statin', 'دوا كوليسترول (ستاتين)'], ['thyroid', 'دوا الغدة (يوثيروكس / ليفوثيروكسين)'], ['biotin', 'بيوتين أو مكملات شعر وأظافر']];
  const MEDTIPS = {
    metformin: { k: ['b12', 'hb'], t: 'المتفورمين على المدى الطويل ممكن يقلل امتصاص B12، فالمفروض يتحلل بشكل دوري، خصوصًا لو عندك تنميل.' },
    ppi: { k: ['b12', 'ferritin', 'hb'], t: 'أدوية الحموضة لفترات طويلة مرتبطة بنقص B12 والحديد والماغنسيوم. ماتوقفهاش من نفسك، بس اسأل دكتورك لو لسه محتاجها.' },
    statin: { k: ['ldl', 'tc', 'alt'], t: 'كمّل دوا الكوليسترول بانتظام. الأكل بيكمّل العلاج ومش بديل عنه.' },
    thyroid: { k: ['tsh'], t: T.thymed },
    biotin: { k: ['tsh', 'ferritin', 'b12'], t: 'البيوتين ممكن يغيّر نتيجة تحاليل زي الغدة والفيريتين وB12، فممكن تطلع النتيجة مش حقيقية. قول لدكتورك إنك بتاخده.' },
  };
  function unitOf(m, u, v) {
    const s = normU(u); if (!s) return m.auto(v);
    for (const [id] of m.u) { const t = normU(id); if (s === t || s.replace('/l', '/l') === t) return id; }
    if (/mmol\/mol/.test(s)) return m.u.some(x => x[0] === 'mmol/mol') ? 'mmol/mol' : m.u[0][0];
    if (/mmol/.test(s)) return m.u.some(x => x[0] === 'mmol/L') ? 'mmol/L' : m.u[0][0];
    if (/nmol/.test(s)) return m.u.some(x => x[0] === 'nmol/L') ? 'nmol/L' : m.u[0][0];
    if (/pmol/.test(s)) return m.u.some(x => x[0] === 'pmol/L') ? 'pmol/L' : m.u[0][0];
    if (/umol/.test(s)) return m.u.some(x => x[0] === 'umol/L') ? 'umol/L' : m.u[0][0];
    if (/^g\/l$/.test(s)) return m.u.some(x => x[0] === 'g/L') ? 'g/L' : m.u[0][0];
    return m.auto(v);
  }
  function toStd(k, v, unit) { const m = BY[k]; v = n(v); if (!m || !isFinite(v)) return NaN; const u = m.u.find(x => x[0] === unit) || m.u[0]; const s = u[2](v); return s; }
  function inRange(k, s) { const m = BY[k]; return isFinite(s) && s >= m.lim[0] && s <= m.lim[1]; }
  function classify(k, s, sex) { const m = BY[k]; const [lvl, tag, dir] = m.cls(s, sex === 'f' ? 'f' : 'm'); return { lvl, tag, dir }; }
  function round(k, s) { const p = 10 ** BY[k].d; return Math.round(s * p) / p; }
  function tipsFor(k, dir) { const m = BY[k]; return ((dir === 'high' ? m.high : dir === 'low' ? m.low : null) || []).slice(); }
  // full analysis: values {k: std}, sex, meds[] → {items, plan, counts}
  function analyse(vals, sex, meds) {
    const items = [], counts = [0, 0, 0], score = {};
    M.forEach(m => { const s = vals[m.k]; if (!inRange(m.k, s)) return; const c = classify(m.k, s, sex); counts[c.lvl]++;
      const mt = (meds || []).filter(id => MEDTIPS[id] && MEDTIPS[id].k.includes(m.k)).map(id => MEDTIPS[id].t);
      items.push({ k: m.k, m, s: round(m.k, s), ...c, tips: c.dir === 'ok' ? [] : tipsFor(m.k, c.dir), meds: mt });
      if (c.lvl) tipsFor(m.k, c.dir).forEach((t, i) => { score[t] = (score[t] || 0) + (c.lvl * 10) + (6 - Math.min(i, 5)); });
    });
    items.sort((a, b) => b.lvl - a.lvl || M.indexOf(a.m) - M.indexOf(b.m));
    const plan = Object.keys(score).sort((a, b) => score[b] - score[a]).slice(0, 7).map(t => T[t]);
    return { items, plan, counts };
  }
  function trend(k, prevS, curS, sex) {
    if (!inRange(k, prevS) || !inRange(k, curS)) return null;
    const a = classify(k, prevS, sex), b = classify(k, curS, sex);
    const pct = prevS ? Math.round((curS - prevS) / prevS * 100) : 0;
    return { better: b.lvl < a.lvl, worse: b.lvl > a.lvl, pct, prev: round(k, prevS) };
  }
  const API = { M, BY, T, MEDS, MEDTIPS, n, normU, unitOf, toStd, inRange, classify, round, analyse, trend };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.NFLAB = API;
})(typeof window !== 'undefined' ? window : globalThis);

/* NutFit Clinic — targets + 14-day meal-plan engine (pure; browser + Node).
   Energy: adults Mifflin-St Jeor (1990) or Katch-McArdle when InBody body-fat % is known; children 2–18 IOM/NASEM EER (2005);
   overweight children: IOM weight-maintenance TEE equations. Pregnancy/lactation: IOM increments. Protein, fat, fibre, sodium:
   ISSN 2017, ESPEN 2019 (older adults), KDOQI 2020 (CKD), ADA 2026 (diabetes), DASH/AHA (hypertension, lipids), DGA 2025–2030.
   Foods & nutrients: NutFit food table (per 100 g). */
(function (root) {
  'use strict';
  /* ---------- food attributes: allergens (al) and flags (fl) ---------- */
  const A = {};
  const tag = (names, al, fl) => names.forEach(n => { A[n] = A[n] || { al: [], fl: [] }; (al || []).forEach(x => A[n].al.push(x)); (fl || []).forEach(x => A[n].fl.push(x)); });
  const BREAD = ['خبز بلدي / عربي', 'خبز شامي', 'عيش سن (حبة كاملة)', 'خبز توست أسمر', 'خبز توست أبيض'];
  tag(BREAD.concat(['مكرونة مسلوقة', 'شعرية مطبوخة', 'برغل مطبوخ', 'فريك مطبوخ', 'كورن فليكس', 'بقسماط', 'كشري', 'فتة بالأرز واللحمة', 'حواوشي', 'مكرونة بشاميل']), ['gluten']);
  tag(['شوفان', 'شوفان بالفواكه (جرانولا)'], ['gluten'], []); // oats: gluten cross-contact (celiac)
  tag(['لبن كامل الدسم', 'لبن خالي الدسم'], ['dairy'], ['lactose']);
  tag(['زبادي', 'زبادي يوناني لايت', 'لبن رايب', 'جبنة قريش', 'جبنة لبنة', 'جبنة موتزاريلا', 'جبنة رومي', 'جبنة شيدر', 'جبنة بيضاء (دمياطي)', 'جبنة فيتا', 'جبنة نستو / مثلثات', 'زبدة', 'رز بلبن', 'مكرونة بشاميل'], ['dairy']);
  tag(['زبادي', 'زبادي يوناني لايت', 'لبن رايب', 'جبنة قريش', 'جبنة لبنة', 'رز بلبن'], [], ['lactoseLow']);
  tag(['بيض مسلوق', 'بيض مقلي', 'بياض بيض', 'شكشوكة', 'بيض بالبسطرمة', 'مكرونة بشاميل', 'كيك إسفنجي'], ['egg']);
  tag(['سمك بلطي مشوي', 'سمك بوري مشوي', 'سمك سلمون مشوي', 'تونة معلبة بالماء', 'سردين معلب بالزيت'], ['fish']);
  tag(['جمبري مسلوق', 'كاليماري مشوي'], ['shellfish']);
  tag(['زبدة فول سوداني', 'فول سوداني محمص'], ['peanut']);
  tag(['لوز', 'عين جمل', 'كاجو', 'فستق'], ['treenut']);
  tag(['طحينة', 'حمص بالطحينة', 'حلاوة طحينية', 'كعك بالسمسم (سميط)'], ['sesame']);
  tag(['فول مدمس', 'فول بالزيت الحار', 'طعمية (فلافل)'], [], ['fava']);
  tag(['جبنة رومي', 'جبنة بيضاء (دمياطي)', 'جبنة فيتا', 'جبنة شيدر', 'جبنة نستو / مثلثات', 'لانشون', 'بسطرمة', 'سجق', 'تونة معلبة بالماء', 'سردين معلب بالزيت', 'فول بالزيت الحار', 'بيض بالبسطرمة'], [], ['salty']);
  tag(['جبنة رومي', 'جبنة شيدر', 'جبنة نستو / مثلثات', 'جبنة بيضاء (دمياطي)', 'زبدة', 'سمنة بلدي', 'لحم ضأن مشوي', 'لحم مفروم ٨٠٪ مطبوخ', 'سجق', 'لانشون', 'فخذ دجاج مشوي بالجلد', 'كفتة مشوية', 'مندي لحم', 'حواوشي'], [], ['satfat']);
  tag(['طعمية (فلافل)', 'بطاطس محمرة', 'بيض مقلي', 'دجاج مقلي (بروستد)', 'ناجتس دجاج'], [], ['fried']);
  tag(['كبدة مشوية', 'سردين معلب بالزيت', 'جمبري مسلوق', 'كاليماري مشوي', 'لحم ضأن مشوي'], [], ['purine']);
  tag(['كبدة مشوية'], [], ['liver']);
  tag(['عسل نحل', 'مربى', 'سكر أبيض', 'عصير برتقال طبيعي', 'عصير مانجو معلب', 'مياه غازية', 'كورن فليكس', 'زبيب', 'رز بلبن'], [], ['sugar']);
  tag(['تمر', 'موز', 'عنب', 'مانجو'], [], ['sweetfruit']);
  tag(['موز', 'برتقال', 'بطاطس مسلوقة', 'بطاطا مشوية', 'أفوكادو', 'سبانخ', 'تمر', 'زبيب', 'مشمش', 'جوافة', 'كيوي', 'بامية مطبوخة', 'بامية باللحمة', 'ملوخية مطبوخة', 'ملوخية بالفراخ', 'شمام', 'بطيخ', 'فاصوليا بيضاء مطبوخة', 'عدس مطبوخ', 'فول مدمس', 'حمص مطبوخ', 'شوربة عدس'], [], ['highK']);
  tag(['جبنة رومي', 'جبنة شيدر', 'جبنة نستو / مثلثات', 'جبنة موتزاريلا', 'لانشون', 'مياه غازية', 'لوز', 'عين جمل', 'كاجو', 'فستق', 'فول سوداني محمص', 'زبدة فول سوداني', 'طحينة', 'حمص بالطحينة', 'كبدة مشوية', 'سردين معلب بالزيت'], [], ['highP']);
  tag(['فول بالزيت الحار', 'شكشوكة'], [], ['spicy']);
  tag(['برتقال', 'يوسفي', 'طماطم', 'شكشوكة'], [], ['acidic']);
  tag(['لوز', 'عين جمل', 'كاجو', 'فستق', 'فول سوداني محمص'], [], ['wholenut']);
  /* substitutions when a food is excluded (first acceptable wins) */
  const SUB = {
    'خبز بلدي / عربي': ['عيش سن (حبة كاملة)', 'بطاطس مسلوقة', 'أرز أبيض مطبوخ', 'بطاطا مشوية'],
    'خبز شامي': ['خبز بلدي / عربي', 'بطاطس مسلوقة', 'أرز أبيض مطبوخ'], 'عيش سن (حبة كاملة)': ['خبز بلدي / عربي', 'بطاطس مسلوقة', 'أرز أبيض مطبوخ'],
    'خبز توست أسمر': ['عيش سن (حبة كاملة)', 'خبز بلدي / عربي', 'بطاطس مسلوقة'], 'مكرونة مسلوقة': ['أرز أبيض مطبوخ', 'بطاطس مسلوقة'],
    'شوفان': [], 'برغل مطبوخ': ['أرز أبيض مطبوخ', 'أرز بني مطبوخ'],
    'لبن كامل الدسم': ['لبن رايب', 'زبادي', 'لبن خالي الدسم'], 'لبن خالي الدسم': ['لبن رايب', 'زبادي'], 'لبن رايب': ['زبادي', 'زبادي يوناني لايت'],
    'زبادي': ['زبادي يوناني لايت', 'لبن رايب'], 'زبادي يوناني لايت': ['زبادي', 'جبنة قريش'], 'جبنة قريش': ['زبادي يوناني لايت', 'بيض مسلوق', 'تونة معلبة بالماء', 'صدر دجاج مشوي'],
    'جبنة لبنة': ['جبنة قريش', 'بيض مسلوق'], 'جبنة موتزاريلا': ['جبنة قريش', 'بيض مسلوق', 'صدر دجاج مشوي'],
    'بيض مسلوق': ['جبنة قريش', 'تونة معلبة بالماء', 'صدر دجاج مشوي', 'عدس مطبوخ'], 'بيض مقلي': ['بيض مسلوق', 'جبنة قريش', 'صدر دجاج مشوي'],
    'شكشوكة': ['بيض مسلوق', 'جبنة قريش'], 'فول مدمس': ['عدس مطبوخ', 'حمص مطبوخ', 'بيض مسلوق', 'جبنة قريش'], 'حمص بالطحينة': ['حمص مطبوخ', 'عدس مطبوخ', 'جبنة قريش'],
    'تونة معلبة بالماء': ['صدر دجاج مشوي', 'بيض مسلوق', 'جبنة قريش'], 'سمك بلطي مشوي': ['سمك بوري مشوي', 'صدر دجاج مشوي', 'صدر ديك رومي'],
    'سمك بوري مشوي': ['سمك بلطي مشوي', 'صدر دجاج مشوي'], 'سمك سلمون مشوي': ['سمك بلطي مشوي', 'صدر دجاج مشوي'],
    'كبدة مشوية': ['لحم بقري مشوي', 'صدر دجاج مشوي'], 'كفتة مشوية': ['لحم بقري مشوي', 'صدر دجاج مشوي'], 'لحم بقري مشوي': ['صدر دجاج مشوي', 'صدر ديك رومي'],
    'لحم مفروم ٨٠٪ مطبوخ': ['صدر دجاج مشوي', 'صدر ديك رومي'], 'صدر دجاج مشوي': ['صدر ديك رومي', 'سمك بلطي مشوي', 'لحم بقري مشوي', 'عدس مطبوخ'],
    'صدر ديك رومي': ['صدر دجاج مشوي', 'سمك بلطي مشوي'],
    'لوز': ['عين جمل', 'بذور الشيا', 'زيت زيتون'], 'عين جمل': ['لوز', 'بذور الشيا', 'زيت زيتون'], 'زبدة فول سوداني': ['طحينة', 'زيت زيتون'], 'طحينة': ['زيت زيتون'],
    'موز': ['تفاح', 'كمثرى'], 'برتقال': ['تفاح', 'كمثرى', 'جوافة'], 'جوافة': ['تفاح', 'كمثرى'], 'تمر': ['تفاح'], 'يوسفي': ['تفاح', 'كمثرى'],
    'بطاطس مسلوقة': ['أرز أبيض مطبوخ', 'مكرونة مسلوقة'], 'بطاطا مشوية': ['أرز أبيض مطبوخ', 'بطاطس مسلوقة'], 'طماطم': ['خيار', 'خس'], 'سبانخ': ['كوسة', 'فاصوليا خضراء'],
    'بامية باللحمة': [], 'ملوخية بالفراخ': [], 'كبسة دجاج': [], 'مجدرة': [], 'شوربة عدس': ['عدس مطبوخ'], 'أفوكادو': ['زيت زيتون'],
  };
  /* ---------- meal templates: [food, base grams, role]  roles: P protein, C starch, V veg, F fat, K fruit ---------- */
  const T = {
    b: [
      ['فول وبيض', [['فول مدمس', 150, 'P'], ['بيض مسلوق', 50, 'P'], ['خبز بلدي / عربي', 45, 'C'], ['خيار', 80, 'V'], ['طماطم', 80, 'V'], ['زيت زيتون', 5, 'F']], ['legume']],
      ['بيض وجبنة قريش', [['بيض مسلوق', 100, 'P'], ['جبنة قريش', 60, 'P'], ['خبز بلدي / عربي', 45, 'C'], ['خيار', 100, 'V']]],
      ['شوفان باللبن والموز', [['شوفان', 40, 'C'], ['لبن خالي الدسم', 220, 'P'], ['موز', 60, 'K'], ['لوز', 10, 'F']]],
      ['زبادي بالشوفان والتفاح', [['زبادي', 170, 'P'], ['شوفان', 30, 'C'], ['تفاح', 100, 'K'], ['عين جمل', 10, 'F']]],
      ['جبنة قريش بالخضار', [['جبنة قريش', 120, 'P'], ['عيش سن (حبة كاملة)', 50, 'C'], ['خيار', 100, 'V'], ['طماطم', 80, 'V'], ['زيت زيتون', 5, 'F']]],
      ['شكشوكة', [['شكشوكة', 200, 'P'], ['خبز بلدي / عربي', 45, 'C'], ['خيار', 80, 'V']]],
      ['حمص بالطحينة وبيضة', [['حمص بالطحينة', 90, 'P'], ['بيض مسلوق', 50, 'P'], ['خبز بلدي / عربي', 45, 'C'], ['خيار', 80, 'V']], ['legume']],
      ['لبنة وبيض', [['جبنة لبنة', 40, 'P'], ['بيض مسلوق', 50, 'P'], ['خبز شامي', 45, 'C'], ['خيار', 80, 'V'], ['زيت زيتون', 5, 'F']]],
      ['فول بالطحينة', [['فول مدمس', 170, 'P'], ['طحينة', 10, 'F'], ['خبز بلدي / عربي', 45, 'C'], ['طماطم', 80, 'V']], ['legume']],
      ['ساندوتش تونة', [['تونة معلبة بالماء', 60, 'P'], ['خبز توست أسمر', 50, 'C'], ['خس', 50, 'V'], ['طماطم', 60, 'V'], ['زيت زيتون', 5, 'F']], ['fish']],
      ['أومليت بالخضار', [['بيض مقلي', 100, 'P'], ['فلفل رومي', 50, 'V'], ['طماطم', 50, 'V'], ['خبز بلدي / عربي', 45, 'C']]],
      ['بيض وجبنة بيضاء', [['بيض مسلوق', 50, 'P'], ['جبنة بيضاء (دمياطي)', 30, 'P'], ['خبز بلدي / عربي', 45, 'C'], ['خيار', 80, 'V'], ['طماطم', 80, 'V']]],
    ],
    l: [
      ['فراخ مشوية بالأرز والسلطة', [['صدر دجاج مشوي', 120, 'P'], ['أرز أبيض مطبوخ', 150, 'C'], ['سلطة خضراء بدون زيت', 150, 'V'], ['زيت زيتون', 5, 'F']]],
      ['سمك بلطي مشوي بالأرز', [['سمك بلطي مشوي', 150, 'P'], ['أرز أبيض مطبوخ', 150, 'C'], ['سلطة خضراء بدون زيت', 150, 'V'], ['زيت زيتون', 5, 'F']], ['fish']],
      ['لحمة مشوية بالبطاطس والفاصوليا', [['لحم بقري مشوي', 100, 'P'], ['بطاطس مسلوقة', 180, 'C'], ['فاصوليا خضراء', 150, 'V']], ['red']],
      ['كفتة مشوية بالأرز', [['كفتة مشوية', 100, 'P'], ['أرز أبيض مطبوخ', 150, 'C'], ['سلطة خضراء بدون زيت', 150, 'V']], ['red']],
      ['فراخ بالمكرونة والبروكلي', [['صدر دجاج مشوي', 120, 'P'], ['مكرونة مسلوقة', 140, 'C'], ['بروكلي مسلوق', 120, 'V'], ['زيت زيتون', 5, 'F']]],
      ['ملوخية بالفراخ والأرز', [['ملوخية بالفراخ', 250, 'V'], ['صدر دجاج مشوي', 80, 'P'], ['أرز أبيض مطبوخ', 150, 'C'], ['سلطة خضراء بدون زيت', 100, 'V']]],
      ['بامية باللحمة والأرز', [['بامية باللحمة', 250, 'P'], ['أرز أبيض مطبوخ', 150, 'C'], ['سلطة خضراء بدون زيت', 100, 'V']], ['red']],
      ['كبسة دجاج', [['كبسة دجاج', 280, 'C'], ['صدر دجاج مشوي', 60, 'P'], ['سلطة خضراء بدون زيت', 150, 'V']]],
      ['مجدرة بالزبادي والسلطة', [['مجدرة', 250, 'C'], ['زبادي', 120, 'P'], ['سلطة خضراء بدون زيت', 150, 'V']], ['legume']],
      ['سمك بوري بالأرز البني', [['سمك بوري مشوي', 150, 'P'], ['أرز بني مطبوخ', 150, 'C'], ['سلطة خضراء بدون زيت', 150, 'V']], ['fish']],
      ['ديك رومي بالبطاطا والكوسة', [['صدر ديك رومي', 120, 'P'], ['بطاطا مشوية', 150, 'C'], ['كوسة', 150, 'V'], ['زيت زيتون', 5, 'F']]],
      ['فاصوليا بيضاء بالأرز', [['فاصوليا بيضاء مطبوخة', 200, 'P'], ['أرز أبيض مطبوخ', 120, 'C'], ['سلطة خضراء بدون زيت', 150, 'V'], ['زيت زيتون', 5, 'F']], ['legume']],
      ['فراخ سوتيه بالخضار والأرز البني', [['صدر دجاج مشوي', 120, 'P'], ['أرز بني مطبوخ', 150, 'C'], ['فلفل رومي', 80, 'V'], ['كوسة', 80, 'V'], ['مشروم', 60, 'V'], ['زيت زيتون', 7, 'F']]],
      ['كبدة مشوية بالأرز', [['كبدة مشوية', 120, 'P'], ['أرز أبيض مطبوخ', 150, 'C'], ['سلطة خضراء بدون زيت', 150, 'V']], ['red', 'iron']],
      ['سلطة تونة بالبطاطس', [['تونة معلبة بالماء', 100, 'P'], ['بطاطس مسلوقة', 180, 'C'], ['سلطة خضراء بدون زيت', 150, 'V'], ['زيت زيتون', 7, 'F']], ['fish']],
      ['عدس بالأرز وسلطة', [['عدس مطبوخ', 180, 'P'], ['أرز أبيض مطبوخ', 120, 'C'], ['سلطة خضراء بدون زيت', 150, 'V'], ['زيت زيتون', 5, 'F']], ['legume']],
    ],
    d: [
      ['زبادي وخيار وعيش', [['زبادي', 170, 'P'], ['خيار', 100, 'V'], ['خبز بلدي / عربي', 45, 'C']]],
      ['جبنة قريش وطماطم', [['جبنة قريش', 120, 'P'], ['طماطم', 100, 'V'], ['خبز بلدي / عربي', 45, 'C'], ['زيت زيتون', 5, 'F']]],
      ['بيض مسلوق وسلطة', [['بيض مسلوق', 100, 'P'], ['سلطة خضراء بدون زيت', 150, 'V'], ['خبز بلدي / عربي', 45, 'C']]],
      ['شوربة عدس', [['شوربة عدس', 300, 'P'], ['خبز بلدي / عربي', 30, 'C'], ['سلطة خضراء بدون زيت', 100, 'V']], ['legume']],
      ['لبن رايب بالشوفان', [['لبن رايب', 250, 'P'], ['شوفان', 30, 'C'], ['تفاح', 100, 'K']]],
      ['ساندوتش فراخ', [['صدر دجاج مشوي', 80, 'P'], ['عيش سن (حبة كاملة)', 60, 'C'], ['خس', 50, 'V'], ['طماطم', 50, 'V']]],
      ['تونة وسلطة', [['تونة معلبة بالماء', 80, 'P'], ['سلطة خضراء بدون زيت', 150, 'V'], ['خبز بلدي / عربي', 45, 'C'], ['زيت زيتون', 5, 'F']], ['fish']],
      ['فول وسلطة', [['فول مدمس', 150, 'P'], ['خبز بلدي / عربي', 45, 'C'], ['سلطة خضراء بدون زيت', 100, 'V'], ['زيت زيتون', 5, 'F']], ['legume']],
      ['زبادي يوناني بالفاكهة', [['زبادي يوناني لايت', 170, 'P'], ['فراولة', 100, 'K'], ['لوز', 10, 'F']]],
      ['ساندوتش جبنة موتزاريلا', [['جبنة موتزاريلا', 40, 'P'], ['خبز توست أسمر', 50, 'C'], ['خيار', 100, 'V'], ['طماطم', 60, 'V']]],
    ],
    s: [
      ['تفاحة', [['تفاح', 150, 'K']]], ['برتقالة', [['برتقال', 150, 'K']]], ['جوافة', [['جوافة', 120, 'K']]], ['كمثرى', [['كمثرى', 150, 'K']]],
      ['زبادي', [['زبادي', 170, 'P']]], ['زبادي يوناني', [['زبادي يوناني لايت', 150, 'P']]], ['حفنة لوز', [['لوز', 15, 'F']]],
      ['جزر وخيار بالحمص', [['جزر', 80, 'V'], ['خيار', 80, 'V'], ['حمص بالطحينة', 40, 'P']]], ['لبن رايب', [['لبن رايب', 240, 'P']]],
      ['موزة صغيرة', [['موز', 100, 'K']]], ['يوسفي', [['يوسفي', 150, 'K']]], ['عين جمل', [['عين جمل', 15, 'F']]],
      ['تمرتين ولبن', [['تمر', 16, 'K'], ['لبن خالي الدسم', 200, 'P']]],
    ],
  };
  const SLOT = { b: 'الفطار', l: 'الغدا', d: 'العشا', s: 'سناك' };
  /* ---------- household measures ---------- */
  const U = { 'خبز بلدي / عربي': [90, 'رغيف'], 'خبز شامي': [90, 'رغيف'], 'عيش سن (حبة كاملة)': [90, 'رغيف'], 'بيض مسلوق': [50, 'بيضة'], 'بيض مقلي': [50, 'بيضة'],
    'زيت زيتون': [5, 'معلقة صغيرة'], 'تمر': [8, 'تمرة'], 'موز': [120, 'موزة'], 'تفاح': [150, 'تفاحة'], 'برتقال': [150, 'برتقالة'], 'كمثرى': [150, 'حبة'], 'جوافة': [120, 'حبة'], 'يوسفي': [75, 'حبة'],
    'زبادي': [105, 'علبة'], 'لبن خالي الدسم': [240, 'كوباية'], 'لبن كامل الدسم': [240, 'كوباية'], 'لبن رايب': [240, 'كوباية'], 'خبز توست أسمر': [25, 'شريحة'], 'طحينة': [15, 'معلقة كبيرة'],
    'أرز أبيض مطبوخ': [160, 'كوباية'], 'أرز بني مطبوخ': [160, 'كوباية'], 'مكرونة مسلوقة': [140, 'كوباية'], 'شوفان': [80, 'كوباية'] };
  const STEP = { P: 10, C: 5, F: 5, K: 10, V: 10 };
  const CAP = { 'شوفان': 80, 'عسل نحل': 30, 'مربى': 30, 'كمثرى': 250, 'تفاح': 250, 'موز': 240, 'جوافة': 250, 'برتقال': 300, 'بطاطس مسلوقة': 350, 'بطاطا مشوية': 300, 'أرز أبيض مطبوخ': 350, 'أرز بني مطبوخ': 350, 'مكرونة مسلوقة': 350, 'بيض مسلوق': 150, 'بيض مقلي': 150, 'جبنة لبنة': 60, 'زبادي': 250, 'زبادي يوناني لايت': 250, 'لبن خالي الدسم': 300, 'لبن كامل الدسم': 300, 'لبن رايب': 300,
    'عدس مطبوخ': 250, 'فاصوليا بيضاء مطبوخة': 250, 'فول مدمس': 250, 'حمص بالطحينة': 150, 'شوربة عدس': 400, 'جبنة قريش': 200, 'تونة معلبة بالماء': 150, 'جبنة موتزاريلا': 60,
    'جبنة بيضاء (دمياطي)': 60, 'مجدرة': 350, 'كبسة دجاج': 400, 'شكشوكة': 300, 'بامية باللحمة': 350, 'ملوخية بالفراخ': 350, 'زيت زيتون': 20, 'طحينة': 30, 'لوز': 30, 'عين جمل': 30, 'تمر': 40 };
  const frac = x => { const q = Math.round(x * 4) / 4, w = Math.floor(q), r = q - w, R = { 0: '', 0.25: 'ربع', 0.5: 'نص', 0.75: 'تلات أرباع' }[r];
    if (!w) return R; const W = w === 1 ? '' : String(w); return (W ? W + ' ' : '') + (R ? 'و' + R : ''); };
  function measure(n, g) { const u = U[n]; if (!u) return ''; const q = g / u[0]; if (q < 0.2 || q > 6) return '';
    const unit = u[1], r = Math.round(q * 4) / 4;
    if (['بيضة', 'تمرة', 'شريحة', 'معلقة صغيرة', 'معلقة كبيرة', 'علبة'].includes(unit) && Math.abs(r - Math.round(r)) < 0.01) { const k = Math.round(r); return k === 1 ? unit : k === 2 ? ({ 'بيضة': 'بيضتين', 'تمرة': 'تمرتين', 'شريحة': 'شريحتين', 'معلقة صغيرة': 'معلقتين صغار', 'معلقة كبيرة': 'معلقتين كبار', 'علبة': 'علبتين' })[unit] : `${k} ${({ 'بيضة': 'بيضات', 'تمرة': 'تمرات', 'شريحة': 'شرايح', 'معلقة صغيرة': 'معالق صغيرة', 'معلقة كبيرة': 'معالق كبيرة', 'علبة': 'علب' })[unit]}`; }
    const w = Math.floor(r), f = r - w; if (!w) return `${({ 0.25: 'ربع', 0.5: 'نص', 0.75: 'تلات أرباع' })[f] || ''} ${unit}`.trim();
    return `${w === 1 ? unit : w === 2 ? unit + 'ين' : w + ' ' + unit}${f ? ' و' + ({ 0.25: 'ربع', 0.5: 'نص', 0.75: 'تلات أرباع' })[f] : ''}`; }
  /* ---------- targets ---------- */
  const r0 = x => Math.round(x), r5 = x => Math.round(x / 5) * 5;
  function eerChild(sex, age, w, hCm, pa, overweight) {
    const H = hCm / 100;
    if (age < 3) return 89 * w - 100 + 20;
    if (overweight) { // IOM weight-maintenance TEE, overweight 3–18 y
      const PA = sex === 'm' ? [1, 1.12, 1.24, 1.45][pa] : [1, 1.18, 1.35, 1.6][pa];
      return sex === 'm' ? 114 - 50.9 * age + PA * (19.5 * w + 1161.4 * H) : 389 - 41.2 * age + PA * (15 * w + 701.6 * H); }
    const PA = sex === 'm' ? [1, 1.13, 1.26, 1.42][pa] : [1, 1.16, 1.31, 1.56][pa], dep = age <= 8 ? 20 : 25;
    return sex === 'm' ? 88.5 - 61.9 * age + PA * (26.7 * w + 903 * H) + dep : 135.3 - 30.8 * age + PA * (10 * w + 934 * H) + dep; }
  const ACT_PA = { 1.2: 0, 1.375: 1, 1.55: 2, 1.725: 3, 1.9: 3 };
  function targets(c) {
    const o = { warn: [], notes: [], method: '' }; const w = +c.w, h = +c.h, age = +c.age, sex = c.sex === 'f' ? 'f' : 'm', act = +c.act || 1.375, cond = new Set(c.cond || []);
    const H2 = (h / 100) ** 2, bmi = w / H2; o.bmi = bmi; o.ibw = 22 * H2;
    const child = age < 18; o.child = child; let goal = c.goal || 'keep';
    if (child) {
      if (age < 2) { o.error = 'under2'; return o; }
      const z = c.kz; const over = z != null && (age < 5 ? z > 2 : z > 1); o.overweight = over;
      const pa = ACT_PA[act] != null ? ACT_PA[act] : 1;
      let k = eerChild(sex, age, w, h, pa, over); o.method = over ? 'معادلة الحفاظ على الوزن للأطفال زائدي الوزن (IOM)' : 'احتياج الطاقة المقدّر للأطفال (IOM/EER)';
      if (over) o.notes.push('الطفل زائد الوزن، فالسعرات محسوبة للحفاظ على وزنه وهو بيطول (مش رجيم)، حسب الأكاديمية الأمريكية لطب الأطفال. أي تقليل أكتر يكون تحت إشراف طبي، خصوصًا قبل ١٢ سنة.');
      if (c.goal === 'gain' || (z != null && z < -2)) { k *= 1.1; o.notes.push('الطفل نحيف: زودنا ١٠٪ على احتياجه، مع أكل غني بالسعرات الصحية. ولازم متابعة مع دكتور الأطفال.'); }
      o.kcal = r5(c.kcalOverride > 0 ? +c.kcalOverride : k);
      const rda = age <= 3 ? 1.05 : age <= 13 ? 0.95 : 0.85; o.p = r0(Math.max(rda * w * 1.2, o.kcal * 0.15 / 4));
      o.fatPct = age <= 3 ? 0.33 : 0.3;
    } else {
      // energy
      const pbf = +c.pbf > 3 && +c.pbf < 70 ? +c.pbf : 0; let bmr;
      if (pbf) { const ffm = w * (1 - pbf / 100); bmr = 370 + 21.6 * ffm; o.method = 'معادلة Katch-McArdle من الكتلة الخالية من الدهون (InBody)'; o.ffm = ffm; }
      else { bmr = 10 * w + 6.25 * h - 5 * age + (sex === 'm' ? 5 : -161); o.method = 'معادلة Mifflin-St Jeor'; }
      o.bmr = bmr; const tdee = bmr * act; o.tdee = tdee; let k = tdee; goal = c.goal || 'keep';
      if (c.preg) { goal = 'keep'; const add = c.preg === 't2' ? 340 : c.preg === 't3' ? 452 : c.preg === 'lact' ? 330 : 0; k = tdee + add; o.notes.push(c.preg === 'lact' ? 'رضاعة: +٣٣٠ سعر (IOM)، ومن غير رجيم قاسي، لأن نزول الوزن لازم يكون تدريجي.' : `حمل: ${add ? '+' + add + ' سعر للثلث ' + (c.preg === 't2' ? 'التاني' : 'التالت') : 'الثلث الأول مش محتاج سعرات زيادة'} (IOM)، ومفيش رجيم خسارة وزن أثناء الحمل.`); }
      else if (goal === 'lose') { const def = Math.min(500, tdee * (age >= 65 ? 0.15 : 0.2)); k = tdee - def; }
      else if (goal === 'gain') k = tdee + 300;
      const floor = sex === 'f' ? 1200 : 1500; if (k < floor) { k = floor; o.warn.push(`السعرات اتحددت على الحد الأدنى الآمن (${floor}).`); }
      o.kcal = r5(c.kcalOverride > 0 ? +c.kcalOverride : k);
      // protein
      const refW = bmi >= 30 ? o.ibw + 0.4 * (w - o.ibw) : w; o.refW = refW; let g;
      if (cond.has('ckd')) { o.ckd = true; g = cond.has('diabetes') ? 0.7 : 0.6; o.notes.push(`مرض الكلى المزمن (مرحلة ٣–٥ من غير غسيل): بروتين ${g} جم لكل كيلو (KDOQI 2020)، ونصه على الأقل من مصادر عالية الجودة.`); }
      else if (c.preg === 'lact') g = 1.3; else if (c.preg) g = 1.1;
      else if (age >= 65) g = goal === 'lose' ? 1.2 : 1.1;
      else g = goal === 'lose' ? 1.5 : goal === 'gain' ? 1.8 : 1.2;
      if (o.ckd && !(c.kcalOverride > 0) && !c.preg) { const mx = r5(35 * refW), mn = r5(25 * refW);
        if (o.kcal > mx) { o.kcal = mx; o.notes.push(`الكلى: السعرات اتحددت على ${mx} (أعلى حد في نطاق ٢٥–٣٥ سعر لكل كيلو، KDOQI 2020).`); }
        else if (o.kcal < mn && goal !== 'lose') { o.kcal = mn; o.notes.push(`الكلى: السعرات اترفعت لـ ${mn} (أقل حد في نطاق ٢٥–٣٥ سعر لكل كيلو، KDOQI 2020) عشان الجسم مايكسرش عضل.`); } }
      o.pgkg = g; o.p = r0(g * refW); if (c.preg && c.preg !== 'lact' && c.preg !== 't1') o.p += 0;
      o.fatPct = cond.has('ckd') ? 0.35 : cond.has('dyslip') ? 0.28 : 0.3;
      if (bmi >= 30 && !cond.has('ckd')) o.notes.push(`البروتين محسوب على الوزن المعدّل (${r0(refW)} كجم) عشان السمنة.`);
    }
    // macros
    let fat = o.kcal * o.fatPct / 9, carbK = o.kcal - o.p * 4 - fat * 9;
    if (!child && (cond.has('diabetes') || cond.has('prediabetes') || cond.has('pcos'))) { const capP = cond.has('ckd') ? 0.5 : 0.45, cap = o.kcal * capP; if (carbK > cap) { fat += (carbK - cap) / 9; carbK = cap; } const fatMax = o.kcal * 0.35 / 9; if (fat > fatMax) { carbK += (fat - fatMax) * 9; fat = fatMax; } o.notes.push((cond.has('ckd') ? 'السكر مع الكلى: الكارب حوالي ٥٠٪ عشان البروتين قليل والدهون ماتعديش ٣٥٪، ' : 'السكر / مقاومة الإنسولين: الكارب أقل من ٤٥٪ من السعرات، ') + 'وموزّع على الوجبات، ومن مصادر غنية بالألياف (ADA).'); }
    o.f = r0(fat); o.c = r0(Math.max(0, carbK / 4)); o.fiber = Math.max(child ? 19 : 25, r0(o.kcal / 1000 * 14));
    o.sodium = cond.has('htn') || cond.has('ckd') ? 'أقل من ١٥٠٠–٢٠٠٠ مجم' : 'أقل من ٢٣٠٠ مجم';
    o.satfat = cond.has('dyslip') ? 'أقل من ٧٪ من السعرات' : 'أقل من ١٠٪ من السعرات';
    o.water = cond.has('ckd') || cond.has('hf') ? null : r0(Math.min(3500, Math.max(1200, w * (child ? 50 : 35))) / 50) * 50;
    // target weight (adults)
    if (!child) {
      const lo = 18.5 * H2, hi = 24.9 * H2; o.healthy = [lo, hi];
      if (age >= 65) { o.healthy = [22 * H2, 27 * H2]; }
      let tw = null; if (+c.pbf > 3) { const tp = (sex === 'm' ? 0.18 : 0.28) + (age >= 60 ? 0.02 : 0); tw = (w * (1 - c.pbf / 100)) / (1 - tp); o.twMethod = `نسبة دهون مستهدفة ${Math.round(tp * 100)}٪ (من InBody)`; }
      if (+c.tw > 0) { tw = +c.tw; o.twMethod = 'محدد من الدكتور'; }
      if (!tw) { tw = bmi > 24.9 ? Math.max(o.healthy[1], w * 0.9) : bmi < 18.5 ? o.healthy[0] + 1 : w; o.twMethod = bmi > 24.9 ? 'هدف مرحلي: نزول ١٠٪ أو الوصول للوزن الصحي' : bmi < 18.5 ? 'الوصول لأول الوزن الصحي' : 'الحفاظ على الوزن'; }
      o.tw = Math.round(tw * 2) / 2; const diff = w - o.tw;
      if (c.preg) { o.weeks = null; o.tw = null; o.twMethod = ''; }
      else if (diff > 0.5) { const kgwk = Math.max(0.25, Math.min(1, (o.tdee - o.kcal) * 7 / 7700)); o.kgwk = kgwk; o.weeks = Math.ceil(diff / kgwk); }
      else if (diff < -0.5) { const kgwk = w * 0.004; o.kgwk = -kgwk; o.weeks = Math.ceil(-diff / kgwk); }
      else o.weeks = 0;
      if (bmi >= 30 && c.goal === 'gain') o.warn.push('العميل عنده سمنة (BMI ٣٠+) وهدفه زيادة وزن. اتأكد إن الهدف زيادة عضل مش دهون، والأفضل الحفاظ على الوزن مع تمارين مقاومة.');
      if (bmi < 18.5 && goal === 'lose') o.warn.push('العميل وزنه أقل من الطبيعي، ومش مناسب ينزل وزن.');
      if (age >= 65 && goal === 'lose') o.notes.push(cond.has('ckd') ? 'سن ٦٥+: نزول الوزن يكون بطيء، مع تمارين مقاومة عشان نحافظ على العضل. البروتين محدود بسبب الكلى.' : 'سن ٦٥+: نزول الوزن يكون بطيء، مع بروتين ١٫٢ جم لكل كيلو وتمارين مقاومة عشان نحافظ على العضل (ESPEN).');
    }
    return o;
  }
  /* ---------- exclusion ---------- */
  // budget plan ("على قد الإيد"): skip pricey foods, swap to cheap staples found in every home
  const BUDGET_EX = new Set(['سمك سلمون مشوي', 'سمك بوري مشوي', 'لحم بقري مشوي', 'كفتة مشوية', 'لحم ضأن مشوي', 'كبدة مشوية', 'بامية باللحمة', 'صدر ديك رومي', 'صدر دجاج مشوي', 'جمبري مسلوق', 'كاليماري مشوي',
    'لوز', 'عين جمل', 'كاجو', 'فستق', 'زبدة فول سوداني', 'أفوكادو', 'فراولة', 'كيوي', 'مانجو', 'عنب', 'زبادي يوناني لايت', 'جبنة موتزاريلا', 'جبنة لبنة', 'جبنة رومي', 'جبنة شيدر',
    'بروكلي مسلوق', 'مشروم', 'بذور الشيا', 'أرز بني مطبوخ', 'كبسة دجاج', 'شكشوكة']);
  const BUDGET_SUB = { 'صدر دجاج مشوي': ['ورك دجاج مشوي من غير جلد', 'بيض مسلوق', 'عدس مطبوخ'], 'لحم بقري مشوي': ['ورك دجاج مشوي من غير جلد', 'عدس مطبوخ'], 'كفتة مشوية': ['ورك دجاج مشوي من غير جلد', 'عدس مطبوخ'],
    'كبدة مشوية': ['ورك دجاج مشوي من غير جلد', 'عدس مطبوخ'], 'صدر ديك رومي': ['ورك دجاج مشوي من غير جلد', 'بيض مسلوق'], 'سمك سلمون مشوي': ['سمك بلطي مشوي', 'سردين معلب بالزيت'], 'سمك بوري مشوي': ['سمك بلطي مشوي', 'سردين معلب بالزيت'],
    'لوز': ['فول سوداني محمص'], 'عين جمل': ['فول سوداني محمص'], 'كاجو': ['فول سوداني محمص'], 'فستق': ['فول سوداني محمص'], 'زبدة فول سوداني': ['طحينة', 'فول سوداني محمص'],
    'زبادي يوناني لايت': ['زبادي', 'جبنة قريش'], 'جبنة موتزاريلا': ['جبنة قريش', 'بيض مسلوق'], 'جبنة لبنة': ['جبنة قريش', 'بيض مسلوق'], 'جبنة رومي': ['جبنة قريش'], 'جبنة شيدر': ['جبنة قريش'],
    'فراولة': ['جوافة', 'برتقال', 'موز'], 'كيوي': ['جوافة', 'برتقال'], 'مانجو': ['موز', 'جوافة'], 'عنب': ['موز', 'برتقال'], 'أفوكادو': ['زيت زيتون'],
    'بروكلي مسلوق': ['كوسة', 'كرنب', 'فاصوليا خضراء'], 'مشروم': ['كوسة', 'جزر'], 'أرز بني مطبوخ': ['أرز أبيض مطبوخ'], 'شكشوكة': ['بيض مقلي', 'بيض مسلوق'], 'كبسة دجاج': ['أرز أبيض مطبوخ'] };
  const TB = {
    b: [['بيض بالبطاطس', [['بيض مسلوق', 100, 'P'], ['بطاطس مسلوقة', 120, 'C'], ['طماطم', 80, 'V'], ['زيت زيتون', 5, 'F']]],
      ['فول بالزيت وبيضة', [['فول مدمس', 150, 'P'], ['بيض مسلوق', 50, 'P'], ['شوفان', 30, 'C'], ['خيار', 80, 'V'], ['زيت زيتون', 5, 'F']], ['legume']],
      ['لبن بالشوفان والموز والسوداني', [['شوفان', 40, 'C'], ['لبن كامل الدسم', 220, 'P'], ['موز', 60, 'K'], ['فول سوداني محمص', 10, 'F']]]],
    l: [['ورك فراخ بالأرز والسلطة', [['ورك دجاج مشوي من غير جلد', 130, 'P'], ['أرز أبيض مطبوخ', 150, 'C'], ['سلطة خضراء بدون زيت', 150, 'V'], ['زيت زيتون', 5, 'F']]],
      ['سردين بالأرز والسلطة', [['سردين معلب بالزيت', 90, 'P'], ['أرز أبيض مطبوخ', 150, 'C'], ['سلطة خضراء بدون زيت', 150, 'V']], ['fish']],
      ['لوبيا بالأرز', [['لوبيا مطبوخة', 200, 'P'], ['أرز أبيض مطبوخ', 120, 'C'], ['سلطة خضراء بدون زيت', 120, 'V'], ['زيت زيتون', 5, 'F']], ['legume']],
      ['فاصوليا حمرا بالأرز والجزر', [['فاصوليا حمرا مطبوخة', 200, 'P'], ['أرز أبيض مطبوخ', 120, 'C'], ['جزر', 80, 'V'], ['زيت زيتون', 5, 'F']], ['legume']],
      ['مكرونة بالعدس والسلطة', [['عدس مطبوخ', 150, 'P'], ['مكرونة مسلوقة', 120, 'C'], ['سلطة خضراء بدون زيت', 150, 'V'], ['زيت زيتون', 5, 'F']], ['legume']],
      ['بيض بالبطاطس والكوسة', [['بيض مسلوق', 100, 'P'], ['بطاطس مسلوقة', 180, 'C'], ['كوسة', 150, 'V'], ['زيت زيتون', 5, 'F']]],
      ['ورك فراخ بالبطاطس والكرنب', [['ورك دجاج مشوي من غير جلد', 130, 'P'], ['بطاطس مسلوقة', 180, 'C'], ['كرنب', 120, 'V'], ['زيت زيتون', 5, 'F']]]],
    d: [['جبنة قريش بالبطاطس', [['جبنة قريش', 120, 'P'], ['بطاطس مسلوقة', 120, 'C'], ['خيار', 100, 'V']]],
      ['شوربة عدس بالجبنة القريش', [['شوربة عدس', 300, 'P'], ['جبنة قريش', 60, 'P'], ['جزر', 80, 'V']], ['legume']],
      ['بيض وجبنة قريش بالخيار', [['بيض مسلوق', 50, 'P'], ['جبنة قريش', 80, 'P'], ['بطاطس مسلوقة', 100, 'C'], ['خيار', 100, 'V'], ['طماطم', 80, 'V']]]],
    s: [['حفنة فول سوداني', [['فول سوداني محمص', 25, 'P']]], ['بيضة مسلوقة', [['بيض مسلوق', 50, 'P']]], ['لبن وموزة', [['لبن كامل الدسم', 200, 'P'], ['موز', 80, 'K']]]] };
  const BREAD_RE = /خبز|عيش|رغيف|توست|بقسماط|فينو|كرواسون|سميط|بيتا/;
  const BREAD_ALT = { b: ['شوفان', 'بطاطا مشوية', 'بطاطس مسلوقة', 'أرز أبيض مطبوخ'], s: ['شوفان', 'بطاطا مشوية', 'بطاطس مسلوقة'], x: ['أرز أبيض مطبوخ', 'بطاطس مسلوقة', 'بطاطا مشوية', 'برغل مطبوخ', 'شوفان'] };
  function excluder(c) {
    const cond = new Set(c.cond || []), al = new Set(c.allergy || []), fl = new Set();
    const dis = String(c.dislike || '').split(/[،,\n؛;]+/).map(s => s.trim()).filter(s => s.length >= 2);
    if (cond.has('htn') || cond.has('ckd') || cond.has('hf')) fl.add('salty');
    if (cond.has('ckd')) { fl.add('highK'); fl.add('highP'); }
    if (cond.has('dyslip') || cond.has('fattyliver') || cond.has('diabetes') || cond.has('htn')) { fl.add('satfat'); fl.add('fried'); }
    if (cond.has('diabetes') || cond.has('prediabetes') || cond.has('pcos') || cond.has('fattyliver') || cond.has('gout')) fl.add('sugar');
    if (cond.has('diabetes') || cond.has('prediabetes') || cond.has('pcos')) fl.add('sweetfruit');
    if (cond.has('gout')) fl.add('purine');
    if (cond.has('gerd')) { fl.add('fried'); fl.add('spicy'); fl.add('acidic'); }
    if (cond.has('celiac')) al.add('gluten');
    if (cond.has('lactose')) fl.add('lactose');
    if (cond.has('g6pd')) fl.add('fava');
    if (c.preg) fl.add('liver');
    if (+c.age < 18) { fl.add('spicy'); if (+c.age < 4) fl.add('wholenut'); }
    const nb = !!c.nobread, bud = !!c.budget;
    return n => { if (nb && BREAD_RE.test(n)) return true; if (bud && BUDGET_EX.has(n)) return true; const a = A[n] || { al: [], fl: [] }; if (a.al.some(x => al.has(x))) return true; if (a.fl.some(x => fl.has(x))) return true; return dis.some(d => n.includes(d) || d.includes(n)); };
  }
  /* ---------- RNG ---------- */
  function rng(seed) { let s = 0; for (const ch of String(seed)) s = (s * 31 + ch.charCodeAt(0)) >>> 0; s = s || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  /* ---------- plan ---------- */
  function plan(c, tg, FOODS, days) {
    days = days || 14; const F = {}; FOODS.forEach(f => F[f[0]] = f); const ex = excluder(c); const R = rng((c.name || '') + '|' + c.age + '|' + c.w + '|' + (c.seed || 1));
    const nut = (n, g) => { const f = F[n]; return f ? [f[2] * g / 100, f[3] * g / 100, f[4] * g / 100, f[5] * g / 100] : [0, 0, 0, 0]; };
    // resolve templates (with substitutions); drop impossible ones
    const pool = {}; const dropped = [];
    for (const k of Object.keys(T)) pool[k] = (c.budget ? TB[k].concat(T[k]) : T[k]).map(([name, items, tags]) => {
      const out = []; for (const [n, g, role] of items) { if (!ex(n)) { out.push([n, g, role]); continue; } const alt = (c.nobread && BREAD_RE.test(n) ? (BREAD_ALT[k] || BREAD_ALT.x) : c.budget && BUDGET_SUB[n] ? BUDGET_SUB[n].concat(SUB[n] || []) : (SUB[n] || [])).find(s => F[s] && !ex(s)); if (alt) out.push([alt, g, role]); else if (role === 'V' || role === 'F' || role === 'K') continue; else return null; }
      if (!out.some(x => x[2] === 'P' || x[2] === 'C' || x[2] === 'K')) return null;
      const mg = []; out.forEach(x => { const e = mg.find(y => y[0] === x[0]); if (e) e[1] += x[1]; else mg.push(x.slice()); });
      const subbed = mg.length !== items.length || mg.some((x, i) => !items.some(y => y[0] === x[0]));
      const sn = subbed ? mg.filter(x => x[2] !== 'V' && x[2] !== 'F').slice(0, 2).map(x => x[0].replace(/ (مطبوخ|مطبوخة|مسلوق|مسلوقة|مشوي|مشوية)$/, '')).join(' و') : name;
      return { name: sn, items: mg, tags: tags || [] }; }).filter(Boolean);
    const mN = tg.kcal >= 3000 ? '6' : tg.kcal >= 2600 && c.meals !== '5' ? '5' : c.meals;
    const meals = mN === '6' ? [['b', .22], ['s', .10], ['l', .28], ['s', .10], ['d', .20], ['s', .10]] : mN === '3' ? [['b', .30], ['l', .40], ['d', .30]] : mN === '5' ? [['b', .25], ['s', .10], ['l', .30], ['s', .10], ['d', .25]] : [['b', .25], ['l', .35], ['s', .15], ['d', .25]];
    const pShare = { b: 1.1, l: 1.35, d: 1.0, s: 0.45 }; const sumPS = meals.reduce((a, [k, s]) => a + s * pShare[k], 0);
    const recent = { b: [], l: [], d: [], s: [] }; const res = [];
    let fishWeek = 0, legWeek = 0, tot = null;
    for (let day = 0; day < days; day++) {
      if (day % 7 === 0) { fishWeek = 0; legWeek = 0; }
      const dayMeals = []; let dayLeg = false;
      meals.forEach(([k, share], mi) => {
        const P = pool[k]; if (!P.length) return;
        // choose: avoid recent, prefer fish/legume quotas
        let cands = P.filter(t => !recent[k].includes(t.name)); if (!cands.length) cands = P.slice();
        if (k === 'l') { const needFish = fishWeek < 2 && (day % 7) >= 2, f = cands.filter(t => t.tags.includes('fish')); if (needFish && f.length && R() < 0.6) cands = f; }
        if (k !== 's' && cands.length > 3) { const td = 4 * tg.p / tg.kcal; const dens = t0 => { let kk = 0, pp = 0; t0.items.forEach(([n, g]) => { const v = nut(n, g); kk += v[0]; pp += v[1]; }); return kk ? 4 * pp / kk : 0; };
          cands = cands.map(t0 => [t0, Math.abs(dens(t0) - td)]).sort((a, b) => a[1] - b[1]).slice(0, Math.max(3, Math.ceil(cands.length * 0.5))).map(x => x[0]); }
        if (k !== 's' && dayLeg && !c.budget) { const nl = cands.filter(t0 => !t0.tags.includes('legume')); if (nl.length) cands = nl; }
        const t = cands[Math.floor(R() * cands.length)]; if (t.tags.includes('legume')) dayLeg = true;
        recent[k].push(t.name); const keep = k === 's' ? 3 : k === 'l' ? Math.min(6, P.length - 1) : Math.min(4, P.length - 1); while (recent[k].length > Math.max(0, keep)) recent[k].shift();
        if (t.tags.includes('fish')) fishWeek++; if (t.tags.includes('legume')) legWeek++;
        const kT = tg.kcal * share, pT = tg.p * share * pShare[k] / sumPS;
        dayMeals.push(scaleMeal(t, kT, pT, k));
      });
      // day-level balancing: protein (P items), energy (starch, then fat), up to 8 rounds
      tot = () => dayMeals.reduce((a, m) => m.items.reduce((b, it) => { b[0] += it.k; b[1] += it.p; b[2] += it.c; b[3] += it.f; return b; }, a), [0, 0, 0, 0]);
      const all = r => { const o = []; dayMeals.forEach(m => m.items.forEach(it => { if (it.role === r) o.push(it); })); return o; };
      if (tg.ckd) dayMeals.forEach(m => { if (m.slot !== 's' && !m.items.some(it => it.role === 'F') && !ex('زيت زيتون')) m.items.push(mk('زيت زيتون', 5, 'F')); });
      dayMeals.forEach(m => { const fp = m.items.find(it => it.role === 'P'); if (fp) fp.main = true; });
      solveDay(dayMeals);
      if (tg.ckd) { let ch = false; dayMeals.forEach(m => m.items.forEach(it => { if (it.role === 'P' && !it.main && it.g < 30 && it.g > 0) { it.g = 0; it.k = it.p = it.c = it.f = 0; it.fixed0 = true; ch = true; } })); if (ch) { dayMeals.forEach(m => { m.items = m.items.filter(it => !it.fixed0); }); solveDay(dayMeals); } }
      const PBOOST = [['زبادي يوناني لايت', 170, 'P', 's'], ['بيض مسلوق', 50, 'P', 'b'], ['جبنة قريش', 100, 'P', 'd'], ['تونة معلبة بالماء', 80, 'P', 'd'], ['صدر دجاج مشوي', 100, 'P', 'l'], ['لبن خالي الدسم', 250, 'P', 's']];
      if (!tg.ckd) for (let bi = 0, added = 0; bi < PBOOST.length && added < 2; bi++) { if (tot()[1] >= tg.p * 0.95) break; const [bn, bg, br, bs] = PBOOST[bi]; if (!F[bn] || ex(bn)) continue;
        const m = dayMeals.find(x => x.slot === bs) || dayMeals.find(x => x.slot === 'd') || dayMeals[dayMeals.length - 1]; if (!m || m.items.some(it => it.n === bn)) continue; { const it = mk(bn, bg, br); it.boost = true; m.items.push(it); } m.boost = true; added++; solveDay(dayMeals); }
      if (tg.ckd) for (const bn of ['عسل نحل', 'تفاح', 'أرز أبيض مطبوخ']) { if (tot()[1] <= tg.p * 1.08 || ex(bn) || !F[bn]) continue; const m = bn.startsWith('أرز') ? (dayMeals.find(x => x.slot === 'd') || dayMeals[0]) : dayMeals.find(x => x.slot === 'b'); if (m && !m.items.some(it => it.n === bn)) { { const it = mk(bn, bn.startsWith('أرز') ? 100 : bn === 'تفاح' ? 120 : 20, bn.startsWith('أرز') ? 'C' : 'K'); it.boost = true; m.items.push(it); } solveDay(dayMeals); } }
      const BOOST = [['زيت زيتون', 10, 'F', 'l'], ['زيت زيتون', 10, 'F', 'd'], ['تمر', 24, 'K', 's'], ['لوز', 20, 'F', 's'], ['عين جمل', 20, 'F', 's'], ['زبدة فول سوداني', 20, 'F', 'b'], ['طحينة', 15, 'F', 'd'], ['خبز بلدي / عربي', 45, 'C', 'd'], ['موز', 120, 'K', 's'], ['بطاطا مشوية', 150, 'C', 'l'], ['لبن كامل الدسم', 250, 'P', 's'], ['تمر', 24, 'K', 'b'], ['زيت زيتون', 10, 'F', 'b'], ['خبز بلدي / عربي', 45, 'C', 'b'], ['أرز أبيض مطبوخ', 150, 'C', 'd'], ['موز', 120, 'K', 'b'], ['زبيب', 30, 'K', 's'], ['لوز', 20, 'F', 'd']];
      for (let bi = 0, added = 0; bi < BOOST.length && added < 10; bi++) { const t0 = tot(); if (t0[0] >= tg.kcal * 0.97) break; const [bn, bg, br, bs] = BOOST[bi]; if (!F[bn] || ex(bn) || (tg.ckd && F[bn][3] * 4 / F[bn][2] > 0.1)) continue;
        const m = dayMeals.find(x => x.slot === bs) || dayMeals.find(x => x.slot === 'l'); if (!m || m.items.some(it => it.n === bn)) continue; { const it = mk(bn, bg, br); it.boost = true; m.items.push(it); } m.boost = true; added++; solveDay(dayMeals); }
      if (tg.ckd) {
        const dia = (c.cond || []).includes('diabetes') || (c.cond || []).includes('prediabetes');
        const CKB = [['أرز أبيض مطبوخ', 150, 'C', 'l'], ['زيت زيتون', 10, 'F', 'd'], ['تفاح', 150, 'K', 's'], ['كمثرى', 150, 'K', 's'], ['أناناس', 150, 'K', 'b'], ['عنب', 120, 'K', 's'],
          ['زيت عباد الشمس', 10, 'F', 'l'], ['أرز أبيض مطبوخ', 150, 'C', 'd'], ['زبدة', 10, 'F', 'b'], ['بسكويت شاي', 30, 'C', 's']].concat(dia ? [] : [['مربى', 30, 'K', 'b'], ['عسل نحل', 30, 'K', 's']]);
        for (let round = 0; round < 6; round++) {
          let t0 = tot();
          trimP(); t0 = tot();
          if (t0[0] >= tg.kcal * 0.97 && t0[1] <= tg.p * 1.08) break;
          let added = 0;
          for (const [bn, bg, br, bs] of CKB) { t0 = tot(); if (t0[0] >= tg.kcal * 0.97) break; if (!F[bn] || ex(bn)) continue;
            const m = dayMeals.find(x => x.slot === bs) || dayMeals.find(x => x.slot === 'l') || dayMeals[0];
            const cur = m.items.find(it => it.n === bn);
            if (cur) { const [, hi] = bnd(cur); if (cur.g < hi) { setG(cur, Math.min(hi, cur.g + bg)); added++; } continue; }
            const it = mk(bn, bg, br); it.boost = true; m.items.push(it); m.boost = true; added++; }
          if (!added) break;
          dayMeals.forEach(m => { m.items = m.items.filter(it => it.g > 0); });
        }
      }
      if (tg.ckd) { // last pass: protein back under the cap, energy topped up only from protein-free foods
        trimP(); const dia = (c.cond || []).includes('diabetes') || (c.cond || []).includes('prediabetes');
        for (const [bn, bg, bs] of [['زيت زيتون', 10, 'l'], ['زيت زيتون', 10, 'd'], ['زيت عباد الشمس', 10, 'b']].concat(dia ? [] : [['مربى', 30, 'b'], ['عسل نحل', 30, 's']])) {
          const t0 = tot(); if (t0[0] >= tg.kcal * 0.97 || !F[bn] || ex(bn)) continue; const m = dayMeals.find(x => x.slot === bs) || dayMeals[0];
          const cur = m.items.find(it => it.n === bn); const need = (tg.kcal * 0.99 - t0[0]) / (F[bn][2] / 100);
          if (cur) { const [, hi] = bnd(cur); setG(cur, Math.min(hi, cur.g + Math.min(bg * 2, need))); } else { const it = mk(bn, Math.min(bg * 2, need), bn.startsWith('زيت') ? 'F' : 'K'); it.boost = true; m.items.push(it); } }
        for (let k = 0; k < 20 && tot()[0] > tg.kcal * 1.03; k++) { // too much energy → shrink the biggest starch/fat/fruit item one step
          const cand = []; dayMeals.forEach(m => m.items.forEach(it => { if (it.g > 0 && !it.main && (it.role === 'F' || it.role === 'K' || it.role === 'C')) cand.push(it); }));
          if (!cand.length) break; cand.sort((x, y) => y.k - x.k); const it = cand[0], st = stepOf(it), ng = it.g - st;
          if (ng < st * 0.5) { it.g = 0; it.k = it.p = it.c = it.f = 0; } else setG(it, ng); }
        dayMeals.forEach(m => { m.items = m.items.filter(it => it.g > 0); });
      }
      function trimP() { // shrink the most protein-heavy items, one unit at a time; the meal's main protein keeps at least one unit
        for (let k = 0; k < 16 && tot()[1] > tg.p * 1.05; k++) {
          const side = []; dayMeals.forEach(m => m.items.forEach(it => { if (it.g > 0 && it.p > 0.8 && it.role !== 'V' && !(it.main && it.g <= stepOf(it) * 1.01)) side.push(it); }));
          if (!side.length) break; side.sort((x, y) => (x.main - y.main) || (y.p - x.p)); const it = side[0], st = stepOf(it), ng = it.g - Math.max(st, Math.round(it.g * 0.4 / st) * st);
          if (ng < st * 0.75) { if (it.main) setG(it, st); else { it.g = 0; it.k = it.p = it.c = it.f = 0; } } else setG(it, ng); }
      }
      const s = tot(); const gap2 = tg.kcal - s[0];
      if (gap2 > tg.kcal * 0.04) { const m = dayMeals.find(x => x.slot === 'l') || dayMeals[0]; const oil = m.items.find(it => it.n === 'زيت زيتون') || (!ex('زيت زيتون') ? (m.items.push(mk('زيت زيتون', 0, 'F')), m.items[m.items.length - 1]) : null); if (oil) setG(oil, oil.g + Math.min(15, gap2 / 8.84)); }
      dayMeals.forEach(m => { m.items = m.items.filter(it => it.g > 0); });
      dayMeals.forEach(m => { m.tot = m.items.reduce((a, it) => [a[0] + it.k, a[1] + it.p, a[2] + it.c, a[3] + it.f], [0, 0, 0, 0]); });
      res.push({ day: day + 1, meals: dayMeals, tot: tot() });
    }
    const avg = i => res.reduce((a, d) => a + d.tot[i], 0) / res.length; const warn = [];
    const aK = avg(0), aP = avg(1); if (Math.abs(aK / tg.kcal - 1) > 0.05) warn.push(`متوسط سعرات الخطة ${Math.round(aK)} مقابل المستهدف ${tg.kcal}. راجع الكميات.`);
    if (tg.ckd && aP > tg.p * 1.1) warn.push(`متوسط بروتين الخطة ${Math.round(aP)} جم، أعلى من المستهدف (${tg.p} جم) بسبب الأكل العادي. للالتزام الأدق ممكن نستخدم منتجات منخفضة البروتين تحت إشراف أخصائي كلى.`);
    if (!tg.ckd && aP < tg.p * 0.9) warn.push(`متوسط بروتين الخطة ${Math.round(aP)} جم، أقل من المستهدف (${tg.p} جم).`);
    return { days: res, pool, dropped, mealsUsed: mN, avg: [aK, aP, avg(2), avg(3)], warn };
    function mk(n, g, role) { const it = { n, role, g: 0, base: g || 5, k: 0, p: 0, c: 0, f: 0 }; setG(it, g); return it; }
    function bnd(it) { const b = it.base, r = it.role; let lo = r === 'P' ? b * (tg.ckd ? 0.3 : 0.45) : r === 'C' ? b * 0.3 : r === 'K' ? b * 0.5 : 0, hi = r === 'P' ? b * 2.5 : r === 'C' ? b * 3.2 : r === 'F' ? Math.max(b * 3, tg.ckd ? 20 : 12) : r === 'K' ? b * 2.5 : b;
      if (tg.ckd && (r === 'K' || r === 'F')) hi = Math.max(hi, b * 3); if (CAP[it.n]) hi = Math.min(hi, CAP[it.n] * (tg.ckd && it.n === 'زيت زيتون' ? 1.25 : 1));
      if (tg.ckd && F[it.n]) { const pk = F[it.n][3] / F[it.n][2]; if (r === 'C' && pk > 0.025) { hi = Math.min(hi, b * (pk > 0.045 ? 1 : 1.3)); if (pk > 0.03) lo = 0; } if (r === 'P' && !it.main) lo = 0; } if (r === 'K' && !CAP[it.n]) hi = Math.min(hi, 250); if (it.boost) hi = Math.min(hi, it.base * 2); if (r === 'V') lo = hi = b; if (lo > hi) lo = hi; return [lo, hi]; }
    function lim(it, g) { const [lo, hi] = bnd(it); return Math.max(lo, Math.min(hi, g)); }
    function solveDay(dm) { // projected gradient in normalised units (u = grams / base) → hit kcal, protein, fat together
      const its = []; dm.forEach(m => m.items.forEach(it => its.push(it))); const n = its.length;
      const a = its.map(it => { const f = F[it.n] || [0, 0, 0, 0, 0, 0]; return [f[2] * it.base / 100, f[3] * it.base / 100, f[5] * it.base / 100]; });
      const lo = its.map(it => bnd(it)[0] / it.base), hi = its.map(it => bnd(it)[1] / it.base), u0 = its.map(it => it.g / it.base), u = u0.slice();
      const Kt = tg.kcal, Pt = tg.p, Ft = tg.f, two = !!tg.ckd, over = tg.pMaxOver || 0.1, wK = 1, wP = 1.6, wF = 0.15, lam = 0.002;
      for (let iter = 0; iter < 2500; iter++) {
        let K = 0, P = 0, Fa = 0; for (let i = 0; i < n; i++) { K += u[i] * a[i][0]; P += u[i] * a[i][1]; Fa += u[i] * a[i][2]; }
        const eK = K / Kt - 1, eP = P / Pt - 1, eF = Fa / Ft - 1;
        const dP = two ? eP : (eP < 0 ? eP : Math.max(0, eP - over)), ft = two ? 0.3 : 0.1, dF = Math.abs(eF) < ft ? 0 : eF - Math.sign(eF) * ft;
        if (Math.abs(eK) < 0.005 && Math.abs(dP) < 0.01 && dF === 0 && iter > 50) break;
        for (let i = 0; i < n; i++) { if (hi[i] - lo[i] < 1e-9) continue;
          const g = 2 * (wK * eK * a[i][0] / Kt + wP * dP * a[i][1] / Pt + wF * dF * a[i][2] / Ft) + 2 * lam * (u[i] - u0[i]);
          u[i] = Math.max(lo[i], Math.min(hi[i], u[i] - 0.6 * g)); } }
      its.forEach((it, i) => setG(it, u[i] * it.base));
      // greedy integer fix on rounded grams
      for (let k = 0; k < 40; k++) { const t0 = tot(), gap = Kt - t0[0]; if (Math.abs(gap) <= Kt * 0.025) break;
        const cand = its.filter(it => it.role === 'C' || it.role === 'F' || it.role === 'K').sort((a, b) => b.k - a.k); let moved = false;
        for (const it of cand) { const st = stepOf(it), [lo, hi] = bnd(it), ng = it.g + Math.sign(gap) * st; if (ng < lo - 1e-6 || ng > hi + 1e-6) continue; setG(it, ng); moved = true; break; }
        if (!moved) break; } }
    function stepOf(it) { return U[it.n] && (U[it.n][1] === 'بيضة' || U[it.n][1] === 'تمرة' || U[it.n][1] === 'شريحة') ? U[it.n][0] : (it.n.startsWith('خبز') || it.n.startsWith('عيش')) ? 22.5 : (STEP[it.role] || 5); }
    function setB(it, g) { setG(it, lim(it, g)); }
    function setG(it, g) { const st = stepOf(it);
      it.g = (it.role === 'F' || it.role === 'K') && g < st * 0.5 ? 0 : Math.max(st, Math.round(g / st) * st); const v = nut(it.n, it.g); it.k = v[0]; it.p = v[1]; it.c = v[2]; it.f = v[3]; it.m = measure(it.n, it.g); }
    function scaleMeal(t, kT, pT, slot) {
      const items = t.items.map(([n, g, role]) => mk(n, g, role));
      const sum = (arr, i) => arr.reduce((a, it) => a + [it.k, it.p][i], 0);
      const Ps = items.filter(i => i.role === 'P'), Cs = items.filter(i => i.role === 'C'), Ks = items.filter(i => i.role === 'K'), Fs = items.filter(i => i.role === 'F');
      if (slot === 's') { const k0 = sum(items, 0); const f = Math.max(0.6, Math.min(2.2, kT / Math.max(1, k0))); items.forEach(it => setB(it, it.g * f)); return { slot, name: t.name, items }; }
      const pBase = sum(Ps, 1); if (pBase > 0) { const f = Math.max(0.6, Math.min(2.4, pT / pBase)); Ps.forEach(it => setB(it, it.g * f)); }
      const fixed = items.filter(i => i.role !== 'C').reduce((a, it) => a + it.k, 0); const cBase = sum(Cs, 0);
      if (cBase > 0) { const f = Math.max(0.35, Math.min(2.6, (kT - fixed) / cBase)); Cs.forEach(it => setB(it, it.g * f)); }
      else if (Ks.length) { const f = Math.max(0.6, Math.min(2, (kT - (fixed - sum(Ks, 0))) / Math.max(1, sum(Ks, 0)))); Ks.forEach(it => setG(it, it.g * f)); }
      return { slot, name: t.name, items };
    }
  }
  /* ---------- condition guidance ---------- */
  const COND = {
    diabetes: ['السكر', 'وزّع النشويات على الوجبات وماتجمعهاش في وجبة واحدة. ابدأ الوجبة بالخضار والبروتين. ابعد عن العصاير والسكر والحلويات. امشي ١٠–١٥ دقيقة بعد الأكل. وقيس السكر بانتظام لو بتاخد إنسولين أو سلفونيل يوريا (خطر الهبوط).'],
    prediabetes: ['مقدمات السكر', 'نزول ٥–٧٪ من الوزن مع ١٥٠ دقيقة نشاط في الأسبوع بيقلل خطر التحول لسكر بشكل كبير. ابعد عن المشروبات المحلاة، وزوّد الألياف.'],
    htn: ['الضغط', 'نظام DASH: خضار وفاكهة كتير، وألبان قليلة الدسم، والملح أقل من معلقة صغيرة في اليوم. ابعد عن المخللات، والجبن المالح، واللحوم المصنعة، والشوربة الجاهزة، والشيبسي.'],
    dyslip: ['الدهون', 'قلّل الدهون المشبعة (السمن، والزبدة، والجبن الدسم، واللحوم المصنعة)، واطبخ بزيت الزيتون. شوفان أو بقوليات كل يوم، وسمك مرتين في الأسبوع.'],
    ckd: ['الكلى', 'بروتين محسوب، وملح قليل، وتقليل الأكلات العالية في البوتاسيوم والفوسفور (الجبن المطبوخ والرومي، والكولا، والمكسرات، والموز، والبرتقال، والبطاطس). نقع الخضار وسلقها بيقلل البوتاسيوم. <b>النظام مبدئي، ولازم يتراجع حسب تحاليل البوتاسيوم والفوسفور مع طبيب الكلى.</b>'],
    fattyliver: ['الكبد الدهني', 'نزول ٧–١٠٪ من الوزن بيحسّن الكبد بشكل واضح. ابعد عن المشروبات المحلاة والفركتوز والمقليات. القهوة من غير سكر مفيدة لو مفيش مانع.'],
    gout: ['النقرس', 'ابعد عن الكبدة والكلاوي والمأكولات البحرية، وقلّل اللحوم الحمراء والمشروبات المحلاة. اشرب مية كتير. والألبان قليلة الدسم مفيدة.'],
    pcos: ['تكيّس المبايض', 'نزول ٥–١٠٪ من الوزن بيحسّن الدورة والهرمونات. الكارب يكون من مصادر غنية بالألياف، والبروتين في كل وجبة، وتمارين مقاومة.'],
    hypothyroid: ['خمول الغدة', 'دوا الغدة على الريق بمية، والفطار بعده بـ٣٠–٦٠ دقيقة، وبينه وبين القهوة والكالسيوم والحديد ٤ ساعات.'],
    anemia: ['الأنيميا', 'مصادر الحديد (لحوم، وكبدة، وعدس، وفول) مع فيتامين سي (ليمون، وجوافة، وفلفل). الشاي والقهوة بعد الأكل بساعة على الأقل.'],
    gerd: ['ارتجاع المريء', 'وجبات صغيرة، ومفيش أكل قبل النوم بـ٣ ساعات. ابعد عن المقلي والحار والدهون الكتير والنعناع والشوكولاتة. وارفع راس السرير.'],
    osteoporosis: ['هشاشة العظام', 'كالسيوم ١٠٠٠–١٢٠٠ مجم في اليوم (٣ حصص ألبان)، وفيتامين د حسب التحليل، وتمارين مقاومة وتوازن.'],
    celiac: ['حساسية القمح (سيلياك)', 'ممنوع القمح والشعير والجاودار ومنتجاتهم. الشوفان بس لو مكتوب عليه «خالي من الجلوتين». اقرا الملصقات.'],
    lactose: ['حساسية اللاكتوز', 'اللبن الحليب اتشال من النظام. الزبادي واللبن الرايب والجبن الناشف غالبًا بيتحملوا بكميات صغيرة.'],
    g6pd: ['أنيميا الفول (G6PD)', 'ممنوع الفول بكل أشكاله والطعمية. واسأل الصيدلي قبل أي دوا جديد.'],
    hf: ['القلب', 'ملح قليل جدًا، والسوائل حسب تعليمات طبيب القلب. واوزن نفسك كل يوم: زيادة ٢ كجم في يومين محتاجة تكلم الدكتور.'],
  };
  const ALG = { dairy: 'الألبان', egg: 'البيض', fish: 'السمك', shellfish: 'المأكولات البحرية', peanut: 'الفول السوداني', treenut: 'المكسرات', gluten: 'القمح / الجلوتين', sesame: 'السمسم والطحينة' };
  const API = { A, T, SUB, U, SLOT, COND, ALG, targets, plan, excluder, measure, eerChild, rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.NFCLINIC = API;
})(typeof window !== 'undefined' ? window : globalThis);

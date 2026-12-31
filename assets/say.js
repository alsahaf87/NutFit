/* NutFit — «قول أكلت إيه»: turns a spoken (or typed) sentence into diary items, on the device.
   NFSay.parse(text, defaultMeal) -> { items:[{food, g, est, meal, alts}], water, unknown:[…] }
   Foods and household units come from foods.js; amounts without a clear unit are marked est (the visitor reviews every line). */
(function(root){
const lat=s=>String(s||'').replace(/[٠-٩]/g,d=>d.charCodeAt(0)-0x660).replace(/[۰-۹]/g,d=>d.charCodeAt(0)-0x6F0).replace(/[০-৯]/g,d=>d.charCodeAt(0)-0x9E6);
const norm=s=>lat(s).toLowerCase().normalize('NFC').replace(/[\u064B-\u0652\u0640\u0670]/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/٫/g,'.').trim();
/* food name | Egyptian & Gulf words | English | Urdu | Bengali. The first food listed for a word is the default; the visitor can switch it. */
const AL=`أرز أبيض مطبوخ|رز,ارز,رز ابيض,عيش رز|rice,white rice|چاول,سفید چاول|ভাত,সাদা ভাত
أرز بني مطبوخ|رز بني,رز اسمر|brown rice|براؤن چاول|বাদামি ভাত
مكرونة مسلوقة|مكرونه,معكرونه,باستا,سباجتي,اسباجتي,مكرونه حمرا,مكرونه بالصلصه|pasta,macaroni,spaghetti,noodles|پاستا,نوڈلز|পাস্তা,নুডলস
مكرونة قمح كامل مسلوقة|مكرونه قمح كامل,مكرونه سمرا|whole wheat pasta|
شوفان|شوفان,كويكر|oats,oatmeal,porridge|جئی,اوٹس,دلیہ|ওটস
بطاطس محمرة|بطاطس محمره,بطاطس مقليه,بطاطس صوابع,فرايز,بطاط مقلي|fries,french fries,chips and ketchup|فرنچ فرائز,فرائز|ফ্রেঞ্চ ফ্রাই
بطاطس مسلوقة|بطاطس,بطاطا مسلوقه,بطاط,بطاطس مسلوقه,بطاطس بيوريه,بطاطسايه,بطاطساية|potato,potatoes,boiled potato,boiled potatoes|آلو,ابلا آلو|আলু,সেদ্ধ আলু
بطاطس مشوية بقشرها|بطاطس مشويه,بطاطس في الفرن|baked potato,roast potatoes|
بطاطا مشوية|بطاطا,بطاطا مشويه,بطاطا حلوه|sweet potato|شکرقندی|মিষ্টি আলু
برغل مطبوخ|برغل|bulgur|
كينوا مطبوخة|كينوا|quinoa|
كسكسي مطبوخ|كسكسي,كسكس|couscous|
ذرة مسلوقة|دره,ذره,كوز دره|corn|مکئی,بھٹہ|ভুট্টা
خبز بلدي / عربي|عيش,عيش بلدي,خبز,رغيف,ارغفه,خبز عربي,رغيف عيش,رغيف بلدي|bread,pita,flatbread,baladi bread,roti,chapati|روٹی,نان,چپاتی|রুটি,চাপাটি,নান
خبز شامي|عيش شامي,خبز شامي,رغيف شامي|shami bread|
عيش سن (حبة كاملة)|عيش سن,عيش اسمر,خبز اسمر,خبز بر|brown bread,whole wheat bread|
خبز توست أبيض|توست,توست ابيض,عيش توست|toast,white toast|ٹوسٹ,ڈبل روٹی|টোস্ট,পাউরুটি
خبز توست أسمر|توست اسمر,توست بني,توست بر|brown toast,whole wheat toast|براؤن ٹوسٹ|
كورن فليكس|كورن فليكس,كورنفلكس,كورن فلكس|cornflakes,corn flakes,cereal|کارن فلیکس|কর্নফ্লেক্স
شعرية مطبوخة|شعريه,لسان عصفور|vermicelli|سویاں|সেমাই
فريك مطبوخ|فريك|freekeh|
فول مدمس|فول,فول مدمس,فول بالليمون|ful,foul,ful medames,fava beans,beans|فول|
فول بالزيت الحار|فول بالزيت,فول بزيت,فول بالزيت الحار,فول بزيت حار|
عدس مطبوخ|عدس|lentils,daal,dal|دال|ডাল
شوربة عدس|شوربه عدس,شربه عدس,عدس شوربه|lentil soup|دال سوپ|
حمص مطبوخ|حمص حب,حمص مسلوق,حمص شام|chickpeas,chana|چنے|ছোলা
حمص بالطحينة|حمص,حمص بالطحينه,حمص بطحينه|hummus|حمس|
فاصوليا بيضاء مطبوخة|فاصوليا,فاصوليا بيضا|white beans|لوبیا|
فاصوليا حمرا مطبوخة|فاصوليا حمرا|kidney beans,red beans|راجما|রাজমা
لوبيا مطبوخة|لوبيا|black eyed peas|
بسلة خضراء|بسله,بازلاء,بازيلا|peas,green peas|مٹر|মটরশুঁটি
طعمية (فلافل)|طعميه,فلافل,طعمايه|falafel,taameya|فلافل|ফালাফেল
صدر دجاج مشوي|فراخ,دجاج,صدر فراخ,صدور فراخ,صدر دجاج,صدور دجاج,فراخ مشويه,دجاج مشوي,فرخه,فراخ مسلوقه,دجاج مسلوق,فراخ بانيه مشوي,فراخ جريل|chicken,chicken breast,grilled chicken,boiled chicken|چکن,مرغی,گرلڈ چکن|মুরগি,চিকেন,গ্রিলড চিকেন
ورك دجاج مشوي من غير جلد|ورك فراخ,ورك دجاج,دبوس فراخ,دبوس|chicken drumstick,drumstick|
فخذ دجاج مشوي بالجلد|فخد فراخ,فخذ دجاج|chicken thigh|
دجاج مقلي (بروستد)|فراخ مقليه,بروستد,دجاج مقلي,فراخ بانيه,بانيه,فراخ كنتاكي,كنتاكي,بروست,البيك|fried chicken,broast|فرائیڈ چکن,بروسٹ|ফ্রাইড চিকেন
ناجتس دجاج|ناجتس,ناجت|nuggets,chicken nuggets|نگٹس|নাগেটস
صدر ديك رومي|ديك رومي,تركي مدخن,رومي مدخن|turkey,turkey breast|ٹرکی|
بيض مسلوق|بيض,بيضه,بيضات,بيض مسلوق,بيضه مسلوقه|egg,eggs,boiled egg,boiled eggs|انڈا,انڈے,ابلا انڈا,ابلے انڈے|ডিম,সেদ্ধ ডিম
بيض مقلي|بيض مقلي,بيض عيون,بيضه مقليه,اومليت,بيض اومليت,بيض مخفوق|fried egg,fried eggs,omelette,omelet,scrambled eggs|فرائیڈ انڈا,آملیٹ,آملیٹ انڈا|ডিম ভাজি,অমলেট
بياض بيض|بياض بيض,بياض بيضه,بياض|egg white,egg whites|انڈے کی سفیدی|ডিমের সাদা অংশ
لحم بقري مشوي|لحمه,لحم,لحمه مشويه,لحم بقري,لحمه بقري,لحمه مسلوقه,بوفتيك,لحوم|meat,beef,grilled beef,beef curry|گوشت,بیف|মাংস,গরুর মাংস
لحم بقري قليل الدهن مطبوخ (٩٥٪)|لحمه قليله الدهن,لحم قليل الدهن|lean beef|
لحم مفروم ٨٠٪ مطبوخ|لحمه مفرومه,مفروم,عصاج,لحم مفروم|minced meat,ground beef,mince|قیمہ|কিমা
ستيك بقري (فيليه) مشوي|ستيك,فيليه لحم,استيك|steak|اسٹیک|স্টেক
لحم ضأن مشوي|لحم ضاني,ضاني,لحمه ضاني,غنم,لحم غنم,ريش|lamb,mutton|مٹن|খাসির মাংস
كفتة مشوية|كفته,كباب,كفته مشويه,كباب وكفته|kofta,kebab,kabab|کباب,سیخ کباب|কাবাব
كبدة مشوية|كبده,كبده مشويه,كبده اسكندراني|liver|کلیجی|কলিজা
سجق|سجق,سوسيس,نقانق|sausage,sausages|ساسیج|সসেজ
بسطرمة|بسطرمه|pastrami,basterma|
لانشون|لانشون,مرتديلا|luncheon,mortadella|
سمك بلطي مشوي|سمك,سمك مشوي,بلطي,سمكه,فيليه سمك|fish,grilled fish,tilapia|مچھلی|মাছ
سمك سلمون مشوي|سلمون,سالمون|salmon|سالمن|স্যামন
سمك بوري مشوي|بوري|mullet|
ماكريل مشوي|ماكريل|mackerel|
تونة معلبة بالماء|تونه,تونه بالميه,تونا|tuna,tuna in water|ٹونا|টুনা
تونة معلبة بالزيت|تونه بالزيت,تونه بزيت|tuna in oil|
سردين معلب بالزيت|سردين|sardines|
جمبري مسلوق|جمبري,ربيان,روبيان|shrimp,prawns|جھینگے|চিংড়ি
كاليماري مشوي|كاليماري,سبيط,كلماري|calamari|
زبادي|زبادي,روب,زبادو|yogurt,yoghurt,curd|دہی|দই
زبادي يوناني لايت|زبادي يوناني,يوناني,زبادي لايت|greek yogurt,greek yoghurt|یونانی دہی|গ্রিক দই
زبادي قليل الدسم|زبادي قليل الدسم|low fat yogurt|
لبن كامل الدسم|لبن,حليب,لبن كامل الدسم,لبن كامل|milk,whole milk|دودھ|দুধ
لبن خالي الدسم|لبن خالي الدسم,لبن خالي,حليب خالي الدسم,لبن سكيم|skim milk,skimmed milk|
لبن قليل الدسم ١٪|لبن قليل الدسم,حليب قليل الدسم,لبن نص دسم|low fat milk|
لبن رايب|رايب,لبن رايب,لبن عيران,عيران|buttermilk,laban,lassi|لسی,چھاچھ|লাচ্ছি
جبنة بيضاء (دمياطي)|جبنه,جبنه بيضا,جبن,جبنه براميلي,جبنه دمياطي|cheese,white cheese|پنیر|পনির,চিজ
جبنة قريش|جبنه قريش,قريش|cottage cheese|کاٹیج چیز|
جبنة رومي|جبنه رومي|roumy cheese|
جبنة فيتا|فيتا,جبنه فيتا|feta|فیٹا|
جبنة موتزاريلا|موتزاريلا,جبنه موتزاريلا|mozzarella|موزریلا|মোজারেলা
جبنة شيدر|شيدر,جبنه شيدر|cheddar|چیڈر|চেডার
جبنة لبنة|لبنه,جبنه لبنه|labneh|
جبنة نستو / مثلثات|جبنه نستو,نستو,جبنه مثلثات,جبنه لافاش كيري,كيري|cheese triangles,processed cheese|
جبنة كريمي|جبنه كريمي,كريم تشيز,فيلادلفيا|cream cheese|
زبدة|زبده|butter|مکھن|মাখন
سمنة بلدي|سمنه,سمن|ghee|گھی|ঘি
تفاح|تفاح,تفاحه,تفاحات|apple,apples|سیب|আপেল
موز|موز,موزه,موزات|banana,bananas|کیلا,کیلے|কলা
برتقال|برتقال,برتقاله,برتقان|orange,oranges|مالٹا,کینو|কমলা
يوسفي|يوسفي,يوسف افندي|mandarin,tangerine|
عنب|عنب|grapes|انگور|আঙুর
فراولة|فراوله|strawberries,strawberry|اسٹرابیری|স্ট্রবেরি
توت أزرق|توت,توت ازرق,بلوبيري|blueberries|
بطيخ|بطيخ,بطيخه|watermelon|تربوز|তরমুজ
شمام|شمام,كنتالوب,كانتلوب|melon,cantaloupe|خربوزہ|
مانجو|مانجو,مانجا,مانجه,منجا|mango|آم|আম
جوافة|جوافه,جوافايه|guava|امرود|পেয়ারা
رمان|رمان,رمانه|pomegranate|انار|ডালিম
كيوي|كيوي|kiwi|
أناناس|اناناس|pineapple|انناس|আনারস
خوخ|خوخ,خوخه|peach|آڑو|
كمثرى|كمتري,كمثري,كمترايه|pear|ناشپاتی|নাশপাতি
مشمش|مشمش,مشمشه|apricot|
تين|تين,تينه|figs,fig|انجیر|
تمر|تمر,بلح,تمره,بلحه,تمرات|dates,date|کھجور,کھجوریں|খেজুর
زبيب|زبيب|raisins|کشمش|কিশমিশ
أفوكادو|افوكادو|avocado|ایوکاڈو|অ্যাভোকাডো
خيار|خيار,خياره,خيارات|cucumber,cucumbers|کھیرا|শসা
طماطم|طماطم,قوطه,طماطمايه,بندوره|tomato,tomatoes|ٹماٹر|টমেটো
خس|خس|lettuce|سلاد پتہ|
جرجير|جرجير|arugula,rocket|
سبانخ|سبانخ|spinach|پالک|পালং শাক
بروكلي مسلوق|بروكلي|broccoli|بروکلی|ব্রকলি
قرنبيط|قرنبيط,زهره|cauliflower|گوبھی|ফুলকপি
كوسة|كوسه,كوسا|zucchini,courgette|
باذنجان مشوي|بتنجان,باذنجان,بابا غنوج|eggplant,aubergine|بینگن|বেগুন
جزر|جزر,جزره|carrot,carrots|گاجر|গাজর
فلفل رومي|فلفل,فلفل رومي,فلفل اخضر|pepper,green pepper|شملہ مرچ|ক্যাপসিকাম
فلفل ألوان|فلفل الوان|bell pepper|
بصل|بصل,بصله|onion|پیاز|পেঁয়াজ
مشروم|مشروم,فطر,عيش الغراب|mushroom,mushrooms|مشروم|মাশরুম
بامية مطبوخة|باميه|okra|بھنڈی|ঢেঁড়স
فاصوليا خضراء|فاصوليا خضرا|green beans|
ملوخية مطبوخة|ملوخيه|molokhia,mulukhiyah|
سلطة خضراء بدون زيت|سلطه,سلطه خضرا,سلطه خضار,سلطات|salad,green salad|سلاد|সালাদ
زيت زيتون|زيت زيتون,زيت|olive oil,oil|زیتون کا تیل,تیل|অলিভ অয়েল,তেল
زيت عباد الشمس|زيت عباد,زيت دره|sunflower oil|
لوز|لوز,مكسرات|almonds,almond,nuts,mixed nuts|بادام|বাদাম,কাঠবাদাম
عين جمل|عين جمل,جوز|walnuts|اخروٹ|আখরোট
كاجو|كاجو|cashews|کاجو|কাজু
فول سوداني محمص|فول سوداني,سوداني|peanuts|مونگ پھلی|চিনাবাদাম
فستق|فستق|pistachios|پستہ|পেস্তা
بندق|بندق|hazelnuts|
زبدة فول سوداني|زبده فول سوداني,زبده الفول السوداني,بينت باتر|peanut butter|پینٹ بٹر|পিনাট বাটার
طحينة|طحينه,سلطه طحينه|tahini|
بذور الشيا|شيا,بذور الشيا,بذور شيا|chia,chia seeds|چیا سیڈز|চিয়া সিড
لب أبيض|لب,لب ابيض|pumpkin seeds|
زيتون أخضر|زيتون,زيتون اخضر|olives|زیتون|জলপাই
مايونيز|مايونيز|mayonnaise,mayo|مایونیز|মেয়োনিজ
عصير برتقال طبيعي|عصير برتقال,عصير|orange juice,juice|اورنج جوس,جوس|কমলার রস,জুস
عصير تفاح|عصير تفاح|apple juice|
عصير مانجو معلب|عصير مانجو,عصير مانجا|mango juice|
قهوة سادة|قهوه,قهوه ساده,قهوه تركي,اسبريسو,امريكانو,نسكافيه,قهوه عربيه,كوفي|coffee,black coffee,espresso|کافی|কফি
لاتيه بلبن كامل|لاتيه,كابتشينو,قهوه بلبن,نسكافيه بلبن,قهوه بالحليب|latte,cappuccino,coffee with milk|دودھ والی کافی|দুধ কফি
شاي من غير سكر|شاي,شاي من غير سكر,شاي ساده,شاي اخضر,شاي بدون سكر|tea,green tea,tea without sugar|چائے,سبز چائے|চা
شاي بالسكر (معلقتين)|شاي بسكر,شاي بالسكر|tea with sugar,sweet tea|
مياه غازية|بيبسي,كوكاكولا,كولا,حاجه ساقعه,مياه غازيه,ميه غازيه,سفن اب,سبرايت,كانز,كوكا,ميرندا,فانتا|soda,coke,cola,pepsi,soft drink,sprite|کولڈ ڈرنک,پیپسی,کوک|কোক,পেপসি
مشروب طاقة|مشروب طاقه,ريد بول,بايسون|energy drink,red bull|انرجی ڈرنک|এনার্জি ড্রিংক
سموذي فواكه|سموذي,سموثي|smoothie|
بروتين شيك (واي بالمية)|بروتين شيك,واي بروتين,سكوب بروتين,شيك بروتين,بروتين,واي|protein shake,whey,whey protein|پروٹین شیک|প্রোটিন শেক
سحلب|سحلب|sahlab|
سكر أبيض|سكر|sugar|چینی|চিনি
عسل نحل|عسل,عسل نحل|honey|شہد|মধু
شوكولاتة باللبن|شوكولاته,شيكولاته,شوكلاته,شوكولاطه,شوكولاته باللبن|chocolate,milk chocolate|چاکلیٹ|চকলেট
شوكولاتة داكنة ٧٠٪|شوكولاته داكنه,شوكولاته غامقه,دارك شوكليت|dark chocolate|ڈارک چاکلیٹ|ডার্ক চকলেট
آيس كريم فانيليا|ايس كريم,جيلاتي,ايسكريم|ice cream|آئس کریم|আইসক্রিম
دونات|دونات,دوناتس|donut,doughnut|ڈونٹ|ডোনাট
مربى|مربي|jam|جیم|জ্যাম
حلاوة طحينية|حلاوه,حلاوه طحينيه|halawa,halva|حلوہ|হালুয়া
بسبوسة|بسبوسه|basbousa|
كنافة|كنافه|kunafa,knafeh|
أم علي|ام علي|um ali|
رز بلبن|رز بلبن,ارز بلبن,رز بالحليب|rice pudding|کھیر|পায়েস
جلاش بالمكسرات|جلاش,بقلاوه|baklava|
قطايف|قطايف|qatayef|
كيك إسفنجي|كيك,كيكه,تورته|cake|کیک|কেক
كرواسون|كرواسون|croissant|
بسكويت شاي|بسكويت,بسكوت,بسكوته|biscuit,biscuits,cookies|بسکٹ|বিস্কুট
بقسماط|بقسماط|rusk|رس|
فطيرة جبنة|فطيره جبنه,فطيره,فطاير|cheese pie|
منقوشة زعتر|منقوشه,مناقيش,منقوشه زعتر|manakish|
كعك بالسمسم (سميط)|سميط,كعك|
شوفان بالفواكه (جرانولا)|جرانولا|granola|گرینولا|গ্রানোলা
فطير مشلتت|فطير,فطير مشلتت|feteer|
بيتزا مارجريتا|بيتزا,بيتزا مارجريتا|pizza,margherita pizza|پیزا|পিজ্জা,পিৎজা
بيتزا بيبروني|بيتزا بيبروني,بيبروني|pepperoni pizza|
برجر لحم (ساندوتش)|برجر,همبرجر,برغر|burger,hamburger|برگر|বার্গার
شاورما دجاج (ساندوتش)|شاورما,شاورما فراخ,شاورما دجاج,شاورمه|shawarma,chicken shawarma|شوارما|শাওয়ারমা
شاورما لحم (ساندوتش)|شاورما لحمه,شاورما لحم|beef shawarma,meat shawarma|
هوت دوج|هوت دوج|hot dog|ہاٹ ڈاگ|হট ডগ
كريب دجاج|كريب,كريب فراخ|crepe|
شيبسي|شيبسي,شيبس,بطاطس شيبسي|chips,crisps,potato chips|چپس|চিপস
فشار|فشار,بوشار|popcorn|پاپ کارن|পপকর্ন
سوشي (كاليفورنيا رول)|سوشي|sushi|
كشري|كشري|koshari,kushari|
محشي ورق عنب|ورق عنب,محشي ورق عنب|stuffed grape leaves,dolma|
محشي كرنب|محشي,محشي كرنب|stuffed cabbage|
محشي كوسة|محشي كوسه,كوسه محشيه|
مسقعة|مسقعه|moussaka|
ملوخية بالفراخ|ملوخيه بالفراخ,ملوخيه بفراخ|
بامية باللحمة|باميه باللحمه,باميه بلحمه|
فتة بالأرز واللحمة|فته,فته لحمه|fatta|
مكرونة بشاميل|بشاميل,مكرونه بشاميل,مكرونه بالبشاميل|bechamel pasta,lasagna|
كبسة دجاج|كبسه,كبسه دجاج,كبسه فراخ,برياني,بخاري,رز بخاري|kabsa,biryani,chicken biryani|بریانی|বিরিয়ানি
مندي لحم|مندي,مندي لحم,مظبي,حنيذ|mandi|
حواوشي|حواوشي,رغيف حواوشي|hawawshi|
بيض بالبسطرمة|بيض بالبسطرمه,بيض ببسطرمه|
شكشوكة|شكشوكه|shakshuka|
مجدرة|مجدره|mujaddara|
فول صويا مسلوق|فول صويا,ادامامي|soybeans,edamame|
صفار بيض|صفار,صفار بيض|egg yolk|
زبادي يوناني كامل الدسم|زبادي يوناني كامل الدسم|full fat greek yogurt|
جبنة بارميزان|بارميزان|parmesan|
جبنة موتزاريلا قليلة الدسم|موتزاريلا لايت|light mozzarella|
تين مجفف|تين مجفف|dried figs|
ليمون|ليمون,ليمونه|lemon|لیموں|লেবু
ثوم|توم,ثوم|garlic|لہسن|রসুন
كرنب|كرنب,ملفوف|cabbage|بند گوبھی|বাঁধাকপি
بنجر|بنجر,شمندر|beetroot|چقندر|বিট
كرفس|كرفس|celery|
بذر الكتان|بذر كتان,بذر الكتان|flaxseed|السی|তিসি
جوز هند مبشور|جوز هند|coconut|ناریل|নারকেল`;
/* grams for foods.js items without household units: [piece, plate] */
const EX={'خبز شامي':[70],'عيش سن (حبة كاملة)':[60],'بطاطس محمرة':[100,150],'كورن فليكس':[30,40],'شعرية مطبوخة':[140,180],'فريك مطبوخ':[160,200],'فول بالزيت الحار':[170,200],'شوربة عدس':[245,300],
'لحم مفروم ٨٠٪ مطبوخ':[100,150],'كاليماري مشوي':[100,150],'سجق':[60,120],'بسطرمة':[30],'جبنة بيضاء (دمياطي)':[40],'جبنة لبنة':[30],'جبنة رومي':[30],'جبنة نستو / مثلثات':[17],'ملوخية مطبوخة':[200,200],
'سلطة خضراء بدون زيت':[150,200],'جوز هند مبشور':[10],'مسقعة':[250,250],'ملوخية بالفراخ':[300,300],'بامية باللحمة':[300,300],'بيض بالبسطرمة':[130,130],'بيتزا بيبروني':[107],'هوت دوج':[100],'كريب دجاج':[250],
'سوشي (كاليفورنيا رول)':[30,180],'جلاش بالمكسرات':[60],'كيك إسفنجي':[60],'حلاوة طحينية':[30],'عصير مانجو معلب':[250],'سموذي فواكه':[350],'فطيرة جبنة':[120],'بقسماط':[15],'منقوشة زعتر':[150],
'كعك بالسمسم (سميط)':[90],'شوفان بالفواكه (جرانولا)':[50,60],'محشي ورق عنب':[15,150],'محشي كرنب':[25,200],'مكرونة بشاميل':[250,250],'فطير مشلتت':[100],'طعمية (فلافل)':[17,100],'كفتة مشوية':[50,150],
'بيض مسلوق':[50,100],'بيض مقلي':[46,92],'سمك بلطي مشوي':[150],'شوفان':[40,40],'مشمش':[35]};
const CAT={'نشويات':[150,250],'بقوليات':[150,200],'بروتين':[120,150],'ألبان':[30,100],'فواكه':[120,160],'خضار':[100,200],'دهون ومكسرات':[15,50],'مشروبات':[240,240],'حلويات':[60,150],'مخبوزات':[60,120],'مطاعم وأكل سريع':[150,200],'أكلات شعبية':[300,300]};
const NW={'صفر':0,'واحد':1,'واحده':1,'اتنين':2,'اثنين':2,'اتنان':2,'تلاته':3,'ثلاثه':3,'تلات':3,'ثلاث':3,'تلت':3,'اربعه':4,'اربع':4,'خمسه':5,'خمس':5,'سته':6,'ست':6,'سبعه':7,'سبع':7,'تمانيه':8,'ثمانيه':8,'تمن':8,'تمان':8,'ثمان':8,'تسعه':9,'تسع':9,'عشره':10,'عشر':10,'خمستاشر':15,'عشرين':20,'خمسين':50,'ميه جرام':100,'ميتين':200,'مييتين':200,'تلتميه':300,'ربعميه':400,'خمسميه':500,'نص':.5,'نصف':.5,'ربع':.25,'تلتين':.67,
one:1,a:1,an:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,half:.5,quarter:.25,couple:2,
'ایک':1,'دو':2,'تین':3,'چار':4,'پانچ':5,'چھ':6,'آدھا':.5,'آدھی':.5,'একটি':1,'একটা':1,'এক':1,'দুই':2,'দুটি':2,'দুটো':2,'তিন':3,'তিনটি':3,'তিনটা':3,'চার':4,'পাঁচ':5,'আধা':.5,'অর্ধেক':.5};
const UW={cup:'كوب,كوبايه,كوبايات,كبايه,كبايات,كوبيه,اكواب,كاس,كاسه,كاسات,فنجان,مج,cup,cups,glass,glasses,mug,کپ,گلاس,কাপ,গ্লাস',spoon:'معلقه,ملعقه,معالق,ملاعق,معلقات,spoon,spoons,چمچ,চামচ',tbsp:'tablespoon,tablespoons,tbsp',tsp:'teaspoon,teaspoons,tsp',plate:'طبق,صحن,اطباق,صحون,سلطانيه,بول,plate,plates,bowl,bowls,پلیٹ,پیالہ,প্লেট,বাটি',
g:'جرام,جم,غرام,جرامات,غ,g,gm,gram,grams,گرام,গ্রাম',kg:'كيلو,كجم,kg,kilo,کلو,কেজি',ml:'مل,ملي,ml,এমএল',l:'لتر,ليتر,liter,litre',hand:'قبضه,حفنه,كمشه,handful,مٹھی,মুঠো',
piece:'قطعه,قطع,حته,حتت,حبه,حبات,حبايه,شريحه,شرايح,قرص,اقراص,صباع,صوابع,واحده,ساندوتش,سندوتش,ساندوتشات,سندوتشات,علبه,علب,كيس,اكياس,كانز,سكوب,بوله,مثلث,مثلثات,ربعايه,piece,pieces,slice,slices,loaf,can,cans,sandwich,sandwiches,scoop,scoops,pack,bag,box,ٹکڑا,ٹکڑے,سلائس,টুকরো,টুকরা,স্লাইস'};
const U={};for(const k in UW)UW[k].split(',').forEach(w=>U[norm(w)]=k);
const MEAL={b:'فطرت,فطار,الفطار,فطاري,افطرت,الصبح,breakfast,ناشتہ,ناشتے,নাস্তা,নাশতা,সকালে',l:'اتغديت,غدا,الغدا,غداي,تغديت,الظهر,lunch,دوپہر,দুপুরে',d:'اتعشيت,عشا,العشا,عشاي,تعشيت,بالليل,dinner,supper,رات,রাতে',s:'سناك,سناكس,snack,snacks'};
const MW={};for(const k in MEAL)MEAL[k].split(',').forEach(w=>MW[norm(w)]=k);
const STOP=new Set(('لا والله حاجه حاجات انا اكلت كلت اكل شربت خدت اخدت كان كانت كنت معاه معاها معاهم مع و في على علي من ال النهارده انهارده امبارح بعد بعدين بعدها وبعدين كمان شويه شويت حوالي تقريبا يعني ولا او بس هو هي ده دي دول كده طيب الاول واحد بقي حلو كويس جنبه جنبهم فيه فيها عليه عليها كبير كبيره كبار صغير صغيره صغيرين متوسط متوسطه وسط الاكل اكله مشوي مشويه مسلوق مسلوقه مسلوقين مشويين مقليين مقلي مقليه محمره مطبوخ مطبوخه بلدي طازه ساده عملت عندي لما قبل الساعه ثم ايضا كذلك شربه اللي طبيعي i ate had eaten drank for and with of the some then also my to in on was today about around after that it we plus میں نے کھایا کھائی کھائے پیا پی اور کے کا کی ساتھ آج سے ہے ہیں پھر میں আমি খেয়েছি খেলাম আর এবং সাথে সঙ্গে আজ পান করেছি একটু ও')
 .split(/\s+/).map(norm));
const SEP=/^[,،؛;.!؟?|+\n]$/, AND=new Set(['و','and','اور','আর','এবং','then','وبعدين','بعدين','plus','مع','with','ثم'].map(norm));
const NEG=new Set(['بدون','بلاش','without','ماكلتش','ماشربتش','بغیر','ছাড়া','no'].map(norm));
const WATER=new Set(['ميه','مايه','مياه','ماء','مويه','water','پانی','পানি','জল'].map(norm));
let IDX=null,FD=null;
function build(foods){
  FD=foods;IDX=new Map();const by={};foods.forEach(f=>by[f[0]]=f);
  AL.split('\n').forEach(r=>{const p=r.split('|'),f=by[p[0]];if(!f)return;const add=a=>{a=norm(a);if(!a)return;const t=a.split(/\s+/);const k=t[0];if(!IDX.has(k))IDX.set(k,[]);IDX.get(k).push([t,f])};
    p.slice(1).join(',').split(',').forEach(add);add(p[0].replace(/\(.*?\)|\/.*$/g,''))});
  IDX.forEach(v=>v.sort((a,b)=>b[0].length-a[0].length));
}
const strip=w=>{const o=[w];const push=x=>{if(x.length>=2&&!o.includes(x))o.push(x)};
  if(/^[\u0621-\u064A]/.test(w)){let v=[w];if(w[0]==='و'&&w.length>2)v.push(w.slice(1));if(/^[فب]/.test(w)&&w.length>3)v.push(w.slice(1));if(/^و[ب]/.test(w)&&w.length>5)v.push(w.slice(2));
    v.forEach(x=>{push(x);if(x.startsWith('ال')&&x.length>4)push(x.slice(2));if(x.startsWith('لل')&&x.length>4)push(x.slice(2))})}
  return o};
const dual=w=>{const o=[];for(const x of strip(w)){if(x.length<5)continue;if(x.endsWith('تين'))o.push(x.slice(0,-3)+'ه',x.slice(0,-3));else if(x.endsWith('ين'))o.push(x.slice(0,-2))}return o.length?o:null};
function foodAt(T,i){
  let best=null;
  const tryW=(forms,q)=>{for(const f0 of forms){const L=IDX.get(f0);if(!L)continue;for(const [t,f] of L){if(best&&t.length<=best.n)break;let ok=true;for(let k=1;k<t.length&&ok;k++){const w=T[i+k];ok=!!w&&(w===t[k]||('ال'+t[k])===w||strip(w).some(x=>x===t[k]&&w[0]!=='و'))}if(ok){best={f,n:t.length,word:t.join(' '),q};break}}}};
  tryW(strip(T[i]),null);
  if(!best){const d=dual(T[i]);if(d&&!d.some(x=>U[x]))tryW(d,2)}
  return best;
}
const unitOf=w=>{for(const x of strip(w))if(U[x])return {u:U[x],w:x};const d=dual(w);if(d)for(const x of d)if(U[x])return {u:U[x],w:x,two:true};return null};
const numOf=w=>{if(/^\d+(\.\d+)?$/.test(w))return +w;const f=/^(\d+)\/(\d+)$/.exec(w);if(f&&+f[2])return +f[1]/+f[2];for(const x of strip(w))if(NW[x]!==undefined)return NW[x];return null};
const BIG=new Set(['كبير','كبيره','كبار','large','big'].map(norm)),SML=new Set(['صغير','صغيره','صغيرين','small'].map(norm));
function qtyAt(T,i){ // number words + unit
  let j=i,n=null,u=null,sz=1,x;
  if((x=numOf(T[j]||''))!==null){n=x;j++;
    if(T[j]&&/^و(نص|نصف|ربع|تلت)$/.test(T[j])){n+=/ربع/.test(T[j])?.25:/تلت/.test(T[j])?.33:.5;j++}
    else if(['و','and'].includes(T[j])&&['نص','نصف','ربع','half'].includes(T[j+1])){n+=T[j+1]==='ربع'?.25:.5;j+=2}
    else if(n<1&&(x=numOf(T[j]||''))!==null&&x>=1&&T[j]==='a')j++;
  }
  const uu=T[j]&&unitOf(T[j]);
  if(uu&&!(n===null&&foodAt(T,j)&&foodAt(T,j).n>1)){u=uu.u;j++;if(uu.two)n=(n||1)*2;
    if(T[j]&&/^و(نص|ربع)$/.test(T[j])){n=(n||1)+(T[j]==='وربع'?.25:.5);j++}
    if(BIG.has(T[j])){if(u==='spoon')u='tbsp';else sz=1.3;j++}else if(SML.has(T[j])){if(u==='spoon')u='tsp';else sz=.7;j++}
    if(T[j]==='of'||T[j]==='من')j++}
  if(j===i)return null;
  return {n:n===null?1:n,u,uw:uu&&uu.w,sz,len:j-i,bare:n!==null&&!u};
}
const frac=l=>{const m=/^(\d+)\s/.exec(lat(l));return m?+m[1]:/^نص/.test(l)?.5:/^ربع/.test(l)?.25:1};
function unitsOf(f){const r={};(f[8]||[]).forEach(([l,g])=>{const v=g/frac(l);if(/كوب/.test(l)){r.cup=r.cup||v}else if(/معلقة كبيرة/.test(l))r.tbsp=r.tbsp||v;else if(/معلقة صغيرة/.test(l))r.tsp=r.tsp||v;else if(/طبق/.test(l)){r.plate=r.plate||v;if(/صغير/.test(l))r.sm=1}else if(/قبضة/.test(l))r.hand=r.hand||v;else if(!r.piece)r.piece=/نص صدرة/.test(l)?g:/نص حبة/.test(l)?g*2:v});
  const e=EX[f[0]];if(e){r.piece=e[0]&&!((f[8]||[]).length&&r.piece)?e[0]:r.piece;if(e[1])r.plate=r.plate||e[1]}return r}
function grams(f,q){
  const u=unitsOf(f),c=CAT[f[1]]||[100,200],liq=f[1]==='مشروبات'||/^لبن/.test(f[0]);
  const fat=/^(زيت (?!و)|زبدة|سمنة|مايونيز|طحينة|سكر|عسل|مربى)/.test(f[0]);
  const def=()=>liq?u.cup||u.piece||240:fat?(u.tsp||u.tbsp||5):/^زبادي/.test(f[0])?u.piece||150:u.piece||u.plate||u.cup||u.hand||c[0];
  if(!q)return {g:def(),est:true};
  if(q.bare){if(q.n>=25)return {g:q.n,est:false};return {g:q.n*(liq?u.cup||u.piece||240:u.piece||def()),est:!u.piece}}
  const n=q.n*(q.sz<1&&u.sm?1:q.sz);
  switch(q.u){
    case 'g':case 'ml':return {g:q.n,est:false};
    case 'kg':case 'l':return {g:q.n*1000,est:false};
    case 'cup':return {g:n*(u.cup||(liq?240:/جم|بذور/.test(f[0])?160:f[1]==='بروتين'?150:200)),est:!u.cup};
    case 'spoon':return {g:n*(f[0]==='سكر أبيض'?u.tsp:u.tbsp||(fat?14:15)),est:true};
    case 'tbsp':return {g:n*(u.tbsp||15),est:!u.tbsp};
    case 'tsp':return {g:n*(u.tsp||(u.tbsp?u.tbsp/3:5)),est:!u.tsp};
    case 'plate':return {g:n*(u.plate||(u.cup&&!liq?u.cup*(f[1]==='نشويات'?1.5:1):c[1])),est:true};
    case 'hand':return {g:n*(u.hand||28),est:true};
    default:return {g:n*(/ساندوتش|سندوتش/.test(q.uw||'')&&!/ساندوتش/.test(f[0])?Math.max(u.piece||0,80):u.piece||def()),est:!u.piece};
  }
}
function parse(text,meal){
  if(!IDX)build(root.NFFOODS||[]);
  let s=norm(text).replace(/من غير/g,'بدون').replace(/(^|\s)و(\d)/g,'$1و $2').replace(/شاي بدون سكر/g,'شاي').replace(/(\d)[,،](\d)/g,'$1.$2').replace(/(\d)([^\d\s.\/])/g,'$1 $2').replace(/([,،؛;!؟?|+\n])/g,' $1 ').replace(/\.(?!\d)/g,' . ').replace(/[^\p{L}\p{M}\p{N}\s.,،؛;!؟?|+\/\n]/gu,' ');
  const T=s.split(/[^\S\n]+/).filter(Boolean),items=[],unknown=[];let cur=meal||'l',pend=null,last=null,neg=false,sep=true,water=0,unk=[];
  const flush=()=>{if(unk.length){unknown.push(unk.join(' ').replace(/^و(?=[\u0621-\u064A]{3})/,''));unk=[]}};
  const put=(f,q,word,raw)=>{const add=!q&&raw&&raw[0]==='ب'&&word[0]!=='ب'&&last&&last.food[1]==='مشروبات';const r=add&&/^لبن/.test(f[0])?{g:50,est:true}:grams(f,q);const it={food:f,g:Math.max(1,Math.round(r.g)),est:r.est,meal:cur,word,q,hasQ:!!q};items.push(it);last=it;return it};
  for(let i=0;i<T.length;){
    const w=T[i];
    if(SEP.test(w)){flush();sep=true;pend=null;neg=false;i++;continue}
    if(NEG.has(w)){flush();neg=true;i++;continue}
    const mk=MW[w]||(w[0]==='و'&&MW[w.slice(1)])||(w.startsWith('لل')&&MW['ال'+w.slice(2)])||(w[0]==='ع'&&MW[w.slice(1)]);
    if(mk&&!(foodAt(T,i))){flush();cur=mk;last=null;pend=null;i++;continue}
    if(strip(w).some(x=>WATER.has(x))&&!foodAt(T,i)){flush();const q=pend;pend=null;if(neg)neg=false;else {let k=i+1,z=q;if(!z&&T[k]&&T[k][0]!=='و'&&!foodAt(T,k)){const Q2=qtyAt(T,k);if(Q2){z=Q2;i+=Q2.len}}water+=z?(z.u==='l'?z.n*1000:z.u==='ml'?z.n:z.n*(z.u==='piece'?500:250)):250}last=null;i++;continue}
    const F=foodAt(T,i),Q=F&&F.n>1?null:qtyAt(T,i);
    if(Q&&!(F&&!numOf(w)&&!unitOf(w))){flush();
      const j=i+Q.len,starts=w[0]==='و'&&w!=='واحد'&&w!=='واحده';
      if(last&&!last.hasQ&&!sep&&!starts){const nf=T[j]&&foodAt(T,j),nq=nf&&T[j+nf.n]&&T[j+nf.n][0]!=='و'&&!AND.has(T[j+nf.n])?qtyAt(T,j+nf.n):null;
        const joined=T[j]&&(T[j][0]==='و'&&nf||AND.has(T[j])||SEP.test(T[j]));
        const wat=T[j]&&strip(T[j]).some(x=>WATER.has(x));
        if((!nf&&!wat)||nq||joined){const r=grams(last.food,Q);last.g=Math.max(1,Math.round(r.g));last.est=r.est;last.hasQ=true;i=j;continue}}
      pend=Q;i=j;sep=false;continue}
    if(F){flush();i+=F.n;if(neg){neg=false;pend=null;last=null;continue}
      if(last&&!sep&&!pend&&!F.q&&w[0]!=='و'&&last.food!==F.f&&norm(last.food[0]).split(' ')[0]===norm(F.f[0]).split(' ')[0]){last.food=F.f;last.word=F.word;const r=grams(F.f,last.q);last.g=Math.max(1,Math.round(r.g));last.est=r.est;continue}
      let q=pend;pend=null;if(F.q)q={n:F.q*(q&&q.bare?q.n:1),u:null,sz:1,bare:true};put(F.f,q,F.word,w);sep=false;continue}
    if(AND.has(w)){flush();sep=true;i++;continue}
    if(last&&last.q&&last.q.u&&last.q.sz===1&&(BIG.has(w)||SML.has(w))&&!/^(g|kg|ml|l)$/.test(last.q.u)){const q=last.q;if(q.u==='spoon')q.u=BIG.has(w)?'tbsp':'tsp';else q.sz=BIG.has(w)?1.3:.7;last.g=Math.max(1,Math.round(grams(last.food,q).g));i++;continue}
    if(STOP.has(w)||strip(w).some(x=>STOP.has(x))||/^[\d.\/]+$/.test(w)){i++;continue}
    unk.push(w);pend=null;neg=false;last=null;i++;
  }
  flush();
  items.forEach(it=>it.alts=alts(it));
  return {items,water:Math.round(water),unknown};
}
function alts(it){ // foods that share the spoken word, for the "change" list
  const h=norm(it.word).split(' ')[0].replace(/^ال/,''),out=[it.food];
  const same=(IDX.get(h)||[]).map(x=>x[1]);
  const stem=norm(it.food[0]).split(' ')[0];
  same.concat(FD.filter(f=>norm(f[0]).split(' ').some(w=>w===stem||w===h))).forEach(f=>{if(!out.includes(f)&&out.length<9)out.push(f)});return out}
root.NFSay={parse,grams,norm,build,unitsOf};
if(typeof module!=='undefined')module.exports=root.NFSay;
})(typeof window!=='undefined'?window:globalThis);

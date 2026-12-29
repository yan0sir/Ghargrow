import * as THREE from "three";
import { v3 } from "@/components/farm/models";
import { models } from "@/components/three/glb";

/*
 * One "rig" per machine for the scroll explorer: the 3D model (from Blender, faces +X, ground at y = 0),
 * the camera pose and label anchor for each of its five chapters, which parts float out in which chapter,
 * and a per-frame update that animates that machine's systems (discs, rotors, ram, walkers…).
 */
type L = { en: string; ar: string };
export type Chapter = { key: string; title: L; body: L; stat: string; statLabel: L };
export type Pose = { pos: THREE.Vector3; tgt: THREE.Vector3 };
export type Part = { o: THREE.Object3D; off: THREE.Vector3; ch: number };
export type FX = { time: number; dt: number; f: number; e: number[]; outs: number[]; /** closing view, 0..1 */ o: number };
export type Rig = {
  root: THREE.Group;
  /** where the model sits on the turntable (model units) */
  offset: THREE.Vector3;
  /** turntable scale, so every machine fills the stage about the same */
  scale: number;
  /** soft contact shadow size under the machine (model units) */
  contact: [number, number];
  /** camera per chapter: pos in world units, tgt in turntable units */
  poses: Pose[];
  /** label anchor per chapter, model units */
  anchors: THREE.Vector3[];
  parts: Part[];
  update: (fx: FX) => void;
  /** framing for portrait screens, when the wide one would crop the machine */
  narrow?: Rig["poses"];
  /** how much the overview swings on the turntable (1 = default; long machines need less) */
  spin?: number;
  /** half-width of the floor and its shadow, in world units (default 7) */
  reach?: number;
  /** how far the camera drifts with the pointer (1 = default) */
  sway?: number;
  /** reach of the contact shading, in world units (thin structures want less) */
  ao?: number;
  /** called when the explorer goes away (models that load from a file) */
  dispose?: () => void;
};
import type { RigKind } from "./rigKinds";
export type { RigKind };

const c = (key: string, stat: string, en: [string, string, string], ar: [string, string, string]): Chapter => ({
  key,
  stat,
  title: { en: en[0], ar: ar[0] },
  body: { en: en[1], ar: ar[1] },
  statLabel: { en: en[2], ar: ar[2] },
});
const intro = (name: string, stat: string, en: string, ar: string) =>
  c("overview", stat, [`Meet the ${name}`, "Scroll to look inside. Drag to turn it around.", en], [`تعرّف على ${name}`, "مرّر لترى ما بداخله. اسحب لتدويره.", ar]);

export const CHAPTERS: Record<RigKind, Chapter[]> = {
  axion: [
    intro("AXION 820", "197", "hp maximum output", "حصاناً أقصى قدرة"),
    c("engine", "+35", ["6.8 litres, six cylinders", "A DPS engine with a variable-geometry turbo: high torque at low revs, and up to 35 hp of extra boost released in six steps.", "hp CPM boost"], ["6.8 لتر، ست أسطوانات", "محرك DPS بشاحن توربيني متغيّر الهندسة: عزم عالٍ عند سرعات منخفضة، وحتى 35 حصاناً إضافية تُطلق على ست مراحل.", "حصاناً قوة إضافية"]),
    c("gears", "24/24", ["HEXASHIFT, at your fingertips", "Six powershift speeds across four ranges, shifted on the DRIVESTICK or fully automatic. No clutch between ranges.", "forward / reverse gears"], ["HEXASHIFT بين أصابعك", "ست سرعات تحت الحمل عبر أربع مجموعات، عبر DRIVESTICK أو تلقائياً بالكامل، دون قابض بين المجموعات.", "سرعة أمامية / خلفية"]),
    c("linkage", "10 t", ["Lifts like a 300 hp tractor", "The rear linkage lifts up to 10 tonnes with draught, position and wheel-slip control. Up to 5.4 t more at the front.", "rear lift capacity"], ["يرفع كجرار بقوة 300 حصان", "ترفع الوصلة الخلفية حتى 10 أطنان مع تحكم بالسحب والموضع والانزلاق، وحتى 5.4 طن إضافية في الأمام.", "قدرة الرفع الخلفية"]),
    c("cab", "4", ["A cab that floats", "The only tractor in its class suspended at four points, plus a sprung front axle and an air seat. Long days, less strain.", "point cab suspension"], ["كابينة تطفو", "الجرار الوحيد في فئته بكابينة معلّقة على أربع نقاط، مع محور أمامي مرن ومقعد هوائي. أيام طويلة بإرهاق أقل.", "نقاط تعليق للكابينة"]),
  ],
  arion: [
    intro("ARION 640C", "165", "hp maximum output", "حصاناً أقصى قدرة"),
    c("engine", "667", ["6.8 litres, six cylinders", "A DPS six-cylinder engine with 667 Nm of torque, built for long days on the drawbar and the PTO.", "Nm maximum torque"], ["6.8 لتر، ست أسطوانات", "محرك DPS بست أسطوانات وعزم 667 نيوتن متر، مصمم لأيام طويلة على قضيب الجر وعمود الإدارة.", "نيوتن متر عزم أقصى"]),
    c("gears", "2.82 m", ["Power to the ground", "A long 2.82 m wheelbase and a near 50/50 weight split keep it planted under heavy draught, and it still turns tight.", "wheelbase"], ["القوة إلى الأرض", "قاعدة عجلات طويلة 2.82 م وتوزيع وزن يقارب 50/50 يثبّتانه تحت الأحمال الثقيلة، مع دوران ضيق.", "قاعدة العجلات"]),
    c("linkage", "110", ["Hydraulics that keep up", "Load-sensing hydraulics deliver 110 L/min as standard, or 150 L/min as an option, for loaders and demanding implements.", "L/min hydraulic flow"], ["هيدروليك يواكب العمل", "هيدروليك بتحسس الحمل يضخ 110 لتر/دقيقة قياسياً أو 150 لتر/دقيقة اختيارياً، للمحمّلات والمعدات الثقيلة.", "لتر/دقيقة تدفق هيدروليكي"]),
    c("cab", "280 L", ["Built for loader work", "Clear views up to the loader, linkage vibration damping, and a big tank you refuel like a car.", "fuel tank"], ["مصمم لأعمال المحمّل", "رؤية واضحة حتى المحمّل، وتخميد لاهتزاز الوصلة، وخزان كبير تملؤه كما تملأ سيارتك.", "خزان الوقود"]),
  ],
  disco: [
    intro("DISCO 9300 - 3600", "9.1 m", "maximum working width", "أقصى عرض عمل"),
    c("bar", "8", ["MAX CUT, eight discs a side", "A wave-shaped, permanently lubricated cutter bar in Hardox steel. Each unit carries eight discs for a clean, even cut.", "discs per cutter bar"], ["MAX CUT، ثمانية أقراص لكل جانب", "قضيب قطع موجي الشكل من فولاذ Hardox ومشحّم مدى الحياة. كل وحدة تحمل ثمانية أقراص لقص نظيف ومتساوٍ.", "أقراص لكل قضيب قطع"]),
    c("float", "In-cab", ["ACTIVE FLOAT", "Hydropneumatic suspension lets each unit follow the ground. Set the ground pressure from the cab, on the move.", "float pressure adjustment"], ["ACTIVE FLOAT", "تعليق هيدروليكي هوائي يجعل كل وحدة تتبع سطح الأرض، مع ضبط ضغط التلامس من الكابينة أثناء الحركة.", "ضبط ضغط التعويم"]),
    c("drive", "22%", ["Economy PTO", "Run the PTO at 850 rpm and the drive keeps full disc speed, using up to 22% less fuel.", "less fuel at 850 rpm"], ["عمود إدارة اقتصادي", "شغّل عمود الإدارة على 850 دورة/دقيقة مع سرعة أقراص كاملة، واستهلاك وقود أقل حتى 22%.", "وقود أقل على 850 د/د"]),
    c("swath", "1", ["Conditioned and grouped", "Tine or roller conditioners speed up drying. Belts can group both units into one swath.", "swath from both units"], ["تكييف وتجميع", "مكيّفات بالأصابع أو البكرات تسرّع التجفيف، وسيور تجمع ناتج الوحدتين في صفّ واحد.", "صفّ واحد من الوحدتين"]),
  ],
  liner: [
    intro("LINER 2800", "8.2 m", "maximum working width", "أقصى عرض عمل"),
    c("arms", "12", ["Twelve arms per rotor", "Two 3.5 m rotors, each with twelve tine arms, rake towards the middle for one even central swath.", "tine arms per rotor"], ["اثنا عشر ذراعاً لكل دوّار", "دوّاران بقطر 3.5 م، لكل منهما اثنا عشر ذراع أصابع، يجمعان المحصول نحو الوسط في صفّ مركزي متساوٍ.", "ذراع أصابع لكل دوّار"]),
    c("profix", "9.5 mm", ["PROFIX tine arms", "Each tine arm slides out on its own, without tools. Heavy silage tines with a 10° bend pick up cleanly.", "silage tines, 10° bend"], ["أذرع PROFIX", "كل ذراع ينزلق للخارج وحده دون أدوات. أصابع سيلاج قوية بانحناء 10° تلتقط المحصول بنظافة.", "أصابع سيلاج بانحناء 10°"]),
    c("gearbox", "3.5 m", ["Drive in an oil bath", "Each rotor runs in a sealed oil bath with its own friction clutch. Less wear, less to service.", "rotor diameter"], ["إدارة في حمّام زيت", "كل دوّار يعمل في حمّام زيت محكم مع قابض احتكاك خاص. تآكل أقل وصيانة أقل.", "قطر الدوّار"]),
    c("steer", "2-point", ["Follows the tractor", "A two-point hitch with forced steering keeps the chassis on the tractor's line, even on headland turns.", "hitch with forced steering"], ["يتبع الجرار", "وصلة بنقطتين مع توجيه إجباري تُبقي الهيكل على خط الجرار، حتى عند الدوران في أطراف الحقل.", "وصلة بتوجيه إجباري"]),
  ],
  quadrant: [
    intro("QUADRANT 5200", "1.20 × 0.70 m", "bale cross-section", "مقطع البالة"),
    c("pickup", "+10%", ["POWER FEEDING SYSTEM", "A cam-track pick-up and feeder rotor take in crop evenly across the full width, about 10% faster.", "faster intake"], ["نظام POWER FEEDING", "التقاط بمسار حدبي ودوّار تغذية يسحبان المحصول بانتظام على كامل العرض، أسرع بنحو 10%.", "سحب أسرع"]),
    c("cut", "51", ["FINE CUT", "Up to 51 knives cut the crop down to 22 mm before it reaches the chamber. The knife drawer slides out for service.", "knives, cut to 22 mm"], ["FINE CUT", "حتى 51 سكيناً تقطع المحصول حتى 22 مم قبل دخوله الحجرة، ودرج السكاكين ينزلق للخارج للصيانة.", "سكيناً، قطع حتى 22 مم"]),
    c("ram", "56", ["Dense, square bales", "The heavy-duty ram packs 56 strokes a minute into a 3.85 m chamber with automatic pressure control.", "ram strokes per minute"], ["بالات كثيفة ومربعة", "مكبس قوي بـ56 ضربة في الدقيقة داخل حجرة طولها 3.85 م مع تحكم تلقائي بالضغط.", "ضربة مكبس في الدقيقة"]),
    c("knot", "20%", ["Loop knotters", "Six loop knotters tie 20% firmer knots and save 0.5 m of twine per bale. A turbo fan keeps them clean.", "firmer knots"], ["عقّادات الحلقة", "ست عقّادات تربط عقداً أقوى بـ20% وتوفّر 0.5 م من الخيط لكل بالة، ومروحة توربينية تبقيها نظيفة.", "عقد أقوى"]),
  ],
  markant: [
    intro("MARKANT 650", "44 kW", "tractor power is enough", "قدرة جرار كافية"),
    c("pickup", "1.85 m", ["A wide, strong pick-up", "A strengthened 1.85 m pick-up gathers the whole windrow and feeds it sideways into the chamber.", "pick-up width"], ["التقاط عريض وقوي", "التقاط مقوّى بعرض 1.85 م يجمع الصف كاملاً ويغذيه جانبياً إلى الحجرة.", "عرض الالتقاط"]),
    c("ram", "93", ["Packed tight", "A new ram geometry and an improved chamber make heavier, firmer small bales at 93 strokes a minute.", "ram strokes per minute"], ["كبس محكم", "هندسة مكبس جديدة وحجرة محسّنة تصنع بالات صغيرة أثقل وأمتن بـ93 ضربة في الدقيقة.", "ضربة مكبس في الدقيقة"]),
    c("bale", "0.4–1.1 m", ["Bales your size", "Set the bale length from 0.4 to 1.1 m: short for hand stacking, long for transport.", "bale length"], ["بالات بالمقاس الذي تريد", "اضبط طول البالة من 0.4 إلى 1.1 م: قصيرة للرصّ اليدوي وطويلة للنقل.", "طول البالة"]),
    c("knot", "2", ["Reliable knotters", "Two proven knotters tie every bale, season after season.", "twine knotters"], ["عقّادات موثوقة", "عقّادتان مجرّبتان تربطان كل بالة، موسماً بعد موسم.", "عقّادة خيط"]),
  ],
  dominator: [
    intro("DOMINATOR 260", "205", "hp, 7-litre Perkins", "حصاناً، محرك Perkins سعة 7 لترات"),
    c("drum", "600 mm", ["MULTICROP threshing", "A 600 mm drum, 1,420 mm wide. Swap the concave through the stone trap for wheat, maize or rice.", "drum diameter"], ["دراس MULTICROP", "أسطوانة دراس بقطر 600 مم وعرض 1,420 مم، مع تبديل المقعّر عبر مصيدة الحجارة للقمح أو الذرة أو الأرز.", "قطر أسطوانة الدراس"]),
    c("walkers", "5", ["Five straw walkers", "Five closed 3.80 m walkers with four steps shake out every last grain before the straw leaves.", "straw walkers, 3.80 m"], ["خمسة هزّازات قش", "خمسة هزّازات مغلقة بطول 3.80 م وأربع درجات تستخلص آخر حبة قبل خروج القش.", "هزّازات قش، 3.80 م"]),
    c("tank", "5,800 l", ["A big tank, fast unloading", "A 5,800-litre grain tank empties at up to 90 l/s, so you spend more time cutting.", "grain tank"], ["خزان كبير وتفريغ سريع", "خزان حبوب سعة 5,800 لتر يُفرَّغ بسرعة تصل إلى 90 لتراً/ثانية، لوقت حصاد أطول.", "خزان الحبوب"]),
    c("chopper", "36", ["Chopped and spread", "A 36-knife chopper with a 55-knife shear bar spreads fine straw evenly behind the machine.", "chopper knives"], ["فرم ونثر", "فرّامة بـ36 سكيناً وقضيب قص بـ55 سكيناً تنثر القش ناعماً وبالتساوي خلف الحصادة.", "سكيناً في الفرّامة"]),
  ],
  autostack: [
    intro("AutoStack XP", "1", "operator clears the field", "سائق يفرغ الحقل"),
    c("pickup", "0", ["Picks up every bale", "A low pick-up beside the drawbar lifts each small square bale from the stubble and carries it up onto the bed.", "bales lifted by hand"], ["يلتقط كل بالة", "منحدر التقاط منخفض بجانب قضيب الجر يرفع كل بالة مربعة صغيرة من الأرض ويحملها إلى السطح.", "بالة تُرفع باليد"]),
    c("pack", "Packs", ["Builds a tight pack", "Bales are turned and set row by row, layer on layer, into one square pack on the bed.", "square and tight"], ["يبني حزمة محكمة", "تُدار البالات وتوضع صفاً بعد صف وطبقة فوق طبقة في حزمة مربعة واحدة على السطح.", "مربعة ومحكمة"]),
    c("unload", "1", ["Sets the stack down", "When the pack is full the bed tips back and stands it on the ground, at the field edge or by the track.", "move per pack"], ["يضع الكتلة أرضاً", "عندما تكتمل الحزمة يميل السطح للخلف ويضعها على الأرض، على حافة الحقل أو بجانب الطريق.", "حركة لكل حزمة"]),
    c("hitch", "1", ["One tractor, one driver", "Towed and driven from the tractor's hydraulics, so the driver clears the field alone.", "tractor, no crew"], ["جرار واحد وسائق واحد", "يُقطر ويعمل بهيدروليك الجرار، فيفرغ السائق الحقل وحده.", "جرار بلا طاقم"]),
  ],
  grabpack: [
    intro("GrabPack", "1", "lift per pack", "رفعة لكل حزمة"),
    c("hooks", "12", ["Holds every bale", "Rows of hooks close on the pack together, so each bale stays in its place on the way to the truck.", "hooks on the face"], ["يمسك كل بالة", "صفوف من الخطافات تُطبق على الحزمة معاً، فتبقى كل بالة في مكانها حتى الشاحنة.", "خطافاً على الوجه"]),
    c("forks", "4", ["Forks under the pack", "Four long tines slide under the bottom row and carry the weight.", "tines"], ["أسنان تحت الحزمة", "أربع أسنان طويلة تنزلق تحت الصف السفلي وتحمل الوزن.", "أسنان"]),
    c("rams", "2", ["Hydraulic clamping", "Two rams at the top press the face onto the pack and let it go at the truck.", "hydraulic rams"], ["إطباق هيدروليكي", "مكبسان في الأعلى يضغطان الوجه على الحزمة ويطلقانها عند الشاحنة.", "مكبس هيدروليكي"]),
    c("mount", "Loader", ["Fits your loader", "Mounts on a front loader or telehandler with the right bracket.", "or telehandler"], ["يناسب اللودر لديك", "يُركّب على لودر أمامي أو رافعة تلسكوبية بالحامل المناسب.", "أو رافعة تلسكوبية"]),
  ],
  forstack: [
    intro("ForStack", "1", "move per block", "حركة لكل كتلة"),
    c("chamber", "8", ["Stacks upright", "Bales are stood in the rear chamber, layer on layer, into one tall block.", "bales per block"], ["رصّ عمودي", "توضع البالات في الحجرة الخلفية طبقة فوق طبقة في كتلة واحدة عالية.", "بالات لكل كتلة"]),
    c("tines", "2", ["Held square", "Tines and side frames keep the block level and tight while it's built.", "guide tines"], ["كتلة مربعة", "أسنان وإطارات جانبية تبقي الكتلة مستوية ومتماسكة أثناء بنائها.", "سنّا توجيه"]),
    c("unload", "High", ["Set down in one piece", "The finished block slides off the back and stands on the ground, ready to load.", "even stacks"], ["تُنزل قطعة واحدة", "تنزلق الكتلة المكتملة من الخلف وتقف على الأرض جاهزة للتحميل.", "رصّات متساوية"]),
    c("hitch", "1", ["One tractor, one driver", "Towed behind the tractor and run from its hydraulics.", "tractor, no crew"], ["جرار واحد وسائق واحد", "يُقطر خلف الجرار ويعمل بهيدروليكه.", "جرار بلا طاقم"]),
  ],
  alfalfa: [
    intro("Alfalfa Seeds", "CUF 101", "non-dormant variety", "صنف غير ساكن"),
    c("bag", "25 kg", ["Ready for the drill", "Each bag carries the variety, the coating and the net weight on its label.", "net per bag"], ["جاهزة لآلة البذر", "يحمل كل كيس الصنف والتغليف والوزن الصافي على ملصقه.", "صافي الكيس"]),
    c("seed", "50%", ["Coated seed", "A coating around each seed protects it and helps it get a strong start in the soil.", "coated"], ["بذور مغلّفة", "غلاف حول كل بذرة يحميها ويساعدها على بداية قوية في التربة.", "مغلّفة"]),
    c("cuts", "Cuts", ["Cut after cut", "Under the pivot it grows back fast after every cut, all through the warm months.", "through the season"], ["حشّة بعد حشّة", "تحت المحور ينمو من جديد بسرعة بعد كل حشّة طوال الأشهر الدافئة.", "طوال الموسم"]),
    c("supply", "3", ["Supplied by the pallet", "Delivered from our branches in Benghazi, Sabha and Jalu.", "branches deliver"], ["تُورّد بالمنصّة", "تُسلّم من فروعنا في بنغازي وسبها وجالو.", "فروع للتوصيل"]),
  ],
  sulphur: [
    intro("Sulphur Bentonite 90", "90%", "elemental sulphur", "كبريت عنصري"),
    c("bag", "90%", ["Clearly labelled", "The sulphur content and how to use it are printed on every bag.", "sulphur, on the label"], ["ملصق واضح", "نسبة الكبريت وطريقة الاستخدام مطبوعة على كل كيس.", "كبريت، على الملصق"]),
    c("granules", "S", ["Granules that spread", "Even granules go out with an ordinary fertilizer spreader, ahead of the season.", "in every granule"], ["حبيبات سهلة النثر", "حبيبات متساوية تُنثر بآلة نثر الأسمدة العادية قبل الموسم.", "في كل حبيبة"]),
    c("swell", "10%", ["Bentonite opens them", "In moist soil the bentonite swells and breaks each granule into fine particles that slowly lower the pH.", "bentonite clay"], ["البنتونيت يفتّتها", "في التربة الرطبة ينتفخ البنتونيت ويفتت كل حبيبة إلى جزيئات دقيقة تخفض الحموضة تدريجياً.", "طين بنتونيت"]),
    c("supply", "3", ["Supplied by the pallet", "Delivered from our branches in Benghazi, Sabha and Jalu.", "branches deliver"], ["تُورّد بالمنصّة", "تُسلّم من فروعنا في بنغازي وسبها وجالو.", "فروع للتوصيل"]),
  ],
  pivot: [
    intro("CP600", "62 m", "longest span", "أطول امتداد"),
    c("point", "360°", ["The pivot point", "Water comes up through the riser and turns into the span at a stainless steel swivel elbow. The collector ring on top carries power across, so the cable never twists.", "of rotation around one point"], ["نقطة المحور", "ترتفع المياه عبر الأنبوب الصاعد وتدخل الامتداد من كوع دوّار مقاوم للصدأ. وتنقل الحلقة المجمّعة في الأعلى الكهرباء دون أن يلتف الكابل.", "دوران حول نقطة واحدة"]),
    c("panel", "iControl", ["One panel runs it all", "Start, stop, reverse and speed, behind a stainless steel door. Add iControlRemote to follow the pivot from your phone.", "ISO 9001 control panel"], ["لوحة واحدة تدير كل شيء", "تشغيل وإيقاف وعكس وسرعة، خلف باب من الفولاذ المقاوم للصدأ. أضف iControlRemote لمتابعة المحور من هاتفك.", "لوحة تحكم بمعيار ISO 9001"]),
    c("water", "1.48 m", ["Even, gentle water", "Drops bring each sprinkler down close to the crop. Pressure regulators hold the flow steady from the centre to the last tower.", "between outlets"], ["ري متساوٍ ولطيف", "تقرّب الخراطيم المتدلية كل رشاش من المحصول، وتحافظ منظمات الضغط على ثبات التدفق من المركز حتى آخر برج.", "بين المخارج"]),
    c("drive", "95%", ["Every tower drives itself", "A central gearmotor turns both wheels through shafts and worm gearboxes, with the torque to keep walking on soft ground.", "motor efficiency"], ["كل برج يقود نفسه", "محرك تروس مركزي يدير العجلتين عبر أعمدة وعلب تروس دودية، بعزم يكفي لمواصلة السير على الأرض الرخوة.", "كفاءة المحرك"]),
  ],
  smallpivot: [
    intro("Small Field", "30 ha", "maximum field size", "أقصى مساحة للحقل"),
    c("joint", "15%", ["Walks over uneven ground", "An internal ball and socket links span and tower. The tower can lean with the slope, and the twist is not passed on to the next span.", "maximum slope"], ["يسير فوق الأرض غير المستوية", "وصلة كروية داخلية تربط الامتداد بالبرج، فيميل البرج مع المنحدر دون أن ينتقل الالتواء إلى الامتداد التالي.", "أقصى ميل"]),
    c("truss", "5/8″", ["Light, not weak", "Galvanised truss rods with forged heads carry the 127 mm pipe. Less weight means a shallower wheel track in heavy soil.", "truss rods"], ["خفيف لكنه متين", "قضبان شد مجلفنة برؤوس مطروقة تحمل أنبوباً بقطر 127 مم. ووزن أقل يعني أثراً أخف للعجلات في التربة الثقيلة.", "قضبان الشد"]),
    c("drive", "14.9×24", ["A drive sized for the job", "The gearmotor and gearboxes are matched to the lighter spans, which keeps the cost down. The standard pivot drive is available as an option.", "tyres, up to"], ["نظام حركة بالحجم المناسب", "محرك وعلب تروس متوافقة مع الامتدادات الأخف، ما يخفض التكلفة. ويتوفر نظام الحركة القياسي كخيار.", "مقاس الإطارات حتى"]),
    c("panel", "iControl", ["The same control as a big pivot", "Every Western panel fits, and iControlRemote lets you follow the pivot from your phone.", "all panels available"], ["تحكم المحاور الكبيرة نفسه", "يقبل جميع لوحات Western، ويتيح لك iControlRemote متابعة المحور من هاتفك.", "جميع اللوحات متاحة"]),
  ],
  linear: [
    intro("Linear", "90%+", "of a rectangular field irrigated", "من الحقل المستطيل يُروى"),
    c("cart", "LS400", ["The cart that leads the way", "Four driven wheels carry the engine-generator, fuel tank and panel, so the machine brings its own power. It can also run from a drag cable.", "four-wheel cart"], ["عربة تقود الطريق", "أربع عجلات مدفوعة تحمل المولّد وخزان الوقود واللوحة، فتحمل الآلة طاقتها معها. ويمكن تشغيلها أيضاً بكابل مجرور.", "عربة بأربع عجلات"]),
    c("hose", "150 m", ["Water follows the machine", "A swivel elbow tows the hose as the cart moves. Other carts draw straight from a canal beside the field.", "of 160 mm hose"], ["المياه تتبع الآلة", "كوع دوّار يسحب الخرطوم مع حركة العربة. وتسحب عربات أخرى المياه مباشرة من قناة بجانب الحقل.", "من خرطوم 160 مم"]),
    c("water", "98%", ["The same depth, end to end", "Every sprinkler covers the same strip, so each one puts down the same amount. No corner is left dry.", "uniformity, up to"], ["عمق واحد من الطرف إلى الطرف", "يغطي كل رشاش شريطاً متساوياً، فيعطي كل منها الكمية نفسها، ولا تبقى زاوية جافة.", "تجانس التوزيع حتى"]),
    c("drive", "3", ["It keeps its own line", "Every tower has its own motor. The cart follows a furrow, a cable above ground or a buried wire read by antennas.", "ways to steer"], ["تحافظ على مسارها", "لكل برج محركه الخاص. وتتبع العربة أخدوداً أو كابلاً فوق الأرض أو سلكاً مدفوناً تلتقطه الهوائيات.", "طرق للتوجيه"]),
  ],
  icontrol: [
    intro("iControl Standard", "8", "functions built in", "وظائف أساسية"),
    c("timer", "0–100%", ["One dial sets the water", "The percentage timer sets how fast the pivot moves. Slower puts down more water on each pass, faster puts down less.", "percentage timer"], ["قرص واحد يضبط المياه", "يحدد المؤقت النسبي سرعة المحور. السرعة الأبطأ تعطي مياهاً أكثر في كل دورة، والأسرع تعطي أقل.", "المؤقت النسبي"]),
    c("meter", "600 V", ["See the power and the hours", "A voltmeter shows the supply at a glance, and the hour meter beside it tells you when service is due.", "voltmeter scale, up to"], ["تابع الكهرباء والساعات", "يعرض الفولتميتر جهد التغذية بنظرة واحدة، ويخبرك عدّاد الساعات بجانبه بموعد الصيانة.", "تدريج الفولتميتر حتى"]),
    c("switches", "3 s", ["A switch for every job", "Manual or automatic start, forward or reverse, water or fertigation, and on or off. Solid knobs you can turn with gloves on.", "timed safety stop"], ["مفتاح لكل مهمة", "تشغيل يدوي أو آلي، أمام أو خلف، ري أو تسميد، تشغيل أو إيقاف. مقابض متينة تديرها حتى مع القفازات.", "إيقاف أمان مؤقت"]),
    c("remote", "Remote", ["Add your phone when you're ready", "The panel takes iControlRemote as an option, with no further adjustment. One switch turns remote control on or off.", "iControlRemote option"], ["أضف هاتفك متى شئت", "تقبل اللوحة iControlRemote كخيار دون أي تعديل إضافي. ومفتاح واحد يشغّل التحكم عن بُعد أو يوقفه.", "خيار iControlRemote"]),
  ],
};

/* ───────────── WESTERN CP600: one 38.38 m span, modelled in Blender (scripts/pivot) ───────────── */

/** water leaving every sprinkler: short streaks plus a soft mist, all of it computed on the GPU */
function sprinklerWater(nozzles: [number, number, number][], each: number, scale: number) {
  const uniforms = { t: { value: 0 }, amt: { value: 0 } };
  // where a drop is `life` (0..1) after leaving the plate; streams turn slowly, broken up by a little scatter
  const flight = `attribute vec4 seed; uniform float t; uniform float amt; varying float vA;
    vec3 flight(float life){
      float a = (floor(seed.x * 18.) + (seed.w - .5) * .7) / 18. * 6.2832 + t * .5;
      float s = life * .72, v = 2.2 + 3.4 * sqrt(seed.y);
      vec3 p = position + vec3(cos(a) * v * s, (.75 - seed.w * .6) * s - 4.9 * s * s, sin(a) * v * s);
      p.y = max(p.y, .02);
      return p;
    }`;
  const geo = (n: number, verts: number) => {
    const pos = new Float32Array(n * verts * 3);
    const seed = new Float32Array(n * verts * 4);
    const tail = new Float32Array(n * verts);
    for (let i = 0; i < n; i++) {
      const s = [Math.random(), Math.random(), Math.random(), Math.random()];
      for (let k = 0; k < verts; k++) {
        pos.set(nozzles[i % nozzles.length], (i * verts + k) * 3);
        seed.set(s, (i * verts + k) * 4);
        tail[i * verts + k] = k;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("seed", new THREE.BufferAttribute(seed, 4));
    g.setAttribute("tail", new THREE.BufferAttribute(tail, 1));
    return g;
  };
  const streaks = new THREE.LineSegments(
    geo(nozzles.length * each, 2),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `${flight} attribute float tail;
        void main(){
          float life = fract(t * 1.05 + seed.z);
          vA = (1. - smoothstep(.75, 1., life)) * (1. - tail) * step(seed.w, amt + .05);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(flight(max(0., life - tail * .075)), 1.);
        }`,
      fragmentShader: `varying float vA; uniform float amt; void main(){ gl_FragColor = vec4(.86, .94, 1., vA * .42 * amt); }`,
    }),
  );
  const mist = new THREE.Points(
    geo(nozzles.length * 50, 1),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: `${flight}
        void main(){
          float life = fract(t * .4 + seed.z);
          vec4 mv = modelViewMatrix * vec4(flight(life), 1.);
          vA = smoothstep(0., .25, life) * (1. - smoothstep(.6, 1., life));
          gl_PointSize = clamp(projectionMatrix[1][1] * ${(scale / 0.24).toFixed(3)} * (110. + 150. * life) / -mv.z, 2., 170.);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: `varying float vA; uniform float amt;
        void main(){ float d = length(gl_PointCoord - .5) * 2.; float k = 1. - smoothstep(0., 1., d); gl_FragColor = vec4(.84, .92, .95, k * k * vA * .085 * amt); }`,
    }),
  );
  const group = new THREE.Group();
  streaks.frustumCulled = mist.frustumCulled = false;
  group.add(mist, streaks);
  group.visible = false;
  return { group, u: uniforms };
}

type Shot = [pos: [number, number, number], tgt: [number, number, number]];
/** camera positions given in real metres from the model's origin */
const shots = (scale: number, mid: number, list: Shot[]): Rig["poses"] =>
  list.map(([p, t]) => ({ pos: v3((p[0] - mid) * scale, p[1] * scale, p[2] * scale), tgt: v3(t[0] - mid, t[1], t[2]) }));

const STEP = 37.94; // one span to the next
const JOINT = 38.38; // where a span meets its tower
const PER_TOWER = ["Span", "Drops", "Tower", "DriveShafts", "GearMotor", "WheelNear", "WheelFar"];

/** a pivot or linear system: `spans` copies of the modelled span behind a fixed pivot point or a linear cart */
function irrigator(o: {
  url: string;
  cart?: boolean;
  spans: number;
  scale: number;
  shots: Shot[];
  narrow: Shot[];
  anchors: [number, number, number][];
  /** which chapter plays each effect */
  ch: { swivel?: number; panel?: number; motor?: number; water?: number; lean?: number; genset?: number; elbow?: number };
}): Rig {
  const root = new THREE.Group();
  const last = STEP * (o.spans - 1);
  const mid = (last + JOINT + 5) / 2;
  // the moving parts get their containers now, so the explorer can drive them before the files arrive
  const swivel = new THREE.Group();
  const panel = new THREE.Group();
  const motor = new THREE.Group();
  const genset = new THREE.Group();
  const elbow = new THREE.Group();
  const lean = new THREE.Group(); // the end tower, leaning about its pipe
  lean.position.y = 4.16;
  const tower = new THREE.Group();
  tower.position.y = -4.16;
  lean.add(tower);
  tower.add(motor);
  root.add(swivel, panel, lean, genset, elbow);
  let door: THREE.Object3D | undefined;
  const wheels: THREE.Object3D[] = [];
  let turn = 0;
  const files = models();

  files.load(o.url, (part, scene) => {
    for (let k = 0; k < o.spans - 1; k++)
      for (const n of PER_TOWER) {
        const copy = part(n).clone();
        copy.position.x += STEP * k;
        root.add(copy);
        if (n.startsWith("Wheel")) wheels.push(copy);
      }
    for (const n of [...PER_TOWER, "Sign", "Overhang"]) {
      const it = part(n);
      it.position.x += last;
      if (n === "GearMotor") motor.add(it);
      else if (n === "Span" || n === "Drops" || n === "Overhang") root.add(it);
      else tower.add(it);
      if (n.startsWith("Wheel")) wheels.push(it);
    }
    swivel.add(part("Swivel"));
    if (o.cart) {
      for (const n of ["Pad", "PivotPoint", "Panel"]) scene.remove(part(n));
    } else {
      door = part("Door");
      panel.add(part("Panel"));
      root.add(part("Pad"), part("PivotPoint"));
    }
  });
  if (o.cart)
    files.load("/models/linear.glb", (part) => {
      genset.add(part("Genset"));
      elbow.add(part("Elbow"));
      for (const n of ["Cart", "Hose", "CartPanel", "CartDrive"]) root.add(part(n));
      for (let i = 1; i <= 4; i++) {
        const w = part(`CartWheel${i}`);
        root.add(w);
        wheels.push(w);
      }
    });

  const nozzles: [number, number, number][] = [];
  for (let k = 0; k < o.spans; k++) for (let i = 0; i < 13; i++) nozzles.push([2.1 + i * 2.96 + STEP * k, 1.5, 0.25]);
  nozzles.push([40.58 + last, 1.5, 0.25], [43.54 + last, 1.5, 0.25]);
  const water = sprinklerWater(nozzles, o.spans > 1 ? 560 : 900, o.scale);
  root.add(water.group);

  const part = (obj: THREE.Object3D, off: [number, number, number], ch?: number) => (ch ? [{ o: obj, off: v3(...off), ch }] : []);
  return {
    root,
    offset: v3(-mid, 0, 0),
    scale: o.scale,
    spin: 0.14,
    ao: (0.07 * o.scale) / 0.24,
    sway: o.scale / 0.24,
    reach: o.spans > 1 ? 11 : 7,
    contact: [last + 47, 3.4],
    poses: shots(o.scale, mid, o.shots),
    narrow: shots(o.scale, mid, o.narrow),
    anchors: o.anchors.map((a) => v3(...a)),
    parts: [
      ...part(swivel, [0, 0.75, 0], o.ch.swivel),
      ...part(panel, [0, 0.05, 0.35], o.ch.panel),
      ...part(motor, [1.05, 0.35, 0], o.ch.motor),
      ...part(genset, [-1.1, 0.75, 0], o.ch.genset),
      ...part(elbow, [-0.35, 0.12, 0.1], o.ch.elbow),
    ],
    update({ time, dt, f, e, outs, o: end }) {
      if (door && o.ch.panel) door.rotation.y = -1.9 * outs[o.ch.panel];
      if (o.ch.lean) lean.rotation.x = 0.065 * Math.sin(time * 0.9) * outs[o.ch.lean];
      turn += dt * (0.12 + (o.ch.motor ? e[o.ch.motor] * 0.9 : 0));
      for (const w of wheels) w.rotation.x = turn;
      files.blink(time);
      // it irrigates in the overview, the water chapter and the closing view; dry while you look at the hardware
      const amt = Math.max(o.ch.water ? e[o.ch.water] : 0, 0.75 * Math.max(0, 1 - f * 2.2), 0.75 * end);
      water.u.t.value = time;
      water.u.amt.value = amt;
      water.group.visible = amt > 0.01;
    },
    dispose: files.stop,
  };
}

/** Western Center Pivot: three spans */
const pivotRig = () =>
  irrigator({
    url: "/models/cp600.glb",
    spans: 3,
    scale: 0.13,
    shots: [
      [[137, 11.5, 29], [95, 1.5, 0]],
      [[6, 4.4, 12.4], [-0.1, 1.67, 0]],
      [[1.9, 2.6, 6.75], [0, 1.15, 0.9]],
      [[77, 2.8, 12.1], [62, 1.7, 0]],
      [[121, 2.6, 5.2], [114.6, 0.75, 0.1]],
    ],
    narrow: [
      [[168, 15, 24], [94, -6, 0]],
      [[6.7, 3.6, 12.4], [0.4, 0.9, 0]],
      [[1.5, 2.5, 7.5], [-0.6, 0.8, 0.9]],
      [[77, 2.8, 12.1], [62, 1.2, 0]],
      [[124, 3.1, 7.7], [114.8, 0.9, 0.2]],
    ],
    anchors: [[0, 4, 0], [0.15, 5.2, 0.1], [0.2, 2.1, 1.85], [28.74 + STEP, 1.75, 0.25], [39.75 + 2 * STEP, 1.5, 0]],
    ch: { swivel: 1, panel: 2, water: 3, motor: 4 },
  });

/** the center pivot cut to one span, for small views where three would shrink to a thin line */
export const shortPivotRig = () =>
  irrigator({
    url: "/models/cp600.glb",
    spans: 1,
    scale: 0.24,
    shots: [[[56, 8.1, 19.6], [30.5, 1.5, 0]]],
    narrow: [[[63.7, 8.7, 13.3], [30.8, -0.9, 0]]],
    anchors: [[0, 4, 0]],
    ch: {},
  });

/** Western Small Field: one light span on 127 mm pipe */
const smallPivotRig = () =>
  irrigator({
    url: "/models/cp-small.glb",
    spans: 1,
    scale: 0.24,
    shots: [
      [[56, 8.1, 19.6], [30.5, 1.5, 0]],
      [[46.5, 4.2, 9.6], [38.4, 2.2, 0]],
      [[29, 3.4, 8.6], [22.4, 2.7, 0]],
      [[45, 2.6, 5.2], [38.75, 0.75, 0.1]],
      [[1.9, 2.6, 6.75], [0, 1.15, 0.9]],
    ],
    narrow: [
      [[63.7, 8.7, 13.3], [30.8, -0.9, 0]],
      [[50, 4.4, 10.5], [38.4, 1.4, 0]],
      [[29, 3.4, 8.6], [22.4, 1.9, 0]],
      [[48, 3.1, 7.7], [38.9, 0.9, 0.2]],
      [[1.5, 2.5, 7.5], [-0.6, 0.8, 0.9]],
    ],
    anchors: [[0, 4, 0], [38.5, 4.2, 0.15], [25.56, 3.3, 1.3], [39.75, 1.5, 0], [0.2, 2.1, 1.85]],
    ch: { lean: 1, motor: 3, panel: 4 },
  });

/** Western linear: two spans pulled by a hose-drag cart */
const linearRig = () =>
  irrigator({
    url: "/models/cp600.glb",
    cart: true,
    spans: 2,
    scale: 0.17,
    shots: [
      [[-25, 9, 27], [17, 1.2, 0]],
      [[-8.2, 3.6, 8.4], [0.2, 1.75, 0]],
      [[-6, 2.2, 5.4], [-0.8, 0.5, 0.4]],
      [[45, 2.8, 12.6], [28, 1.7, 0]],
      [[83, 2.6, 5.2], [76.7, 0.75, 0.1]],
    ],
    narrow: [
      [[-46, 12, 18], [18, -5, 0]],
      [[-9.4, 3.6, 9.6], [0, 1, 0]],
      [[-6.6, 2.4, 6], [-0.9, 0.2, 0.4]],
      [[45, 2.8, 12.6], [28, 1.2, 0]],
      [[86, 3.1, 7.7], [76.8, 0.9, 0.2]],
    ],
    anchors: [[0, 4, 0], [-1.3, 2.5, -0.7], [-1.5, 0.75, 0.25], [28.74, 1.75, 0.25], [39.75 + STEP, 1.5, 0]],
    ch: { genset: 1, elbow: 2, water: 3, motor: 4 },
  });

/** iControl Standard: the stainless panel, its door and every control */
function panelRig(): Rig {
  const root = new THREE.Group();
  const timer = new THREE.Group();
  const meter = new THREE.Group();
  const switches = new THREE.Group();
  const remote = new THREE.Group();
  root.add(timer, meter, switches, remote);
  const files = models();
  let door: THREE.Object3D | undefined;
  let dial: THREE.Object3D | undefined;
  let needle: THREE.Object3D | undefined;
  let remoteKnob: THREE.Object3D | undefined;
  const knobs: THREE.Object3D[] = [];
  files.load("/models/icontrol.glb", (part) => {
    door = part("Door");
    dial = part("Dial");
    needle = part("Needle");
    remoteKnob = part("KnobRemote");
    for (let i = 1; i <= 5; i++) knobs.push(part(`Knob${i}`));
    timer.add(part("Timer"));
    meter.add(part("Voltmeter"));
    switches.add(part("Switches"));
    remote.add(part("Remote"));
    root.add(part("Enclosure"), door, part("Face"), part("MainSwitch"));
  });
  const scale = 2.1;
  return {
    root,
    offset: v3(0, 0, 0),
    scale,
    spin: 0.7,
    ao: 0.05,
    sway: 0.5,
    contact: [1.3, 0.9],
    poses: shots(scale, 0, [
      [[0.95, 1.65, 3.3], [0, 0.98, 0]],
      [[0.16, 1.42, 1.15], [-0.06, 1.17, 0]],
      [[0.26, 1.42, 1.15], [0.03, 1.17, 0]],
      [[0.2, 1.4, 1.05], [0.0, 1.1, 0]],
      [[0.12, 1.46, 1.5], [-0.2, 1.1, 0]],
    ]),
    narrow: shots(scale, 0, [
      [[0.9, 1.6, 3.6], [0, 0.72, 0]],
      [[0.12, 1.4, 1.1], [-0.07, 1.22, 0]],
      [[0.22, 1.4, 1.1], [0.04, 1.22, 0]],
      [[0.16, 1.38, 1.15], [0.02, 1.1, 0]],
      [[0.05, 1.45, 1.6], [-0.24, 1.08, 0]],
    ]),
    anchors: [v3(0, 1.5, 0.15), v3(-0.05, 1.4, 0.25), v3(0.07, 1.4, 0.25), v3(0.1, 1.27, 0.15), v3(-0.21, 1.4, 0.3)],
    parts: [
      { o: timer, off: v3(0, 0, 0.08), ch: 1 },
      { o: meter, off: v3(0, 0, 0.08), ch: 2 },
      { o: switches, off: v3(0, 0, 0.05), ch: 3 },
      { o: remote, off: v3(0, 0, 0.12), ch: 4 },
    ],
    update({ time, f, e, outs, o }) {
      // closed on arrival, opens as you scroll, half open at the end
      const open = Math.min(1, Math.max(0, (f - 0.15) * 2));
      if (door) door.rotation.y = -1.95 * open * open * (3 - 2 * open) - (o > 0 ? 0.1 * Math.sin(time * 0.5) * o : 0);
      if (dial) dial.rotation.z = -1.9 - 0.9 * Math.sin(time * 0.7) * e[1];
      if (needle) needle.rotation.z = open > 0 ? -0.07 - 0.015 * Math.sin(time * 9) * Math.sin(time * 1.7) : 0.6;
      // the knobs click between their printed positions, one after the other
      knobs.forEach((k, i) => (k.rotation.z = 0.7 * outs[3] * Math.max(-1, Math.min(1, 4 * Math.sin(time * 0.9 - i * 0.9)))));
      if (remoteKnob) remoteKnob.rotation.z = -0.7 * outs[4];
      files.blink(time);
    },
    dispose: files.stop,
  };
}

/* ───────────── CLAAS machines, modelled in Blender (scripts/claas) ───────────── */

type Node = THREE.Object3D;
const LIGHT = 0xb9d44a;

/**
 * A machine from a file. `place` names the parts the explorer moves: each gets a holder right away, so the
 * explorer can drive it before the file arrives. `n` finds any named part once it is there.
 */
function machine<K extends string>(url: string, place: readonly K[], lit: Record<string, string[]>, ready?: (part: (n: string) => Node) => void) {
  const root = new THREE.Group();
  const hold = {} as Record<K, THREE.Group>;
  for (const k of place) root.add((hold[k] = new THREE.Group()));
  const nodes = new Map<string, Node>();
  const glows: Record<string, THREE.MeshStandardMaterial[]> = {};
  const files = models();
  files.load(url, (part, scene) => {
    scene.traverse((x) => x.name && nodes.set(x.name, x));
    for (const key in lit) {
      const own = new Map<THREE.Material, THREE.MeshStandardMaterial>();
      for (const name of lit[key])
        part(name).traverse((x) => {
          const mesh = x as THREE.Mesh;
          if (!mesh.isMesh) return;
          const from = mesh.material as THREE.MeshStandardMaterial;
          let m = own.get(from);
          if (!m) {
            m = from.clone();
            m.emissive = new THREE.Color(LIGHT);
            m.emissiveIntensity = 0;
            own.set(from, m);
          }
          mesh.material = m;
        });
      glows[key] = [...own.values()];
    }
    for (const k of place) hold[k].add(part(k));
    root.add(scene);
    ready?.(part);
  });
  return {
    root,
    hold,
    files,
    n: (name: string) => nodes.get(name),
    /** a set of real parts lights up for its chapter */
    light(key: string, e: number) {
      for (const m of glows[key] ?? []) m.emissiveIntensity = e;
    },
    spin(names: string[], axis: "x" | "y" | "z", by: number) {
      for (const name of names) {
        const o = nodes.get(name);
        if (o) o.rotation[axis] += by;
      }
    },
  };
}

const seq = (name: string, n: number) => Array.from({ length: n }, (_, i) => `${name}${i + 1}`);
const pulse = (time: number, rate: number) => 0.5 + 0.5 * Math.sin(time * rate);

/** crank, connecting rod and ram: the rod ends follow the crank pin, the ram slides level */
function ramDrive(o: { crank: [number, number]; pin: [number, number]; ram: [number, number] }) {
  const r = o.crank[0] - o.pin[0];
  const dx = o.pin[0] - o.ram[0],
    dy = o.pin[1] - o.ram[1];
  const len = Math.hypot(dx, dy);
  const rest = Math.atan2(dy, dx);
  return (a: number, crank?: Node, rod?: Node, ram?: Node) => {
    if (!crank || !rod || !ram) return;
    const px = o.crank[0] - r * Math.cos(a),
      py = o.crank[1] - r * Math.sin(a);
    const x = px - Math.sqrt(len * len - (py - o.ram[1]) ** 2);
    crank.rotation.z = a;
    rod.position.x = x;
    rod.rotation.z = Math.atan2(py - o.ram[1], px - x) - rest;
    ram.userData.x ??= ram.position.x;
    ram.position.x = ram.userData.x + x - o.ram[0];
  };
}

/** AXION 820 / ARION 640C */
function tractorRig(arion: boolean): Rig {
  const heads = seq("Head", 6);
  const m = machine(`/models/${arion ? "arion" : "axion"}.glb`, ["Hood", "Cab", "Lift", "FrontLink", "GearA", "GearB", "GearC"], {
    engine: heads,
    gears: ["GearA", "GearB", "GearC"],
    lift: ["Lift", "FrontLink"],
    mounts: ["Mounts"],
  });
  return {
    root: m.root,
    offset: v3(-1.5, 0, 0),
    scale: 0.7,
    contact: [6.6, 3.6],
    poses: [
      { pos: v3(8.6, 4.4, 9.6), tgt: v3(0, 1.4, 0) },
      { pos: v3(6.6, 3.6, 5.2), tgt: v3(0.8, 1.5, 0) },
      { pos: v3(2.2, 2.2, 6.4), tgt: v3(-0.4, 1.1, 0) },
      { pos: v3(-8.4, 3.6, 4.2), tgt: v3(-1.6, 1.0, 0) },
      { pos: v3(5.2, 6.4, 8.2), tgt: v3(-1.1, 2.2, 0) },
    ],
    anchors: [v3(0.4, 3.3, 0), v3(2.5, 1.95, 0.35), v3(1.13, 1.45, 1.7), v3(-1.9, 1.2, 0.5), v3(0.5, 2.1, 0.75)],
    parts: [
      { o: m.hold.Hood, off: v3(0, 0.35, 0), ch: 1 },
      { o: m.hold.GearA, off: v3(0, 0.15, 1.45), ch: 2 },
      { o: m.hold.GearB, off: v3(0, 0.15, 1.65), ch: 2 },
      { o: m.hold.GearC, off: v3(0, 0.15, 1.85), ch: 2 },
      { o: m.hold.Lift, off: v3(-0.8, 0, 0), ch: 3 },
      { o: m.hold.FrontLink, off: v3(0.8, 0, 0), ch: 3 },
      { o: m.hold.Cab, off: v3(0, 1.15, 0), ch: 4 },
    ],
    update({ time, dt, e, outs }) {
      const hood = m.n("Hood"),
        lift = m.n("Lift"),
        mounts = m.n("Mounts");
      if (hood) hood.rotation.z = 0.5 * outs[1];
      heads.forEach((h, i) => {
        const o = m.n(h);
        if (o) o.position.y = 0.42 + 0.03 * pulse(time - i * 0.21, 9) * e[1];
      });
      m.light("engine", e[1] * (0.25 + 0.35 * pulse(time, 9)));
      m.spin(["Fan"], "x", dt * (1 + e[1] * 9));
      m.hold.GearA.visible = m.hold.GearB.visible = m.hold.GearC.visible = outs[2] > 0.01;
      m.spin(["GearA", "GearC"], "z", dt * 1.6);
      m.spin(["GearB"], "z", -dt * 2.3);
      m.light("gears", e[2] * 0.12);
      if (lift) lift.rotation.z = -e[3] * (0.22 + 0.1 * Math.sin(time * 2));
      m.light("lift", e[3] * 0.18);
      if (mounts) mounts.position.y = 1.4 + 0.03 * e[4] * Math.sin(time * 5);
      m.light("mounts", e[4] * (0.3 + 0.4 * pulse(time, 5)));
      m.spin(["WheelRN", "WheelRF"], "z", -dt * 0.5 * (1 - e[3]));
      m.spin(["WheelFN", "WheelFF"], "z", -dt * 0.65 * (1 - e[3]));
    },
    dispose: m.files.stop,
  };
}

/** DISCO 9300 behind and DISCO 3600 in front, on the tractor that carries them */
function discoRig(): Rig {
  const units = ["WingN", "WingF", "Front"];
  const discs = units.flatMap((u) => seq(`Disc${u}`, 8));
  const rotors = units.map((u) => `Rotor${u}`);
  const m = machine("/models/disco.glb", ["Shafts"], {
    discs,
    shafts: ["Shafts"],
    rotors,
    belts: ["BeltWingN", "BeltWingF"],
  });
  m.files.load("/models/axion-low.glb", (part, scene) => {
    for (const g of ["GearA", "GearB", "GearC"]) part(g).visible = false;
    m.root.add(scene);
  });
  const scale = 0.36;
  const mid = -0.4;
  return {
    root: m.root,
    offset: v3(-mid, 0, 0),
    scale,
    contact: [12, 11],
    reach: 8,
    spin: 0.6,
    poses: shots(scale, mid, [
      [[17.5, 11.5, 20.5], [0.2, 0.7, 0]],
      [[0.5, 3.4, 10], [-2.2, 0.4, 3]],
      [[-15, 7.5, 13], [-2.8, 0.8, 1.4]],
      [[-8, 5.5, 4.5], [-2, 1, 0.5]],
      [[-13, 5.5, 10], [-3.3, 0.5, 2.6]],
    ]),
    narrow: shots(scale, mid, [
      [[21.5, 14, 25.2], [0.2, 0.7, 0]],
      [[0.5, 3.4, 10], [-2.2, 0.4, 3]],
      [[-15, 7.5, 13], [-2.8, 0.8, 1.4]],
      [[-8, 5.5, 4.5], [-2, 1, 0.5]],
      [[-13, 5.5, 10], [-3.3, 0.5, 2.6]],
    ]),
    anchors: [v3(0, 3.2, 0), v3(-2.4, 0.25, 3.2), v3(-2.7, 1.25, 2.1), v3(-2, 1.1, 0.5), v3(-4.1, 0.55, 2.8)],
    parts: [{ o: m.hold.Shafts, off: v3(0, 0.55, 0), ch: 3 }],
    update({ time, dt, e, outs }) {
      discs.forEach((d, i) => m.spin([d], "y", dt * (3 + e[1] * 9) * (i % 2 ? 1 : -1)));
      m.light("discs", e[1] * 0.25);
      units.forEach((u, i) => {
        const wing = m.n(u),
          guard = m.n(`Guard${u}`),
          hood = m.n(`Hood${u}`);
        if (guard) guard.position.y = 0.9 * outs[1];
        if (hood) hood.position.y = 0.8 * outs[4];
        // each unit follows the ground on its own
        if (wing) wing.rotation.x = Math.sin(time * 1.7 + i * 1.3) * 0.06 * e[2];
      });
      m.light("shafts", e[3] * (0.15 + 0.3 * pulse(time, 6)));
      m.spin(rotors, "z", -dt * (1 + e[4] * 8));
      m.light("rotors", e[4] * 0.25);
      m.light("belts", e[4] * 0.1);
    },
    dispose: m.files.stop,
  };
}

/** LINER 2800 */
function linerRig(): Rig {
  const sides = ["N", "F"] as const;
  const m = machine("/models/liner.glb", ["DomeN", "DomeF"], {
    arms: ["RotorN", "RotorF"],
    gears: ["GearN", "GearF"],
    steer: ["SteerN", "SteerF", "SteerRod"],
  });
  return {
    root: m.root,
    offset: v3(-0.35, 0, 0),
    scale: 0.55,
    contact: [6.2, 8.6],
    poses: [
      { pos: v3(7.2, 5.8, 8.8), tgt: v3(0, 0.6, 0) },
      { pos: v3(3.6, 4.6, 7.6), tgt: v3(-0.3, 0.8, 2.0) },
      { pos: v3(-3.0, 3.4, 8.2), tgt: v3(-0.3, 0.9, 2.4) },
      { pos: v3(2.6, 3.4, 5.6), tgt: v3(-0.3, 1.1, 2.3) },
      { pos: v3(-6.8, 2.8, 4.6), tgt: v3(-2.4, 0.5, 0.5) },
    ],
    anchors: [v3(0, 1.6, 0), v3(0, 1.0, 3.5), v3(-0.9, 1.0, 3.1), v3(0, 1.2, 2.14), v3(-2.25, 0.8, 1.1)],
    parts: [
      { o: m.hold.DomeN, off: v3(0, 0.08, 1.0), ch: 3 },
      { o: m.hold.DomeF, off: v3(0, 0.08, -1.0), ch: 3 },
    ],
    update({ time, dt, e, outs }) {
      sides.forEach((s, i) => {
        const dir = i ? 1 : -1;
        m.spin([`Rotor${s}`], "y", dt * dir * (0.7 + e[1] * 2.4) * (1 - e[2]));
        m.spin([`Gear${s}`], "y", dt * dir * (0.7 + e[3] * 1.2));
        // the arms pull out of their sockets
        seq(`Arm${s}`, 12).forEach((name, k) => {
          const a = (k / 12) * Math.PI * 2;
          m.n(name)?.position.set(Math.cos(a) * 0.45 * outs[2], 0, -Math.sin(a) * 0.45 * outs[2]);
        });
        const st = m.n(`Steer${s}`);
        if (st) st.rotation.y = Math.sin(time * 1.4) * 0.35 * e[4];
      });
      const bar = m.n("SteerRod");
      if (bar) bar.position.x = 0.6 + Math.sin(time * 1.4) * 0.08 * e[4];
      m.light("arms", e[1] * 0.12);
      m.light("gears", e[3] * 0.25);
      m.light("steer", e[4] * 0.05);
      for (const s of sides) {
        m.spin([`SteerWheel${s}`], "z", -dt * 0.8);
        m.spin([`Run${s}F1`, `Run${s}F2`, `Run${s}R1`, `Run${s}R2`], "z", -dt * 1.5);
      }
    },
    dispose: m.files.stop,
  };
}

/** QUADRANT 5200 EVOLUTION */
function quadrantRig(): Rig {
  const m = machine("/models/quadrant.glb", ["Pickup", "Knives", "KnotCover", "Knotters"], {
    pick: ["Pickup"],
    knives: ["Knives", "Rotor"],
    ram: ["Ram", "Conrod", "Crank"],
    knot: ["Knotters", "Fan"],
  });
  const drive = ramDrive({ crank: [1.62, 1.92], pin: [1.32, 1.92], ram: [0.72, 1.74] });
  let a = 0;
  return {
    root: m.root,
    offset: v3(0.9, 0, 0),
    scale: 0.41,
    contact: [11.6, 4],
    poses: [
      { pos: v3(8.6, 4.4, 9.6), tgt: v3(0, 1.4, 0) },
      { pos: v3(5.9, 2.0, 3.9), tgt: v3(2.9, 0.6, 0.3) },
      { pos: v3(4.3, 1.9, 5.4), tgt: v3(2.2, 0.7, 1.0) },
      { pos: v3(2.8, 2.2, 6.0), tgt: v3(1.3, 1.8, 0.6) },
      { pos: v3(-5.2, 4.6, 5.4), tgt: v3(-1.6, 2.3, 0) },
    ],
    anchors: [v3(0, 3.2, 0), v3(2.5, 0.6, 1.0), v3(1.43, 0.6, 1.9), v3(0.4, 2.0, 0.65), v3(-2.5, 2.4, 0.5)],
    parts: [
      { o: m.hold.Pickup, off: v3(0.45, 0, 0), ch: 1 },
      { o: m.hold.Knives, off: v3(0, 0.02, 1.5), ch: 2 },
      { o: m.hold.KnotCover, off: v3(0, 0.95, 0), ch: 4 },
      { o: m.hold.Knotters, off: v3(0, 0.2, 0), ch: 4 },
    ],
    update({ time, dt, e, outs }) {
      m.spin(["Pickup"], "z", -dt * (1.5 + e[1] * 5));
      m.light("pick", e[1] * 0.2);
      m.spin(["Rotor"], "z", -dt * (1.5 + e[2] * 4));
      m.light("knives", e[2] * 0.15);
      // the side panel swings up; behind it the ram works at 56 strokes a minute
      const panel = m.n("Panel");
      if (panel) panel.rotation.x = -1.75 * outs[3];
      a += dt * Math.PI * 2 * (0.25 + 0.68 * e[3]);
      drive(a, m.n("Crank"), m.n("Conrod"), m.n("Ram"));
      m.light("ram", e[3] * 0.18);
      m.spin(["Flywheel"], "x", dt * (2 + e[3] * 6));
      m.light("knot", e[4] * (0.1 + 0.2 * pulse(time, 5)));
      m.spin(["Fan"], "x", dt * (2 + e[4] * 14));
      m.spin(["Wheel1N", "Wheel1F", "Wheel2N", "Wheel2F"], "z", -dt * 0.6);
      m.spin(["GaugeN", "GaugeF"], "z", -dt * 1.7);
    },
    dispose: m.files.stop,
  };
}

/** MARKANT 650 */
function markantRig(): Rig {
  const m = machine("/models/markant.glb", ["Hood", "Bale", "Knotters"], {
    pick: ["Pickup", "Fork"],
    ram: ["Ram", "Conrod", "Crank"],
    bale: ["Bale"],
    knot: ["Knotters"],
  });
  const drive = ramDrive({ crank: [1.3, 1.02], pin: [1.1, 1.02], ram: [0.5, 1.0] });
  let a = 0;
  return {
    root: m.root,
    offset: v3(-0.1, 0, -0.1),
    scale: 0.62,
    contact: [8, 3.8],
    poses: [
      { pos: v3(7.6, 4.2, 8.6), tgt: v3(0, 0.9, 0) },
      { pos: v3(5.4, 2.4, 6.8), tgt: v3(-0.2, 0.5, 0.9) },
      { pos: v3(5.6, 3.4, 5.2), tgt: v3(0.7, 1.1, -0.3) },
      { pos: v3(-7.6, 3.0, 5.0), tgt: v3(-2.9, 0.7, -0.2) },
      { pos: v3(-4.6, 4.4, -4.6), tgt: v3(-1.8, 1.2, -0.4) },
    ],
    anchors: [v3(0, 2.2, 0), v3(0, 0.6, 1.2), v3(1.1, 1.35, -0.4), v3(-3.6, 1.15, -0.5), v3(-1.75, 1.75, -0.5)],
    parts: [
      { o: m.hold.Hood, off: v3(0, 0.75, -0.15), ch: 2 },
      { o: m.hold.Bale, off: v3(-0.35, -0.06, 0), ch: 3 },
      { o: m.hold.Knotters, off: v3(0, 0.22, 0), ch: 4 },
    ],
    update({ time, dt, e }) {
      m.spin(["Pickup"], "z", -dt * (2 + e[1] * 5));
      m.light("pick", e[1] * 0.2);
      const fork = m.n("Fork");
      if (fork) fork.rotation.z = 0.16 * Math.sin(time * (2 + e[1] * 2));
      a += dt * Math.PI * 2 * (0.3 + 0.9 * e[2]);
      drive(a, m.n("Crank"), m.n("Conrod"), m.n("Ram"));
      m.light("ram", e[2] * 0.18);
      m.spin(["Flywheel"], "x", dt * (2 + e[2] * 6));
      const bale = m.n("Bale");
      if (bale) bale.scale.x = 1 - 0.45 * e[3] * pulse(time, 1.5);
      m.light("bale", e[3] * 0.08);
      m.light("knot", e[4] * (0.1 + 0.25 * pulse(time, 5)));
      m.spin(["WheelN", "WheelF"], "z", -dt * 0.6);
      m.spin(["GaugeN"], "z", -dt * 1.3);
    },
    dispose: m.files.stop,
  };
}

/** DOMINATOR 260 */
function dominatorRig(): Rig {
  const walkers = seq("Walker", 5);
  const m = machine("/models/dominator.glb", ["ChopperCover"], {
    drum: ["Drum", "Concave"],
    walkers,
    grain: ["Grain"],
    chop: ["Chopper"],
  });
  return {
    root: m.root,
    offset: v3(0.3, 0, 0),
    scale: 0.42,
    contact: [10.6, 6.2],
    poses: [
      { pos: v3(8.6, 4.6, 9.6), tgt: v3(0, 1.8, 0) },
      { pos: v3(2.9, 1.9, 6.4), tgt: v3(0.7, 2.0, 0.6) },
      { pos: v3(-2.0, 2.0, 6.4), tgt: v3(-1.6, 2.0, 0.6) },
      { pos: v3(0.6, 8.8, 6.6), tgt: v3(-1.0, 3.2, -0.8) },
      { pos: v3(-5.0, 2.0, 5.4), tgt: v3(-4.1, 1.5, 0) },
    ],
    anchors: [v3(1.45, 5.0, 0), v3(0.35, 2.1, 0.9), v3(-2.6, 2.0, 0.7), v3(-0.4, 3.9, 0), v3(-4.35, 1.6, 0.7)],
    parts: [
      { o: m.hold.ChopperCover, off: v3(-1.25, 0.15, 0), ch: 4 },
    ],
    update({ time, dt, e, outs }) {
      // the side panels swing up on their top hinges
      const panels = [m.n("PanelFront"), m.n("PanelRear")];
      panels.forEach((p, i) => p && (p.rotation.x = -1.9 * (i ? outs[2] : Math.max(outs[1], outs[2]))));
      m.spin(["Drum"], "z", -dt * (1.5 + e[1] * 8));
      m.light("drum", e[1] * 0.25);
      walkers.forEach((name, i) => {
        const w = m.n(name);
        if (!w) return;
        const th = time * (2 + e[2] * 4) + i * 1.2566;
        w.position.x = -2.1 + Math.cos(th) * 0.06 * (0.3 + e[2]);
        w.position.y = 1.95 + Math.sin(th) * 0.06 * (0.3 + e[2]);
      });
      m.light("walkers", e[2] * 0.18);
      const front = m.n("LidFront"),
        rear = m.n("LidRear"),
        grain = m.n("Grain"),
        auger = m.n("Auger");
      if (front) front.rotation.z = -1.5 * outs[3];
      if (rear) rear.rotation.z = 1.5 * outs[3];
      if (grain) grain.scale.y = 0.05 + 0.95 * e[3];
      m.light("grain", e[3] * 0.05);
      if (auger) auger.rotation.y = (-outs[3] * Math.PI) / 2;
      m.spin(["Reel"], "z", -dt * 1.2);
      m.spin(["Screw"], "z", -dt * 2.4);
      m.spin(["Chopper"], "z", -dt * (3 + e[4] * 12));
      m.light("chop", e[4] * 0.25);
      m.spin(["WheelFN", "WheelFF"], "z", -dt * 0.5);
      m.spin(["WheelRN", "WheelRF"], "z", -dt * 0.7);
    },
    dispose: m.files.stop,
  };
}

/* ───────────── Arcusin bale handlers, modelled in Blender (build_arcusin.py) ───────────── */

/** a camera pose from a target in model units: azimuth from +x towards +z, elevation, distance (world units) */
const aim = (offset: THREE.Vector3, scale: number) => (t: [number, number, number], az: number, el: number, dist: number): Pose => {
  const tgt = v3(...t).add(offset);
  const a = (az * Math.PI) / 180,
    b = (el * Math.PI) / 180;
  const pos = tgt.clone().multiplyScalar(scale).add(v3(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a)).multiplyScalar(dist));
  return { pos, tgt };
};
const frac = (x: number) => x - Math.floor(x);

/** the bales of a pack fill in from the first one to the last, over and over, while the chapter is on */
function fillBales(m: { n: (s: string) => Node | undefined }, names: string[], e: number, time: number, rate: number) {
  const fill = 1 - e * (1 - frac(time * rate));
  names.forEach((name, k) => {
    const b = m.n(name);
    if (b) b.visible = k / names.length < fill + 1e-3;
  });
}

/** AutoStack XP: a pick-up lifts the bales onto a bed, the bed fills, then tips the whole pack upright */
function autostackRig(): Rig {
  const loads = Array.from({ length: 118 }, (_, i) => `Load${i}`);
  const m = machine("/models/autostack.glb", [], {
    pick: ["Lift0", "Lift1"],
    pack: loads,
    hitch: ["Body_shaft"],
  });
  const offset = v3(-0.4, 0, 0);
  const scale = 0.5;
  const P = aim(offset, scale);
  const base = new Map<string, { p: THREE.Vector3; q: THREE.Quaternion }>();
  const pivot = v3(-3.7, 0.75, 0);
  const q = new THREE.Quaternion();
  const zAxis = v3(0, 0, 1);
  return {
    root: m.root,
    offset,
    scale,
    contact: [9.4, 4.4],
    poses: [P([0.4, 1.4, 0], 42, 20, 12.6), P([2.2, 0.9, 1.3], 32, 16, 8.4), P([-1.2, 1.9, 0], 62, 34, 10), P([-2.6, 1.8, 0], 148, 16, 11.5), P([3.2, 0.9, 0], 24, 20, 9)],
    anchors: [v3(0.4, 3.4, 0), v3(2.5, 1.1, 1.6), v3(-1.2, 2.9, 0.9), v3(-3.7, 2.4, 0), v3(4.3, 0.8, 0.2)],
    parts: [],
    update({ time, dt, e, outs }) {
      // bales ride up the pick-up chain onto the bed
      ["Lift0", "Lift1"].forEach((name, k) => {
        const b = m.n(name);
        if (!b) return;
        const t = frac(time * (0.12 + e[1] * 0.35) + k * 0.5);
        b.position.set(3.15 - 1.6 * t, 0.45 + 0.75 * t, 1.55);
      });
      m.light("pick", e[1] * 0.2);
      fillBales(m, loads, e[2], time, 0.16);
      m.light("pack", e[2] * 0.08);
      // the loaded bed tips back and stands the whole pack on the ground
      const th = (outs[3] * Math.PI) / 2;
      q.setFromAxisAngle(zAxis, th);
      for (const name of loads) {
        const b = m.n(name);
        if (!b) continue;
        let s = base.get(name);
        if (!s) base.set(name, (s = { p: b.position.clone(), q: b.quaternion.clone() }));
        b.position.copy(s.p).sub(pivot).applyQuaternion(q).add(pivot);
        b.position.y -= 0.4 * outs[3];
        b.quaternion.copy(q).multiply(s.q);
      }
      m.light("hitch", e[4] * 0.3);
      m.spin(["WheelN0", "WheelN1", "WheelF0", "WheelF1"], "z", -dt * (0.6 + e[4] * 1.4));
    },
    dispose: m.files.stop,
  };
}

/** GrabPack: a loader grab that closes on a whole pack and lifts it */
function grabpackRig(): Rig {
  const m = machine("/models/grabpack.glb", [], {
    hooks: ["Body_arcred"],
    frame: ["Body_gloss001"],
    rams: ["Body_iron001", "Body_chrome001"],
    mount: ["Body_plastic001"],
  });
  const offset = v3(-0.42, 0, 0);
  const scale = 1.05;
  const P = aim(offset, scale);
  return {
    root: m.root,
    offset,
    scale,
    contact: [1.8, 2.2],
    poses: [P([0.42, 1.45, 0], 40, 16, 11.5), P([0.1, 1.3, 0.3], 28, 12, 7), P([0.6, 0.5, 0], 52, 28, 6.6), P([-0.1, 2.2, 0], 160, 22, 6.6), P([-0.1, 1.4, 0], 205, 14, 8)],
    anchors: [v3(0.4, 3.2, 0), v3(0.1, 1.5, 0.7), v3(0.9, 0.12, 0.5), v3(-0.08, 2.5, 0.26), v3(-0.1, 1.2, -0.6)],
    parts: [],
    update({ time, e }) {
      m.light("hooks", e[1] * (0.15 + 0.15 * pulse(time, 4)));
      m.light("frame", e[2] * 0.12);
      m.light("rams", e[3] * 0.25);
      m.light("mount", e[4] * 0.15);
      // lifts and settles, the way it carries a pack to the truck
      const body = m.n("Body");
      if (body) body.position.y = (e[2] + e[3]) * 0.12 * (0.5 - 0.5 * Math.cos(time * 1.6));
    },
    dispose: m.files.stop,
  };
}

/** ForStack: bales stack upright in the rear chamber, then the stack is set down in one piece */
function forstackRig(): Rig {
  const loads = [0, 4, 1, 5, 2, 6, 3, 7].map((i) => `Load${i}`); // bottom layer first
  const m = machine("/models/forstack.glb", [], {
    chamber: loads,
    tines: ["Body_chrome", "Body_gloss"],
    frame: ["Body_plastic"],
  });
  const offset = v3(-0.3, 0, 0);
  const scale = 0.48;
  const P = aim(offset, scale);
  const base = new Map<string, THREE.Vector3>();
  return {
    root: m.root,
    offset,
    scale,
    contact: [9.4, 4.2],
    poses: [P([0.3, 1.9, 0], 40, 20, 12.8), P([-3.0, 2.3, 0], 140, 18, 9.6), P([-2.5, 2.6, 0], 58, 24, 9), P([-3.6, 1.5, 0], 160, 14, 10.8), P([3.4, 0.9, 0], 26, 20, 9)],
    anchors: [v3(0.3, 4.6, 0), v3(-3.4, 3.6, 0.5), v3(-2.5, 3.3, 0.6), v3(-4.3, 1.0, 0.5), v3(4.5, 0.8, 0.2)],
    parts: [],
    update({ time, dt, e, outs }) {
      fillBales(m, loads, e[1], time, 0.2);
      m.light("tines", e[2] * 0.3);
      m.light("frame", e[2] * 0.08);
      // the finished stack slides off and stands on the ground
      for (const name of loads) {
        const b = m.n(name);
        if (!b) continue;
        let p = base.get(name);
        if (!p) base.set(name, (p = b.position.clone()));
        b.position.set(p.x - 1.1 * outs[3], p.y - 0.62 * outs[3], p.z);
      }
      m.light("chamber", Math.max(e[1], e[3]) * 0.08);
      m.spin(["WheelN0", "WheelN1", "WheelF0", "WheelF1"], "z", -dt * (0.6 + e[4] * 1.4));
    },
    dispose: m.files.stop,
  };
}

/* ───────────── Seed and fertilizer bags: the bag (build_arcusin.py) plus what comes out of it ───────────── */

/** a bag, the grains poured beside it, what they do in the soil, and a pallet of bags for delivery */
function bagRig(kind: "alfalfa" | "sulphur"): Rig {
  const seeds = kind === "alfalfa";
  const pallet = new THREE.Group();
  const m = machine(`/models/${kind}.glb`, [], { bag: [`Body_bag_${kind}`] }, (part) => {
    // six more bags standing on a pallet behind
    const bag = part("Body");
    for (let i = 0; i < 6; i++) {
      const b = bag.clone();
      b.position.set(-0.3 + (i % 3) * 0.56, 0.14, -0.13 + Math.floor(i / 3) * 0.26 - 0.13);
      b.rotation.y = (i % 2 ? 1 : -1) * 0.03;
      pallet.add(b);
    }
  });
  const wood = new THREE.MeshStandardMaterial({ color: 0xa47b4a, roughness: 0.9 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 0.8), wood);
  deck.position.y = 0.07;
  deck.castShadow = deck.receiveShadow = true;
  pallet.add(deck);
  pallet.position.set(-1.25, 0, -0.1);
  m.root.add(pallet);

  // the heap of grains beside the bag
  const N = 900;
  const grain = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(seeds ? 0.011 : 0.016, 1),
    new THREE.MeshStandardMaterial({ color: seeds ? 0x5f8a3c : 0xd9b43c, roughness: 0.55 }),
    N,
  );
  grain.castShadow = true;
  const spots: THREE.Vector3[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < N; i++) {
    const r = 0.3 * Math.sqrt(rnd()),
      a = rnd() * Math.PI * 2;
    spots.push(v3(Math.cos(a) * r, Math.max(0, 0.16 * (1 - r / 0.3)) * rnd() + 0.008, Math.sin(a) * r));
  }
  const heap = new THREE.Group();
  heap.add(grain);
  heap.position.set(0.62, 0, 0.42);
  m.root.add(heap);

  // alfalfa: a patch that grows, is cut, and grows again; sulphur: the soil the granules break into
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.42, 40), new THREE.MeshStandardMaterial({ color: 0x6b4e33, roughness: 1 }));
  soil.rotation.x = -Math.PI / 2;
  soil.receiveShadow = true;
  const plot = new THREE.Group();
  plot.add(soil);
  const P_N = 220;
  const plants = new THREE.InstancedMesh(new THREE.ConeGeometry(0.018, 0.3, 5).translate(0, 0.15, 0), new THREE.MeshStandardMaterial({ color: 0x5e9a35, roughness: 0.8 }), P_N);
  plants.castShadow = true;
  const plantAt: THREE.Vector3[] = [];
  for (let i = 0; i < P_N; i++) {
    const r = 0.4 * Math.sqrt(rnd()),
      a = rnd() * Math.PI * 2;
    plantAt.push(v3(Math.cos(a) * r, 0.002, Math.sin(a) * r));
  }
  if (seeds) plot.add(plants);
  plot.position.set(seeds ? -0.05 : 0.62, 0.004, seeds ? 0.95 : 0.42);
  m.root.add(plot);

  const mx = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    sc = new THREE.Vector3(),
    pos = new THREE.Vector3();
  const offset = v3(0.1, 0, -0.1);
  const scale = 2.1;
  const P = aim(offset, scale);
  return {
    root: m.root,
    offset,
    scale,
    contact: [1.1, 0.7],
    reach: 6,
    poses: [
      P([-0.1, 0.45, 0.1], 62, 16, 9),
      P([0, 0.5, 0.1], 84, 6, 5.2),
      P([0.5, 0.2, 0.35], 62, 28, 5.2),
      seeds ? P([0, 0.2, 0.8], 70, 26, 5.8) : P([0.6, 0.1, 0.42], 55, 38, 4.4),
      P([-1.1, 0.5, 0], 118, 18, 8),
    ],
    anchors: [v3(0, 1.0, 0), v3(0, 0.62, 0.12), v3(0.62, 0.2, 0.42), seeds ? v3(-0.05, 0.3, 0.95) : v3(0.62, 0.12, 0.42), v3(-1.25, 1.05, -0.1)],
    parts: [],
    update({ time, e }) {
      m.light("bag", e[1] * 0.12);
      // grains pour out while their chapter is on (and stay for the soil chapter)
      const pour = Math.max(e[2], e[3]);
      grain.count = Math.round(N * Math.min(1, pour * 1.2));
      grain.visible = grain.count > 0;
      const swell = seeds ? 0 : e[3] * (0.5 - 0.5 * Math.cos(time * 1.3));
      for (let i = 0; i < grain.count; i++) {
        const s = spots[i];
        pos.set(s.x, s.y * (1 - 0.6 * swell), s.z);
        sc.setScalar(1 + swell * 0.9);
        q.setFromAxisAngle(pos, i);
        grain.setMatrixAt(i, mx.compose(pos, q, sc));
      }
      grain.instanceMatrix.needsUpdate = true;
      plot.visible = e[3] > 0.01;
      soil.scale.setScalar(Math.min(1, e[3] * 1.5));
      if (seeds) {
        // grows, is cut short, grows again
        const g = 0.15 + 0.85 * Math.min(1, frac(time * 0.22) * 1.3);
        plants.count = Math.round(P_N * Math.min(1, e[3] * 1.4));
        for (let i = 0; i < plants.count; i++) {
          const p = plantAt[i];
          sc.set(1, g * (0.7 + 0.3 * ((i * 37) % 10) / 10), 1);
          q.setFromAxisAngle(v3(1, 0, 0), 0.08 * Math.sin(time * 1.5 + i));
          plants.setMatrixAt(i, mx.compose(p, q, sc));
        }
        plants.instanceMatrix.needsUpdate = true;
      }
      // the pallet rises into view for the supply chapter
      pallet.visible = e[4] > 0.01;
      pallet.position.y = -1.2 * (1 - Math.min(1, e[4] * 1.3));
    },
    dispose: m.files.stop,
  };
}

export const BUILD: Record<RigKind, () => Rig> = {
  axion: () => tractorRig(false),
  arion: () => tractorRig(true),
  disco: discoRig,
  liner: linerRig,
  quadrant: quadrantRig,
  markant: markantRig,
  dominator: dominatorRig,
  pivot: pivotRig,
  smallpivot: smallPivotRig,
  linear: linearRig,
  icontrol: panelRig,
  autostack: autostackRig,
  grabpack: grabpackRig,
  forstack: forstackRig,
  alfalfa: () => bagRig("alfalfa"),
  sulphur: () => bagRig("sulphur"),
};

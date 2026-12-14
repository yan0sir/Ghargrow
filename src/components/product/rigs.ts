import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { agWheel, badge, blackPaint, buildAxion, limePaint, rod, tintGlass, v3, whitePaint } from "@/components/farm/models";

/*
 * One "rig" per machine for the scroll explorer: the 3D model (built from primitives, faces +X, ground at y = 0),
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
    intro("ARION 640 C", "165", "hp maximum output", "حصاناً أقصى قدرة"),
    c("engine", "667", ["6.8 litres, six cylinders", "A DPS six-cylinder engine with 667 Nm of torque, built for long days on the drawbar and the PTO.", "Nm maximum torque"], ["6.8 لتر، ست أسطوانات", "محرك DPS بست أسطوانات وعزم 667 نيوتن متر، مصمم لأيام طويلة على قضيب الجر وعمود الإدارة.", "نيوتن متر عزم أقصى"]),
    c("gears", "2.82 m", ["Power to the ground", "A long 2.82 m wheelbase and a near 50/50 weight split keep it planted under heavy draught, and it still turns tight.", "wheelbase"], ["القوة إلى الأرض", "قاعدة عجلات طويلة 2.82 م وتوزيع وزن يقارب 50/50 يثبّتانه تحت الأحمال الثقيلة، مع دوران ضيق.", "قاعدة العجلات"]),
    c("linkage", "110", ["Hydraulics that keep up", "Load-sensing hydraulics deliver 110 L/min as standard, or 150 L/min as an option, for loaders and demanding implements.", "L/min hydraulic flow"], ["هيدروليك يواكب العمل", "هيدروليك بتحسس الحمل يضخ 110 لتر/دقيقة قياسياً أو 150 لتر/دقيقة اختيارياً، للمحمّلات والمعدات الثقيلة.", "لتر/دقيقة تدفق هيدروليكي"]),
    c("cab", "280 L", ["Built for loader work", "Clear views up to the loader, linkage vibration damping, and a big tank you refuel like a car.", "fuel tank"], ["مصمم لأعمال المحمّل", "رؤية واضحة حتى المحمّل، وتخميد لاهتزاز الوصلة، وخزان كبير تملؤه كما تملأ سيارتك.", "خزان الوقود"]),
  ],
  disco: [
    intro("DISCO 9300", "9.1 m", "maximum working width", "أقصى عرض عمل"),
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

/* ───────────── shared helpers ───────────── */

/** a highlight material: invisible until its chapter, then glows */
function glow(color: number) {
  const m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0, roughness: 0.3, metalness: 0.4, transparent: true, opacity: 0 });
  m.userData.keep = true;
  return m;
}
/** a real part (steel) that can light up without going see-through */
function litSteel(color = 0xc6f35c) {
  const m = new THREE.MeshStandardMaterial({ color: 0x3a3e41, roughness: 0.45, metalness: 0.6, emissive: color, emissiveIntensity: 0 });
  m.userData.keep = true;
  return m;
}
const lightUp = (m: THREE.MeshStandardMaterial, e: number, pulse = 0.7) => {
  m.opacity = e;
  m.emissiveIntensity = e * pulse;
};

function mats() {
  const straw = new THREE.MeshStandardMaterial({ color: 0xcfb064, roughness: 0.95 });
  straw.userData.keep = true;
  return {
    lime: limePaint(),
    black: blackPaint(),
    white: whitePaint(),
    glass: tintGlass(),
    steel: new THREE.MeshStandardMaterial({ color: 0x3a3e41, roughness: 0.45, metalness: 0.6 }),
    silver: new THREE.MeshStandardMaterial({ color: 0xb9bdc0, roughness: 0.25, metalness: 0.9 }),
    grey: new THREE.MeshStandardMaterial({ color: 0x80868a, roughness: 0.4, metalness: 0.55 }),
    red: new THREE.MeshPhysicalMaterial({ color: 0xc8342a, roughness: 0.4, clearcoat: 0.5 }),
    tine: new THREE.MeshStandardMaterial({ color: 0xc93a1c, roughness: 0.4, metalness: 0.5 }),
    canvas: new THREE.MeshStandardMaterial({ color: 0x55595c, roughness: 0.92 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x45494c, roughness: 0.55, metalness: 0.45 }),
    shaft: new THREE.MeshStandardMaterial({ color: 0xe8c21c, roughness: 0.4, metalness: 0.3 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x1b1c1d, roughness: 0.85 }),
    straw,
  };
}

function kit(root: THREE.Object3D) {
  type O = THREE.Object3D;
  const isGlow = (o: O) => !!((o as THREE.Mesh).material as THREE.Material | undefined)?.userData?.keep && ((o as THREE.Mesh).material as THREE.Material).transparent;
  const add = <T extends O>(o: T, p: O = root): T => {
    p.add(o);
    o.traverse((x) => (x.castShadow = !isGlow(x)));
    return o;
  };
  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z = 0, r = 0.04, p: O = root) => {
    // keep the rounding well under half the thinnest side: at exactly half the normals degenerate (NaN → black blocks after GTAO)
    const rr = Math.min(r, w * 0.4, h * 0.4, d * 0.4);
    const mesh = new THREE.Mesh(rr > 0.004 ? new RoundedBoxGeometry(w, h, d, 3, rr) : new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    return add(mesh, p);
  };
  const cyl = (r: number, len: number, m: THREE.Material, x: number, y: number, z: number, axis: "x" | "y" | "z" = "y", p: O = root, seg = 28, r2 = r) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, len, seg), m);
    if (axis === "x") mesh.rotation.z = Math.PI / 2;
    if (axis === "z") mesh.rotation.x = Math.PI / 2;
    mesh.position.set(x, y, z);
    return add(mesh, p);
  };
  const grp = (x = 0, y = 0, z = 0, p: O = root) => {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    p.add(g);
    return g;
  };
  const bar = (a: THREE.Vector3, b: THREE.Vector3, r: number, m: THREE.Material, p: O = root, seg = 10) => add(rod(a, b, r, m, seg), p);
  const wheels: THREE.Object3D[] = [];
  const wheel = (r: number, w: number, x: number, y: number, z: number, p: O = root) => {
    const wl = agWheel(r, w);
    wl.g.position.set(x, y, z);
    add(wl.g, p);
    wheels.push(wl.spin);
    return wl;
  };
  /** CLAAS model plate on a side face; side = +1 faces +Z, -1 faces -Z */
  const sign = (model: string, line: string, w: number, x: number, y: number, z: number, side: number, p: O = root) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 2.56), badge(model, line));
    mesh.position.set(x, y, z);
    mesh.rotation.y = side < 0 ? Math.PI : 0;
    p.add(mesh);
    return mesh;
  };
  /** a side profile (x, y points) extruded across z and centred on z, with softened edges: real sloped and curved panels */
  const slab = (pts: [number, number][], depth: number, m: THREE.Material, x = 0, y = 0, z = 0, bevel = 0.03, p: O = root) => {
    const sh = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
    const bv = Math.min(bevel, depth * 0.3);
    const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(depth - bv * 2, 0.001), bevelEnabled: bv > 0.002, bevelThickness: bv, bevelSize: bv, bevelSegments: 3, curveSegments: 16 });
    g.translate(0, 0, -(depth - bv * 2) / 2);
    g.computeVertexNormals();
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(x, y, z);
    return add(mesh, p);
  };
  /** rounded-corner polygon helper: corner points with a radius each, for slab() */
  const round = (pts: [number, number, number?][], seg = 5): [number, number][] => {
    const out: [number, number][] = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const [x, y, r = 0] = pts[i];
      if (!r) {
        out.push([x, y]);
        continue;
      }
      const [px, py] = pts[(i + n - 1) % n];
      const [nx, ny] = pts[(i + 1) % n];
      const l1 = Math.hypot(px - x, py - y),
        l2 = Math.hypot(nx - x, ny - y);
      const rr = Math.min(r, l1 / 2, l2 / 2);
      const ax = x + ((px - x) / l1) * rr,
        ay = y + ((py - y) / l1) * rr;
      const bx = x + ((nx - x) / l2) * rr,
        by = y + ((ny - y) / l2) * rr;
      for (let t = 0; t <= seg; t++) {
        const u = t / seg;
        // quadratic bezier through the corner
        out.push([(1 - u) * (1 - u) * ax + 2 * (1 - u) * u * x + u * u * bx, (1 - u) * (1 - u) * ay + 2 * (1 - u) * u * y + u * u * by]);
      }
    }
    return out;
  };
  return { add, box, cyl, grp, bar, wheel, wheels, sign, slab, round };
}

const spinWheels = (wheels: THREE.Object3D[], dt: number, k = 1) => wheels.forEach((w) => (w.rotation.z -= dt * 0.6 * k));

/* ───────────── AXION 820 / ARION 640 C ───────────── */

function tractorRig(arion: boolean): Rig {
  const axion = buildAxion(arion ? { duals: false, model: ["ARION", "640 C"] } : {});
  const root = axion.group;

  // the cab as one liftable piece: every body mesh above the hood line between the rear and the bonnet
  const cab = new THREE.Group();
  root.add(cab);
  const box3 = new THREE.Box3();
  const ctr = new THREE.Vector3();
  const centre = (m: THREE.Mesh) => {
    m.updateMatrix(); // positions are only baked into .matrix at first render, so bake them now
    m.geometry.computeBoundingBox();
    return box3.copy(m.geometry.boundingBox!).applyMatrix4(m.matrix).getCenter(ctr);
  };
  [...root.children].forEach((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const p = centre(m);
    if (p.y > 1.75 && p.x > -0.5 && p.x < 1.6) cab.attach(m);
  });

  // exploded view: bonnet up, cab higher, wheels out, linkages fore/aft
  const parts: Part[] = [];
  const wheelGroups = new Set(axion.wheels.map((w) => w.parent!));
  [...root.children].forEach((o) => {
    if (o === cab) return void parts.push({ o, off: v3(0, 1.35, 0), ch: 4 });
    if (wheelGroups.has(o)) {
      const z = o.position.z;
      return void parts.push({ o, off: v3(o.position.x < 1 ? -0.5 : 0.5, 0.12, Math.sign(z) * (Math.abs(z) > 1.4 ? 1.75 : 0.95)), ch: 0 });
    }
    const m = o as THREE.Mesh;
    if (!m.geometry) return;
    const p = centre(m);
    if (p.x > 3.7 && p.y < 1.2) parts.push({ o, off: v3(1.0, -0.05, 0), ch: 3 }); // front linkage + weight
    else if (p.x < -0.15) parts.push({ o, off: v3(-1.1, 0, 0), ch: 3 }); // rear linkage
    else if (Math.abs(p.z) < 0.85 && p.y > 1.15 && p.x > 1.35) parts.push({ o, off: v3(0.25, 1.5, 0), ch: 1 }); // bonnet
  });

  // x-ray parts, in the model's own coordinates
  const cylMat = glow(0xffb547);
  const cylinders: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const cy = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 24), cylMat);
    cy.position.set(1.7 + i * 0.28, 1.52, 0);
    root.add(cy);
    cylinders.push(cy);
  }
  const blockMat = glow(0x7aa83f);
  const block = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.3, 0.42), blockMat);
  block.position.set(2.4, 1.22, 0);
  root.add(block);

  const gearMat = glow(0xc6f35c);
  const gears: THREE.Mesh[] = [];
  const gearGeo = (r: number) => {
    const s = new THREE.Shape();
    const teeth = Math.round(r * 40);
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i / (teeth * 2)) * Math.PI * 2;
      const rr = i % 2 ? r : r * 0.86;
      if (i === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    const hole = new THREE.Path();
    hole.absarc(0, 0, r * 0.3, 0, Math.PI * 2, true);
    s.holes.push(hole);
    return new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false });
  };
  [
    [0.34, 0.75, 1.0],
    [0.22, 1.27, 1.06],
    [0.28, 1.68, 0.98],
  ].forEach(([r, x, y]) => {
    const g = new THREE.Mesh(gearGeo(r), gearMat);
    g.position.set(x, y, 0.72);
    root.add(g);
    gears.push(g);
  });

  // rear lift arms + a block that rises with them
  const steel = new THREE.MeshStandardMaterial({ color: 0x3a3e41, roughness: 0.45, metalness: 0.6 });
  steel.userData.keep = true;
  const arms = new THREE.Group();
  arms.position.set(-0.3, 0.9, 0);
  for (const s of [-1, 1]) {
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.07, 0.07), steel);
    a.position.set(-0.36, 0, s * 0.38);
    arms.add(a);
  }
  const weightMat = glow(0x7aa83f);
  const weight = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.5, 1.0), weightMat);
  weight.position.set(-0.8, -0.2, 0);
  arms.add(weight);
  root.add(arms);

  // four cab suspension points
  const springMat = glow(0xc6f35c);
  const springs: THREE.Mesh[] = [];
  for (const x of [-0.2, 1.25])
    for (const z of [-0.6, 0.6]) {
      const sp = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 10, 28), springMat);
      sp.rotation.x = Math.PI / 2;
      sp.position.set(x, 1.6, z);
      root.add(sp);
      springs.push(sp);
    }

  return {
    root,
    offset: v3(-1.55, 0, 0),
    scale: 0.7,
    contact: [6.4, 3.4],
    poses: [
      { pos: v3(8.6, 4.4, 9.6), tgt: v3(0, 1.4, 0) },
      { pos: v3(6.6, 3.6, 5.2), tgt: v3(0.8, 1.5, 0) },
      { pos: v3(1.4, 1.9, 6.4), tgt: v3(-0.6, 1.1, 0) },
      { pos: v3(-8.4, 3.6, 2.6), tgt: v3(-2.3, 1.0, 0) },
      { pos: v3(5.2, 7.6, 8.2), tgt: v3(-1.1, 2.2, 0) },
    ],
    anchors: [v3(0.4, 3.3, 0), v3(2.6, 2.15, 0.5), v3(1.2, 1.15, 0.8), v3(-1.1, 1.2, 0.5), v3(0.5, 3.15, 0.6)],
    parts,
    update({ time, dt, e, outs }) {
      cylinders.forEach((cy, n) => (cy.position.y = 1.52 + (0.5 + 0.5 * Math.sin(time * 9 - n * 1.9)) * 0.05 * e[1]));
      lightUp(cylMat, e[1], 0.6 + 0.4 * Math.sin(time * 9));
      blockMat.opacity = e[1] * 0.85;
      lightUp(gearMat, e[2]);
      gears.forEach((g, n) => {
        g.rotation.z = time * (n % 2 ? -2.6 : 1.8) * (n === 1 ? 1.5 : 1);
        g.position.z = 0.72 + outs[2] * (1.2 + n * 0.25); // gear set fans out to the side
      });
      arms.position.x = -0.3 - outs[3] * 1.1;
      arms.rotation.z = -0.15 - e[3] * (0.35 + 0.08 * Math.sin(time * 2));
      lightUp(weightMat, e[3], 0.4);
      lightUp(springMat, e[4], 0.5 + 0.5 * Math.sin(time * 5));
      springs.forEach((s, n) => {
        s.position.y = 1.6 + outs[4] * 0.7;
        s.scale.setScalar(1 + e[4] * 0.25 * Math.sin(time * 5 + n));
      });
      spinWheels(axion.wheels, dt, 1 - e[3]);
    },
  };
}

/* ───────────── DISCO 9300: rear butterfly mower ───────────── */

function discoRig(): Rig {
  const root = new THREE.Group();
  const M = mats();
  const k = kit(root);
  const parts: Part[] = [];
  // headstock on the tractor's three-point linkage (+X), with parking stands
  // A-frame: two tapered side plates and cross tubes, hitched to the tractor's lower links and top link
  for (const s of [-1, 1]) k.slab(k.round([[0.7, 0.3], [1.12, 0.3, 0.06], [1.0, 1.72, 0.1], [0.82, 1.72, 0.1]]), 0.09, M.lime, 0, 0, s * 0.48, 0.02);
  k.cyl(0.07, 1.05, M.lime, 0.92, 0.5, 0, "z");
  k.cyl(0.06, 1.05, M.lime, 0.9, 1.15, 0, "z");
  k.cyl(0.08, 1.05, M.lime, 0.9, 1.62, 0, "z");
  k.box(0.3, 0.24, 0.5, M.dark, 0.78, 1.38, 0, 0.04); // hydraulic block
  for (const s of [-1, 1]) {
    k.bar(v3(1.05, 0.55, s * 0.5), v3(1.4, 0.55, s * 0.5), 0.05, M.steel);
    k.bar(v3(0.8, 0.5, s * 0.45), v3(0.65, 0.02, s * 0.55), 0.04, M.steel);
  }
  k.bar(v3(1.05, 1.6, 0), v3(1.4, 1.6, 0), 0.05, M.steel);
  k.box(1.7, 0.28, 0.36, M.lime, 0.0, 1.38, 0, 0.05); // central beam
  k.box(0.45, 0.4, 0.45, M.steel, -0.55, 1.2, 0, 0.06); // main gearbox
  const shaftMat = glow(0xffb547);
  k.bar(v3(1.7, 1.0, 0), v3(-0.35, 1.2, 0), 0.07, shaftMat);
  k.bar(v3(1.7, 1.0, 0), v3(-0.35, 1.2, 0), 0.04, M.steel);
  const cylMat = glow(0xc6f35c);
  const discGlow = glow(0xc6f35c);
  const condGlow = glow(0xffb547);
  const beltGlow = glow(0x9fd04a);
  const wings: THREE.Group[] = [];
  const discs: THREE.Object3D[] = [];
  const rotors: THREE.Object3D[] = [];
  const L = 4.1;
  for (const s of [-1, 1]) {
    // folding arm out to the wing hinge, float cylinder alongside
    k.bar(v3(-0.4, 1.45, s * 0.15), v3(-0.75, 1.0, s * 1.05), 0.1, M.lime, root, 12);
    k.bar(v3(-0.15, 1.62, s * 0.15), v3(-0.6, 1.25, s * 1.0), 0.05, M.silver);
    k.bar(v3(-0.15, 1.62, s * 0.15), v3(-0.6, 1.25, s * 1.0), 0.085, cylMat);
    k.bar(v3(-0.55, 1.2, 0), v3(-0.75, 0.75, s * 1.15), 0.06, shaftMat);
    const w = k.grp(-0.75, 0.55, s * 1.05);
    wings.push(w);
    const zc = (z: number) => s * z;
    // MAX CUT bar with eight oval discs, each with two knives
    k.box(0.55, 0.09, L, M.steel, 0.05, -0.43, zc(L / 2), 0.03, w);
    k.box(0.42, 0.1, L - 0.05, discGlow, 0.05, -0.42, zc(L / 2), 0.02, w);
    for (let i = 0; i < 8; i++) {
      const dg = k.grp(0.1, -0.35, zc(0.28 + i * 0.505), w);
      const disc = k.cyl(0.22, 0.045, M.grey, 0, 0, 0, "y", dg, 28);
      disc.scale.set(1.25, 1, 0.82);
      k.cyl(0.05, 0.1, M.steel, 0, 0.05, 0, "y", dg, 16, 0.09);
      for (const a of [0, Math.PI]) k.box(0.12, 0.012, 0.05, M.silver, Math.cos(a) * 0.3, 0, 0, 0, dg);
      dg.userData.dir = i % 2 ? 1 : -1;
      dg.rotation.y = i * 0.7;
      discs.push(dg);
    }
    // carrier frame on top of the unit: lime box beam, centre gearbox, the yellow drive shaft with black guards
    k.box(0.3, 0.2, L * 0.72, M.lime, -0.38, 0.32, zc(L * 0.42), 0.04, w);
    k.box(0.38, 0.3, 0.42, M.dark, -0.05, 0.36, zc(L / 2), 0.05, w);
    k.bar(v3(0, 0.5, zc(0.05)), v3(-0.05, 0.42, zc(L / 2 - 0.25)), 0.035, M.shaft, w, 12);
    for (const f of [0.18, 0.5, 0.82]) k.cyl(0.07, 0.36, M.rubber, -0.02, 0.47 - f * 0.07, zc(0.05 + f * (L / 2 - 0.3)), "z", w, 16);
    k.bar(v3(-0.38, 0.42, zc(0.1)), v3(0.2, 0.95, zc(0.05)), 0.04, M.silver, w); // float spring
    // front cover (lifts off in chapter 1): white top with a rounded nose, grey canvas skirt, lime edge trim
    const guard = k.grp(0, 0, 0, w);
    k.slab(k.round([[0.72, -0.5], [0.74, -0.05, 0.14], [0.5, 0.17, 0.16], [-0.5, 0.19], [-0.5, -0.5]]), L + 0.1, M.white, 0, 0, zc(L / 2), 0.03, guard);
    k.slab([[0.765, -0.52], [0.765, -0.1], [-0.5, -0.1], [-0.5, -0.52]], L + 0.14, M.canvas, 0, 0, zc(L / 2), 0.02, guard);
    k.box(0.05, 0.035, L + 0.08, M.lime, 0.6, 0.15, zc(L / 2), 0.012, guard);
    for (const f of [0.3, 0.36]) {
      const st = k.box(0.3, 0.08, 0.02, M.lime, 0.2 + f, -0.3, zc(L + 0.075), 0.01, guard);
      st.rotation.z = 0.6;
    }
    k.sign("DISCO", "9300", 0.95, -0.2, -0.2, zc(L + 0.08), s, guard);
    parts.push({ o: guard, off: v3(0, 0.95, 0), ch: 1 });
    // conditioner cover at the back (lifts in chapter 4), tine rotor inside
    const hood = k.grp(0, 0, 0, w);
    k.slab(k.round([[-0.5, -0.5], [-0.5, 0.19], [-1.15, 0.17, 0.14], [-1.33, -0.05, 0.12], [-1.31, -0.5]]), L + 0.1, M.white, 0, 0, zc(L / 2), 0.03, hood);
    k.slab([[-0.5, -0.52], [-0.5, -0.1], [-1.36, -0.1], [-1.36, -0.52]], L + 0.14, M.canvas, 0, 0, zc(L / 2), 0.02, hood);
    for (const f of [0.15, 0.4, 0.65, 0.9]) k.box(0.4, 0.05, 0.05, M.lime, -1.05, -0.03, zc(L * f), 0.015, hood); // swath-board brackets
    parts.push({ o: hood, off: v3(-0.15, 0.95, 0), ch: 4 });
    const rotor = k.grp(-0.8, -0.18, zc(L / 2), w);
    k.cyl(0.1, L - 0.2, M.steel, 0, 0, 0, "z", rotor, 16);
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 4; j++) {
        const a = j * (Math.PI / 2) + i * 0.4;
        const tn = k.box(0.03, 0.15, 0.03, M.steel, Math.cos(a) * 0.16, Math.sin(a) * 0.16, -L / 2 + 0.2 + (i * (L - 0.4)) / 15, 0, rotor);
        tn.rotation.z = a - Math.PI / 2;
      }
    k.cyl(0.24, L - 0.2, condGlow, 0, 0, 0, "z", rotor, 24);
    rotors.push(rotor);
    // swath belt behind the unit (shown when grouping)
    k.box(0.8, 0.06, L - 0.4, beltGlow, -1.6, -0.4, zc(L / 2), 0.02, w);
  }
  return {
    root,
    offset: v3(0.2, 0, 0),
    scale: 0.44,
    contact: [3.6, 9.8],
    poses: [
      { pos: v3(7.0, 5.6, 9.0), tgt: v3(0, 0.6, 0) },
      { pos: v3(4.4, 2.6, 6.4), tgt: v3(-0.3, 0.3, 2.2) },
      { pos: v3(-5.6, 4.4, 6.8), tgt: v3(-0.4, 0.8, 1.2) },
      { pos: v3(6.4, 4.6, 3.6), tgt: v3(0.2, 1.1, 0) },
      { pos: v3(-6.8, 3.6, 5.4), tgt: v3(-1.0, 0.4, 2.0) },
    ],
    anchors: [v3(0.9, 1.8, 0), v3(-0.65, 0.25, 2.6), v3(-0.4, 1.5, 0.6), v3(-0.55, 1.45, 0), v3(-1.65, 0.6, 2.6)],
    parts,
    update({ time, dt, e }) {
      const spin = 3 + e[1] * 9;
      discs.forEach((d) => (d.rotation.y += dt * spin * d.userData.dir));
      lightUp(discGlow, e[1]);
      wings.forEach((w, n) => (w.rotation.x = (n ? 1 : -1) * Math.sin(time * 1.7 + n * 1.3) * 0.07 * e[2]));
      lightUp(cylMat, e[2], 0.5 + 0.5 * Math.sin(time * 5));
      lightUp(shaftMat, e[3], 0.6 + 0.4 * Math.sin(time * 8));
      rotors.forEach((r) => (r.rotation.z -= dt * (1 + e[4] * 8)));
      lightUp(condGlow, e[4] * 0.7);
      lightUp(beltGlow, e[4] * 0.85);
    },
  };
}

/* ───────────── LINER 2800: twin-rotor central swather ───────────── */

function linerRig(): Rig {
  const root = new THREE.Group();
  const M = mats();
  const k = kit(root);
  const parts: Part[] = [];
  const armMat = litSteel();
  const gearGlow = glow(0xffb547);
  const steerGlow = glow(0xc6f35c);
  // two-point hitch, drawbar and main frame
  k.box(0.3, 0.35, 0.9, M.black, 2.95, 0.55, 0, 0.04);
  k.bar(v3(2.85, 0.6, 0), v3(1.7, 1.1, 0), 0.08, M.lime, root, 12);
  k.box(0.5, 0.45, 0.5, M.lime, 1.55, 1.1, 0, 0.06);
  k.box(3.6, 0.26, 0.32, M.lime, -0.2, 1.25, 0, 0.06);
  // chassis at the back, steered by a rod from the hitch
  k.bar(v3(-1.6, 0.75, 0), v3(-1.45, 1.2, 0), 0.07, M.lime);
  k.box(0.2, 0.18, 1.6, M.lime, -1.6, 0.72, 0, 0.04);
  k.bar(v3(2.7, 0.75, 0.25), v3(-1.45, 0.82, 0.3), 0.025, M.steel);
  k.bar(v3(2.7, 0.75, 0.25), v3(-1.45, 0.82, 0.3), 0.045, steerGlow);
  const steer: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const sg = k.grp(-1.6, 0.38, s * 0.95);
    steer.push(sg);
    k.wheel(0.38, 0.24, 0, 0, 0, sg);
    const ring = k.add(new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 8, 40), steerGlow), sg);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.35;
  }
  // red/white warning boards at the back
  for (const s of [-1, 1]) k.box(0.05, 0.42, 0.28, M.white, -1.75, 1.05, s * 0.72, 0.01);
  const rotors: THREE.Group[] = [];
  const gears: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    k.bar(v3(-0.1, 1.25, s * 0.15), v3(0.1, 1.15, s * 1.85), 0.09, M.lime, root, 12);
    const hub = k.grp(0.1, 1.0, s * 2.05);
    // carrier with four small wheels under the rotor
    k.box(0.9, 0.06, 0.9, M.black, 0, -0.62, 0, 0.03, hub);
    k.cyl(0.05, 0.6, M.steel, 0, -0.35, 0, "y", hub);
    for (const [x, z] of [
      [-0.35, -0.35],
      [0.35, -0.35],
      [-0.35, 0.35],
      [0.35, 0.35],
    ])
      k.wheel(0.17, 0.1, x, -0.83, z, hub);
    // gearbox dome lifts off in chapter 3 to show the drive inside
    const dome = k.grp(0, 0, 0, hub);
    k.cyl(0.36, 0.28, M.lime, 0, 0.08, 0, "y", dome, 32, 0.32);
    const cap = k.add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.lime), dome);
    cap.position.y = 0.22;
    parts.push({ o: dome, off: v3(0, 0.9, 0), ch: 3 });
    const gear = k.add(new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.07, 10, 18), gearGlow), hub);
    gear.rotation.x = Math.PI / 2;
    gear.position.y = 0.1;
    gears.push(gear);
    // the rotor: twelve PROFIX tine arms, each with two double tines
    const rot = k.grp(0, 0, 0, hub);
    rot.userData.dir = s;
    rotors.push(rot);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const arm = k.grp(0, 0, 0, rot);
      arm.rotation.y = a;
      k.bar(v3(0.3, 0, 0), v3(1.58, 0, 0), 0.03, armMat, arm, 8);
      k.box(0.1, 0.08, 0.14, M.black, 1.28, 0, 0, 0.01, arm);
      for (const tx of [1.36, 1.56]) for (const tz of [-0.04, 0.04]) k.bar(v3(tx, 0, tz), v3(tx + 0.26, -0.8, tz * 2.2), 0.011, M.tine, arm, 5);
      parts.push({ o: arm, off: v3(Math.cos(a) * 0.5, 0.15, -Math.sin(a) * 0.5), ch: 2 });
    }
    // outer guard hoop
    const hoop = k.add(new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.025, 8, 64, Math.PI), M.black), hub);
    hoop.rotation.x = (s * Math.PI) / 2;
    hoop.position.y = 0.05;
  }
  return {
    root,
    offset: v3(-0.5, 0, 0),
    scale: 0.55,
    contact: [5.2, 8.2],
    poses: [
      { pos: v3(7.2, 5.8, 8.8), tgt: v3(0, 0.6, 0) },
      { pos: v3(3.6, 4.6, 7.6), tgt: v3(-0.4, 0.8, 2.0) },
      { pos: v3(-3.0, 3.4, 8.2), tgt: v3(-0.4, 0.9, 2.4) },
      { pos: v3(2.6, 5.0, 5.4), tgt: v3(-0.4, 1.2, 2.0) },
      { pos: v3(-6.6, 2.8, 4.6), tgt: v3(-2.1, 0.5, 0.6) },
    ],
    anchors: [v3(0.1, 1.5, 0), v3(0.1, 1.0, 3.3), v3(-0.9, 1.0, 2.7), v3(0.1, 1.4, 2.05), v3(-1.6, 0.85, 0.95)],
    parts,
    update({ time, dt, e }) {
      rotors.forEach((r) => (r.rotation.y += dt * r.userData.dir * (0.8 + e[1] * 3) * (1 - e[2])));
      armMat.emissiveIntensity = e[1] * 0.8;
      lightUp(gearGlow, e[3]);
      gears.forEach((g, n) => (g.rotation.z += dt * (n ? 4 : -4)));
      steer.forEach((g) => (g.rotation.y = Math.sin(time * 1.4) * 0.38 * e[4]));
      lightUp(steerGlow, e[4]);
      spinWheels(k.wheels, dt, 1 - e[2]);
    },
  };
}

/* ───────────── QUADRANT 5200: large square baler ───────────── */

function quadrantRig(): Rig {
  const root = new THREE.Group();
  const M = mats();
  const k = kit(root);
  const parts: Part[] = [];
  const pickGlow = glow(0xc6f35c);
  const knifeGlow = glow(0xffb547);
  const ramGlow = glow(0xc6f35c);
  const knotGlow = glow(0xffb547);
  // dark bale chamber running the full length, deck under it
  k.box(7.2, 1.05, 1.45, M.dark, -1.0, 1.62, 0, 0.04);
  k.box(4.6, 0.16, 2.2, M.dark, 0.0, 1.02, 0, 0.04);
  // lime side panels: sloped nose, cut away over the tandem axle (the near one opens in chapter 3)
  for (const s of [-1, 1]) {
    const panel = k.slab(k.round([[0.15, 0.92], [2.45, 0.92, 0.15], [2.78, 1.6, 0.35], [2.6, 2.38, 0.12], [-2.95, 2.38, 0.08], [-2.95, 1.32, 0.08], [-0.35, 1.32], [-0.05, 0.92]]), 0.1, M.lime, 0, 0, s * 1.2, 0.03);
    if (s > 0) parts.push({ o: panel, off: v3(0, 0.1, 1.3), ch: 3 });
    k.box(0.9, 0.5, 0.04, M.black, 1.55, 1.25, s * 1.26, 0.02); // service hatch
  }
  // white hood with a rounded nose, lime band under it; lifts in chapter 4
  const hood = k.grp();
  k.slab(k.round([[2.62, 2.34], [2.5, 2.86, 0.3], [1.95, 3.02, 0.25], [-2.95, 3.02, 0.06], [-2.95, 2.34]]), 2.5, M.white, 0, 0, 0, 0.05, hood);
  k.box(5.6, 0.06, 2.52, M.lime, -0.15, 2.36, 0, 0.02, hood);
  for (const s of [-1, 1]) k.sign("QUADRANT", "5200", 1.5, -0.4, 2.68, s * 1.27, s, hood);
  parts.push({ o: hood, off: v3(0, 1.5, 0), ch: 4 });
  // front: gearbox, flywheel, drawbar and PTO
  k.box(0.5, 0.6, 0.7, M.steel, 2.3, 1.3, 0, 0.05);
  const fw = k.grp(2.42, 1.95, 0);
  k.cyl(0.6, 0.16, M.black, 0, 0, 0, "x", fw, 40);
  for (let i = 0; i < 4; i++) k.box(0.18, 1.1, 0.1, M.steel, 0.03, 0, 0, 0.02, fw).rotation.x = (i * Math.PI) / 4;
  k.bar(v3(2.0, 1.65, 0), v3(3.4, 1.65, 0), 0.1, M.lime, root, 12);
  k.bar(v3(3.4, 1.65, 0), v3(4.3, 0.55, 0), 0.1, M.lime, root, 12);
  k.box(0.3, 0.12, 0.3, M.black, 4.35, 0.5, 0, 0.03);
  k.bar(v3(4.25, 0.7, 0.1), v3(2.5, 1.3, 0.1), 0.05, M.steel);
  // pick-up with rows of spring tines, gauge wheels at the ends
  const pick = k.grp(2.55, 0.42, 0);
  k.cyl(0.2, 2.3, M.black, 0, 0, 0, "z", pick, 24);
  for (let r = 0; r < 5; r++)
    for (let i = 0; i < 16; i++) {
      const a = (r / 5) * Math.PI * 2;
      const tn = k.box(0.02, 0.18, 0.02, M.steel, Math.cos(a) * 0.27, Math.sin(a) * 0.27, -1.1 + (i * 2.2) / 15, 0, pick);
      tn.rotation.z = a - Math.PI / 2;
    }
  k.cyl(0.34, 2.32, pickGlow, 0, 0, 0, "z", pick, 24);
  k.box(0.7, 0.45, 2.45, M.lime, 2.25, 0.78, 0, 0.08);
  for (const s of [-1, 1]) k.wheel(0.18, 0.1, 2.75, 0.18, s * 1.35);
  // feeder / cutting rotor, and the knife drawer under it
  const cutRot = k.grp(1.75, 0.82, 0);
  k.cyl(0.3, 1.35, M.steel, 0, 0, 0, "z", cutRot, 24);
  for (let i = 0; i < 8; i++) k.box(0.1, 0.62, 1.3, M.grey, 0, 0, 0, 0.01, cutRot).rotation.z = (i * Math.PI) / 8;
  const knives = k.grp(1.75, 0.5, 0);
  for (let i = 0; i < 17; i++) k.box(0.34, 0.24, 0.015, knifeGlow, 0, 0, -0.64 + i * 0.08, 0, knives);
  parts.push({ o: knives, off: v3(0, -0.05, 1.5), ch: 2 });
  // ram (moves inside the chamber), knotters on top, turbo fan
  const ram = k.box(0.5, 1.02, 1.52, ramGlow, 1.2, 1.35, 0, 0.03);
  const knotters = k.grp(0.4, 1.95, 0);
  k.cyl(0.04, 1.4, M.steel, 0, 0, 0, "z", knotters, 12);
  for (let i = 0; i < 6; i++) {
    const z = -0.6 + i * 0.24;
    k.box(0.22, 0.18, 0.08, M.steel, 0, 0.05, z, 0.02, knotters);
    k.cyl(0.09, 0.06, knotGlow, 0, 0.08, z, "z", knotters, 20);
  }
  const fan = k.grp(1.45, 2.1, 0);
  for (let i = 0; i < 6; i++) k.box(0.08, 0.42, 0.03, M.steel, 0, 0, 0, 0.01, fan).rotation.z = (i * Math.PI) / 3;
  const fanGlow = glow(0xc6f35c);
  k.cyl(0.26, 0.06, fanGlow, 0, 0, 0, "z", fan, 28);
  // tandem axle with black mudguards
  for (const s of [-1, 1]) {
    for (const x of [-1.0, -2.32]) k.wheel(0.62, 0.5, x, 0.62, s * 1.52);
    k.slab(k.round([[-0.25, 1.28], [-0.3, 1.45, 0.1], [-3.05, 1.45, 0.1], [-3.1, 1.28]]), 0.6, M.black, 0, 0, s * 1.52, 0.02);
  }
  k.box(1.9, 0.24, 2.6, M.black, -1.66, 0.62, 0, 0.04);
  // rear: chamber outlet, roller chute on chains, a bale riding out
  k.box(0.2, 1.2, 1.6, M.dark, -4.62, 1.62, 0, 0.04);
  for (const s of [-1, 1]) {
    k.bar(v3(-4.6, 1.02, s * 0.62), v3(-6.4, 0.42, s * 0.62), 0.045, M.dark);
    k.bar(v3(-4.55, 2.15, s * 0.7), v3(-6.3, 0.5, s * 0.62), 0.012, M.silver, root, 6); // chain
  }
  for (let i = 0; i < 6; i++) k.cyl(0.055, 1.24, M.silver, -4.75 - i * 0.32, 0.98 - i * 0.107, 0, "z", root, 14);
  const bale = k.box(1.5, 0.7, 1.2, M.straw, -5.35, 1.33, 0, 0.04);
  bale.rotation.z = Math.atan2(0.6, 1.8);
  k.box(0.02, 0.98, 1.36, M.straw, -4.53, 1.62, 0, 0);
  // ladder up the side and a hand rail round the top of the chamber
  for (const z of [0.86, 1.14]) k.bar(v3(-3.1, 0.45, z), v3(-3.1, 3.4, z), 0.025, M.silver);
  for (let i = 0; i < 8; i++) k.bar(v3(-3.1, 0.6 + i * 0.36, 0.86), v3(-3.1, 0.6 + i * 0.36, 1.14), 0.018, M.silver);
  for (const z of [-0.75, 0.75]) {
    k.bar(v3(-4.55, 2.75, z), v3(-3.0, 2.75, z), 0.025, M.silver);
    for (const x of [-4.5, -3.75, -3.05]) k.bar(v3(x, 2.15, z), v3(x, 2.75, z), 0.02, M.silver);
  }
  return {
    root,
    offset: v3(0.9, 0, 0),
    scale: 0.41,
    contact: [11.4, 3.9],
    poses: [
      { pos: v3(8.6, 4.4, 9.6), tgt: v3(0, 1.4, 0) },
      { pos: v3(7.6, 2.6, 5.8), tgt: v3(2.8, 0.6, 0.3) },
      { pos: v3(5.6, 2.4, 7.4), tgt: v3(2.3, 0.7, 1.0) },
      { pos: v3(3.6, 3.6, 8.6), tgt: v3(1.4, 1.5, 0.6) },
      { pos: v3(5.6, 7.8, 6.4), tgt: v3(0.9, 2.3, 0) },
    ],
    anchors: [v3(0, 3.2, 0), v3(2.6, 0.6, 1.2), v3(1.75, 0.5, 1.5), v3(1.2, 1.5, 0.8), v3(0.4, 2.15, 0.4)],
    parts,
    update({ time, dt, e }) {
      pick.rotation.z -= dt * (2 + e[1] * 6);
      lightUp(pickGlow, e[1] * 0.6);
      cutRot.rotation.z -= dt * (1.5 + e[2] * 5);
      lightUp(knifeGlow, e[2]);
      ram.position.x = 1.15 + Math.sin(time * Math.PI * 2 * 0.93) * 0.35 * e[3];
      lightUp(ramGlow, e[3] * 0.85);
      fw.rotation.x += dt * (2 + e[3] * 6);
      lightUp(knotGlow, e[4], 0.5 + 0.5 * Math.sin(time * 6));
      fan.rotation.z += dt * (2 + e[4] * 14);
      lightUp(fanGlow, e[4] * 0.5);
      spinWheels(k.wheels, dt);
    },
  };
}

/* ───────────── MARKANT 650: offset small square baler ───────────── */

function markantRig(): Rig {
  const root = new THREE.Group();
  const M = mats();
  const k = kit(root);
  const parts: Part[] = [];
  const pickGlow = glow(0xc6f35c);
  const ramGlow = glow(0xc6f35c);
  const knotGlow = glow(0xffb547);
  const lenGlow = glow(0xc6f35c);
  const Z = -0.4; // the chamber runs behind the tractor; the pick-up sits off to the side (+z)
  // front: gearbox housing (dark base, white top with CLAAS), yellow flywheel bell, PTO shaft and drawbar to the tractor
  k.box(1.25, 0.5, 0.78, M.dark, 1.2, 0.98, Z, 0.04);
  k.slab(k.round([[0.58, 1.22], [1.82, 1.22], [1.84, 1.5, 0.08], [1.7, 1.6, 0.06], [0.58, 1.6]]), 0.8, M.white, 0, 0, Z, 0.025);
  for (const s of [-1, 1]) k.sign("MARKANT", "650", 0.62, 1.2, 1.41, Z + s * 0.41, s);
  const fw = k.grp(1.95, 1.18, Z);
  k.cyl(0.36, 0.26, M.shaft, 0.02, 0, 0, "x", fw, 36, 0.4);
  k.cyl(0.36, 0.14, M.shaft, 0.2, 0, 0, "x", fw, 36, 0.2);
  for (let i = 0; i < 3; i++) k.box(0.05, 0.5, 0.06, M.dark, 0.3, 0, 0, 0.01, fw).rotation.x = (i * Math.PI) / 3;
  k.bar(v3(2.25, 1.18, Z), v3(3.8, 0.8, -1.05), 0.045, M.shaft, root, 12);
  for (const f of [0.25, 0.7]) k.bar(v3(2.25 + f * 1.55, 1.18 - f * 0.38, Z - f * 0.65), v3(2.4 + f * 1.55, 1.15 - f * 0.38, Z - f * 0.65 - 0.05), 0.075, M.rubber, root, 14);
  k.bar(v3(0.7, 0.62, Z - 0.3), v3(3.75, 0.55, -1.05), 0.075, M.dark, root, 10);
  k.bar(v3(-0.6, 0.62, -0.95), v3(0.7, 0.62, Z - 0.3), 0.075, M.dark, root, 10);
  k.box(0.28, 0.12, 0.28, M.dark, 3.85, 0.5, -1.05, 0.03);
  for (const s of [-1, 1]) k.box(0.1, 0.5, 0.06, M.dark, 3.65, 0.75, -1.05 + s * 0.12, 0.02); // hitch cheeks
  // the bale chamber (dark) from the gearbox back, under the lime bodywork
  k.box(3.4, 0.6, 0.6, M.dark, -0.95, 1.0, Z, 0.04);
  // lime feed bin over the pick-up: open top, rounded front edge
  const bx = -0.18,
    bz = 0.5;
  k.slab(k.round([[-0.95, 1.2], [0.55, 1.2], [0.62, 1.86, 0.06], [-0.95, 1.86]]), 0.06, M.lime, bx * 0, 0, bz + 0.62, 0.015);
  k.slab(k.round([[-0.95, 1.38], [0.55, 1.38], [0.62, 1.86, 0.06], [-0.95, 1.86]]), 0.06, M.lime, 0, 0, Z + 0.33, 0.015);
  k.box(0.06, 0.66, 1.25, M.lime, 0.58, 1.53, bz, 0.02);
  k.box(1.5, 0.05, 1.25, M.dark, bx, 1.22, bz, 0.01);
  // crop guide: dark arms and rods over the pick-up
  for (const z of [-0.05, 1.05]) k.bar(v3(0.45, 1.25, z), v3(-0.35, 0.75, z + 0.08), 0.03, M.dark);
  for (let i = 0; i < 4; i++) k.bar(v3(0.35 - i * 0.18, 1.2 - i * 0.11, -0.05), v3(0.35 - i * 0.18, 1.2 - i * 0.11, 1.15), 0.016, M.dark);
  // tall lime rear housing: knotters, needles and bale chamber end; MARKANT 650 on the side
  k.slab(k.round([[-2.7, 0.62, 0.08], [-0.98, 0.62, 0.08], [-0.86, 1.35, 0.15], [-0.98, 2.0, 0.1], [-2.55, 2.0, 0.2], [-2.75, 1.25, 0.12]]), 1.72, M.lime, 0, 0, 0.28, 0.04);
  k.box(0.9, 0.35, 0.02, M.white, -1.85, 1.55, 1.15, 0.01);
  k.sign("MARKANT", "650", 0.85, -1.85, 1.55, 1.17, 1);
  k.cyl(0.05, 0.02, M.red, -1.15, 1.1, 1.15, "z", root, 16); // reflector
  // pick-up under the bin, with a small gauge wheel on the outer end
  const pick = k.grp(-0.2, 0.36, bz);
  k.cyl(0.17, 1.4, M.dark, 0, 0, 0, "z", pick, 24);
  for (let r = 0; r < 4; r++)
    for (let i = 0; i < 11; i++) {
      const a = (r / 4) * Math.PI * 2;
      const tn = k.box(0.018, 0.16, 0.018, M.silver, Math.cos(a) * 0.23, Math.sin(a) * 0.23, -0.65 + (i * 1.3) / 10, 0, pick);
      tn.rotation.z = a - Math.PI / 2;
    }
  k.cyl(0.29, 1.42, pickGlow, 0, 0, 0, "z", pick, 24);
  k.slab(k.round([[-0.65, 0.3], [0.3, 0.3], [0.45, 0.62, 0.1], [-0.2, 0.72], [-0.65, 0.62]]), 0.06, M.dark, 0, 0, bz + 0.74, 0.015);
  k.wheel(0.2, 0.1, -0.4, 0.2, 1.42);
  // main wheels, red rims, under the rear housing
  k.wheel(0.44, 0.3, -1.85, 0.44, 1.38);
  k.wheel(0.44, 0.3, -1.85, 0.44, -0.86);
  k.box(0.14, 0.14, 2.1, M.dark, -1.85, 0.44, 0.26, 0.03);
  // ram in the chamber (just behind the gearbox), two knotters on top of the rear housing, bale chute out the back
  const ram = k.box(0.34, 0.56, 0.56, ramGlow, 0.3, 1.0, Z, 0.03);
  const knotters = k.grp(-1.7, 2.04, Z);
  k.cyl(0.03, 0.6, M.steel, 0, 0, 0, "z", knotters, 12);
  for (const z of [-0.14, 0.14]) {
    k.box(0.2, 0.16, 0.07, M.steel, 0, 0.05, z, 0.02, knotters);
    k.cyl(0.08, 0.05, knotGlow, 0, 0.08, z, "z", knotters, 20);
  }
  for (const z of [Z - 0.2, Z + 0.2]) k.bar(v3(-2.7, 0.75, z), v3(-3.8, 0.15, z), 0.03, M.dark);
  const bale = k.box(0.9, 0.36, 0.46, M.straw, -3.2, 0.62, Z, 0.03);
  bale.rotation.z = Math.atan2(0.6, 1.1);
  const len = k.box(1, 0.4, 0.5, lenGlow, -3.2, 0.62, Z, 0.02);
  len.rotation.z = bale.rotation.z;
  return {
    root,
    offset: v3(-0.1, 0, -0.1),
    scale: 0.62,
    contact: [7.8, 3.4],
    poses: [
      { pos: v3(7.6, 4.2, 8.6), tgt: v3(0, 0.9, 0) },
      { pos: v3(5.4, 2.4, 6.8), tgt: v3(-0.2, 0.5, 0.9) },
      { pos: v3(5.6, 3.4, 5.2), tgt: v3(0.6, 1.1, -0.2) },
      { pos: v3(-7.6, 3.0, 5.0), tgt: v3(-3.2, 0.6, -0.2) },
      { pos: v3(-0.4, 7.8, 6.2), tgt: v3(-1.6, 1.7, -0.2) },
    ],
    anchors: [v3(0, 2.2, 0), v3(-0.2, 0.6, 1.4), v3(0.3, 1.45, Z), v3(-3.3, 0.9, Z), v3(-1.7, 2.25, Z)],
    parts,
    update({ time, dt, e }) {
      pick.rotation.z -= dt * (2 + e[1] * 6);
      lightUp(pickGlow, e[1] * 0.6);
      ram.position.x = 0.2 + Math.sin(time * Math.PI * 2 * 1.2) * 0.25 * e[2];
      lightUp(ramGlow, e[2] * 0.85);
      fw.rotation.x += dt * (2 + e[2] * 6);
      len.scale.x = 0.45 + 0.6 * (0.5 + 0.5 * Math.sin(time * 1.5));
      lightUp(lenGlow, e[3] * 0.55);
      lightUp(knotGlow, e[4], 0.5 + 0.5 * Math.sin(time * 6));
      spinWheels(k.wheels, dt);
    },
  };
}

/* ───────────── DOMINATOR 260: straw-walker combine ───────────── */

function dominatorRig(): Rig {
  const root = new THREE.Group();
  const M = mats();
  const k = kit(root);
  const parts: Part[] = [];
  const drumGlow = glow(0xffb547);
  const concaveGlow = glow(0xc6f35c);
  const walkMat = litSteel();
  const grainGlow = glow(0xe8b93a);
  const chopGlow = glow(0xffb547);
  // body shell: one side profile (square front, sloped back down to the chopper), dark lower band
  const outline: [number, number, number?][] = [[1.75, 1.42], [1.75, 3.05, 0.08], [-1.2, 3.05], [-3.05, 2.95, 0.35], [-4.25, 2.15, 0.3], [-4.35, 1.42]];
  k.slab(k.round([[1.72, 2.95], [-1.2, 2.95], [-3.0, 2.86, 0.3], [-4.18, 2.1, 0.25], [-4.25, 1.45], [1.72, 1.45]]), 2.24, M.lime, 0, 0, 0, 0.03);
  k.box(5.9, 0.5, 2.36, M.dark, -1.3, 1.2, 0, 0.05);
  k.box(5.8, 0.06, 2.2, M.black, -1.2, 1.45, 0, 0.01);
  void outline;
  for (const s of [-1, 1]) {
    // front panel: white upper band with CLAAS, lime below (opens in chapter 1)
    const front = k.grp(0, 0, s * 1.17);
    k.slab([[1.75, 2.42], [1.75, 3.05], [-0.9, 3.05], [-0.9, 2.42]], 0.07, M.white, 0, 0, 0, 0.015, front);
    k.slab([[1.75, 1.45], [1.75, 2.42], [-0.9, 2.42], [-0.9, 1.45]], 0.07, M.lime, 0, 0, 0, 0.015, front);
    k.sign("DOMINATOR", "260", 1.3, 0.45, 2.72, s * 0.045, s, front);
    // rear panel: lime, follows the sloped back (opens in chapter 2)
    const rear = k.grp(0, 0, s * 1.17);
    k.slab(k.round([[-0.9, 1.45], [-0.9, 3.05], [-1.2, 3.05], [-3.05, 2.95, 0.35], [-4.25, 2.15, 0.3], [-4.35, 1.45]]), 0.07, M.lime, 0, 0, 0, 0.015, rear);
    k.box(1.4, 0.6, 0.02, M.dark, -1.9, 1.95, s * 0.045, 0.01, rear); // grille
    if (s > 0) {
      parts.push({ o: front, off: v3(0, 0.1, 1.4), ch: 1 });
      parts.push({ o: rear, off: v3(0, 0.1, 1.4), ch: 2 });
    }
  }
  // threshing drum and concave
  const drum = k.grp(0.4, 1.95, 0);
  k.cyl(0.26, 1.42, M.steel, 0, 0, 0, "z", drum, 24);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    k.box(0.06, 0.06, 1.42, M.silver, Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0, 0.01, drum);
  }
  k.cyl(0.32, 1.44, drumGlow, 0, 0, 0, "z", drum, 24);
  const concave = k.add(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.42, 24, 1, true, Math.PI * 0.75, Math.PI * 0.6), concaveGlow));
  concave.rotation.x = Math.PI / 2;
  concave.position.set(0.4, 1.95, 0);
  // five straw walkers with steps
  const walkers: THREE.Group[] = [];
  for (let n = 0; n < 5; n++) {
    const w = k.grp(-2.1, 2.0, -0.88 + n * 0.44);
    k.box(3.8, 0.08, 0.38, walkMat, 0, 0, 0, 0.01, w);
    for (let st = 0; st < 4; st++) k.box(0.06, 0.2, 0.38, walkMat, -1.6 + st * 0.95, 0.1, 0, 0.01, w);
    w.userData.base = w.position.clone();
    walkers.push(w);
  }
  // grain tank with lid halves and a heap of grain that fills up
  const tank = k.grp(-1.3, 3.1, 0);
  k.box(2.8, 0.9, 2.3, M.lime, 0, 0.45, 0, 0.12, tank);
  k.box(2.84, 0.35, 2.34, M.white, 0, 1.07, 0, 0.06, tank);
  for (const s of [-1, 1]) {
    const lid = k.box(1.4, 0.08, 2.3, M.white, s * 0.7, 1.29, 0, 0.03, tank);
    parts.push({ o: lid, off: v3(s * 0.4, 0.9, 0), ch: 3 });
  }
  const heap = k.add(new THREE.Mesh(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), grainGlow), tank);
  heap.position.y = 1.0;
  heap.scale.set(1.3, 0.02, 1.05);
  // cab: black base, glass with a raked windscreen, pillars, white roof with lights, beacon
  k.box(1.6, 0.25, 1.8, M.black, 1.45, 3.2, 0, 0.05);
  k.slab([[0.68, 3.3], [2.1, 3.3], [2.32, 4.72], [0.68, 4.72]], 1.72, M.glass, 0, 0, 0, 0.02);
  for (const s of [-1, 1]) {
    k.bar(v3(2.12, 3.3, s * 0.86), v3(2.34, 4.74, s * 0.86), 0.035, M.black);
    k.bar(v3(0.7, 3.3, s * 0.86), v3(0.7, 4.74, s * 0.86), 0.035, M.black);
    k.box(0.12, 0.08, 0.12, M.black, 2.3, 4.95, s * 0.95, 0.02); // mirror arm
    k.box(0.04, 0.3, 0.2, M.black, 2.5, 4.75, s * 1.05, 0.02);
  }
  k.slab(k.round([[0.6, 4.72], [2.42, 4.72], [2.52, 4.86, 0.06], [2.3, 4.96, 0.06], [0.6, 4.96]]), 1.98, M.white, 0, 0, 0, 0.03);
  for (const z of [-0.6, -0.2, 0.2, 0.6]) k.box(0.05, 0.08, 0.18, M.silver, 2.5, 4.8, z, 0.02); // work lights
  k.box(0.55, 0.7, 0.55, M.black, 1.2, 3.6, 0.1, 0.06); // seat
  const beacon = k.cyl(0.08, 0.16, new THREE.MeshStandardMaterial({ color: 0xff9a1a, emissive: 0xff7a00, emissiveIntensity: 0.5 }), 0.9, 5.05, -0.8);
  beacon.castShadow = false;
  // ladder on the far side
  for (const x of [2.0, 2.3]) k.bar(v3(x, 0.4, -1.3), v3(x, 3.1, -1.3), 0.025, M.steel);
  for (let i = 0; i < 7; i++) k.bar(v3(2.0, 0.6 + i * 0.36, -1.3), v3(2.3, 0.6 + i * 0.36, -1.3), 0.02, M.steel);
  // feeder house and grain header with reel
  const fh = k.box(1.9, 0.8, 1.3, M.black, 2.45, 1.35, 0, 0.06);
  fh.rotation.z = -0.42;
  k.box(1.15, 0.12, 5.3, M.lime, 3.55, 0.35, 0, 0.03);
  k.slab(k.round([[2.95, 0.3], [3.12, 0.3], [3.12, 1.32, 0.05], [2.95, 1.32]]), 5.3, M.lime, 0, 0, 0, 0.02);
  for (const s of [-1, 1]) {
    k.slab(k.round([[2.95, 0.3], [4.2, 0.3], [4.45, 0.4], [3.6, 1.1, 0.2], [2.95, 1.32, 0.08]]), 0.08, M.white, 0, 0, s * 2.65, 0.02);
    const tip = k.cyl(0.0, 0.7, M.red, 4.45, 0.4, s * 2.65, "x", root, 4, 0.12);
    tip.rotation.z = -Math.PI / 2;
  }
  k.box(0.22, 0.06, 5.3, M.steel, 4.15, 0.3, 0, 0.02);
  k.cyl(0.24, 5.1, M.red, 3.35, 0.62, 0, "z", root, 24);
  for (let i = 0; i < 14; i++) k.cyl(0.34, 0.03, M.steel, 3.35, 0.62, -2.4 + i * 0.37, "z", root, 20);
  const reel = k.grp(3.9, 1.55, 0);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    k.box(0.06, 0.06, 5.0, M.red, Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0, 0.01, reel);
    for (const z of [-2.3, 0, 2.3]) k.bar(v3(0, 0, z), v3(Math.cos(a) * 0.55, Math.sin(a) * 0.55, z), 0.015, M.steel, reel, 4);
  }
  k.cyl(0.05, 5.1, M.steel, 0, 0, 0, "z", reel, 12);
  for (const s of [-1, 1]) k.bar(v3(3.0, 1.3, s * 2.55), v3(3.9, 1.55, s * 2.55), 0.05, M.red);
  // wheels and fenders
  for (const s of [-1, 1]) {
    k.wheel(0.86, 0.62, 0.85, 0.86, s * 1.5);
    k.wheel(0.65, 0.4, -3.4, 0.65, s * 1.1);
    k.box(1.9, 0.08, 0.72, M.lime, 0.85, 1.85, s * 1.5, 0.03);
  }
  k.box(0.3, 0.3, 2.0, M.black, -3.4, 0.9, 0, 0.04);
  // unloading auger, folded along the far side; swings out in chapter 3
  const aug = k.grp(0.2, 3.85, -0.9);
  k.bar(v3(0, 0, 0), v3(-4.6, 0.25, 0), 0.14, M.white, aug, 16);
  k.bar(v3(-4.6, 0.25, 0), v3(-4.95, -0.25, 0), 0.15, M.black, aug, 16);
  k.bar(v3(0, -0.7, -0.15), v3(0, 0, 0), 0.15, M.white, aug, 16);
  // engine deck, exhaust and the chopper at the back
  k.box(1.1, 0.5, 1.8, M.black, -3.45, 3.35, 0, 0.06);
  k.bar(v3(-3.0, 3.1, 0.7), v3(-3.0, 4.4, 0.7), 0.08, M.black);
  const chopCover = k.box(0.7, 0.9, 1.8, M.black, -4.5, 1.55, 0, 0.08);
  parts.push({ o: chopCover, off: v3(-1.1, 0.2, 0), ch: 4 });
  const chop = k.grp(-4.45, 1.55, 0);
  k.cyl(0.14, 1.6, M.steel, 0, 0, 0, "z", chop, 16);
  for (let r = 0; r < 6; r++)
    for (let i = 0; i < 6; i++) {
      const a = (r / 6) * Math.PI * 2;
      const kn = k.box(0.03, 0.18, 0.04, M.silver, Math.cos(a) * 0.2, Math.sin(a) * 0.2, -0.7 + i * 0.28, 0, chop);
      kn.rotation.z = a - Math.PI / 2;
    }
  k.cyl(0.3, 1.62, chopGlow, 0, 0, 0, "z", chop, 24);
  const plate = k.box(0.6, 0.05, 1.6, M.steel, -5.0, 1.05, 0, 0.01);
  plate.rotation.z = 0.35;
  return {
    root,
    offset: v3(0.3, 0, 0),
    scale: 0.42,
    contact: [10.4, 6.0],
    poses: [
      { pos: v3(8.6, 4.6, 9.6), tgt: v3(0, 1.8, 0) },
      { pos: v3(3.8, 3.0, 7.8), tgt: v3(0.7, 2.0, 0.6) },
      { pos: v3(-2.4, 4.0, 8.0), tgt: v3(-1.8, 2.0, 0.6) },
      { pos: v3(0.6, 8.8, 6.6), tgt: v3(-1.0, 3.2, -0.8) },
      { pos: v3(-8.4, 3.6, 4.6), tgt: v3(-4.2, 1.5, 0) },
    ],
    anchors: [v3(1.45, 5.0, 0), v3(0.4, 2.3, 1.2), v3(-2.0, 2.3, 1.2), v3(-1.3, 4.4, 0), v3(-4.5, 1.7, 0.9)],
    parts,
    update({ time, dt, e, outs }) {
      drum.rotation.z -= dt * (1.5 + e[1] * 10);
      lightUp(drumGlow, e[1] * 0.75);
      lightUp(concaveGlow, e[1] * 0.85);
      walkers.forEach((w, n) => {
        const th = time * (2 + e[2] * 5) + n * 1.2566;
        const b = w.userData.base as THREE.Vector3;
        w.position.set(b.x + Math.cos(th) * 0.06 * (0.3 + e[2]), b.y + Math.sin(th) * 0.06 * (0.3 + e[2]), b.z);
      });
      walkMat.emissiveIntensity = e[2] * 0.7;
      heap.scale.y = 0.02 + e[3] * 0.55;
      lightUp(grainGlow, e[3], 0.6);
      aug.rotation.y = -outs[3] * (Math.PI / 2);
      reel.rotation.z -= dt * 1.2;
      chop.rotation.z -= dt * (3 + e[4] * 14);
      lightUp(chopGlow, e[4] * 0.75);
      spinWheels(k.wheels, dt);
    },
  };
}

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

/** loads the Blender models; nothing is added once the explorer is gone */
function models() {
  let gone = false;
  const lenses: THREE.MeshStandardMaterial[] = [];
  return {
    lenses,
    load(url: string, use: (part: (n: string) => THREE.Object3D, scene: THREE.Group) => void) {
      new GLTFLoader().load(url, ({ scene }) => {
        scene.traverse((x) => {
          const mesh = x as THREE.Mesh;
          if (!mesh.isMesh) return;
          const mat = mesh.material as THREE.MeshStandardMaterial;
          if (gone) {
            mesh.geometry.dispose();
            mat.dispose();
            return;
          }
          mesh.castShadow = mesh.receiveShadow = true;
          mat.envMapIntensity = 0.85;
          if (mat.name === "CP_concrete") mat.color.setScalar(0.42); // weathered, so the zinc stays the brightest thing
          for (const tex of [mat.map, mat.roughnessMap]) if (tex) tex.anisotropy = 8;
          if (mat.name === "CP_art") mat.color.setScalar(0.5); // keeps the pale control face behind the white copy
          if (mat.name === "CP_lens") lenses.push(mat);
        });
        if (!gone) use((n) => scene.getObjectByName(n)!, scene);
      });
    },
    blink(time: number) {
      for (const l of lenses) l.emissiveIntensity = 0.6 + 0.6 * Math.max(0, Math.sin(time * 4));
    },
    stop() {
      gone = true;
    },
  };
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
};

import type { L } from "@/lib/i18n";

/*
 * Product catalogue. Shaped so it can move into a headless CMS (Sanity) later
 * without changing the components: every document has a slug, bilingual fields and media paths.
 *
 * Specs marked as coming from CLAAS were taken from the CLAAS 2024 product portfolio and
 * DOMINATOR 260 flyer in the Ghargrow media library. Values are "approximate" per CLAAS's own
 * disclaimer. The Western pivots, linear and iControl Standard follow Western's own leaflets; the
 * Arcusin products have no spec sheet in the library yet, so they show features only. TODO(client): confirm local specification of each machine sold in Libya.
 */

const m = (p: string) => `/media/${p}`;

export type BrandId = "claas" | "western" | "arcusin" | "ghargrow";
export type Brand = { id: BrandId; name: string; logo?: string; role: L; blurb: L };

export const brands: Record<BrandId, Brand> = {
  claas: {
    id: "claas",
    name: "CLAAS",
    logo: m("logo/claas.png"),
    role: { en: "Authorized distributor in Libya", ar: "الموزع المعتمد في ليبيا" },
    blurb: {
      en: "German engineering for tractors, combines, mowers, swathers and balers.",
      ar: "هندسة ألمانية للجرارات والحصادات والمحشات والمجمّعات والمكابس.",
    },
  },
  western: {
    id: "western",
    name: "Western",
    logo: m("logo/western.png"),
    role: { en: "Authorized distributor in Libya", ar: "الموزع المعتمد في ليبيا" },
    blurb: {
      en: "Centre, linear and small-field pivots with iControl panels and remote management.",
      ar: "أنظمة ري محورية وخطية وللحقول الصغيرة مع لوحات iControl والتحكم عن بُعد.",
    },
  },
  arcusin: {
    id: "arcusin",
    name: "Arcusin",
    logo: m("logo/arcusin.png"),
    role: { en: "Bale handling partner", ar: "شريك معدات مناولة البالات" },
    blurb: {
      en: "Bale collecting and stacking equipment that clears fields faster.",
      ar: "معدات جمع ورصّ البالات لتفريغ الحقول بسرعة أكبر.",
    },
  },
  ghargrow: {
    id: "ghargrow",
    name: "Ghargrow",
    logo: m("logo/mark.png"),
    role: { en: "Ghargrow supply", ar: "توريد غرغار" },
    blurb: { en: "Seeds and fertilizers selected for Libyan farms.", ar: "بذور وأسمدة مختارة للمزارع الليبية." },
  },
};

export type CategorySlug = "tractors-machinery" | "irrigation" | "bale-handling" | "seeds-fertilizers";

export type Category = {
  slug: CategorySlug;
  num: string;
  title: L;
  short: L;
  intro: L;
  image: string;
  /** square photo from the original ghargrow.com, used on cards */
  card?: string;
  video?: string;
  brand: BrandId;
  feature?: "attachment-swap" | "pivot-simulator" | "bale-flow";
};

export const categories: Category[] = [
  {
    slug: "tractors-machinery",
    num: "01",
    title: { en: "Tractors & Machinery", ar: "الجرارات والمعدات" },
    short: { en: "Tractors & harvest", ar: "الجرارات والحصاد" },
    intro: {
      en: "CLAAS tractors, combines, mowers, swathers and balers — the full chain from soil to bale, backed by Ghargrow service.",
      ar: "جرارات وحصادات ومحشات ومجمّعات ومكابس CLAAS — السلسلة الكاملة من التربة إلى البالة، مع خدمة غرغار.",
    },
    image: m("img/axion-road.webp"),
    card: m("img/og-c-tractors.webp"),
    video: m("video/axion-field.mp4"),
    brand: "claas",
    feature: "attachment-swap",
  },
  {
    slug: "irrigation",
    num: "02",
    title: { en: "Irrigation Pivots", ar: "أنظمة الري المحوري" },
    short: { en: "Irrigation", ar: "الري" },
    intro: {
      en: "Western centre, linear and small-field pivots that turn desert into green circles — designed, installed and maintained by our engineers.",
      ar: "أنظمة Western المحورية والخطية وللحقول الصغيرة التي تحوّل الصحراء إلى دوائر خضراء — تصميم وتركيب وصيانة بأيدي مهندسينا.",
    },
    image: m("img/pivot-sunrise.webp"),
    card: m("img/og-c-irrigation.webp"),
    video: m("video/pivot-sunset.mp4"),
    brand: "western",
    feature: "pivot-simulator",
  },
  {
    slug: "bale-handling",
    num: "03",
    title: { en: "Bale Handling", ar: "مناولة البالات" },
    short: { en: "Bale handling", ar: "البالات" },
    intro: {
      en: "Arcusin collectors and stackers that pick, pack and stack bales so your field is clear before the next cut.",
      ar: "جامعات ورافعات Arcusin التي تلتقط البالات وتحزمها وترصّها ليصبح الحقل جاهزاً قبل الحشّة التالية.",
    },
    image: m("img/bale-stack.webp"),
    card: m("img/og-c-bale-handling.webp"),
    brand: "arcusin",
    feature: "bale-flow",
  },
  {
    slug: "seeds-fertilizers",
    num: "04",
    title: { en: "Seeds & Fertilizers", ar: "البذور والأسمدة" },
    short: { en: "Seeds & inputs", ar: "البذور والأسمدة" },
    intro: {
      en: "High-yield alfalfa seed and soil-improving fertilizers to get the most from every irrigated hectare.",
      ar: "بذور برسيم عالية الإنتاجية وأسمدة محسّنة للتربة لتحقيق أقصى استفادة من كل هكتار مروي.",
    },
    image: m("img/seeds-alfalfa.webp"),
    card: m("img/og-c-seeds.webp"),
    brand: "ghargrow",
  },
];

export type Spec = { label: L; value: string | L };
export type Highlight = { key: string; title: L; body: L; image: string };
export type Hotspot = { x: number; y: number; title: L; body: L };

export type Product = {
  slug: string;
  category: CategorySlug;
  brand: BrandId;
  name: string; // model name, same in both languages
  type: L;
  summary: L;
  image: string;
  /** square product photo from the original ghargrow.com, used on cards */
  card?: string;
  cutout?: string;
  gallery: string[];
  video?: string;
  sequence?: { name: string; frames: number };
  flagship?: boolean;
  keySpec?: L;
  specs: Spec[];
  highlights?: Highlight[];
  hotspots?: Hotspot[];
  specsSource?: L;
  /** richer product story (CropTab-style page): big figures, a statement, feature chapters with photos */
  stats?: { value: string; label: L; note?: L; icon?: "wide" | "drop" | "globe" | "tower" | "target" | "dial" | "shield" | "plus" }[];
  statement?: L;
  statementBody?: L[];
  features?: { key: string; title: L; body: L; points?: L[]; image: string }[];
  /** work it does, shown as photo cards with a figure badge */
  apps?: { title: L; stat: string; body: L; image: string }[];
  faq?: { q: L; a: L }[];
  /** story page photos: a wide landscape for the closing banner, a photo beside the spec list */
  storyPhotos?: { hero?: string; wide: string; specs: string; statement: string };
  /** line drawing shown beside the "difference" title */
  lineart?: string;
  /** per-machine story copy; the AXION wording is the fallback */
  story?: { tagline: L; diffSub: L; heading: { en: string[]; ar: string[] }; builtTitle?: L; builtSub: L; closeTitle?: L; closeSub: L; noun: L };
};

const claas = (path: string) => `https://www.claas.com/caas/v1/media/${path}`;

export const products: Product[] = [
  /* ───────────── CLAAS ───────────── */
  {
    slug: "claas-axion-820",
    category: "tractors-machinery",
    brand: "claas",
    name: "AXION 820",
    type: { en: "Tractor", ar: "جرار" },
    summary: {
      en: "Packed with power. Up to 197 hp, 35 hp of extra boost when the work gets heavy and a 10-tonne rear lift, with an engine that keeps fuel use low whatever the job.",
      ar: "قوة كاملة في جرار واحد. حتى 197 حصاناً، و35 حصاناً إضافية عند الأحمال الثقيلة، ورافعة خلفية بقدرة 10 أطنان، ومحرك يُبقي استهلاك الوقود منخفضاً مهما كانت المهمة.",
    },
    image: m("img/axion-road.webp"),
    card: m("img/og-p-axion-820.webp"),
    cutout: m("cutout/axion.webp"),
    gallery: [
      claas("753330/data/0f17024ecd84014743e970c684f6f236/335450.jpg"),
      claas("751482/data/2822aa674c87a4fc9edc4ebd4c1b7073/335897.jpg"),
      claas("753124/data/0fcf43a138818811cf9a961d1ebf6708/335042.jpg"),
      claas("753112/data/40e9f703257d25a17312e6454617b9db/334988.jpg"),
    ],
    video: m("video/axion-field.mp4"),
    sequence: { name: "axion", frames: 67 },
    flagship: true,
    keySpec: { en: "197 hp max · HEXASHIFT 24/24", ar: "197 حصاناً كحد أقصى · HEXASHIFT 24/24" },
    stats: [
      {
        value: "197 hp",
        label: { en: "of maximum output", ar: "أقصى قدرة" },
        note: { en: "Rated 189 hp to ECE R 120, from a 6.8 l six-cylinder engine.", ar: "قدرة مقننة 189 حصاناً وفق ECE R 120، من محرك سداسي سعة 6.8 لتر." },
      },
      {
        value: "+35 hp",
        label: { en: "of boost on demand", ar: "قوة إضافية عند الحاجة" },
        note: { en: "CLAAS POWER MANAGEMENT releases it in six steps, only when the work needs it.", ar: "يطلقها نظام CLAAS POWER MANAGEMENT على ست مراحل، فقط عندما يحتاجها العمل." },
      },
      {
        value: "10 t",
        label: { en: "of rear lift capacity", ar: "قدرة رفع خلفية" },
        note: { en: "The lifting power of a 300 hp tractor, with up to 5.4 t at the front.", ar: "قدرة رفع جرار بقوة 300 حصان، وحتى 5.4 طن في الأمام." },
      },
    ],
    statement: {
      en: "The lifting power of a 300 hp tractor in a compact, long-wheelbase body, and the only tractor in its class with a fully suspended cab.",
      ar: "قدرة رفع جرار بقوة 300 حصان في هيكل مدمج بقاعدة عجلات طويلة، والجرار الوحيد في فئته بكابينة معلّقة بالكامل.",
    },
    statementBody: [
      {
        en: "A long 2.98 m wheelbase gives stability, traction and a high lifting power, while the short overall length keeps it easy to turn and to hitch. With front ballast, weight sits 50/50 front and rear.",
        ar: "قاعدة عجلات طويلة بطول 2.98 م تمنح الثبات وقوة الجر وقدرة رفع عالية، بينما يبقيه الطول الإجمالي القصير سهل الدوران والربط. ومع الأثقال الأمامية يتوزع الوزن بالتساوي 50/50.",
      },
      {
        en: "Powerful, frugal and comfortable, from the first pass of the season to the last load on the road.",
        ar: "قوي واقتصادي ومريح، من أول عملية في الموسم حتى آخر حمولة على الطريق.",
      },
    ],
    features: [
      {
        key: "engine",
        title: { en: "Plenty of power under the hood", ar: "قوة وفيرة تحت الغطاء" },
        body: {
          en: "A 6.8-litre six-cylinder DPS engine with a variable-geometry turbo gives high torque even at low revs, so there is no turbo lag. When the job gets heavier, CLAAS POWER MANAGEMENT releases up to 35 hp of extra power in six steps, never more than the work needs.",
          ar: "محرك DPS سداسي الأسطوانات سعة 6.8 لتر مع شاحن توربيني متغيّر الهندسة يمنح عزماً عالياً حتى عند السرعات المنخفضة، دون تأخر في الاستجابة. وعند ازدياد الحمل، يطلق نظام CLAAS POWER MANAGEMENT حتى 35 حصاناً إضافية على ست مراحل، دون أن يتجاوز ما يحتاجه العمل.",
        },
        points: [
          { en: "Up to 40% torque rise", ar: "زيادة في العزم حتى 40%" },
          { en: "Boost from 6 km/h in tillage, PTO, transport and baling", ar: "قوة إضافية من 6 كم/س في الحراثة وعمود الإدارة والنقل والكبس" },
          { en: "500-hour oil-change interval", ar: "تغيير الزيت كل 500 ساعة" },
        ],
        image: claas("669644/data/38a72f9d27cc4dc4c0995b8af0910ce9/axion-800-engine-image-01.jpg"),
      },
      {
        key: "transmission",
        title: { en: "HEXASHIFT at your fingertips", ar: "HEXASHIFT بين أصابعك" },
        body: {
          en: "Six powershift speeds across four ranges, all shifted with your fingertips on the DRIVESTICK, or fully automatic with HEXACTIV. No clutch when changing range, and the engine turns slower at top road speed to save fuel.",
          ar: "ست سرعات تبديل تحت الحمل عبر أربع مجموعات، تُبدَّل بأطراف الأصابع عبر DRIVESTICK أو تلقائياً بالكامل مع HEXACTIV. لا حاجة للقابض عند تغيير المجموعة، ويدور المحرك أبطأ عند السرعة القصوى على الطريق لتوفير الوقود.",
        },
        points: [
          { en: "24/24 gears with REVERSHIFT shuttle", ar: "24/24 سرعة مع عاكس الحركة REVERSHIFT" },
          { en: "40 or 50 km/h at reduced engine speed", ar: "40 أو 50 كم/س بسرعة محرك منخفضة" },
          { en: "Optional creep gears down to 400 m/h", ar: "سرعات زحف اختيارية حتى 400 م/س" },
        ],
        image: claas("669730/data/3b039fd84398691b8277f2d8bfd11acf/hexashift-image-01.jpg"),
      },
      {
        key: "linkage",
        title: { en: "The lifting power of a 300 hp tractor", ar: "قدرة رفع جرار بقوة 300 حصان" },
        body: {
          en: "The rear linkage lifts up to 10 tonnes, with draught, position and wheel-slip control. A fully integrated front linkage with front PTO comes from the factory, so heavy front implements and the CLAAS front loader fit without retrofitting.",
          ar: "ترفع الوصلة الخلفية حتى 10 أطنان، مع تحكم بالسحب والموضع وانزلاق العجلات. وتأتي وصلة أمامية مدمجة بالكامل مع عمود إدارة أمامي من المصنع، لتركيب المعدات الأمامية الثقيلة والمحمّل الأمامي من CLAAS دون تعديلات.",
        },
        points: [
          { en: "Front linkage: 3.3 t or 5.4 t", ar: "الوصلة الأمامية: 3.3 أو 5.4 طن" },
          { en: "Long 2.98 m wheelbase for stability and traction", ar: "قاعدة عجلات طويلة 2.98 م للثبات وقوة الجر" },
          { en: "Up to 900 kg factory front ballast", ar: "أثقال أمامية من المصنع حتى 900 كغ" },
        ],
        image: claas("669622/data/6114f2235e96f433b3869bb5b62a5fb1/flp-image-01.jpg"),
      },
      {
        key: "hydraulics",
        title: { en: "The right connection for every implement", ar: "الوصلة المناسبة لكل معدة" },
        body: {
          en: "Load-sensing hydraulics deliver 110 l/min, or 150 l/min for oil-hungry implements, through up to six spool valves. PTO speeds of 540 and 1000 rpm come as standard, with automatic engage and disengage linked to the rear linkage height.",
          ar: "نظام هيدروليك حساس للحمل بتدفق 110 لتر/دقيقة، أو 150 لتر/دقيقة للمعدات كثيرة الاستهلاك، عبر حتى ست صمامات تحكم. سرعات عمود الإدارة 540 و1000 دورة/دقيقة قياسية، مع تشغيل وإيقاف تلقائي مرتبط بارتفاع الوصلة الخلفية.",
        },
        points: [
          { en: "540 ECO and front 1000 rpm PTO available", ar: "عمود إدارة 540 ECO وأمامي 1000 دورة متاح" },
          { en: "Power Beyond connections at the rear", ar: "وصلات Power Beyond في الخلف" },
          { en: "ISOBUS ready, front and rear", ar: "جاهز لـ ISOBUS في الأمام والخلف" },
        ],
        image: claas("669712/data/796e2425ed586cdc17fc0520c9e64d04/pto-image-01.jpg"),
      },
      {
        key: "cab",
        title: { en: "Nothing can shake the driver", ar: "لا شيء يهزّ السائق" },
        body: {
          en: "The only tractor in its class with a 4-point fully suspended cab, plus a sprung front axle and air-suspended seat. The multifunction armrest puts the DRIVESTICK and linkage controls under one hand, and up to 14 work lights turn night into day.",
          ar: "الجرار الوحيد في فئته بكابينة معلّقة على أربع نقاط، مع محور أمامي مرن ومقعد بتعليق هوائي. يضع مسند الذراع متعدد الوظائف عصا DRIVESTICK وأدوات الوصلة تحت يد واحدة، وحتى 14 مصباح عمل تحوّل الليل إلى نهار.",
        },
        points: [
          { en: "7-inch colour CIS display", ar: "شاشة CIS ملونة 7 بوصات" },
          { en: "GPS PILOT automatic steering", ar: "توجيه آلي GPS PILOT" },
          { en: "Up to 7% savings with parallel guidance", ar: "توفير حتى 7% مع التوجيه المتوازي" },
        ],
        image: claas("669684/data/b35a41bf06ed9c9c488105ff423a0167/cabine-image-01.jpg"),
      },
      {
        key: "maintenance",
        title: { en: "Shorter service, longer intervals", ar: "صيانة أقصر وفترات أطول" },
        body: {
          en: "A one-piece bonnet opens up every service point. Oil checks, air filters, radiators and fuel filters are all within easy reach, and our workshops in Benghazi, Sabha and Jalu keep genuine parts in stock.",
          ar: "غطاء محرك من قطعة واحدة يكشف كل نقاط الصيانة. فحص الزيت وفلاتر الهواء والمبردات وفلتر الوقود جميعها في متناول اليد، وتحتفظ ورشنا في بنغازي وسبها وجالو بقطع الغيار الأصلية.",
        },
        image: claas("669708/data/2e2f271d0a053b62230284fe8cefd17f/maintenance-image-01.jpg"),
      },
    ],
    specs: [
      { label: { en: "Engine", ar: "المحرك" }, value: { en: "DPS 6-cylinder, 6.8 l, Stage IIIA", ar: "DPS سداسي الأسطوانات، 6.8 لتر، Stage IIIA" } },
      { label: { en: "Rated / max output (ECE R 120)", ar: "القدرة المقننة / القصوى (ECE R 120)" }, value: "189 / 197 hp" },
      { label: { en: "CPM boost", ar: "القوة الإضافية CPM" }, value: { en: "Up to +35 hp", ar: "حتى +35 حصاناً" } },
      { label: { en: "Transmission", ar: "ناقل الحركة" }, value: "HEXASHIFT 24/24 + REVERSHIFT" },
      { label: { en: "Top speed", ar: "السرعة القصوى" }, value: { en: "40 or 50 km/h", ar: "40 أو 50 كم/س" } },
      { label: { en: "Hydraulics", ar: "الهيدروليك" }, value: { en: "110 l/min (150 l/min optional)", ar: "110 لتر/د (150 لتر/د اختياري)" } },
      { label: { en: "Rear lift capacity", ar: "قدرة الرفع الخلفية" }, value: { en: "10 t", ar: "10 طن" } },
      { label: { en: "Front lift capacity", ar: "قدرة الرفع الأمامية" }, value: { en: "3.3 or 5.4 t", ar: "3.3 أو 5.4 طن" } },
      { label: { en: "PTO", ar: "عمود الإدارة" }, value: { en: "540/1000 rpm, front 1000 rpm", ar: "540/1000 دورة، أمامي 1000 دورة" } },
      { label: { en: "Wheelbase", ar: "قاعدة العجلات" }, value: "2.98 m" },
      { label: { en: "Weight-to-power", ar: "نسبة الوزن إلى القدرة" }, value: "33 kg/hp" },
      { label: { en: "Cab", ar: "الكابينة" }, value: { en: "4-point suspended", ar: "معلّقة على 4 نقاط" } },
    ],
    hotspots: [
      { x: 62, y: 28, title: { en: "Cab", ar: "الكابينة" }, body: { en: "4-point suspended, 7-inch CIS display, up to 14 work lights.", ar: "معلّقة على 4 نقاط، شاشة CIS بحجم 7 بوصات، حتى 14 مصباح عمل." } },
      { x: 24, y: 55, title: { en: "Engine", ar: "المحرك" }, body: { en: "6.8 l six-cylinder, up to 197 hp plus 35 hp CPM boost.", ar: "6.8 لتر سداسي الأسطوانات، حتى 197 حصاناً مع 35 حصاناً إضافية." } },
      { x: 75, y: 72, title: { en: "Rear linkage", ar: "الوصلة الخلفية" }, body: { en: "Lifts up to 10 tonnes, with draught and slip control.", ar: "ترفع حتى 10 أطنان، مع تحكم بالسحب والانزلاق." } },
    ],
    storyPhotos: {
      hero: claas("375114/data/c8317ead8171b65a60ee08de7df5a6d8/334830.jpg"),
      wide: claas("753124/data/0fcf43a138818811cf9a961d1ebf6708/335042.jpg"),
      specs: claas("753112/data/40e9f703257d25a17312e6454617b9db/334988.jpg"),
      statement: claas("753330/data/0f17024ecd84014743e970c684f6f236/335450.jpg"),
    },
    apps: [
      {
        title: { en: "Tillage", ar: "الحراثة" },
        stat: "+35 hp",
        body: { en: "Boost from 6 km/h when the cultivator digs in.", ar: "قوة إضافية من 6 كم/س عندما تتعمق آلة الحراثة." },
        image: claas("753082/data/be702a966b448b1e218a9f1ab962f856/334906.jpg"),
      },
      {
        title: { en: "Drilling", ar: "البذر" },
        stat: "1000 rpm",
        body: { en: "Front and rear PTO for heavy seed drills.", ar: "عمود إدارة أمامي وخلفي للبذارات الثقيلة." },
        image: claas("753022/data/bf235204da78720a12d1b6fc4673973b/334720.jpg"),
      },
      {
        title: { en: "Baling", ar: "الكبس" },
        stat: "150 l/min",
        body: { en: "Hydraulic flow for large square balers.", ar: "تدفق هيدروليكي لمكابس البالات الكبيرة." },
        image: claas("751482/data/2822aa674c87a4fc9edc4ebd4c1b7073/335897.jpg"),
      },
      {
        title: { en: "Transport", ar: "النقل" },
        stat: "50 km/h",
        body: { en: "Reduced engine speed, to save fuel.", ar: "سرعة محرك منخفضة لتوفير الوقود." },
        image: claas("752160/data/d2964b96271f92486f584e41b54d7173/337115.jpg"),
      },
    ],
    faq: [
      {
        q: { en: "What is the difference between the AXION 820 and 850?", ar: "ما الفرق بين AXION 820 و850؟" },
        a: {
          en: "Both share the 6.8 l engine and HEXASHIFT transmission. The 820 gives up to 197 hp with a 35 hp boost; the 850 goes up to 238 hp with a 30 hp boost. We'll help you choose the right one for your acreage.",
          ar: "يشترك الطرازان في محرك 6.8 لتر وناقل HEXASHIFT. يقدم 820 حتى 197 حصاناً مع 35 حصاناً إضافية، ويصل 850 إلى 238 حصاناً مع 30 حصاناً إضافية. سنساعدك على اختيار الأنسب لمساحة أرضك.",
        },
      },
      {
        q: { en: "Can it work in Libyan heat and sand?", ar: "هل يعمل في حرارة ليبيا ورمالها؟" },
        a: {
          en: "Yes. Easy access to the air filter and radiators makes daily cleaning quick, and our technicians set the machine up for local conditions at delivery.",
          ar: "نعم. سهولة الوصول إلى فلتر الهواء والمبردات تجعل التنظيف اليومي سريعاً، ويهيّئ فنيونا الآلة للظروف المحلية عند التسليم.",
        },
      },
      {
        q: { en: "Do you offer training and service?", ar: "هل تقدمون التدريب والصيانة؟" },
        a: {
          en: "Every AXION comes with operator training at handover, scheduled maintenance and genuine CLAAS parts from our branches in Benghazi, Sabha and Jalu.",
          ar: "يأتي كل AXION مع تدريب المشغلين عند التسليم وصيانة دورية وقطع غيار CLAAS أصلية من فروعنا في بنغازي وسبها وجالو.",
        },
      },
      {
        q: { en: "Which implements can it run?", ar: "ما المعدات التي يمكنه تشغيلها؟" },
        a: {
          en: "Ploughs, cultivators, seed drills, mowers, rakes, balers and trailers. ISOBUS sockets front and rear let compatible implements be controlled from the cab.",
          ar: "المحاريث والمحاريث القرصية والبذارات والمحشات والمكابس والمقطورات. ومقابس ISOBUS في الأمام والخلف تتيح التحكم بالمعدات المتوافقة من الكابينة.",
        },
      },
    ],
    specsSource: {
      en: "Source: CLAAS AXION 850/820 product page (UAE). Figures to ECE R 120; local specification may vary.",
      ar: "المصدر: صفحة منتج CLAAS AXION 850/820 (الإمارات). القيم وفق ECE R 120، وقد تختلف المواصفات المحلية.",
    },
  },
  {
    slug: "claas-disco-9300",
    category: "tractors-machinery",
    brand: "claas",
    name: "DISCO 9300 - 3600",
    type: { en: "Butterfly mower combination", ar: "محشة مزدوجة (فراشة)" },
    summary: {
      en: "Over nine metres of clean cut with a front mower, made for large alfalfa areas under pivots.",
      ar: "أكثر من تسعة أمتار من القص النظيف مع محشة أمامية، مصممة لمساحات البرسيم الكبيرة تحت أنظمة الري المحوري.",
    },
    image: m("img/disco-field.webp"),
    card: m("img/og-p-disco.webp"),
    gallery: [m("img/disco-field.webp"), m("img/m/disco-00.webp"), m("img/m/disco-07.webp"), m("img/m/disco-14.webp")],
    video: m("video/disco.mp4"),
    keySpec: { en: "9.10 / 8.90 m working width", ar: "عرض عمل 9.10 / 8.90 م" },
    lineart: "/images/disco-lineart.webp",
    story: {
      tagline: { en: "Cut wide. Cut clean.", ar: "قصّ عريض ونظيف." },
      diffSub: { en: "A large-scale butterfly mower that follows every contour and saves fuel doing it. Official CLAAS figures.", ar: "محشة فراشة للمساحات الكبيرة تتبع كل تضاريس الأرض وتوفر الوقود. بأرقام CLAAS الرسمية." },
      heading: { en: ["One mower,", "six reasons", "it earns", "its keep"], ar: ["محشة واحدة،", "ستة أسباب", "تجعلها", "تستحق مكانها"] },
      builtSub: { en: "Alfalfa and grass, under pivots and across open fields. A wide cut clears large circles fast, the units float over uneven ground, and the crop is laid in swaths ready for the baler.", ar: "البرسيم والأعشاب، تحت أنظمة الري المحوري وفي الحقول المفتوحة. قص عريض يُنهي الدوائر الكبيرة بسرعة، والوحدات تطفو فوق الأرض غير المستوية، والمحصول يوضع في صفوف جاهزة للمكبس." },
      closeSub: { en: "Talk to our team about the DISCO 9300 and 3600 for your fields, with delivery, training and service included.", ar: "تحدث مع فريقنا عن DISCO 9300 و3600 لحقولك، مع التسليم والتدريب والصيانة." },
      noun: { en: "mower.", ar: "محشة واحدة." },
    },
    stats: [
      { value: "9.10 m", label: { en: "working width", ar: "عرض العمل" }, note: { en: "8.90 to 9.10 m depending on version.", ar: "من 8.90 إلى 9.10 م حسب الطراز." } },
      { value: "2 × 8", label: { en: "discs", ar: "أقراص" }, note: { en: "Eight discs in each MAX CUT cutter bar.", ar: "ثمانية أقراص في كل قضيب قطع MAX CUT." } },
      { value: "22%", label: { en: "less fuel", ar: "وقود أقل" }, note: { en: "With the economy PTO at 850 rpm.", ar: "مع عمود الإدارة الاقتصادي على 850 دورة/دقيقة." } },
    ],
    statement: {
      en: "Over nine metres of clean, even cut, with each unit following the ground on its own.",
      ar: "أكثر من تسعة أمتار من القص النظيف والمتساوي، وكل وحدة تتبع سطح الأرض بمفردها.",
    },
    statementBody: [
      { en: "Hydropneumatic ACTIVE FLOAT and mechanical SAFETY LINK collision protection keep the cutter bars working and protected on uneven fields.", ar: "تعليق ACTIVE FLOAT الهيدروليكي الهوائي وحماية SAFETY LINK الميكانيكية من الاصطدام يبقيان قضبان القطع تعمل بأمان في الحقول غير المستوية." },
      { en: "Choose tine or roller conditioning, and group swaths with belts for the baler or forage harvester.", ar: "اختر التكييف بالأصابع أو البكرات، واجمع الصفوف بالسيور للمكبس أو حصادة الأعلاف." },
    ],
    features: [
      { key: "maxcut", title: { en: "MAX CUT cutter bar", ar: "قضيب القطع MAX CUT" }, body: { en: "A wave-shaped base plate in Hardox steel, bolted for strength and permanently lubricated. Clean cuts with less maintenance.", ar: "قاعدة موجية الشكل من فولاذ Hardox، مثبتة بالبراغي للمتانة ومشحّمة مدى الحياة. قص نظيف بصيانة أقل." }, image: m("img/m/disco-02.webp") },
      { key: "float", title: { en: "ACTIVE FLOAT", ar: "ACTIVE FLOAT" }, body: { en: "Hydropneumatic suspension keeps ground pressure even across the bar. Adjust it from the cab, on the move.", ar: "تعليق هيدروليكي هوائي يحافظ على ضغط متساوٍ على الأرض، مع ضبطه من الكابينة أثناء الحركة." }, image: m("img/m/disco-03.webp") },
      { key: "economy", title: { en: "Economy PTO", ar: "عمود إدارة اقتصادي" }, body: { en: "Run the PTO at 850 rpm and save up to 22% fuel, proven in trials.", ar: "شغّل عمود الإدارة على 850 دورة/دقيقة ووفّر حتى 22% من الوقود، كما أثبتت التجارب." }, image: m("img/m/disco-04.webp") },
      { key: "safety", title: { en: "SAFETY LINK", ar: "SAFETY LINK" }, body: { en: "Mechanical collision protection lets a unit swing back when it hits an obstacle, then return to work.", ar: "حماية ميكانيكية من الاصطدام تسمح للوحدة بالارتداد للخلف عند الاصطدام بعائق ثم العودة للعمل." }, image: m("img/m/disco-19.webp") },
      { key: "conditioner", title: { en: "Conditioning", ar: "التكييف" }, body: { en: "Tine or roller conditioners crack the stems so the crop dries faster and more evenly.", ar: "مكيّفات بالأصابع أو البكرات تكسر السيقان ليجف المحصول أسرع وبتساوٍ أكبر." }, image: m("img/m/disco-06.webp") },
      { key: "swath", title: { en: "Swath grouping", ar: "تجميع الصفوف" }, body: { en: "Belts, with BELT BOOST, group both units into one swath, ready for the baler.", ar: "سيور مع BELT BOOST تجمع ناتج الوحدتين في صف واحد جاهز للمكبس." }, image: m("img/m/disco-25.webp") },
    ],
    apps: [
      { title: { en: "Alfalfa under pivots", ar: "البرسيم تحت الري المحوري" }, stat: "9.10 m", body: { en: "Large circles, cut fast.", ar: "دوائر كبيرة تُحَش بسرعة." }, image: m("img/m/disco-00.webp") },
      { title: { en: "Open grassland", ar: "المراعي المفتوحة" }, stat: "2 × 8", body: { en: "Wide, even cutting.", ar: "قص عريض ومتساوٍ." }, image: m("img/m/disco-14.webp") },
      { title: { en: "Swath grouping", ar: "تجميع الصفوف" }, stat: "BELT BOOST", body: { en: "One swath for the baler.", ar: "صف واحد للمكبس." }, image: m("img/m/disco-16.webp") },
      { title: { en: "Uneven ground", ar: "الأرض غير المستوية" }, stat: "ACTIVE FLOAT", body: { en: "Units follow every contour.", ar: "وحدات تتبع كل التضاريس." }, image: m("img/m/disco-24.webp") },
    ],
    faq: [
      { q: { en: "Which tractor does it need?", ar: "ما الجرار الذي تحتاجه؟" }, a: { en: "The DISCO 9300 is a rear butterfly mower, paired with the DISCO 3600 front mower on a large tractor. Our team will match it to your tractor.", ar: "DISCO 9300 محشة فراشة خلفية تُستخدم مع محشة DISCO 3600 الأمامية على جرار كبير، وسيطابقها فريقنا مع جرارك." } },
      { q: { en: "Tine or roller conditioner?", ar: "مكيّف بالأصابع أم بالبكرات؟" }, a: { en: "Tines suit grass; rollers are gentler on leafy crops such as alfalfa. We'll advise on the right version for your crop.", ar: "الأصابع تناسب الأعشاب، والبكرات ألطف على المحاصيل الورقية كالبرسيم. سننصحك بالطراز المناسب لمحصولك." } },
      { q: { en: "Do you stock wear parts?", ar: "هل توفرون قطع الغيار الاستهلاكية؟" }, a: { en: "Yes. Knives, discs and conditioner parts are stocked at our branches in Benghazi, Sabha and Jalu.", ar: "نعم. السكاكين والأقراص وقطع المكيّف متوفرة في فروعنا في بنغازي وسبها وجالو." } },
    ],
    storyPhotos: { hero: m("img/m/disco-00.webp"), wide: m("img/m/disco-10.webp"), specs: m("img/m/disco-01.webp"), statement: m("img/m/disco-07.webp") },
    specs: [
      { label: { en: "DISCO 9300, rear", ar: "DISCO 9300 الخلفية" }, value: { en: "8.90 – 9.10 m, 2 × 8 discs", ar: "8.90 – 9.10 م، 2 × 8 أقراص" } },
      { label: { en: "DISCO 3600, front", ar: "DISCO 3600 الأمامية" }, value: { en: "3.40 m, 8 discs", ar: "3.40 م، 8 أقراص" } },
      { label: { en: "Cutter bar", ar: "قضيب القطع" }, value: { en: "MAX CUT, Hardox, permanently lubricated", ar: "MAX CUT، فولاذ Hardox، مشحّم مدى الحياة" } },
      { label: { en: "Suspension", ar: "التعليق" }, value: { en: "ACTIVE FLOAT, hydropneumatic", ar: "ACTIVE FLOAT، هيدروليكي هوائي" } },
      { label: { en: "Collision protection", ar: "الحماية من الاصطدام" }, value: { en: "SAFETY LINK, mechanical", ar: "SAFETY LINK، ميكانيكية" } },
      { label: { en: "Conditioning", ar: "التكييف" }, value: { en: "Tine or roller", ar: "بالأصابع أو البكرات" } },
      { label: { en: "Swath grouping", ar: "تجميع الصفوف" }, value: { en: "Belts, BELT BOOST", ar: "سيور، BELT BOOST" } },
      { label: { en: "Economy PTO", ar: "عمود إدارة اقتصادي" }, value: "850 rpm" },
      { label: { en: "Versions", ar: "الطرازات" }, value: "TREND · C / RC COMFORT · C AUTO SWATHER" },
    ],
    specsSource: { en: "Source: CLAAS DISCO large-scale mowers product page (UAE). Figures are approximate.", ar: "المصدر: صفحة محشات CLAAS DISCO للمساحات الكبيرة (الإمارات). القيم تقريبية." },
  },
  {
    slug: "claas-markant-650",
    category: "tractors-machinery",
    brand: "claas",
    name: "MARKANT 650",
    type: { en: "Small square baler", ar: "مكبس بالات صغيرة" },
    summary: {
      en: "Our most-seen machine in Libyan alfalfa fields: dependable small square bales, easy to handle and sell.",
      ar: "الأكثر انتشاراً في حقول البرسيم الليبية: بالات مربعة صغيرة موثوقة وسهلة المناولة والبيع.",
    },
    image: m("img/markant-side.webp"),
    card: m("img/og-p-markant-650.webp"),
    gallery: [m("img/markant-side.webp"), m("img/markant-close.webp"), m("img/baler-pivot.webp"), m("img/aerial-baler.webp")],
    keySpec: { en: "1.85 m pick-up · 93 strokes/min", ar: "التقاط 1.85 م · 93 ضربة/دقيقة" },
    lineart: "/images/markant-lineart.webp",
    story: {
      tagline: { en: "Bales that sell.", ar: "بالات تُباع." },
      diffSub: { en: "The small square baler Libyan alfalfa growers know: easy to run, easy to sell, easy to keep going.", ar: "مكبس البالات الصغيرة الذي يعرفه مزارعو البرسيم في ليبيا: سهل التشغيل والبيع والصيانة." },
      heading: { en: ["One baler,", "five reasons", "it earns", "its keep"], ar: ["مكبس واحد،", "خمسة أسباب", "تجعله", "يستحق مكانه"] },
      builtSub: { en: "Alfalfa and hay, baled small for hand stacking and market. It runs on a mid-size tractor, makes bales buyers want, and keeps a steady output cut after cut, all season.", ar: "البرسيم والدريس في بالات صغيرة للرصّ اليدوي والسوق. يعمل بجرار متوسط، وينتج بالات يريدها المشترون، ويحافظ على إنتاج ثابت حشّة بعد أخرى طوال الموسم." },
      closeSub: { en: "Talk to our team about the MARKANT 650, with delivery, training and parts included.", ar: "تحدث مع فريقنا عن MARKANT 650، مع التسليم والتدريب وقطع الغيار." },
      noun: { en: "baler.", ar: "مكبس واحد." },
    },
    stats: [
      { value: "1.85 m", label: { en: "pick-up", ar: "عرض الالتقاط" }, note: { en: "Strengthened, to gather the whole windrow.", ar: "مقوّى لجمع الصف بالكامل." } },
      { value: "93", label: { en: "ram strokes a minute", ar: "ضربة مكبس في الدقيقة" }, note: { en: "For firm, heavy small bales.", ar: "لبالات صغيرة متماسكة وثقيلة." } },
      { value: "0.4–1.1 m", label: { en: "bale length", ar: "طول البالة" }, note: { en: "Set it for hand stacking or for transport.", ar: "اضبطه للرصّ اليدوي أو للنقل." } },
    ],
    statement: {
      en: "Small square bales, the way the Libyan market wants them: firm, even, and easy to carry.",
      ar: "بالات مربعة صغيرة كما يريدها السوق الليبي: متماسكة ومتساوية وسهلة الحمل.",
    },
    statementBody: [
      { en: "A strengthened pick-up, a new ram geometry and an improved chamber make heavier, firmer bales.", ar: "التقاط مقوّى وهندسة مكبس جديدة وحجرة محسّنة تصنع بالات أثقل وأمتن." },
      { en: "It runs from tractors of around 44 kW, and Ghargrow stocks the parts to keep it baling all season.", ar: "يعمل بجرارات بقدرة نحو 44 كيلوواط، وتوفر غرغار قطع الغيار ليستمر في الكبس طوال الموسم." },
    ],
    features: [
      { key: "pickup", title: { en: "Strengthened pick-up", ar: "التقاط مقوّى" }, body: { en: "A 1.85 m pick-up gathers the whole windrow and feeds it sideways into the chamber.", ar: "التقاط بعرض 1.85 م يجمع الصف بالكامل ويغذيه جانبياً إلى الحجرة." }, image: m("img/markant-close.webp") },
      { key: "ram", title: { en: "New ram geometry", ar: "هندسة مكبس جديدة" }, body: { en: "93 strokes a minute and an improved chamber pack heavier, firmer bales.", ar: "93 ضربة في الدقيقة وحجرة محسّنة تكبس بالات أثقل وأمتن." }, image: m("img/markant-side.webp") },
      { key: "bales", title: { en: "Bales your size", ar: "بالات بمقاسك" }, body: { en: "Set the bale length from 0.4 to 1.1 m: short for hand stacking, long for transport.", ar: "اضبط طول البالة من 0.4 إلى 1.1 م: قصيرة للرصّ اليدوي وطويلة للنقل." }, image: m("img/bale-stack.webp") },
      { key: "tractor", title: { en: "Light on the tractor", ar: "خفيف على الجرار" }, body: { en: "Around 44 kW is enough, so it runs behind the tractors already on the farm.", ar: "تكفي قدرة نحو 44 كيلوواط، فيعمل خلف الجرارات الموجودة في المزرعة." }, image: m("img/baler-pivot.webp") },
      { key: "parts", title: { en: "Parts in stock", ar: "قطع غيار متوفرة" }, body: { en: "Knotter parts, twine and wear parts are stocked by Ghargrow, so a breakdown doesn't cost you the cut.", ar: "قطع العقّادات والخيوط والقطع الاستهلاكية متوفرة لدى غرغار، فلا يكلفك العطل محصولك." }, image: m("img/baler-pivot-2.webp") },
    ],
    apps: [
      { title: { en: "Alfalfa under pivots", ar: "البرسيم تحت الري المحوري" }, stat: "1.85 m", body: { en: "Every cut, all season.", ar: "كل حشّة طوال الموسم." }, image: m("img/baler-pivot-3.webp") },
      { title: { en: "Hay for market", ar: "دريس للسوق" }, stat: "0.4–1.1 m", body: { en: "Bales buyers want.", ar: "بالات يريدها المشترون." }, image: m("img/bale-stack-2.webp") },
      { title: { en: "Smaller fields", ar: "الحقول الأصغر" }, stat: "44 kW", body: { en: "Runs on a mid-size tractor.", ar: "يعمل بجرار متوسط." }, image: m("img/aerial-baler.webp") },
      { title: { en: "Long days", ar: "أيام طويلة" }, stat: "93", body: { en: "Steady output, cut after cut.", ar: "إنتاج ثابت حشّة بعد أخرى." }, image: m("img/aerial-baler-2.webp") },
    ],
    faq: [
      { q: { en: "What tractor do I need?", ar: "ما الجرار الذي أحتاجه؟" }, a: { en: "From around 44 kW (60 hp) with a PTO. Our team will check your tractor before delivery.", ar: "من نحو 44 كيلوواط (60 حصاناً) مع عمود إدارة، وسيتحقق فريقنا من جرارك قبل التسليم." } },
      { q: { en: "Which twine should I use?", ar: "ما الخيط الذي يجب استخدامه؟" }, a: { en: "Use the twine recommended for small square balers; we stock it at our branches with knotter parts.", ar: "استخدم الخيط الموصى به لمكابس البالات الصغيرة، وهو متوفر في فروعنا مع قطع العقّادات." } },
      { q: { en: "Do you offer training and service?", ar: "هل تقدمون التدريب والصيانة؟" }, a: { en: "Yes. We train operators at handover and service balers at our branches in Benghazi, Sabha and Jalu.", ar: "نعم. ندرّب المشغلين عند التسليم ونصون المكابس في فروعنا في بنغازي وسبها وجالو." } },
    ],
    storyPhotos: { hero: m("img/baler-pivot-3.webp"), wide: m("img/aerial-baler-2.webp"), specs: m("img/markant-side.webp"), statement: m("img/markant-close.webp") },
    specs: [
      { label: { en: "Bale type", ar: "نوع البالة" }, value: { en: "Small square", ar: "مربعة صغيرة" } },
      { label: { en: "Pick-up width", ar: "عرض الالتقاط" }, value: "1.85 m" },
      { label: { en: "Ram strokes", ar: "ضربات المكبس" }, value: { en: "93 per minute", ar: "93 في الدقيقة" } },
      { label: { en: "Bale length", ar: "طول البالة" }, value: "0.4 – 1.1 m" },
      { label: { en: "Knotters", ar: "العقّادات" }, value: "2" },
      { label: { en: "Tractor power", ar: "قدرة الجرار" }, value: { en: "From about 44 kW", ar: "من نحو 44 كيلوواط" } },
      { label: { en: "Spare parts", ar: "قطع الغيار" }, value: { en: "Stocked by Ghargrow", ar: "متوفرة لدى غرغار" } },
    ],
    specsSource: { en: "Source: CLAAS MARKANT brochure. Figures are approximate; local specification may vary.", ar: "المصدر: كتيّب CLAAS MARKANT. القيم تقريبية وقد تختلف المواصفات المحلية." },
  },
  {
    slug: "claas-quadrant-5200-evo",
    category: "tractors-machinery",
    brand: "claas",
    name: "QUADRANT 5200 EVO",
    type: { en: "Large square baler", ar: "مكبس بالات كبيرة" },
    summary: {
      en: "The workhorse. High-density 1.20 × 0.70 m bales with automatic pressure control, for contractors and large forage operations.",
      ar: "حصان العمل. بالات كبيرة عالية الكثافة بمقاس 1.20 × 0.70 م مع تحكم آلي بالضغط، للمقاولين ومشاريع الأعلاف الكبيرة.",
    },
    image: m("img/m/quadrant-00.webp"),
    card: m("img/og-p-quadrant-5200.webp"),
    gallery: [m("img/m/quadrant-00.webp"), m("img/m/quadrant-14.webp"), m("img/m/quadrant-16.webp"), m("img/m/quadrant-13.webp")],
    video: m("video/quadrant.mp4"),
    flagship: true,
    keySpec: { en: "1.20 × 0.70 m chamber", ar: "حجرة كبس 1.20 × 0.70 م" },
    lineart: "/images/quadrant-lineart.webp",
    story: {
      tagline: { en: "The workhorse.", ar: "حصان العمل." },
      diffSub: { en: "A large square baler that packs dense bales hour after hour, with less twine and less fuss. Official CLAAS figures.", ar: "مكبس بالات كبيرة يصنع بالات كثيفة ساعة بعد ساعة، بخيط أقل وعناء أقل. بأرقام CLAAS الرسمية." },
      heading: { en: ["One baler,", "six reasons", "it earns", "its keep"], ar: ["مكبس واحد،", "ستة أسباب", "تجعله", "يستحق مكانه"] },
      builtSub: { en: "Straw, hay and alfalfa, baled dense for storage and transport. Heavy, square bales stack tight in the barn and on the truck, so every load carries more and keeps better.", ar: "القش والدريس والبرسيم في بالات كثيفة للتخزين والنقل. بالات مربعة ثقيلة تُرصّ بإحكام في المخزن وعلى الشاحنة، فتحمل كل نقلة أكثر وتُحفظ أفضل." },
      closeSub: { en: "Talk to our team about the QUADRANT 5200 for your operation, with delivery, training and service included.", ar: "تحدث مع فريقنا عن QUADRANT 5200 لمشروعك، مع التسليم والتدريب والصيانة." },
      noun: { en: "workhorse.", ar: "حصان عمل واحد." },
    },
    stats: [
      { value: "1.20 × 0.70 m", label: { en: "bale chamber", ar: "حجرة الكبس" }, note: { en: "3.85 m long, for dense, square bales.", ar: "بطول 3.85 م لبالات كثيفة ومربعة." } },
      { value: "56", label: { en: "ram strokes a minute", ar: "ضربة مكبس في الدقيقة" }, note: { en: "With automatic baling pressure control.", ar: "مع تحكم تلقائي بضغط الكبس." } },
      { value: "20%", label: { en: "firmer knots", ar: "عقد أقوى" }, note: { en: "Loop knotters also save 0.5 m of twine per bale.", ar: "وتوفّر عقّادات الحلقة 0.5 م من الخيط لكل بالة." } },
    ],
    statement: {
      en: "Dense bales, hour after hour: more crop in every bale, and fewer bales to move.",
      ar: "بالات كثيفة ساعة بعد ساعة: محصول أكثر في كل بالة، وبالات أقل للنقل.",
    },
    statementBody: [
      { en: "POWER FEEDING SYSTEM, FINE CUT with 51 knives and heavy-duty pistons put more crop into every bale.", ar: "نظام POWER FEEDING وقص FINE CUT بـ51 سكيناً ومكابس قوية تضع محصولاً أكثر في كل بالة." },
      { en: "Bale weighing, CEMIS 700 and TONI telematics show you how every bale and every hour is going.", ar: "وزن البالات وشاشة CEMIS 700 ونظام TONI للاتصال عن بعد تريك سير كل بالة وكل ساعة." },
    ],
    features: [
      { key: "feeding", title: { en: "POWER FEEDING SYSTEM", ar: "نظام POWER FEEDING" }, body: { en: "A cam-track pick-up and feeder rotor take in crop evenly across the full width, about 10% faster.", ar: "التقاط بمسار حدبي ودوّار تغذية يسحبان المحصول بانتظام على كامل العرض، أسرع بنحو 10%." }, image: m("img/m/quadrant-05.webp") },
      { key: "cut", title: { en: "FINE CUT", ar: "FINE CUT" }, body: { en: "Up to 51 knives cut the crop down to 22 mm. ROTO CUT and ROTO FEED versions are also available.", ar: "حتى 51 سكيناً تقطع المحصول حتى 22 مم، وتتوفر أيضاً طرازات ROTO CUT و ROTO FEED." }, image: m("img/m/quadrant-08.webp") },
      { key: "knotter", title: { en: "Loop knotter", ar: "عقّادة الحلقة" }, body: { en: "Six loop knotters tie 20% firmer knots and save 0.5 m of twine per bale. A 140 km/h TURBO FAN keeps them clean.", ar: "ست عقّادات تربط عقداً أقوى بـ20% وتوفّر 0.5 م من الخيط لكل بالة، ومروحة TURBO FAN بسرعة 140 كم/س تبقيها نظيفة." }, image: m("img/m/quadrant-09.webp") },
      { key: "weigh", title: { en: "Bale weighing", ar: "وزن البالات" }, body: { en: "Every bale is weighed on the chute, so you know your yield as you bale.", ar: "تُوزن كل بالة على المزلقة، فتعرف إنتاجك أثناء الكبس." }, image: m("img/m/quadrant-10.webp") },
      { key: "cemis", title: { en: "CEMIS 700 and TONI", ar: "CEMIS 700 و TONI" }, body: { en: "Set baling pressure and watch every function on CEMIS 700. TONI telematics records each job.", ar: "اضبط ضغط الكبس وراقب كل الوظائف عبر CEMIS 700، ويسجّل نظام TONI كل عمل." }, image: m("img/m/quadrant-04.webp") },
      { key: "service", title: { en: "Built to keep going", ar: "مصمم للاستمرار" }, body: { en: "A hydraulic cutting frame and lowerable floor clear blockages from the cab. PROFICAM and heavy-duty pistons take the load.", ar: "إطار قص هيدروليكي وأرضية قابلة للخفض تزيل الانسدادات من الكابينة، و PROFICAM ومكابس قوية تتحمل الحمل." }, image: m("img/m/quadrant-11.webp") },
    ],
    apps: [
      { title: { en: "Straw", ar: "القش" }, stat: "1.20 × 0.70 m", body: { en: "Dense straw bales after harvest.", ar: "بالات قش كثيفة بعد الحصاد." }, image: m("img/m/quadrant-14.webp") },
      { title: { en: "Alfalfa hay", ar: "دريس البرسيم" }, stat: "56", body: { en: "Large bales for feedlots.", ar: "بالات كبيرة لمزارع التسمين." }, image: m("img/m/quadrant-16.webp") },
      { title: { en: "Contract baling", ar: "الكبس بالتعاقد" }, stat: "TONI", body: { en: "Every job recorded.", ar: "تسجيل كل عمل." }, image: m("img/m/quadrant-13.webp") },
      { title: { en: "Stacking and transport", ar: "الرصّ والنقل" }, stat: "20%", body: { en: "Firm bales that stack tight.", ar: "بالات متماسكة تُرصّ بإحكام." }, image: m("img/m/quadrant-15.webp") },
    ],
    faq: [
      { q: { en: "What tractor does it need?", ar: "ما الجرار الذي يحتاجه؟" }, a: { en: "A large tractor with a 1000 rpm PTO. Our team will match it to your tractor and your crop.", ar: "جرار كبير بعمود إدارة 1000 دورة/دقيقة، وسيطابقه فريقنا مع جرارك ومحصولك." } },
      { q: { en: "Can it bale alfalfa without losing leaves?", ar: "هل يكبس البرسيم دون فقد الأوراق؟" }, a: { en: "Yes. Even feeding and automatic pressure control are gentle on leafy crops; we'll help you set it up for local conditions.", ar: "نعم. التغذية المنتظمة والتحكم التلقائي بالضغط لطيفان على المحاصيل الورقية، وسنساعدك في ضبطه للظروف المحلية." } },
      { q: { en: "Do you stock knotter parts and twine?", ar: "هل توفرون قطع العقّادات والخيوط؟" }, a: { en: "Yes, at our branches in Benghazi, Sabha and Jalu, with trained technicians for in-season service.", ar: "نعم، في فروعنا في بنغازي وسبها وجالو، مع فنيين مدرّبين للصيانة أثناء الموسم." } },
    ],
    storyPhotos: { hero: m("img/m/quadrant-00.webp"), wide: m("img/m/quadrant-14.webp"), specs: m("img/m/quadrant-01.webp"), statement: m("img/m/quadrant-12.webp") },
    specs: [
      { label: { en: "Bale chamber", ar: "حجرة الكبس" }, value: "1.20 × 0.70 m" },
      { label: { en: "Chamber length", ar: "طول الحجرة" }, value: "3.85 m" },
      { label: { en: "Ram", ar: "المكبس" }, value: { en: "56 strokes/min, HD pistons", ar: "56 ضربة/دقيقة، مكابس HD" } },
      { label: { en: "Pick-up", ar: "الالتقاط" }, value: { en: "Cam-track, POWER FEEDING SYSTEM", ar: "مسار حدبي، POWER FEEDING SYSTEM" } },
      { label: { en: "Cutting", ar: "القص" }, value: { en: "FINE CUT, 51 knives, to 22 mm", ar: "FINE CUT، 51 سكيناً، حتى 22 مم" } },
      { label: { en: "Knotters", ar: "العقّادات" }, value: { en: "6 loop knotters, TURBO FAN", ar: "6 عقّادات حلقة، TURBO FAN" } },
      { label: { en: "Pressure control", ar: "التحكم بالضغط" }, value: { en: "Automatic", ar: "آلي" } },
      { label: { en: "Monitoring", ar: "المراقبة" }, value: { en: "CEMIS 700, bale weighing, TONI", ar: "CEMIS 700، وزن البالات، TONI" } },
    ],
    specsSource: { en: "Source: CLAAS QUADRANT 5200 product page (UAE). Figures are approximate.", ar: "المصدر: صفحة منتج CLAAS QUADRANT 5200 (الإمارات). القيم تقريبية." },
  },
  {
    slug: "claas-arion-640c",
    category: "tractors-machinery",
    brand: "claas",
    name: "ARION 640C",
    type: { en: "Tractor", ar: "جرار" },
    summary: {
      en: "The mid-size all-rounder: 165 hp from a six-cylinder DPS engine, strong hydraulics and a cab built around front-loader work.",
      ar: "جرار متوسط متعدد المهام: 165 حصاناً من محرك DPS سداسي الأسطوانات، وهيدروليك قوي، وكابينة مصممة لأعمال اللودر الأمامي.",
    },
    image: m("img/m/arion-00.webp"),
    card: m("img/og-p-arion-640c.webp"),
    gallery: [m("img/m/arion-00.webp"), m("img/m/arion-01.webp"), m("img/m/arion-03.webp"), m("img/m/arion-05.webp")],
    keySpec: { en: "165 hp · 667 Nm", ar: "165 حصاناً · 667 نيوتن متر" },
    lineart: "/images/arion-lineart.webp",
    story: {
      tagline: { en: "Ready for every job.", ar: "جاهز لكل مهمة." },
      diffSub: { en: "A versatile 165 hp CLAAS tractor for field work, loader work and transport. Official CLAAS figures.", ar: "جرار CLAAS متعدد الاستخدامات بقوة 165 حصاناً لأعمال الحقل واللودر والنقل، بأرقام CLAAS الرسمية." },
      heading: { en: ["One tractor,", "five reasons", "it fits", "every farm"], ar: ["جرار واحد،", "خمسة أسباب", "تجعله يناسب", "كل مزرعة"] },
      builtSub: { en: "From the field to the yard: loader work, baling, raking and transport. Load-sensing hydraulics keep a front loader quick, the PTO holds steady under a baler, and a big fuel tank carries it through the longest days.", ar: "من الحقل إلى الساحة: أعمال اللودر والكبس والتجميع والنقل. هيدروليك بتحسس الحمل يُبقي اللودر سريعاً، وعمود الإدارة ثابت تحت المكبس، وخزان وقود كبير يكفي لأطول الأيام." },
      closeSub: { en: "Talk to our team about the ARION 640C for your farm, with delivery, training and service included.", ar: "تحدث مع فريقنا عن ARION 640C لمزرعتك، مع التسليم والتدريب والصيانة." },
      noun: { en: "all-rounder.", ar: "جرار لكل المهام." },
    },
    stats: [
      { value: "165 hp", label: { en: "of maximum output", ar: "أقصى قدرة" }, note: { en: "121 kW to ECE R120, from a 6.8 l DPS six-cylinder engine.", ar: "121 كيلوواط وفق ECE R120، من محرك DPS سداسي سعة 6.8 لتر." } },
      { value: "667 Nm", label: { en: "of torque", ar: "عزم الدوران" }, note: { en: "Pulls hard at low revs, on the drawbar and on the PTO.", ar: "سحب قوي عند السرعات المنخفضة، على قضيب الجر وعمود الإدارة." } },
      { value: "110 l/min", label: { en: "of hydraulic flow", ar: "تدفق هيدروليكي" }, note: { en: "Load-sensing as standard, 150 l/min as an option.", ar: "بتحسس الحمل قياسياً، و150 لتر/دقيقة اختيارياً." } },
    ],
    statement: {
      en: "A mid-size tractor with the heart of a big one: six cylinders, a long wheelbase and a cab built around the loader.",
      ar: "جرار متوسط بقلب جرار كبير: ست أسطوانات، وقاعدة عجلات طويلة، وكابينة مصممة حول اللودر.",
    },
    statementBody: [
      { en: "A 2.82 m wheelbase and a near 50/50 weight split keep it stable under heavy loads, while the compact body still turns tight in the yard.", ar: "قاعدة عجلات بطول 2.82 م وتوزيع وزن يقارب 50/50 يمنحانه الثبات تحت الأحمال الثقيلة، بينما يبقى هيكله المدمج سهل الدوران في الساحة." },
      { en: "Daily checks from the ground and a filler you use like a car's mean more hours working and fewer in the workshop.", ar: "الفحوصات اليومية من مستوى الأرض وفتحة تعبئة كالسيارة تعني ساعات عمل أكثر ووقتاً أقل في الورشة." },
    ],
    features: [
      { key: "engine", title: { en: "Six cylinders of DPS power", ar: "قوة DPS بست أسطوانات" }, body: { en: "A 6.8-litre DPS engine delivers up to 165 hp and 667 Nm, with the pulling power for heavy tillage and PTO work.", ar: "محرك DPS سعة 6.8 لتر يقدّم حتى 165 حصاناً و667 نيوتن متر، بقوة سحب للحراثة الثقيلة وأعمال عمود الإدارة." }, image: m("img/m/arion-02.webp") },
      { key: "service", title: { en: "Speedy maintenance", ar: "صيانة سريعة" }, body: { en: "Daily checks from the ground and a fuel filler placed so you refuel like a car. Less time in the yard, more in the field.", ar: "فحوصات يومية من مستوى الأرض وفتحة وقود تملؤها كالسيارة. وقت أقل في الساحة ووقت أكثر في الحقل." }, image: m("img/m/arion-01.webp") },
      { key: "cab", title: { en: "A user-friendly cab", ar: "كابينة سهلة الاستخدام" }, body: { en: "Clear views up to a raised front loader, controls where your hand falls, and an optional CEMIS 1200 terminal with ISOBUS.", ar: "رؤية واضحة حتى اللودر المرفوع، وأدوات تحكم في متناول اليد، وشاشة CEMIS 1200 اختيارية مع ISOBUS." }, image: m("img/m/arion-03.webp") },
      { key: "wheelbase", title: { en: "Long wheelbase, tight turns", ar: "قاعدة طويلة ودوران ضيق" }, body: { en: "A 2.82 m wheelbase and near 50/50 weight distribution give stability with heavy loads, and a tight turning circle for yards and headlands.", ar: "قاعدة عجلات 2.82 م وتوزيع وزن يقارب 50/50 يمنحان الثبات مع الأحمال الثقيلة، ودائرة دوران ضيقة للساحات وأطراف الحقول." }, image: m("img/m/arion-00.webp") },
      { key: "hydraulics", title: { en: "Hydraulics for loaders and implements", ar: "هيدروليك للودر والمعدات" }, body: { en: "Load-sensing hydraulics with 110 l/min, or 150 l/min as an option. Linkage vibration damping smooths the ride with heavy mounted implements.", ar: "هيدروليك بتحسس الحمل بتدفق 110 لتر/دقيقة أو 150 اختيارياً، مع تخميد اهتزاز الوصلة لقيادة أنعم بالمعدات الثقيلة." }, image: m("img/m/arion-05.webp") },
    ],
    apps: [
      { title: { en: "Front-loader work", ar: "أعمال اللودر الأمامي" }, stat: "110 l/min", body: { en: "Stacking bales and loading feed.", ar: "رصّ البالات وتحميل العلف." }, image: m("img/m/arion-00.webp") },
      { title: { en: "Raking", ar: "تجميع العلف" }, stat: "165 hp", body: { en: "Running rakes across large alfalfa fields.", ar: "تشغيل المجمّعات في حقول البرسيم الكبيرة." }, image: m("img/m/liner-18.webp") },
      { title: { en: "Baling", ar: "الكبس" }, stat: "667 Nm", body: { en: "Steady PTO power for balers.", ar: "قوة ثابتة لعمود الإدارة للمكابس." }, image: m("img/m/quadrant-13.webp") },
      { title: { en: "Yard and transport", ar: "الساحة والنقل" }, stat: "280 l", body: { en: "A big tank for long days on the move.", ar: "خزان كبير لأيام طويلة من التنقل." }, image: m("img/m/arion-01.webp") },
    ],
    faq: [
      { q: { en: "Is the ARION 640C suited to front-loader work?", ar: "هل يناسب ARION 640C أعمال اللودر الأمامي؟" }, a: { en: "Yes. The cab gives a clear view up to a raised loader, and the load-sensing hydraulics deliver 110 l/min, or 150 l/min as an option.", ar: "نعم. توفر الكابينة رؤية واضحة حتى اللودر المرفوع، ويضخ الهيدروليك بتحسس الحمل 110 لتر/دقيقة أو 150 اختيارياً." } },
      { q: { en: "How does it cope with Libyan heat and dust?", ar: "كيف يتعامل مع حرارة وغبار ليبيا؟" }, a: { en: "Daily checks are made from the ground, and our technicians set the machine up for local conditions at delivery.", ar: "تُجرى الفحوصات اليومية من مستوى الأرض، ويهيّئ فنيونا الآلة للظروف المحلية عند التسليم." } },
      { q: { en: "Do you offer training and service?", ar: "هل تقدمون التدريب والصيانة؟" }, a: { en: "Every ARION comes with operator training at handover, scheduled maintenance and genuine CLAAS parts from our branches in Benghazi, Sabha and Jalu.", ar: "يأتي كل ARION مع تدريب المشغلين عند التسليم وصيانة دورية وقطع غيار CLAAS أصلية من فروعنا في بنغازي وسبها وجالو." } },
    ],
    storyPhotos: { hero: m("img/m/arion-00.webp"), wide: m("img/m/arion-01.webp"), specs: m("img/m/arion-05.webp"), statement: m("img/m/arion-02.webp") },
    specs: [
      { label: { en: "Engine", ar: "المحرك" }, value: { en: "DPS 6-cylinder, 6.8 l", ar: "DPS بست أسطوانات، 6.8 لتر" } },
      { label: { en: "Maximum power (ECE R120)", ar: "القدرة القصوى (ECE R120)" }, value: "121 kW / 165 hp" },
      { label: { en: "Maximum torque", ar: "العزم الأقصى" }, value: "667 Nm" },
      { label: { en: "Hydraulics", ar: "الهيدروليك" }, value: { en: "110 l/min load-sensing, 150 l/min optional", ar: "110 لتر/دقيقة بتحسس الحمل، 150 اختيارياً" } },
      { label: { en: "Fuel tank", ar: "خزان الوقود" }, value: "280 l" },
      { label: { en: "Wheelbase", ar: "قاعدة العجلات" }, value: "2.82 m" },
      { label: { en: "Weight distribution", ar: "توزيع الوزن" }, value: { en: "About 50/50", ar: "نحو 50/50" } },
      { label: { en: "Terminal", ar: "الشاشة" }, value: { en: "CEMIS 1200 with ISOBUS (optional)", ar: "CEMIS 1200 مع ISOBUS (اختياري)" } },
      { label: { en: "Telematics", ar: "الاتصال عن بعد" }, value: "CLAAS Connect" },
    ],
    specsSource: { en: "Source: CLAAS ARION 600 C series information. Figures to ECE R120; local specification may vary.", ar: "المصدر: معلومات سلسلة CLAAS ARION 600 C. القيم وفق ECE R120، وقد تختلف المواصفات المحلية." },
  },
  {
    slug: "claas-dominator-260",
    category: "tractors-machinery",
    brand: "claas",
    name: "DOMINATOR 260",
    type: { en: "Combine harvester", ar: "حصادة دراسة" },
    summary: {
      en: "Dominates the field. A five-walker combine with a 600 mm drum, a 5,800-litre tank and 205 hp, built for wheat and barley campaigns.",
      ar: "يسيطر على الحقل. حصادة بخمسة هزّازات وأسطوانة دراس 600 مم وخزان 5,800 لتر وقوة 205 حصاناً، مصممة لمواسم القمح والشعير.",
    },
    image: m("img/dominator-wheat.webp"),
    card: m("img/og-p-dominator-260.webp"),
    gallery: [m("img/dominator-wheat.webp"), m("img/m/dominator-00.webp"), m("img/m/dominator-09.webp"), m("img/m/dominator-21.webp")],
    video: m("video/dominator.mp4"),
    flagship: true,
    keySpec: { en: "205 hp · 5,800 l grain tank", ar: "205 حصاناً · خزان 5,800 لتر" },
    lineart: "/images/dominator-lineart.webp",
    story: {
      tagline: { en: "Dominates the field.", ar: "يسيطر على الحقل." },
      diffSub: { en: "A straw-walker combine that keeps harvesting simple, dependable and clean. Official CLAAS figures.", ar: "حصادة بهزّازات قش تجعل الحصاد بسيطاً وموثوقاً ونظيفاً، بأرقام CLAAS الرسمية." },
      heading: { en: ["One combine,", "six reasons", "it earns", "its keep"], ar: ["حصادة واحدة،", "ستة أسباب", "تجعلها", "تستحق مكانها"] },
      builtSub: { en: "Wheat, barley, maize and rice, from the first cut to the last load. A big grain tank means fewer stops, LED lights carry the harvest into the night, and pushbutton 4WD gets it between fields.", ar: "القمح والشعير والذرة والأرز، من أول حصاد حتى آخر حمولة. خزان حبوب كبير يعني توقفات أقل، وأضواء LED تمدّ الحصاد إلى الليل، ودفع رباعي بضغطة زر للتنقل بين الحقول." },
      closeSub: { en: "Talk to our team about the DOMINATOR 260 for your harvest, with delivery, training and service included.", ar: "تحدث مع فريقنا عن DOMINATOR 260 لحصادك، مع التسليم والتدريب والصيانة." },
      noun: { en: "combine.", ar: "حصادة واحدة." },
    },
    stats: [
      { value: "205 hp", label: { en: "of engine power", ar: "قدرة المحرك" }, note: { en: "151 kW from a 7-litre Perkins Tier 3 engine.", ar: "151 كيلوواط من محرك Perkins سعة 7 لترات بمعيار Tier 3." } },
      { value: "5,800 l", label: { en: "grain tank", ar: "خزان الحبوب" }, note: { en: "Unloaded at up to 90 l/s.", ar: "يُفرَّغ بسرعة تصل إلى 90 لتراً/ثانية." } },
      { value: "5", label: { en: "straw walkers", ar: "هزّازات قش" }, note: { en: "Closed, 3.80 m long, with four steps.", ar: "مغلقة، بطول 3.80 م وأربع درجات." } },
    ],
    statement: {
      en: "A big drum, five long walkers, a big tank and a cab you want to stay in. Harvesting, kept simple.",
      ar: "أسطوانة دراس كبيرة، وخمسة هزّازات طويلة، وخزان كبير، وكابينة مريحة. الحصاد ببساطة.",
    },
    statementBody: [
      { en: "MULTICROP WALKER threshing handles wheat, barley, maize and rice: change the concave through the stone trap and go.", ar: "يتعامل دراس MULTICROP WALKER مع القمح والشعير والذرة والأرز: بدّل المقعّر عبر مصيدة الحجارة وانطلق." },
      { en: "Pushbutton 4WD, CEMIS 700 and easy daily maintenance make it a dependable machine for long campaigns.", ar: "دفع رباعي بضغطة زر وشاشة CEMIS 700 وصيانة يومية سهلة تجعلها آلة موثوقة للمواسم الطويلة." },
    ],
    features: [
      { key: "drum", title: { en: "MULTICROP threshing", ar: "دراس MULTICROP" }, body: { en: "A 600 mm drum, 1,420 mm wide, threshes gently and thoroughly. The concave changes through the stone trap, so switching crops is quick.", ar: "أسطوانة بقطر 600 مم وعرض 1,420 مم تدرس بلطف وإتقان، ويُبدَّل المقعّر عبر مصيدة الحجارة لتغيير المحصول بسرعة." }, image: m("img/m/dominator-10.webp") },
      { key: "clean", title: { en: "Clean grain in the tank", ar: "حبوب نظيفة في الخزان" }, body: { en: "A radial fan and 4.80 m² of sieve area, about 10% more than before, keep the sample clean even in heavy crops.", ar: "مروحة شعاعية ومساحة غرابيل 4.80 م²، أكثر بنحو 10% من قبل، تبقي الحبوب نظيفة حتى في المحاصيل الكثيفة." }, image: m("img/m/dominator-11.webp") },
      { key: "cemis", title: { en: "CEMIS 700 and AUTO CONTOUR", ar: "CEMIS 700 و AUTO CONTOUR" }, body: { en: "Set and check the machine on the CEMIS 700 terminal. AUTO CONTOUR keeps the header at the right height over uneven ground.", ar: "اضبط الآلة وراقبها عبر شاشة CEMIS 700، ويحافظ AUTO CONTOUR على ارتفاع المقدمة الصحيح فوق الأرض غير المستوية." }, image: m("img/m/dominator-03.webp") },
      { key: "cab", title: { en: "A comfort cab", ar: "كابينة مريحة" }, body: { en: "A quiet cab with automatic air-conditioning and LED work lights, for long days and late nights.", ar: "كابينة هادئة بتكييف تلقائي وأضواء عمل LED، للأيام الطويلة والليالي المتأخرة." }, image: m("img/m/dominator-06.webp") },
      { key: "tank", title: { en: "Unload fast", ar: "تفريغ سريع" }, body: { en: "5,800 litres of grain, unloaded at up to 90 l/s, so you spend more of the day cutting.", ar: "5,800 لتر من الحبوب تُفرَّغ بسرعة تصل إلى 90 لتراً/ثانية، لتقضي وقتاً أطول في الحصاد." }, image: m("img/m/dominator-17.webp") },
      { key: "service", title: { en: "Easy to service", ar: "صيانة سهلة" }, body: { en: "Wide side panels and a well-laid-out engine bay make the daily checks quick.", ar: "ألواح جانبية واسعة وحجرة محرك منظمة تجعل الفحوصات اليومية سريعة." }, image: m("img/m/dominator-16.webp") },
    ],
    apps: [
      { title: { en: "Wheat", ar: "القمح" }, stat: "5,800 l", body: { en: "Long wheat campaigns.", ar: "مواسم قمح طويلة." }, image: m("img/m/dominator-04.webp") },
      { title: { en: "Barley", ar: "الشعير" }, stat: "205 hp", body: { en: "Clean, fast barley harvests.", ar: "حصاد شعير نظيف وسريع." }, image: m("img/m/dominator-09.webp") },
      { title: { en: "Into the night", ar: "حتى الليل" }, stat: "LED", body: { en: "LED lights for late finishes.", ar: "أضواء LED للعمل المتأخر." }, image: m("img/m/dominator-18.webp") },
      { title: { en: "On the road", ar: "على الطريق" }, stat: "4WD", body: { en: "Pushbutton 4WD between fields.", ar: "دفع رباعي بضغطة زر بين الحقول." }, image: m("img/m/dominator-15.webp") },
    ],
    faq: [
      { q: { en: "Which crops can it harvest?", ar: "ما المحاصيل التي يمكنها حصادها؟" }, a: { en: "Wheat and barley above all, and with the right concave also maize and rice. The concave changes through the stone trap.", ar: "القمح والشعير بالدرجة الأولى، ومع المقعّر المناسب الذرة والأرز أيضاً. ويُبدَّل المقعّر عبر مصيدة الحجارة." } },
      { q: { en: "How big is the grain tank?", ar: "ما سعة خزان الحبوب؟" }, a: { en: "5,800 litres, unloaded at 75 to 90 l/s depending on crop.", ar: "5,800 لتر، تُفرَّغ بسرعة 75 إلى 90 لتراً/ثانية حسب المحصول." } },
      { q: { en: "Do you offer training and service?", ar: "هل تقدمون التدريب والصيانة؟" }, a: { en: "Yes. Operator training at handover, pre-season checks and genuine CLAAS parts from our branches in Benghazi, Sabha and Jalu.", ar: "نعم. تدريب المشغلين عند التسليم وفحوصات قبل الموسم وقطع غيار CLAAS أصلية من فروعنا في بنغازي وسبها وجالو." } },
    ],
    storyPhotos: { hero: m("img/m/dominator-00.webp"), wide: m("img/m/dominator-21.webp"), specs: m("img/m/dominator-22.webp"), statement: m("img/m/dominator-07.webp") },
    specs: [
      { label: { en: "Engine", ar: "المحرك" }, value: { en: "Perkins 7 l, Tier 3", ar: "Perkins سعة 7 لترات، Tier 3" } },
      { label: { en: "Power", ar: "القدرة" }, value: "151 kW / 205 hp" },
      { label: { en: "Threshing drum", ar: "أسطوانة الدراس" }, value: "Ø 600 mm × 1,420 mm" },
      { label: { en: "Separation", ar: "الفصل" }, value: { en: "5 closed walkers, 3.80 m, 4 steps", ar: "5 هزّازات مغلقة، 3.80 م، 4 درجات" } },
      { label: { en: "Cleaning", ar: "التنظيف" }, value: { en: "Radial fan, 4.80 m² sieve area", ar: "مروحة شعاعية، غرابيل 4.80 م²" } },
      { label: { en: "Grain tank", ar: "خزان الحبوب" }, value: "5,800 l" },
      { label: { en: "Unloading rate", ar: "سرعة التفريغ" }, value: "75 – 90 l/s" },
      { label: { en: "Straw chopper", ar: "فرّامة القش" }, value: { en: "36 knives, 55-knife shear bar", ar: "36 سكيناً، قضيب قص بـ55 سكيناً" } },
      { label: { en: "Drive", ar: "الدفع" }, value: { en: "Pushbutton 4WD", ar: "دفع رباعي بضغطة زر" } },
      { label: { en: "Terminal", ar: "الشاشة" }, value: "CEMIS 700" },
    ],
    specsSource: { en: "Source: CLAAS DOMINATOR 260 product page (North America). Figures are approximate.", ar: "المصدر: صفحة منتج CLAAS DOMINATOR 260 (أمريكا الشمالية). القيم تقريبية." },
  },
  {
    slug: "claas-liner-2800",
    category: "tractors-machinery",
    brand: "claas",
    name: "LINER 2800",
    type: { en: "Twin-rotor swather", ar: "مجمّعة دوارة مزدوجة" },
    summary: {
      en: "Gentle, clean central swaths from two 3.5 m rotors, for better forage quality and faster baling.",
      ar: "صفوف مركزية نظيفة ولطيفة على العلف من دوّارين بقطر 3.5 م، لجودة أفضل وكبس أسرع.",
    },
    image: m("img/liner-aerial.webp"),
    card: m("img/og-p-liner-2800.webp"),
    gallery: [m("img/liner-aerial.webp"), m("img/m/liner-00.webp"), m("img/m/liner-15.webp"), m("img/liner-detail.webp")],
    keySpec: { en: "7.40 – 8.20 m · 2 rotors", ar: "7.40 – 8.20 م · دوّاران" },
    lineart: "/images/liner-lineart.webp",
    story: {
      tagline: { en: "One clean swath.", ar: "صفّ واحد نظيف." },
      diffSub: { en: "A twin-rotor central swather that treats the crop gently and keeps service simple. Official CLAAS figures.", ar: "مجمّعة مركزية بدوّارين تعامل المحصول بلطف وتبقي الصيانة بسيطة، بأرقام CLAAS الرسمية." },
      heading: { en: ["One rake,", "six reasons", "it earns", "its keep"], ar: ["مجمّعة واحدة،", "ستة أسباب", "تجعلها", "تستحق مكانها"] },
      builtSub: { en: "Alfalfa, hay and grass, raked into swaths the baler loves. Gentle tines keep the leaves on the crop, the wide rotors cover ground quickly, and it folds down narrow for the road.", ar: "البرسيم والدريس والأعشاب، مجمّعة في صفوف يحبها المكبس. أصابع لطيفة تحافظ على أوراق المحصول، والدوّارات العريضة تغطي المساحة بسرعة، وتنطوي بعرض ضيق للطريق." },
      closeSub: { en: "Talk to our team about the LINER 2800 for your fields, with delivery, training and service included.", ar: "تحدث مع فريقنا عن LINER 2800 لحقولك، مع التسليم والتدريب والصيانة." },
      noun: { en: "rake.", ar: "مجمّعة واحدة." },
    },
    stats: [
      { value: "8.20 m", label: { en: "working width", ar: "عرض العمل" }, note: { en: "Adjustable down to 7.40 m.", ar: "قابل للضبط حتى 7.40 م." } },
      { value: "2 × 12", label: { en: "tine arms", ar: "ذراع أصابع" }, note: { en: "On two 3.50 m rotors.", ar: "على دوّارين بقطر 3.50 م." } },
      { value: "9.5 mm", label: { en: "silage tines", ar: "أصابع سيلاج" }, note: { en: "With a 10° bend for clean pick-up.", ar: "بانحناء 10° لالتقاط نظيف." } },
    ],
    statement: {
      en: "Two rotors, one clean central swath: gentle on the leaves, ready for the baler.",
      ar: "دوّاران وصفّ مركزي واحد نظيف: لطيف على الأوراق وجاهز للمكبس.",
    },
    statementBody: [
      { en: "Each rotor runs in an oil bath with its own friction clutch, and every tine arm comes out without tools.", ar: "كل دوّار يعمل في حمّام زيت مع قابض احتكاك خاص، وكل ذراع أصابع يُفك دون أدوات." },
      { en: "A two-point hitch with KENNFIXX and forced steering keeps the swather tracking behind the tractor.", ar: "وصلة بنقطتين مع KENNFIXX وتوجيه إجباري تُبقي المجمّعة على مسار الجرار." },
    ],
    features: [
      { key: "rotors", title: { en: "Twin 3.5 m rotors", ar: "دوّاران بقطر 3.5 م" }, body: { en: "Two large rotors rake towards the middle for one even central swath, 7.40 to 8.20 m wide.", ar: "دوّاران كبيران يجمعان نحو الوسط في صف مركزي متساوٍ، بعرض من 7.40 إلى 8.20 م." }, image: m("img/m/liner-04.webp") },
      { key: "profix", title: { en: "PROFIX tine arms", ar: "أذرع PROFIX" }, body: { en: "Every tine arm slides out on its own, without tools, so a bent arm is a two-minute fix.", ar: "كل ذراع أصابع ينزلق للخارج وحده دون أدوات، فإصلاح ذراع منحنٍ يستغرق دقيقتين." }, image: m("img/m/liner-03.webp") },
      { key: "tines", title: { en: "Silage tines", ar: "أصابع السيلاج" }, body: { en: "9.5 mm tines with a 10° bend pick up cleanly and keep soil out of the forage.", ar: "أصابع بسماكة 9.5 مم وانحناء 10° تلتقط بنظافة وتبقي التربة خارج العلف." }, image: m("img/m/liner-07.webp") },
      { key: "drive", title: { en: "Drive in an oil bath", ar: "إدارة في حمّام زيت" }, body: { en: "A mechanical drive in a sealed oil bath, with friction clutches to protect each rotor.", ar: "إدارة ميكانيكية في حمّام زيت محكم، مع قوابض احتكاك تحمي كل دوّار." }, image: m("img/m/liner-10.webp") },
      { key: "chassis", title: { en: "Forced steering", ar: "توجيه إجباري" }, body: { en: "The chassis follows the tractor exactly, on headlands and on the road.", ar: "يتبع الهيكل الجرار بدقة، في أطراف الحقل وعلى الطريق." }, image: m("img/m/liner-06.webp") },
      { key: "control", title: { en: "CEMIS 10 control", ar: "تحكم CEMIS 10" }, body: { en: "On BUSINESS versions, CEMIS 10 sets working width and rotor height from the cab, with ACTIVE FLOAT. TREND versions run on spool valves.", ar: "في طرازات BUSINESS، تضبط CEMIS 10 عرض العمل وارتفاع الدوّار من الكابينة مع ACTIVE FLOAT، وتعمل طرازات TREND عبر الصمامات." }, image: m("img/m/liner-08.webp") },
    ],
    apps: [
      { title: { en: "Alfalfa", ar: "البرسيم" }, stat: "8.20 m", body: { en: "Wide swaths, gentle on leaves.", ar: "صفوف عريضة ولطيفة على الأوراق." }, image: m("img/m/liner-14.webp") },
      { title: { en: "Hay", ar: "الدريس" }, stat: "2 × 12", body: { en: "Even swaths for the baler.", ar: "صفوف متساوية للمكبس." }, image: m("img/m/liner-17.webp") },
      { title: { en: "Headlands", ar: "أطراف الحقل" }, stat: "2-point", body: { en: "Tight, tracked turns.", ar: "دوران ضيق ومتّبع." }, image: m("img/m/liner-15.webp") },
      { title: { en: "On the road", ar: "على الطريق" }, stat: "3.5 m", body: { en: "Folded for transport.", ar: "مطوية للنقل." }, image: m("img/m/liner-12.webp") },
    ],
    faq: [
      { q: { en: "BUSINESS or TREND?", ar: "BUSINESS أم TREND؟" }, a: { en: "BUSINESS adds CEMIS 10 control and ACTIVE FLOAT; TREND runs on the tractor's spool valves and is simpler to own.", ar: "يضيف BUSINESS التحكم عبر CEMIS 10 و ACTIVE FLOAT، بينما يعمل TREND عبر صمامات الجرار وهو أبسط في الامتلاك." } },
      { q: { en: "What tractor do I need?", ar: "ما الجرار الذي أحتاجه؟" }, a: { en: "A mid-size tractor with a two-point linkage and PTO is enough. Our team will match it to your fleet.", ar: "يكفي جرار متوسط بوصلة نقطتين وعمود إدارة، وسيطابقها فريقنا مع أسطولك." } },
      { q: { en: "Do you stock tines and arms?", ar: "هل توفرون الأصابع والأذرع؟" }, a: { en: "Yes. Tines and PROFIX arms are stocked at our branches in Benghazi, Sabha and Jalu.", ar: "نعم. الأصابع وأذرع PROFIX متوفرة في فروعنا في بنغازي وسبها وجالو." } },
    ],
    storyPhotos: { hero: m("img/m/liner-00.webp"), wide: m("img/m/liner-16.webp"), specs: m("img/m/liner-12.webp"), statement: m("img/m/liner-18.webp") },
    specs: [
      { label: { en: "Working width", ar: "عرض العمل" }, value: { en: "7.40 – 8.20 m (TREND) · 7.50 – 8.20 m (BUSINESS)", ar: "7.40 – 8.20 م (TREND) · 7.50 – 8.20 م (BUSINESS)" } },
      { label: { en: "Rotors", ar: "الدوّارات" }, value: { en: "2 × Ø 3,500 mm", ar: "2 × قطر 3,500 مم" } },
      { label: { en: "Tine arms", ar: "أذرع الأصابع" }, value: { en: "12 per rotor, PROFIX", ar: "12 لكل دوّار، PROFIX" } },
      { label: { en: "Tines", ar: "الأصابع" }, value: { en: "9.5 mm silage tines, 10° bend", ar: "أصابع سيلاج 9.5 مم، انحناء 10°" } },
      { label: { en: "Swath", ar: "الصف" }, value: { en: "Central", ar: "مركزي" } },
      { label: { en: "Hitch", ar: "التوصيل" }, value: { en: "2-point, KENNFIXX, forced steering", ar: "نقطتان، KENNFIXX، توجيه إجباري" } },
      { label: { en: "Drive", ar: "الإدارة" }, value: { en: "Mechanical, oil bath, friction clutches", ar: "ميكانيكية، حمّام زيت، قوابض احتكاك" } },
      { label: { en: "Control", ar: "التحكم" }, value: { en: "BUSINESS: CEMIS 10, ACTIVE FLOAT · TREND: spool valves", ar: "BUSINESS: CEMIS 10، ACTIVE FLOAT · TREND: صمامات" } },
    ],
    specsSource: { en: "Source: CLAAS LINER dual-rotor swathers product page (New Zealand). Figures are approximate.", ar: "المصدر: صفحة مجمّعات CLAAS LINER بدوّارين (نيوزيلندا). القيم تقريبية." },
  },
  /* ───────────── Western ───────────── */
  {
    slug: "western-center-pivot",
    category: "irrigation",
    brand: "western",
    name: "Western Center Pivot",
    type: { en: "Centre pivot", ar: "ري محوري مركزي" },
    summary: {
      en: "The Western CP600. A self-propelled pivot that waters a full circle evenly and at low pressure, with spans up to 62 m and an iControl panel you can run from your phone.",
      ar: "نظام Western CP600. ري محوري ذاتي الحركة يروي دائرة كاملة بالتساوي وبضغط منخفض، بامتدادات حتى 62 م ولوحة iControl يمكنك تشغيلها من هاتفك.",
    },
    image: m("img/pivot-spray.webp"),
    card: m("img/og-p-pivot-center.webp"),
    gallery: [m("img/pivot-spray.webp"), m("img/pivot-spray-2.webp"), m("img/pivot-wheel.webp"), m("img/pivot-circles.webp")],
    video: m("video/pivot-sunset.mp4"),
    flagship: true,
    keySpec: { en: "Spans up to 62 m · iControl", ar: "امتدادات حتى 62 م · iControl" },
    lineart: "/images/center-lineart.webp",
    story: {
      tagline: { en: "Rain, on your schedule.", ar: "مطر في الموعد الذي تختاره." },
      diffSub: { en: "Built by Western to ISO 9001, then designed, installed and serviced by Ghargrow. Official Western figures.", ar: "من تصنيع Western وفق معيار ISO 9001، ومن تصميم وتركيب وصيانة غرغار، بأرقام Western الرسمية." },
      heading: { en: ["One pivot,", "six reasons", "the circle", "stays green"], ar: ["محور واحد،", "ستة أسباب", "تُبقي الدائرة", "خضراء"] },
      builtTitle: { en: "Built for every crop in the circle.", ar: "مصمم لكل محصول داخل الدائرة." },
      builtSub: { en: "From sowing to the last cut, the same machine feeds cereals, forage and row crops. The sprinkler package is matched to your soil and crop, the speed sets how much water goes down, and the spans clear tall crops with room to spare.", ar: "من البذر حتى آخر حشّة، تروي الآلة نفسها الحبوب والأعلاف والمحاصيل الصفّية. تُختار حزمة الرشاشات حسب تربتك ومحصولك، وتحدد السرعة كمية المياه، وترتفع الامتدادات فوق المحاصيل العالية بمسافة مريحة." },
      closeTitle: { en: "Put a green circle on your land.", ar: "ارسم دائرة خضراء على أرضك." },
      closeSub: { en: "Tell us your field size and water source. We design the pivot around them, then deliver, install and service it.", ar: "أخبرنا بمساحة حقلك ومصدر المياه، ونصمم المحور بما يناسبهما، ثم نورّده ونركّبه ونتولى صيانته." },
      noun: { en: "centre pivot.", ar: "محور واحد." },
    },
    stats: [
      { value: "62 m", icon: "wide", label: { en: "longest span", ar: "أطول امتداد" }, note: { en: "Five span lengths from 38.38 m, so towers land where your field needs them.", ar: "خمسة أطوال تبدأ من 38.38 م، لتقف الأبراج حيث يحتاجها حقلك." } },
      { value: "1.48 m", icon: "drop", label: { en: "between water outlets", ar: "بين مخارج المياه" }, note: { en: "Close, regular spacing for an even depth of water along the whole pivot.", ar: "مسافات قريبة ومنتظمة لعمق ري متساوٍ على طول المحور." } },
      { value: "25,000+", icon: "globe", label: { en: "Western systems sold", ar: "نظام Western مُباع" }, note: { en: "At work in more than 80 countries.", ar: "تعمل في أكثر من 80 دولة." } },
    ],
    statement: {
      en: "A machine that walks the field by itself, day and night, and leaves the same depth of water behind it at every step.",
      ar: "آلة تسير في الحقل وحدها ليلاً ونهاراً، وتترك خلفها عمق المياه نفسه في كل خطوة.",
    },
    statementBody: [
      { en: "Water rises through the pivot point, runs along galvanised spans and drops through regulated sprinklers just above the crop. Each tower has its own motor, and ball-and-socket joints let the spans flex over uneven ground.", ar: "ترتفع المياه عبر نقطة المحور، وتجري في امتدادات مجلفنة، ثم تنزل من رشاشات بضغط منظّم فوق المحصول مباشرة. لكل برج محركه الخاص، وتسمح الوصلات الكروية للامتدادات بالانثناء فوق الأرض غير المستوية." },
      { en: "We supply the irrigation chart for your field with the machine, so you know which speed puts down which depth.", ar: "نزوّدك مع الآلة بجدول الري الخاص بحقلك، لتعرف أي سرعة تعطي أي عمق من المياه." },
    ],
    features: [
      { key: "sprinklers", title: { en: "Even water at low pressure", ar: "ري متساوٍ بضغط منخفض" }, body: { en: "Sprinklers work at low pressure along the entire pivot, which cuts pumping costs. Pressure regulators keep the flow constant.", ar: "تعمل الرشاشات بضغط منخفض على طول المحور، ما يخفض تكلفة الضخ. وتحافظ منظمات الضغط على ثبات التدفق." }, image: m("img/pivot-nozzles.webp") },
      { key: "panel", title: { en: "A panel anyone can read", ar: "لوحة سهلة للجميع" }, body: { en: "The iControl panel sits in a stainless steel enclosure and keeps starting, stopping and speed simple.", ar: "لوحة iControl داخل صندوق من الفولاذ المقاوم للصدأ، تجعل التشغيل والإيقاف وضبط السرعة أمراً بسيطاً." }, image: m("img/icontrol-field.webp") },
      { key: "remote", title: { en: "Run it from your phone", ar: "شغّله من هاتفك" }, body: { en: "iControlRemote shows pressure, speed, angle and running hours over GSM. Check the pivot without driving out to it.", ar: "يعرض iControlRemote الضغط والسرعة والزاوية وساعات التشغيل عبر شبكة GSM، لتتابع المحور دون الذهاب إليه." }, image: m("img/icontrol-sunset.webp") },
      { key: "drive", title: { en: "A drive train made for soft ground", ar: "نظام حركة للأرض الرخوة" }, body: { en: "Motor, gearbox, coupler, shaft and wheels are matched to deliver the torque your soil and tyres demand.", ar: "المحرك وعلبة التروس والوصلة والعمود والعجلات متوافقة لتقديم العزم الذي تتطلبه تربتك وإطاراتك." }, image: m("img/pivot-wheel.webp") },
      { key: "pipe", title: { en: "Galvanised to last", ar: "جلفنة تدوم" }, body: { en: "Hot-galvanised pipe is guaranteed by Western for 15,000 irrigation hours without corrosion problems. Lined Permapipe is an option for harsh water.", ar: "تضمن Western الأنابيب المجلفنة بالغمس الساخن لمدة 15,000 ساعة ري دون مشاكل تآكل. وتتوفر أنابيب Permapipe المبطنة للمياه القاسية." }, image: m("img/pivot-long.webp") },
      { key: "tower", title: { en: "Put up by our own team", ar: "من تركيب فريقنا" }, body: { en: "Reinforced legs with four cross-ties and a diagonal brace carry each tower. Ghargrow technicians assemble, align and maintain it.", ar: "أرجل مقواة بأربع عوارض ودعامة قطرية تحمل كل برج. ويتولى فنيو غرغار التجميع والمحاذاة والصيانة." }, image: m("gallery/10.webp") },
    ],
    storyPhotos: {
      hero: m("img/pivot-spray.webp"),
      wide: m("img/pivot-spray-2.webp"),
      specs: m("img/pivot-long.webp"),
      statement: m("img/pivot-circles.webp"),
    },
    apps: [
      { title: { en: "Wheat & barley", ar: "القمح والشعير" }, stat: "wheat", body: { en: "Light, frequent passes from sowing to grain fill.", ar: "مرات ري خفيفة ومتكررة من البذر حتى امتلاء الحبة." }, image: m("gallery/02.webp") },
      { title: { en: "Alfalfa", ar: "البرسيم" }, stat: "alfalfa", body: { en: "Water again soon after every cut, for the next one.", ar: "ري سريع بعد كل حشّة استعداداً للحشّة التالية." }, image: m("img/baler-pivot-3.webp") },
      { title: { en: "Maize", ar: "الذرة" }, stat: "maize", body: { en: "High spans that clear a tall, thirsty crop.", ar: "امتدادات مرتفعة فوق محصول طويل كثير الاحتياج للمياه." }, image: m("gallery/07.webp") },
      { title: { en: "Row crops", ar: "المحاصيل الصفّية" }, stat: "rows", body: { en: "Gentle drops close to the leaf, with less lost to wind.", ar: "قطرات لطيفة قريبة من الأوراق، بفاقد أقل في الهواء." }, image: m("gallery/03.webp") },
    ],
    specs: [
      { label: { en: "Model", ar: "الطراز" }, value: "Western CP600" },
      { label: { en: "Span lengths", ar: "أطوال الامتدادات" }, value: "38.38 / 44.22 / 50.17 / 56.11 / 62.05 m" },
      { label: { en: "Pipe diameter", ar: "قطر الأنبوب" }, value: "127 / 168.3 / 219.1 mm" },
      { label: { en: "Overhang", ar: "الذراع الطرفي" }, value: { en: "1.8 to 25.6 m", ar: "من 1.8 إلى 25.6 م" } },
      { label: { en: "Outlet spacing", ar: "المسافة بين المخارج" }, value: "1.48 m" },
      { label: { en: "Standard profile", ar: "الارتفاع القياسي" }, value: { en: "2.9 m (low and high available)", ar: "2.9 م (يتوفر منخفض ومرتفع)" } },
      { label: { en: "Motor efficiency", ar: "كفاءة المحرك" }, value: "95%" },
      { label: { en: "Structure", ar: "الهيكل" }, value: { en: "Hot-galvanised steel, stainless swivel elbow", ar: "فولاذ مجلفن بالغمس الساخن، كوع دوّار مقاوم للصدأ" } },
      { label: { en: "Span joints", ar: "وصلات الامتدادات" }, value: { en: "Ball and socket", ar: "كروية" } },
      { label: { en: "Control", ar: "التحكم" }, value: "iControl / iControlRemote" },
      { label: { en: "Options", ar: "الخيارات" }, value: { en: "End gun, booster pump, towable, Permapipe, fertigation", ar: "مدفع طرفي، مضخة تقوية، قابل للقطر، Permapipe، تسميد بالري" } },
    ],
    specsSource: { en: "Source: Western Center Pivot leaflet (CPV-ENG-18). Local specification may vary.", ar: "المصدر: نشرة Western Center Pivot (CPV-ENG-18). قد تختلف المواصفات المحلية." },
    faq: [
      { q: { en: "How big a field can one pivot cover?", ar: "ما المساحة التي يغطيها محور واحد؟" }, a: { en: "It depends on how many spans we join and how much water you have. For fields up to about 30 hectares, Western also makes a lighter Small Field pivot. Send us your field size and we'll work out the layout.", ar: "يعتمد ذلك على عدد الامتدادات وكمية المياه المتاحة. وللحقول حتى نحو 30 هكتاراً، تنتج Western أيضاً محوراً أخف للحقول الصغيرة. أرسل لنا مساحة حقلك ونصمم التوزيع المناسب." } },
      { q: { en: "Does it need a full circle?", ar: "هل يحتاج إلى دائرة كاملة؟" }, a: { en: "No. The panel can run it forwards and in reverse, so it can also water part of a circle beside a road or building.", ar: "لا. يمكن للوحة تشغيله للأمام والخلف، فيروي أيضاً جزءاً من الدائرة بجوار طريق أو مبنى." } },
      { q: { en: "Will it work with salty or hard water?", ar: "هل يعمل مع المياه المالحة أو العسرة؟" }, a: { en: "Standard spans are hot-galvanised. For corrosive water, choose Permapipe: galvanised pipe with a polyethylene lining that keeps the water off the steel. A water test tells us which you need.", ar: "الامتدادات القياسية مجلفنة بالغمس الساخن. وللمياه المسببة للتآكل اختر Permapipe، وهي أنابيب مجلفنة ببطانة من البولي إيثيلين تعزل المياه عن الفولاذ. ويحدد تحليل المياه ما تحتاجه." } },
      { q: { en: "Who installs and services it?", ar: "من يتولى التركيب والصيانة؟" }, a: { en: "Ghargrow does, from design to handover, with training for your operators and spare parts from our branches in Benghazi, Sabha and Jalu.", ar: "غرغار، من التصميم حتى التسليم، مع تدريب المشغلين وقطع الغيار من فروعنا في بنغازي وسبها وجالو." } },
    ],
    highlights: [
      {
        key: "even",
        title: { en: "Even water", ar: "ري متساوٍ" },
        body: {
          en: "Sprinkler packages and pressure regulators matched to your soil and crop deliver the same depth of water across the whole circle.",
          ar: "حزم رشاشات ومنظمات ضغط مناسبة لتربتك ومحصولك توزّع نفس كمية المياه على كامل الدائرة.",
        },
        image: m("img/pivot-spray.webp"),
      },
      {
        key: "control",
        title: { en: "iControl", ar: "iControl" },
        body: {
          en: "Start, stop, reverse and set application depth from the panel.",
          ar: "شغّل وأوقف واعكس الاتجاه وحدد عمق الري من اللوحة.",
        },
        image: m("img/icontrol-sunset.webp"),
      },
      {
        key: "built",
        title: { en: "Built for sand", ar: "مصمم للرمال" },
        body: {
          en: "Galvanised steel and high-flotation tyres made for long seasons in sandy Libyan soils.",
          ar: "فولاذ مجلفن وإطارات عالية الطفو صُممت لمواسم طويلة في التربة الرملية الليبية.",
        },
        image: m("img/pivot-wheel.webp"),
      },
    ],
  },
  {
    slug: "western-linear-pivot",
    category: "irrigation",
    brand: "western",
    name: "Western Linear",
    type: { en: "Linear move system", ar: "نظام ري خطي" },
    summary: { en: "A linear system that moves straight ahead and waters rectangular fields from edge to edge. Feed it from a hose or straight from a canal.", ar: "نظام خطي يسير في خط مستقيم ويروي الحقول المستطيلة من الطرف إلى الطرف. تغذيه من خرطوم أو مباشرة من قناة." },
    image: m("img/linear-pivot.webp"),
    card: m("img/og-p-linear-system.webp"),
    gallery: [m("img/linear-pivot.webp"), m("img/pivot-small.webp"), m("img/pivot-spray-2.webp")],
    keySpec: { en: "Over 90% of a rectangular field", ar: "أكثر من 90% من الحقل المستطيل" },
    lineart: "/images/linear-lineart.webp",
    story: {
      tagline: { en: "Straight ahead. No dry corners.", ar: "إلى الأمام مباشرة. بلا زوايا جافة." },
      diffSub: { en: "For rectangular fields where a circle would leave the corners dry. Designed, installed and serviced by Ghargrow, with official Western figures.", ar: "للحقول المستطيلة حيث تترك الدائرة الزوايا جافة. من تصميم وتركيب وصيانة غرغار، بأرقام Western الرسمية." },
      heading: { en: ["One straight line,", "six reasons", "the whole field", "gets watered"], ar: ["خط مستقيم واحد،", "ستة أسباب", "تروي الحقل", "بالكامل"] },
      builtTitle: { en: "Every row gets its turn.", ar: "لكل صف نصيبه من المياه." },
      builtSub: { en: "The whole machine travels along the field, so every row gets the same pass. It suits long, rectangular land with a canal, a hydrant line or a good road beside it.", ar: "تسير الآلة كلها على طول الحقل، فيحصل كل صف على المرور نفسه. وهي مناسبة للأراضي الطويلة المستطيلة بجانب قناة أو خط مآخذ مياه أو طريق جيد." },
      closeTitle: { en: "Water the corners too.", ar: "اروِ الزوايا أيضاً." },
      closeSub: { en: "Send us your field's length and width and where the water comes from. We'll choose the right cart and layout.", ar: "أرسل لنا طول حقلك وعرضه ومصدر المياه، ونختار العربة والتوزيع المناسبين." },
      noun: { en: "linear system.", ar: "للحقول المستطيلة." },
    },
    stats: [
      { value: "90%+", icon: "wide", label: { en: "of a rectangular field", ar: "من الحقل المستطيل" }, note: { en: "Land that a circle leaves dry goes back to growing crops.", ar: "الأرض التي تتركها الدائرة جافة تعود إلى الإنتاج." } },
      { value: "60%", icon: "drop", label: { en: "less water than flooding", ar: "مياه أقل من الري بالغمر" }, note: { en: "Western's figure for moving from flood irrigation to a linear, with about half the labour.", ar: "رقم Western عند الانتقال من الغمر إلى النظام الخطي، وبنحو نصف العمالة." } },
      { value: "98%", icon: "target", label: { en: "uniformity, up to", ar: "تجانس التوزيع حتى" }, note: { en: "Each sprinkler covers the same strip of ground.", ar: "يغطي كل رشاش شريطاً متساوياً من الأرض." } },
    ],
    statement: { en: "A pivot draws circles. A linear walks the field in a straight line, and the corners stay as green as the middle.", ar: "المحور يرسم دوائر. أما النظام الخطي فيسير في خط مستقيم، وتبقى الزوايا خضراء كوسط الحقل." },
    statementBody: [
      { en: "A self-propelled cart leads the machine. It carries the power supply and takes in water, either through a hose it pulls behind it or by suction from a canal alongside.", ar: "تقود الآلة عربة ذاتية الحركة تحمل مصدر الطاقة وتستقبل المياه، إما عبر خرطوم تسحبه خلفها أو بالشفط من قناة مجاورة." },
      { en: "Western makes five carts, from the two-wheel LS200 to the BigFoot that can turn at the end of the field. We match the cart to your water, your power and the shape of your land.", ar: "تنتج Western خمس عربات، من LS200 بعجلتين إلى BigFoot القادرة على الدوران عند نهاية الحقل. ونختار العربة حسب المياه والطاقة وشكل الأرض." },
    ],
    features: [
      { key: "coverage", title: { en: "The corners count", ar: "الزوايا لها قيمة" }, body: { en: "More than 90% of a rectangular field is irrigated.", ar: "يُروى أكثر من 90% من الحقل المستطيل." }, image: m("img/linear-pivot.webp") },
      { key: "cart", title: { en: "A cart for your water", ar: "عربة تناسب مياهك" }, body: { en: "Choose hose feed or canal suction.", ar: "اختر التغذية بالخرطوم أو الشفط من القناة." }, image: m("img/pivot-small.webp") },
      { key: "power", title: { en: "Brings its own power", ar: "تحمل طاقتها معها" }, body: { en: "The engine-generator rides on the cart, or a drag cable supplies it.", ar: "يُحمل المولّد على العربة، أو تُغذى بكابل مجرور." }, image: m("img/pivot-long.webp") },
      { key: "guidance", title: { en: "Stays on its line", ar: "تحافظ على خطها" }, body: { en: "Guidance follows a furrow, an above-ground cable or a buried wire.", ar: "يتبع التوجيه أخدوداً أو كابلاً فوق الأرض أو سلكاً مدفوناً." }, image: m("img/pivot-wheel.webp") },
      { key: "sprinklers", title: { en: "Even from end to end", ar: "متساوٍ من الطرف إلى الطرف" }, body: { en: "Equal sprinklers do equal work along the whole machine.", ar: "رشاشات متساوية تؤدي عملاً متساوياً على طول الآلة." }, image: m("img/pivot-nozzles.webp") },
      { key: "panel", title: { en: "Simple to run", ar: "سهلة التشغيل" }, body: { en: "iControl Standard is the recommended panel, and iControlLinear handles antenna guidance.", ar: "اللوحة الموصى بها هي iControl Standard، وتتولى iControlLinear التوجيه بالهوائيات." }, image: m("img/icontrol-open.webp") },
    ],
    storyPhotos: { hero: m("img/linear-pivot.webp"), wide: m("img/pivot-spray-2.webp"), specs: m("img/pivot-long.webp"), statement: m("img/pivot-small.webp") },
    apps: [
      { title: { en: "Row crops", ar: "المحاصيل الصفّية" }, stat: "rows", body: { en: "The machine travels with the rows.", ar: "تسير الآلة مع اتجاه الصفوف." }, image: m("gallery/03.webp") },
      { title: { en: "Wheat & barley", ar: "القمح والشعير" }, stat: "wheat", body: { en: "Grain right up to the field edge.", ar: "حبوب حتى حافة الحقل." }, image: m("gallery/02.webp") },
      { title: { en: "Maize", ar: "الذرة" }, stat: "maize", body: { en: "High-clearance carts for tall crops.", ar: "عربات مرتفعة للمحاصيل الطويلة." }, image: m("gallery/07.webp") },
      { title: { en: "Alfalfa", ar: "البرسيم" }, stat: "alfalfa", body: { en: "Long, straight runs between cuts.", ar: "مسارات طويلة مستقيمة بين الحشّات." }, image: m("img/baler-pivot-3.webp") },
    ],
    specs: [
      { label: { en: "Field coverage", ar: "تغطية الحقل" }, value: { en: "Over 90% of rectangular fields", ar: "أكثر من 90% من الحقول المستطيلة" } },
      { label: { en: "Carts", ar: "العربات" }, value: "LS200, LS400, LS4x4 HoseDrag, DitchFeed, BigFoot" },
      { label: { en: "Water supply", ar: "مصدر المياه" }, value: { en: "Hose drag or canal suction", ar: "خرطوم مجرور أو شفط من قناة" } },
      { label: { en: "LS200 hose", ar: "خرطوم LS200" }, value: { en: "125 mm, up to 140 m", ar: "125 مم، حتى 140 م" } },
      { label: { en: "LS400 hose", ar: "خرطوم LS400" }, value: { en: "160 mm, up to 150 m", ar: "160 مم، حتى 150 م" } },
      { label: { en: "Span lengths", ar: "أطوال الامتدادات" }, value: { en: "38.38 to 62.05 m", ar: "من 38.38 إلى 62.05 م" } },
      { label: { en: "Clearance", ar: "الارتفاع الحر" }, value: { en: "3.0 m, or 4.5 m on 4x4 carts", ar: "3.0 م، أو 4.5 م لعربات 4x4" } },
      { label: { en: "Slopes", ar: "المنحدرات" }, value: { en: "5% at the cart, 12% at the spans, 3% across", ar: "5% عند العربة، 12% عند الامتدادات، 3% عرضياً" } },
      { label: { en: "Tyres", ar: "الإطارات" }, value: "14.9 × 24" },
      { label: { en: "Guidance", ar: "التوجيه" }, value: { en: "Furrow, above-ground cable or antenna", ar: "أخدود أو كابل فوق الأرض أو هوائي" } },
      { label: { en: "Power", ar: "الطاقة" }, value: { en: "Engine-generator (300 l tank) or drag cable", ar: "مولّد بخزان 300 لتر أو كابل مجرور" } },
      { label: { en: "Control", ar: "التحكم" }, value: "iControl Standard / iControlLinear" },
    ],
    specsSource: { en: "Source: Western Linear System leaflet (LIN-ENG-20). Local specification may vary.", ar: "المصدر: Western Linear System leaflet (LIN-ENG-20). قد تختلف المواصفات المحلية." },
    faq: [
      { q: { en: "Linear or pivot: which should I choose?", ar: "النظام الخطي أم المحوري؟" }, a: { en: "Choose a linear when the field is a long rectangle and you want its corners in production. A pivot is simpler to supply with water and suits square fields. Send us the field's dimensions and we'll compare both.", ar: "اختر الخطي إذا كان الحقل مستطيلاً طويلاً وتريد زراعة زواياه. أما المحور فتغذيته بالمياه أبسط ويناسب الحقول المربعة. أرسل لنا أبعاد الحقل ونقارن لك بينهما." } },
      { q: { en: "Where does the water come from?", ar: "من أين تأتي المياه؟" }, a: { en: "Either from a pressurised line through a hose the cart pulls, or straight from a canal that runs beside its path.", ar: "إما من خط مضغوط عبر خرطوم تسحبه العربة، أو مباشرة من قناة بمحاذاة مسارها." } },
      { q: { en: "Does the land have to be flat?", ar: "هل يجب أن تكون الأرض مستوية؟" }, a: { en: "Nearly. Western allows up to 5% along the cart's path, 12% at the spans and 3% across. We check levels before we design it.", ar: "تقريباً. تسمح Western بميل حتى 5% في مسار العربة و12% عند الامتدادات و3% عرضياً. ونتحقق من المناسيب قبل التصميم." } },
      { q: { en: "Who installs and services it?", ar: "من يتولى التركيب والصيانة؟" }, a: { en: "Ghargrow does, from design to handover, with training for your operators and spare parts from our branches in Benghazi, Sabha and Jalu.", ar: "غرغار، من التصميم حتى التسليم، مع تدريب المشغلين وقطع الغيار من فروعنا في بنغازي وسبها وجالو." } },
    ],
  },
  {
    slug: "western-small-field-pivot",
    category: "irrigation",
    brand: "western",
    name: "Western Small Field Pivot",
    type: { en: "Small-field pivot", ar: "ري محوري للحقول الصغيرة" },
    summary: { en: "A lighter, lower-cost pivot for fields up to 30 hectares and low flow rates, with the same Western panels as the big machines.", ar: "محور أخف وأقل تكلفة للحقول حتى 30 هكتاراً ومعدلات التدفق المنخفضة، بلوحات Western نفسها المستخدمة في الآلات الكبيرة." },
    image: m("img/pivot-sunrise.webp"),
    card: m("img/og-p-pivot-small-field.webp"),
    gallery: [m("img/pivot-sunrise.webp"), m("img/pivot-pink.webp"), m("img/pivot-wheel.webp")],
    keySpec: { en: "Fields up to 30 ha", ar: "حقول حتى 30 هكتاراً" },
    lineart: "/images/pivot-lineart.webp",
    story: {
      tagline: { en: "Big-pivot watering for smaller farms.", ar: "ري المحاور الكبيرة للمزارع الصغيرة." },
      diffSub: { en: "Western's most economical pivot, designed, installed and serviced by Ghargrow. Official Western figures.", ar: "أكثر محاور Western توفيراً، من تصميم وتركيب وصيانة غرغار، بأرقام Western الرسمية." },
      heading: { en: ["Small field,", "six reasons", "to let a pivot", "do the watering"], ar: ["حقل صغير،", "ستة أسباب", "لتترك الري", "للمحور"] },
      builtTitle: { en: "Sized for the farm you have.", ar: "بحجم المزرعة التي تملكها." },
      builtSub: { en: "A small field doesn't need a heavy machine. Lighter spans, a matched drive and a smaller pipe bring the cost per hectare down, and the pivot still waters evenly on its own.", ar: "الحقل الصغير لا يحتاج إلى آلة ثقيلة. امتدادات أخف ونظام حركة متوافق وأنبوب أصغر تخفض تكلفة الهكتار، ويبقى الري متساوياً وآلياً." },
      closeTitle: { en: "Start with one small circle.", ar: "ابدأ بدائرة صغيرة واحدة." },
      closeSub: { en: "Tell us your field size and well flow. We'll work out the layout, then deliver, install and service it.", ar: "أخبرنا بمساحة حقلك وتدفق بئرك، ونصمم التوزيع المناسب، ثم نورّد المحور ونركّبه ونتولى صيانته." },
      noun: { en: "small pivot.", ar: "للحقول الصغيرة." },
    },
    stats: [
      { value: "30 ha", icon: "wide", label: { en: "maximum field size", ar: "أقصى مساحة للحقل" }, note: { en: "Made for low flow rates, so a modest well can be enough.", ar: "مصمم لمعدلات التدفق المنخفضة، فقد تكفي بئر متواضعة." } },
      { value: "127 mm", icon: "drop", label: { en: "pipe", ar: "قطر الأنبوب" }, note: { en: "A 5-inch pipe carries the water a small field needs without extra weight.", ar: "أنبوب بقياس 5 بوصات ينقل ما يحتاجه الحقل الصغير دون وزن زائد." } },
      { value: "61.87 m", icon: "tower", label: { en: "longest span", ar: "أطول امتداد" }, note: { en: "Long spans mean fewer towers to buy and fewer wheel tracks.", ar: "الامتدادات الطويلة تعني أبراجاً أقل وآثار عجلات أقل." } },
    ],
    statement: { en: "The same even watering as a big pivot, on a machine light enough to make sense for a small farm.", ar: "الري المتساوي نفسه الذي تقدمه المحاور الكبيرة، بآلة خفيفة تناسب المزرعة الصغيرة." },
    statementBody: [
      { en: "Western took its pivot and fitted it to the job: lighter legs that keep their full bracing, a 127 mm pipe and a drive train sized for lighter spans. It costs less to buy and uses less energy to run.", ar: "أخذت Western محورها وكيّفته مع المهمة: أرجل أخف بدعاماتها الكاملة، وأنبوب بقطر 127 مم، ونظام حركة بحجم الامتدادات الأخف. تكلفة شراء أقل وطاقة تشغيل أقل." },
      { en: "If you farm more than one field, choose the towable version and move one pivot between them.", ar: "وإن كنت تزرع أكثر من حقل، فاختر النسخة القابلة للقطر وانقل محوراً واحداً بينها." },
    ],
    features: [
      { key: "cost", title: { en: "A lower cost per hectare", ar: "تكلفة أقل للهكتار" }, body: { en: "Less steel and a smaller drive make this Western's most economical pivot.", ar: "فولاذ أقل ونظام حركة أصغر يجعلانه أكثر محاور Western توفيراً." }, image: m("img/pivot-sunrise.webp") },
      { key: "tow", title: { en: "Tow it to the next field", ar: "انقله إلى الحقل التالي" }, body: { en: "The towable version serves several fields with one machine, up to 658 m long.", ar: "النسخة القابلة للقطر تخدم عدة حقول بآلة واحدة، بطول يصل إلى 658 م." }, image: m("img/pivot-pink.webp") },
      { key: "remote", title: { en: "Follow it from your phone", ar: "تابعه من هاتفك" }, body: { en: "iControlRemote works on this pivot too.", ar: "يعمل iControlRemote مع هذا المحور أيضاً." }, image: m("img/icontrol-sunset.webp") },
      { key: "panel", title: { en: "Choose any Western panel", ar: "اختر أي لوحة من Western" }, body: { en: "From the simple iControl Standard up, every panel fits.", ar: "من لوحة iControl Standard البسيطة وما فوق، كل اللوحات متوافقة." }, image: m("img/icontrol-field.webp") },
      { key: "wheels", title: { en: "Easy on heavy soil", ar: "لطيف على التربة الثقيلة" }, body: { en: "Lighter towers leave a smaller wheel track, and you can choose the tyre size.", ar: "الأبراج الأخف تترك أثراً أصغر، ويمكنك اختيار مقاس الإطارات." }, image: m("img/pivot-wheel.webp") },
      { key: "sprinklers", title: { en: "Even water at low pressure", ar: "ري متساوٍ بضغط منخفض" }, body: { en: "The sprinkler package is matched to your soil, crop and flow.", ar: "تُختار حزمة الرشاشات حسب تربتك ومحصولك وتدفق المياه." }, image: m("img/pivot-nozzles.webp") },
    ],
    storyPhotos: { hero: m("img/pivot-sunrise.webp"), wide: m("img/pivot-pink.webp"), specs: m("img/pivot-wheel.webp"), statement: m("gallery/02.webp") },
    apps: [
      { title: { en: "Vegetables", ar: "الخضروات" }, stat: "veg", body: { en: "Gentle, frequent watering close to the leaf.", ar: "ري لطيف ومتكرر قريب من الأوراق." }, image: m("gallery/03.webp") },
      { title: { en: "Alfalfa", ar: "البرسيم" }, stat: "alfalfa", body: { en: "Back to watering soon after each cut.", ar: "عودة سريعة إلى الري بعد كل حشّة." }, image: m("img/baler-pivot-2.webp") },
      { title: { en: "Wheat & barley", ar: "القمح والشعير" }, stat: "wheat", body: { en: "Light passes from sowing to grain fill.", ar: "مرات ري خفيفة من البذر حتى امتلاء الحبة." }, image: m("gallery/02.webp") },
      { title: { en: "Maize", ar: "الذرة" }, stat: "maize", body: { en: "Spans that clear a tall crop.", ar: "امتدادات ترتفع فوق المحصول الطويل." }, image: m("gallery/07.webp") },
    ],
    specs: [
      { label: { en: "Field size", ar: "مساحة الحقل" }, value: { en: "Up to 30 ha", ar: "حتى 30 هكتاراً" } },
      { label: { en: "Pipe diameter", ar: "قطر الأنبوب" }, value: "127 mm (5″)" },
      { label: { en: "Pivot point", ar: "نقطة المحور" }, value: "6⅝″" },
      { label: { en: "Longest span", ar: "أطول امتداد" }, value: "61.87 m" },
      { label: { en: "Longest machine", ar: "أقصى طول" }, value: { en: "812 m fixed, 658 m towable", ar: "812 م ثابت، 658 م قابل للقطر" } },
      { label: { en: "Slopes", ar: "المنحدرات" }, value: { en: "Up to 15%", ar: "حتى 15%" } },
      { label: { en: "Span joints", ar: "وصلات الامتدادات" }, value: { en: "Internal ball and socket", ar: "كروية داخلية" } },
      { label: { en: "Truss rods", ar: "قضبان الشد" }, value: { en: "5/8″ galvanised, forged heads", ar: "5/8 بوصة مجلفنة برؤوس مطروقة" } },
      { label: { en: "Gearbox", ar: "علبة التروس" }, value: "UMC 725GB" },
      { label: { en: "Tyres", ar: "الإطارات" }, value: { en: "Up to 14.9 × 24", ar: "حتى 14.9 × 24" } },
      { label: { en: "Control", ar: "التحكم" }, value: { en: "All Western panels, iControlRemote", ar: "جميع لوحات Western و iControlRemote" } },
    ],
    specsSource: { en: "Source: Western Small Field leaflet (SFP-ENG-18). Local specification may vary.", ar: "المصدر: Western Small Field leaflet (SFP-ENG-18). قد تختلف المواصفات المحلية." },
    faq: [
      { q: { en: "Is it right for my field?", ar: "هل يناسب حقلي؟" }, a: { en: "It's made for fields up to 30 hectares with low flow rates. Above that, the Western Center Pivot is usually the better choice. Send us your field size and we'll tell you.", ar: "صُمم للحقول حتى 30 هكتاراً بمعدلات تدفق منخفضة. ولما هو أكبر يكون Western Center Pivot غالباً الخيار الأفضل. أرسل لنا مساحة حقلك ونخبرك." } },
      { q: { en: "Can I move it between fields?", ar: "هل يمكنني نقله بين الحقول؟" }, a: { en: "Yes, if you order the towable version. A tractor pulls it from one pivot point to the next.", ar: "نعم، إذا طلبت النسخة القابلة للقطر، حيث يسحبها جرار من نقطة محور إلى أخرى." } },
      { q: { en: "Is it as strong as the big pivot?", ar: "هل هو بقوة المحور الكبير؟" }, a: { en: "It's lighter because it carries less water, not because bracing was removed. The legs keep their full bracing and the drive train is matched to the spans.", ar: "هو أخف لأنه يحمل مياهاً أقل، لا لأن الدعامات أُزيلت. تحتفظ الأرجل بدعاماتها الكاملة، ونظام الحركة متوافق مع الامتدادات." } },
      { q: { en: "Who installs and services it?", ar: "من يتولى التركيب والصيانة؟" }, a: { en: "Ghargrow does, from design to handover, with training for your operators and spare parts from our branches in Benghazi, Sabha and Jalu.", ar: "غرغار، من التصميم حتى التسليم، مع تدريب المشغلين وقطع الغيار من فروعنا في بنغازي وسبها وجالو." } },
    ],
  },
  {
    slug: "western-icontrol-standard",
    category: "irrigation",
    brand: "western",
    name: "iControl Standard",
    type: { en: "Pivot control panel", ar: "لوحة تحكم بالمحور" },
    summary: { en: "Western's straightforward control panel. Solid knobs and clear meters in a stainless steel enclosure, ready for iControlRemote when you want it.", ar: "لوحة تحكم بسيطة من Western. مقابض متينة وعدادات واضحة داخل صندوق من الفولاذ المقاوم للصدأ، وجاهزة لإضافة iControlRemote متى شئت." },
    image: m("img/icontrol-open.webp"),
    card: m("img/og-p-icontrol-standard.webp"),
    gallery: [m("img/icontrol-open.webp"), m("img/icontrol-field.webp"), m("img/part-icontrol-panel.webp"), m("img/part-icontrol-open.webp")],
    keySpec: { en: "Manual control · stainless steel", ar: "تحكم يدوي · فولاذ مقاوم للصدأ" },
    lineart: "/images/icontrol-lineart.webp",
    story: {
      tagline: { en: "Simple controls. Easy to trust.", ar: "تحكم بسيط يمكن الاعتماد عليه." },
      diffSub: { en: "An electromechanical panel with a real knob for every job. Supplied, fitted and serviced by Ghargrow, with official Western details.", ar: "لوحة كهروميكانيكية بمقبض حقيقي لكل مهمة. من توريد وتركيب وصيانة غرغار، بمعلومات Western الرسمية." },
      heading: { en: ["One panel,", "six reasons", "nobody needs", "the manual"], ar: ["لوحة واحدة،", "ستة أسباب", "تغنيك عن", "دليل التشغيل"] },
      builtTitle: { en: "Everything within reach.", ar: "كل شيء في متناول يدك." },
      builtSub: { en: "Open the door and the whole pivot is in front of you. Set the water, choose the direction, start it and go. Anyone on the farm can learn it in one visit.", ar: "افتح الباب لتجد المحور كله أمامك. اضبط المياه واختر الاتجاه ثم شغّله. يمكن لأي شخص في المزرعة تعلّمه في زيارة واحدة." },
      closeTitle: { en: "Take control of your pivot.", ar: "تحكّم بمحورك." },
      closeSub: { en: "Tell us which pivot you run. We'll confirm the right panel and options, then fit it and show your team how to use it.", ar: "أخبرنا بالمحور الذي تشغّله، ونحدد لك اللوحة والخيارات المناسبة، ثم نركّبها وندرّب فريقك عليها." },
      noun: { en: "control panel.", ar: "كل التحكم." },
    },
    stats: [
      { value: "8", icon: "dial", label: { en: "functions as standard", ar: "وظائف أساسية" }, note: { en: "Speed, direction, starting, safety stop, meters and an auxiliary switch.", ar: "السرعة والاتجاه والتشغيل وإيقاف الأمان والعدادات ومفتاح إضافي." } },
      { value: "3 s", icon: "shield", label: { en: "timed safety stop", ar: "إيقاف أمان مؤقت" }, note: { en: "If a tower falls out of line, the safety circuit shuts the machine down.", ar: "إذا خرج برج عن الاستقامة، توقف دائرة الأمان الآلة." } },
      { value: "4", icon: "plus", label: { en: "factory options", ar: "خيارات إضافية" }, note: { en: "Pressure start and stop, low-temperature stop, auto reverse and end gun control.", ar: "التشغيل والإيقاف بالضغط، والإيقاف عند البرودة، والعكس الآلي، والتحكم بالمدفع الطرفي." } },
    ],
    statement: { en: "No menus and no passwords. You turn a knob, and the pivot does what the label says.", ar: "لا قوائم ولا كلمات مرور. تدير المقبض فينفذ المحور ما هو مكتوب بجانبه." },
    statementBody: [
      { en: "The percentage timer is the one you'll use most. It sets how fast the pivot travels, and that decides how much water each pass puts down.", ar: "المؤقت النسبي هو أكثر ما ستستخدمه، فهو يحدد سرعة سير المحور، وبالتالي كمية المياه في كل دورة." },
      { en: "The switches beside it choose manual or automatic start, forward or reverse, and whether the pivot runs with water, with fertigation or dry.", ar: "وتختار المفاتيح بجانبه التشغيل اليدوي أو الآلي، والاتجاه للأمام أو الخلف، وسير المحور بالمياه أو بالتسميد أو دون مياه." },
    ],
    features: [
      { key: "steel", title: { en: "Stainless steel outside", ar: "فولاذ مقاوم للصدأ من الخارج" }, body: { en: "The enclosure protects the controls from sun, dust and spray.", ar: "يحمي الصندوق أجهزة التحكم من الشمس والغبار والرذاذ." }, image: m("img/icontrol-field.webp") },
      { key: "timer", title: { en: "Set the water with one dial", ar: "اضبط المياه بقرص واحد" }, body: { en: "The percentage timer controls speed, and speed controls depth.", ar: "يتحكم المؤقت النسبي بالسرعة، والسرعة تحدد عمق الري." }, image: m("img/part-timer.webp") },
      { key: "inside", title: { en: "Tidy wiring inside", ar: "توصيلات مرتبة من الداخل" }, body: { en: "Standard electrical parts make faults quicker to find and fix.", ar: "المكونات الكهربائية القياسية تسهّل اكتشاف الأعطال وإصلاحها." }, image: m("img/part-icontrol-open.webp") },
      { key: "auto", title: { en: "Restarts by itself", ar: "تعيد التشغيل تلقائياً" }, body: { en: "In automatic mode the pivot starts again when the voltage comes back.", ar: "في الوضع الآلي يعود المحور إلى العمل عند عودة الجهد الكهربائي." }, image: m("img/icontrol-open.webp") },
      { key: "contactors", title: { en: "Made for daily switching", ar: "مصممة للتشغيل اليومي" }, body: { en: "Robust contactors and knobs handle starts and stops all season.", ar: "ملامسات ومقابض متينة تتحمل التشغيل والإيقاف طوال الموسم." }, image: m("img/part-contactor.webp") },
      { key: "remote", title: { en: "Ready for your phone", ar: "جاهزة لهاتفك" }, body: { en: "Add iControlRemote later, with no further adjustment.", ar: "أضف iControlRemote لاحقاً دون أي تعديل إضافي." }, image: m("img/icontrol-sunset.webp") },
    ],
    storyPhotos: { hero: m("img/icontrol-sunset.webp"), wide: m("img/icontrol-field.webp"), specs: m("img/icontrol-open.webp"), statement: m("img/part-icontrol-panel.webp") },
    apps: [
      { title: { en: "Center pivots", ar: "المحاور المركزية" }, stat: "pivot", body: { en: "Speed, direction and safety for the full circle.", ar: "السرعة والاتجاه والأمان للدائرة الكاملة." }, image: m("img/pivot-spray.webp") },
      { title: { en: "Small fields", ar: "الحقول الصغيرة" }, stat: "small", body: { en: "A simple panel for a simple machine.", ar: "لوحة بسيطة لآلة بسيطة." }, image: m("img/pivot-sunrise.webp") },
      { title: { en: "Linear systems", ar: "الأنظمة الخطية" }, stat: "linear", body: { en: "Western's recommended panel for most linears.", ar: "اللوحة التي توصي بها Western لمعظم الأنظمة الخطية." }, image: m("img/linear-pivot.webp") },
      { title: { en: "Fertigation", ar: "التسميد بالري" }, stat: "fert", body: { en: "The auxiliary switch can run a fertigation pump.", ar: "يمكن للمفتاح الإضافي تشغيل مضخة التسميد." }, image: m("img/pivot-nozzles.webp") },
    ],
    specs: [
      { label: { en: "Type", ar: "النوع" }, value: { en: "Electromechanical, manual control", ar: "كهروميكانيكية بتحكم يدوي" } },
      { label: { en: "Enclosure", ar: "الصندوق" }, value: { en: "Stainless steel", ar: "فولاذ مقاوم للصدأ" } },
      { label: { en: "Speed control", ar: "التحكم بالسرعة" }, value: { en: "Percentage timer, 0 to 100%", ar: "مؤقت نسبي من 0 إلى 100%" } },
      { label: { en: "Start", ar: "التشغيل" }, value: { en: "Manual, or automatic by voltage", ar: "يدوي، أو آلي حسب الجهد" } },
      { label: { en: "Direction", ar: "الاتجاه" }, value: { en: "Forward and reverse", ar: "للأمام والخلف" } },
      { label: { en: "Safety stop", ar: "إيقاف الأمان" }, value: { en: "Timed, 3 seconds", ar: "مؤقت، 3 ثوانٍ" } },
      { label: { en: "Meters", ar: "العدادات" }, value: { en: "Voltmeter and hour meter", ar: "فولتميتر وعدّاد ساعات" } },
      { label: { en: "Auxiliary switch", ar: "المفتاح الإضافي" }, value: { en: "For a fertigation pump, for example", ar: "لمضخة التسميد مثلاً" } },
      { label: { en: "Options", ar: "الخيارات" }, value: { en: "Pressure start/stop, stop below 3 °C, auto reverse/stop, end gun", ar: "تشغيل وإيقاف بالضغط، إيقاف تحت 3 °م، عكس/إيقاف آلي، مدفع طرفي" } },
      { label: { en: "Remote control", ar: "التحكم عن بُعد" }, value: { en: "iControlRemote, optional", ar: "iControlRemote اختياري" } },
    ],
    specsSource: { en: "Source: Western iControl Standard leaflet (ICS-ENG-18). Local specification may vary.", ar: "المصدر: Western iControl Standard leaflet (ICS-ENG-18). قد تختلف المواصفات المحلية." },
    faq: [
      { q: { en: "Can I run it from my phone?", ar: "هل يمكنني تشغيلها من هاتفي؟" }, a: { en: "Yes, with the iControlRemote option. The panel takes it with no further adjustment, so you can add it now or later.", ar: "نعم، مع خيار iControlRemote. تقبله اللوحة دون أي تعديل إضافي، فيمكنك إضافته الآن أو لاحقاً." } },
      { q: { en: "How do I set the amount of water?", ar: "كيف أضبط كمية المياه؟" }, a: { en: "Turn the percentage timer. A lower setting moves the pivot more slowly and puts down more water. Your irrigation chart shows the depth for each setting.", ar: "أدر المؤقت النسبي. النسبة الأقل تُبطئ المحور وتزيد المياه. ويوضح جدول الري عمق المياه لكل نسبة." } },
      { q: { en: "What happens after a power cut?", ar: "ماذا يحدث بعد انقطاع الكهرباء؟" }, a: { en: "In automatic mode the pivot starts again when the voltage returns. In manual mode it waits for you.", ar: "في الوضع الآلي يعود المحور إلى العمل عند عودة الجهد. وفي الوضع اليدوي ينتظرك." } },
      { q: { en: "Who installs and services it?", ar: "من يتولى التركيب والصيانة؟" }, a: { en: "Ghargrow does, from design to handover, with training for your operators and spare parts from our branches in Benghazi, Sabha and Jalu.", ar: "غرغار، من التصميم حتى التسليم، مع تدريب المشغلين وقطع الغيار من فروعنا في بنغازي وسبها وجالو." } },
    ],
  },
  /* ───────────── Arcusin ───────────── */
  {
    slug: "arcusin-autostack-xp",
    category: "bale-handling",
    brand: "arcusin",
    name: "AutoStack XP",
    type: { en: "Bale collector-stacker", ar: "جامع ورافع بالات" },
    summary: {
      en: "Collects small square bales and builds tight stacks automatically — one operator clears the field.",
      ar: "يجمع البالات المربعة الصغيرة ويرصّها آلياً في كتل محكمة — سائق واحد يفرغ الحقل.",
    },
    image: m("img/bale-stack.webp"),
    card: m("img/og-p-autostack-xp.webp"),
    gallery: [m("img/bale-stack.webp"), m("img/bale-stack-2.webp")],
    flagship: true,
    keySpec: { en: "Collect · pack · stack", ar: "جمع · حزم · رصّ" },
    lineart: "/images/autostack-lineart.webp",
    story: {
      tagline: { en: "The field, cleared.", ar: "الحقل، نظيف." },
      diffSub: { en: "Picks up every small square bale behind the baler and leaves them in tight packs, ready for the truck.", ar: "يلتقط كل بالة مربعة صغيرة خلف المكبس ويتركها في حزم محكمة جاهزة للشاحنة." },
      heading: { en: ["One stacker,", "five reasons", "it earns", "its keep"], ar: ["رافعة واحدة،", "خمسة أسباب", "تجعلها", "تستحق مكانها"] },
      builtTitle: { en: "Built for baling day.", ar: "مصمم ليوم الكبس." },
      builtSub: { en: "Bales left in the sun lose value and block the next cut. The AutoStack XP follows the baler, gathers them as it goes and stacks them where the truck can reach, so the field is clear the same day.", ar: "البالات المتروكة تحت الشمس تفقد قيمتها وتؤخر الحشّة التالية. يتبع AutoStack XP المكبس ويجمعها أثناء سيره ويرصّها حيث تصل الشاحنة، فيُفرغ الحقل في اليوم نفسه." },
      closeSub: { en: "Talk to our team about the AutoStack XP, with delivery, training and parts included.", ar: "تحدث مع فريقنا عن AutoStack XP، مع التسليم والتدريب وقطع الغيار." },
      noun: { en: "stacker.", ar: "رافعة واحدة." },
    },
    stats: [
      { value: "1", label: { en: "operator", ar: "سائق" }, note: { en: "The tractor driver collects and stacks from the seat.", ar: "سائق الجرار يجمع ويرصّ من مقعده." }, icon: "target" },
      { value: "0", label: { en: "bales lifted by hand", ar: "بالة تُرفع باليد" }, note: { en: "No crew walking the field behind the baler.", ar: "لا حاجة لعمّال يسيرون في الحقل خلف المكبس." }, icon: "shield" },
      { value: "Packs", label: { en: "ready for the truck", ar: "جاهزة للشاحنة" }, note: { en: "Square, tight stacks that load and travel well.", ar: "كتل مربعة محكمة سهلة التحميل والنقل." }, icon: "plus" },
    ],
    statement: {
      en: "Every bale off the field the day it's made, without a crew.",
      ar: "كل بالة خارج الحقل في يوم كبسها، بلا طاقم عمّال.",
    },
    statementBody: [
      { en: "The AutoStack XP is towed behind a tractor. It picks up the bales the baler leaves, turns them, and builds them into packs on its bed.", ar: "يُقطر AutoStack XP خلف جرار، فيلتقط البالات التي يتركها المكبس ويديرها ويبنيها في حزم على سطحه." },
      { en: "When a pack is full it sets it down where you want it: at the field edge, by the track, or straight in the yard.", ar: "عندما تكتمل الحزمة يضعها حيث تريد: على حافة الحقل أو بجانب الطريق أو مباشرة في الساحة." },
    ],
    features: [
      { key: "pickup", title: { en: "Picks up every bale", ar: "يلتقط كل بالة" }, body: { en: "A low pick-up ramp lifts small square bales straight from the stubble, one after another.", ar: "منحدر التقاط منخفض يرفع البالات المربعة الصغيرة من الأرض واحدة تلو الأخرى." }, image: m("img/bale-stack-2.webp") },
      { key: "pack", title: { en: "Builds tight packs", ar: "يبني حزماً محكمة" }, body: { en: "Bales are turned and placed row by row into a square pack on the bed.", ar: "تُدار البالات وتوضع صفاً بعد صف في حزمة مربعة على السطح." }, image: m("img/bale-stack.webp") },
      { key: "unload", title: { en: "Sets the stack down", ar: "يضع الكتلة أرضاً" }, body: { en: "The bed tips up and stands the whole pack on the ground, ready to load.", ar: "يميل السطح ويضع الحزمة كاملة على الأرض جاهزة للتحميل." }, image: m("img/baler-pivot.webp") },
      { key: "one", title: { en: "One person, one tractor", ar: "شخص واحد وجرار واحد" }, body: { en: "No crew walking behind the baler: the driver clears the field alone.", ar: "لا طاقم يسير خلف المكبس: السائق يفرغ الحقل وحده." }, image: m("img/aerial-baler.webp") },
      { key: "parts", title: { en: "Backed by Ghargrow", ar: "بدعم غرغار" }, body: { en: "Set-up, operator training and parts come from our branches in Benghazi, Sabha and Jalu.", ar: "التجهيز وتدريب المشغلين وقطع الغيار من فروعنا في بنغازي وسبها وجالو." }, image: m("img/baler-pivot-3.webp") },
    ],
    apps: [
      { title: { en: "Behind the baler", ar: "خلف المكبس" }, stat: "1", body: { en: "Collects as the bales drop.", ar: "يجمع البالات فور سقوطها." }, image: m("img/aerial-baler-2.webp") },
      { title: { en: "Alfalfa under pivots", ar: "البرسيم تحت الري المحوري" }, stat: "0", body: { en: "The circle clear for the next cut.", ar: "الدائرة نظيفة للحشّة التالية." }, image: m("img/baler-pivot-2.webp") },
      { title: { en: "Stacks at the track", ar: "كتل على الطريق" }, stat: "Packs", body: { en: "Ready for the truck.", ar: "جاهزة للشاحنة." }, image: m("img/bale-stack.webp") },
      { title: { en: "Big farms", ar: "المزارع الكبيرة" }, stat: "XP", body: { en: "Hundreds of bales a day, one driver.", ar: "مئات البالات يومياً بسائق واحد." }, image: m("img/aerial-baler.webp") },
    ],
    faq: [
      { q: { en: "Which bales does it handle?", ar: "ما البالات التي يتعامل معها؟" }, a: { en: "Small square bales, like those from the CLAAS MARKANT. Tell us your bale size and we'll confirm the set-up.", ar: "البالات المربعة الصغيرة، مثل بالات CLAAS MARKANT. أخبرنا بمقاس بالاتك وسنؤكد الإعداد المناسب." } },
      { q: { en: "What tractor do I need?", ar: "ما الجرار الذي أحتاجه؟" }, a: { en: "A mid-size tractor with hydraulics. Our team checks your tractor before delivery.", ar: "جرار متوسط مع نظام هيدروليك، وسيتحقق فريقنا من جرارك قبل التسليم." } },
      { q: { en: "Do you offer training and service?", ar: "هل تقدمون التدريب والصيانة؟" }, a: { en: "Yes. We train the driver at handover and service the machine at our branches.", ar: "نعم. ندرّب السائق عند التسليم ونصون الآلة في فروعنا." } },
    ],
    storyPhotos: { hero: m("img/bale-stack.webp"), wide: m("img/aerial-baler-2.webp"), specs: m("img/bale-stack-2.webp"), statement: m("img/baler-pivot-3.webp") },
    specs: [
      { label: { en: "Bales", ar: "البالات" }, value: { en: "Small square", ar: "مربعة صغيرة" } },
      { label: { en: "Operation", ar: "التشغيل" }, value: { en: "Tractor-drawn, one operator", ar: "مقطور بجرار، سائق واحد" } },
      { label: { en: "Work", ar: "العمل" }, value: { en: "Collect, pack, stack", ar: "جمع، حزم، رصّ" } },
      { label: { en: "Unloading", ar: "التفريغ" }, value: { en: "Tipping bed, full pack", ar: "سطح قلّاب، حزمة كاملة" } },
      { label: { en: "Drive", ar: "التشغيل الهيدروليكي" }, value: { en: "Tractor hydraulics", ar: "هيدروليك الجرار" } },
      { label: { en: "Spare parts", ar: "قطع الغيار" }, value: { en: "Stocked by Ghargrow", ar: "متوفرة لدى غرغار" } },
    ],
    specsSource: { en: "Arcusin AutoStack XP. Pack size and capacity depend on bale size; ask our team for the local specification.", ar: "Arcusin AutoStack XP. يعتمد حجم الحزمة والسعة على مقاس البالة؛ اسأل فريقنا عن المواصفات المحلية." },
  },
  {
    slug: "arcusin-grabpack",
    category: "bale-handling",
    brand: "arcusin",
    name: "GrabPack",
    type: { en: "Bale grab", ar: "ماسك بالات" },
    summary: { en: "Loads packs of bales onto trucks fast and safely.", ar: "تحميل حزم البالات على الشاحنات بسرعة وأمان." },
    image: m("img/bale-stack-2.webp"),
    card: m("img/og-p-grabpack.webp"),
    gallery: [m("img/bale-stack-2.webp")],
    keySpec: { en: "Loader attachment", ar: "ملحق للودر" },
    lineart: "/images/grabpack-lineart.webp",
    story: {
      tagline: { en: "A whole pack in one lift.", ar: "حزمة كاملة في رفعة واحدة." },
      diffSub: { en: "A grab for your loader that picks up a full pack of small bales and places it on the truck in one move.", ar: "ماسك يُركّب على اللودر يرفع حزمة كاملة من البالات الصغيرة ويضعها على الشاحنة في حركة واحدة." },
      heading: { en: ["One grab,", "four reasons", "it earns", "its keep"], ar: ["ماسك واحد،", "أربعة أسباب", "تجعله", "يستحق مكانه"] },
      builtTitle: { en: "Built for loading day.", ar: "مصمم ليوم التحميل." },
      builtSub: { en: "Trucks waiting means money lost. The GrabPack lifts the packs the AutoStack builds and loads them without a single bale handled by hand.", ar: "انتظار الشاحنات يعني خسارة المال. يرفع GrabPack الحزم التي يبنيها AutoStack ويحمّلها دون لمس أي بالة باليد." },
      closeSub: { en: "Talk to our team about the GrabPack and the right fitting for your loader.", ar: "تحدث مع فريقنا عن GrabPack والتركيب المناسب للودر الخاص بك." },
      noun: { en: "grab.", ar: "ماسك واحد." },
    },
    stats: [
      { value: "1", label: { en: "lift per pack", ar: "رفعة لكل حزمة" }, note: { en: "The whole pack moves at once.", ar: "تتحرك الحزمة كاملة دفعة واحدة." }, icon: "target" },
      { value: "0", label: { en: "bales by hand", ar: "بالة باليد" }, note: { en: "No one climbing the truck to stack.", ar: "لا أحد يتسلق الشاحنة للرصّ." }, icon: "shield" },
      { value: "Loader", label: { en: "or telehandler", ar: "أو رافعة تلسكوبية" }, note: { en: "Fits the machine already in your yard.", ar: "يُركّب على الآلة الموجودة في ساحتك." }, icon: "plus" },
    ],
    statement: { en: "From stack to truck in a single move.", ar: "من الكتلة إلى الشاحنة في حركة واحدة." },
    statementBody: [
      { en: "Arms close around the pack and hold every row square, so it travels and lands intact.", ar: "تُطبق الأذرع على الحزمة وتثبت كل صف في مكانه، فتنتقل وتصل سليمة." },
      { en: "It works with the packs built by the AutoStack XP, so collecting and loading become one system.", ar: "يعمل مع الحزم التي يبنيها AutoStack XP، فيصبح الجمع والتحميل نظاماً واحداً." },
    ],
    features: [
      { key: "grip", title: { en: "Holds the pack square", ar: "يثبت الحزمة" }, body: { en: "Side arms clamp the whole pack, row by row, so nothing slips.", ar: "أذرع جانبية تُطبق على الحزمة كاملة صفاً بصف فلا ينزلق شيء." }, image: m("img/bale-stack-2.webp") },
      { key: "load", title: { en: "Fast truck loading", ar: "تحميل سريع للشاحنات" }, body: { en: "A full pack goes on the truck in one lift.", ar: "حزمة كاملة تُحمّل على الشاحنة في رفعة واحدة." }, image: m("img/bale-stack.webp") },
      { key: "fit", title: { en: "Fits your loader", ar: "يناسب اللودر لديك" }, body: { en: "Mounts on front loaders and telehandlers with the right bracket.", ar: "يُركّب على اللوادر الأمامية والرافعات التلسكوبية بالحامل المناسب." }, image: m("img/baler-pivot-2.webp") },
      { key: "system", title: { en: "Pairs with AutoStack", ar: "يكمل AutoStack" }, body: { en: "Collect with the AutoStack XP, load with the GrabPack.", ar: "اجمع بـ AutoStack XP وحمّل بـ GrabPack." }, image: m("img/aerial-baler.webp") },
    ],
    apps: [
      { title: { en: "Truck loading", ar: "تحميل الشاحنات" }, stat: "1", body: { en: "One lift per pack.", ar: "رفعة واحدة لكل حزمة." }, image: m("img/bale-stack-2.webp") },
      { title: { en: "Yard stacking", ar: "الرصّ في الساحة" }, stat: "0", body: { en: "Packs stay square.", ar: "الحزم تبقى مربعة." }, image: m("img/bale-stack.webp") },
      { title: { en: "Field edge", ar: "حافة الحقل" }, stat: "Loader", body: { en: "Clears the stacks fast.", ar: "يرفع الكتل بسرعة." }, image: m("img/baler-pivot.webp") },
      { title: { en: "Market days", ar: "أيام السوق" }, stat: "Packs", body: { en: "Hay out on time.", ar: "الدريس يخرج في موعده." }, image: m("img/aerial-baler-2.webp") },
    ],
    faq: [
      { q: { en: "Will it fit my loader?", ar: "هل يناسب اللودر لدي؟" }, a: { en: "Most front loaders and telehandlers, with the right bracket. Send us your machine model and we'll confirm.", ar: "معظم اللوادر الأمامية والرافعات التلسكوبية مع الحامل المناسب. أرسل لنا طراز آلتك وسنؤكد." } },
      { q: { en: "Do I need an AutoStack?", ar: "هل أحتاج AutoStack؟" }, a: { en: "It works best with AutoStack packs, which are built square and even.", ar: "يعمل بأفضل شكل مع حزم AutoStack لأنها مربعة ومتساوية." } },
      { q: { en: "Do you offer service?", ar: "هل تقدمون الصيانة؟" }, a: { en: "Yes, with parts and service from our branches in Benghazi, Sabha and Jalu.", ar: "نعم، مع قطع الغيار والصيانة من فروعنا في بنغازي وسبها وجالو." } },
    ],
    storyPhotos: { hero: m("img/bale-stack-2.webp"), wide: m("img/aerial-baler.webp"), specs: m("img/bale-stack.webp"), statement: m("img/baler-pivot.webp") },
    specs: [
      { label: { en: "Use", ar: "الاستخدام" }, value: { en: "Loading bale packs", ar: "تحميل حزم البالات" } },
      { label: { en: "Bales", ar: "البالات" }, value: { en: "Small square, in packs", ar: "مربعة صغيرة في حزم" } },
      { label: { en: "Mounting", ar: "التركيب" }, value: { en: "Front loader or telehandler", ar: "لودر أمامي أو رافعة تلسكوبية" } },
      { label: { en: "Drive", ar: "التشغيل" }, value: { en: "Loader hydraulics", ar: "هيدروليك اللودر" } },
      { label: { en: "Spare parts", ar: "قطع الغيار" }, value: { en: "Stocked by Ghargrow", ar: "متوفرة لدى غرغار" } },
    ],
    specsSource: { en: "Arcusin GrabPack. Bracket and capacity depend on your loader; ask our team for the local specification.", ar: "Arcusin GrabPack. يعتمد الحامل والسعة على اللودر لديك؛ اسأل فريقنا عن المواصفات المحلية." },
  },
  {
    slug: "arcusin-forstack",
    category: "bale-handling",
    brand: "arcusin",
    name: "ForStack",
    type: { en: "Bale stacking fork", ar: "شوكة رصّ البالات" },
    summary: { en: "Stacks and moves bale blocks in the yard or field.", ar: "رصّ ونقل كتل البالات في الساحة أو الحقل." },
    image: m("img/baler-pivot-2.webp"),
    card: m("img/og-p-forstack.webp"),
    gallery: [m("img/baler-pivot-2.webp")],
    keySpec: { en: "Yard & field stacking", ar: "رصّ في الساحة والحقل" },
    lineart: "/images/forstack-lineart.webp",
    story: {
      tagline: { en: "Stacks that stand.", ar: "كتل ثابتة." },
      diffSub: { en: "A stacking fork that moves whole blocks of bales and builds high, even stacks in the yard or at the field edge.", ar: "شوكة رصّ تنقل كتل البالات كاملة وتبني رصّات عالية ومتساوية في الساحة أو على حافة الحقل." },
      heading: { en: ["One fork,", "four reasons", "it earns", "its keep"], ar: ["شوكة واحدة،", "أربعة أسباب", "تجعلها", "تستحق مكانها"] },
      builtTitle: { en: "Built for the yard.", ar: "مصممة للساحة." },
      builtSub: { en: "Hay keeps its value when it's stacked well. The ForStack moves blocks of bales in one go and sets them high and square, so storage is tidy and the stack stays dry.", ar: "يحتفظ الدريس بقيمته عندما يُرصّ جيداً. تنقل ForStack كتل البالات دفعة واحدة وترصّها عالية ومربعة، فيبقى التخزين مرتباً والكومة جافة." },
      closeSub: { en: "Talk to our team about the ForStack and the right fitting for your machine.", ar: "تحدث مع فريقنا عن ForStack والتركيب المناسب لآلتك." },
      noun: { en: "fork.", ar: "شوكة واحدة." },
    },
    stats: [
      { value: "1", label: { en: "move per block", ar: "حركة لكل كتلة" }, note: { en: "A whole block of bales at once.", ar: "كتلة بالات كاملة دفعة واحدة." }, icon: "target" },
      { value: "High", label: { en: "even stacks", ar: "رصّات متساوية" }, note: { en: "Square stacks that stand and store well.", ar: "كتل مربعة ثابتة وسهلة التخزين." }, icon: "tower" },
      { value: "Yard", label: { en: "and field", ar: "والحقل" }, note: { en: "Works wherever the bales are.", ar: "تعمل أينما كانت البالات." }, icon: "globe" },
    ],
    statement: { en: "Tidy stacks keep hay dry, and dry hay keeps its price.", ar: "الرصّ المرتب يحفظ الدريس جافاً، والدريس الجاف يحتفظ بسعره." },
    statementBody: [
      { en: "Tines slide under the block and hold it level while it's lifted and placed.", ar: "تنزلق الأسنان تحت الكتلة وتبقيها مستوية أثناء الرفع والوضع." },
      { en: "Stacks go up square and tight, using less room in the yard and shedding the weather better.", ar: "ترتفع الكتل مربعة ومتماسكة، فتشغل مساحة أقل في الساحة وتقاوم الطقس بشكل أفضل." },
    ],
    features: [
      { key: "lift", title: { en: "Lifts whole blocks", ar: "يرفع كتلاً كاملة" }, body: { en: "Tines take a full block of bales in one go.", ar: "تأخذ الأسنان كتلة بالات كاملة دفعة واحدة." }, image: m("img/bale-stack.webp") },
      { key: "stack", title: { en: "Builds high stacks", ar: "يبني رصّات عالية" }, body: { en: "Blocks are placed square and level, layer on layer.", ar: "توضع الكتل مربعة ومستوية طبقة فوق طبقة." }, image: m("img/bale-stack-2.webp") },
      { key: "anywhere", title: { en: "Yard or field", ar: "الساحة أو الحقل" }, body: { en: "Move stacks at the field edge or into storage.", ar: "انقل الكتل على حافة الحقل أو إلى المخزن." }, image: m("img/baler-pivot-2.webp") },
      { key: "service", title: { en: "Backed by Ghargrow", ar: "بدعم غرغار" }, body: { en: "Fitting, training and parts from our branches.", ar: "التركيب والتدريب وقطع الغيار من فروعنا." }, image: m("img/baler-pivot-3.webp") },
    ],
    apps: [
      { title: { en: "Hay storage", ar: "تخزين الدريس" }, stat: "High", body: { en: "Square, tidy stacks.", ar: "كتل مربعة مرتبة." }, image: m("img/bale-stack.webp") },
      { title: { en: "Field edge", ar: "حافة الحقل" }, stat: "1", body: { en: "Whole blocks, one move.", ar: "كتل كاملة بحركة واحدة." }, image: m("img/baler-pivot-2.webp") },
      { title: { en: "Loading out", ar: "التحميل" }, stat: "Yard", body: { en: "Blocks to the truck.", ar: "الكتل إلى الشاحنة." }, image: m("img/bale-stack-2.webp") },
      { title: { en: "Every cut", ar: "كل حشّة" }, stat: "Field", body: { en: "All season long.", ar: "طوال الموسم." }, image: m("img/aerial-baler-2.webp") },
    ],
    faq: [
      { q: { en: "What machine does it fit?", ar: "على أي آلة تُركّب؟" }, a: { en: "Front loaders and telehandlers, with the right bracket. Send us your machine model and we'll confirm.", ar: "اللوادر الأمامية والرافعات التلسكوبية مع الحامل المناسب. أرسل لنا طراز آلتك وسنؤكد." } },
      { q: { en: "Which bales can it move?", ar: "ما البالات التي تنقلها؟" }, a: { en: "Blocks of small square bales, such as AutoStack packs.", ar: "كتل البالات المربعة الصغيرة، مثل حزم AutoStack." } },
      { q: { en: "Do you offer service?", ar: "هل تقدمون الصيانة؟" }, a: { en: "Yes, with parts and service from our branches in Benghazi, Sabha and Jalu.", ar: "نعم، مع قطع الغيار والصيانة من فروعنا في بنغازي وسبها وجالو." } },
    ],
    storyPhotos: { hero: m("img/baler-pivot-2.webp"), wide: m("img/aerial-baler-2.webp"), specs: m("img/bale-stack.webp"), statement: m("img/bale-stack-2.webp") },
    specs: [
      { label: { en: "Use", ar: "الاستخدام" }, value: { en: "Stacking bale blocks", ar: "رصّ كتل البالات" } },
      { label: { en: "Bales", ar: "البالات" }, value: { en: "Small square, in blocks", ar: "مربعة صغيرة في كتل" } },
      { label: { en: "Mounting", ar: "التركيب" }, value: { en: "Front loader or telehandler", ar: "لودر أمامي أو رافعة تلسكوبية" } },
      { label: { en: "Where", ar: "مكان العمل" }, value: { en: "Yard and field", ar: "الساحة والحقل" } },
      { label: { en: "Spare parts", ar: "قطع الغيار" }, value: { en: "Stocked by Ghargrow", ar: "متوفرة لدى غرغار" } },
    ],
    specsSource: { en: "Arcusin ForStack. Bracket and capacity depend on your machine; ask our team for the local specification.", ar: "Arcusin ForStack. يعتمد الحامل والسعة على آلتك؛ اسأل فريقنا عن المواصفات المحلية." },
  },
  /* ───────────── Seeds & fertilizers ───────────── */
  {
    slug: "alfalfa-seeds",
    category: "seeds-fertilizers",
    brand: "ghargrow",
    name: "Alfalfa Seeds",
    type: { en: "Forage seed", ar: "بذور أعلاف" },
    summary: {
      en: "Alfalfa seed for multi-cut, high-protein forage under pivot irrigation.",
      ar: "بذور برسيم لأعلاف عالية البروتين متعددة الحشّات تحت الري المحوري.",
    },
    image: m("img/seeds-alfalfa.webp"),
    card: m("img/og-p-alfalfa.webp"),
    gallery: [m("img/seeds-alfalfa.webp"), m("img/pivot-circles.webp")],
    keySpec: { en: "Multi-cut forage", ar: "علف متعدد الحشّات" },
    lineart: "/images/alfalfa-lineart.webp",
    story: {
      tagline: { en: "Cut after cut.", ar: "حشّة بعد حشّة." },
      diffSub: { en: "CUF 101 alfalfa, coated for a strong start, chosen for the heat and the pivots of Libyan farms.", ar: "برسيم CUF 101 مغلّف لبداية قوية، مختار لحرارة المزارع الليبية وريّها المحوري." },
      heading: { en: ["One seed,", "four reasons", "it earns", "its field"], ar: ["بذرة واحدة،", "أربعة أسباب", "تجعلها", "تستحق حقلها"] },
      builtTitle: { en: "Grown for the whole season.", ar: "تُزرع لكل الموسم." },
      builtSub: { en: "Alfalfa pays back cut after cut. Sow it under the pivot, keep the water coming, and it regrows fast through the warm months for forage, hay and the bale market.", ar: "يرد البرسيم قيمته حشّة بعد حشّة. ازرعه تحت المحور وحافظ على الري، فينمو سريعاً خلال الأشهر الدافئة للعلف والدريس وسوق البالات." },
      closeTitle: { en: "Sowing season is short.", ar: "موسم الزراعة قصير." },
      closeSub: { en: "Talk to our team about alfalfa seed for your pivots, with advice on rates and timing.", ar: "تحدث مع فريقنا عن بذور البرسيم لمحاورك، مع نصائح حول كمية البذار وتوقيته." },
      noun: { en: "bag.", ar: "كيس واحد." },
    },
    stats: [
      { value: "CUF 101", label: { en: "variety", ar: "صنف" }, note: { en: "A non-dormant alfalfa bred for hot, irrigated land.", ar: "برسيم غير ساكن مُستنبط للأراضي الحارة المروية." }, icon: "target" },
      { value: "50%", label: { en: "coated", ar: "مغلّف" }, note: { en: "The coating helps each seed get a strong start.", ar: "يساعد الغلاف كل بذرة على بداية قوية." }, icon: "shield" },
      { value: "25 kg", label: { en: "bag", ar: "كيس" }, note: { en: "Easy to handle and to load into the drill.", ar: "سهل الحمل والتعبئة في آلة البذر." }, icon: "plus" },
    ],
    statement: { en: "Forage that keeps coming back, cut after cut, under the pivot.", ar: "علف يعود مرة بعد مرة، حشّة بعد حشّة، تحت المحور." },
    statementBody: [
      { en: "CUF 101 is a non-dormant variety, so it keeps growing through the warm months instead of slowing down.", ar: "CUF 101 صنف غير ساكن، فيستمر في النمو خلال الأشهر الدافئة بدلاً من أن يتباطأ." },
      { en: "Ghargrow supplies the seed and the rest of the chain: pivots to water it, balers and stackers to bring it in.", ar: "توفر غرغار البذور وبقية السلسلة: محاور لريّه، ومكابس ورافعات لجمعه." },
    ],
    features: [
      { key: "variety", title: { en: "CUF 101", ar: "CUF 101" }, body: { en: "A proven non-dormant alfalfa for hot, irrigated farming.", ar: "برسيم غير ساكن مجرّب للزراعة المروية في المناطق الحارة." }, image: m("img/seeds-alfalfa.webp") },
      { key: "coating", title: { en: "Coated seed", ar: "بذور مغلّفة" }, body: { en: "A 50% coating protects the seed and helps it establish.", ar: "غلاف بنسبة 50% يحمي البذرة ويساعدها على التثبيت." }, image: m("img/pivot-spray.webp") },
      { key: "cuts", title: { en: "Many cuts a year", ar: "حشّات كثيرة في السنة" }, body: { en: "Fast regrowth under the pivot means more cuts each season.", ar: "النمو السريع تحت المحور يعني حشّات أكثر كل موسم." }, image: m("img/baler-pivot-3.webp") },
      { key: "advice", title: { en: "Advice in the field", ar: "إرشاد في الحقل" }, body: { en: "Our agronomists help with seed rates, timing and irrigation.", ar: "يساعدك مهندسونا الزراعيون في كمية البذار والتوقيت والري." }, image: m("img/agronomist.webp") },
    ],
    apps: [
      { title: { en: "Under pivots", ar: "تحت المحاور" }, stat: "CUF 101", body: { en: "Even stands, circle after circle.", ar: "نمو متساوٍ دائرة بعد دائرة." }, image: m("img/pivot-circles.webp") },
      { title: { en: "Hay for market", ar: "دريس للسوق" }, stat: "Cuts", body: { en: "Bales that sell.", ar: "بالات تُباع." }, image: m("img/bale-stack.webp") },
      { title: { en: "Green forage", ar: "علف أخضر" }, stat: "50%", body: { en: "High-protein feed.", ar: "علف عالي البروتين." }, image: m("img/aerial-baler.webp") },
      { title: { en: "Big farms", ar: "المزارع الكبيرة" }, stat: "25 kg", body: { en: "Supplied by the pallet.", ar: "يُورّد بالمنصّة." }, image: m("img/team-field.webp") },
    ],
    faq: [
      { q: { en: "How much seed do I need per hectare?", ar: "كم أحتاج من البذور للهكتار؟" }, a: { en: "It depends on your soil and irrigation. Our agronomists will recommend a seed rate for your pivots.", ar: "يعتمد ذلك على التربة والري. سيوصي مهندسونا الزراعيون بكمية البذار المناسبة لمحاورك." } },
      { q: { en: "When should I sow?", ar: "متى أزرع؟" }, a: { en: "Usually in autumn, once the heat eases. Ask our team for timing in your region.", ar: "عادة في الخريف بعد انخفاض الحرارة. اسأل فريقنا عن التوقيت المناسب في منطقتك." } },
      { q: { en: "Can you deliver?", ar: "هل توصّلون؟" }, a: { en: "Yes, from our branches in Benghazi, Sabha and Jalu, in 25 kg bags.", ar: "نعم، من فروعنا في بنغازي وسبها وجالو، في أكياس 25 كغ." } },
    ],
    storyPhotos: { hero: m("img/pivot-circles.webp"), wide: m("img/aerial-baler-2.webp"), specs: m("img/seeds-alfalfa.webp"), statement: m("img/seeds-alfalfa.webp") },
    specs: [
      { label: { en: "Crop", ar: "المحصول" }, value: { en: "Alfalfa (lucerne)", ar: "برسيم حجازي" } },
      { label: { en: "Variety", ar: "الصنف" }, value: "CUF 101" },
      { label: { en: "Dormancy", ar: "السكون" }, value: { en: "Non-dormant", ar: "غير ساكن" } },
      { label: { en: "Coating", ar: "التغليف" }, value: "50%" },
      { label: { en: "Bag", ar: "الكيس" }, value: { en: "25 kg net", ar: "25 كغ صافي" } },
      { label: { en: "Best for", ar: "الأنسب لـ" }, value: { en: "Irrigated forage, multi-cut", ar: "أعلاف مروية متعددة الحشّات" } },
    ],
    specsSource: { en: "From the Ghargrow bag label. Seed rate and timing depend on your soil and water; ask our agronomists.", ar: "من ملصق كيس غرغار. تعتمد كمية البذار والتوقيت على التربة والمياه؛ اسأل مهندسينا الزراعيين." },
  },
  {
    slug: "sulphur-bentonite-90",
    category: "seeds-fertilizers",
    brand: "ghargrow",
    name: "Sulphur Bentonite 90",
    type: { en: "Fertilizer", ar: "سماد" },
    summary: {
      en: "90% elemental sulphur granules that lower soil pH and unlock nutrients in alkaline soils.",
      ar: "حبيبات كبريت عنصري بنسبة 90% تخفض حموضة التربة وتحرر العناصر الغذائية في الترب القلوية.",
    },
    image: m("img/fertilizer.webp"),
    card: m("img/og-p-sulphur.webp"),
    gallery: [m("img/fertilizer.webp"), m("img/fertilizer-2.webp")],
    keySpec: { en: "90% sulphur", ar: "90% كبريت" },
    lineart: "/images/sulphur-lineart.webp",
    story: {
      tagline: { en: "Unlock your soil.", ar: "حرّر تربتك." },
      diffSub: { en: "Elemental sulphur with bentonite clay: it lowers pH where the soil is alkaline and frees the nutrients already in it.", ar: "كبريت عنصري مع طين البنتونيت: يخفض الحموضة حيث تكون التربة قلوية ويحرر العناصر الموجودة فيها." },
      heading: { en: ["One granule,", "four reasons", "it earns", "its place"], ar: ["حبيبة واحدة،", "أربعة أسباب", "تجعلها", "تستحق مكانها"] },
      builtTitle: { en: "Made for alkaline soils.", ar: "مصمم للترب القلوية." },
      builtSub: { en: "Much of Libya's farmland is alkaline, which locks up phosphorus, iron and zinc. Sulphur Bentonite 90 breaks down slowly in moist soil, bringing the pH down and making those nutrients available to the crop.", ar: "كثير من الأراضي الزراعية في ليبيا قلوية، مما يحبس الفوسفور والحديد والزنك. يتحلل Sulphur Bentonite 90 ببطء في التربة الرطبة، فيخفض الحموضة ويجعل هذه العناصر متاحة للمحصول." },
      closeTitle: { en: "Healthier soil, better crops.", ar: "تربة أفضل، محصول أفضل." },
      closeSub: { en: "Talk to our team about Sulphur Bentonite 90 and the right rate for your soil.", ar: "تحدث مع فريقنا عن Sulphur Bentonite 90 والكمية المناسبة لتربتك." },
      noun: { en: "bag.", ar: "كيس واحد." },
    },
    stats: [
      { value: "90%", label: { en: "elemental sulphur", ar: "كبريت عنصري" }, note: { en: "Concentrated, so less product does more.", ar: "مركّز، فكمية أقل تؤدي عملاً أكبر." }, icon: "target" },
      { value: "10%", label: { en: "bentonite clay", ar: "طين بنتونيت" }, note: { en: "Swells with water to break each granule apart in the soil.", ar: "ينتفخ بالماء فيفتت كل حبيبة في التربة." }, icon: "drop" },
      { value: "pH", label: { en: "brought down", ar: "تنخفض" }, note: { en: "Frees phosphorus, iron and zinc locked in alkaline soil.", ar: "يحرر الفوسفور والحديد والزنك المحبوسة في التربة القلوية." }, icon: "dial" },
    ],
    statement: { en: "The nutrients are already in your soil. Sulphur sets them free.", ar: "العناصر الغذائية موجودة في تربتك. الكبريت يحررها." },
    statementBody: [
      { en: "Each granule takes up water, the bentonite swells, and the sulphur spreads into fine particles that soil microbes turn into sulphate.", ar: "تمتص كل حبيبة الماء فينتفخ البنتونيت وينتشر الكبريت في جزيئات دقيقة تحولها ميكروبات التربة إلى كبريتات." },
      { en: "That slowly lowers pH around the roots and feeds the crop sulphur, which it needs for protein.", ar: "يخفض ذلك الحموضة حول الجذور تدريجياً ويغذي المحصول بالكبريت الذي يحتاجه لتكوين البروتين." },
    ],
    features: [
      { key: "sulphur", title: { en: "90% sulphur", ar: "90% كبريت" }, body: { en: "High-strength elemental sulphur for lasting effect.", ar: "كبريت عنصري عالي التركيز لتأثير طويل." }, image: m("img/fertilizer-2.webp") },
      { key: "ph", title: { en: "Lowers soil pH", ar: "يخفض حموضة التربة" }, body: { en: "Brings alkaline soil toward the range crops prefer.", ar: "يقرّب التربة القلوية من المدى الذي تفضله المحاصيل." }, image: m("img/pivot-circles.webp") },
      { key: "nutrients", title: { en: "Unlocks nutrients", ar: "يحرر العناصر" }, body: { en: "Makes phosphorus, iron and zinc available again.", ar: "يجعل الفوسفور والحديد والزنك متاحة من جديد." }, image: m("img/pivot-spray.webp") },
      { key: "advice", title: { en: "Advice in the field", ar: "إرشاد في الحقل" }, body: { en: "Our agronomists help you set the rate for your soil.", ar: "يساعدك مهندسونا الزراعيون في تحديد الكمية المناسبة لتربتك." }, image: m("img/agronomist.webp") },
    ],
    apps: [
      { title: { en: "Alkaline soils", ar: "الترب القلوية" }, stat: "pH", body: { en: "Brought into range.", ar: "تعود إلى المدى المناسب." }, image: m("img/aerial-field.webp") },
      { title: { en: "Alfalfa & forage", ar: "البرسيم والأعلاف" }, stat: "90%", body: { en: "Sulphur for protein.", ar: "كبريت للبروتين." }, image: m("img/pivot-circles.webp") },
      { title: { en: "Cereals", ar: "الحبوب" }, stat: "S", body: { en: "Stronger, greener crops.", ar: "محاصيل أقوى وأكثر خضرة." }, image: m("img/field-coast.webp") },
      { title: { en: "Under pivots", ar: "تحت المحاور" }, stat: "10%", body: { en: "Spread before watering.", ar: "يُنثر قبل الري." }, image: m("img/pivot-spray-2.webp") },
    ],
    faq: [
      { q: { en: "How much should I apply?", ar: "ما الكمية التي يجب استخدامها؟" }, a: { en: "It depends on your soil pH and crop. Our agronomists will recommend a rate after a soil test.", ar: "يعتمد ذلك على حموضة التربة والمحصول. سيوصي مهندسونا الزراعيون بالكمية بعد تحليل التربة." } },
      { q: { en: "When does it work?", ar: "متى يبدأ مفعوله؟" }, a: { en: "It works gradually as the granules break down in moist soil, so apply it ahead of the season.", ar: "يعمل تدريجياً مع تحلل الحبيبات في التربة الرطبة، لذا استخدمه قبل الموسم." } },
      { q: { en: "Can you deliver?", ar: "هل توصّلون؟" }, a: { en: "Yes, from our branches in Benghazi, Sabha and Jalu.", ar: "نعم، من فروعنا في بنغازي وسبها وجالو." } },
    ],
    storyPhotos: { hero: m("img/aerial-field.webp"), wide: m("img/pivot-circles.webp"), specs: m("img/fertilizer-2.webp"), statement: m("img/fertilizer-2.webp") },
    specs: [
      { label: { en: "Sulphur content", ar: "نسبة الكبريت" }, value: "90%" },
      { label: { en: "Carrier", ar: "المادة الحاملة" }, value: { en: "Bentonite clay", ar: "طين البنتونيت" } },
      { label: { en: "Form", ar: "الشكل" }, value: { en: "Granules", ar: "حبيبات" } },
      { label: { en: "Action", ar: "التأثير" }, value: { en: "Lowers soil pH, supplies sulphur", ar: "يخفض الحموضة ويوفر الكبريت" } },
      { label: { en: "Best for", ar: "الأنسب لـ" }, value: { en: "Alkaline soils", ar: "الترب القلوية" } },
    ],
    specsSource: { en: "Rate and timing depend on your soil test; ask our agronomists.", ar: "تعتمد الكمية والتوقيت على تحليل التربة؛ اسأل مهندسينا الزراعيين." },
  },
];

export const productsIn = (c: CategorySlug) => products.filter((p) => p.category === c);
export const findProduct = (slug: string) => products.find((p) => p.slug === slug);
export const findCategory = (slug: string) => categories.find((c) => c.slug === slug);
export const productHref = (p: Product) => `/products/${p.category}/${p.slug}`;

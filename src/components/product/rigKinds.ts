/** which 3D explorer rig each product page uses (kept apart from rigs.ts so server code doesn't pull in three.js) */
export type RigKind = "axion" | "arion" | "disco" | "liner" | "quadrant" | "markant" | "dominator" | "pivot" | "smallpivot" | "linear" | "icontrol" | "autostack" | "grabpack" | "forstack" | "alfalfa" | "sulphur";

export const RIG_BY_SLUG: Record<string, RigKind> = {
  "claas-axion-820": "axion",
  "claas-arion-640c": "arion",
  "claas-disco-9300": "disco",
  "claas-liner-2800": "liner",
  "claas-quadrant-5200-evo": "quadrant",
  "claas-markant-650": "markant",
  "claas-dominator-260": "dominator",
  "western-center-pivot": "pivot",
  "western-small-field-pivot": "smallpivot",
  "western-linear-pivot": "linear",
  "western-icontrol-standard": "icontrol",
  "arcusin-autostack-xp": "autostack",
  "arcusin-grabpack": "grabpack",
  "arcusin-forstack": "forstack",
  "alfalfa-seeds": "alfalfa",
  "sulphur-bentonite-90": "sulphur",
};

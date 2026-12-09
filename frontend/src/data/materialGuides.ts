export interface ResinCodeInfo {
  code: string;
  polymer: string;
  examples: string;
  recyclability: "Widely Recycled" | "Check Local Program" | "Rarely Recycled";
  prepTip: string;
}

export interface StreamDeepDive {
  slug: string;
  name: string;
  accentHex: string;
  acceptedItems: string[];
  avoidItems: string[];
  prepChecklist: string[];
}

export const PLASTIC_RESIN_CODES: ResinCodeInfo[] = [
  {
    code: "#1 PET",
    polymer: "Polyethylene Terephthalate",
    examples: "Water bottles, soda bottles, clear salad clamshells",
    recyclability: "Widely Recycled",
    prepTip: "Empty liquid completely, rinse lightly if sticky, and crush lengthwise.",
  },
  {
    code: "#2 HDPE",
    polymer: "High-Density Polyethylene",
    examples: "Milk jugs, detergent bottles, shampoo containers",
    recyclability: "Widely Recycled",
    prepTip: "Rinse out soap or dairy residue; leave labels on if firmly adhered.",
  },
  {
    code: "#3 PVC",
    polymer: "Polyvinyl Chloride",
    examples: "Blister packs, rigid pipes, shrink sleeves",
    recyclability: "Rarely Recycled",
    prepTip: "Keep out of curbside plastic bins unless a specialty recycler accepts it.",
  },
  {
    code: "#4 LDPE",
    polymer: "Low-Density Polyethylene",
    examples: "Bread bags, squeeze bottles, bubble wrap",
    recyclability: "Check Local Program",
    prepTip: "Bundle clean, dry films for dedicated retail film drop-off bins.",
  },
  {
    code: "#5 PP",
    polymer: "Polypropylene",
    examples: "Yogurt tubs, bottle caps, takeout containers",
    recyclability: "Widely Recycled",
    prepTip: "Wash away oils and food sauces before binning.",
  },
  {
    code: "#6 PS",
    polymer: "Polystyrene",
    examples: "Foam cups, packing peanuts, rigid disposable cutlery",
    recyclability: "Rarely Recycled",
    prepTip: "Avoid contamination; reuse clean packing foam or route to EPS drop-offs.",
  },
  {
    code: "#7 OTHER",
    polymer: "Mixed / Multi-Layer Plastics",
    examples: "Snack pouches, multilayer sachets, compostable bioplastics",
    recyclability: "Rarely Recycled",
    prepTip: "Do not mix multi-layer snack pouches with clean #1/#2 containers.",
  },
];

export const STREAM_DEEP_DIVES: StreamDeepDive[] = [
  {
    slug: "plastic",
    name: "Plastic",
    accentHex: "#2B6CB0",
    acceptedItems: [
      "PET (#1) beverage and water bottles",
      "HDPE (#2) milk jugs and household detergent bottles",
      "PP (#5) clean food tubs and rigid caps",
    ],
    avoidItems: [
      "Multi-layer metallic snack wrappers",
      "Containers with motor oil, paint, or pesticide residue",
      "Tangled plastic bags in single-stream sorting machinery",
    ],
    prepChecklist: [
      "Empty and lightly rinse food residue",
      "Keep dry to avoid wetting nearby paper streams",
      "Flatten large jugs to save collection space",
    ],
  },
  {
    slug: "metal",
    name: "Metal",
    accentHex: "#5C6B73",
    acceptedItems: [
      "Aluminum soda and sparkling water cans",
      "Steel and tin soup or vegetable cans",
      "Clean aluminum baking trays and balled foil",
    ],
    avoidItems: [
      "Pressurized aerosol cans that are not completely empty",
      "Paint cans with wet oil-based paint",
      "Lithium batteries or electronic circuit scrap (route to e-waste)",
    ],
    prepChecklist: [
      "Drain liquids and rinse food tins",
      "Tuck sharp steel lids safely inside the can",
      "Bunch clean foil into a fist-sized ball before binning",
    ],
  },
  {
    slug: "paper",
    name: "Paper",
    accentHex: "#A67C52",
    acceptedItems: [
      "Corrugated cardboard shipping boxes",
      "Office paper, notebooks, newspapers, and magazines",
      "Clean cereal boxes and paperboard sleeves",
    ],
    avoidItems: [
      "Grease-soaked pizza box bottoms",
      "Used paper towels, tissues, and waxed cups",
      "Thermal receipts coated with chemical dyes",
    ],
    prepChecklist: [
      "Flatten cardboard boxes completely",
      "Keep paper dry and protected from rain",
      "Remove plastic shipping tape or bubble-wrap liners",
    ],
  },
  {
    slug: "glass",
    name: "Glass",
    accentHex: "#245B45",
    acceptedItems: [
      "Clear, green, and amber beverage bottles",
      "Food jars (pasta sauce, pickles, jam)",
      "Cosmetic glass bottles once emptied",
    ],
    avoidItems: [
      "Ceramic mugs, porcelain plates, and Pyrex bakeware",
      "Window panes, mirrors, and incandescent/LED bulbs",
      "Loose unboxed broken glass shards",
    ],
    prepChecklist: [
      "Rinse jars lightly and remove metal screw lids",
      "Separate by color where bottle banks require it",
      "Wrap broken glass in thick cardboard and label clearly",
    ],
  },
  {
    slug: "organic-waste",
    name: "Organic Waste",
    accentHex: "#5E8B3D",
    acceptedItems: [
      "Fruit peels, vegetable trimmings, and stale bread",
      "Coffee grounds, paper tea bags (staple-free), and crushed eggshells",
      "Dry autumn leaves, grass clippings, and small twigs",
    ],
    avoidItems: [
      "Produce stickers, rubber bands, and plastic ties",
      "Meat, bones, and dairy in open backyard composters",
      "Pet waste or chemically treated lawn clippings",
    ],
    prepChecklist: [
      "Chop large stalks or melon rinds into smaller pieces",
      "Pair wet kitchen scraps with dry brown leaves or shredded cardboard",
      "Turn aerated piles every 7-14 days to prevent odors",
    ],
  },
];

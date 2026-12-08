export interface FlavourSize {
  label: string;
  shortLabel: string;
  volume: string;
  price: string;
  note: string;
}

export interface TastingNote {
  label: string;
  value: number; // 1-5
}

export interface Flavour {
  slug: string;
  number: string;
  name: string;
  heroLine1: string;
  heroLine2: string;
  poeticName: string;
  category: string;
  originPlace: [string, string];
  shortSubtitle: string;
  tagline: string;
  story: string;
  secondaryStory: string;
  ingredientsParts: { text: string; bold?: boolean }[];
  allergenMain: string;
  allergenTraces: string;
  servingParagraph: string;
  freshnessNote: string;
  price: string;
  cupImage: string;
  menuBgImage: string;
  detailBgImage: string;
  garnishImage: string;
  bobaImage: string;
  domeColor: string;
  drinkColor: string;
  ringTextColor: string;
  accentColor: string;
  softBg: string;
  ringText: string;
  /** Responsive sizing & letter-spacing so every flavour name spans dramatically behind the center cup */
  backdropFontSize: string;
  backdropTracking: string;
  sizes: FlavourSize[];
  ingredients: string[];
  allergens: string;
  bestServed: string[];
  originNote: string;
  tastingNotes: TastingNote[];
}

export const FLAVOURS: Flavour[] = [
  {
    slug: "green-apple",
    number: "01",
    name: "Green Apple",
    heroLine1: "GREEN APPLE",
    heroLine2: "MILKA BOO",
    poeticName: "Orchard Whisper",
    category: "Fruit Milk Tea",
    originPlace: ["Shaken Fresh", "Milka Boo Meadow"],
    shortSubtitle: "Crisp Orchard Apple & Velvet Milk",
    tagline: "Crisp, bright & orchard-fresh",
    story:
      "Bright, crisp, and irresistibly velvety—just like biting into a dew-kissed orchard apple folded into chilled meadow milk!",
    secondaryStory:
      "Each sip opens with a lively, zesty snap before melting into a silky dairy finish—playful, refreshing, and balanced like an early autumn breeze.",
    ingredientsParts: [
      { text: "Ingredients: " },
      { text: "farm-fresh whole meadow milk", bold: true },
      {
        text: ", cold-pressed Granny Smith green apple reduction, first-flush jasmine green tea infusion, hand-rolled brown sugar tapioca pearls, raw cane nectar, pinch of citrus zest.",
      },
    ],
    allergenMain: "Contains: milk (dairy)",
    allergenTraces:
      "Oat or almond milk available on request. Prepared in a studio that handles tree nuts, sesame, and soy.",
    servingParagraph:
      "Perfect as an afternoon refresher or paired with buttery shortbread, flaky croissants, or salted cream cheese foam. Best enjoyed ice-cold at 50% sweetness so the crisp orchard acidity shines. Give the cup three gentle swirls before piercing the seal to awaken the warm brown-sugar pearls resting at the base.",
    freshnessNote: "Shaken to Order · Enjoy within 2 hours chilled",
    price: "$6.25",
    cupImage: "/images/hand apple milkaboo.png",
    menuBgImage: "/images/menu-bg-green-apple.jpg",
    detailBgImage: "/images/green-apple-bg.jpg",
    garnishImage: "/images/applemilka1.png",
    bobaImage: "/images/Home/boba2.png",
    domeColor: "#1F4F35",
    drinkColor: "#7EB832",
    ringTextColor: "#C5E858",
    accentColor: "#3A7A42",
    softBg: "#E3F2D8",
    ringText: "WE PICK • WE SHAKE • WE POUR • GREEN APPLE • MILKA BOO • ",
    backdropFontSize: "clamp(2.8rem, 10.5vw, 10.8rem)",
    backdropTracking: "0.02em",
    sizes: [
      { label: "Regular", shortLabel: "450ml", volume: "450 ml", price: "$6.25", note: "Single cup, shaken to order" },
      { label: "Large", shortLabel: "650ml", volume: "650 ml", price: "$7.50", note: "Extra pearls & double orchard press" },
      { label: "Carafe", shortLabel: "1.2L", volume: "1.2 L", price: "$13.50", note: "Serves 2–3, sealed fresh" },
    ],
    ingredients: [
      "Farm-fresh whole meadow milk",
      "Cold-pressed Granny Smith green apple reduction",
      "First-flush jasmine green tea infusion",
      "Hand-rolled brown sugar tapioca pearls",
      "Raw cane nectar",
      "Pinch of citrus zest",
    ],
    allergens:
      "Contains dairy (milk). Plant-based oat or almond milk available upon request. Prepared in a kitchen that handles tree nuts and soy.",
    bestServed: [
      "Served ice-cold at 50% sweetness so the crisp apple acidity shines.",
      "Pairs wonderfully with buttery shortbread, flaky croissants, or salted cream cheese foam.",
      "Give the cup three gentle swirls before piercing the seal to awaken the warm pearls below.",
    ],
    originNote: "Crafted daily in small batches using real fruit reductions—never artificial syrups.",
    tastingNotes: [
      { label: "Crispness", value: 5 },
      { label: "Creaminess", value: 4 },
      { label: "Sweetness", value: 3 },
      { label: "Aroma", value: 4 },
    ],
  },
  {
    slug: "rose",
    number: "02",
    name: "Rose",
    heroLine1: "VELVET ROSE",
    heroLine2: "MILKA BOO",
    poeticName: "Sinfonia Rosa",
    category: "Botanical Signature",
    originPlace: ["Shaken Fresh", "Milka Boo Meadow"],
    shortSubtitle: "Damask Rose Petals & Velvet Milk",
    tagline: "Floral, velvety & enchanting",
    story:
      "Rich in floral notes and creamy warmth, like a blooming dawn garden: fragrant, silky, and unforgettable!",
    secondaryStory:
      "Delicate yet unmistakably rich, Sinfonia Rosa lingers on the palate with soft botanical notes—our most beloved meadow classic.",
    ingredientsParts: [
      { text: "Ingredients: " },
      { text: "farm-fresh whole meadow milk", bold: true },
      {
        text: ", slow-steeped damask rose petal infusion, Ceylon velvet black tea, honey-glazed dark tapioca pearls, natural beetroot blossom blush, organic cane sugar.",
      },
    ],
    allergenMain: "Contains: milk (dairy)",
    allergenTraces:
      "Oat milk substitution available on request. Prepared in a studio that handles tree nuts, sesame, and soy.",
    servingParagraph:
      "Best enjoyed chilled with regular ice to lift the fragrant damask rose bouquet. Pairs wonderfully with pistachio biscotti, vanilla madeleines, or delicate almond macarons. Try it with an extra spoonful of warm honey boba for a silky dessert cup, and swirl gently before your first sip.",
    freshnessNote: "Steeped Daily · Enjoy within 2 hours chilled",
    price: "$6.50",
    cupImage: "/images/hand.png",
    menuBgImage: "/images/menu-bg-rose.jpg",
    detailBgImage: "/images/rose-bg.jpg",
    garnishImage: "/images/Home/rosemilka1.png",
    bobaImage: "/images/Home/boba1.png",
    domeColor: "#6B2138",
    drinkColor: "#EC568E",
    ringTextColor: "#FF7DA8",
    accentColor: "#C83B68",
    softBg: "#FCE5ED",
    ringText: "WE STEEP • WE SHAKE • WE POUR • VELVET ROSE • MILKA BOO • ",
    backdropFontSize: "clamp(4.8rem, 18vw, 18.5rem)",
    backdropTracking: "0.14em",
    sizes: [
      { label: "Regular", shortLabel: "450ml", volume: "450 ml", price: "$6.50", note: "Single cup, shaken to order" },
      { label: "Large", shortLabel: "650ml", volume: "650 ml", price: "$7.75", note: "Extra pearls & floral cream cap" },
      { label: "Carafe", shortLabel: "1.2L", volume: "1.2 L", price: "$14.00", note: "Serves 2–3, sealed fresh" },
    ],
    ingredients: [
      "Farm-fresh whole meadow milk",
      "Slow-steeped damask rose petal infusion",
      "Ceylon velvet black tea",
      "Honey-glazed dark tapioca pearls",
      "Natural beetroot blossom blush",
      "Organic cane sugar",
    ],
    allergens:
      "Contains dairy (milk). Oat milk substitution available. Prepared in a studio that handles tree nuts and soy.",
    bestServed: [
      "Best enjoyed chilled with regular ice to lift the fragrant rose bouquet.",
      "Pairs beautifully with pistachio biscotti, vanilla madeleines, or almond macarons.",
      "Try with an extra spoonful of warm honey boba for a silky dessert cup.",
    ],
    originNote: "Infused with culinary-grade whole damask petals steeped fresh every morning.",
    tastingNotes: [
      { label: "Floral Aroma", value: 5 },
      { label: "Creaminess", value: 5 },
      { label: "Sweetness", value: 4 },
      { label: "Freshness", value: 4 },
    ],
  },
  {
    slug: "custard",
    number: "03",
    name: "Custard",
    heroLine1: "GOLDEN CUSTARD",
    heroLine2: "MILKA BOO",
    poeticName: "Golden Hearth",
    category: "Patisserie Classic",
    originPlace: ["Shaken Fresh", "Milka Boo Meadow"],
    shortSubtitle: "Silky Vanilla Custard & Burnt Caramel",
    tagline: "Velvety, caramelized & indulgent",
    story:
      "Silky as wobbly golden crème caramel, whisked with split Madagascar vanilla and warm burnt-sugar pearls!",
    secondaryStory:
      "Rich as a patisserie dessert yet light enough to sip effortlessly—Golden Hearth wraps every pearl in toasted sugar and Madagascar vanilla.",
    ingredientsParts: [
      { text: "Ingredients: " },
      { text: "farm-fresh whole meadow milk", bold: true },
      { text: ", house-whisked Madagascar vanilla bean custard (" },
      { text: "contains egg", bold: true },
      {
        text: "), burnt amber caramel drizzle, Assam roasted black tea, slow-cooked brown sugar tapioca pearls, pinch of flaky sea salt.",
      },
    ],
    allergenMain: "Contains: milk (dairy) and egg",
    allergenTraces:
      "Prepared in a studio that handles tree nuts, gluten, sesame, and soy.",
    servingParagraph:
      "Delicious either ice-cold or lightly chilled with less ice for a richer, dessert-like custard texture. Pairs wonderfully with espresso sablés, warm cinnamon brioche, or toasted hazelnut wafers. Sip straight from the bottom first to catch the warm caramel-glazed tapioca pearls.",
    freshnessNote: "Whisked Every Morning · Enjoy fresh chilled",
    price: "$6.50",
    cupImage: "/images/custard.png",
    menuBgImage: "/images/menu-bg-custard.jpg",
    detailBgImage: "/images/custard-bg.jpg",
    garnishImage: "/images/Home/boba1.png",
    bobaImage: "/images/Home/boba2.png",
    domeColor: "#633014",
    drinkColor: "#D79A3E",
    ringTextColor: "#F6B438",
    accentColor: "#C8671A",
    softBg: "#FDF0D5",
    ringText: "WE WHISK • WE SHAKE • WE POUR • GOLDEN CUSTARD • MILKA BOO • ",
    backdropFontSize: "clamp(3.8rem, 14.2vw, 14.5rem)",
    backdropTracking: "0.05em",
    sizes: [
      { label: "Regular", shortLabel: "450ml", volume: "450 ml", price: "$6.50", note: "Single cup, shaken to order" },
      { label: "Large", shortLabel: "650ml", volume: "650 ml", price: "$7.75", note: "Extra custard swirl & caramel pearls" },
      { label: "Carafe", shortLabel: "1.2L", volume: "1.2 L", price: "$14.00", note: "Serves 2–3, sealed fresh" },
    ],
    ingredients: [
      "Farm-fresh whole meadow milk",
      "House-whisked Madagascar vanilla bean custard",
      "Burnt amber caramel drizzle",
      "Assam roasted black tea",
      "Slow-cooked brown sugar tapioca pearls",
      "Pinch of flaky sea salt",
    ],
    allergens:
      "Contains dairy (milk) and egg (in house custard). Prepared in a kitchen that handles tree nuts and soy.",
    bestServed: [
      "Delicious either ice-cold or lightly chilled with less ice for a richer dessert texture.",
      "Pairs wonderfully with espresso sablés, cinnamon brioche, or toasted hazelnut wafers.",
      "Sip straight from the bottom first to catch the warm caramel-glazed boba pearls.",
    ],
    originNote: "Whisked fresh in-house with real split vanilla pods and slow-ambered sugar.",
    tastingNotes: [
      { label: "Creaminess", value: 5 },
      { label: "Caramel Richness", value: 5 },
      { label: "Sweetness", value: 4 },
      { label: "Warmth", value: 5 },
    ],
  },
  {
    slug: "blackcurrant",
    number: "04",
    name: "Blackcurrant",
    heroLine1: "BLACKCURRANT",
    heroLine2: "MILKA BOO",
    poeticName: "Wild Twilight",
    category: "Berry Reserve",
    originPlace: ["Shaken Fresh", "Milka Boo Meadow"],
    shortSubtitle: "Crushed Wild Blackcurrants & Cream",
    tagline: "Bold, jammy & vibrant",
    story:
      "Bold, jewel-toned, and lush with wild hedgerow berries: sweet-tart, velvety, and deeply refreshing!",
    secondaryStory:
      "Deep, fruity, and velvety all at once—Wild Twilight captures the lush hedgerow brightness of ripe blackcurrant berries in every sip.",
    ingredientsParts: [
      { text: "Ingredients: " },
      { text: "farm-fresh whole meadow milk", bold: true },
      {
        text: ", small-batch crushed wild blackcurrant reduction, roasted oolong tea base, double-boiled dark tapioca pearls, raw wildflower honey, touch of lemon juice.",
      },
    ],
    allergenMain: "Contains: milk (dairy)",
    allergenTraces:
      "Available with oat milk on request. Produced in a studio that handles tree nuts, sesame, and soy.",
    servingParagraph:
      "Exquisite at 75% sweetness with light ice for maximum jammy berry depth. Pairs effortlessly with dark chocolate tartlets, warm lemon scones, or vanilla cheesecake. Swirl the cup well before sipping to marble the deep violet blackcurrant compote through the chilled meadow milk.",
    freshnessNote: "Small-Batch Kettle Compote · Enjoy chilled",
    price: "$6.75",
    cupImage: "/images/black current.png",
    menuBgImage: "/images/menu-bg.jpg",
    detailBgImage: "/images/blackcurrant-bg.jpg",
    garnishImage: "/images/blackcurrentmilka1.png",
    bobaImage: "/images/Home/boba1.png",
    domeColor: "#3D1B58",
    drinkColor: "#8A3EC4",
    ringTextColor: "#D894FF",
    accentColor: "#7A3EA6",
    softBg: "#EDE0FA",
    ringText: "WE CRUSH • WE SHAKE • WE POUR • BLACKCURRANT • MILKA BOO • ",
    backdropFontSize: "clamp(2.6rem, 9.8vw, 10.2rem)",
    backdropTracking: "0.015em",
    sizes: [
      { label: "Regular", shortLabel: "450ml", volume: "450 ml", price: "$6.75", note: "Single cup, shaken to order" },
      { label: "Large", shortLabel: "650ml", volume: "650 ml", price: "$8.00", note: "Extra berry compote & pearls" },
      { label: "Carafe", shortLabel: "1.2L", volume: "1.2 L", price: "$14.50", note: "Serves 2–3, sealed fresh" },
    ],
    ingredients: [
      "Farm-fresh whole meadow milk",
      "Small-batch crushed wild blackcurrant reduction",
      "Roasted oolong tea base",
      "Double-boiled dark tapioca pearls",
      "Raw wildflower honey",
      "Touch of lemon juice",
    ],
    allergens:
      "Contains dairy (milk). Available with oat milk on request. Produced in a facility that handles tree nuts and soy.",
    bestServed: [
      "Exquisite at 75% sweetness with light ice for maximum jammy berry depth.",
      "Pairs effortlessly with dark chocolate tartlets, lemon scones, or vanilla cheesecake.",
      "Swirl well to marble the deep violet berry reduction through the fresh milk.",
    ],
    originNote: "Simmered slowly in small kettles to preserve natural anthocyanin color and berry brightness.",
    tastingNotes: [
      { label: "Berry Depth", value: 5 },
      { label: "Tartness", value: 4 },
      { label: "Creaminess", value: 4 },
      { label: "Sweetness", value: 4 },
    ],
  },
];

export function getFlavourBySlug(slug: string): Flavour | undefined {
  return FLAVOURS.find((f) => f.slug === slug);
}

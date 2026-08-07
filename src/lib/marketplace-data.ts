// Agrax Marketplace catalogue — produce listed by verified Agrax farms.
// Prices are in KES. `unit` is what the price refers to.

export type Product = {
  id: string;
  name: string;
  category: Category;
  emoji: string;
  price: number;
  unit: string;
  farm: string;
  county: string;
  stock: number;
  rating: number;
  reviews: number;
  tags: string[];
  verified: boolean;
  blurb: string;
};

export const categories = [
  "Fresh Vegetables",
  "Fruits",
  "Dairy & Eggs",
  "Honey & Hive",
  "Meat & Poultry",
  "Grains & Cereals",
  "Seedlings & Inputs",
] as const;

export type Category = (typeof categories)[number];

export const categoryMeta: Record<Category, { emoji: string; blurb: string }> = {
  "Fresh Vegetables": { emoji: "🥬", blurb: "Picked at dawn, delivered same day" },
  Fruits: { emoji: "🥑", blurb: "Export-grade orchard fruit" },
  "Dairy & Eggs": { emoji: "🥛", blurb: "Cold-chain milk, yoghurt and eggs" },
  "Honey & Hive": { emoji: "🍯", blurb: "Raw honey, wax and propolis" },
  "Meat & Poultry": { emoji: "🍗", blurb: "Traceable live and dressed stock" },
  "Grains & Cereals": { emoji: "🌾", blurb: "Dried, graded and bagged" },
  "Seedlings & Inputs": { emoji: "🌱", blurb: "Certified nursery stock and feed" },
};

export const products: Product[] = [
  { id: "AGX-1001", name: "Roma Tomatoes — Export Grade", category: "Fresh Vegetables", emoji: "🍅", price: 120, unit: "kg", farm: "Njoroge Horticulture", county: "Nakuru", stock: 480, rating: 4.8, reviews: 132, tags: ["Best seller"], verified: true, blurb: "Firm, low-moisture Roma tomatoes grown under drip irrigation in Naivasha. Graded for export, packed in 10kg crates." },
  { id: "AGX-1002", name: "Sukuma Wiki (Kale) — Farmer's Bundle", category: "Fresh Vegetables", emoji: "🥬", price: 80, unit: "bundle", farm: "Meru Green Farms", county: "Meru", stock: 260, rating: 4.6, reviews: 74, tags: [], verified: true, blurb: "Freshly cut kale bundles, harvested the morning of dispatch. Ideal for households and hotels." },
  { id: "AGX-1003", name: "Red Bulb Onions", category: "Fresh Vegetables", emoji: "🧅", price: 95, unit: "kg", farm: "Kibwezi Drylands Co-op", county: "Makueni", stock: 1200, rating: 4.4, reviews: 51, tags: [], verified: true, blurb: "Long-shelf-life red onions cured for 14 days. Sold in 25kg nets or loose by the kilo." },
  { id: "AGX-1004", name: "English Cucumbers — Greenhouse", category: "Fresh Vegetables", emoji: "🥒", price: 110, unit: "kg", farm: "Limuru Glasshouse", county: "Kiambu", stock: 180, rating: 4.7, reviews: 38, tags: ["New"], verified: true, blurb: "Seedless greenhouse cucumbers with a crisp bite, grown pesticide-light with IPM records attached." },

  { id: "AGX-2001", name: "Hass Avocado — Export Grade", category: "Fruits", emoji: "🥑", price: 230, unit: "kg", farm: "Kandara Orchards", county: "Murang'a", stock: 2400, rating: 4.9, reviews: 218, tags: ["Best seller", "Export"], verified: true, blurb: "GlobalG.A.P-style records on every tree block. Count 16–20, oil content tested before picking." },
  { id: "AGX-2002", name: "Apple Mangoes — Tray of 12", category: "Fruits", emoji: "🥭", price: 650, unit: "tray", farm: "Makueni Sunfruit", county: "Makueni", stock: 320, rating: 4.8, reviews: 96, tags: [], verified: true, blurb: "Tree-ripened apple mangoes, hand-picked and single-layer packed to prevent bruising." },
  { id: "AGX-2003", name: "Sweet Bananas — Bunch", category: "Fruits", emoji: "🍌", price: 420, unit: "bunch", farm: "Kisii Highland Farms", county: "Kisii", stock: 140, rating: 4.5, reviews: 44, tags: [], verified: true, blurb: "Medium bunches of sweet bananas cut green for transit and ripened on arrival." },
  { id: "AGX-2004", name: "Valencia Oranges", category: "Fruits", emoji: "🍊", price: 140, unit: "kg", farm: "Kandara Orchards", county: "Murang'a", stock: 760, rating: 4.3, reviews: 29, tags: [], verified: true, blurb: "Juicing-grade Valencia oranges with high brix, ideal for juice bars and grocers." },

  { id: "AGX-3001", name: "Fresh Whole Milk — Grade A", category: "Dairy & Eggs", emoji: "🥛", price: 65, unit: "litre", farm: "Sunrise Dairy Farm", county: "Uasin Gishu", stock: 1800, rating: 4.9, reviews: 305, tags: ["Best seller", "Cold chain"], verified: true, blurb: "Chilled to 4°C within 30 minutes of milking. Somatic cell counts logged per cow in Agrax." },
  { id: "AGX-3002", name: "Free-Range Eggs — Large Tray of 30", category: "Dairy & Eggs", emoji: "🥚", price: 540, unit: "tray", farm: "Kiambu Poultry Farm", county: "Kiambu", stock: 420, rating: 4.8, reviews: 187, tags: ["Best seller"], verified: true, blurb: "Large-grade eggs from free-range layers on a maize and soya ration. Collected and graded daily." },
  { id: "AGX-3003", name: "Natural Set Yoghurt — 2L", category: "Dairy & Eggs", emoji: "🍶", price: 480, unit: "2L tub", farm: "Sunrise Dairy Farm", county: "Uasin Gishu", stock: 96, rating: 4.6, reviews: 41, tags: [], verified: true, blurb: "Cultured on-farm from the same Grade A milk. No added thickeners, 10-day chilled shelf life." },
  { id: "AGX-3004", name: "Farmhouse Butter — 500g", category: "Dairy & Eggs", emoji: "🧈", price: 720, unit: "500g", farm: "Nyandarua Creamery", county: "Nyandarua", stock: 60, rating: 4.7, reviews: 22, tags: ["New"], verified: true, blurb: "Churned in small batches from cultured cream. Lightly salted, foil wrapped." },

  { id: "AGX-4001", name: "Raw Wildflower Honey — 500g Jar", category: "Honey & Hive", emoji: "🍯", price: 850, unit: "jar", farm: "Rift Valley Apiary", county: "Nakuru", stock: 240, rating: 4.9, reviews: 164, tags: ["Best seller"], verified: true, blurb: "Cold-extracted, unheated and unfiltered. Traceable to hive and forage season in Agrax." },
  { id: "AGX-4002", name: "Acacia Honey — 1kg Jar", category: "Honey & Hive", emoji: "🫙", price: 1550, unit: "jar", farm: "Baringo Bee Collective", county: "Baringo", stock: 110, rating: 4.8, reviews: 58, tags: ["Premium"], verified: true, blurb: "Light, slow-crystallising acacia honey harvested from KTBH hives in the Baringo lowlands." },
  { id: "AGX-4003", name: "Pure Beeswax Blocks — 1kg", category: "Honey & Hive", emoji: "🕯️", price: 1100, unit: "kg", farm: "Rift Valley Apiary", county: "Nakuru", stock: 70, rating: 4.5, reviews: 17, tags: [], verified: true, blurb: "Triple-filtered beeswax for cosmetics, candles and comb foundation." },
  { id: "AGX-4004", name: "Raw Propolis Tincture — 30ml", category: "Honey & Hive", emoji: "💧", price: 690, unit: "bottle", farm: "Baringo Bee Collective", county: "Baringo", stock: 55, rating: 4.4, reviews: 12, tags: [], verified: true, blurb: "Propolis harvested from strong colonies and extracted in food-grade alcohol." },

  { id: "AGX-5001", name: "Live Broiler Chicken — 1.8kg", category: "Meat & Poultry", emoji: "🐔", price: 620, unit: "bird", farm: "Kiambu Poultry Farm", county: "Kiambu", stock: 480, rating: 4.6, reviews: 88, tags: [], verified: true, blurb: "Five-week broilers raised on a certified finisher ration. Mortality and feed records available." },
  { id: "AGX-5002", name: "Dressed Chicken — Whole, Chilled", category: "Meat & Poultry", emoji: "🍗", price: 780, unit: "bird", farm: "Kiambu Poultry Farm", county: "Kiambu", stock: 220, rating: 4.7, reviews: 61, tags: ["Cold chain"], verified: true, blurb: "Slaughtered, cleaned and chilled the same morning. Vacuum packed for delivery." },
  { id: "AGX-5003", name: "Boer Goat — Live, 28-32kg", category: "Meat & Poultry", emoji: "🐐", price: 12500, unit: "head", farm: "Laikipia Rangeland Farm", county: "Laikipia", stock: 24, rating: 4.8, reviews: 19, tags: ["Premium"], verified: true, blurb: "Grass-finished Boer crosses with full vaccination and deworming history in Agrax." },
  { id: "AGX-5004", name: "Dorper Wool — Raw, Baled", category: "Meat & Poultry", emoji: "🐑", price: 380, unit: "kg", farm: "Laikipia Rangeland Farm", county: "Laikipia", stock: 300, rating: 4.2, reviews: 9, tags: [], verified: true, blurb: "Skirted raw wool baled at 40kg, sold by the kilo for spinners and processors." },

  { id: "AGX-6001", name: "Dry Maize Grain — 90kg Bag", category: "Grains & Cereals", emoji: "🌽", price: 4300, unit: "90kg bag", farm: "Trans Nzoia Grain Co", county: "Trans Nzoia", stock: 640, rating: 4.7, reviews: 112, tags: ["Best seller"], verified: true, blurb: "Dried to 13.5% moisture, aflatoxin tested and cleaned before bagging." },
  { id: "AGX-6002", name: "Climbing Beans — 50kg Bag", category: "Grains & Cereals", emoji: "🫘", price: 8200, unit: "50kg bag", farm: "Bungoma Pulse Farmers", county: "Bungoma", stock: 180, rating: 4.6, reviews: 47, tags: [], verified: true, blurb: "Hand-sorted climbing beans, uniform size, no stones or broken grain." },
  { id: "AGX-6003", name: "Wheat Grain — Milling Grade", category: "Grains & Cereals", emoji: "🌾", price: 52, unit: "kg", farm: "Narok Wheat Estates", county: "Narok", stock: 18000, rating: 4.5, reviews: 33, tags: [], verified: true, blurb: "Robin variety milling wheat with protein and hectolitre results per batch." },
  { id: "AGX-6004", name: "Rice — Pishori Aromatic, 25kg", category: "Grains & Cereals", emoji: "🍚", price: 5400, unit: "25kg bag", farm: "Mwea Rice Growers", county: "Kirinyaga", stock: 220, rating: 4.9, reviews: 141, tags: ["Premium"], verified: true, blurb: "Genuine Mwea Pishori, aged three months for aroma and grain strength." },

  { id: "AGX-7001", name: "Grafted Hass Avocado Seedling", category: "Seedlings & Inputs", emoji: "🌱", price: 320, unit: "seedling", farm: "Kandara Nursery", county: "Murang'a", stock: 1980, rating: 4.8, reviews: 205, tags: ["Best seller"], verified: true, blurb: "Grafted on Duke 7 rootstock, 12–18 months old, hardened off and ready to plant." },
  { id: "AGX-7002", name: "Macadamia Seedling — Beaumont", category: "Seedlings & Inputs", emoji: "🌳", price: 420, unit: "seedling", farm: "Kandara Nursery", county: "Murang'a", stock: 1100, rating: 4.6, reviews: 63, tags: [], verified: true, blurb: "Beaumont variety macadamia with strong taproot and verified graft union." },
  { id: "AGX-7003", name: "Dairy Meal (18% CP) — 70kg", category: "Seedlings & Inputs", emoji: "🌾", price: 2940, unit: "70kg bag", farm: "Agrax Inputs Depot", county: "Nakuru", stock: 340, rating 	: 4.5, reviews: 78, tags: [], verified: true, blurb: "High-energy dairy meal formulated for peak lactation. Bulk pricing on 20+ bags." },
  { id: "AGX-7004", name: "Layers Mash — 50kg", category: "Seedlings & Inputs", emoji: "🥣", price: 2650, unit: "50kg bag", farm: "Agrax Inputs Depot", county: "Nakuru", stock: 410, rating: 4.4, reviews: 52, tags: [], verified: true, blurb: "Balanced layers mash with calcium for shell strength. Delivered countrywide." },
];

export const counties = Array.from(new Set(products.map((p) => p.county))).sort();

export const KES = (n: number) =>
  `KES ${n.toLocaleString("en-KE", { maximumFractionDigits: 0 })}`;

/** WhatsApp number that receives marketplace order requests (digits only, country code first). */
export const WHATSAPP_NUMBER = "254700000000";

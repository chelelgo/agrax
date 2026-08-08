// Agrax Marketplace — classified listings from verified Agrax subscriber farms.
// All prices in KES.

export type CatKey =
  | "dairy" | "crops" | "vegetables" | "fruits" | "livestock" | "poultry"
  | "honey" | "seedlings" | "trees" | "ruminants" | "fishery" | "inputs";

export const CATEGORIES: { key: CatKey; emoji: string; label: string }[] = [
  { key: "dairy", emoji: "🥛", label: "Dairy & Milk" },
  { key: "crops", emoji: "🌽", label: "Crops & Grain" },
  { key: "vegetables", emoji: "🍅", label: "Vegetables" },
  { key: "fruits", emoji: "🍊", label: "Fruits" },
  { key: "livestock", emoji: "🐄", label: "Livestock" },
  { key: "poultry", emoji: "🐔", label: "Poultry & Eggs" },
  { key: "honey", emoji: "🍯", label: "Honey & Apiary" },
  { key: "seedlings", emoji: "🌱", label: "Seedlings" },
  { key: "trees", emoji: "🌳", label: "Trees & Orchards" },
  { key: "ruminants", emoji: "🐐", label: "Small Ruminants" },
  { key: "fishery", emoji: "🐟", label: "Fishery" },
  { key: "inputs", emoji: "🧴", label: "Farm Inputs" },
];

export const catMeta = (k: CatKey) => CATEGORIES.find((c) => c.key === k)!;

export const COUNTIES = [
  "Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo Marakwet", "Embu", "Garissa",
  "Homa Bay", "Isiolo", "Kajiado", "Kakamega", "Kericho", "Kiambu", "Kilifi",
  "Kirinyaga", "Kisii", "Kisumu", "Kitui", "Kwale", "Laikipia", "Lamu",
  "Machakos", "Makueni", "Mandera", "Marsabit", "Meru", "Migori", "Mombasa",
  "Murang'a", "Nairobi", "Nakuru", "Nandi", "Narok", "Nyamira", "Nyandarua",
  "Nyeri", "Samburu", "Siaya", "Taita Taveta", "Tana River", "Tharaka Nithi",
  "Trans Nzoia", "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot",
];

export type Listing = {
  id: string;
  name: string;
  category: CatKey;
  farm: string;
  town: string;
  county: string;
  price: number;
  unit: string;
  negotiable: boolean;
  availability: string;
  frequency: "One-time" | "Daily" | "Weekly" | "Monthly";
  postedDaysAgo: number;
  views: number;
  featured: boolean;
  verified: boolean;
  condition: string;
  tags: string[];
  description: string;
  memberSince: number;
  farmListings: number;
  rating: number;
};

export const KES = (n: number) => `KES ${n.toLocaleString("en-KE")}`;

export const posted = (d: number) =>
  d === 0 ? "Posted today" : d === 1 ? "Posted 1 day ago" : `Posted ${d} days ago`;

export const initials = (s: string) =>
  s.split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() ?? "").join("");

export const listings: Listing[] = [
  { id: "AGX-M-001", name: "Fresh Whole Milk — Grade A", category: "dairy", farm: "Sunrise Dairy", town: "Eldoret", county: "Uasin Gishu", price: 65, unit: "litre", negotiable: true, availability: "400 litres available weekly", frequency: "Weekly", postedDaysAgo: 2, views: 412, featured: false, verified: true, condition: "Fresh · Grade A", tags: ["Fresh", "Grade A", "Weekly supply", "Bulk available"], description: "Chilled to 4°C within 30 minutes of milking. Somatic cell counts and daily yields logged per cow in Agrax, so buyers can see exactly which herd the milk came from. Collection from farm gate or delivery within Eldoret town.", memberSince: 2026, farmListings: 12, rating: 4.8 },
  { id: "AGX-M-002", name: "Roma Tomatoes — Export Grade", category: "vegetables", farm: "Njoroge Horticulture", town: "Naivasha", county: "Nakuru", price: 120, unit: "kg", negotiable: true, availability: "800 kg available", frequency: "Weekly", postedDaysAgo: 1, views: 688, featured: true, verified: true, condition: "Freshly picked · Export grade", tags: ["Export grade", "Drip irrigated", "10kg crates"], description: "Firm, low-moisture Roma tomatoes grown under drip irrigation in Naivasha. Graded for export and packed in 10kg crates with spray records attached to every batch.", memberSince: 2026, farmListings: 8, rating: 4.7 },
  { id: "AGX-M-003", name: "Raw Wildflower Honey — 500g Jar", category: "honey", farm: "Rift Valley Apiary", town: "Naivasha", county: "Nakuru", price: 850, unit: "500g jar", negotiable: false, availability: "60 jars available", frequency: "Monthly", postedDaysAgo: 3, views: 254, featured: false, verified: true, condition: "Raw · Unheated", tags: ["Raw", "Unfiltered", "Traceable hive"], description: "Cold-extracted, unheated and unfiltered wildflower honey. Every jar traces back to a hive and forage season recorded in Agrax.", memberSince: 2026, farmListings: 5, rating: 4.9 },
  { id: "AGX-M-004", name: "Free-Range Eggs — Large", category: "poultry", farm: "Kiambu Poultry Farm", town: "Ruiru", county: "Kiambu", price: 18, unit: "egg", negotiable: true, availability: "2,000 eggs weekly", frequency: "Weekly", postedDaysAgo: 1, views: 903, featured: false, verified: true, condition: "Fresh · Large grade", tags: ["Free range", "Large grade", "Weekly supply"], description: "Large-grade eggs from free-range layers on a maize and soya ration. Collected, candled and graded daily with laying percentage tracked in Agrax.", memberSince: 2026, farmListings: 9, rating: 4.8 },
  { id: "AGX-M-005", name: "Fresh Kale — Farmer's Bundle", category: "crops", farm: "Meru Green Farms", town: "Meru", county: "Meru", price: 80, unit: "bundle", negotiable: false, availability: "300 bundles weekly", frequency: "Weekly", postedDaysAgo: 4, views: 171, featured: false, verified: true, condition: "Cut same morning", tags: ["Fresh cut", "Weekly supply"], description: "Freshly cut kale bundles harvested the morning of dispatch. Ideal for grocers, hotels and institutional kitchens.", memberSince: 2026, farmListings: 6, rating: 4.6 },
  { id: "AGX-M-006", name: "Hass Avocado Seedlings — Grafted", category: "seedlings", farm: "Muriuki Nursery", town: "Thika", county: "Kiambu", price: 350, unit: "seedling", negotiable: true, availability: "500 available", frequency: "One-time", postedDaysAgo: 5, views: 745, featured: true, verified: true, condition: "Hardened off · 12–18 months", tags: ["Grafted", "Duke 7 rootstock", "Bulk available"], description: "Grafted on Duke 7 rootstock, 12–18 months old, hardened off and ready to plant. Germination and graft-union records kept per nursery bed.", memberSince: 2026, farmListings: 11, rating: 4.8 },
  { id: "AGX-M-007", name: "Maize — Grade 1 Dry", category: "crops", farm: "Trans Nzoia Grain Co.", town: "Kitale", county: "Trans Nzoia", price: 45, unit: "kg", negotiable: true, availability: "5,000 kg available", frequency: "One-time", postedDaysAgo: 6, views: 522, featured: false, verified: true, condition: "13.5% moisture · Aflatoxin tested", tags: ["Grade 1", "Aflatoxin tested", "90kg bags"], description: "Dried to 13.5% moisture, cleaned, aflatoxin tested and bagged in 90kg sisal bags. Loading at the store in Kitale.", memberSince: 2026, farmListings: 4, rating: 4.7 },
  { id: "AGX-M-008", name: "Friesian Cross Heifer — 18 months", category: "livestock", farm: "Ol Kalou Livestock", town: "Ol Kalou", county: "Nyandarua", price: 85000, unit: "head", negotiable: true, availability: "3 available", frequency: "One-time", postedDaysAgo: 2, views: 336, featured: true, verified: true, condition: "In-calf ready · Vaccinated", tags: ["Friesian cross", "Vaccinated", "Full records"], description: "Well-grown Friesian cross heifers with complete vaccination, deworming and weight-gain history logged in Agrax. Dam lactation records available on request.", memberSince: 2026, farmListings: 7, rating: 4.9 },
  { id: "AGX-M-009", name: "Apple Mangoes — Tray of 12", category: "fruits", farm: "Makueni Sunfruit", town: "Wote", county: "Makueni", price: 650, unit: "tray", negotiable: false, availability: "320 trays available", frequency: "Weekly", postedDaysAgo: 3, views: 289, featured: false, verified: true, condition: "Tree-ripened", tags: ["Tree ripened", "Single layer packed"], description: "Tree-ripened apple mangoes, hand-picked and single-layer packed to prevent bruising during transit.", memberSince: 2026, farmListings: 3, rating: 4.8 },
  { id: "AGX-M-010", name: "Hass Avocado — Export Count 16/20", category: "fruits", farm: "Kandara Orchards", town: "Kandara", county: "Murang'a", price: 230, unit: "kg", negotiable: true, availability: "2,400 kg available", frequency: "Weekly", postedDaysAgo: 1, views: 1120, featured: true, verified: true, condition: "Export grade · Oil tested", tags: ["Export", "Oil content tested", "Block traceable"], description: "Block-level records on every tree. Oil content tested before picking, packed in 4kg export cartons.", memberSince: 2026, farmListings: 14, rating: 4.9 },
  { id: "AGX-M-011", name: "Boer Goat — Live, 28–32kg", category: "ruminants", farm: "Laikipia Rangeland Farm", town: "Nanyuki", county: "Laikipia", price: 12500, unit: "head", negotiable: true, availability: "24 available", frequency: "One-time", postedDaysAgo: 7, views: 198, featured: false, verified: true, condition: "Grass finished", tags: ["Boer cross", "Grass finished", "Vaccinated"], description: "Grass-finished Boer crosses with full vaccination and deworming history in Agrax. Transport arranged countrywide.", memberSince: 2026, farmListings: 6, rating: 4.7 },
  { id: "AGX-M-012", name: "Dorper Sheep — Breeding Ewes", category: "ruminants", farm: "Laikipia Rangeland Farm", town: "Nanyuki", county: "Laikipia", price: 14500, unit: "head", negotiable: true, availability: "18 available", frequency: "One-time", postedDaysAgo: 8, views: 142, featured: false, verified: true, condition: "Proven breeders", tags: ["Dorper", "Breeding stock"], description: "Proven Dorper breeding ewes with lambing history and body condition scores recorded per animal.", memberSince: 2026, farmListings: 6, rating: 4.6 },
  { id: "AGX-M-013", name: "Tilapia Fingerlings — Monosex", category: "fishery", farm: "Kisumu Aqua Ponds", town: "Ahero", county: "Kisumu", price: 12, unit: "fingerling", negotiable: true, availability: "40,000 available", frequency: "Monthly", postedDaysAgo: 4, views: 367, featured: false, verified: true, condition: "Monosex · 5–8g", tags: ["Monosex", "Hatchery raised", "Bulk available"], description: "Hatchery-raised monosex tilapia fingerlings, 5–8g, graded and counted before dispatch in oxygenated bags.", memberSince: 2026, farmListings: 5, rating: 4.5 },
  { id: "AGX-M-014", name: "Fresh Tilapia — Whole, Chilled", category: "fishery", farm: "Kisumu Aqua Ponds", town: "Ahero", county: "Kisumu", price: 480, unit: "kg", negotiable: false, availability: "600 kg weekly", frequency: "Weekly", postedDaysAgo: 2, views: 421, featured: false, verified: true, condition: "Chilled · Grade A", tags: ["Chilled", "Grade A", "Weekly supply"], description: "Pond-harvested tilapia, iced within the hour and delivered chilled to Kisumu and Nairobi buyers.", memberSince: 2026, farmListings: 5, rating: 4.6 },
  { id: "AGX-M-015", name: "Dairy Meal (18% CP) — 70kg", category: "inputs", farm: "Agrax Inputs Depot", town: "Nakuru", county: "Nakuru", price: 2940, unit: "70kg bag", negotiable: true, availability: "340 bags available", frequency: "Daily", postedDaysAgo: 1, views: 512, featured: false, verified: true, condition: "New stock", tags: ["18% CP", "Bulk pricing", "Countrywide delivery"], description: "High-energy dairy meal formulated for peak lactation. Bulk pricing from 20 bags, delivery countrywide.", memberSince: 2026, farmListings: 16, rating: 4.5 },
  { id: "AGX-M-016", name: "Layers Mash — 50kg", category: "inputs", farm: "Agrax Inputs Depot", town: "Nakuru", county: "Nakuru", price: 2650, unit: "50kg bag", negotiable: true, availability: "410 bags available", frequency: "Daily", postedDaysAgo: 1, views: 388, featured: false, verified: true, condition: "New stock", tags: ["Calcium fortified", "Bulk pricing"], description: "Balanced layers mash with added calcium for shell strength. Feed conversion benchmarks shared with buyers.", memberSince: 2026, farmListings: 16, rating: 4.4 },
  { id: "AGX-M-017", name: "Macadamia Seedling — Beaumont", category: "trees", farm: "Kandara Nursery", town: "Kandara", county: "Murang'a", price: 420, unit: "seedling", negotiable: false, availability: "1,100 available", frequency: "One-time", postedDaysAgo: 9, views: 233, featured: false, verified: true, condition: "Grafted · 12 months", tags: ["Beaumont", "Strong taproot"], description: "Beaumont variety macadamia with strong taproot and verified graft union, ready for orchard establishment.", memberSince: 2026, farmListings: 11, rating: 4.6 },
  { id: "AGX-M-018", name: "Mature Grevillea Trees — Timber", category: "trees", farm: "Nyeri Woodlot Estate", town: "Karatina", county: "Nyeri", price: 6500, unit: "tree", negotiable: true, availability: "220 trees available", frequency: "One-time", postedDaysAgo: 12, views: 129, featured: false, verified: true, condition: "12 years · Standing", tags: ["Timber", "Standing sale"], description: "Twelve-year-old grevillea standing timber, block mapped with girth measurements per tree in Agrax.", memberSince: 2026, farmListings: 2, rating: 4.4 },
  { id: "AGX-M-019", name: "Red Bulb Onions — Cured", category: "vegetables", farm: "Kibwezi Drylands Co-op", town: "Kibwezi", county: "Makueni", price: 95, unit: "kg", negotiable: true, availability: "1,200 kg available", frequency: "Weekly", postedDaysAgo: 5, views: 264, featured: false, verified: true, condition: "Cured 14 days", tags: ["Long shelf life", "25kg nets"], description: "Long-shelf-life red onions cured for 14 days, sold in 25kg nets or loose by the kilo.", memberSince: 2026, farmListings: 4, rating: 4.4 },
  { id: "AGX-M-020", name: "English Cucumbers — Greenhouse", category: "vegetables", farm: "Limuru Glasshouse", town: "Limuru", county: "Kiambu", price: 110, unit: "kg", negotiable: false, availability: "180 kg weekly", frequency: "Weekly", postedDaysAgo: 2, views: 187, featured: false, verified: true, condition: "Greenhouse grown", tags: ["Seedless", "IPM records"], description: "Seedless greenhouse cucumbers with a crisp bite, grown pesticide-light with IPM records attached.", memberSince: 2026, farmListings: 3, rating: 4.7 },
  { id: "AGX-M-021", name: "Natural Set Yoghurt — 2L Tub", category: "dairy", farm: "Sunrise Dairy", town: "Eldoret", county: "Uasin Gishu", price: 480, unit: "2L tub", negotiable: false, availability: "96 tubs weekly", frequency: "Weekly", postedDaysAgo: 3, views: 148, featured: false, verified: true, condition: "Chilled · 10-day shelf", tags: ["No thickeners", "Cold chain"], description: "Cultured on-farm from the same Grade A milk. No added thickeners, 10-day chilled shelf life.", memberSince: 2026, farmListings: 12, rating: 4.6 },
  { id: "AGX-M-022", name: "Dressed Chicken — Whole, Chilled", category: "poultry", farm: "Kiambu Poultry Farm", town: "Ruiru", county: "Kiambu", price: 780, unit: "bird", negotiable: true, availability: "220 birds weekly", frequency: "Weekly", postedDaysAgo: 2, views: 342, featured: false, verified: true, condition: "Chilled · Vacuum packed", tags: ["Cold chain", "Same-day dressed"], description: "Slaughtered, cleaned and chilled the same morning, then vacuum packed for delivery.", memberSince: 2026, farmListings: 9, rating: 4.7 },
  { id: "AGX-M-023", name: "Day-Old Chicks — Improved Kienyeji", category: "poultry", farm: "Nakuru Hatchery Works", town: "Nakuru", county: "Nakuru", price: 120, unit: "chick", negotiable: false, availability: "6,000 chicks weekly", frequency: "Weekly", postedDaysAgo: 1, views: 812, featured: true, verified: true, condition: "Vaccinated · Day-old", tags: ["Improved kienyeji", "Marek vaccinated"], description: "Improved kienyeji day-old chicks, Marek vaccinated at hatch, hatchability logged per setting.", memberSince: 2026, farmListings: 8, rating: 4.8 },
  { id: "AGX-M-024", name: "Beeswax Blocks — 1kg", category: "honey", farm: "Rift Valley Apiary", town: "Naivasha", county: "Nakuru", price: 1100, unit: "kg", negotiable: true, availability: "70 kg available", frequency: "Monthly", postedDaysAgo: 6, views: 96, featured: false, verified: true, condition: "Triple filtered", tags: ["Cosmetic grade", "Triple filtered"], description: "Triple-filtered beeswax for cosmetics, candles and comb foundation.", memberSince: 2026, farmListings: 5, rating: 4.5 },
  { id: "AGX-M-025", name: "Pishori Rice — Aromatic, 25kg", category: "crops", farm: "Mwea Rice Growers", town: "Mwea", county: "Kirinyaga", price: 5400, unit: "25kg bag", negotiable: true, availability: "220 bags available", frequency: "Monthly", postedDaysAgo: 4, views: 476, featured: false, verified: true, condition: "Aged 3 months", tags: ["Pishori", "Aged", "Bulk available"], description: "Genuine Mwea Pishori, aged three months for aroma and grain strength. Milled to order.", memberSince: 2026, farmListings: 5, rating: 4.9 },
  { id: "AGX-M-026", name: "Climbing Beans — 50kg Bag", category: "crops", farm: "Bungoma Pulse Farmers", town: "Bungoma", county: "Bungoma", price: 8200, unit: "50kg bag", negotiable: true, availability: "180 bags available", frequency: "One-time", postedDaysAgo: 10, views: 205, featured: false, verified: true, condition: "Hand sorted", tags: ["Hand sorted", "Uniform grade"], description: "Hand-sorted climbing beans of uniform size, free of stones and broken grain.", memberSince: 2026, farmListings: 3, rating: 4.6 },
  { id: "AGX-M-027", name: "Valencia Oranges — Juicing Grade", category: "fruits", farm: "Kandara Orchards", town: "Kandara", county: "Murang'a", price: 140, unit: "kg", negotiable: false, availability: "760 kg available", frequency: "Weekly", postedDaysAgo: 3, views: 158, featured: false, verified: true, condition: "High brix", tags: ["Juicing grade", "High brix"], description: "Juicing-grade Valencia oranges with high brix, ideal for juice bars and grocers.", memberSince: 2026, farmListings: 14, rating: 4.3 },
  { id: "AGX-M-028", name: "Ayrshire Bull Calf — 6 months", category: "livestock", farm: "Ol Kalou Livestock", town: "Ol Kalou", county: "Nyandarua", price: 42000, unit: "head", negotiable: true, availability: "2 available", frequency: "One-time", postedDaysAgo: 7, views: 121, featured: false, verified: true, condition: "Weaned · Vaccinated", tags: ["Ayrshire", "Pedigree records"], description: "Weaned Ayrshire bull calf from a high-yielding dam, with pedigree and health records in Agrax.", memberSince: 2026, farmListings: 7, rating: 4.7 },
  { id: "AGX-M-029", name: "Certified Potato Seed — Shangi", category: "inputs", farm: "Nyandarua Seed Farm", town: "Ol Joro Orok", county: "Nyandarua", price: 3800, unit: "50kg bag", negotiable: true, availability: "500 bags available", frequency: "Monthly", postedDaysAgo: 5, views: 398, featured: false, verified: true, condition: "Certified seed", tags: ["Certified", "Shangi", "Bulk available"], description: "KEPHIS-standard certified Shangi seed potato, size-graded and sprouted evenly for planting.", memberSince: 2026, farmListings: 6, rating: 4.6 },
  { id: "AGX-M-030", name: "Passion Fruit Seedlings — Purple", category: "seedlings", farm: "Meru Green Farms", town: "Meru", county: "Meru", price: 180, unit: "seedling", negotiable: false, availability: "2,300 available", frequency: "One-time", postedDaysAgo: 8, views: 274, featured: false, verified: true, condition: "Grafted · Hardened", tags: ["Grafted", "Disease screened"], description: "Purple passion grafted on KPF4 rootstock, screened for woodiness virus before dispatch.", memberSince: 2026, farmListings: 6, rating: 4.5 },
];

export const LOCATION_CARDS = [
  { county: "Nairobi", count: 198, emoji: "🏙️" },
  { county: "Nakuru", count: 142, emoji: "🌾" },
  { county: "Uasin Gishu", label: "Eldoret (Uasin Gishu)", count: 118, emoji: "🥛" },
  { county: "Kiambu", count: 96, emoji: "🌱" },
  { county: "Meru", count: 74, emoji: "🍃" },
  { county: "Kisumu", count: 58, emoji: "🐟" },
  { county: "Kakamega", count: 43, emoji: "🌽" },
  { county: "Machakos", count: 37, emoji: "🥭" },
];

export const TOTAL_LISTINGS = 847;

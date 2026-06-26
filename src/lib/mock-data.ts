// Mock data for AgriOS platform
export const farm = {
  name: "Greenfields Family Farm",
  location: "Nakuru, Kenya",
  acres: 142,
  established: 2014,
};

export type Role = "Farm Owner" | "Farm Manager" | "Field Worker" | "External Auditor";

export const roles: Role[] = ["Farm Owner", "Farm Manager", "Field Worker", "External Auditor"];

export const kpis = {
  totalExpenses: 48320,
  projectedRevenue: 124500,
  livestockCount: 87,
  activeAcreage: 96,
  hiveCount: 24,
  creditScore: 742,
};

export const cashFlow90Days = Array.from({ length: 13 }, (_, i) => {
  const week = i + 1;
  const base = 5000 + i * 380;
  return {
    week: `W${week}`,
    revenue: Math.round(base + Math.sin(i / 2) * 1800 + Math.random() * 1200),
    expenses: Math.round(3200 + Math.cos(i / 2.5) * 900 + Math.random() * 700),
  };
});

export const dailyProduction = Array.from({ length: 14 }, (_, i) => ({
  day: `D${i + 1}`,
  eggs: 180 + Math.round(Math.sin(i / 2) * 22 + Math.random() * 14),
  milkLiters: 92 + Math.round(Math.cos(i / 3) * 8 + Math.random() * 6),
}));

export const livestock = [
  { id: "CW-104", tag: "RFID-9981A2", species: "Dairy Cow", breed: "Friesian", age: "4y", status: "Lactating", health: "Healthy", lastVaccine: "2026-04-12" },
  { id: "CW-117", tag: "RFID-9981B7", species: "Dairy Cow", breed: "Jersey", age: "3y", status: "Pregnant", health: "Monitoring", lastVaccine: "2026-03-22" },
  { id: "CW-121", tag: "RFID-9981C3", species: "Dairy Cow", breed: "Friesian", age: "6y", status: "Lactating", health: "Mastitis Tx", lastVaccine: "2026-05-01" },
  { id: "BL-008", tag: "RFID-7782A1", species: "Bull", breed: "Boran", age: "5y", status: "Breeding", health: "Healthy", lastVaccine: "2026-02-15" },
  { id: "GT-201", tag: "RFID-5521D4", species: "Goat", breed: "Boer", age: "2y", status: "Pregnant", health: "Quarantine", lastVaccine: "2026-04-30" },
  { id: "GT-205", tag: "RFID-5521E9", species: "Goat", breed: "Boer", age: "2y", status: "Active", health: "Healthy", lastVaccine: "2026-04-30" },
  { id: "SH-310", tag: "RFID-3310F0", species: "Sheep", breed: "Dorper", age: "1y", status: "Active", health: "Healthy", lastVaccine: "2026-05-18" },
];

export const healthLogs = [
  { id: 1, animal: "CW-121", type: "Treatment", note: "Mastitis — Penicillin G, 7-day course", date: "2026-06-20" },
  { id: 2, animal: "CW-117", type: "AI", note: "Artificial insemination, sire DNK-441", date: "2026-06-18" },
  { id: 3, animal: "GT-201", type: "Quarantine", note: "Pre-kidding isolation pen 3", date: "2026-06-15" },
  { id: 4, animal: "SH-310", type: "Vaccine", note: "Foot & mouth booster", date: "2026-05-18" },
];

export const feedLog = [
  { animal: "Dairy herd", feedKg: 1240, gainKg: 158, fcr: 7.8 },
  { animal: "Goats", feedKg: 380, gainKg: 62, fcr: 6.1 },
  { animal: "Sheep", feedKg: 210, gainKg: 35, fcr: 6.0 },
  { animal: "Broiler batch B-12", feedKg: 540, gainKg: 305, fcr: 1.77 },
];

export const plots = [
  { id: "P-01", name: "North Maize Field", crop: "Maize H614", acres: 18, stage: "Growth", planted: "2026-04-02", expectedHarvest: "2026-08-18", health: 92 },
  { id: "P-02", name: "Riverside Beans", crop: "Climbing Beans", acres: 6, stage: "Harvested", planted: "2026-02-10", expectedHarvest: "2026-06-05", health: 88 },
  { id: "P-03", name: "Greenhouse A", crop: "Tomatoes", acres: 1.5, stage: "Growth", planted: "2026-05-12", expectedHarvest: "2026-08-01", health: 95 },
  { id: "P-04", name: "South Avocado Block", crop: "Hass Avocado", acres: 12, stage: "Growth", planted: "2023-09-10", expectedHarvest: "2026-09-22", health: 90 },
  { id: "P-05", name: "Seedbed #2", crop: "Kale Seedlings", acres: 0.5, stage: "Seedbed", planted: "2026-06-12", expectedHarvest: "2026-09-10", health: 97 },
  { id: "P-06", name: "Western Wheat", crop: "Wheat Robin", acres: 24, stage: "Sold", planted: "2025-11-20", expectedHarvest: "2026-04-22", health: 85 },
];

export const harvestBatches = [
  { id: "BCH-2026-0142", crop: "Climbing Beans", weightKg: 2480, harvested: "2026-06-05", plot: "P-02", listed: true, qr: "AGR-2026-0142-KE" },
  { id: "BCH-2026-0138", crop: "Wheat Robin", weightKg: 18200, harvested: "2026-04-22", plot: "P-06", listed: false, qr: "AGR-2026-0138-KE" },
  { id: "BCH-2026-0151", crop: "Honey - Wildflower", weightKg: 340, harvested: "2026-06-12", plot: "Apiary-1", listed: true, qr: "AGR-2026-0151-KE" },
];

export const poultryBatches = [
  { id: "B-12", type: "Broilers", count: 480, ageWeeks: 5, mortality: 1.2, feedKgDay: 78, status: "Growing" },
  { id: "B-09", type: "Layers", count: 720, ageWeeks: 32, mortality: 0.4, feedKgDay: 92, status: "Producing" },
  { id: "B-14", type: "Chicks", count: 1000, ageWeeks: 1, mortality: 0.8, feedKgDay: 18, status: "Brooding" },
];

export const eggCollection = Array.from({ length: 7 }, (_, i) => ({
  day: ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"][i],
  large: 320 + Math.round(Math.random() * 30),
  medium: 180 + Math.round(Math.random() * 22),
  small: 60 + Math.round(Math.random() * 15),
}));

export const apiaries = [
  { id: "AP-1", name: "Apiary Ridge", gps: "-0.3031, 36.0800", hives: 14, lastInspection: "2026-06-18", queenHealth: "Good", pests: "None" },
  { id: "AP-2", name: "Forest Edge", gps: "-0.3128, 36.0712", hives: 10, lastInspection: "2026-06-14", queenHealth: "Replaced", pests: "Wax moth (low)" },
];

export const hiveInspections = [
  { hive: "H-014", apiary: "AP-1", queen: "Sighted", supers: 3, pests: "None", date: "2026-06-18" },
  { hive: "H-007", apiary: "AP-1", queen: "Eggs only", supers: 2, pests: "Mites (treat)", date: "2026-06-18" },
  { hive: "H-021", apiary: "AP-2", queen: "Re-queened", supers: 4, pests: "None", date: "2026-06-14" },
];

export const honeyExtraction = [
  { batch: "HE-031", apiary: "AP-1", honeyKg: 184, waxKg: 6.2, date: "2026-06-12" },
  { batch: "HE-030", apiary: "AP-2", honeyKg: 156, waxKg: 5.4, date: "2026-05-28" },
];

export const marketplaceListings = [
  { batch: "BCH-2026-0142", crop: "Climbing Beans", qtyKg: 2480, askKgUSD: 1.2, views: 38, offers: 4 },
  { batch: "BCH-2026-0151", crop: "Wildflower Honey", qtyKg: 340, askKgUSD: 6.5, views: 72, offers: 9 },
];

// ===== Land Preparation =====
export const landPrep = [
  { plot: "P-01 · North Maize", steps: [
    { name: "Soil Testing", done: true, date: "2026-03-10", note: "pH 6.4, N-low — apply DAP" },
    { name: "Tilling / Ploughing", done: true, date: "2026-03-18", note: "Disc plough, 2 passes" },
    { name: "Basal Fertilizer", done: true, date: "2026-03-28", note: "DAP 50kg/ac" },
    { name: "Irrigation Setup", done: true, date: "2026-04-01", note: "Drip lines refurbished" },
  ]},
  { plot: "P-05 · Seedbed #2", steps: [
    { name: "Soil Testing", done: true, date: "2026-06-01", note: "Optimal" },
    { name: "Tilling / Ploughing", done: true, date: "2026-06-05", note: "Hand-tilled raised beds" },
    { name: "Basal Fertilizer", done: false, date: "", note: "Awaiting compost batch C-12" },
    { name: "Irrigation Setup", done: false, date: "", note: "Sprinklers pending" },
  ]},
  { plot: "P-07 · New East Block", steps: [
    { name: "Soil Testing", done: false, date: "", note: "Scheduled 2026-07-02" },
    { name: "Tilling / Ploughing", done: false, date: "", note: "" },
    { name: "Basal Fertilizer", done: false, date: "", note: "" },
    { name: "Irrigation Setup", done: false, date: "", note: "" },
  ]},
];

// ===== Crop lifecycle pipeline =====
export const cropLifecycle = [
  { phase: "Seedling / Nursery", crops: ["Kale Seedlings (P-05)", "Tomato F1 trays"], count: 2 },
  { phase: "Transplanting / Sowing", crops: ["Cabbage block (P-08)"], count: 1 },
  { phase: "Growth & Vegetative", crops: ["Maize H614 (P-01)", "Tomatoes GH (P-03)", "Hass Avocado (P-04)"], count: 3 },
  { phase: "Harvesting", crops: ["Climbing Beans (P-02)"], count: 1 },
  { phase: "Post-Harvest & Sales", crops: ["Wheat Robin (P-06)"], count: 1 },
];

export const vegetativeLogs = [
  { plot: "P-01", date: "2026-06-18", activity: "Weeding (rows 4–12)", operator: "S. Kamau" },
  { plot: "P-01", date: "2026-06-22", activity: "Spraying — Atrazine 1.5L/ha", operator: "S. Kamau" },
  { plot: "P-03", date: "2026-06-20", activity: "Topping & de-suckering", operator: "M. Wanjiru" },
  { plot: "P-04", date: "2026-06-15", activity: "Foliar feed — Zn + B", operator: "J. Otieno" },
];

// ===== Acre matrix =====
export const acreMatrix = Array.from({ length: 24 }, (_, i) => {
  const presets = [
    { crop: "Maize H614", days: 53, cost: 412 },
    { crop: "Hass Avocado", days: 88, cost: 318 },
    { crop: "Climbing Beans", days: 0, cost: 286 },
    { crop: "Wheat Robin", days: 0, cost: 198 },
    { crop: "Tomato GH", days: 36, cost: 612 },
    { crop: "Fallow", days: 0, cost: 28 },
    { crop: "Kale", days: 76, cost: 142 },
    { crop: "Citrus block", days: 120, cost: 244 },
  ];
  const p = presets[i % presets.length];
  return { id: `A-${String(i + 1).padStart(2, "0")}`, ...p };
});

// ===== Orchards & Nursery =====
export const orchardBlocks = [
  { id: "OB-01", name: "Hass Avocado — South", trees: 420, variety: "Hass", planted: "2023-09-10", pruned: "2026-05-12", grafted: "2024-03-01", canopy: 88, yearsToBearing: 0.3, status: "Bearing" },
  { id: "OB-02", name: "Macadamia Row", trees: 180, variety: "Beaumont", planted: "2022-06-04", pruned: "2026-04-22", grafted: "2023-01-12", canopy: 92, yearsToBearing: 0, status: "Bearing" },
  { id: "OB-03", name: "Citrus Grove", trees: 220, variety: "Valencia", planted: "2024-10-18", pruned: "2026-06-02", grafted: "2025-02-04", canopy: 74, yearsToBearing: 1.4, status: "Pre-bearing" },
  { id: "OB-04", name: "Mango Block", trees: 96, variety: "Apple Mango", planted: "2025-03-22", pruned: "2026-03-30", grafted: "2025-08-14", canopy: 62, yearsToBearing: 2.1, status: "Establishing" },
];

export const nurseryStock = [
  { id: "NS-01", species: "Hass Avocado", rootstock: "Duke 7", purchased: "2026-01-12", seeds: 2400, germinated: 2156, germRate: 89.8, bagged: 1980, soldYTD: 740, askUSD: 2.4 },
  { id: "NS-02", species: "Macadamia", rootstock: "Seedling", purchased: "2026-02-04", seeds: 1500, germinated: 1185, germRate: 79.0, bagged: 1100, soldYTD: 412, askUSD: 3.1 },
  { id: "NS-03", species: "Valencia Citrus", rootstock: "Rough Lemon", purchased: "2026-02-22", seeds: 1800, germinated: 1530, germRate: 85.0, bagged: 1420, soldYTD: 980, askUSD: 1.8 },
  { id: "NS-04", species: "Apple Mango", rootstock: "Local Polyembryonic", purchased: "2026-03-08", seeds: 900, germinated: 765, germRate: 85.0, bagged: 700, soldYTD: 220, askUSD: 2.2 },
];

export const fruitHarvest = [
  { batch: "FB-2026-018", orchard: "OB-01", fruit: "Hass Avocado", picked: "2026-06-20", export: 1840, local: 620, blemished: 96, totalKg: 2556 },
  { batch: "FB-2026-017", orchard: "OB-02", fruit: "Macadamia (NIS)", picked: "2026-06-12", export: 980, local: 240, blemished: 38, totalKg: 1258 },
  { batch: "FB-2026-016", orchard: "OB-03", fruit: "Valencia Orange", picked: "2026-06-05", export: 0, local: 720, blemished: 84, totalKg: 804 },
];

// ===== Poultry lifecycle expanded =====
export const flockLifecycle = [
  { stage: "Hatch / Arrival", count: 1000, batches: ["B-14"], tone: "honey" },
  { stage: "Brooding (0-3w)", count: 980, batches: ["B-14"], tone: "earth" },
  { stage: "Rearing (Pullets)", count: 0, batches: [], tone: "warning" },
  { stage: "Laying", count: 720, batches: ["B-09"], tone: "success" },
  { stage: "Broiler Grow-out", count: 480, batches: ["B-12"], tone: "primary" },
  { stage: "Molt / Cull", count: 38, batches: ["B-04 cull"], tone: "destructive" },
];

export const eggMatrix = Array.from({ length: 14 }, (_, i) => {
  const expected = 82;
  const drop = i >= 10 ? -14 : 0;
  const layPct = expected + drop + Math.round((Math.random() - 0.5) * 4);
  const hens = 720;
  const eggs = Math.round((hens * layPct) / 100);
  return {
    day: `D${i + 1}`,
    eggs,
    broken: 4 + Math.round(Math.random() * 3),
    large: Math.round(eggs * 0.55),
    medium: Math.round(eggs * 0.32),
    small: Math.round(eggs * 0.13),
    layPct,
    expected,
    feedKg: 92 + Math.round((Math.random() - 0.5) * 4),
  };
});

// ===== Apiary expansion =====
export const hiveColonies = [
  { id: "H-001", apiary: "AP-1", type: "Langstroth", queenAge: "1y", temperament: "Calm", supers: 3, varroa: 1, status: "Strong" },
  { id: "H-007", apiary: "AP-1", type: "Langstroth", queenAge: "2y", temperament: "Defensive", supers: 2, varroa: 6, status: "Treat" },
  { id: "H-014", apiary: "AP-1", type: "KTBH", queenAge: "0.5y", temperament: "Calm", supers: 3, varroa: 0, status: "Strong" },
  { id: "H-021", apiary: "AP-2", type: "Langstroth", queenAge: "0.2y", temperament: "Calm", supers: 4, varroa: 2, status: "Strong" },
  { id: "H-024", apiary: "AP-2", type: "KTBH", queenAge: "3y", temperament: "Aggressive", supers: 1, varroa: 9, status: "Re-queen" },
];

export const forageLog = [
  { date: "2026-06-01", flora: "Eucalyptus bloom", season: "Mid", swarmAlert: false, treatment: "" },
  { date: "2026-06-10", flora: "Sunflower fields (3km W)", season: "Peak", swarmAlert: true, treatment: "" },
  { date: "2026-06-18", flora: "Wildflower mix", season: "Late", swarmAlert: false, treatment: "Oxalic acid — AP-1 H-007" },
];

export const multiExtract = [
  { batch: "ME-041", date: "2026-06-22", honeyKg: 184, beeswaxKg: 6.2, propolisG: 240, royalJellyG: 38, routed: "Bottling line A" },
  { batch: "ME-040", date: "2026-06-08", honeyKg: 156, beeswaxKg: 5.4, propolisG: 180, royalJellyG: 22, routed: "Processing — wax" },
  { batch: "ME-039", date: "2026-05-24", honeyKg: 212, beeswaxKg: 7.1, propolisG: 320, royalJellyG: 51, routed: "Bottling line A" },
];

// ===== Feed inventory =====
export const feedInventory = [
  { sku: "FD-DM-01", name: "Dairy Meal (18% CP)", stockKg: 2840, reorderKg: 1500, dailyUseKg: 220, unitUSD: 0.42, supplier: "Unga Ltd" },
  { sku: "FD-LM-01", name: "Layers Mash", stockKg: 1620, reorderKg: 800, dailyUseKg: 92, unitUSD: 0.38, supplier: "Pembe Feeds" },
  { sku: "FD-BR-02", name: "Broiler Finisher", stockKg: 480, reorderKg: 600, dailyUseKg: 78, unitUSD: 0.51, supplier: "Sigma Feeds" },
  { sku: "FD-CH-01", name: "Chick Starter Crumble", stockKg: 920, reorderKg: 400, dailyUseKg: 18, unitUSD: 0.58, supplier: "Sigma Feeds" },
  { sku: "FD-GT-01", name: "Goat & Sheep Pellets", stockKg: 1180, reorderKg: 500, dailyUseKg: 36, unitUSD: 0.34, supplier: "Local Coop" },
  { sku: "FD-HY-01", name: "Lucerne Hay (bales)", stockKg: 3200, reorderKg: 1000, dailyUseKg: 140, unitUSD: 0.18, supplier: "Rift Hay Co" },
];

export const feedConsumers = [
  { module: "Dairy Herd", sku: "FD-DM-01", dailyKg: 220 },
  { module: "Dairy Herd", sku: "FD-HY-01", dailyKg: 140 },
  { module: "Layers (B-09)", sku: "FD-LM-01", dailyKg: 92 },
  { module: "Broilers (B-12)", sku: "FD-BR-02", dailyKg: 78 },
  { module: "Chicks (B-14)", sku: "FD-CH-01", dailyKg: 18 },
  { module: "Goats & Sheep", sku: "FD-GT-01", dailyKg: 36 },
];

// ===== Global Sales & Orders =====
export const salesOrders = [
  { id: "SO-2026-0412", buyer: "Nakuru Dairy Co-op", product: "Fresh Milk", qty: "1,840 L", valueUSD: 1288, status: "Dispatched", paid: true, date: "2026-06-24" },
  { id: "SO-2026-0411", buyer: "EuroFresh Exports", product: "Hass Avocado (Export)", qty: "1,840 kg", valueUSD: 4232, status: "In Transit", paid: false, date: "2026-06-23" },
  { id: "SO-2026-0410", buyer: "Greenleaf Nursery", product: "Avocado Seedlings", qty: "320 units", valueUSD: 768, status: "Ready", paid: true, date: "2026-06-22" },
  { id: "SO-2026-0409", buyer: "Hive & Hearth Co", product: "Wildflower Honey", qty: "180 kg", valueUSD: 1170, status: "Dispatched", paid: true, date: "2026-06-21" },
  { id: "SO-2026-0408", buyer: "Rift Valley Bakers", product: "Wheat Grain", qty: "8,200 kg", valueUSD: 3116, status: "Invoiced", paid: false, date: "2026-06-20" },
  { id: "SO-2026-0407", buyer: "Tropic Eggs Ltd", product: "Egg Crates (Large)", qty: "240 crates", valueUSD: 960, status: "Dispatched", paid: true, date: "2026-06-19" },
  { id: "SO-2026-0406", buyer: "Wool & Weave", product: "Wool (raw)", qty: "62 kg", valueUSD: 248, status: "Pending", paid: false, date: "2026-06-18" },
  { id: "SO-2026-0405", buyer: "Highland Butchery", product: "Live Goats (3)", qty: "3 head", valueUSD: 540, status: "Dispatched", paid: true, date: "2026-06-17" },
];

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

/**
 * Shapes returned by the backend domain API (server/src/entities).
 *
 * Numeric columns declared as Postgres `decimal` come back as strings from
 * TypeORM, so anything money- or quantity-shaped is typed `Numeric` and should
 * be run through `toNumber()` before arithmetic.
 */

export type Numeric = number | string;

export function toNumber(value: Numeric | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const n = typeof value === "number" ? value : parseFloat(value);
  return Number.isFinite(n) ? n : 0;
}

export type Uuid = string;
export type IsoDate = string;

// ===== Farms =====

export interface Farm {
  id: Uuid;
  organizationId: Uuid;
  name: string;
  description: string | null;
  ownerId: Uuid | null;
  address: string | null;
  latitude: Numeric | null;
  longitude: Numeric | null;
  totalAreaHectares: Numeric | null;
  timezone: string | null;
  createdAt: IsoDate;
  updatedAt: IsoDate;
  fields?: Field[];
}

export interface Field {
  id: Uuid;
  organizationId: Uuid;
  farmId: Uuid;
  name: string;
  description: string | null;
  areaHectares: Numeric | null;
  soilType: string | null;
  irrigationType: string | null;
  latitude: Numeric | null;
  longitude: Numeric | null;
  boundaryGeoJson: Record<string, unknown> | null;
  isActive: boolean;
  createdAt: IsoDate;
  updatedAt: IsoDate;
  farm?: Farm;
}

// ===== Crops =====

export type CropCycleStage =
  | "planned"
  | "planted"
  | "emerged"
  | "vegetative"
  | "flowering"
  | "fruiting"
  | "mature"
  | "harvested"
  | "failed";

export interface CropVariety {
  id: Uuid;
  organizationId: Uuid;
  name: string;
  cropType: string;
  description: string | null;
  daysToMaturity: number | null;
  daysToFlowering: number | null;
  expectedYieldKgPerHectare: Numeric | null;
  seedRateKgPerHectare: Numeric | null;
  characteristics: Record<string, unknown> | null;
  isActive: boolean;
  createdAt: IsoDate;
}

export interface CropCycle {
  id: Uuid;
  organizationId: Uuid;
  fieldId: Uuid;
  varietyId: Uuid;
  createdBy: Uuid;
  batchName: string | null;
  stage: CropCycleStage;
  plannedPlantDate: IsoDate | null;
  plantedAt: IsoDate | null;
  emergedAt: IsoDate | null;
  floweringAt: IsoDate | null;
  harvestedAt: IsoDate | null;
  plantedAreaHectares: number;
  plantPopulation: number;
  notes: string | null;
  createdAt: IsoDate;
  updatedAt: IsoDate;
  field?: Field;
  variety?: CropVariety;
  activities?: CropActivity[];
  harvests?: Harvest[];
}

export interface CropActivity {
  id: Uuid;
  organizationId: Uuid;
  cropCycleId: Uuid;
  activityType: string;
  description: string | null;
  inputs: Record<string, unknown> | null;
  cost: Numeric;
  performedBy: Uuid | null;
  performedAt: IsoDate;
  createdAt: IsoDate;
  cropCycle?: CropCycle;
  performer?: { id: Uuid; fullName: string | null };
}

// ===== Livestock =====

export type LivestockSpecies = "cattle" | "goat" | "sheep" | "pig" | "poultry" | "other";
export type AnimalSex = "male" | "female";
export type AnimalStatus = "active" | "sold" | "deceased" | "culled" | "quarantine";

export interface LivestockBreed {
  id: Uuid;
  organizationId: Uuid;
  name: string;
  species: LivestockSpecies;
  description: string | null;
  avgAdultWeightKg: Numeric | null;
  avgMilkYieldPerLactationKg: Numeric | null;
  avgEggsPerYear: number | null;
  isActive: boolean;
}

export interface LivestockGroup {
  id: Uuid;
  organizationId: Uuid;
  farmId: Uuid;
  name: string;
  description: string | null;
  species: LivestockSpecies;
  breedId: Uuid | null;
  animalCount: number;
  avgWeightKg: Numeric | null;
  isActive: boolean;
  farm?: Farm;
  breed?: LivestockBreed;
}

export interface Animal {
  id: Uuid;
  organizationId: Uuid;
  groupId: Uuid | null;
  farmId: Uuid;
  tagNumber: string;
  rfidTag: string | null;
  name: string | null;
  species: LivestockSpecies;
  breedId: Uuid | null;
  sex: AnimalSex;
  dateOfBirth: IsoDate | null;
  ageDays: number | null;
  currentWeightKg: Numeric | null;
  status: AnimalStatus;
  motherId: Uuid | null;
  fatherId: Uuid | null;
  metadata: Record<string, unknown> | null;
  createdAt: IsoDate;
  updatedAt: IsoDate;
  breed?: LivestockBreed;
  group?: LivestockGroup;
  farm?: Farm;
  healthLogs?: AnimalHealthLog[];
}

export interface AnimalHealthLog {
  id: Uuid;
  animalId: Uuid;
  organizationId: Uuid;
  logType: string;
  diagnosis: string | null;
  treatment: string | null;
  medications: Array<{
    name: string;
    dosage?: string;
    route?: string;
    frequency?: string;
    durationDays?: number;
  }> | null;
  veterinarian: string | null;
  cost: Numeric;
  loggedBy: Uuid | null;
  loggedAt: IsoDate;
  followUpAt: IsoDate | null;
  notes: string | null;
  animal?: Animal;
}

export interface AnimalProduction {
  id: Uuid;
  animalId: Uuid;
  organizationId: Uuid;
  productionType: string;
  quantity: Numeric;
  unit: string | null;
  qualityScore: Numeric | null;
  metadata: Record<string, unknown> | null;
  recordedBy: Uuid | null;
  recordedAt: IsoDate;
  animal?: Animal;
}

// ===== Harvests =====

export interface Harvest {
  id: Uuid;
  organizationId: Uuid;
  cropCycleId: Uuid;
  fieldId: Uuid;
  recordedBy: Uuid;
  quantity: Numeric;
  unit: string;
  moistureContent: Numeric | null;
  qualityGrade: Numeric | null;
  areaHarvestedHectares: Numeric | null;
  laborHours: Numeric;
  totalCost: Numeric;
  revenue: Numeric;
  notes: string | null;
  harvestedAt: IsoDate;
  createdAt: IsoDate;
  cropCycle?: CropCycle;
  field?: Field;
  sales?: HarvestSale[];
}

export interface HarvestSale {
  id: Uuid;
  organizationId: Uuid;
  harvestId: Uuid | null;
  buyer: string;
  quantity: Numeric;
  unit: string;
  pricePerUnit: Numeric;
  totalAmount: Numeric;
  paymentTerms: string | null;
  contractReference: string | null;
  recordedBy: Uuid | null;
  soldAt: IsoDate;
  createdAt: IsoDate;
  harvest?: Harvest;
}

// ===== Inventory =====

export interface InventoryItem {
  id: Uuid;
  organizationId: Uuid;
  name: string;
  description: string | null;
  sku: string;
  category: string;
  unit: string;
  unitCost: Numeric;
  unitPrice: Numeric;
  reorderLevel: Numeric;
  reorderQuantity: Numeric;
  specifications: Record<string, unknown> | null;
  isActive: boolean;
  stocks?: InventoryStock[];
}

export interface InventoryStock {
  id: Uuid;
  organizationId: Uuid;
  itemId: Uuid;
  farmId: Uuid | null;
  location: string | null;
  quantityOnHand: Numeric;
  quantityReserved: Numeric;
  quantityAvailable: Numeric;
  lastCountedAt: IsoDate | null;
  item?: InventoryItem;
  farm?: Farm;
}

export interface InventoryTransaction {
  id: Uuid;
  organizationId: Uuid;
  itemId: Uuid;
  farmId: Uuid | null;
  transactionType: string;
  quantity: Numeric;
  unitCost: Numeric;
  totalCost: Numeric;
  referenceType: string | null;
  referenceId: Uuid | null;
  performedBy: Uuid | null;
  notes: string | null;
  transactedAt: IsoDate;
  item?: InventoryItem;
}

export interface Supplier {
  id: Uuid;
  organizationId: Uuid;
  name: string;
  contactPerson: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  isActive: boolean;
}

export interface PurchaseOrder {
  id: Uuid;
  organizationId: Uuid;
  supplierId: Uuid;
  orderNumber: string;
  notes: string | null;
  status: string;
  subtotal: Numeric;
  taxAmount: Numeric;
  totalAmount: Numeric;
  orderDate: IsoDate;
  expectedDeliveryDate: IsoDate | null;
  receivedDate: IsoDate | null;
  supplier?: Supplier;
  items?: PurchaseOrderItem[];
}

export interface PurchaseOrderItem {
  id: Uuid;
  purchaseOrderId: Uuid;
  itemId: Uuid;
  quantity: Numeric;
  unitCost: Numeric;
  totalCost: Numeric;
  quantityReceived: Numeric;
  item?: InventoryItem;
}

// ===== Finance =====

export type TransactionType = "income" | "expense" | "transfer";

export interface FinancialTransaction {
  id: Uuid;
  organizationId: Uuid;
  farmId: Uuid | null;
  transactionType: TransactionType;
  category: string;
  subCategory: string | null;
  description: string;
  amount: Numeric;
  currency: string;
  exchangeRate: Numeric;
  amountBaseCurrency: Numeric;
  cropCycleId: Uuid | null;
  animalId: Uuid | null;
  harvestId: Uuid | null;
  vendorCustomer: string | null;
  paymentMethod: string | null;
  invoiceNumber: string | null;
  transactionDate: IsoDate;
  recordedBy: Uuid | null;
  isReconciled: boolean;
  notes: string | null;
  farm?: Farm;
}

export interface Account {
  id: Uuid;
  organizationId: Uuid;
  name: string;
  code: string;
  accountType: string;
  parentAccountId: Uuid | null;
  openingBalance: Numeric;
  currentBalance: Numeric;
  currency: string;
  isActive: boolean;
}

export interface Budget {
  id: Uuid;
  organizationId: Uuid;
  farmId: Uuid | null;
  name: string;
  fiscalYear: number;
  startDate: IsoDate;
  endDate: IsoDate;
  status: string;
  totalBudgetedIncome: Numeric;
  totalBudgetedExpense: Numeric;
  actualIncome: Numeric;
  actualExpense: Numeric;
  lines?: BudgetLine[];
  farm?: Farm;
}

export interface BudgetLine {
  id: Uuid;
  budgetId: Uuid;
  category: string;
  subCategory: string | null;
  budgetedAmount: Numeric;
  actualAmount: Numeric;
  notes: string | null;
}

export interface Asset {
  id: Uuid;
  organizationId: Uuid;
  farmId: Uuid | null;
  name: string;
  assetType: string;
  serialNumber: string | null;
  purchasePrice: Numeric;
  purchaseDate: IsoDate | null;
  usefulLifeYears: number | null;
  salvageValue: Numeric;
  depreciationMethod: string;
  accumulatedDepreciation: Numeric;
  currentValue: Numeric;
  location: string | null;
  condition: string | null;
  isActive: boolean;
  farm?: Farm;
}

export interface Loan {
  id: Uuid;
  organizationId: Uuid;
  lender: string;
  loanNumber: string;
  principalAmount: Numeric;
  interestRate: Numeric;
  interestType: string;
  termMonths: number;
  startDate: IsoDate;
  maturityDate: IsoDate;
  outstandingPrincipal: Numeric;
  totalInterestPaid: Numeric;
  status: string;
  purpose: string | null;
}

// ===== Tasks & labour =====

export type TaskStatus = "pending" | "in_progress" | "completed" | "cancelled" | "overdue";
export type TaskPriority = "low" | "medium" | "high" | "urgent";

export interface Task {
  id: Uuid;
  organizationId: Uuid;
  farmId: Uuid | null;
  fieldId: Uuid | null;
  cropCycleId: Uuid | null;
  animalId: Uuid | null;
  title: string;
  description: string | null;
  taskType: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignedToId: Uuid | null;
  createdById: Uuid | null;
  scheduledAt: IsoDate | null;
  startedAt: IsoDate | null;
  completedAt: IsoDate | null;
  dueAt: IsoDate | null;
  estimatedHours: Numeric | null;
  actualHours: Numeric | null;
  checklists: Array<{ item: string; completed: boolean }> | null;
  notes: string | null;
  farm?: Farm;
  field?: Field;
  assignee?: { id: Uuid; fullName: string | null };
}

export interface Worker {
  id: Uuid;
  organizationId: Uuid;
  userId: Uuid | null;
  employeeId: string;
  fullName: string | null;
  phone: string | null;
  email: string | null;
  role: string;
  employmentType: string;
  hireDate: IsoDate | null;
  status: string;
  hourlyRate: Numeric | null;
  monthlySalary: Numeric | null;
  skills: string[] | null;
}

export interface Attendance {
  id: Uuid;
  organizationId: Uuid;
  workerId: Uuid;
  date: IsoDate;
  checkIn: IsoDate | null;
  checkOut: IsoDate | null;
  hoursWorked: Numeric | null;
  overtimeHours: Numeric;
  status: string;
  worker?: Worker;
}

export interface Payroll {
  id: Uuid;
  organizationId: Uuid;
  workerId: Uuid;
  payPeriodStart: IsoDate;
  payPeriodEnd: IsoDate;
  basePay: Numeric;
  overtimePay: Numeric;
  bonuses: Numeric;
  deductions: Numeric;
  netPay: Numeric;
  status: string;
  paidAt: IsoDate | null;
  worker?: Worker;
}

// ===== Reports =====

export interface ReportRange {
  startDate: string | null;
  endDate: string | null;
}

export interface FinancialSummary {
  range: ReportRange;
  totals: {
    income: number;
    expense: number;
    netProfit: number;
    profitMargin: number;
  };
  byCategory: Array<{
    transactionType: TransactionType;
    category: string;
    total: number;
    count: number;
  }>;
  monthly: Array<{ month: string; income: number; expense: number; net: number }>;
}

export interface CropYieldReport {
  range: ReportRange;
  totals: {
    totalQuantity: number;
    totalRevenue: number;
    totalCost: number;
    grossMargin: number;
    totalLaborHours: number;
    harvestCount: number;
    cropCycles: number;
  };
  byCrop: Array<{
    variety: string | null;
    unit: string;
    totalQuantity: number;
    totalAreaHectares: number;
    yieldPerHectare: number | null;
    totalRevenue: number;
    totalCost: number;
    harvestCount: number;
  }>;
  byField: Array<{
    fieldId: Uuid;
    fieldName: string;
    unit: string;
    totalQuantity: number;
    totalAreaHectares: number;
    yieldPerHectare: number | null;
  }>;
}

export interface LivestockSummary {
  range: ReportRange;
  totals: { totalAnimals: number };
  bySpecies: Array<{
    species: LivestockSpecies;
    status: AnimalStatus;
    count: number;
    avgWeightKg: number | null;
  }>;
  production: Array<{
    productionType: string;
    unit: string | null;
    totalQuantity: number;
    avgQualityScore: number | null;
    recordCount: number;
  }>;
}

export interface InventoryValuation {
  totals: { totalValue: number; itemCount: number; lowStockCount: number };
  byCategory: Array<{
    category: string;
    quantityOnHand: number;
    value: number;
    itemCount: number;
  }>;
  lowStock: Array<{
    itemId: Uuid;
    itemName: string;
    sku: string;
    unit: string;
    quantityAvailable: number;
    reorderLevel: number;
    reorderQuantity: number;
  }>;
}

export interface LaborSummary {
  range: ReportRange;
  totals: {
    activeWorkers: number;
    totalHours: number;
    totalOvertimeHours: number;
    payroll: {
      basePay: number;
      overtimePay: number;
      bonuses: number;
      deductions: number;
      netPay: number;
    };
  };
  byWorker: Array<{
    workerId: Uuid;
    employeeId: string;
    fullName: string | null;
    hoursWorked: number;
    overtimeHours: number;
    daysRecorded: number;
  }>;
}

export interface DashboardReport {
  range: ReportRange;
  finance: { income: number; expense: number; netProfit: number };
  operations: {
    animals: number;
    cropCycles: number;
    activeWorkers: number;
    inventoryValue: number;
  };
  tasks: {
    byStatus: Array<{ status: TaskStatus; count: number }>;
    overdue: number;
  };
}

// ===== Apiary =====

export type HiveType = "langstroth" | "ktbh" | "warre" | "top_bar" | "other";
export type HiveStatus = "strong" | "building" | "treat" | "requeen" | "collapsed";
export type ForageSeason = "early" | "mid" | "peak" | "late" | "dearth";

export interface Apiary {
  id: Uuid;
  organizationId: Uuid;
  farmId: Uuid;
  name: string;
  description: string | null;
  latitude: Numeric | null;
  longitude: Numeric | null;
  lastInspectedAt: IsoDate | null;
  isActive: boolean;
  createdAt: IsoDate;
  updatedAt: IsoDate;
  farm?: Farm;
  hives?: Hive[];
  forageLogs?: ForageLog[];
  extractions?: HoneyExtraction[];
}

export interface Hive {
  id: Uuid;
  organizationId: Uuid;
  apiaryId: Uuid;
  code: string;
  hiveType: HiveType;
  queenInstalledAt: IsoDate | null;
  temperament: string | null;
  supers: number;
  varroaCount: Numeric;
  status: HiveStatus;
  notes: string | null;
  createdAt: IsoDate;
  updatedAt: IsoDate;
  apiary?: Apiary;
  inspections?: HiveInspection[];
}

export interface HiveInspection {
  id: Uuid;
  organizationId: Uuid;
  hiveId: Uuid;
  queenStatus: string | null;
  supers: number;
  pests: string | null;
  varroaCount: Numeric | null;
  treatment: string | null;
  notes: string | null;
  inspectedBy: Uuid | null;
  inspectedAt: IsoDate;
  hive?: Hive;
  inspector?: { id: Uuid; fullName: string | null };
}

export interface ForageLog {
  id: Uuid;
  organizationId: Uuid;
  apiaryId: Uuid;
  flora: string;
  season: ForageSeason;
  swarmAlert: boolean;
  treatment: string | null;
  notes: string | null;
  recordedAt: IsoDate;
  apiary?: Apiary;
}

export interface HoneyExtraction {
  id: Uuid;
  organizationId: Uuid;
  apiaryId: Uuid;
  batchCode: string;
  honeyKg: Numeric;
  beeswaxKg: Numeric;
  propolisGrams: Numeric;
  royalJellyGrams: Numeric;
  routedTo: string | null;
  recordedBy: Uuid | null;
  extractedAt: IsoDate;
  apiary?: Apiary;
}

// ===== Orchards & nursery =====

export type OrchardStatus =
  | "establishing"
  | "pre_bearing"
  | "bearing"
  | "declining"
  | "removed";

export interface OrchardBlock {
  id: Uuid;
  organizationId: Uuid;
  farmId: Uuid;
  fieldId: Uuid | null;
  name: string;
  variety: string;
  treeCount: number;
  plantedAt: IsoDate | null;
  graftedAt: IsoDate | null;
  lastPrunedAt: IsoDate | null;
  canopyPercent: Numeric | null;
  yearsToBearing: Numeric | null;
  status: OrchardStatus;
  notes: string | null;
  createdAt: IsoDate;
  updatedAt: IsoDate;
  farm?: Farm;
  field?: Field;
  harvests?: FruitHarvest[];
}

export interface NurseryStock {
  id: Uuid;
  organizationId: Uuid;
  farmId: Uuid;
  species: string;
  rootstock: string | null;
  purchasedAt: IsoDate | null;
  seedsSown: number;
  germinated: number;
  bagged: number;
  soldToDate: number;
  unitPrice: Numeric;
  notes: string | null;
  farm?: Farm;
}

export interface FruitHarvest {
  id: Uuid;
  organizationId: Uuid;
  orchardBlockId: Uuid;
  batchCode: string;
  exportKg: Numeric;
  localKg: Numeric;
  blemishedKg: Numeric;
  totalKg: Numeric;
  recordedBy: Uuid | null;
  pickedAt: IsoDate;
  notes: string | null;
  orchardBlock?: OrchardBlock;
}

// ===== Poultry =====

export type FlockType = "broiler" | "layer" | "chick" | "pullet" | "breeder" | "other";
export type FlockStage =
  | "arrival"
  | "brooding"
  | "rearing"
  | "laying"
  | "grow_out"
  | "molt"
  | "culled";

export interface Flock {
  id: Uuid;
  organizationId: Uuid;
  farmId: Uuid;
  code: string;
  flockType: FlockType;
  stage: FlockStage;
  breed: string | null;
  initialCount: number;
  currentCount: number;
  arrivedAt: IsoDate | null;
  feedKgPerDay: Numeric;
  notes: string | null;
  isActive: boolean;
  createdAt: IsoDate;
  updatedAt: IsoDate;
  farm?: Farm;
  eggCollections?: EggCollection[];
}

export interface EggCollection {
  id: Uuid;
  organizationId: Uuid;
  flockId: Uuid;
  large: number;
  medium: number;
  small: number;
  broken: number;
  totalEggs: number;
  feedKg: Numeric;
  recordedBy: Uuid | null;
  collectedAt: IsoDate;
  flock?: Flock;
}

// ===== Marketplace =====

export type ListingStatus = "draft" | "live" | "reserved" | "sold" | "withdrawn";

export interface MarketplaceListing {
  id: Uuid;
  organizationId: Uuid;
  harvestId: Uuid | null;
  title: string;
  category: string | null;
  description: string | null;
  quantity: Numeric;
  unit: string;
  askPricePerUnit: Numeric;
  currency: string;
  status: ListingStatus;
  viewCount: number;
  location: string | null;
  listedAt: IsoDate | null;
  createdBy: Uuid | null;
  createdAt: IsoDate;
  updatedAt: IsoDate;
  harvest?: Harvest;
}

import { useQuery, type UseQueryOptions } from "@tanstack/react-query";
import { api, type Query } from "@/lib/api";
import type {
  Animal,
  AnimalHealthLog,
  AnimalProduction,
  CropCycle,
  CropYieldReport,
  DashboardReport,
  FinancialSummary,
  Account,
  FinancialTransaction,
  Farm,
  Field,
  Harvest,
  HarvestSale,
  InventoryItem,
  InventoryStock,
  InventoryTransaction,
  InventoryValuation,
  LaborSummary,
  LivestockBreed,
  LivestockGroup,
  LivestockSummary,
  Loan,
  Task,
  Worker,
  Apiary,
  Hive,
  HiveInspection,
  ForageLog,
  HoneyExtraction,
  OrchardBlock,
  NurseryStock,
  FruitHarvest,
  Flock,
  EggCollection,
  MarketplaceListing,
} from "@/lib/api-types";

/**
 * The organization every domain request is scoped to. Domain routes fall back
 * to the caller's active organization when `organizationId` is omitted, but
 * queries still key on it so a switch refetches instead of serving stale data.
 */
export function useActiveOrganization() {
  const query = useQuery({
    queryKey: ["auth", "me"],
    queryFn: () => api.auth.me(),
    staleTime: 5 * 60 * 1000,
  });

  const organizationId: string | undefined =
    query.data?.user?.profile?.activeOrganizationId ?? undefined;

  return { organizationId, isLoading: query.isLoading, error: query.error };
}

/** Wraps a domain query so it only runs once an organization is known. */
function useOrgQuery<T>(
  key: unknown[],
  fetcher: (params: Query) => Promise<T>,
  params: Query = {},
  options?: Partial<UseQueryOptions<T>>,
) {
  const { organizationId, isLoading: orgLoading } = useActiveOrganization();

  const query = useQuery<T>({
    queryKey: [...key, organizationId, params],
    queryFn: () => fetcher({ organizationId, ...params }),
    enabled: !!organizationId,
    ...options,
  });

  return { ...query, isLoading: orgLoading || query.isLoading, organizationId };
}

// ===== Reports =====

export const useDashboardReport = (params: Query = {}) =>
  useOrgQuery<DashboardReport>(["reports", "dashboard"], api.reports.dashboard, params);

export const useFinancialSummary = (params: Query = {}) =>
  useOrgQuery<FinancialSummary>(
    ["reports", "financial-summary"],
    api.reports.financialSummary,
    params,
  );

export const useCropYield = (params: Query = {}) =>
  useOrgQuery<CropYieldReport>(["reports", "crop-yield"], api.reports.cropYield, params);

export const useLivestockSummary = (params: Query = {}) =>
  useOrgQuery<LivestockSummary>(
    ["reports", "livestock-summary"],
    api.reports.livestockSummary,
    params,
  );

export const useInventoryValuation = (params: Query = {}) =>
  useOrgQuery<InventoryValuation>(
    ["reports", "inventory-valuation"],
    api.reports.inventoryValuation,
    params,
  );

export const useLaborSummary = (params: Query = {}) =>
  useOrgQuery<LaborSummary>(["reports", "labor-summary"], api.reports.laborSummary, params);

// ===== Farms & fields =====

export const useFarms = (params: Query = {}) =>
  useOrgQuery<Farm[]>(["farms"], api.farms.list, params);

export const useFields = (params: Query = {}) =>
  useOrgQuery<Field[]>(["fields"], (p) => api.farms.list(p).then(collectFields), params);

function collectFields(farms: Farm[]): Field[] {
  return farms.flatMap((farm) =>
    (farm.fields ?? []).map((field) => ({ ...field, farm })),
  );
}

// ===== Crops =====

export const useCropCycles = (params: Query = {}) =>
  useOrgQuery<CropCycle[]>(["crops", "cycles"], api.crops.cycles.list, params);

// ===== Livestock =====

export const useAnimals = (params: Query = {}) =>
  useOrgQuery<Animal[]>(["livestock", "animals"], api.livestock.animals.list, params);

export const useAnimalHealthLogs = (params: Query = {}) =>
  useOrgQuery<AnimalHealthLog[]>(["livestock", "health-logs"], api.livestock.healthLogs, params);

export const useAnimalProduction = (params: Query = {}) =>
  useOrgQuery<AnimalProduction[]>(["livestock", "production"], api.livestock.production, params);

export const useLivestockBreeds = (params: Query = {}) =>
  useOrgQuery<LivestockBreed[]>(["livestock", "breeds"], api.livestock.breeds.list, params);

export const useLivestockGroups = (params: Query = {}) =>
  useOrgQuery<LivestockGroup[]>(["livestock", "groups"], api.livestock.groups.list, params);

// ===== Harvests =====

export const useHarvests = (params: Query = {}) =>
  useOrgQuery<Harvest[]>(["harvests"], api.harvests.list, params);

export const useHarvestSales = (params: Query = {}) =>
  useOrgQuery<HarvestSale[]>(["harvests", "sales"], api.harvests.sales.list, params);

// ===== Inventory =====

export const useInventoryItems = (params: Query = {}) =>
  useOrgQuery<InventoryItem[]>(["inventory", "items"], api.inventory.items.list, params);

export const useInventoryStocks = (params: Query = {}) =>
  useOrgQuery<InventoryStock[]>(["inventory", "stocks"], api.inventory.stocks.list, params);

export const useInventoryTransactions = (params: Query = {}) =>
  useOrgQuery<InventoryTransaction[]>(
    ["inventory", "transactions"],
    api.inventory.transactions.list,
    params,
  );

// ===== Finance =====

export const useFinancialTransactions = (params: Query = {}) =>
  useOrgQuery<FinancialTransaction[]>(
    ["finances", "transactions"],
    api.finances.transactions.list,
    params,
  );

export const useAccounts = (params: Query = {}) =>
  useOrgQuery<Account[]>(["finances", "accounts"], api.finances.accounts.list, params);

export const useLoans = (params: Query = {}) =>
  useOrgQuery<Loan[]>(["finances", "loans"], api.finances.loans.list, params);

// ===== Tasks & labour =====

export const useTasks = (params: Query = {}) =>
  useOrgQuery<Task[]>(["tasks"], api.tasks.list, params);

export const useWorkers = (params: Query = {}) =>
  useOrgQuery<Worker[]>(["tasks", "workers"], api.tasks.workers.list, params);

// ===== Apiary =====

export const useApiaries = (params: Query = {}) =>
  useOrgQuery<Apiary[]>(["apiary"], api.apiary.list, params);

export const useHives = (params: Query = {}) =>
  useOrgQuery<Hive[]>(["apiary", "hives"], api.apiary.hives.list, params);

export const useHiveInspections = (params: Query = {}) =>
  useOrgQuery<HiveInspection[]>(["apiary", "inspections"], api.apiary.inspections.list, params);

export const useForageLogs = (params: Query = {}) =>
  useOrgQuery<ForageLog[]>(["apiary", "forage-logs"], api.apiary.forageLogs.list, params);

export const useHoneyExtractions = (params: Query = {}) =>
  useOrgQuery<HoneyExtraction[]>(["apiary", "extractions"], api.apiary.extractions.list, params);

// ===== Orchards & nursery =====

export const useOrchardBlocks = (params: Query = {}) =>
  useOrgQuery<OrchardBlock[]>(["orchards"], api.orchards.list, params);

export const useNurseryStock = (params: Query = {}) =>
  useOrgQuery<NurseryStock[]>(["orchards", "nursery"], api.orchards.nursery.list, params);

export const useFruitHarvests = (params: Query = {}) =>
  useOrgQuery<FruitHarvest[]>(["orchards", "fruit-harvests"], api.orchards.fruitHarvests.list, params);

// ===== Poultry =====

export const useFlocks = (params: Query = {}) =>
  useOrgQuery<Flock[]>(["poultry"], api.poultry.list, params);

export const useEggCollections = (params: Query = {}) =>
  useOrgQuery<EggCollection[]>(["poultry", "egg-collections"], api.poultry.eggCollections.list, params);

// ===== Marketplace =====

export const useMarketplaceListings = (params: Query = {}) =>
  useOrgQuery<MarketplaceListing[]>(["marketplace", "listings"], api.marketplace.listings.list, params);

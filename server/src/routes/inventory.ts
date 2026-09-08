import { Router, Response } from "express";
import { z } from "zod";
import { IsNull } from "typeorm";
import { AppDataSource } from "../config/data-source.js";
import { InventoryItem, InventoryStock, InventoryTransaction, Supplier, PurchaseOrder, PurchaseOrderItem, InventoryCategory, InventoryUnit } from "../entities/Inventory.js";
import { Farm } from "../entities/Farm.js";
import { OrgRole } from "../entities/enums.js";
import {
  AuthenticatedRequest,
  requireOrgRoleFromParam,
  asyncHandler,
  AppError,
} from "../middleware/index.js";

export const inventoryRoutes: Router = Router();

const createInventoryItemSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().optional(),
  sku: z.string().min(1).max(50),
  category: z.nativeEnum(InventoryCategory),
  unit: z.nativeEnum(InventoryUnit),
  unitCost: z.number().nonnegative().optional(),
  unitPrice: z.number().nonnegative().optional(),
  reorderLevel: z.number().nonnegative().optional(),
  reorderQuantity: z.number().nonnegative().optional(),
  specifications: z.record(z.any()).optional(),
});

const updateInventoryItemSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().optional(),
  sku: z.string().min(1).max(50).optional(),
  category: z.nativeEnum(InventoryCategory).optional(),
  unit: z.nativeEnum(InventoryUnit).optional(),
  unitCost: z.number().nonnegative().optional(),
  unitPrice: z.number().nonnegative().optional(),
  reorderLevel: z.number().nonnegative().optional(),
  reorderQuantity: z.number().nonnegative().optional(),
  specifications: z.record(z.any()).optional(),
  isActive: z.boolean().optional(),
});

const createInventoryStockSchema = z.object({
  itemId: z.string().uuid(),
  farmId: z.string().uuid().optional(),
  location: z.string().optional(),
  quantityOnHand: z.number().nonnegative().optional(),
});

const updateInventoryStockSchema = z.object({
  farmId: z.string().uuid().optional().nullable(),
  location: z.string().optional().nullable(),
  quantityOnHand: z.number().nonnegative().optional(),
  quantityReserved: z.number().nonnegative().optional(),
  lastCountedAt: z.string().date().optional().nullable(),
});

const createInventoryTransactionSchema = z.object({
  itemId: z.string().uuid(),
  farmId: z.string().uuid().optional(),
  transactionType: z.string().min(1).max(50),
  quantity: z.number().positive(),
  unitCost: z.number().nonnegative().optional(),
  totalCost: z.number().nonnegative().optional(),
  referenceType: z.string().optional(),
  referenceId: z.string().uuid().optional(),
  notes: z.string().optional(),
  transactedAt: z.string().datetime(),
});

const createSupplierSchema = z.object({
  name: z.string().min(1).max(200),
  contactPerson: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  paymentTerms: z.record(z.any()).optional(),
});

const updateSupplierSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  contactPerson: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  paymentTerms: z.record(z.any()).optional(),
  isActive: z.boolean().optional(),
});

const createPurchaseOrderSchema = z.object({
  supplierId: z.string().uuid(),
  orderNumber: z.string().min(1).max(50),
  notes: z.string().optional(),
  orderDate: z.string().date(),
  expectedDeliveryDate: z.string().date().optional(),
  items: z.array(z.object({
    itemId: z.string().uuid(),
    quantity: z.number().positive(),
    unitCost: z.number().nonnegative(),
  })).min(1),
});

const updatePurchaseOrderSchema = z.object({
  supplierId: z.string().uuid().optional(),
  notes: z.string().optional(),
  status: z.string().optional(),
  expectedDeliveryDate: z.string().date().optional(),
  receivedDate: z.string().date().optional(),
});

const createPurchaseOrderItemSchema = z.object({
  itemId: z.string().uuid(),
  quantity: z.number().positive(),
  unitCost: z.number().nonnegative(),
});

// ============ INVENTORY ITEMS ============

inventoryRoutes.get(
  "/items",
  requireOrgRoleFromParam(
    "organizationId",
    OrgRole.OWNER,
    OrgRole.MANAGER,
    OrgRole.WORKER,
    OrgRole.ACCOUNTANT,
    OrgRole.VET,
    OrgRole.VIEWER,
  ),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const itemRepo = AppDataSource.getRepository(InventoryItem);
    const items = await itemRepo.find({
      where: { organizationId: orgId, isActive: true },
      order: { category: "ASC", name: "ASC" },
    });

    res.json(items);
  }),
);

inventoryRoutes.get(
  "/items/:itemId",
  requireOrgRoleFromParam(
    "organizationId",
    OrgRole.OWNER,
    OrgRole.MANAGER,
    OrgRole.WORKER,
    OrgRole.ACCOUNTANT,
    OrgRole.VET,
    OrgRole.VIEWER,
  ),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const itemRepo = AppDataSource.getRepository(InventoryItem);
    const item = await itemRepo.findOne({
      where: { id: req.params.itemId, organizationId: orgId },
      relations: ["stocks", "stocks.farm"],
    });

    if (!item) {
      throw new AppError(404, "Inventory item not found");
    }

    res.json(item);
  }),
);

inventoryRoutes.post(
  "/items",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createInventoryItemSchema.parse(req.body);

    // Check SKU uniqueness
    const existing = await AppDataSource.getRepository(InventoryItem).findOne({
      where: { sku: data.sku, organizationId: orgId },
    });
    if (existing) {
      throw new AppError(409, "SKU already exists");
    }

    const itemRepo = AppDataSource.getRepository(InventoryItem);
    const item = itemRepo.create({
      ...data,
      organizationId: orgId,
    });
    await itemRepo.save(item);

    res.status(201).json(item);
  }),
);

inventoryRoutes.patch(
  "/items/:itemId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateInventoryItemSchema.parse(req.body);

    const itemRepo = AppDataSource.getRepository(InventoryItem);
    const item = await itemRepo.findOne({
      where: { id: req.params.itemId, organizationId: orgId },
    });

    if (!item) {
      throw new AppError(404, "Inventory item not found");
    }

    // Check SKU uniqueness if changed
    if (data.sku && data.sku !== item.sku) {
      const existing = await itemRepo.findOne({
        where: { sku: data.sku, organizationId: orgId },
      });
      if (existing) {
        throw new AppError(409, "SKU already exists");
      }
    }

    Object.assign(item, data);
    await itemRepo.save(item);

    res.json(item);
  }),
);

inventoryRoutes.delete(
  "/items/:itemId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const itemRepo = AppDataSource.getRepository(InventoryItem);
    const item = await itemRepo.findOne({
      where: { id: req.params.itemId, organizationId: orgId },
    });

    if (!item) {
      throw new AppError(404, "Inventory item not found");
    }

    item.isActive = false;
    await itemRepo.save(item);

    res.status(204).send();
  }),
);

// ============ INVENTORY STOCKS ============

inventoryRoutes.get(
  "/stocks",
  requireOrgRoleFromParam(
    "organizationId",
    OrgRole.OWNER,
    OrgRole.MANAGER,
    OrgRole.WORKER,
    OrgRole.ACCOUNTANT,
    OrgRole.VET,
    OrgRole.VIEWER,
  ),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const stockRepo = AppDataSource.getRepository(InventoryStock);
    const stocks = await stockRepo.find({
      where: { organizationId: orgId },
      relations: ["item", "farm"],
      order: { updatedAt: "DESC" },
    });

    res.json(stocks);
  }),
);

inventoryRoutes.get(
  "/stocks/:stockId",
  requireOrgRoleFromParam(
    "organizationId",
    OrgRole.OWNER,
    OrgRole.MANAGER,
    OrgRole.WORKER,
    OrgRole.ACCOUNTANT,
    OrgRole.VET,
    OrgRole.VIEWER,
  ),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const stockRepo = AppDataSource.getRepository(InventoryStock);
    const stock = await stockRepo.findOne({
      where: { id: req.params.stockId, organizationId: orgId },
      relations: ["item", "farm"],
    });

    if (!stock) {
      throw new AppError(404, "Inventory stock not found");
    }

    res.json(stock);
  }),
);

inventoryRoutes.post(
  "/stocks",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER, OrgRole.WORKER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createInventoryStockSchema.parse(req.body);

    const itemRepo = AppDataSource.getRepository(InventoryItem);
    const item = await itemRepo.findOne({
      where: { id: data.itemId, organizationId: orgId },
    });
    if (!item) {
      throw new AppError(404, "Inventory item not found");
    }

    if (data.farmId) {
      const farmRepo = AppDataSource.getRepository(Farm);
      const farm = await farmRepo.findOne({
        where: { id: data.farmId, organizationId: orgId },
      });
      if (!farm) {
        throw new AppError(404, "Farm not found");
      }
    }

    const stockRepo = AppDataSource.getRepository(InventoryStock);
    const stock = stockRepo.create({
      ...data,
      organizationId: orgId,
      quantityAvailable: data.quantityOnHand || 0,
    });
    await stockRepo.save(stock);

    res.status(201).json(stock);
  }),
);

inventoryRoutes.patch(
  "/stocks/:stockId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER, OrgRole.WORKER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateInventoryStockSchema.parse(req.body);

    const stockRepo = AppDataSource.getRepository(InventoryStock);
    const stock = await stockRepo.findOne({
      where: { id: req.params.stockId, organizationId: orgId },
    });

    if (!stock) {
      throw new AppError(404, "Inventory stock not found");
    }

    if (data.farmId) {
      const farmRepo = AppDataSource.getRepository(Farm);
      const farm = await farmRepo.findOne({
        where: { id: data.farmId, organizationId: orgId },
      });
      if (!farm) {
        throw new AppError(404, "Farm not found");
      }
    }

    Object.assign(stock, data);
    stock.quantityAvailable =
      Number(stock.quantityOnHand || 0) - Number(stock.quantityReserved || 0);
    if (data.lastCountedAt) stock.lastCountedAt = new Date(data.lastCountedAt);

    await stockRepo.save(stock);

    res.json(stock);
  }),
);

inventoryRoutes.delete(
  "/stocks/:stockId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const stockRepo = AppDataSource.getRepository(InventoryStock);
    const result = await stockRepo.delete({ id: req.params.stockId, organizationId: orgId });

    if (result.affected === 0) {
      throw new AppError(404, "Inventory stock not found");
    }

    res.status(204).send();
  }),
);

// ============ INVENTORY TRANSACTIONS ============

inventoryRoutes.get(
  "/transactions",
  requireOrgRoleFromParam(
    "organizationId",
    OrgRole.OWNER,
    OrgRole.MANAGER,
    OrgRole.WORKER,
    OrgRole.ACCOUNTANT,
    OrgRole.VET,
    OrgRole.VIEWER,
  ),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const transactionRepo = AppDataSource.getRepository(InventoryTransaction);
    const transactions = await transactionRepo.find({
      where: { organizationId: orgId },
      relations: ["item", "farm", "performer"],
      order: { transactedAt: "DESC" },
    });

    res.json(transactions);
  }),
);

inventoryRoutes.post(
  "/transactions",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER, OrgRole.WORKER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createInventoryTransactionSchema.parse(req.body);

    const itemRepo = AppDataSource.getRepository(InventoryItem);
    const item = await itemRepo.findOne({
      where: { id: data.itemId, organizationId: orgId },
    });
    if (!item) {
      throw new AppError(404, "Inventory item not found");
    }

    if (data.farmId) {
      const farmRepo = AppDataSource.getRepository(Farm);
      const farm = await farmRepo.findOne({
        where: { id: data.farmId, organizationId: orgId },
      });
      if (!farm) {
        throw new AppError(404, "Farm not found");
      }
    }

    // Get or create stock for this item/farm
    const stockRepo = AppDataSource.getRepository(InventoryStock);
    let stock = await stockRepo.findOne({
      where: { itemId: data.itemId, farmId: data.farmId ?? IsNull(), organizationId: orgId },
    });

    if (!stock) {
      stock = stockRepo.create({
        organizationId: orgId,
        itemId: data.itemId,
        farmId: data.farmId || null,
        quantityOnHand: 0,
        quantityReserved: 0,
        quantityAvailable: 0,
      });
    }

    // Update stock based on transaction type
    const isInbound = ["purchase", "return", "adjustment_in", "production"].includes(data.transactionType.toLowerCase());
    const quantityChange = isInbound ? data.quantity : -data.quantity;

    // Postgres returns `decimal` columns as strings, so these must be coerced
    // before arithmetic — otherwise "3000.00" + -600 concatenates.
    stock.quantityOnHand = Number(stock.quantityOnHand || 0) + quantityChange;
    stock.quantityAvailable = stock.quantityOnHand - Number(stock.quantityReserved || 0);
    stock.lastCountedAt = new Date();

    await stockRepo.save(stock);

    // Create transaction record
    const transactionRepo = AppDataSource.getRepository(InventoryTransaction);
    const transaction = transactionRepo.create({
      ...data,
      organizationId: orgId,
      performedBy: req.user!.id,
      transactedAt: new Date(data.transactedAt),
    });
    await transactionRepo.save(transaction);

    res.status(201).json({ transaction, stock });
  }),
);

// ============ SUPPLIERS ============

inventoryRoutes.get(
  "/suppliers",
  requireOrgRoleFromParam(
    "organizationId",
    OrgRole.OWNER,
    OrgRole.MANAGER,
    OrgRole.WORKER,
    OrgRole.ACCOUNTANT,
    OrgRole.VET,
    OrgRole.VIEWER,
  ),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const supplierRepo = AppDataSource.getRepository(Supplier);
    const suppliers = await supplierRepo.find({
      where: { organizationId: orgId, isActive: true },
      order: { name: "ASC" },
    });

    res.json(suppliers);
  }),
);

inventoryRoutes.get(
  "/suppliers/:supplierId",
  requireOrgRoleFromParam(
    "organizationId",
    OrgRole.OWNER,
    OrgRole.MANAGER,
    OrgRole.WORKER,
    OrgRole.ACCOUNTANT,
    OrgRole.VET,
    OrgRole.VIEWER,
  ),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const supplierRepo = AppDataSource.getRepository(Supplier);
    const supplier = await supplierRepo.findOne({
      where: { id: req.params.supplierId, organizationId: orgId },
    });

    if (!supplier) {
      throw new AppError(404, "Supplier not found");
    }

    res.json(supplier);
  }),
);

inventoryRoutes.post(
  "/suppliers",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createSupplierSchema.parse(req.body);

    const supplierRepo = AppDataSource.getRepository(Supplier);
    const supplier = supplierRepo.create({
      ...data,
      organizationId: orgId,
    });
    await supplierRepo.save(supplier);

    res.status(201).json(supplier);
  }),
);

inventoryRoutes.patch(
  "/suppliers/:supplierId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updateSupplierSchema.parse(req.body);

    const supplierRepo = AppDataSource.getRepository(Supplier);
    const supplier = await supplierRepo.findOne({
      where: { id: req.params.supplierId, organizationId: orgId },
    });

    if (!supplier) {
      throw new AppError(404, "Supplier not found");
    }

    Object.assign(supplier, data);
    await supplierRepo.save(supplier);

    res.json(supplier);
  }),
);

inventoryRoutes.delete(
  "/suppliers/:supplierId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const supplierRepo = AppDataSource.getRepository(Supplier);
    const supplier = await supplierRepo.findOne({
      where: { id: req.params.supplierId, organizationId: orgId },
    });

    if (!supplier) {
      throw new AppError(404, "Supplier not found");
    }

    supplier.isActive = false;
    await supplierRepo.save(supplier);

    res.status(204).send();
  }),
);

// ============ PURCHASE ORDERS ============

inventoryRoutes.get(
  "/purchase-orders",
  requireOrgRoleFromParam(
    "organizationId",
    OrgRole.OWNER,
    OrgRole.MANAGER,
    OrgRole.WORKER,
    OrgRole.ACCOUNTANT,
    OrgRole.VET,
    OrgRole.VIEWER,
  ),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const poRepo = AppDataSource.getRepository(PurchaseOrder);
    const orders = await poRepo.find({
      where: { organizationId: orgId },
      relations: ["supplier", "creator", "items", "items.item"],
      order: { orderDate: "DESC" },
    });

    res.json(orders);
  }),
);

inventoryRoutes.get(
  "/purchase-orders/:orderId",
  requireOrgRoleFromParam(
    "organizationId",
    OrgRole.OWNER,
    OrgRole.MANAGER,
    OrgRole.WORKER,
    OrgRole.ACCOUNTANT,
    OrgRole.VET,
    OrgRole.VIEWER,
  ),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.query.organizationId as string || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const poRepo = AppDataSource.getRepository(PurchaseOrder);
    const order = await poRepo.findOne({
      where: { id: req.params.orderId, organizationId: orgId },
      relations: ["supplier", "creator", "items", "items.item"],
    });

    if (!order) {
      throw new AppError(404, "Purchase order not found");
    }

    res.json(order);
  }),
);

inventoryRoutes.post(
  "/purchase-orders",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createPurchaseOrderSchema.parse(req.body);

    const supplierRepo = AppDataSource.getRepository(Supplier);
    const supplier = await supplierRepo.findOne({
      where: { id: data.supplierId, organizationId: orgId },
    });
    if (!supplier) {
      throw new AppError(404, "Supplier not found");
    }

    // Validate all items
    const itemRepo = AppDataSource.getRepository(InventoryItem);
    for (const itemData of data.items) {
      const item = await itemRepo.findOne({
        where: { id: itemData.itemId, organizationId: orgId },
      });
      if (!item) {
        throw new AppError(404, `Inventory item ${itemData.itemId} not found`);
      }
    }

    // Calculate totals
    let subtotal = 0;
    for (const itemData of data.items) {
      subtotal += itemData.quantity * itemData.unitCost;
    }

    const poRepo = AppDataSource.getRepository(PurchaseOrder);
    const order = poRepo.create({
      ...data,
      organizationId: orgId,
      createdBy: req.user!.id,
      orderDate: new Date(data.orderDate),
      expectedDeliveryDate: data.expectedDeliveryDate ? new Date(data.expectedDeliveryDate) : null,
      subtotal,
      totalAmount: subtotal,
      status: "draft",
    });
    await poRepo.save(order);

    // Create order items
    const poiRepo = AppDataSource.getRepository(PurchaseOrderItem);
    for (const itemData of data.items) {
      const poi = poiRepo.create({
        purchaseOrderId: order.id,
        itemId: itemData.itemId,
        quantity: itemData.quantity,
        unitCost: itemData.unitCost,
        totalCost: itemData.quantity * itemData.unitCost,
      });
      await poiRepo.save(poi);
    }

    // Reload with relations
    const savedOrder = await poRepo.findOne({
      where: { id: order.id },
      relations: ["supplier", "creator", "items", "items.item"],
    });

    res.status(201).json(savedOrder);
  }),
);

inventoryRoutes.patch(
  "/purchase-orders/:orderId",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = updatePurchaseOrderSchema.parse(req.body);

    const poRepo = AppDataSource.getRepository(PurchaseOrder);
    const order = await poRepo.findOne({
      where: { id: req.params.orderId, organizationId: orgId },
    });

    if (!order) {
      throw new AppError(404, "Purchase order not found");
    }

    if (data.supplierId) {
      const supplierRepo = AppDataSource.getRepository(Supplier);
      const supplier = await supplierRepo.findOne({
        where: { id: data.supplierId, organizationId: orgId },
      });
      if (!supplier) {
        throw new AppError(404, "Supplier not found");
      }
    }

    const updateData: Record<string, unknown> = { ...data };
    if (data.expectedDeliveryDate) updateData.expectedDeliveryDate = new Date(data.expectedDeliveryDate);
    if (data.receivedDate) updateData.receivedDate = new Date(data.receivedDate);

    Object.assign(order, updateData);
    await poRepo.save(order);

    res.json(order);
  }),
);

// ============ PURCHASE ORDER ITEMS ============

inventoryRoutes.post(
  "/purchase-orders/:orderId/items",
  requireOrgRoleFromParam("organizationId", OrgRole.OWNER, OrgRole.MANAGER),
  asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const orgId = req.body.organizationId || req.user?.activeOrganizationId;
    if (!orgId) {
      throw new AppError(400, "Organization ID required");
    }

    const data = createPurchaseOrderItemSchema.parse(req.body);

    const poRepo = AppDataSource.getRepository(PurchaseOrder);
    const order = await poRepo.findOne({
      where: { id: req.params.orderId, organizationId: orgId },
    });
    if (!order) {
      throw new AppError(404, "Purchase order not found");
    }

    if (order.status !== "draft") {
      throw new AppError(400, "Cannot add items to non-draft purchase order");
    }

    const itemRepo = AppDataSource.getRepository(InventoryItem);
    const item = await itemRepo.findOne({
      where: { id: data.itemId, organizationId: orgId },
    });
    if (!item) {
      throw new AppError(404, "Inventory item not found");
    }

    const poiRepo = AppDataSource.getRepository(PurchaseOrderItem);
    const poi = poiRepo.create({
      purchaseOrderId: order.id,
      itemId: data.itemId,
      quantity: data.quantity,
      unitCost: data.unitCost,
      totalCost: data.quantity * data.unitCost,
    });
    await poiRepo.save(poi);

    // Update order totals
    const items = await poiRepo.find({ where: { purchaseOrderId: order.id } });
    // `decimal` columns arrive as strings; coerce so these sum instead of concatenating.
    order.subtotal = items.reduce((sum, i) => sum + Number(i.totalCost), 0);
    order.totalAmount = order.subtotal + Number(order.taxAmount);
    await poRepo.save(order);

    res.status(201).json(poi);
  }),
);
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
  Unique,
} from "typeorm";
import { Organization } from "./Organization.js";
import { Profile } from "./Profile.js";
import { Farm } from "./Farm.js";

export enum InventoryCategory {
  FEED = "feed",
  SEED = "seed",
  FERTILIZER = "fertilizer",
  PESTICIDE = "pesticide",
  EQUIPMENT = "equipment",
  TOOLS = "tools",
  SUPPLIES = "supplies",
  FUEL = "fuel",
  MEDICATION = "medication",
  OTHER = "other",
}

export enum InventoryUnit {
  KG = "kg",
  TONNE = "tonne",
  LITER = "liter",
  PIECE = "piece",
  BAG = "bag",
  PACK = "pack",
  HECTARE = "hectare",
  METER = "meter",
}

@Entity("inventory_items")
@Unique("uq_inventory_items_org_sku", ["organizationId", "sku"])
@Index(["organizationId"])
@Index(["category"])
@Index(["sku"])
@Index(["isActive"])
export class InventoryItem {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "text" })
  declare name: string;

  @Column({ type: "text", nullable: true })
  declare description: string | null;

  // Unique within the organization, not globally: two farms may each use a
  // SKU like "FD-DM-01".
  @Column({ type: "text" })
  declare sku: string;

  @Column({
    type: "enum",
    enum: InventoryCategory,
  })
  declare category: InventoryCategory;

  @Column({
    type: "enum",
    enum: InventoryUnit,
  })
  declare unit: InventoryUnit;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare unitCost: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare unitPrice: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare reorderLevel: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare reorderQuantity: number;

  @Column({ type: "jsonb", nullable: true })
  declare specifications: Record<string, any> | null;

  @Column({ type: "boolean", default: true })
  declare isActive: boolean;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @OneToMany(() => InventoryStock, (stock) => stock.item)
  declare stocks: InventoryStock[];

  @OneToMany(() => InventoryTransaction, (tx) => tx.item)
  declare transactions: InventoryTransaction[];
}

@Entity("inventory_stocks")
@Index(["organizationId"])
@Index(["itemId"])
@Index(["farmId"])
@Index(["location"])
export class InventoryStock {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid" })
  declare itemId: string;

  @Column({ type: "uuid", nullable: true })
  declare farmId: string | null;

  @Column({ type: "text", nullable: true })
  declare location: string | null;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  declare quantityOnHand: number;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  declare quantityReserved: number;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  declare quantityAvailable: number;

  @Column({ type: "date", nullable: true })
  declare lastCountedAt: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => InventoryItem, (item) => item.stocks, { onDelete: "CASCADE" })
  @JoinColumn({ name: "item_id" })
  declare item: InventoryItem;

  @ManyToOne(() => Farm, { onDelete: "SET NULL" })
  @JoinColumn({ name: "farm_id" })
  declare farm: Farm;
}

@Entity("inventory_transactions")
@Index(["organizationId"])
@Index(["itemId"])
@Index(["transactionType"])
@Index(["transactedAt"])
export class InventoryTransaction {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid" })
  declare itemId: string;

  @Column({ type: "uuid", nullable: true })
  declare farmId: string | null;

  @Column({ type: "text" })
  declare transactionType: string;

  @Column({ type: "decimal", precision: 12, scale: 2 })
  declare quantity: number;

  @Column({ type: "decimal", precision: 10, scale: 2, default: 0 })
  declare unitCost: number;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  declare totalCost: number;

  @Column({ type: "text", nullable: true })
  declare referenceType: string | null;

  @Column({ type: "uuid", nullable: true })
  declare referenceId: string | null;

  @Column({ type: "uuid", nullable: true })
  declare performedBy: string | null;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

  @Column({ type: "timestamptz" })
  declare transactedAt: Date;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => InventoryItem, (item) => item.transactions, { onDelete: "CASCADE" })
  @JoinColumn({ name: "item_id" })
  declare item: InventoryItem;

  @ManyToOne(() => Farm, { onDelete: "SET NULL" })
  @JoinColumn({ name: "farm_id" })
  declare farm: Farm;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "performed_by" })
  declare performer: Profile;
}

@Entity("suppliers")
@Index(["organizationId"])
@Index(["isActive"])
export class Supplier {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "text" })
  declare name: string;

  @Column({ type: "text", nullable: true })
  declare contactPerson: string | null;

  @Column({ type: "text", nullable: true })
  declare email: string | null;

  @Column({ type: "text", nullable: true })
  declare phone: string | null;

  @Column({ type: "text", nullable: true })
  declare address: string | null;

  @Column({ type: "jsonb", nullable: true })
  declare paymentTerms: Record<string, any> | null;

  @Column({ type: "boolean", default: true })
  declare isActive: boolean;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;
}

@Entity("purchase_orders")
@Index(["organizationId"])
@Index(["supplierId"])
@Index(["status"])
@Index(["orderDate"])
export class PurchaseOrder {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid" })
  declare supplierId: string;

  @Column({ type: "text" })
  declare orderNumber: string;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

  @Column({ type: "text", default: "draft" })
  declare status: string;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  declare subtotal: number;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  declare taxAmount: number;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  declare totalAmount: number;

  @Column({ type: "uuid", nullable: true })
  declare createdBy: string | null;

  @Column({ type: "date" })
  declare orderDate: Date;

  @Column({ type: "date", nullable: true })
  declare expectedDeliveryDate: Date | null;

  @Column({ type: "date", nullable: true })
  declare receivedDate: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Supplier, { onDelete: "CASCADE" })
  @JoinColumn({ name: "supplier_id" })
  declare supplier: Supplier;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "created_by" })
  declare creator: Profile;

  @OneToMany(() => PurchaseOrderItem, (item) => item.purchaseOrder)
  declare items: PurchaseOrderItem[];
}

@Entity("purchase_order_items")
@Index(["purchaseOrderId"])
@Index(["itemId"])
export class PurchaseOrderItem {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare purchaseOrderId: string;

  @Column({ type: "uuid" })
  declare itemId: string;

  @Column({ type: "decimal", precision: 12, scale: 2 })
  declare quantity: number;

  @Column({ type: "decimal", precision: 10, scale: 2 })
  declare unitCost: number;

  @Column({ type: "decimal", precision: 12, scale: 2 })
  declare totalCost: number;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  declare quantityReceived: number;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @ManyToOne(() => PurchaseOrder, (po) => po.items, { onDelete: "CASCADE" })
  @JoinColumn({ name: "purchase_order_id" })
  declare purchaseOrder: PurchaseOrder;

  @ManyToOne(() => InventoryItem, { onDelete: "CASCADE" })
  @JoinColumn({ name: "item_id" })
  declare item: InventoryItem;
}
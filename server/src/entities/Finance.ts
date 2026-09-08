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
} from "typeorm";
import { Organization } from "./Organization.js";
import { Profile } from "./Profile.js";
import { Farm } from "./Farm.js";
import { CropCycle } from "./Crop.js";
import { Animal } from "./Livestock.js";
import { Harvest } from "./Harvest.js";

export enum TransactionType {
  INCOME = "income",
  EXPENSE = "expense",
  TRANSFER = "transfer",
}

export enum ExpenseCategory {
  FEED = "feed",
  SEED = "seed",
  FERTILIZER = "fertilizer",
  PESTICIDE = "pesticide",
  FUEL = "fuel",
  LABOR = "labor",
  EQUIPMENT = "equipment",
  MAINTENANCE = "maintenance",
  VETERINARY = "veterinary",
  MEDICATION = "medication",
  INSURANCE = "insurance",
  UTILITIES = "utilities",
  RENT = "rent",
  MARKETING = "marketing",
  TRANSPORT = "transport",
  PROFESSIONAL_SERVICES = "professional_services",
  TAXES = "taxes",
  INTEREST = "interest",
  DEPRECIATION = "depreciation",
  OTHER = "other",
}

export enum IncomeCategory {
  CROP_SALES = "crop_sales",
  LIVESTOCK_SALES = "livestock_sales",
  PRODUCT_SALES = "product_sales",
  SERVICES = "services",
  GRANTS = "grants",
  SUBSIDIES = "subsidies",
  INSURANCE_CLAIMS = "insurance_claims",
  INTEREST_INCOME = "interest_income",
  RENTAL_INCOME = "rental_income",
  OTHER = "other",
}

@Entity("financial_transactions")
@Index(["organizationId"])
@Index(["farmId"])
@Index(["transactionType"])
@Index(["category"])
@Index(["transactionDate"])
@Index(["cropCycleId"])
@Index(["animalId"])
@Index(["harvestId"])
export class FinancialTransaction {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid", nullable: true })
  declare farmId: string | null;

  @Column({
    type: "enum",
    enum: TransactionType,
  })
  declare transactionType: TransactionType;

  @Column({ type: "text" })
  declare category: string;

  @Column({ type: "text", nullable: true })
  declare subCategory: string | null;

  @Column({ type: "text" })
  declare description: string;

  @Column({ type: "decimal", precision: 14, scale: 2 })
  declare amount: number;

  @Column({ type: "text", default: "USD" })
  declare currency: string;

  @Column({ type: "decimal", precision: 10, scale: 4, default: 1 })
  declare exchangeRate: number;

  @Column({ type: "decimal", precision: 14, scale: 2 })
  declare amountBaseCurrency: number;

  @Column({ type: "uuid", nullable: true })
  declare cropCycleId: string | null;

  @Column({ type: "uuid", nullable: true })
  declare animalId: string | null;

  @Column({ type: "uuid", nullable: true })
  declare harvestId: string | null;

  @Column({ type: "uuid", nullable: true })
  declare inventoryTransactionId: string | null;

  @Column({ type: "text", nullable: true })
  declare referenceType: string | null;

  @Column({ type: "uuid", nullable: true })
  declare referenceId: string | null;

  @Column({ type: "uuid", nullable: true })
  declare vendorCustomer: string | null;

  @Column({ type: "text", nullable: true })
  declare paymentMethod: string | null;

  @Column({ type: "text", nullable: true })
  declare invoiceNumber: string | null;

  @Column({ type: "date" })
  declare transactionDate: Date;

  @Column({ type: "uuid", nullable: true })
  declare recordedBy: string | null;

  @Column({ type: "boolean", default: false })
  declare isReconciled: boolean;

  @Column({ type: "date", nullable: true })
  declare reconciledAt: Date | null;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Farm, { onDelete: "SET NULL" })
  @JoinColumn({ name: "farm_id" })
  declare farm: Farm;

  @ManyToOne(() => CropCycle, { onDelete: "SET NULL" })
  @JoinColumn({ name: "crop_cycle_id" })
  declare cropCycle: CropCycle;

  @ManyToOne(() => Animal, { onDelete: "SET NULL" })
  @JoinColumn({ name: "animal_id" })
  declare animal: Animal;

  @ManyToOne(() => Harvest, { onDelete: "SET NULL" })
  @JoinColumn({ name: "harvest_id" })
  declare harvest: Harvest;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "recorded_by" })
  declare recorder: Profile;
}

@Entity("accounts")
@Index(["organizationId"])
@Index(["accountType"])
export class Account {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "text" })
  declare name: string;

  @Column({ type: "text" })
  declare code: string;

  @Column({ type: "text" })
  declare accountType: string;

  @Column({ type: "text", nullable: true })
  declare parentAccountId: string | null;

  @Column({ type: "decimal", precision: 14, scale: 2, default: 0 })
  declare openingBalance: number;

  @Column({ type: "decimal", precision: 14, scale: 2, default: 0 })
  declare currentBalance: number;

  @Column({ type: "text", default: "USD" })
  declare currency: string;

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

@Entity("budgets")
@Index(["organizationId"])
@Index(["farmId"])
@Index(["fiscalYear"])
@Index(["status"])
export class Budget {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid", nullable: true })
  declare farmId: string | null;

  @Column({ type: "text" })
  declare name: string;

  @Column({ type: "int" })
  declare fiscalYear: number;

  @Column({ type: "date" })
  declare startDate: Date;

  @Column({ type: "date" })
  declare endDate: Date;

  @Column({ type: "text", default: "draft" })
  declare status: string;

  @Column({ type: "decimal", precision: 14, scale: 2, default: 0 })
  declare totalBudgetedIncome: number;

  @Column({ type: "decimal", precision: 14, scale: 2, default: 0 })
  declare totalBudgetedExpense: number;

  @Column({ type: "decimal", precision: 14, scale: 2, default: 0 })
  declare actualIncome: number;

  @Column({ type: "decimal", precision: 14, scale: 2, default: 0 })
  declare actualExpense: number;

  @Column({ type: "uuid", nullable: true })
  declare createdBy: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Farm, { onDelete: "SET NULL" })
  @JoinColumn({ name: "farm_id" })
  declare farm: Farm;

  @ManyToOne(() => Profile, { onDelete: "SET NULL" })
  @JoinColumn({ name: "created_by" })
  declare creator: Profile;

  @OneToMany(() => BudgetLine, (line: BudgetLine) => line.budget)
  declare lines: BudgetLine[];
}

@Entity("budget_lines")
@Index(["budgetId"])
@Index(["category"])
export class BudgetLine {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare budgetId: string;

  @Column({ type: "text" })
  declare category: string;

  @Column({ type: "text", nullable: true })
  declare subCategory: string | null;

  @Column({ type: "decimal", precision: 14, scale: 2, default: 0 })
  declare budgetedAmount: number;

  @Column({ type: "decimal", precision: 14, scale: 2, default: 0 })
  declare actualAmount: number;

  @Column({ type: "text", nullable: true })
  declare notes: string | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Budget, (budget) => budget.lines, { onDelete: "CASCADE" })
  @JoinColumn({ name: "budget_id" })
  declare budget: Budget;
}

@Entity("assets")
@Index(["organizationId"])
@Index(["farmId"])
@Index(["assetType"])
export class Asset {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "uuid", nullable: true })
  declare farmId: string | null;

  @Column({ type: "text" })
  declare name: string;

  @Column({ type: "text" })
  declare assetType: string;

  @Column({ type: "text", nullable: true })
  declare serialNumber: string | null;

  @Column({ type: "decimal", precision: 14, scale: 2, default: 0 })
  declare purchasePrice: number;

  @Column({ type: "date", nullable: true })
  declare purchaseDate: Date | null;

  @Column({ type: "int", nullable: true })
  declare usefulLifeYears: number | null;

  @Column({ type: "decimal", precision: 14, scale: 2, default: 0 })
  declare salvageValue: number;

  @Column({ type: "text", default: "straight_line" })
  declare depreciationMethod: string;

  @Column({ type: "decimal", precision: 14, scale: 2, default: 0 })
  declare accumulatedDepreciation: number;

  @Column({ type: "decimal", precision: 14, scale: 2, default: 0 })
  declare currentValue: number;

  @Column({ type: "date", nullable: true })
  declare lastDepreciationDate: Date | null;

  @Column({ type: "text", nullable: true })
  declare location: string | null;

  @Column({ type: "text", nullable: true })
  declare condition: string | null;

  @Column({ type: "boolean", default: true })
  declare isActive: boolean;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;

  @ManyToOne(() => Farm, { onDelete: "SET NULL" })
  @JoinColumn({ name: "farm_id" })
  declare farm: Farm;
}

@Entity("loans")
@Index(["organizationId"])
@Index(["status"])
export class Loan {
  @PrimaryGeneratedColumn("uuid")
  declare id: string;

  @Column({ type: "uuid" })
  declare organizationId: string;

  @Column({ type: "text" })
  declare lender: string;

  @Column({ type: "text" })
  declare loanNumber: string;

  @Column({ type: "decimal", precision: 14, scale: 2 })
  declare principalAmount: number;

  @Column({ type: "decimal", precision: 5, scale: 2 })
  declare interestRate: number;

  @Column({ type: "text", default: "fixed" })
  declare interestType: string;

  @Column({ type: "int" })
  declare termMonths: number;

  @Column({ type: "date" })
  declare startDate: Date;

  @Column({ type: "date" })
  declare maturityDate: Date;

  @Column({ type: "decimal", precision: 14, scale: 2, default: 0 })
  declare outstandingPrincipal: number;

  @Column({ type: "decimal", precision: 14, scale: 2, default: 0 })
  declare totalInterestPaid: number;

  @Column({ type: "text", default: "active" })
  declare status: string;

  @Column({ type: "text", nullable: true })
  declare purpose: string | null;

  @Column({ type: "jsonb", nullable: true })
  declare repaymentSchedule: Array<{
    dueDate: string;
    principal: number;
    interest: number;
    total: number;
    status: string;
  }> | null;

  @CreateDateColumn({ type: "timestamptz" })
  declare createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  declare updatedAt: Date;

  @ManyToOne(() => Organization, { onDelete: "CASCADE" })
  @JoinColumn({ name: "organization_id" })
  declare organization: Organization;
}
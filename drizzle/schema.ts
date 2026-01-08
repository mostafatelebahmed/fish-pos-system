import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  boolean,
  json,
  longtext,
  datetime,
  unique,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow with role-based access control
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["cashier", "manager", "owner", "admin"]).default("cashier").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Fish types/species catalog
 */
export const fishTypes = mysqlTable("fishTypes", {
  id: int("id").autoincrement().primaryKey(),
  nameAr: varchar("nameAr", { length: 255 }).notNull(),
  nameEn: varchar("nameEn", { length: 255 }).notNull(),
  code: varchar("code", { length: 50 }).notNull().unique(),
  description: text("description"),
  minStockAlertKg: decimal("minStockAlertKg", { precision: 10, scale: 3 }).default("0").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type FishType = typeof fishTypes.$inferSelect;
export type InsertFishType = typeof fishTypes.$inferInsert;

/**
 * Daily pricing for each fish type
 * Prices change daily - no fixed pricing
 */
export const dailyPrices = mysqlTable("dailyPrices", {
  id: int("id").autoincrement().primaryKey(),
  fishTypeId: int("fishTypeId").notNull(),
  date: varchar("date", { length: 10 }).notNull(), // YYYY-MM-DD format
  pricePerKg: decimal("pricePerKg", { precision: 10, scale: 2 }).notNull(),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
}, (table) => ({
  uniqueDateFish: unique("unique_date_fish").on(table.fishTypeId, table.date),
}));

export type DailyPrice = typeof dailyPrices.$inferSelect;
export type InsertDailyPrice = typeof dailyPrices.$inferInsert;

/**
 * Current inventory levels by fish type (in kg)
 */
export const inventory = mysqlTable("inventory", {
  id: int("id").autoincrement().primaryKey(),
  fishTypeId: int("fishTypeId").notNull().unique(),
  quantityKg: decimal("quantityKg", { precision: 12, scale: 3 }).default("0").notNull(),
  lastUpdated: timestamp("lastUpdated").defaultNow().onUpdateNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Inventory = typeof inventory.$inferSelect;
export type InsertInventory = typeof inventory.$inferInsert;

/**
 * Inventory movement log for audit trail
 * Tracks all changes: sales, purchases, adjustments, waste
 */
export const inventoryMovements = mysqlTable("inventoryMovements", {
  id: int("id").autoincrement().primaryKey(),
  fishTypeId: int("fishTypeId").notNull(),
  movementType: mysqlEnum("movementType", ["sale", "purchase", "adjustment", "waste", "return"]).notNull(),
  quantityKg: decimal("quantityKg", { precision: 12, scale: 3 }).notNull(),
  referenceId: varchar("referenceId", { length: 100 }), // Invoice ID, Purchase PO, etc.
  notes: text("notes"),
  createdBy: int("createdBy").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type InventoryMovement = typeof inventoryMovements.$inferSelect;
export type InsertInventoryMovement = typeof inventoryMovements.$inferInsert;

/**
 * Additional services (cleaning, cutting, grilling, etc.)
 */
export const services = mysqlTable("services", {
  id: int("id").autoincrement().primaryKey(),
  nameAr: varchar("nameAr", { length: 255 }).notNull(),
  nameEn: varchar("nameEn", { length: 255 }).notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Service = typeof services.$inferSelect;
export type InsertService = typeof services.$inferInsert;

/**
 * Sales invoices/transactions
 */
export const invoices = mysqlTable("invoices", {
  id: int("id").autoincrement().primaryKey(),
  invoiceNumber: varchar("invoiceNumber", { length: 50 }).notNull().unique(),
  cashierId: int("cashierId").notNull(),
  totalAmountSAR: decimal("totalAmountSAR", { precision: 12, scale: 2 }).notNull(),
  paymentMethod: mysqlEnum("paymentMethod", ["cash", "card", "transfer", "other"]).notNull(),
  status: mysqlEnum("status", ["pending", "completed", "cancelled", "refunded"]).default("pending").notNull(),
  customerPhone: varchar("customerPhone", { length: 20 }),
  customerName: varchar("customerName", { length: 255 }),
  receiptUrl: varchar("receiptUrl", { length: 500 }),
  qrCode: longtext("qrCode"), // SVG or base64 encoded QR code
  whatsappSent: boolean("whatsappSent").default(false).notNull(),
  whatsappSentAt: timestamp("whatsappSentAt"),
  notes: text("notes"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = typeof invoices.$inferInsert;

/**
 * Invoice line items (fish sold in each transaction)
 */
export const invoiceItems = mysqlTable("invoiceItems", {
  id: int("id").autoincrement().primaryKey(),
  invoiceId: int("invoiceId").notNull(),
  fishTypeId: int("fishTypeId").notNull(),
  quantityKg: decimal("quantityKg", { precision: 10, scale: 3 }).notNull(),
  pricePerKg: decimal("pricePerKg", { precision: 10, scale: 2 }).notNull(),
  subtotalSAR: decimal("subtotalSAR", { precision: 12, scale: 2 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type InvoiceItem = typeof invoiceItems.$inferSelect;
export type InsertInvoiceItem = typeof invoiceItems.$inferInsert;

/**
 * Invoice services (additional services applied to invoice)
 */
export const invoiceServices = mysqlTable("invoiceServices", {
  id: int("id").autoincrement().primaryKey(),
  invoiceId: int("invoiceId").notNull(),
  serviceId: int("serviceId").notNull(),
  quantity: int("quantity").default(1).notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  subtotalSAR: decimal("subtotalSAR", { precision: 12, scale: 2 }).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type InvoiceService = typeof invoiceServices.$inferSelect;
export type InsertInvoiceService = typeof invoiceServices.$inferInsert;

/**
 * Audit trail for all system actions
 */
export const auditLog = mysqlTable("auditLog", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  action: varchar("action", { length: 100 }).notNull(),
  entityType: varchar("entityType", { length: 50 }).notNull(),
  entityId: int("entityId"),
  changes: json("changes"), // JSON object of before/after values
  ipAddress: varchar("ipAddress", { length: 45 }),
  userAgent: text("userAgent"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type AuditLog = typeof auditLog.$inferSelect;
export type InsertAuditLog = typeof auditLog.$inferInsert;

/**
 * Scale device configuration and connection status
 */
export const scaleDevices = mysqlTable("scaleDevices", {
  id: int("id").autoincrement().primaryKey(),
  nameAr: varchar("nameAr", { length: 255 }).notNull(),
  nameEn: varchar("nameEn", { length: 255 }).notNull(),
  deviceType: mysqlEnum("deviceType", ["usb", "serial", "network"]).notNull(),
  connectionString: varchar("connectionString", { length: 255 }).notNull(),
  model: varchar("model", { length: 100 }),
  isActive: boolean("isActive").default(true).notNull(),
  lastConnectionCheck: timestamp("lastConnectionCheck"),
  isConnected: boolean("isConnected").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ScaleDevice = typeof scaleDevices.$inferSelect;
export type InsertScaleDevice = typeof scaleDevices.$inferInsert;

/**
 * Printer device configuration
 */
export const printerDevices = mysqlTable("printerDevices", {
  id: int("id").autoincrement().primaryKey(),
  nameAr: varchar("nameAr", { length: 255 }).notNull(),
  nameEn: varchar("nameEn", { length: 255 }).notNull(),
  printerType: mysqlEnum("printerType", ["cashier", "kitchen"]).notNull(),
  connectionType: mysqlEnum("connectionType", ["usb", "network"]).notNull(),
  connectionString: varchar("connectionString", { length: 255 }).notNull(),
  model: varchar("model", { length: 100 }),
  isActive: boolean("isActive").default(true).notNull(),
  lastConnectionCheck: timestamp("lastConnectionCheck"),
  isConnected: boolean("isConnected").default(false).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PrinterDevice = typeof printerDevices.$inferSelect;
export type InsertPrinterDevice = typeof printerDevices.$inferInsert;

/**
 * WhatsApp message log for audit trail
 */
export const whatsappMessages = mysqlTable("whatsappMessages", {
  id: int("id").autoincrement().primaryKey(),
  messageType: mysqlEnum("messageType", ["receipt", "daily_report", "weekly_report", "monthly_report", "alert"]).notNull(),
  recipientPhone: varchar("recipientPhone", { length: 20 }).notNull(),
  invoiceId: int("invoiceId"),
  messageContent: longtext("messageContent"),
  mediaUrl: varchar("mediaUrl", { length: 500 }),
  status: mysqlEnum("status", ["pending", "sent", "failed", "delivered"]).default("pending").notNull(),
  errorMessage: text("errorMessage"),
  sentAt: timestamp("sentAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type WhatsappMessage = typeof whatsappMessages.$inferSelect;
export type InsertWhatsappMessage = typeof whatsappMessages.$inferInsert;

/**
 * Scheduled reports configuration
 */
export const scheduledReports = mysqlTable("scheduledReports", {
  id: int("id").autoincrement().primaryKey(),
  reportType: mysqlEnum("reportType", ["daily", "weekly", "monthly"]).notNull(),
  frequency: varchar("frequency", { length: 50 }).notNull(), // cron expression
  recipientPhone: varchar("recipientPhone", { length: 20 }).notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  lastRunAt: timestamp("lastRunAt"),
  nextRunAt: timestamp("nextRunAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ScheduledReport = typeof scheduledReports.$inferSelect;
export type InsertScheduledReport = typeof scheduledReports.$inferInsert;

/**
 * System configuration and settings
 */
export const systemSettings = mysqlTable("systemSettings", {
  id: int("id").autoincrement().primaryKey(),
  restaurantNameAr: varchar("restaurantNameAr", { length: 255 }).notNull(),
  restaurantNameEn: varchar("restaurantNameEn", { length: 255 }).notNull(),
  restaurantPhone: varchar("restaurantPhone", { length: 20 }).notNull(),
  restaurantEmail: varchar("restaurantEmail", { length: 255 }),
  restaurantAddress: text("restaurantAddress"),
  taxNumber: varchar("taxNumber", { length: 50 }),
  licenseNumber: varchar("licenseNumber", { length: 50 }),
  logoUrl: varchar("logoUrl", { length: 500 }),
  currency: varchar("currency", { length: 3 }).default("SAR").notNull(),
  language: varchar("language", { length: 10 }).default("ar").notNull(),
  timezone: varchar("timezone", { length: 50 }).default("Asia/Riyadh").notNull(),
  whatsappBusinessPhoneId: varchar("whatsappBusinessPhoneId", { length: 100 }),
  whatsappAccessToken: varchar("whatsappAccessToken", { length: 500 }),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SystemSettings = typeof systemSettings.$inferSelect;
export type InsertSystemSettings = typeof systemSettings.$inferInsert;

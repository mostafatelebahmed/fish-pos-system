import { eq, and, gte, lte, desc, asc, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  fishTypes,
  dailyPrices,
  inventory,
  inventoryMovements,
  invoices,
  invoiceItems,
  invoiceServices,
  services,
  auditLog,
  scaleDevices,
  printerDevices,
  whatsappMessages,
  scheduledReports,
  systemSettings,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============= USER OPERATIONS =============

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db
    .select()
    .from(users)
    .where(eq(users.openId, openId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllUsers() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(users).where(eq(users.isActive, true));
}

// ============= FISH TYPE OPERATIONS =============

export async function createFishType(data: {
  nameAr: string;
  nameEn: string;
  code: string;
  description?: string;
  minStockAlertKg?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(fishTypes).values(data);
  return (result as any).insertId || 0;
}

export async function getAllFishTypes() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(fishTypes).where(eq(fishTypes.isActive, true));
}

export async function getFishTypeById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(fishTypes).where(eq(fishTypes.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============= DAILY PRICING OPERATIONS =============

export async function setDailyPrice(data: {
  fishTypeId: number;
  date: string; // YYYY-MM-DD
  pricePerKg: string;
  createdBy: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await db
    .select()
    .from(dailyPrices)
    .where(and(eq(dailyPrices.fishTypeId, data.fishTypeId), eq(dailyPrices.date, data.date)))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(dailyPrices)
      .set({ pricePerKg: data.pricePerKg })
      .where(eq(dailyPrices.id, existing[0].id));
    return existing[0].id;
  }

  const result = await db.insert(dailyPrices).values(data);
  return (result as any).insertId || 0;
}

export async function getDailyPrice(fishTypeId: number, date: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(dailyPrices)
    .where(and(eq(dailyPrices.fishTypeId, fishTypeId), eq(dailyPrices.date, date)))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getPriceHistory(fishTypeId: number, startDate: string, endDate: string) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(dailyPrices)
    .where(
      and(
        eq(dailyPrices.fishTypeId, fishTypeId),
        gte(dailyPrices.date, startDate),
        lte(dailyPrices.date, endDate)
      )
    )
    .orderBy(desc(dailyPrices.date));
}

// ============= INVENTORY OPERATIONS =============

export async function getInventoryByFishType(fishTypeId: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(inventory)
    .where(eq(inventory.fishTypeId, fishTypeId))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function getAllInventory() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(inventory);
}

export async function updateInventoryQuantity(fishTypeId: number, quantityKg: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await getInventoryByFishType(fishTypeId);
  if (existing) {
    await db
      .update(inventory)
      .set({ quantityKg })
      .where(eq(inventory.fishTypeId, fishTypeId));
  } else {
    await db.insert(inventory).values({ fishTypeId, quantityKg });
  }
}

export async function logInventoryMovement(data: {
  fishTypeId: number;
  movementType: "sale" | "purchase" | "adjustment" | "waste" | "return";
  quantityKg: string;
  referenceId?: string;
  notes?: string;
  createdBy: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(inventoryMovements).values(data);
}

export async function getInventoryMovements(fishTypeId: number, limit: number = 100) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(inventoryMovements)
    .where(eq(inventoryMovements.fishTypeId, fishTypeId))
    .orderBy(desc(inventoryMovements.createdAt))
    .limit(limit);
}

// ============= SERVICE OPERATIONS =============

export async function getAllServices() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(services).where(eq(services.isActive, true));
}

export async function getServiceById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(services).where(eq(services.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============= INVOICE OPERATIONS =============

export async function createInvoice(data: {
  invoiceNumber: string;
  cashierId: number;
  totalAmountSAR: string;
  paymentMethod: "cash" | "card" | "transfer" | "other";
  customerPhone?: string;
  customerName?: string;
  receiptUrl?: string;
  qrCode?: string;
  notes?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(invoices).values(data);
  return (result as any).insertId || 0;
}

export async function getInvoiceById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(invoices).where(eq(invoices.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getInvoiceByNumber(invoiceNumber: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db
    .select()
    .from(invoices)
    .where(eq(invoices.invoiceNumber, invoiceNumber))
    .limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function updateInvoiceStatus(invoiceId: number, status: "pending" | "completed" | "cancelled" | "refunded") {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db.update(invoices).set({ status }).where(eq(invoices.id, invoiceId));
}

export async function markInvoiceWhatsappSent(invoiceId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(invoices)
    .set({ whatsappSent: true, whatsappSentAt: new Date() })
    .where(eq(invoices.id, invoiceId));
}

export async function getInvoicesByDateRange(startDate: Date, endDate: Date) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(invoices)
    .where(
      and(
        gte(invoices.createdAt, startDate),
        lte(invoices.createdAt, endDate),
        eq(invoices.status, "completed")
      )
    )
    .orderBy(desc(invoices.createdAt));
}

// ============= INVOICE ITEMS OPERATIONS =============

export async function addInvoiceItem(data: {
  invoiceId: number;
  fishTypeId: number;
  quantityKg: string;
  pricePerKg: string;
  subtotalSAR: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const result = await db.insert(invoiceItems).values(data);
  return (result as any).insertId || 0;
}

export async function getInvoiceItems(invoiceId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, invoiceId));
}

// ============= INVOICE SERVICES OPERATIONS =============

export async function addInvoiceService(data: {
  invoiceId: number;
  serviceId: number;
  quantity: number;
  price: string;
  subtotalSAR: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(invoiceServices).values(data);
}

export async function getInvoiceServices(invoiceId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(invoiceServices).where(eq(invoiceServices.invoiceId, invoiceId));
}

// ============= AUDIT LOG OPERATIONS =============

export async function logAuditAction(data: {
  userId: number;
  action: string;
  entityType: string;
  entityId?: number;
  changes?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(auditLog).values(data);
}

export async function getAuditLog(limit: number = 100) {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(auditLog).orderBy(desc(auditLog.createdAt)).limit(limit);
}

// ============= DEVICE OPERATIONS =============

export async function getScaleDevices() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(scaleDevices).where(eq(scaleDevices.isActive, true));
}

export async function getPrinterDevices() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(printerDevices).where(eq(printerDevices.isActive, true));
}

export async function updateScaleConnectionStatus(scaleId: number, isConnected: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(scaleDevices)
    .set({ isConnected, lastConnectionCheck: new Date() })
    .where(eq(scaleDevices.id, scaleId));
}

export async function updatePrinterConnectionStatus(printerId: number, isConnected: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(printerDevices)
    .set({ isConnected, lastConnectionCheck: new Date() })
    .where(eq(printerDevices.id, printerId));
}

// ============= WHATSAPP MESSAGE OPERATIONS =============

export async function createWhatsappMessage(data: {
  messageType: "receipt" | "daily_report" | "weekly_report" | "monthly_report" | "alert";
  recipientPhone: string;
  invoiceId?: number;
  messageContent?: string;
  mediaUrl?: string;
}) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  return await db.insert(whatsappMessages).values(data);
}

export async function updateWhatsappMessageStatus(
  messageId: number,
  status: "pending" | "sent" | "failed" | "delivered",
  errorMessage?: string
) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(whatsappMessages)
    .set({
      status,
      errorMessage,
      sentAt: status === "sent" || status === "delivered" ? new Date() : undefined,
    })
    .where(eq(whatsappMessages.id, messageId));
}

export async function getPendingWhatsappMessages() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(whatsappMessages).where(eq(whatsappMessages.status, "pending"));
}

// ============= SCHEDULED REPORTS OPERATIONS =============

export async function getScheduledReports() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(scheduledReports).where(eq(scheduledReports.isActive, true));
}

export async function updateScheduledReportRun(reportId: number, nextRunAt: Date) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  await db
    .update(scheduledReports)
    .set({ lastRunAt: new Date(), nextRunAt })
    .where(eq(scheduledReports.id, reportId));
}

// ============= SYSTEM SETTINGS OPERATIONS =============

export async function getSystemSettings() {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(systemSettings).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateSystemSettings(data: Partial<typeof systemSettings.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const existing = await getSystemSettings();
  if (existing) {
    await db.update(systemSettings).set(data).where(eq(systemSettings.id, existing.id));
  } else {
    await db.insert(systemSettings).values(data as any);
  }
}

// ============= REPORTING QUERIES =============

export async function getSalesReport(startDate: Date, endDate: Date) {
  const db = await getDb();
  if (!db) return null;

  const invoiceList = await getInvoicesByDateRange(startDate, endDate);

  const totalSales = invoiceList.reduce((sum, inv) => sum + parseFloat(inv.totalAmountSAR), 0);
  const totalTransactions = invoiceList.length;
  const averageTransaction = totalTransactions > 0 ? totalSales / totalTransactions : 0;

  return {
    totalSales,
    totalTransactions,
    averageTransaction,
    invoices: invoiceList,
  };
}

export async function getBestSellingFish(startDate: Date, endDate: Date, limit: number = 10) {
  const db = await getDb();
  if (!db) return [];

  const invoiceList = await getInvoicesByDateRange(startDate, endDate);
  const invoiceIds = invoiceList.map((inv) => inv.id);

  if (invoiceIds.length === 0) return [];

  const items = await db
    .select({
      fishTypeId: invoiceItems.fishTypeId,
      totalQuantity: sql<string>`SUM(${invoiceItems.quantityKg})`,
      totalRevenue: sql<string>`SUM(${invoiceItems.subtotalSAR})`,
    })
    .from(invoiceItems)
    .where(sql`${invoiceItems.invoiceId} IN (${sql.raw(invoiceIds.join(","))})`)
    .groupBy(invoiceItems.fishTypeId)
    .orderBy(desc(sql`SUM(${invoiceItems.quantityKg})`))
    .limit(limit);

  return items;
}

export async function getInventoryStatus() {
  const db = await getDb();
  if (!db) return [];

  const invList = await getAllInventory();
  const fishList = await getAllFishTypes();

  return invList.map((inv) => {
    const fish = fishList.find((f) => f.id === inv.fishTypeId);
    const isLowStock = parseFloat(inv.quantityKg) <= parseFloat(fish?.minStockAlertKg || "0");

    return {
      ...inv,
      fish,
      isLowStock,
    };
  });
}

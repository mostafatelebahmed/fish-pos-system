import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";
import * as db from "./db";
import { InventoryService } from "./services/inventory.service";
import { PricingService } from "./services/pricing.service";
import { SalesService } from "./services/sales.service";
import { ScaleManager, getScaleManager } from "./services/scale.service";
import { PrinterManager, getPrinterManager, CashierReceiptFormatter, KitchenReceiptFormatter } from "./services/printer.service";
import { WhatsAppService, ReportGenerator } from "./services/whatsapp.service";

const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin" && ctx.user.role !== "owner" && ctx.user.role !== "manager") {
    throw new TRPCError({ code: "FORBIDDEN" });
  }
  return next({ ctx });
});

const cashierProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role === "cashier" || ctx.user.role === "manager" || ctx.user.role === "owner" || ctx.user.role === "admin") {
    return next({ ctx });
  }
  throw new TRPCError({ code: "FORBIDDEN" });
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const { COOKIE_NAME } = require("@shared/const");
      const { getSessionCookieOptions } = require("./_core/cookies");
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ============= FISH TYPES =============
  fishTypes: router({
    list: publicProcedure.query(async () => {
      return await db.getAllFishTypes();
    }),

    create: adminProcedure
      .input(
        z.object({
          nameAr: z.string(),
          nameEn: z.string(),
          code: z.string(),
          description: z.string().optional(),
          minStockAlertKg: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const id = await db.createFishType(input);
        await db.logAuditAction({
          userId: ctx.user.id,
          action: "CREATE_FISH_TYPE",
          entityType: "fishType",
          entityId: id,
          changes: input,
        });
        return { id, ...input };
      }),
  }),

  // ============= DAILY PRICING =============
  pricing: router({
    getTodayPrice: publicProcedure
      .input(z.object({ fishTypeId: z.number() }))
      .query(async ({ input }) => {
        return await PricingService.getTodayPrice(input.fishTypeId);
      }),

    setTodayPrice: adminProcedure
      .input(
        z.object({
          fishTypeId: z.number(),
          pricePerKg: z.string(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const id = await PricingService.setTodayPrice(input.fishTypeId, input.pricePerKg, ctx.user.id);
        await db.logAuditAction({
          userId: ctx.user.id,
          action: "SET_DAILY_PRICE",
          entityType: "dailyPrice",
          entityId: id,
          changes: input,
        });
        return { id, ...input };
      }),

    getPriceHistory: publicProcedure
      .input(
        z.object({
          fishTypeId: z.number(),
          startDate: z.string(),
          endDate: z.string(),
        })
      )
      .query(async ({ input }) => {
        return await PricingService.getPriceHistoryForRange(
          input.fishTypeId,
          input.startDate,
          input.endDate
        );
      }),
  }),

  // ============= INVENTORY =============
  inventory: router({
    getAll: publicProcedure.query(async () => {
      return await db.getAllInventory();
    }),

    getByFishType: publicProcedure
      .input(z.object({ fishTypeId: z.number() }))
      .query(async ({ input }) => {
        return await db.getInventoryByFishType(input.fishTypeId);
      }),

    addStock: adminProcedure
      .input(
        z.object({
          fishTypeId: z.number(),
          quantityKg: z.string(),
          referenceId: z.string(),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const result = await InventoryService.addInventory(
          input.fishTypeId,
          input.quantityKg,
          input.referenceId,
          ctx.user.id,
          input.notes
        );
        return result;
      }),

    adjustStock: adminProcedure
      .input(
        z.object({
          fishTypeId: z.number(),
          newQuantityKg: z.string(),
          reason: z.string(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const result = await InventoryService.adjustInventory(
          input.fishTypeId,
          input.newQuantityKg,
          input.reason,
          ctx.user.id
        );
        return result;
      }),

    logWaste: adminProcedure
      .input(
        z.object({
          fishTypeId: z.number(),
          quantityKg: z.string(),
          reason: z.string(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const result = await InventoryService.logWaste(
          input.fishTypeId,
          input.quantityKg,
          input.reason,
          ctx.user.id
        );
        return result;
      }),

    checkLowStock: publicProcedure.query(async () => {
      return await InventoryService.checkLowStockAlerts();
    }),

    getMovementHistory: publicProcedure
      .input(z.object({ fishTypeId: z.number() }))
      .query(async ({ input }) => {
        return await InventoryService.getMovementHistory(input.fishTypeId);
      }),
  }),

  // ============= SALES =============
  sales: router({
    createSale: cashierProcedure
      .input(
        z.object({
          items: z.array(
            z.object({
              fishTypeId: z.number(),
              quantityKg: z.string(),
            })
          ),
          services: z
            .array(
              z.object({
                serviceId: z.number(),
                quantity: z.number().default(1),
                price: z.string(),
              })
            )
            .optional(),
          paymentMethod: z.enum(["cash", "card", "transfer", "other"]),
          customerPhone: z.string().optional(),
          customerName: z.string().optional(),
          notes: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        const result = await SalesService.createSale({
          ...input,
          cashierId: ctx.user.id,
        });
        return result;
      }),

    getSaleDetails: publicProcedure
      .input(z.object({ invoiceId: z.number() }))
      .query(async ({ input }) => {
        const invoice = await db.getInvoiceById(input.invoiceId);
        if (!invoice) throw new TRPCError({ code: "NOT_FOUND" });
        return invoice;
      }),

    cancelSale: adminProcedure
      .input(
        z.object({
          invoiceId: z.number(),
          reason: z.string(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        return await SalesService.cancelSale(input.invoiceId, input.reason, ctx.user.id);
      }),
  }),

  // ============= SCALE =============
  scale: router({
    readWeight: cashierProcedure.query(async () => {
      const manager = await getScaleManager();
      return await manager.readWeight();
    }),

    checkConnection: publicProcedure.query(async () => {
      const manager = await getScaleManager();
      return await manager.checkConnections();
    }),

    reconnect: adminProcedure.mutation(async () => {
      const manager = await getScaleManager();
      await manager.reconnectAll();
      return { success: true };
    }),
  }),

  // ============= PRINTING =============
  printing: router({
    printCashierReceipt: cashierProcedure
      .input(z.object({ invoiceId: z.number() }))
      .mutation(async ({ input }) => {
        const invoice = await db.getInvoiceById(input.invoiceId);
        if (!invoice) throw new TRPCError({ code: "NOT_FOUND" });

        const items = await db.getInvoiceItems(input.invoiceId);
        const services = await db.getInvoiceServices(input.invoiceId);
        const settings = await db.getSystemSettings();

        const receiptText = CashierReceiptFormatter.formatReceipt({
          ...invoice,
          items,
          services,
          restaurantName: settings?.restaurantNameAr || "Restaurant",
          restaurantPhone: settings?.restaurantPhone || "",
        });

        const manager = await getPrinterManager();
        await manager.printCashierReceipt(receiptText, invoice.qrCode || undefined);

        return { success: true };
      }),

    printKitchenTicket: cashierProcedure
      .input(z.object({ invoiceId: z.number() }))
      .mutation(async ({ input }) => {
        const invoice = await db.getInvoiceById(input.invoiceId);
        if (!invoice) throw new TRPCError({ code: "NOT_FOUND" });

        const items = await db.getInvoiceItems(input.invoiceId);
        const settings = await db.getSystemSettings();

        const ticketText = KitchenReceiptFormatter.formatReceipt({
          ...invoice,
          items,
          restaurantName: settings?.restaurantNameAr || "Restaurant",
        });

        const manager = await getPrinterManager();
        await manager.printKitchenTicket(ticketText);

        return { success: true };
      }),

    checkConnection: publicProcedure.query(async () => {
      const manager = await getPrinterManager();
      return { success: true };
    }),
  }),

  // ============= REPORTS =============
  reports: router({
    salesReport: adminProcedure
      .input(
        z.object({
          startDate: z.string(),
          endDate: z.string(),
        })
      )
      .query(async ({ input }) => {
        const start = new Date(input.startDate);
        const end = new Date(input.endDate);
        return await db.getSalesReport(start, end);
      }),

    bestSellingFish: adminProcedure
      .input(
        z.object({
          startDate: z.string(),
          endDate: z.string(),
          limit: z.number().optional(),
        })
      )
      .query(async ({ input }) => {
        const start = new Date(input.startDate);
        const end = new Date(input.endDate);
        return await db.getBestSellingFish(start, end, input.limit || 10);
      }),

    inventoryStatus: publicProcedure.query(async () => {
      return await db.getInventoryStatus();
    }),
  }),

  // ============= USERS =============
  users: router({
    list: adminProcedure.query(async () => {
      return await db.getAllUsers();
    }),

    getById: adminProcedure
      .input(z.object({ userId: z.number() }))
      .query(async ({ input }) => {
        return await db.getUserById(input.userId);
      }),
  }),

  // ============= AUDIT LOG =============
  audit: router({
    getLog: adminProcedure
      .input(z.object({ limit: z.number().optional() }))
      .query(async ({ input }) => {
        return await db.getAuditLog(input.limit || 100);
      }),
  }),
});

export type AppRouter = typeof appRouter;

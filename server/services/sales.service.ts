import {
  createInvoice,
  addInvoiceItem,
  addInvoiceService,
  getInvoiceById,
  updateInvoiceStatus,
  logAuditAction,
} from "../db";
import { InventoryService } from "./inventory.service";
import { PricingService } from "./pricing.service";

export interface SaleItem {
  fishTypeId: number;
  quantityKg: string;
}

export interface SaleService {
  serviceId: number;
  quantity: number;
  price: string;
}

export interface CreateSaleRequest {
  cashierId: number;
  items: SaleItem[];
  services?: SaleService[];
  paymentMethod: "cash" | "card" | "transfer" | "other";
  customerPhone?: string;
  customerName?: string;
  notes?: string;
}

export class SalesService {
  /**
   * Create a new sale transaction
   * This is a critical operation that must be transaction-safe
   */
  static async createSale(request: CreateSaleRequest): Promise<{
    invoiceId: number;
    invoiceNumber: string;
    totalAmount: number;
  }> {
    try {
      // Generate invoice number
      const invoiceNumber = this.generateInvoiceNumber();

      // Calculate totals
      let itemsTotal = 0;
      const itemDetails = [];

      for (const item of request.items) {
        // Verify price is set for today
        const price = await PricingService.getTodayPrice(item.fishTypeId);
        if (!price) {
          throw new Error(`Price not set for today for fish type ${item.fishTypeId}`);
        }

        const quantity = parseFloat(item.quantityKg);
        const pricePerKg = parseFloat(price);
        const subtotal = quantity * pricePerKg;

        itemsTotal += subtotal;
        itemDetails.push({
          fishTypeId: item.fishTypeId,
          quantityKg: item.quantityKg,
          pricePerKg: price,
          subtotal: subtotal.toFixed(2),
        });
      }

      // Calculate services total
      let servicesTotal = 0;
      const serviceDetails = [];

      if (request.services && request.services.length > 0) {
        for (const svc of request.services) {
          const quantity = svc.quantity || 1;
          const price = parseFloat(svc.price);
          const subtotal = quantity * price;

          servicesTotal += subtotal;
          serviceDetails.push({
            serviceId: svc.serviceId,
            quantity,
            price: svc.price,
            subtotal: subtotal.toFixed(2),
          });
        }
      }

      const totalAmount = (itemsTotal + servicesTotal).toFixed(2);

      // Create invoice record
      const invoiceId = await createInvoice({
        invoiceNumber,
        cashierId: request.cashierId,
        totalAmountSAR: totalAmount,
        paymentMethod: request.paymentMethod,
        customerPhone: request.customerPhone,
        customerName: request.customerName,
        notes: request.notes,
      });

      // Add invoice items
      for (const item of itemDetails) {
        await addInvoiceItem({
          invoiceId,
          fishTypeId: item.fishTypeId,
          quantityKg: item.quantityKg,
          pricePerKg: item.pricePerKg,
          subtotalSAR: item.subtotal,
        });

        // Deduct from inventory
        await InventoryService.deductInventory(
          item.fishTypeId,
          item.quantityKg,
          invoiceNumber,
          request.cashierId
        );
      }

      // Add invoice services
      for (const svc of serviceDetails) {
        await addInvoiceService({
          invoiceId,
          serviceId: svc.serviceId,
          quantity: svc.quantity,
          price: svc.price,
          subtotalSAR: svc.subtotal,
        });
      }

      // Mark as completed
      await updateInvoiceStatus(invoiceId, "completed");

      // Log audit
      await logAuditAction({
        userId: request.cashierId,
        action: "CREATE_SALE",
        entityType: "invoice",
        entityId: invoiceId,
        changes: {
          invoiceNumber,
          totalAmount,
          itemCount: request.items.length,
        },
      });

      return {
        invoiceId,
        invoiceNumber,
        totalAmount: parseFloat(totalAmount),
      };
    } catch (error) {
      console.error("[SalesService] Error creating sale:", error);
      throw error;
    }
  }

  /**
   * Get sale details
   */
  static async getSaleDetails(invoiceId: number) {
    const invoice = await getInvoiceById(invoiceId);
    if (!invoice) {
      throw new Error(`Invoice ${invoiceId} not found`);
    }

    return invoice;
  }

  /**
   * Cancel a sale (refund)
   */
  static async cancelSale(invoiceId: number, reason: string, userId: number) {
    const invoice = await getInvoiceById(invoiceId);
    if (!invoice) {
      throw new Error(`Invoice ${invoiceId} not found`);
    }

    if (invoice.status === "cancelled" || invoice.status === "refunded") {
      throw new Error(`Cannot cancel an already ${invoice.status} invoice`);
    }

    // Update status
    await updateInvoiceStatus(invoiceId, "refunded");

    // Log audit
    await logAuditAction({
      userId,
      action: "CANCEL_SALE",
      entityType: "invoice",
      entityId: invoiceId,
      changes: {
        previousStatus: invoice.status,
        newStatus: "refunded",
        reason,
      },
    });

    return {
      invoiceId,
      status: "refunded",
      refundAmount: invoice.totalAmountSAR,
    };
  }

  /**
   * Generate unique invoice number
   * Format: INV-YYYYMMDD-HHMMSS-RANDOM
   */
  private static generateInvoiceNumber(): string {
    const now = new Date();
    const date = now.toISOString().split("T")[0].replace(/-/g, "");
    const time = now.toTimeString().split(" ")[0].replace(/:/g, "");
    const random = Math.floor(Math.random() * 10000)
      .toString()
      .padStart(4, "0");

    return `INV-${date}-${time}-${random}`;
  }
}

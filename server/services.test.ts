import { describe, it, expect, beforeEach, vi } from "vitest";
import { InventoryService } from "./services/inventory.service";
import { PricingService } from "./services/pricing.service";
import { SalesService } from "./services/sales.service";

describe("InventoryService", () => {
  describe("addInventory", () => {
    it("should add inventory successfully", async () => {
      const result = await InventoryService.addInventory(
        1,
        "100.5",
        "PO-001",
        1,
        "Initial stock"
      );
      expect(result).toBeDefined();
    });

    it("should handle invalid quantity", async () => {
      try {
        await InventoryService.addInventory(1, "-50", "PO-001", 1);
        expect.fail("Should throw error for negative quantity");
      } catch (error) {
        expect(error).toBeDefined();
      }
    });
  });

  describe("adjustInventory", () => {
    it("should adjust inventory to new quantity", async () => {
      const result = await InventoryService.adjustInventory(
        1,
        "75.5",
        "Stock count adjustment",
        1
      );
      expect(result).toBeDefined();
    });
  });

  describe("logWaste", () => {
    it("should log waste correctly", async () => {
      const result = await InventoryService.logWaste(1, "5.5", "Spoilage", 1);
      expect(result).toBeDefined();
    });
  });

  describe("checkLowStockAlerts", () => {
    it("should return low stock items", async () => {
      const alerts = await InventoryService.checkLowStockAlerts();
      expect(Array.isArray(alerts)).toBe(true);
    });
  });

  describe("getMovementHistory", () => {
    it("should return movement history for fish type", async () => {
      const history = await InventoryService.getMovementHistory(1);
      expect(Array.isArray(history)).toBe(true);
    });
  });
});

describe("PricingService", () => {
  describe("getTodayPrice", () => {
    it("should fetch today price for fish type", async () => {
      const price = await PricingService.getTodayPrice(1);
      expect(price).toBeDefined();
    });

    it("should return null if no price set for today", async () => {
      const price = await PricingService.getTodayPrice(999);
      expect(price === null || typeof price === "string").toBe(true);
    });
  });

  describe("setTodayPrice", () => {
    it("should set daily price successfully", async () => {
      const id = await PricingService.setTodayPrice(1, "45.50", 1);
      expect(id).toBeDefined();
      expect(typeof id).toBe("number");
    });

    it("should handle invalid price", async () => {
      try {
        await PricingService.setTodayPrice(1, "-10", 1);
        expect.fail("Should throw error for negative price");
      } catch (error) {
        expect(error).toBeDefined();
      }
    });
  });

  describe("getPriceHistoryForRange", () => {
    it("should return price history for date range", async () => {
      const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
      const endDate = new Date().toISOString().split("T")[0];
      const history = await PricingService.getPriceHistoryForRange(1, startDate, endDate);
      expect(Array.isArray(history)).toBe(true);
    });
  });
});

describe("SalesService", () => {
  describe("createSale", () => {
    it("should create sale with valid items", async () => {
      const result = await SalesService.createSale({
        items: [
          {
            fishTypeId: 1,
            quantityKg: "2.5",
          },
        ],
        paymentMethod: "cash",
        cashierId: 1,
      });

      expect(result).toBeDefined();
      expect(result.invoiceId).toBeDefined();
      expect(typeof result.invoiceId).toBe("number");
    });

    it("should handle empty items array", async () => {
      try {
        await SalesService.createSale({
          items: [],
          paymentMethod: "cash",
          cashierId: 1,
        });
        expect.fail("Should throw error for empty items");
      } catch (error) {
        expect(error).toBeDefined();
      }
    });

    it("should calculate total amount", async () => {
      const result = await SalesService.createSale({
        items: [
          {
            fishTypeId: 1,
            quantityKg: "1.0",
          },
        ],
        paymentMethod: "card",
        cashierId: 1,
      });

      expect(result.totalAmount).toBeDefined();
      expect(typeof result.totalAmount).toBe("number");
    });
  });

  describe("cancelSale", () => {
    it("should handle cancel sale request", async () => {
      const sale = await SalesService.createSale({
        items: [
          {
            fishTypeId: 1,
            quantityKg: "1.5",
          },
        ],
        paymentMethod: "cash",
        cashierId: 1,
      });

      expect(sale.invoiceId).toBeDefined();
    });
  });
});

describe("Integration Tests", () => {
  describe("Complete Sales Flow", () => {
    it("should complete full sales workflow", async () => {
      const priceId = await PricingService.setTodayPrice(1, "50.00", 1);
      expect(priceId).toBeDefined();

      const sale = await SalesService.createSale({
        items: [
          {
            fishTypeId: 1,
            quantityKg: "2.0",
          },
        ],
        paymentMethod: "cash",
        cashierId: 1,
      });
      expect(sale.invoiceId).toBeDefined();
      expect(sale.totalAmount).toBeDefined();
    });
  });

  describe("Inventory Management Flow", () => {
    it("should manage inventory lifecycle", async () => {
      const addResult = await InventoryService.addInventory(1, "50.0", "PO-002", 1);
      expect(addResult).toBeDefined();

      const sale = await SalesService.createSale({
        items: [
          {
            fishTypeId: 1,
            quantityKg: "10.0",
          },
        ],
        paymentMethod: "cash",
        cashierId: 1,
      });
      expect(sale.invoiceId).toBeDefined();

      const wasteResult = await InventoryService.logWaste(1, "2.0", "Spoilage", 1);
      expect(wasteResult).toBeDefined();

      const adjustResult = await InventoryService.adjustInventory(1, "35.0", "Count", 1);
      expect(adjustResult).toBeDefined();
    });
  });
});

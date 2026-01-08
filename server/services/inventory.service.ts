import {
  getInventoryByFishType,
  updateInventoryQuantity,
  logInventoryMovement,
  getInventoryMovements,
  getAllInventory,
  getFishTypeById,
} from "../db";

export class InventoryService {
  /**
   * Deduct inventory after a sale
   */
  static async deductInventory(
    fishTypeId: number,
    quantityKg: string,
    invoiceId: string,
    userId: number
  ) {
    const current = await getInventoryByFishType(fishTypeId);
    if (!current) {
      throw new Error(`No inventory record for fish type ${fishTypeId}`);
    }

    const currentQty = parseFloat(current.quantityKg);
    const deductQty = parseFloat(quantityKg);

    if (currentQty < deductQty) {
      throw new Error(
        `Insufficient inventory. Available: ${currentQty}kg, Requested: ${deductQty}kg`
      );
    }

    const newQty = (currentQty - deductQty).toFixed(3);
    await updateInventoryQuantity(fishTypeId, newQty);

    // Log the movement
    await logInventoryMovement({
      fishTypeId,
      movementType: "sale",
      quantityKg,
      referenceId: invoiceId,
      createdBy: userId,
    });

    return {
      previousQuantity: currentQty,
      deductedQuantity: deductQty,
      newQuantity: parseFloat(newQty),
    };
  }

  /**
   * Add inventory from purchase/supply
   */
  static async addInventory(
    fishTypeId: number,
    quantityKg: string,
    referenceId: string,
    userId: number,
    notes?: string
  ) {
    const current = await getInventoryByFishType(fishTypeId);
    const currentQty = current ? parseFloat(current.quantityKg) : 0;
    const addQty = parseFloat(quantityKg);
    const newQty = (currentQty + addQty).toFixed(3);

    await updateInventoryQuantity(fishTypeId, newQty);

    await logInventoryMovement({
      fishTypeId,
      movementType: "purchase",
      quantityKg,
      referenceId,
      notes,
      createdBy: userId,
    });

    return {
      previousQuantity: currentQty,
      addedQuantity: addQty,
      newQuantity: parseFloat(newQty),
    };
  }

  /**
   * Manual inventory adjustment
   */
  static async adjustInventory(
    fishTypeId: number,
    newQuantityKg: string,
    reason: string,
    userId: number
  ) {
    const current = await getInventoryByFishType(fishTypeId);
    const currentQty = current ? parseFloat(current.quantityKg) : 0;
    const targetQty = parseFloat(newQuantityKg);
    const difference = (targetQty - currentQty).toFixed(3);

    await updateInventoryQuantity(fishTypeId, newQuantityKg);

    await logInventoryMovement({
      fishTypeId,
      movementType: "adjustment",
      quantityKg: difference,
      notes: `Adjustment: ${reason}`,
      createdBy: userId,
    });

    return {
      previousQuantity: currentQty,
      newQuantity: targetQty,
      difference: parseFloat(difference),
    };
  }

  /**
   * Log waste/loss
   */
  static async logWaste(
    fishTypeId: number,
    quantityKg: string,
    reason: string,
    userId: number
  ) {
    const current = await getInventoryByFishType(fishTypeId);
    if (!current) {
      throw new Error(`No inventory record for fish type ${fishTypeId}`);
    }

    const currentQty = parseFloat(current.quantityKg);
    const wasteQty = parseFloat(quantityKg);

    if (currentQty < wasteQty) {
      throw new Error(
        `Cannot waste more than available. Available: ${currentQty}kg, Waste: ${wasteQty}kg`
      );
    }

    const newQty = (currentQty - wasteQty).toFixed(3);
    await updateInventoryQuantity(fishTypeId, newQty);

    await logInventoryMovement({
      fishTypeId,
      movementType: "waste",
      quantityKg,
      notes: `Waste: ${reason}`,
      createdBy: userId,
    });

    return {
      previousQuantity: currentQty,
      wastedQuantity: wasteQty,
      newQuantity: parseFloat(newQty),
    };
  }

  /**
   * Check for low stock alerts
   */
  static async checkLowStockAlerts() {
    const inventory = await getAllInventory();
    const alerts = [];

    for (const inv of inventory) {
      const fish = await getFishTypeById(inv.fishTypeId);
      if (!fish) continue;

      const currentQty = parseFloat(inv.quantityKg);
      const minAlert = parseFloat(fish.minStockAlertKg);

      if (currentQty <= minAlert) {
        alerts.push({
          fishTypeId: inv.fishTypeId,
          fishName: fish.nameAr,
          currentQuantity: currentQty,
          minAlertLevel: minAlert,
          isAlert: true,
        });
      }
    }

    return alerts;
  }

  /**
   * Get inventory movement history
   */
  static async getMovementHistory(fishTypeId: number, limit: number = 100) {
    return await getInventoryMovements(fishTypeId, limit);
  }
}

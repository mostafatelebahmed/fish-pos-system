import { getDailyPrice, setDailyPrice, getPriceHistory, getFishTypeById } from "../db";

export class PricingService {
  /**
   * Get today's price for a fish type
   * Returns null if not set yet
   */
  static async getTodayPrice(fishTypeId: number): Promise<string | null> {
    const today = this.getTodayDateString();
    const price = await getDailyPrice(fishTypeId, today);
    return price ? price.pricePerKg : null;
  }

  /**
   * Set today's price for a fish type
   */
  static async setTodayPrice(
    fishTypeId: number,
    pricePerKg: string,
    userId: number
  ): Promise<number> {
    const today = this.getTodayDateString();
    return await setDailyPrice({
      fishTypeId,
      date: today,
      pricePerKg,
      createdBy: userId,
    });
  }

  /**
   * Get price for a specific date
   */
  static async getPriceForDate(fishTypeId: number, date: string): Promise<string | null> {
    const price = await getDailyPrice(fishTypeId, date);
    return price ? price.pricePerKg : null;
  }

  /**
   * Calculate total price for a sale
   */
  static async calculateSalePrice(fishTypeId: number, quantityKg: string): Promise<string> {
    const price = await this.getTodayPrice(fishTypeId);
    if (!price) {
      throw new Error(`No price set for today for fish type ${fishTypeId}`);
    }

    const quantity = parseFloat(quantityKg);
    const pricePerKg = parseFloat(price);
    const total = (quantity * pricePerKg).toFixed(2);

    return total;
  }

  /**
   * Get price history for a fish type
   */
  static async getPriceHistoryForRange(
    fishTypeId: number,
    startDate: string,
    endDate: string
  ) {
    return await getPriceHistory(fishTypeId, startDate, endDate);
  }

  /**
   * Get average price for a date range
   */
  static async getAveragePriceForRange(
    fishTypeId: number,
    startDate: string,
    endDate: string
  ): Promise<number> {
    const history = await this.getPriceHistoryForRange(fishTypeId, startDate, endDate);

    if (history.length === 0) {
      return 0;
    }

    const sum = history.reduce((acc, item) => acc + parseFloat(item.pricePerKg), 0);
    return sum / history.length;
  }

  /**
   * Check if price is set for today
   */
  static async isPriceSetForToday(fishTypeId: number): Promise<boolean> {
    const price = await this.getTodayPrice(fishTypeId);
    return price !== null;
  }

  /**
   * Get all unset prices for today
   */
  static async getUnsetPricesForToday(fishTypeIds: number[]): Promise<number[]> {
    const unsetIds = [];

    for (const fishTypeId of fishTypeIds) {
      const isSet = await this.isPriceSetForToday(fishTypeId);
      if (!isSet) {
        unsetIds.push(fishTypeId);
      }
    }

    return unsetIds;
  }

  /**
   * Helper: Get today's date in YYYY-MM-DD format
   */
  private static getTodayDateString(): string {
    const today = new Date();
    return today.toISOString().split("T")[0];
  }
}

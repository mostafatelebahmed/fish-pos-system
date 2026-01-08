import {
  createWhatsappMessage,
  updateWhatsappMessageStatus,
  getPendingWhatsappMessages,
  getSystemSettings,
} from "../db";

/**
 * WhatsApp Business API Integration
 * Handles customer receipts and owner reports
 */
export class WhatsAppService {
  private static readonly API_BASE = "https://graph.instagram.com/v18.0";

  /**
   * Send receipt to customer via WhatsApp
   */
  static async sendCustomerReceipt(
    customerPhone: string,
    invoiceId: number,
    receiptText: string,
    mediaUrl?: string
  ): Promise<number> {
    try {
      // Create message record
      const result = await createWhatsappMessage({
        messageType: "receipt",
        recipientPhone: customerPhone,
        invoiceId,
        messageContent: receiptText,
        mediaUrl,
      });

      const messageId = (result as any).insertId || 0;

      // Send via WhatsApp API
      await this.sendMessage(customerPhone, receiptText, mediaUrl);

      // Update status
      await updateWhatsappMessageStatus(messageId, "sent");

      return messageId;
    } catch (error) {
      console.error("[WhatsAppService] Failed to send customer receipt:", error);
      throw error;
    }
  }

  /**
   * Send daily report to owner
   */
  static async sendDailyReport(
    ownerPhone: string,
    reportContent: string
  ): Promise<number> {
    try {
      const result = await createWhatsappMessage({
        messageType: "daily_report",
        recipientPhone: ownerPhone,
        messageContent: reportContent,
      });

      const messageId = (result as any).insertId || 0;

      await this.sendMessage(ownerPhone, reportContent);
      await updateWhatsappMessageStatus(messageId, "sent");

      return messageId;
    } catch (error) {
      console.error("[WhatsAppService] Failed to send daily report:", error);
      throw error;
    }
  }

  /**
   * Send weekly report to owner
   */
  static async sendWeeklyReport(
    ownerPhone: string,
    reportContent: string
  ): Promise<number> {
    try {
      const result = await createWhatsappMessage({
        messageType: "weekly_report",
        recipientPhone: ownerPhone,
        messageContent: reportContent,
      });

      const messageId = (result as any).insertId || 0;

      await this.sendMessage(ownerPhone, reportContent);
      await updateWhatsappMessageStatus(messageId, "sent");

      return messageId;
    } catch (error) {
      console.error("[WhatsAppService] Failed to send weekly report:", error);
      throw error;
    }
  }

  /**
   * Send monthly report to owner
   */
  static async sendMonthlyReport(
    ownerPhone: string,
    reportContent: string
  ): Promise<number> {
    try {
      const result = await createWhatsappMessage({
        messageType: "monthly_report",
        recipientPhone: ownerPhone,
        messageContent: reportContent,
      });

      const messageId = (result as any).insertId || 0;

      await this.sendMessage(ownerPhone, reportContent);
      await updateWhatsappMessageStatus(messageId, "sent");

      return messageId;
    } catch (error) {
      console.error("[WhatsAppService] Failed to send monthly report:", error);
      throw error;
    }
  }

  /**
   * Send low stock alert to owner
   */
  static async sendLowStockAlert(
    ownerPhone: string,
    fishName: string,
    currentQuantity: number,
    minAlertLevel: number
  ): Promise<number> {
    const alertMessage = `تنبيه: مخزون منخفض\n\nنوع السمك: ${fishName}\nالكمية الحالية: ${currentQuantity}kg\nالحد الأدنى: ${minAlertLevel}kg`;

    try {
      const result = await createWhatsappMessage({
        messageType: "alert",
        recipientPhone: ownerPhone,
        messageContent: alertMessage,
      });

      const messageId = (result as any).insertId || 0;

      await this.sendMessage(ownerPhone, alertMessage);
      await updateWhatsappMessageStatus(messageId, "sent");

      return messageId;
    } catch (error) {
      console.error("[WhatsAppService] Failed to send low stock alert:", error);
      throw error;
    }
  }

  /**
   * Retry sending pending messages
   */
  static async retrySendingPending(): Promise<void> {
    try {
      const pending = await getPendingWhatsappMessages();

      for (const msg of pending) {
        try {
          await this.sendMessage(msg.recipientPhone, msg.messageContent || "", msg.mediaUrl || undefined);
          await updateWhatsappMessageStatus(msg.id, "sent");
        } catch (error) {
          console.error(`Failed to send message ${msg.id}:`, error);
          await updateWhatsappMessageStatus(msg.id, "failed", (error as Error).message);
        }
      }
    } catch (error) {
      console.error("[WhatsAppService] Error retrying pending messages:", error);
    }
  }

  /**
   * Internal method to send message via WhatsApp API
   */
  private static async sendMessage(
    recipientPhone: string,
    messageText: string,
    mediaUrl?: string
  ): Promise<void> {
    try {
      const settings = await getSystemSettings();
      if (!settings || !settings.whatsappBusinessPhoneId || !settings.whatsappAccessToken) {
        throw new Error("WhatsApp Business API credentials not configured");
      }

      // Format phone number: remove any non-digits and add country code if needed
      const formattedPhone = this.formatPhoneNumber(recipientPhone);

      // Prepare payload
      const payload: any = {
        messaging_product: "whatsapp",
        to: formattedPhone,
      };

      if (mediaUrl) {
        // Send with media
        payload.type = "image";
        payload.image = {
          link: mediaUrl,
        };
      } else {
        // Send text message
        payload.type = "text";
        payload.text = {
          body: messageText,
        };
      }

      // Call WhatsApp API
      const response = await fetch(
        `${this.API_BASE}/${settings.whatsappBusinessPhoneId}/messages`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${settings.whatsappAccessToken}`,
          },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`WhatsApp API error: ${error.error?.message || response.statusText}`);
      }

      console.log(`[WhatsAppService] Message sent to ${formattedPhone}`);
    } catch (error) {
      console.error("[WhatsAppService] Error sending message:", error);
      throw error;
    }
  }

  /**
   * Format phone number for WhatsApp API
   * Expected format: 966XXXXXXXXX (Saudi Arabia example)
   */
  private static formatPhoneNumber(phone: string): string {
    // Remove any non-digit characters
    let cleaned = phone.replace(/\D/g, "");

    // If starts with 0, replace with country code 966
    if (cleaned.startsWith("0")) {
      cleaned = "966" + cleaned.substring(1);
    }

    // If doesn't start with country code, assume Saudi Arabia
    if (!cleaned.startsWith("966") && !cleaned.startsWith("1")) {
      cleaned = "966" + cleaned;
    }

    return cleaned;
  }
}

/**
 * Report Generator for WhatsApp
 */
export class ReportGenerator {
  static generateDailyReport(data: {
    date: string;
    totalSales: number;
    totalTransactions: number;
    bestSellingFish: string;
    averagePrice: number;
    lowStockItems: Array<{ name: string; quantity: number }>;
  }): string {
    const lines = [
      "📊 تقرير اليوم",
      `📅 التاريخ: ${data.date}`,
      "",
      "💰 المبيعات:",
      `إجمالي المبيعات: ${data.totalSales.toFixed(2)} ريال`,
      `عدد المعاملات: ${data.totalTransactions}`,
      `متوسط المعاملة: ${(data.totalSales / data.totalTransactions).toFixed(2)} ريال`,
      "",
      "🐟 الأكثر مبيعاً:",
      `${data.bestSellingFish}`,
      "",
      "⚠️ المخزون المنخفض:",
    ];

    if (data.lowStockItems.length > 0) {
      for (const item of data.lowStockItems) {
        lines.push(`• ${item.name}: ${item.quantity}kg`);
      }
    } else {
      lines.push("لا توجد مخزونات منخفضة");
    }

    return lines.join("\n");
  }

  static generateWeeklyReport(data: {
    startDate: string;
    endDate: string;
    totalSales: number;
    totalTransactions: number;
    topFish: Array<{ name: string; quantity: number; revenue: number }>;
    averageDailySales: number;
  }): string {
    const lines = [
      "📊 التقرير الأسبوعي",
      `📅 من ${data.startDate} إلى ${data.endDate}`,
      "",
      "💰 الملخص المالي:",
      `إجمالي المبيعات: ${data.totalSales.toFixed(2)} ريال`,
      `عدد المعاملات: ${data.totalTransactions}`,
      `متوسط المبيعات اليومي: ${data.averageDailySales.toFixed(2)} ريال`,
      "",
      "🐟 أفضل 5 أنواع سمك:",
    ];

    for (const fish of data.topFish) {
      lines.push(
        `• ${fish.name}: ${fish.quantity.toFixed(2)}kg - ${fish.revenue.toFixed(2)} ريال`
      );
    }

    return lines.join("\n");
  }

  static generateMonthlyReport(data: {
    month: string;
    year: string;
    totalSales: number;
    totalTransactions: number;
    totalProfit: number;
    topFish: Array<{ name: string; quantity: number; revenue: number }>;
    profitMargin: number;
  }): string {
    const lines = [
      "📊 التقرير الشهري",
      `📅 ${data.month}/${data.year}`,
      "",
      "💰 النتائج المالية:",
      `إجمالي المبيعات: ${data.totalSales.toFixed(2)} ريال`,
      `إجمالي الأرباح: ${data.totalProfit.toFixed(2)} ريال`,
      `هامش الربح: ${data.profitMargin.toFixed(2)}%`,
      `عدد المعاملات: ${data.totalTransactions}`,
      "",
      "🐟 أفضل 5 أنواع سمك:",
    ];

    for (const fish of data.topFish) {
      lines.push(
        `• ${fish.name}: ${fish.quantity.toFixed(2)}kg - ${fish.revenue.toFixed(2)} ريال`
      );
    }

    return lines.join("\n");
  }
}

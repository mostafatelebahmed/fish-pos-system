import { getPrinterDevices, updatePrinterConnectionStatus } from "../db";

/**
 * ESC/POS Thermal Printer Interface
 */
export interface IPrinter {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  isConnected(): boolean;
  printText(text: string): Promise<void>;
  printImage(imageData: Buffer): Promise<void>;
  printQRCode(data: string, size?: number): Promise<void>;
  cut(): Promise<void>;
}

/**
 * USB Thermal Printer Implementation
 */
export class USBThermalPrinter implements IPrinter {
  private connectionString: string;
  private model: string;
  private isConnectedFlag: boolean = false;

  constructor(connectionString: string, model: string) {
    this.connectionString = connectionString;
    this.model = model;
  }

  async connect(): Promise<void> {
    try {
      console.log(`[USBThermalPrinter] Connecting to ${this.connectionString}`);
      // Simulate connection
      await new Promise((resolve) => setTimeout(resolve, 300));
      this.isConnectedFlag = true;
      console.log(`[USBThermalPrinter] Connected`);
    } catch (error) {
      throw new Error(`Failed to connect to printer: ${error}`);
    }
  }

  async disconnect(): Promise<void> {
    this.isConnectedFlag = false;
    console.log(`[USBThermalPrinter] Disconnected`);
  }

  isConnected(): boolean {
    return this.isConnectedFlag;
  }

  async printText(text: string): Promise<void> {
    if (!this.isConnectedFlag) {
      throw new Error("Printer not connected");
    }
    console.log(`[USBThermalPrinter] Printing text: ${text.substring(0, 50)}...`);
    // Simulate print
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  async printImage(imageData: Buffer): Promise<void> {
    if (!this.isConnectedFlag) {
      throw new Error("Printer not connected");
    }
    console.log(`[USBThermalPrinter] Printing image (${imageData.length} bytes)`);
    // Simulate print
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  async printQRCode(data: string, size: number = 200): Promise<void> {
    if (!this.isConnectedFlag) {
      throw new Error("Printer not connected");
    }
    console.log(`[USBThermalPrinter] Printing QR code: ${data}`);
    // Simulate print
    await new Promise((resolve) => setTimeout(resolve, 150));
  }

  async cut(): Promise<void> {
    if (!this.isConnectedFlag) {
      throw new Error("Printer not connected");
    }
    console.log(`[USBThermalPrinter] Cutting paper`);
    // Simulate cut
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

/**
 * Network Thermal Printer Implementation
 */
export class NetworkThermalPrinter implements IPrinter {
  private connectionString: string;
  private model: string;
  private isConnectedFlag: boolean = false;
  private host: string;
  private port: number;

  constructor(connectionString: string, model: string) {
    this.connectionString = connectionString;
    this.model = model;

    const [host, portStr] = connectionString.split(":");
    this.host = host;
    this.port = parseInt(portStr || "9100", 10);
  }

  async connect(): Promise<void> {
    try {
      console.log(`[NetworkThermalPrinter] Connecting to ${this.host}:${this.port}`);
      // Simulate connection
      await new Promise((resolve) => setTimeout(resolve, 300));
      this.isConnectedFlag = true;
      console.log(`[NetworkThermalPrinter] Connected`);
    } catch (error) {
      throw new Error(`Failed to connect to printer: ${error}`);
    }
  }

  async disconnect(): Promise<void> {
    this.isConnectedFlag = false;
    console.log(`[NetworkThermalPrinter] Disconnected`);
  }

  isConnected(): boolean {
    return this.isConnectedFlag;
  }

  async printText(text: string): Promise<void> {
    if (!this.isConnectedFlag) {
      throw new Error("Printer not connected");
    }
    console.log(`[NetworkThermalPrinter] Printing text`);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  async printImage(imageData: Buffer): Promise<void> {
    if (!this.isConnectedFlag) {
      throw new Error("Printer not connected");
    }
    console.log(`[NetworkThermalPrinter] Printing image`);
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  async printQRCode(data: string, size: number = 200): Promise<void> {
    if (!this.isConnectedFlag) {
      throw new Error("Printer not connected");
    }
    console.log(`[NetworkThermalPrinter] Printing QR code`);
    await new Promise((resolve) => setTimeout(resolve, 150));
  }

  async cut(): Promise<void> {
    if (!this.isConnectedFlag) {
      throw new Error("Printer not connected");
    }
    console.log(`[NetworkThermalPrinter] Cutting paper`);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

/**
 * Receipt Formatter for Cashier Printer
 */
export class CashierReceiptFormatter {
  static formatReceipt(
    invoice: any & {
      items: any[];
      services: any[];
      restaurantName: string;
      restaurantPhone: string;
    }
  ): string {
    const lines: string[] = [];
    const width = 40;

    // Header
    lines.push(this.centerText(invoice.restaurantName, width));
    lines.push(this.centerText(invoice.restaurantPhone, width));
    lines.push(this.repeat("=", width));

    // Invoice info
    lines.push(`Invoice: ${invoice.invoiceNumber}`);
    lines.push(`Date: ${new Date(invoice.createdAt).toLocaleString("ar-SA")}`);
    lines.push(this.repeat("-", width));

    // Items header
    lines.push("Item                 Qty  Price");
    lines.push(this.repeat("-", width));

    // Items
    for (const item of invoice.items) {
      const qty = parseFloat(item.quantityKg).toFixed(3);
      const price = parseFloat(item.pricePerKg).toFixed(2);
      const subtotal = parseFloat(item.subtotalSAR).toFixed(2);

      lines.push(`Fish ${qty}kg @ ${price}SAR`);
      lines.push(this.rightAlignText(`${subtotal} SAR`, width));
    }

    // Services
    if (invoice.services && invoice.services.length > 0) {
      lines.push(this.repeat("-", width));
      for (const svc of invoice.services) {
        const subtotal = parseFloat(svc.subtotalSAR).toFixed(2);
        lines.push(`Service x${svc.quantity}`);
        lines.push(this.rightAlignText(`${subtotal} SAR`, width));
      }
    }

    // Total
    lines.push(this.repeat("=", width));
    const total = parseFloat(invoice.totalAmountSAR).toFixed(2);
    lines.push(this.rightAlignText(`TOTAL: ${total} SAR`, width));
    lines.push(this.repeat("=", width));

    // Payment method
    lines.push(`Payment: ${invoice.paymentMethod}`);

    if (invoice.customerName) {
      lines.push(`Customer: ${invoice.customerName}`);
    }

    if (invoice.customerPhone) {
      lines.push(`Phone: ${invoice.customerPhone}`);
    }

    lines.push("");
    lines.push(this.centerText("Thank you!", width));
    lines.push("");

    return lines.join("\n");
  }

  private static centerText(text: string, width: number): string {
    const padding = Math.max(0, Math.floor((width - text.length) / 2));
    return " ".repeat(padding) + text;
  }

  private static rightAlignText(text: string, width: number): string {
    const padding = Math.max(0, width - text.length);
    return " ".repeat(padding) + text;
  }

  private static repeat(char: string, count: number): string {
    return char.repeat(count);
  }
}

/**
 * Receipt Formatter for Kitchen Printer
 * Shows only items and weight, no prices
 */
export class KitchenReceiptFormatter {
  static formatReceipt(
    invoice: any & {
      items: any[];
      restaurantName: string;
    }
  ): string {
    const lines: string[] = [];
    const width = 32;

    // Header
    lines.push(this.centerText("KITCHEN TICKET", width));
    lines.push(this.centerText(invoice.restaurantName, width));
    lines.push(this.repeat("=", width));

    // Invoice info
    lines.push(`Order: ${invoice.invoiceNumber}`);
    lines.push(`Time: ${new Date(invoice.createdAt).toLocaleTimeString("ar-SA")}`);
    lines.push(this.repeat("-", width));

    // Items
    lines.push(this.centerText("ITEMS", width));
    lines.push(this.repeat("-", width));

    for (const item of invoice.items) {
      const qty = parseFloat(item.quantityKg).toFixed(3);
      lines.push(`${qty} kg`);
    }

    lines.push(this.repeat("=", width));
    lines.push("");

    return lines.join("\n");
  }

  private static centerText(text: string, width: number): string {
    const padding = Math.max(0, Math.floor((width - text.length) / 2));
    return " ".repeat(padding) + text;
  }

  private static repeat(char: string, count: number): string {
    return char.repeat(count);
  }
}

/**
 * Printer Manager
 */
export class PrinterManager {
  private printers: Map<number, IPrinter> = new Map();
  private cashierPrinter: number | null = null;
  private kitchenPrinter: number | null = null;

  async initializePrinters(): Promise<void> {
    const devices = await getPrinterDevices();

    for (const device of devices) {
      let printer: IPrinter;

      switch (device.connectionType) {
        case "usb":
          printer = new USBThermalPrinter(device.connectionString, device.model || "Unknown");
          break;
        case "network":
          printer = new NetworkThermalPrinter(device.connectionString, device.model || "Unknown");
          break;
        default:
          console.warn(`Unknown printer connection type: ${device.connectionType}`);
          continue;
      }

      this.printers.set(device.id, printer);

      // Try to connect
      try {
        await printer.connect();
        await updatePrinterConnectionStatus(device.id, true);

        if (device.printerType === "cashier" && !this.cashierPrinter) {
          this.cashierPrinter = device.id;
        } else if (device.printerType === "kitchen" && !this.kitchenPrinter) {
          this.kitchenPrinter = device.id;
        }
      } catch (error) {
        console.error(`Failed to initialize printer ${device.id}:`, error);
        await updatePrinterConnectionStatus(device.id, false);
      }
    }
  }

  async printCashierReceipt(receiptText: string, qrCode?: string): Promise<void> {
    if (!this.cashierPrinter) {
      throw new Error("No cashier printer configured");
    }

    const printer = this.printers.get(this.cashierPrinter);
    if (!printer) {
      throw new Error("Cashier printer not found");
    }

    try {
      await printer.printText(receiptText);

      if (qrCode) {
        await printer.printQRCode(qrCode);
      }

      await printer.cut();
    } catch (error) {
      console.error("Failed to print cashier receipt:", error);
      throw error;
    }
  }

  async printKitchenTicket(ticketText: string): Promise<void> {
    if (!this.kitchenPrinter) {
      throw new Error("No kitchen printer configured");
    }

    const printer = this.printers.get(this.kitchenPrinter);
    if (!printer) {
      throw new Error("Kitchen printer not found");
    }

    try {
      await printer.printText(ticketText);
      await printer.cut();
    } catch (error) {
      console.error("Failed to print kitchen ticket:", error);
      throw error;
    }
  }

  async reconnectAll(): Promise<void> {
    const promises: Promise<void>[] = [];

    this.printers.forEach((printer, printerId) => {
      const promise = (async () => {
        try {
          if (printer.isConnected()) {
            await printer.disconnect();
          }
          await printer.connect();
          await updatePrinterConnectionStatus(printerId, true);
        } catch (error) {
          console.error(`Failed to reconnect printer ${printerId}:`, error);
          await updatePrinterConnectionStatus(printerId, false);
        }
      })();
      promises.push(promise);
    });

    await Promise.all(promises);
  }
}

// Singleton instance
let printerManager: PrinterManager | null = null;

export async function getPrinterManager(): Promise<PrinterManager> {
  if (!printerManager) {
    printerManager = new PrinterManager();
    await printerManager.initializePrinters();
  }
  return printerManager;
}

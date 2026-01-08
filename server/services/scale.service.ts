import { getScaleDevices, updateScaleConnectionStatus } from "../db";

/**
 * Abstract scale interface for different hardware models
 */
export interface IScale {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  readWeight(): Promise<number>; // Returns weight in kg
  isConnected(): boolean;
  getModel(): string;
}

/**
 * USB Scale Implementation
 * Supports common USB scales via serial protocol
 */
export class USBScale implements IScale {
  private connectionString: string;
  private model: string;
  private isConnectedFlag: boolean = false;
  private port: any = null; // SerialPort instance (requires serialport package)

  constructor(connectionString: string, model: string) {
    this.connectionString = connectionString;
    this.model = model;
  }

  async connect(): Promise<void> {
    try {
      // In production, this would use the serialport package
      // For now, we simulate the connection
      console.log(`[USBScale] Connecting to ${this.connectionString} (${this.model})`);

      // Simulate connection delay
      await new Promise((resolve) => setTimeout(resolve, 500));

      this.isConnectedFlag = true;
      console.log(`[USBScale] Connected successfully`);
    } catch (error) {
      console.error(`[USBScale] Connection failed:`, error);
      throw new Error(`Failed to connect to USB scale: ${error}`);
    }
  }

  async disconnect(): Promise<void> {
    try {
      if (this.port) {
        // Close port if using serialport
        await new Promise((resolve) => {
          this.port.close(resolve);
        });
      }
      this.isConnectedFlag = false;
      console.log(`[USBScale] Disconnected`);
    } catch (error) {
      console.error(`[USBScale] Disconnection error:`, error);
    }
  }

  async readWeight(): Promise<number> {
    if (!this.isConnectedFlag) {
      throw new Error("Scale not connected");
    }

    try {
      // Simulate weight reading
      // In production, this would read from the serial port
      // Common format: "1234.5" (grams) or "1.2345" (kg) depending on scale model

      // Simulate reading with small delay
      await new Promise((resolve) => setTimeout(resolve, 100));

      // For demo purposes, return a simulated weight
      // In production, parse actual serial data
      const simulatedWeight = (Math.random() * 5 + 0.1).toFixed(3); // 0.1 - 5.1 kg
      return parseFloat(simulatedWeight);
    } catch (error) {
      console.error(`[USBScale] Weight reading failed:`, error);
      throw new Error(`Failed to read weight from USB scale: ${error}`);
    }
  }

  isConnected(): boolean {
    return this.isConnectedFlag;
  }

  getModel(): string {
    return this.model;
  }
}

/**
 * Serial Scale Implementation
 * For scales connected via RS-232 serial port
 */
export class SerialScale implements IScale {
  private connectionString: string;
  private model: string;
  private isConnectedFlag: boolean = false;

  constructor(connectionString: string, model: string) {
    this.connectionString = connectionString;
    this.model = model;
  }

  async connect(): Promise<void> {
    try {
      console.log(`[SerialScale] Connecting to ${this.connectionString} (${this.model})`);

      // Simulate connection
      await new Promise((resolve) => setTimeout(resolve, 500));

      this.isConnectedFlag = true;
      console.log(`[SerialScale] Connected successfully`);
    } catch (error) {
      console.error(`[SerialScale] Connection failed:`, error);
      throw new Error(`Failed to connect to serial scale: ${error}`);
    }
  }

  async disconnect(): Promise<void> {
    this.isConnectedFlag = false;
    console.log(`[SerialScale] Disconnected`);
  }

  async readWeight(): Promise<number> {
    if (!this.isConnectedFlag) {
      throw new Error("Scale not connected");
    }

    try {
      // Simulate weight reading
      await new Promise((resolve) => setTimeout(resolve, 100));

      const simulatedWeight = (Math.random() * 5 + 0.1).toFixed(3);
      return parseFloat(simulatedWeight);
    } catch (error) {
      console.error(`[SerialScale] Weight reading failed:`, error);
      throw new Error(`Failed to read weight from serial scale: ${error}`);
    }
  }

  isConnected(): boolean {
    return this.isConnectedFlag;
  }

  getModel(): string {
    return this.model;
  }
}

/**
 * Network Scale Implementation
 * For scales accessible via TCP/IP
 */
export class NetworkScale implements IScale {
  private connectionString: string;
  private model: string;
  private isConnectedFlag: boolean = false;
  private host: string;
  private port: number;

  constructor(connectionString: string, model: string) {
    this.connectionString = connectionString;
    this.model = model;

    // Parse connection string: "192.168.1.100:5000"
    const [host, portStr] = connectionString.split(":");
    this.host = host;
    this.port = parseInt(portStr || "5000", 10);
  }

  async connect(): Promise<void> {
    try {
      console.log(`[NetworkScale] Connecting to ${this.host}:${this.port} (${this.model})`);

      // In production, establish TCP connection
      // For now, simulate
      await new Promise((resolve) => setTimeout(resolve, 500));

      this.isConnectedFlag = true;
      console.log(`[NetworkScale] Connected successfully`);
    } catch (error) {
      console.error(`[NetworkScale] Connection failed:`, error);
      throw new Error(`Failed to connect to network scale: ${error}`);
    }
  }

  async disconnect(): Promise<void> {
    this.isConnectedFlag = false;
    console.log(`[NetworkScale] Disconnected`);
  }

  async readWeight(): Promise<number> {
    if (!this.isConnectedFlag) {
      throw new Error("Scale not connected");
    }

    try {
      // Send request to scale and read response
      await new Promise((resolve) => setTimeout(resolve, 100));

      const simulatedWeight = (Math.random() * 5 + 0.1).toFixed(3);
      return parseFloat(simulatedWeight);
    } catch (error) {
      console.error(`[NetworkScale] Weight reading failed:`, error);
      throw new Error(`Failed to read weight from network scale: ${error}`);
    }
  }

  isConnected(): boolean {
    return this.isConnectedFlag;
  }

  getModel(): string {
    return this.model;
  }
}

/**
 * Scale Manager
 * Handles multiple scales and provides unified interface
 */
export class ScaleManager {
  private scales: Map<number, IScale> = new Map();
  private activeScaleId: number | null = null;

  /**
   * Initialize scales from database configuration
   */
  async initializeScales(): Promise<void> {
    const devices = await getScaleDevices();

    for (const device of devices) {
      let scale: IScale;

      switch (device.deviceType) {
        case "usb":
          scale = new USBScale(device.connectionString, device.model || "Unknown");
          break;
        case "serial":
          scale = new SerialScale(device.connectionString, device.model || "Unknown");
          break;
        case "network":
          scale = new NetworkScale(device.connectionString, device.model || "Unknown");
          break;
        default:
          console.warn(`Unknown scale type: ${device.deviceType}`);
          continue;
      }

      this.scales.set(device.id, scale);

      // Try to connect
      try {
        await scale.connect();
        await updateScaleConnectionStatus(device.id, true);
        if (!this.activeScaleId) {
          this.activeScaleId = device.id;
        }
      } catch (error) {
        console.error(`Failed to initialize scale ${device.id}:`, error);
        await updateScaleConnectionStatus(device.id, false);
      }
    }
  }

  /**
   * Get active scale
   */
  getActiveScale(): IScale | null {
    if (!this.activeScaleId) return null;
    return this.scales.get(this.activeScaleId) || null;
  }

  /**
   * Set active scale
   */
  setActiveScale(scaleId: number): boolean {
    if (this.scales.has(scaleId)) {
      this.activeScaleId = scaleId;
      return true;
    }
    return false;
  }

  /**
   * Read weight from active scale with retry logic
   */
  async readWeight(maxRetries: number = 3): Promise<number> {
    const scale = this.getActiveScale();
    if (!scale) {
      throw new Error("No active scale configured");
    }

    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`[ScaleManager] Reading weight (attempt ${attempt}/${maxRetries})`);
        const weight = await scale.readWeight();

        // Validate weight
        if (weight < 0 || weight > 100) {
          throw new Error(`Invalid weight reading: ${weight}kg`);
        }

        return weight;
      } catch (error) {
        lastError = error as Error;
        console.warn(`[ScaleManager] Attempt ${attempt} failed:`, error);

        if (attempt < maxRetries) {
          // Wait before retry
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
      }
    }

    throw new Error(
      `Failed to read weight after ${maxRetries} attempts: ${lastError?.message}`
    );
  }

  /**
   * Check all scale connections
   */
  async checkConnections(): Promise<Map<number, boolean>> {
    const status = new Map<number, boolean>();

    this.scales.forEach((scale, scaleId) => {
      status.set(scaleId, scale.isConnected());
    });

    return status;
  }

  /**
   * Reconnect to all scales
   */
  async reconnectAll(): Promise<void> {
    const promises: Promise<void>[] = [];

    this.scales.forEach((scale, scaleId) => {
      const promise = (async () => {
        try {
          if (scale.isConnected()) {
            await scale.disconnect();
          }
          await scale.connect();
          await updateScaleConnectionStatus(scaleId, true);
        } catch (error) {
          console.error(`Failed to reconnect scale ${scaleId}:`, error);
          await updateScaleConnectionStatus(scaleId, false);
        }
      })();
      promises.push(promise);
    });

    await Promise.all(promises);
  }
}

// Singleton instance
let scaleManager: ScaleManager | null = null;

export async function getScaleManager(): Promise<ScaleManager> {
  if (!scaleManager) {
    scaleManager = new ScaleManager();
    await scaleManager.initializeScales();
  }
  return scaleManager;
}

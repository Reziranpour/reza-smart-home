/**
 * App settings and API configuration
 */

export class AppSettings {
  static DEFAULT_HOST = '192.168.4.1';
  static DEFAULT_PORT = 80;
  static POLL_INTERVAL_MS = 5000;
  static SENSOR_READ_INTERVAL_MS = 5000;

  static getBaseUrl(host?: string, port?: number): string {
    const h = host || this.DEFAULT_HOST;
    const p = port || this.DEFAULT_PORT;
    return `http://${h}:${p}`;
  }
}

export interface DeviceConfig {
  host: string;
  port: number;
}

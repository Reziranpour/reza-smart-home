import { SensorRecord } from './database';

export interface TemperatureStats {
  min: number | null;
  max: number | null;
  avg: number | null;
  minTime: number | null;
  maxTime: number | null;
  count: number;
}

export interface HumidityStats {
  min: number | null;
  max: number | null;
  avg: number | null;
  minTime: number | null;
  maxTime: number | null;
  count: number;
}

export class AnalysisUtils {
  /**
   * Calculate min/max/avg for temperature, excluding null and sensor errors.
   * Treats 0 as valid, excludes null and invalid samples.
   */
  static calculateTemperatureStats(records: SensorRecord[]): TemperatureStats {
    const valid = records.filter((r) => r.sensorOk && r.temp !== null);
    
    if (valid.length === 0) {
      return { min: null, max: null, avg: null, minTime: null, maxTime: null, count: 0 };
    }

    const temps = valid.map((r) => r.temp!);
    const min = Math.min(...temps);
    const max = Math.max(...temps);
    const avg = temps.reduce((a, b) => a + b, 0) / temps.length;

    const minRecord = valid.find((r) => r.temp === min);
    const maxRecord = valid.find((r) => r.temp === max);

    return {
      min,
      max,
      avg,
      minTime: minRecord?.receivedAt || null,
      maxTime: maxRecord?.receivedAt || null,
      count: valid.length,
    };
  }

  /**
   * Calculate min/max/avg for humidity
   */
  static calculateHumidityStats(records: SensorRecord[]): HumidityStats {
    const valid = records.filter((r) => r.sensorOk && r.hum !== null);
    
    if (valid.length === 0) {
      return { min: null, max: null, avg: null, minTime: null, maxTime: null, count: 0 };
    }

    const hums = valid.map((r) => r.hum!);
    const min = Math.min(...hums);
    const max = Math.max(...hums);
    const avg = hums.reduce((a, b) => a + b, 0) / hums.length;

    const minRecord = valid.find((r) => r.hum === min);
    const maxRecord = valid.find((r) => r.hum === max);

    return {
      min,
      max,
      avg,
      minTime: minRecord?.receivedAt || null,
      maxTime: maxRecord?.receivedAt || null,
      count: valid.length,
    };
  }

  /**
   * Detect anomalies based on thresholds
   */
  static isAnomaly(
    value: number | null,
    sensorOk: boolean,
    lowThreshold: number,
    highThreshold: number
  ): { isAnomaly: boolean; reason: string | null } {
    if (!sensorOk) {
      return { isAnomaly: true, reason: 'خطای سنسور' };
    }
    if (value === null) {
      return { isAnomaly: true, reason: 'داده نامعتبر' };
    }
    if (value < lowThreshold || value > highThreshold) {
      return { isAnomaly: true, reason: 'خارج از محدوده' };
    }
    return { isAnomaly: false, reason: null };
  }

  /**
   * Filter records by date range (Unix ms)
   */
  static filterByDateRange(
    records: SensorRecord[],
    startMs: number,
    endMs: number
  ): SensorRecord[] {
    return records.filter((r) => r.receivedAt >= startMs && r.receivedAt <= endMs);
  }

  /**
   * Get start and end of today in device timezone
   */
  static getTodayRange(): { start: number; end: number } {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    return { start: start.getTime(), end: end.getTime() };
  }
}

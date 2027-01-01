import { AnalysisUtils } from '../utils/analysis';
import { SensorRecord } from '../utils/database';

describe('AnalysisUtils', () => {
  const mockRecord = (overrides: Partial<SensorRecord> = {}): SensorRecord => ({
    id: 1,
    deviceId: 'test-device',
    bootId: 123,
    seq: 1,
    receivedAt: Date.now(),
    temp: 25.0,
    hum: 50.0,
    relay: 'OFF',
    mode: 'AUTO',
    sensorOk: true,
    ...overrides,
  });

  describe('calculateTemperatureStats', () => {
    it('should return nulls for empty array', () => {
      const stats = AnalysisUtils.calculateTemperatureStats([]);
      expect(stats.min).toBeNull();
      expect(stats.max).toBeNull();
      expect(stats.avg).toBeNull();
      expect(stats.count).toBe(0);
    });

    it('should calculate correctly with valid data', () => {
      const records = [
        mockRecord({ temp: 20, receivedAt: 1000 }),
        mockRecord({ temp: 30, receivedAt: 2000 }),
        mockRecord({ temp: 25, receivedAt: 3000 }),
      ];
      
      const stats = AnalysisUtils.calculateTemperatureStats(records);
      expect(stats.min).toBe(20);
      expect(stats.max).toBe(30);
      expect(stats.avg).toBe(25);
      expect(stats.count).toBe(3);
    });

    it('should exclude null values', () => {
      const records = [
        mockRecord({ temp: 20 }),
        mockRecord({ temp: null, sensorOk: false }),
        mockRecord({ temp: 30 }),
      ];
      
      const stats = AnalysisUtils.calculateTemperatureStats(records);
      expect(stats.count).toBe(2);
      expect(stats.min).toBe(20);
      expect(stats.max).toBe(30);
    });

    it('should treat 0 as valid', () => {
      const records = [
        mockRecord({ temp: 0 }),
        mockRecord({ temp: 10 }),
      ];
      
      const stats = AnalysisUtils.calculateTemperatureStats(records);
      expect(stats.min).toBe(0);
      expect(stats.count).toBe(2);
    });

    it('should exclude sensor errors', () => {
      const records = [
        mockRecord({ temp: 20, sensorOk: true }),
        mockRecord({ temp: 99, sensorOk: false }),
      ];
      
      const stats = AnalysisUtils.calculateTemperatureStats(records);
      expect(stats.count).toBe(1);
      expect(stats.max).toBe(20);
    });
  });

  describe('isAnomaly', () => {
    it('should detect low temperature', () => {
      const result = AnalysisUtils.isAnomaly(5, true, 10, 35);
      expect(result.isAnomaly).toBe(true);
      expect(result.reason).toBe('خارج از محدوده');
    });

    it('should detect high temperature', () => {
      const result = AnalysisUtils.isAnomaly(40, true, 10, 35);
      expect(result.isAnomaly).toBe(true);
    });

    it('should return false for valid range', () => {
      const result = AnalysisUtils.isAnomaly(25, true, 10, 35);
      expect(result.isAnomaly).toBe(false);
      expect(result.reason).toBeNull();
    });

    it('should detect sensor error', () => {
      const result = AnalysisUtils.isAnomaly(25, false, 10, 35);
      expect(result.isAnomaly).toBe(true);
      expect(result.reason).toBe('خطای سنسور');
    });
  });
});

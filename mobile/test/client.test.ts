import { StatusValidator } from '../api/client';

describe('StatusValidator', () => {
  it('should validate correct status response', () => {
    const validResponse = {
      deviceId: 'esp32-01',
      bootId: 12345,
      seq: 100,
      uptimeMs: 60000,
      temp: 25.5,
      hum: 50.0,
      sensorOk: true,
      relay: 'ON',
      mode: 'AUTO',
      threshold: 30.0,
    };

    expect(StatusValidator.validate(validResponse)).toBe(true);
  });

  it('should accept null temp/hum', () => {
    const responseWithNulls = {
      deviceId: 'esp32-01',
      bootId: 12345,
      seq: 100,
      uptimeMs: 60000,
      temp: null,
      hum: null,
      sensorOk: false,
      relay: 'OFF',
      mode: 'AUTO',
      threshold: 30.0,
    };

    expect(StatusValidator.validate(responseWithNulls)).toBe(true);
  });

  it('should reject invalid relay state', () => {
    const invalidResponse = {
      deviceId: 'esp32-01',
      bootId: 12345,
      seq: 100,
      uptimeMs: 60000,
      temp: 25.0,
      hum: 50.0,
      sensorOk: true,
      relay: 'INVALID',
      mode: 'AUTO',
      threshold: 30.0,
    };

    expect(StatusValidator.validate(invalidResponse)).toBe(false);
  });

  it('should reject NaN in temp', () => {
    const invalidResponse = {
      deviceId: 'esp32-01',
      bootId: 12345,
      seq: 100,
      uptimeMs: 60000,
      temp: NaN,
      hum: 50.0,
      sensorOk: true,
      relay: 'ON',
      mode: 'AUTO',
      threshold: 30.0,
    };

    expect(StatusValidator.validate(invalidResponse)).toBe(false);
  });
});

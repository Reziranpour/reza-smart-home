/**
 * Reza Smart Home — API Client
 * REST API with timeout, abort, runtime validation.
 */

export interface StatusResponse {
  deviceId: string;
  bootId: number;
  seq: number;
  uptimeMs: number;
  temp: number | null;
  hum: number | null;
  sensorOk: boolean;
  relay: 'ON' | 'OFF';
  mode: 'AUTO' | 'MANUAL';
  threshold: number;
}

export interface RelayManualRequest {
  mode: 'MANUAL';
  relay: 'ON' | 'OFF';
}

export interface RelayAutoRequest {
  mode: 'AUTO';
}

export type RelayRequest = RelayManualRequest | RelayAutoRequest;

export class SmartHomeClient {
  private baseUrl: string;
  private timeoutMs: number;
  private abortController: AbortController | null = null;

  constructor(baseUrl: string, timeoutMs = 5000) {
    this.baseUrl = baseUrl.replace(/\/$/, ''); // remove trailing slash
    this.timeoutMs = timeoutMs;
  }

  private async request<T>(
    endpoint: string,
    options: { method?: string; body?: string; signal?: AbortSignal } = {}
  ): Promise<T> {
    this.abortController = new AbortController();
    const timeoutId = setTimeout(() => this.abortController?.abort(), this.timeoutMs);

    try {
      const url = `${this.baseUrl}${endpoint}`;
      const response = await fetch(url, {
        method: options.method || 'GET',
        headers: { 'Content-Type': 'application/json' },
        body: options.body,
        signal: this.abortController.signal,
      });

      const text = await response.text();
      if (!response.ok) {
        let errorMsg = `HTTP ${response.status}`;
        try {
          const errJson = JSON.parse(text);
          if (errJson.error) errorMsg = errJson.error;
        } catch {}
        throw new Error(errorMsg);
      }

      const data = JSON.parse(text);
      return data as T;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  async getStatus(signal?: AbortSignal): Promise<StatusResponse> {
    const data = await this.request<unknown>('/api/status', { signal });
    this.validateStatus(data);
    return data as StatusResponse;
  }

  async setRelay(req: RelayRequest): Promise<StatusResponse> {
    const data = await this.request<unknown>('/api/relay', {
      method: 'POST',
      body: JSON.stringify(req),
    });
    this.validateStatus(data);
    return data as StatusResponse;
  }

  async setThreshold(threshold: number): Promise<StatusResponse> {
    const data = await this.request<unknown>('/api/threshold', {
      method: 'POST',
      body: JSON.stringify({ threshold }),
    });
    this.validateStatus(data);
    return data as StatusResponse;
  }

  async getLegacyData(signal?: AbortSignal): Promise<StatusResponse> {
    const data = await this.request<unknown>('/api/data', { signal });
    this.validateStatus(data);
    return data as StatusResponse;
  }

  abort(): void {
    this.abortController?.abort();
  }

  private validateStatus(data: unknown): void {
    if (typeof data !== 'object' || data === null) {
      throw new Error('Invalid response: not an object');
    }
    const d = data as Record<string, unknown>;
    
    // Required fields
    if (typeof d.deviceId !== 'string' || !d.deviceId) throw new Error('Missing deviceId');
    if (typeof d.bootId !== 'number') throw new Error('Invalid bootId');
    if (typeof d.seq !== 'number') throw new Error('Invalid seq');
    if (typeof d.uptimeMs !== 'number') throw new Error('Invalid uptimeMs');
    if (typeof d.sensorOk !== 'boolean') throw new Error('Invalid sensorOk');
    if (!['ON', 'OFF'].includes(d.relay as string)) throw new Error('Invalid relay');
    if (!['AUTO', 'MANUAL'].includes(d.mode as string)) throw new Error('Invalid mode');
    if (typeof d.threshold !== 'number' || Number.isNaN(d.threshold)) throw new Error('Invalid threshold');
    
    // Temp/hum can be null or finite number
    if (d.temp !== null && (typeof d.temp !== 'number' || Number.isNaN(d.temp))) {
      throw new Error('Invalid temp');
    }
    if (d.hum !== null && (typeof d.hum !== 'number' || Number.isNaN(d.hum))) {
      throw new Error('Invalid hum');
    }
  }
}

export default SmartHomeClient;

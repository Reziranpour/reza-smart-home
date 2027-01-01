import * as SQLite from 'expo-sqlite';
import { StatusResponse } from '../api/client';

const DB_NAME = 'reza-smart-home.db';

export interface SensorRecord {
  id?: number;
  deviceId: string;
  bootId: number;
  seq: number;
  receivedAt: number; // Unix timestamp ms
  temp: number | null;
  hum: number | null;
  relay: 'ON' | 'OFF';
  mode: 'AUTO' | 'MANUAL';
  sensorOk: boolean;
}

export class DatabaseManager {
  private db: SQLite.SQLiteDatabase | null = null;

  async init(): Promise<void> {
    this.db = await SQLite.openDatabaseAsync(DB_NAME);
    await this.db.execAsync(`
      PRAGMA journal_mode = WAL;
      
      CREATE TABLE IF NOT EXISTS sensor_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        deviceId TEXT NOT NULL,
        bootId INTEGER NOT NULL,
        seq INTEGER NOT NULL,
        receivedAt INTEGER NOT NULL,
        temp REAL,
        hum REAL,
        relay TEXT NOT NULL,
        mode TEXT NOT NULL,
        sensorOk INTEGER NOT NULL,
        UNIQUE(deviceId, bootId, seq)
      );

      CREATE INDEX IF NOT EXISTS idx_receivedAt ON sensor_history(receivedAt);
      CREATE INDEX IF NOT EXISTS idx_deviceId ON sensor_history(deviceId);
    `);
  }

  async insertSensorData(status: StatusResponse, receivedAt: number): Promise<boolean> {
    if (!this.db) throw new Error('Database not initialized');

    const sql = `
      INSERT OR IGNORE INTO sensor_history 
      (deviceId, bootId, seq, receivedAt, temp, hum, relay, mode, sensorOk)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    try {
      await this.db.runAsync(sql, [
        status.deviceId,
        status.bootId,
        status.seq,
        receivedAt,
        status.temp,
        status.hum,
        status.relay,
        status.mode,
        status.sensorOk ? 1 : 0,
      ]);
      return true;
    } catch (error: any) {
      // UNIQUE constraint violation = duplicate, ignore
      if (error.message?.includes('UNIQUE constraint failed')) {
        return false;
      }
      throw error;
    }
  }

  async getHistory(
    deviceId: string,
    startTime?: number,
    endTime?: number
  ): Promise<SensorRecord[]> {
    if (!this.db) throw new Error('Database not initialized');

    let sql = 'SELECT * FROM sensor_history WHERE deviceId = ?';
    const params: any[] = [deviceId];

    if (startTime !== undefined) {
      sql += ' AND receivedAt >= ?';
      params.push(startTime);
    }
    if (endTime !== undefined) {
      sql += ' AND receivedAt <= ?';
      params.push(endTime);
    }

    sql += ' ORDER BY receivedAt DESC';

    const results = await this.db.getAllAsync<SensorRecord>(sql, params);
    
    return results.map((row) => ({
      id: row.id,
      deviceId: row.deviceId,
      bootId: row.bootId,
      seq: row.seq,
      receivedAt: row.receivedAt,
      temp: row.temp,
      hum: row.hum,
      relay: row.relay as 'ON' | 'OFF',
      mode: row.mode as 'AUTO' | 'MANUAL',
      sensorOk: Boolean(row.sensorOk),
    }));
  }

  async deleteHistory(deviceId: string): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');
    await this.db.runAsync('DELETE FROM sensor_history WHERE deviceId = ?', [deviceId]);
  }
}

export const dbManager = new DatabaseManager();

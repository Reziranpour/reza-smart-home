import { useEffect, useRef, useCallback, useState } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { SmartHomeClient, StatusResponse } from '../api/client';
import { dbManager } from '../utils/database';
import { AppSettings } from '../utils/settings';

export type ConnectionStatus = 'connecting' | 'connected' | 'disconnected' | 'error';

export interface UsePollingReturn {
  status: StatusResponse | null;
  connectionStatus: ConnectionStatus;
  lastReceivedTime: number | null;
  error: string | null;
  refresh: () => Promise<void>;
}

export function usePolling(
  client: SmartHomeClient,
  autoStart = true
): UsePollingReturn {
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('connecting');
  const [lastReceivedTime, setLastReceivedTime] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const pollingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  const fetchData = useCallback(async () => {
    try {
      abortControllerRef.current?.abort();
      abortControllerRef.current = new AbortController();

      const response = await client.getStatus(abortControllerRef.current.signal);
      setStatus(response);
      setConnectionStatus('connected');
      setError(null);

      const now = Date.now();
      setLastReceivedTime(now);

      // Insert into SQLite (deduplication via UNIQUE constraint)
      await dbManager.insertSensorData(response, now).catch(() => {
        // Ignore duplicate errors
      });
    } catch (err: any) {
      if (err.name === 'AbortError') return;
      setConnectionStatus('disconnected');
      setError(err.message || 'خطا در دریافت داده');
    }
  }, [client]);

  const startPolling = useCallback(() => {
    if (pollingTimerRef.current) {
      clearInterval(pollingTimerRef.current);
    }

    fetchData();
    pollingTimerRef.current = setInterval(fetchData, AppSettings.POLL_INTERVAL_MS);
  }, [fetchData]);

  const stopPolling = useCallback(() => {
    if (pollingTimerRef.current) {
      clearInterval(pollingTimerRef.current);
      pollingTimerRef.current = null;
    }
    abortControllerRef.current?.abort();
  }, []);

  useEffect(() => {
    if (autoStart) {
      startPolling();
    }

    const subscription = AppState.addEventListener('change', (nextAppState) => {
      if (nextAppState === 'active') {
        // Returning to foreground → restart polling
        if (pollingTimerRef.current === null) {
          startPolling();
        }
      } else if (nextAppState === 'background') {
        // Going to background → stop polling
        stopPolling();
      }
      appStateRef.current = nextAppState;
    });

    return () => {
      stopPolling();
      subscription.remove();
    };
  }, [autoStart, startPolling, stopPolling]);

  return {
    status,
    connectionStatus,
    lastReceivedTime,
    error,
    refresh: fetchData,
  };
}

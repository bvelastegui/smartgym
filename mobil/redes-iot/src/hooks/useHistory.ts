import { useState, useCallback, useEffect, useRef } from 'react';
import { buildApiUrl, toBase64 } from '@/utils/storage';
import type { SensorData } from '@/hooks/useWebSocket';

export interface HistoryRange {
  label: string;
  minutes: number;
}

export const TIME_RANGES: HistoryRange[] = [
  { label: '15 min', minutes: 15 },
  { label: '1 h', minutes: 60 },
  { label: '6 h', minutes: 360 },
  { label: '24 h', minutes: 1440 },
  { label: '7 d', minutes: 10080 },
];

interface HistoryResponse {
  desde: string | null;
  hasta: string | null;
  minutos: number;
  total: number;
  lecturas: SensorData[];
}

interface UseHistoryReturn {
  history: SensorData[];
  loading: boolean;
  hasLoaded: boolean;
  loadedMinutes: number | null;
  error: string | null;
  fetchHistory: (baseUrl: string, apiUser: string | null, apiPass: string | null, minutes: number) => Promise<void>;
}

export function useHistory(): UseHistoryReturn {
  const [history, setHistory] = useState<SensorData[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loadedMinutes, setLoadedMinutes] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  const fetchHistory = useCallback(async (
    baseUrl: string,
    apiUser: string | null,
    apiPass: string | null,
    minutes: number
  ) => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);
    setError(null);

    try {
      const url = `${buildApiUrl(baseUrl, '/api/historico')}?minutos=${minutes}`;
      const headers: Record<string, string> = {
        Accept: 'application/json',
      };

      const user = apiUser?.trim();
      const pass = apiPass?.trim();
      if (user && pass) {
        const credentials = toBase64(`${user}:${pass}`);
        headers.Authorization = `Basic ${credentials}`;
      }

      const response = await fetch(url, { headers, signal: controller.signal });

      if (!response.ok) {
        throw new Error(`Error ${response.status}: ${response.statusText}`);
      }

      const data: HistoryResponse = await response.json();
      setHistory(data.lecturas || []);
      setHasLoaded(true);
      setLoadedMinutes(minutes);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      const message = err instanceof Error ? err.message : 'Error desconocido';
      setError(message);
      setHasLoaded(true);
    } finally {
      if (requestRef.current === controller) {
        setLoading(false);
      }
    }
  }, []);

  return { history, loading, hasLoaded, loadedMinutes, error, fetchHistory };
}

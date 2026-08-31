import { useEffect, useRef, useState, useCallback } from 'react';

export interface SensorData {
  timestamp: string;
  aforo_actual: number;
  nivel_co2: number;
  alerta: string;
}

const EMPTY_DATA: SensorData = {
  timestamp: '--',
  aforo_actual: 0,
  nivel_co2: 0,
  alerta: 'ESPERANDO DATOS...',
};

const MAX_HISTORY = 30;
const INITIAL_RETRY_DELAY = 1000;
const MAX_RETRY_DELAY = 30000;

interface UseWebSocketReturn {
  data: SensorData;
  history: SensorData[];
  hasData: boolean;
  connected: boolean;
  connecting: boolean;
  error: string | null;
  reconnect: () => void;
}

export function useWebSocket(url: string): UseWebSocketReturn {
  const [data, setData] = useState<SensorData>(EMPTY_DATA);
  const [history, setHistory] = useState<SensorData[]>([]);
  const [hasData, setHasData] = useState(false);
  const [connected, setConnected] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forceReconnect, setForceReconnect] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryDelayRef = useRef(INITIAL_RETRY_DELAY);
  const isMountedRef = useRef(true);

  const reconnect = useCallback(() => {
    retryDelayRef.current = INITIAL_RETRY_DELAY;
    setForceReconnect((prev) => prev + 1);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    setData(EMPTY_DATA);
    setHistory([]);
    setHasData(false);
  }, [url]);

  useEffect(() => {
    if (!url) {
      setConnecting(false);
      return;
    }

    let ws: WebSocket | null = null;

    const connect = () => {
      if (!isMountedRef.current) return;

      setConnecting(true);
      setError(null);

      try {
        ws = new WebSocket(url);
        wsRef.current = ws;

        ws.onopen = () => {
          if (!isMountedRef.current) return;
          setConnected(true);
          setConnecting(false);
          setError(null);
          retryDelayRef.current = INITIAL_RETRY_DELAY;
        };

        ws.onmessage = (evento) => {
          if (!isMountedRef.current) return;
          try {
            const payload: SensorData = JSON.parse(evento.data);
            setData({ ...EMPTY_DATA, ...payload });
            setHasData(true);
            setHistory((prev) => {
              const next = [...prev, payload];
              if (next.length > MAX_HISTORY) {
                return next.slice(next.length - MAX_HISTORY);
              }
              return next;
            });
          } catch (err) {
            console.warn('Error parseando JSON del WebSocket:', err);
          }
        };

        ws.onerror = () => {
          if (!isMountedRef.current) return;
          setError('Error de conexión con el WebSocket');
        };

        ws.onclose = () => {
          if (!isMountedRef.current) return;
          setConnected(false);
          setConnecting(false);
          setError('Conexión cerrada. Reintentando...');

          if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
          }

          timeoutRef.current = setTimeout(() => {
            retryDelayRef.current = Math.min(
              retryDelayRef.current * 2,
              MAX_RETRY_DELAY
            );
            connect();
          }, retryDelayRef.current);
        };
      } catch (err) {
        setConnecting(false);
        setError(`URL inválida: ${err}`);
      }
    };

    connect();

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      if (ws) {
        ws.onopen = null;
        ws.onmessage = null;
        ws.onerror = null;
        ws.onclose = null;
        ws.close();
      }
      wsRef.current = null;
    };
  }, [url, forceReconnect]);

  return { data, history, hasData, connected, connecting, error, reconnect };
}

import AsyncStorage from '@react-native-async-storage/async-storage';

const LEGACY_WS_URL_KEY = '@smart_building_ws_url';
const API_USER_KEY = '@smart_building_api_user';
const API_PASS_KEY = '@smart_building_api_pass';

// Expo integra esta variable pública en cada compilación. No debe contener secretos.
export const SERVER_BASE_URL = process.env.EXPO_PUBLIC_SERVER_URL?.trim() || 'http://localhost:11880';

export interface ConnectionConfig {
  baseUrl: string;
  apiUser: string | null;
  apiPass: string | null;
}

const DEFAULT_CONFIG: ConnectionConfig = {
  baseUrl: SERVER_BASE_URL,
  apiUser: null,
  apiPass: null,
};

export function buildWsUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  const wsBase = trimmed.replace(/^http:\/\//, 'ws://').replace(/^https:\/\//, 'wss://');
  return `${wsBase}/ws/estado`;
}

export function buildApiUrl(baseUrl: string, path: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  const httpBase = trimmed.replace(/^ws:\/\//, 'http://').replace(/^wss:\/\//, 'https://');
  return `${httpBase}${path}`;
}

export function toBase64(input: string): string {
  if (typeof btoa === 'function') {
    return btoa(input);
  }
  // Fallback para entornos donde btoa no esté disponible.
  const bytes = new Uint8Array(input.length);
  for (let i = 0; i < input.length; i++) {
    bytes[i] = input.charCodeAt(i);
  }
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export async function getConnectionConfig(): Promise<ConnectionConfig> {
  try {
    const [apiUser, apiPass] = await Promise.all([
      AsyncStorage.getItem(API_USER_KEY),
      AsyncStorage.getItem(API_PASS_KEY),
      AsyncStorage.removeItem(LEGACY_WS_URL_KEY),
    ]);
    return {
      baseUrl: SERVER_BASE_URL,
      apiUser: apiUser ?? null,
      apiPass: apiPass ?? null,
    };
  } catch (error) {
    console.warn('Error leyendo configuración guardada:', error);
    return { ...DEFAULT_CONFIG };
  }
}

export async function setConnectionConfig(
  config: Pick<ConnectionConfig, 'apiUser' | 'apiPass'>
): Promise<void> {
  try {
    await Promise.all([
      AsyncStorage.setItem(API_USER_KEY, config.apiUser ?? ''),
      AsyncStorage.setItem(API_PASS_KEY, config.apiPass ?? ''),
      AsyncStorage.removeItem(LEGACY_WS_URL_KEY),
    ]);
  } catch (error) {
    console.warn('Error guardando configuración:', error);
    throw error;
  }
}

export async function resetConnectionConfig(): Promise<void> {
  await setConnectionConfig({ apiUser: null, apiPass: null });
}

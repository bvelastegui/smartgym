import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useCriticalNotification } from '@/hooks/useNotifications';
import { getConnectionConfig, buildWsUrl, type ConnectionConfig } from '@/utils/storage';
import { SensorCard } from '@/components/SensorCard';
import { AlertBanner } from '@/components/AlertBanner';
import { ConnectionStatus } from '@/components/ConnectionStatus';

export default function DashboardScreen() {
  const [config, setConfig] = useState<ConnectionConfig | null>(null);
  const { width } = useWindowDimensions();
  const compact = width < 390;

  const wsUrl = config ? buildWsUrl(config.baseUrl) : '';
  const { data, hasData, connected, connecting, error, reconnect } = useWebSocket(wsUrl);
  const { notifyIfCritical } = useCriticalNotification();

  useFocusEffect(
    React.useCallback(() => {
      getConnectionConfig().then(setConfig);
    }, [])
  );

  useEffect(() => {
    if (hasData) notifyIfCritical(data.alerta, data.nivel_co2);
  }, [data.alerta, data.nivel_co2, hasData, notifyIfCritical]);

  if (!config) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color="#208AEF" />
        <Text style={styles.loadingText}>Cargando configuración...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>SALA PRINCIPAL · MONITOREO EN VIVO</Text>
          <Text style={styles.title} accessibilityRole="header">Smart Gym</Text>
          <ConnectionStatus connected={connected} connecting={connecting} error={error} />
          <Text style={styles.timestamp}>
            {!hasData
              ? 'Esperando la primera lectura'
              : connected
                ? `Última lectura: ${formatTimestamp(data.timestamp)}`
                : `Datos sin actualizar desde ${formatTimestamp(data.timestamp)}`}
          </Text>
        </View>

        <View style={[styles.cardsRow, compact && styles.cardsColumn, hasData && !connected && styles.stale]}>
          <SensorCard label="Aforo actual" value={hasData ? data.aforo_actual : '—'} unit="personas" color="#4dff88" />
          <SensorCard label="Nivel de CO2" value={hasData ? data.nivel_co2 : '—'} unit="ppm" color="#4dabf7" />
        </View>

        <AlertBanner alerta={hasData ? data.alerta : 'ESPERANDO DATOS...'} />

        {!connected ? (
          <Pressable
            style={({ pressed }) => [
              styles.reconnectButton,
              connecting && styles.reconnectButtonDisabled,
              pressed && styles.buttonPressed,
            ]}
            onPress={reconnect}
            disabled={connecting}
            accessibilityRole="button"
            accessibilityState={{ disabled: connecting, busy: connecting }}
            accessibilityHint="Intenta conectarse nuevamente al servidor configurado"
          >
            <Text style={styles.reconnectText}>{connecting ? 'Conectando...' : 'Reconectar ahora'}</Text>
          </Pressable>
        ) : null}

        <View style={styles.hintBox}>
          <Text style={styles.hintTitle}>Lectura operativa</Text>
          <Text style={styles.hint}>
            El sistema abre la ventilación cuando el CO2 supera 1000 ppm. Consulta Histórico para revisar picos y patrones de afluencia.
          </Text>
        </View>

        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  centered: {
    flex: 1,
    backgroundColor: '#121212',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: '#aaaaaa',
    marginTop: 12,
  },
  scroll: {
    padding: 20,
    paddingBottom: 40,
  },
  content: {
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    color: '#ffffff',
    fontWeight: 'bold',
    marginBottom: 6,
  },
  eyebrow: {
    color: '#4dabf7',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  timestamp: {
    color: '#aaaaaa',
    fontSize: 12,
    marginTop: 6,
  },
  cardsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  cardsColumn: {
    flexDirection: 'column',
  },
  stale: {
    opacity: 0.55,
  },
  reconnectButton: {
    backgroundColor: '#208AEF',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  reconnectButtonDisabled: {
    backgroundColor: '#1a5a9e',
  },
  buttonPressed: {
    opacity: 0.75,
  },
  reconnectText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  hintBox: {
    backgroundColor: '#1e1e1e',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
  },
  hintTitle: {
    color: '#ffffff',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  hint: {
    color: '#aaaaaa',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
});

function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { SensorData } from '@/hooks/useWebSocket';

interface AlertTimelineProps {
  history: SensorData[];
  maxItems?: number;
}

const ALERT_COLORS: Record<string, string> = {
  'ÓPTIMA': '#4dff88',
  'REGULAR': '#ffd93d',
  'CRÍTICO': '#ff4d4d',
  'ESPERANDO DATOS...': '#888888',
};

function formatTimestamp(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return timestamp;
  return date.toLocaleString([], {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AlertTimeline({ history, maxItems = 8 }: AlertTimelineProps) {
  const events = history
    .filter((item, index) => (
      item.alerta
      && item.alerta !== 'ESPERANDO DATOS...'
      && (index === 0 || item.alerta !== history[index - 1]?.alerta)
    ))
    .slice(-maxItems)
    .reverse();

  if (events.length === 0) {
    return (
      <View style={styles.placeholder}>
        <Text style={styles.placeholderText}>No hubo cambios de estado en este rango.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {events.map((item, index) => {
        const color = ALERT_COLORS[item.alerta] ?? '#208AEF';
        return (
          <View key={`${item.timestamp}-${index}`} style={styles.row}>
            <View style={[styles.dot, { backgroundColor: color }]} />
            <View style={styles.content}>
              <Text style={styles.alertText}>{item.alerta}</Text>
              <Text style={styles.timestamp}>{formatTimestamp(item.timestamp)}</Text>
              <Text style={styles.detail}>CO2: {item.nivel_co2} ppm · Aforo: {item.aforo_actual}</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 4,
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  alertText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: 'bold',
  },
  timestamp: {
    color: '#888888',
    fontSize: 12,
    marginTop: 2,
  },
  detail: {
    color: '#aaaaaa',
    fontSize: 12,
    marginTop: 2,
  },
  placeholder: {
    padding: 16,
    alignItems: 'center',
  },
  placeholderText: {
    color: '#aaaaaa',
    fontSize: 14,
  },
});

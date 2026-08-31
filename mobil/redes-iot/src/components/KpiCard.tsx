import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface KpiCardProps {
  label: string;
  value: string | number;
  unit?: string;
  color?: string;
}

export function KpiCard({ label, value, unit, color = '#208AEF' }: KpiCardProps) {
  return (
    <View
      style={[styles.card, { borderLeftColor: color }]}
      accessible
      accessibilityLabel={`${label}: ${value}${unit ? ` ${unit}` : ''}`}
    >
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>
        {value}
        {unit ? <Text style={styles.unit}> {unit}</Text> : null}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: '#1e1e1e',
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 4,
    minWidth: 150,
  },
  label: {
    color: '#aaaaaa',
    fontSize: 12,
    marginBottom: 6,
  },
  value: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: 'bold',
  },
  unit: {
    color: '#888888',
    fontSize: 14,
    fontWeight: 'normal',
  },
});

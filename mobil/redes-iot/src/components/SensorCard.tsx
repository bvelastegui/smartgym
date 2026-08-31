import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface SensorCardProps {
  label: string;
  value: string | number;
  unit?: string;
  color?: string;
}

export function SensorCard({ label, value, unit, color = '#ffffff' }: SensorCardProps) {
  return (
    <View
      style={styles.card}
      accessible
      accessibilityLabel={`${label}: ${value}${unit ? ` ${unit}` : ''}`}
    >
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, { color }]}>{value}</Text>
      {unit ? <Text style={styles.unit}>{unit}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#1e1e1e',
    flex: 1,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  label: {
    color: '#aaaaaa',
    fontSize: 14,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  value: {
    fontSize: 38,
    fontWeight: 'bold',
  },
  unit: {
    color: '#aaaaaa',
    fontSize: 12,
    marginTop: 4,
  },
});

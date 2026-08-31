import React from 'react';
import { StyleSheet, Text, View, ActivityIndicator } from 'react-native';

interface ConnectionStatusProps {
  connected: boolean;
  connecting: boolean;
  error: string | null;
}

export function ConnectionStatus({ connected, connecting, error }: ConnectionStatusProps) {
  let statusText = 'DESCONECTADO';
  let color = '#ff4d4d';

  if (connected) {
    statusText = 'EN LÍNEA';
    color = '#4dff88';
  } else if (connecting) {
    statusText = 'CONECTANDO...';
    color = '#ffd24d';
  } else if (error) {
    statusText = 'SIN CONEXIÓN';
    color = '#ff4d4d';
  }

  return (
    <View
      style={styles.container}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`Estado de conexión: ${statusText}`}
      accessibilityLiveRegion="polite"
    >
      {connecting ? <ActivityIndicator size="small" color={color} style={styles.spinner} /> : null}
      <Text style={[styles.text, { color }]} numberOfLines={2}>
        {connecting ? '' : '● '}{statusText}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: {
    marginRight: 6,
  },
  text: {
    fontWeight: 'bold',
    fontSize: 13,
    textAlign: 'center',
  },
});

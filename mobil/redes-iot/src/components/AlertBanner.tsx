import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

interface AlertBannerProps {
  alerta: string;
}

export function AlertBanner({ alerta }: AlertBannerProps) {
  const texto = alerta ?? 'ESPERANDO DATOS...';
  const upper = texto.toUpperCase();
  let backgroundColor = '#4dff88';
  let textColor = '#000000';

  if (upper.includes('CRÍTICO')) {
    backgroundColor = '#ff4d4d';
    textColor = '#ffffff';
  } else if (upper.includes('MALA')) {
    backgroundColor = '#ffa64d';
    textColor = '#000000';
  } else if (upper.includes('REGULAR')) {
    backgroundColor = '#ffd93d';
    textColor = '#000000';
  } else if (upper.includes('ESPERANDO')) {
    backgroundColor = '#333333';
    textColor = '#aaaaaa';
  }

  return (
    <View
      style={[styles.banner, { backgroundColor }]}
      accessible
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
    >
      <Text style={[styles.text, { color: textColor }]}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    paddingVertical: 18,
    paddingHorizontal: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  text: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});

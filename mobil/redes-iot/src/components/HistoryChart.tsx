import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LineChart, BarChart } from 'react-native-gifted-charts';
import type { SensorData } from '@/hooks/useWebSocket';

interface HistoryChartProps {
  history: SensorData[];
}

const MAX_CHART_POINTS = 60;

function formatChartTime(timestamp: string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function aggregateHistory(history: SensorData[]): SensorData[] {
  if (history.length <= MAX_CHART_POINTS) return history;

  const bucketSize = Math.ceil(history.length / MAX_CHART_POINTS);
  const aggregated: SensorData[] = [];

  for (let index = 0; index < history.length; index += bucketSize) {
    const bucket = history.slice(index, index + bucketSize);
    const last = bucket[bucket.length - 1];
    aggregated.push({
      ...last,
      nivel_co2: Math.round(bucket.reduce((sum, item) => sum + item.nivel_co2, 0) / bucket.length),
      aforo_actual: Math.round(bucket.reduce((sum, item) => sum + item.aforo_actual, 0) / bucket.length),
    });
  }

  return aggregated;
}

export function HistoryChart({ history }: HistoryChartProps) {
  const [cardWidth, setCardWidth] = useState(0);
  const chartWidth = Math.max(cardWidth - 76, 160);

  if (history.length < 2) {
    return (
      <View style={styles.placeholder}>
        <Text style={styles.placeholderText}>Esperando más datos para graficar...</Text>
      </View>
    );
  }

  const chartHistory = aggregateHistory(history);
  const co2Range = history.reduce(
    (range, item) => ({
      min: Math.min(range.min, item.nivel_co2),
      max: Math.max(range.max, item.nivel_co2),
    }),
    { min: history[0].nivel_co2, max: history[0].nivel_co2 }
  );
  const labelIndexes = new Set([0, Math.floor(chartHistory.length / 2), chartHistory.length - 1]);
  const co2Data = chartHistory.map((d, index) => ({
    value: d.nivel_co2,
    label: labelIndexes.has(index) ? formatChartTime(d.timestamp) : '',
  }));

  const aforoData = chartHistory.map((d, index) => ({
    value: d.aforo_actual,
    label: labelIndexes.has(index) ? formatChartTime(d.timestamp) : '',
    frontColor: '#4dff88',
  }));

  const commonProps = {
    width: chartWidth,
    hideRules: true,
    xAxisColor: '#555555',
    yAxisColor: '#555555',
    yAxisTextStyle: { color: '#aaaaaa', fontSize: 10 },
    xAxisLabelTextStyle: { color: '#aaaaaa', fontSize: 10 },
    noOfSections: 4,
    backgroundColor: '#1e1e1e',
    spacing: Math.max(chartWidth / (chartHistory.length + 1), 4),
    disableScroll: true,
    showFractionalValues: false,
  };

  return (
    <View
      style={styles.container}
      accessible
      accessibilityLabel={`Gráficos históricos con ${history.length} lecturas. CO2 entre ${co2Range.min} y ${co2Range.max} ppm.`}
    >
      <Text style={styles.title}>Historial de CO2</Text>
      <View
        style={styles.chartCard}
        onLayout={(event) => setCardWidth(event.nativeEvent.layout.width)}
      >
        <LineChart
          {...commonProps}
          data={co2Data}
          color="#4dabf7"
          thickness={3}
          areaChart
          startFillColor="rgba(77, 171, 247, 0.3)"
          endFillColor="rgba(77, 171, 247, 0.05)"
          startOpacity={0.4}
          endOpacity={0.1}
          yAxisLabelSuffix=" ppm"
          hideDataPoints
        />
      </View>

      <Text style={styles.title}>Historial de aforo</Text>
      <View style={styles.chartCard}>
        <BarChart
          {...commonProps}
          data={aforoData}
          barWidth={Math.max(chartWidth / chartHistory.length / 2, 3)}
          showValuesAsTopLabel={chartHistory.length <= 20}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 8,
  },
  title: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    marginTop: 12,
  },
  chartCard: {
    backgroundColor: '#1e1e1e',
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    overflow: 'hidden',
  },
  placeholder: {
    backgroundColor: '#1e1e1e',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 16,
    minHeight: 120,
  },
  placeholderText: {
    color: '#aaaaaa',
    fontSize: 14,
  },
});

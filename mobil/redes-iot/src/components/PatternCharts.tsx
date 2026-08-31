import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BarChart, LineChart } from 'react-native-gifted-charts';
import { analyticsByDayOfWeek, analyticsByHour } from '@/utils/historyAnalytics';
import type { SensorData } from '@/hooks/useWebSocket';

interface PatternChartsProps {
  history: SensorData[];
}

export function PatternCharts({ history }: PatternChartsProps) {
  const [cardWidth, setCardWidth] = useState(0);
  const chartWidth = Math.max(cardWidth - 76, 160);

  const dailyData = analyticsByDayOfWeek(history)
    .filter((d) => d.count > 0)
    .map((d) => ({ value: d.avgAforo, label: d.day.slice(0, 3), frontColor: '#4dabf7' }));

  const hourlyData = analyticsByHour(history)
    .filter((h) => h.count > 0)
    .map((h, index) => ({
      value: h.avgAforo,
      label: index % 3 === 0 || index === 23 ? h.hour : '',
      frontColor: '#ffd93d',
    }));

  if (dailyData.length === 0 && hourlyData.length === 0) {
    return (
      <View style={styles.placeholder}>
        <Text style={styles.placeholderText}>No hay suficientes datos para patrones.</Text>
      </View>
    );
  }

  return (
    <View
      style={styles.container}
      accessible
      accessibilityLabel="Gráficos de afluencia promedio por día de la semana y hora del día"
    >
      {dailyData.length > 0 ? (
        <>
          <Text style={styles.title}>Afluencia por día de la semana</Text>
          <View
            style={styles.chartCard}
            onLayout={(event) => setCardWidth(event.nativeEvent.layout.width)}
          >
            <BarChart
              data={dailyData}
              width={chartWidth}
              height={160}
              barWidth={Math.max(chartWidth / Math.max(dailyData.length, 1) / 2, 18)}
              spacing={Math.max(chartWidth / Math.max(dailyData.length, 1) / 3, 8)}
              hideRules
              xAxisColor="#555555"
              yAxisColor="#555555"
              yAxisTextStyle={{ color: '#aaaaaa', fontSize: 10 }}
              xAxisLabelTextStyle={{ color: '#aaaaaa', fontSize: 10 }}
              noOfSections={4}
              backgroundColor="#1e1e1e"
              disableScroll
              showFractionalValues={false}
              showValuesAsTopLabel={dailyData.length <= 10}
            />
          </View>
        </>
      ) : null}

      {hourlyData.length > 0 ? (
        <>
          <Text style={styles.title}>Afluencia por hora del día</Text>
          <View style={styles.chartCard}>
            <LineChart
              data={hourlyData}
              width={chartWidth}
              height={160}
              color="#ffd93d"
              thickness={3}
              hideRules
              xAxisColor="#555555"
              yAxisColor="#555555"
              yAxisTextStyle={{ color: '#aaaaaa', fontSize: 10 }}
              xAxisLabelTextStyle={{ color: '#aaaaaa', fontSize: 10 }}
              noOfSections={4}
              backgroundColor="#1e1e1e"
              spacing={Math.max(chartWidth / (hourlyData.length + 1), 8)}
              disableScroll
              showFractionalValues={false}
              hideDataPoints
              areaChart
              startFillColor="rgba(255, 217, 61, 0.3)"
              endFillColor="rgba(255, 217, 61, 0.05)"
              startOpacity={0.4}
              endOpacity={0.1}
            />
          </View>
        </>
      ) : null}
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

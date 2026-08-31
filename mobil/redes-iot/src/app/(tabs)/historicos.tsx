import React, { useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  SafeAreaView,
  ScrollView,
  ActivityIndicator,
  Pressable,
  RefreshControl,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { getConnectionConfig, type ConnectionConfig } from '@/utils/storage';
import { useHistory, TIME_RANGES, type HistoryRange } from '@/hooks/useHistory';
import { KpiCard } from '@/components/KpiCard';
import { AlertTimeline } from '@/components/AlertTimeline';
import { HistoryChart } from '@/components/HistoryChart';
import { PatternCharts } from '@/components/PatternCharts';
import { TimeRangeSelector } from '@/components/TimeRangeSelector';
import { peakDayOfWeek, peakHour, occupancyTrend } from '@/utils/historyAnalytics';
import type { SensorData } from '@/hooks/useWebSocket';

function average(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function countByAlert(history: SensorData[]): Record<string, number> {
  const counts: Record<string, number> = {};
  history.forEach((item) => {
    const key = item.alerta || 'DESCONOCIDO';
    counts[key] = (counts[key] || 0) + 1;
  });
  return counts;
}

function trend(values: number[]): string {
  if (values.length < 2) return '—';
  const first = values[0];
  const last = values[values.length - 1];
  const diff = last - first;
  if (Math.abs(diff) < 0.01) return '→ Estable';
  return diff > 0 ? `↗ +${diff.toFixed(1)}` : `↘ ${diff.toFixed(1)}`;
}

export default function HistoricosScreen() {
  const [config, setConfig] = useState<ConnectionConfig | null>(null);
  const [range, setRange] = useState<HistoryRange>(TIME_RANGES[1]);
  const [refreshing, setRefreshing] = useState(false);
  const { width } = useWindowDimensions();
  const compact = width < 370;

  const { history, loading, hasLoaded, loadedMinutes, error, fetchHistory } = useHistory();
  const loadedRangeLabel = TIME_RANGES.find((item) => item.minutes === loadedMinutes)?.label ?? range.label;

  useFocusEffect(
    React.useCallback(() => {
      getConnectionConfig().then(setConfig);
    }, [])
  );

  useEffect(() => {
    if (!config) return;
    fetchHistory(config.baseUrl, config.apiUser, config.apiPass, range.minutes);
  }, [config, range, fetchHistory]);

  const kpis = useMemo(() => {
    const co2 = history.map((h) => h.nivel_co2);
    const aforo = history.map((h) => h.aforo_actual);
    const alerts = countByAlert(history);
    const peakDay = peakDayOfWeek(history);
    const peakH = peakHour(history);

    return {
      avgCo2: Math.round(average(co2)),
      maxCo2: co2.length ? Math.max(...co2) : 0,
      avgAforo: Math.round(average(aforo)),
      maxAforo: aforo.length ? Math.max(...aforo) : 0,
      criticalCount: alerts['CRÍTICO'] || 0,
      trend: trend(co2),
      peakDay: peakDay?.day ?? '—',
      peakHour: peakH?.hour ?? '—',
      aforoTrend: occupancyTrend(history),
    };
  }, [history]);

  const onRefresh = React.useCallback(async () => {
    if (!config) return;
    setRefreshing(true);
    await fetchHistory(config.baseUrl, config.apiUser, config.apiPass, range.minutes);
    setRefreshing(false);
  }, [config, range.minutes, fetchHistory]);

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
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#208AEF" />
        }
      >
        <View style={styles.content}>
        <Text style={styles.eyebrow}>ANÁLISIS OPERATIVO</Text>
        <Text style={styles.title} accessibilityRole="header">Análisis histórico</Text>
        <Text style={styles.subtitle}>Compara calidad del aire y afluencia por periodo</Text>

        <TimeRangeSelector selected={range} onSelect={setRange} />

        {error ? (
          <View style={styles.errorCard} accessibilityRole="alert">
            <Text style={styles.errorTitle}>No se pudo actualizar el histórico</Text>
            <Text style={styles.errorText}>{error}</Text>
            <Pressable
              style={({ pressed }) => [styles.retryButton, pressed && styles.buttonPressed]}
              onPress={() => fetchHistory(config.baseUrl, config.apiUser, config.apiPass, range.minutes)}
              accessibilityRole="button"
            >
              <Text style={styles.retryText}>Reintentar</Text>
            </Pressable>
          </View>
        ) : null}

        {loading && history.length > 0 && !refreshing ? (
          <View style={styles.updating} accessibilityLiveRegion="polite">
            <ActivityIndicator color="#208AEF" size="small" />
            <Text style={styles.updatingText}>Actualizando datos...</Text>
          </View>
        ) : null}

        {loading && !hasLoaded && history.length === 0 ? (
          <View style={styles.stateCard} accessibilityLiveRegion="polite">
            <ActivityIndicator color="#208AEF" />
            <Text style={styles.stateTitle}>Consultando lecturas</Text>
            <Text style={styles.stateText}>Preparando el resumen para {range.label}.</Text>
          </View>
        ) : null}

        {!loading && hasLoaded && !error && history.length === 0 ? (
          <View style={styles.stateCard}>
            <Text style={styles.stateTitle}>No hay lecturas en este rango</Text>
            <Text style={styles.stateText}>Prueba un periodo más amplio o revisa la conexión del servidor.</Text>
          </View>
        ) : null}

        {history.length > 0 ? (
        <>
        <Text style={styles.sectionTitle}>KPIs</Text>
        <View style={[styles.kpiRow, compact && styles.kpiColumn]}>
          <KpiCard label="CO2 promedio" value={kpis.avgCo2} unit="ppm" color="#4dabf7" />
          <KpiCard label="CO2 máximo" value={kpis.maxCo2} unit="ppm" color="#ff4d4d" />
        </View>
        <View style={[styles.kpiRow, compact && styles.kpiColumn]}>
          <KpiCard label="Aforo promedio" value={kpis.avgAforo} unit="pers." color="#4dff88" />
          <KpiCard label="Aforo máximo" value={kpis.maxAforo} unit="pers." color="#ffd93d" />
        </View>
        <View style={[styles.kpiRow, compact && styles.kpiColumn]}>
          <KpiCard label="Lecturas críticas" value={kpis.criticalCount} color="#ff4d4d" />
          <KpiCard label="Tendencia CO2" value={kpis.trend} color="#208AEF" />
        </View>

        <Text style={styles.sectionTitle}>Patrones de afluencia</Text>
        <View style={[styles.kpiRow, compact && styles.kpiColumn]}>
          <KpiCard label="Día más concurrido" value={kpis.peakDay} color="#4dabf7" />
          <KpiCard label="Horario pico" value={kpis.peakHour} color="#ffd93d" />
        </View>
        <View style={[styles.kpiRow, compact && styles.kpiColumn]}>
          <KpiCard label="Tendencia aforo" value={kpis.aforoTrend} color="#4dff88" />
        </View>

        <Text style={styles.sectionTitle}>Patrones por día y hora</Text>
        <PatternCharts history={history} />

        <Text style={styles.sectionTitle}>Cambios de estado</Text>
        <View style={styles.card}>
          <AlertTimeline history={history} />
        </View>

        <Text style={styles.sectionTitle}>Gráficos</Text>
        <HistoryChart history={history} />

        <Text style={styles.footer}>
          {history.length} lecturas · Rango mostrado: {loadedRangeLabel}
        </Text>
        </>
        ) : null}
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
  eyebrow: {
    color: '#4dabf7',
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1.2,
    marginBottom: 6,
  },
  title: {
    fontSize: 26,
    color: '#ffffff',
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    color: '#aaaaaa',
    fontSize: 14,
    marginBottom: 20,
  },
  sectionTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 24,
    marginBottom: 12,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  kpiColumn: {
    flexDirection: 'column',
  },
  card: {
    backgroundColor: '#1e1e1e',
    borderRadius: 14,
    padding: 16,
  },
  errorCard: {
    backgroundColor: '#351d1d',
    borderColor: '#7a3030',
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    marginTop: 8,
  },
  errorTitle: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 6,
  },
  errorText: {
    color: '#ffb3b3',
    marginBottom: 12,
  },
  retryButton: {
    minHeight: 44,
    backgroundColor: '#ff4d4d',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: {
    color: '#ffffff',
    fontWeight: 'bold',
  },
  buttonPressed: {
    opacity: 0.75,
  },
  updating: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  updatingText: {
    color: '#aaaaaa',
    fontSize: 13,
  },
  stateCard: {
    minHeight: 180,
    backgroundColor: '#1e1e1e',
    borderRadius: 14,
    padding: 24,
    marginTop: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateTitle: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: 'bold',
    marginTop: 12,
    marginBottom: 6,
    textAlign: 'center',
  },
  stateText: {
    color: '#aaaaaa',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  footer: {
    color: '#888888',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 20,
  },
});

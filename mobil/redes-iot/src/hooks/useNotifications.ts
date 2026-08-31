import { useCallback, useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function requestPermissionsAsync(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === 'granted';
}

export function useCriticalNotification() {
  const lastAlertRef = useRef<string | null>(null);
  const isSetupRef = useRef(false);

  useEffect(() => {
    if (isSetupRef.current) return;
    isSetupRef.current = true;

    requestPermissionsAsync().catch((err) => {
      console.warn('No se pudieron configurar notificaciones:', err);
    });
  }, []);

  const notifyIfCritical = useCallback((alerta: string, co2: number) => {
    if (Platform.OS === 'web') return;
    if (!alerta) return;

    const isCritical = alerta.toUpperCase().includes('CRÍTICO');

    if (isCritical && lastAlertRef.current !== 'CRÍTICO') {
      Notifications.scheduleNotificationAsync({
        content: {
          title: '⚠️ Alerta de calidad del aire',
          body: `CO2 crítico detectado: ${co2} ppm. Se recomienda ventilar el área.`,
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: null,
      }).catch((err) => {
        console.warn('Error al mostrar notificación:', err);
      });
      lastAlertRef.current = 'CRÍTICO';
    } else if (!isCritical) {
      lastAlertRef.current = null;
    }
  }, []);

  return { notifyIfCritical };
}


import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  Pressable,
  SafeAreaView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import {
  getConnectionConfig,
  setConnectionConfig,
  resetConnectionConfig,
  SERVER_BASE_URL,
  buildApiUrl,
  toBase64,
} from '@/utils/storage';

interface LocalConfig {
  apiUser: string;
  apiPass: string;
}

export default function ConfigScreen() {
  const [config, setConfig] = useState<LocalConfig>({
    apiUser: '',
    apiPass: '',
  });
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  useEffect(() => {
    getConnectionConfig().then((saved) => {
      setConfig({
        apiUser: saved.apiUser ?? '',
        apiPass: saved.apiPass ?? '',
      });
      setLoading(false);
    });
  }, []);

  const handleSave = async () => {
    if (Boolean(config.apiUser.trim()) !== Boolean(config.apiPass.trim())) {
      Alert.alert('Credenciales incompletas', 'Ingresa usuario y contraseña, o deja ambos campos vacíos.');
      return;
    }

    try {
      await setConnectionConfig({
        apiUser: config.apiUser.trim() || null,
        apiPass: config.apiPass.trim() || null,
      });
      setTestResult(null);
      Alert.alert('Guardado', 'La configuración se actualizó.');
    } catch {
      Alert.alert('No se pudo guardar', 'Revisa el almacenamiento del dispositivo e inténtalo nuevamente.');
    }
  };

  const handleTest = async () => {
    if (Boolean(config.apiUser.trim()) !== Boolean(config.apiPass.trim())) {
      Alert.alert('Credenciales incompletas', 'Ingresa usuario y contraseña, o deja ambos campos vacíos.');
      return;
    }

    setTesting(true);
    setTestResult(null);
    let timeout: ReturnType<typeof setTimeout> | null = null;

    try {
      const controller = new AbortController();
      timeout = setTimeout(() => controller.abort(), 10000);
      const url = `${buildApiUrl(SERVER_BASE_URL, '/api/resumen')}?horas=1`;
      const headers: Record<string, string> = {
        Accept: 'application/json',
      };

      const user = config.apiUser.trim();
      const pass = config.apiPass.trim();
      if (user && pass) {
        headers.Authorization = `Basic ${toBase64(`${user}:${pass}`)}`;
      }

      const response = await fetch(url, { headers, signal: controller.signal });
      if (response.ok) {
        setTestResult('Conexión exitosa. Credenciales correctas.');
      } else if (response.status === 401) {
        setTestResult('Error 401: Usuario o contraseña incorrectos.');
      } else {
        setTestResult(`Error ${response.status}: ${response.statusText}`);
      }
    } catch (err) {
      const message = err instanceof Error && err.name === 'AbortError'
        ? 'Tiempo de espera agotado después de 10 segundos.'
        : err instanceof Error ? err.message : 'Error desconocido';
      setTestResult(`Error de conexión: ${message}`);
    } finally {
      if (timeout) clearTimeout(timeout);
      setTesting(false);
    }
  };

  const handleReset = async () => {
    try {
      await resetConnectionConfig();
      const reset = await getConnectionConfig();
      setConfig({
        apiUser: reset.apiUser ?? '',
        apiPass: reset.apiPass ?? '',
      });
      setTestResult('Configuración predeterminada restaurada.');
    } catch {
      Alert.alert('No se pudo restaurar', 'Inténtalo nuevamente.');
    }
  };

  const confirmReset = () => {
    Alert.alert(
      'Restaurar configuración',
      'Se eliminarán las credenciales guardadas en este dispositivo.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Restaurar', style: 'destructive', onPress: handleReset },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.content}>
          <Text style={styles.eyebrow}>ACCESO</Text>
          <Text style={styles.title} accessibilityRole="header">Credenciales de acceso</Text>
          <Text style={styles.description}>
            El servidor está administrado por tu organización. Ingresa tus credenciales
            únicamente si fueron proporcionadas por el administrador.
          </Text>

          <Text style={styles.label}>Usuario API</Text>
          <TextInput
            style={styles.input}
            value={config.apiUser}
            onChangeText={(text) => setConfig((prev) => ({ ...prev, apiUser: text }))}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="api_reader"
            placeholderTextColor="#888888"
            editable={!loading && !testing}
            accessibilityLabel="Usuario de la API"
          />

          <Text style={styles.label}>Contraseña API</Text>
          <TextInput
            style={styles.input}
            value={config.apiPass}
            onChangeText={(text) => setConfig((prev) => ({ ...prev, apiPass: text }))}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry={!showPassword}
            placeholder="Contraseña en texto plano (no el hash)"
            placeholderTextColor="#888888"
            editable={!loading && !testing}
            accessibilityLabel="Contraseña de la API"
          />
          <Pressable
            style={styles.showPasswordButton}
            onPress={() => setShowPassword((current) => !current)}
            accessibilityRole="button"
            accessibilityState={{ expanded: showPassword }}
          >
            <Text style={styles.showPasswordText}>
              {showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            </Text>
          </Pressable>
          <Text style={styles.helpText}>
            Usa la contraseña en texto plano definida en NODERED_API_PASS, no el hash.
          </Text>

          {testResult ? (
            <Text
              style={[
                styles.testResult,
                testResult.includes('exitosa') || testResult.includes('restaurada')
                  ? styles.testSuccess
                  : styles.testError,
              ]}
              accessibilityRole="alert"
              accessibilityLiveRegion="polite"
            >
              {testResult}
            </Text>
          ) : null}

          <View style={styles.buttons}>
            <Pressable
              style={({ pressed }) => [styles.button, styles.primary, testing && styles.buttonDisabled, pressed && styles.buttonPressed]}
              onPress={handleSave}
              disabled={testing}
              accessibilityRole="button"
              accessibilityState={{ disabled: testing }}
            >
              <Text style={styles.primaryText}>Guardar</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.button, styles.secondary, testing && styles.buttonDisabled, pressed && styles.buttonPressed]}
              onPress={handleTest}
              disabled={testing}
              accessibilityRole="button"
              accessibilityState={{ disabled: testing, busy: testing }}
            >
              <Text style={styles.secondaryText}>
                {testing ? 'Probando...' : 'Probar conexión API'}
              </Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.button, styles.secondary, testing && styles.buttonDisabled, pressed && styles.buttonPressed]}
              onPress={confirmReset}
              disabled={testing}
              accessibilityRole="button"
              accessibilityState={{ disabled: testing }}
            >
              <Text style={styles.secondaryText}>Restaurar valores predeterminados</Text>
            </Pressable>
          </View>

          <View style={styles.hintBox}>
            <Text style={styles.hintTitle}>Servidor administrado</Text>
            <Text style={styles.hint}>
              No necesitas configurar direcciones técnicas. Las actualizaciones de servidor se aplican internamente en cada versión de la aplicación.
            </Text>
          </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  flex: {
    flex: 1,
  },
  scroll: {
    padding: 20,
    paddingBottom: 40,
  },
  content: {
    width: '100%',
    maxWidth: 720,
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
    color: '#ffffff',
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  description: {
    color: '#aaaaaa',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 24,
  },
  label: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#1e1e1e',
    color: '#ffffff',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#333333',
    marginBottom: 8,
  },
  helpText: {
    color: '#aaaaaa',
    fontSize: 12,
    marginBottom: 20,
  },
  buttons: {
    gap: 12,
    marginBottom: 24,
  },
  button: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonPressed: {
    opacity: 0.75,
  },
  primary: {
    backgroundColor: '#208AEF',
  },
  primaryText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  secondary: {
    backgroundColor: '#2a2a2a',
    borderWidth: 1,
    borderColor: '#444444',
  },
  secondaryText: {
    color: '#aaaaaa',
    fontWeight: 'bold',
    fontSize: 16,
  },
  showPasswordButton: {
    minHeight: 44,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    marginBottom: 8,
  },
  showPasswordText: {
    color: '#4dabf7',
    fontSize: 14,
    fontWeight: 'bold',
  },
  testResult: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    textAlign: 'center',
    fontWeight: 'bold',
  },
  testSuccess: {
    backgroundColor: '#1a3a1a',
    color: '#4dff88',
  },
  testError: {
    backgroundColor: '#3a1a1a',
    color: '#ff4d4d',
  },
  hintBox: {
    backgroundColor: '#1e1e1e',
    borderRadius: 12,
    padding: 16,
  },
  hintTitle: {
    color: '#ffffff',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  hint: {
    color: '#aaaaaa',
    fontSize: 13,
    marginBottom: 4,
  },
});

import { Buffer } from 'buffer';
global.Buffer = Buffer;

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
  PermissionsAndroid,
  Vibration,
  Animated,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { BleManager, Device } from 'react-native-ble-plx';

// ── UUIDs — deben coincidir EXACTAMENTE con el firmware ──────
const SERVICE_UUID        = '12345678-1234-1234-1234-123456789abc';
const CHAR_REP_COUNT_UUID = '12345678-1234-1234-1234-123456789ab1';
const CHAR_ACTIVITY_UUID  = '12345678-1234-1234-1234-123456789ab2';
const DEVICE_NAME         = 'SmartRepTracker';

// ── Colores por actividad ────────────────────────────────────
const ACTIVITY_COLORS: Record<string, string> = {
  Idle:  '#1A4A8A',
  Walk:  '#2E7D32',
  Squat: '#E8701A',
  Noise: '#555555',
  Fall:  '#C0392B',
};

const ACTIVITY_LABELS: Record<string, string> = {
  Idle:  'De pie',
  Walk:  'Caminando',
  Squat: 'Sentadilla',
  Noise: 'Movimiento',
  Fall:  '⚠ CAÍDA',
};

export default function App() {
  const [status, setStatus]     = useState('Desconectado');
  const [scanning, setScanning] = useState(false);
  const [connected, setConnected] = useState(false);
  const [device, setDevice]     = useState<Device | null>(null);
  const [repCount, setRepCount] = useState(0);
  const [activity, setActivity] = useState('Idle');
  const [lastRep, setLastRep]   = useState<string | null>(null);

  const managerRef = useRef<BleManager | null>(null);
  const scaleAnim  = useRef(new Animated.Value(1)).current;

  // Inicializar BleManager una sola vez
  useEffect(() => {
    managerRef.current = new BleManager();
    return () => {
      managerRef.current?.destroy();
    };
  }, []);

  // ── Permisos Android ──────────────────────────────────────
  const requestPermissions = async (): Promise<boolean> => {
    if (Platform.OS !== 'android') return true;
    if (Platform.Version >= 31) {
      const result = await PermissionsAndroid.requestMultiple([
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
        PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      ]);
      return Object.values(result).every(
        v => v === PermissionsAndroid.RESULTS.GRANTED
      );
    } else {
      const result = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION
      );
      return result === PermissionsAndroid.RESULTS.GRANTED;
    }
  };

  // ── Animación de rep contada ──────────────────────────────
  const animateRep = () => {
    scaleAnim.setValue(1.4);
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      useNativeDriver: true,
    }).start();
    Vibration.vibrate(100);
  };

  // ── Escanear y conectar ───────────────────────────────────
  const startScan = async () => {
    if (!managerRef.current) return;
    const hasPermission = await requestPermissions();
    if (!hasPermission) {
      Alert.alert('Error', 'Se necesitan permisos de Bluetooth');
      return;
    }

    setScanning(true);
    setStatus('Buscando SmartRepTracker...');

    managerRef.current.startDeviceScan(null, null, (error, scannedDevice) => {
      if (error) {
        setStatus('Error al escanear: ' + error.message);
        setScanning(false);
        return;
      }
      if (scannedDevice?.name === DEVICE_NAME) {
        managerRef.current?.stopDeviceScan();
        connectToDevice(scannedDevice);
      }
    });

    setTimeout(() => {
      managerRef.current?.stopDeviceScan();
      setScanning(false);
      setStatus('No encontrado. ¿Está encendido el M5Stack?');
    }, 10000);
  };

  // ── Conectar al dispositivo ───────────────────────────────
  const connectToDevice = async (scannedDevice: Device) => {
    try {
      setStatus('Conectando...');
      const connectedDevice = await scannedDevice.connect();
      const discoveredDevice = await connectedDevice.discoverAllServicesAndCharacteristics();

      setDevice(discoveredDevice);
      setConnected(true);
      setStatus('Conectado ✓');
      setScanning(false);

      // Suscribirse a REP_COUNT
      discoveredDevice.monitorCharacteristicForService(
        SERVICE_UUID,
        CHAR_REP_COUNT_UUID,
        (error, characteristic) => {
          if (error || !characteristic?.value) return;
          const bytes = Buffer.from(characteristic.value, 'base64');
          const count = bytes[0];
          setRepCount(count);
          setLastRep(new Date().toLocaleTimeString());
          animateRep();
        }
      );

      // Suscribirse a ACTIVITY
      discoveredDevice.monitorCharacteristicForService(
        SERVICE_UUID,
        CHAR_ACTIVITY_UUID,
        (error, characteristic) => {
          if (error || !characteristic?.value) return;
          const decoded = Buffer.from(characteristic.value, 'base64').toString('utf8');
          setActivity(decoded);
          if (decoded === 'Fall') {
            Vibration.vibrate([0, 500, 200, 500]);
            Alert.alert(
              '⚠ ALERTA DE CAÍDA',
              'El sistema ha detectado una posible caída',
              [{ text: 'Entendido', style: 'destructive' }]
            );
          }
        }
      );

      // Detectar desconexión
      discoveredDevice.onDisconnected(() => {
        setConnected(false);
        setDevice(null);
        setStatus('Desconectado');
        setActivity('Idle');
      });

    } catch (error: any) {
      setStatus('Error al conectar: ' + error.message);
      setScanning(false);
    }
  };

  // ── Desconectar ───────────────────────────────────────────
  const disconnect = async () => {
    if (device) {
      await device.cancelConnection();
      setConnected(false);
      setDevice(null);
      setStatus('Desconectado');
      setRepCount(0);
      setActivity('Idle');
    }
  };

  // ── Reset contador ────────────────────────────────────────
  const resetCounter = () => {
    setRepCount(0);
    setLastRep(null);
  };

  // ── UI ────────────────────────────────────────────────────
  const activityColor = ACTIVITY_COLORS[activity] ?? '#1A4A8A';
  const activityLabel = ACTIVITY_LABELS[activity] ?? activity;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: activityColor }]}>
      <StatusBar barStyle="light-content" backgroundColor={activityColor} />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Smart Rep Tracker</Text>
        <View style={[styles.statusDot, { backgroundColor: connected ? '#4CAF50' : '#F44336' }]} />
      </View>

      {/* Status */}
      <Text style={styles.statusText}>{status}</Text>

      {/* Actividad actual */}
      <View style={styles.activityContainer}>
        <Text style={styles.activityLabel}>ACTIVIDAD</Text>
        <Text style={styles.activityValue}>{activityLabel}</Text>
      </View>

      {/* Contador de reps */}
      <View style={styles.repContainer}>
        <Text style={styles.repLabel}>REPETICIONES</Text>
        <Animated.Text style={[styles.repCount, { transform: [{ scale: scaleAnim }] }]}>
          {repCount}
        </Animated.Text>
        {lastRep && (
          <Text style={styles.lastRepText}>Última rep: {lastRep}</Text>
        )}
      </View>

      {/* Botones */}
      <View style={styles.buttonContainer}>
        {!connected ? (
          <TouchableOpacity
            style={[styles.button, styles.connectButton, scanning && styles.buttonDisabled]}
            onPress={startScan}
            disabled={scanning}
          >
            <Text style={styles.buttonText}>
              {scanning ? 'Buscando...' : 'Conectar'}
            </Text>
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity style={[styles.button, styles.resetButton]} onPress={resetCounter}>
              <Text style={styles.buttonText}>Reset</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.button, styles.disconnectButton]} onPress={disconnect}>
              <Text style={styles.buttonText}>Desconectar</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>TinyML · Edge Impulse · BLE 4.2 · ESP32</Text>
      </View>
    </SafeAreaView>
  );
}

// ── Estilos ───────────────────────────────────────────────────
const styles = StyleSheet.create({
  container:         { flex: 1, paddingHorizontal: 24, justifyContent: 'space-between' },
  header:            { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 16 },
  headerTitle:       { color: '#FFFFFF', fontSize: 20, fontWeight: '700', letterSpacing: 1 },
  statusDot:         { width: 12, height: 12, borderRadius: 6 },
  statusText:        { color: 'rgba(255,255,255,0.7)', fontSize: 13, textAlign: 'center', marginTop: 4 },
  activityContainer: { alignItems: 'center', marginTop: 24 },
  activityLabel:     { color: 'rgba(255,255,255,0.6)', fontSize: 12, fontWeight: '600', letterSpacing: 3 },
  activityValue:     { color: '#FFFFFF', fontSize: 36, fontWeight: '800', marginTop: 8 },
  repContainer:      { alignItems: 'center', flex: 1, justifyContent: 'center' },
  repLabel:          { color: 'rgba(255,255,255,0.6)', fontSize: 12, fontWeight: '600', letterSpacing: 3, marginBottom: 8 },
  repCount:          { color: '#FFFFFF', fontSize: 120, fontWeight: '900', lineHeight: 130 },
  lastRepText:       { color: 'rgba(255,255,255,0.5)', fontSize: 12, marginTop: 8 },
  buttonContainer:   { flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: 16 },
  button:            { paddingVertical: 14, paddingHorizontal: 32, borderRadius: 30, alignItems: 'center' },
  connectButton:     { backgroundColor: 'rgba(255,255,255,0.25)', borderWidth: 2, borderColor: 'rgba(255,255,255,0.6)', flex: 1 },
  resetButton:       { backgroundColor: 'rgba(255,255,255,0.2)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)', flex: 1 },
  disconnectButton:  { backgroundColor: 'rgba(244,67,54,0.4)', borderWidth: 1, borderColor: 'rgba(244,67,54,0.6)', flex: 1 },
  buttonDisabled:    { opacity: 0.5 },
  buttonText:        { color: '#FFFFFF', fontSize: 15, fontWeight: '600' },
  footer:            { alignItems: 'center', paddingBottom: 8 },
  footerText:        { color: 'rgba(255,255,255,0.4)', fontSize: 11, letterSpacing: 1 },
});

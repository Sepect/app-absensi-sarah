import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Vibration,
  Alert,
  Platform,
} from 'react-native';
import { Camera, CameraView } from 'expo-camera';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, BorderRadius, Typography } from '../../constants/theme';
import { haversineDistance, isQRCodeValid } from '../../services/utils';
import { useAuth } from '../../hooks/useAuth';
import { useAttendance } from '../../hooks/useAttendance';
import { settingsAPI } from '../../services/api';

type ScanPhase =
  | 'requesting_permissions'
  | 'ready'
  | 'scanning'
  | 'validating'
  | 'success'
  | 'error';

interface ValidationResult {
  success: boolean;
  message: string;
  distance?: number;
}

export default function ScanScreen() {
  const router = useRouter();
  const { isCheckedIn } = useLocalSearchParams<{ isCheckedIn?: string }>();
  const [localIsCheckedIn, setLocalIsCheckedIn] = useState<boolean>(isCheckedIn === 'true');
  const { user } = useAuth();
  const { getTodayStatus, scanAttendance } = useAttendance();

  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [hasLocationPermission, setHasLocationPermission] = useState<boolean | null>(null);
  const [phase, setPhase] = useState<ScanPhase>('requesting_permissions');
  const [result, setResult] = useState<ValidationResult | null>(null);
  const [currentDistance, setCurrentDistance] = useState<number | null>(null);
  const [officeCoords, setOfficeCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [scanned, setScanned] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  useEffect(() => {
    // Fetch office settings from database to get coordinates
    const fetchOfficeSettings = async () => {
      try {
        const response = await settingsAPI.get();
        if (response.data?.success && response.data?.data) {
          const { latitude, longitude } = response.data.data;
          setOfficeCoords({
            latitude: parseFloat(latitude),
            longitude: parseFloat(longitude),
          });
        }
      } catch (error) {
        console.error('Failed to fetch office coordinates:', error);
      }
    };
    fetchOfficeSettings();
  }, []);

  useEffect(() => {
    if (isCheckedIn === undefined) {
      // Fallback: fetch today's status if not passed from home screen
      getTodayStatus().then((status) => {
        if (status && status.scan_in_time) {
          setLocalIsCheckedIn(true);
        }
      });
    } else {
      setLocalIsCheckedIn(isCheckedIn === 'true');
    }
  }, [isCheckedIn]);

  // Animation values
  const scanLineAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const resultAnim = useRef(new Animated.Value(0)).current;

  // Animated scan line — store animation instance for cleanup
  const scanAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (phase === 'ready' || phase === 'scanning') {
      scanAnimRef.current = Animated.loop(
        Animated.sequence([
          Animated.timing(scanLineAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
          Animated.timing(scanLineAnim, { toValue: 0, duration: 2000, useNativeDriver: true }),
        ])
      );
      scanAnimRef.current.start();
    }

    // Cleanup: stop animation when phase changes or component unmounts
    return () => {
      if (scanAnimRef.current) {
        scanAnimRef.current.stop();
        scanAnimRef.current = null;
      }
    };
  }, [phase]);

  // Request permissions on mount
  useEffect(() => {
    requestPermissions();
  }, []);

  // Live GPS distance update
  useEffect(() => {
    let subscription: Location.LocationSubscription | null = null;
    if (hasLocationPermission && phase === 'ready') {
      (async () => {
        subscription = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.High, distanceInterval: 5 },
          (loc) => {
            // Office coordinates from database settings (with fallback if settings haven't loaded)
            const OFFICE_LAT = officeCoords?.latitude ?? -6.2088;
            const OFFICE_LNG = officeCoords?.longitude ?? 106.8456;
            const dist = haversineDistance(
              loc.coords.latitude,
              loc.coords.longitude,
              OFFICE_LAT,
              OFFICE_LNG
            );
            setCurrentDistance(dist);
          }
        );
      })();
    }
    return () => {
      subscription?.remove();
    };
  }, [hasLocationPermission, phase, officeCoords]);

  const requestPermissions = async () => {
    setPhase('requesting_permissions');
    const { status: camStatus } = await Camera.requestCameraPermissionsAsync();
    const { status: locStatus } = await Location.requestForegroundPermissionsAsync();
    setHasCameraPermission(camStatus === 'granted');
    setHasLocationPermission(locStatus === 'granted');
    if (camStatus === 'granted' && locStatus === 'granted') {
      setPhase('ready');
    }
  };

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned || phase !== 'ready') return;
    setScanned(true);
    setPhase('validating');
    Vibration.vibrate(100);

    try {
      // Parse QR payload — expects JSON: { timestamp }
      let qrPayload: { timestamp: string; type?: string };
      try {
        qrPayload = JSON.parse(data);
      } catch {
        setResult({ success: false, message: 'QR Code tidak valid. Pastikan memindai QR Code resmi dari admin.' });
        setPhase('error');
        showResult();
        return;
      }

      // 1. Validate QR timestamp (5-minute window)
      if (!isQRCodeValid(qrPayload.timestamp)) {
        setResult({ success: false, message: 'QR Code sudah kedaluwarsa. Minta admin untuk memperbarui QR Code.' });
        setPhase('error');
        showResult();
        return;
      }

      // 2. Get current GPS location
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      // 3. Call API to validate everything server-side
      const scanType = localIsCheckedIn ? 'out' : 'in';
      const scanResult = await scanAttendance({
        qr_data: data,
        qr_timestamp: String(qrPayload.timestamp),
        lat: location.coords.latitude,
        long: location.coords.longitude,
        intern_id: user?.id ?? 0,
        scan_type: scanType,
      });

      if (scanResult.success) {
        setResult({
          success: true,
          message: scanResult.message,
          distance: scanResult.data?.distance_meters ?? undefined,
        });
        setPhase('success');
        showResult();
      } else {
        setResult({ success: false, message: scanResult.message });
        setPhase('error');
        showResult();
      }
    } catch (error: any) {
      const msg = error.message || 'Gagal memproses absensi. Coba lagi.';
      const dist = error.response?.data?.distance_meters;
      setResult({ success: false, message: msg, distance: dist });
      setPhase('error');
      showResult();
    }
  };

  const showResult = () => {
    Animated.spring(resultAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 60,
      friction: 8,
    }).start();
  };

  const resetScan = () => {
    setScanned(false);
    setResult(null);
    resultAnim.setValue(0);
    setPhase('ready');
  };

  const scanLineTranslateY = scanLineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 240],
  });

  // Permission denied state
  if (hasCameraPermission === false || hasLocationPermission === false) {
    return (
      <SafeAreaView style={styles.permissionContainer}>
        <View style={styles.permissionContent}>
          <Ionicons name="camera-outline" size={64} color={Colors.outline} />
          <Text style={styles.permissionTitle}>Izin Diperlukan</Text>
          <Text style={styles.permissionText}>
            Aplikasi membutuhkan akses kamera dan lokasi (GPS) untuk memvalidasi absensi Anda.
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermissions} activeOpacity={0.85}>
            <Text style={styles.permissionButtonText}>Berikan Izin</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.back()} style={{ marginTop: 12 }}>
            <Text style={[Typography.labelMd, { color: Colors.outline }]}>Kembali</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.container}>
      {/* Camera */}
      {(phase === 'ready' || phase === 'scanning' || phase === 'validating') && (
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          enableTorch={torchOn}
        />
      )}

      {/* Dark overlay */}
      <View style={styles.overlay}>
        {/* Top section */}
        <SafeAreaView style={styles.topBar}>
          <TouchableOpacity style={styles.closeButton} onPress={() => router.back()} activeOpacity={0.8}>
            <Ionicons name="close" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>Scan QR Absensi</Text>
          <TouchableOpacity style={styles.torchButton} onPress={() => setTorchOn(!torchOn)} activeOpacity={0.8}>
            <Ionicons name={torchOn ? 'flash' : 'flash-outline'} size={22} color="#fff" />
          </TouchableOpacity>
        </SafeAreaView>

        {/* GPS Distance indicator */}
        <View style={styles.distanceIndicator}>
          <Ionicons name="location" size={14} color={currentDistance !== null && currentDistance <= 100 ? Colors.statusPresent : Colors.statusAbsent} />
          <Text style={styles.distanceText}>
            {currentDistance !== null
              ? `${Math.round(currentDistance)}m dari kantor ${currentDistance <= 100 ? '✓' : '✗'}`
              : 'Mendeteksi lokasi...'}
          </Text>
        </View>

        {/* Viewfinder */}
        <View style={styles.viewfinderWrapper}>
          <View style={styles.viewfinder}>
            {/* Corner brackets */}
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />

            {/* Scan line */}
            {!scanned && (
              <Animated.View
                style={[
                  styles.scanLine,
                  { transform: [{ translateY: scanLineTranslateY }] },
                ]}
              />
            )}

            {/* Validating overlay */}
            {phase === 'validating' && (
              <View style={styles.validatingOverlay}>
                <Ionicons name="sync-circle" size={48} color="#fff" />
                <Text style={styles.validatingText}>Memvalidasi...</Text>
              </View>
            )}
          </View>
        </View>

        {/* Bottom hint */}
        <View style={styles.bottomHint}>
          <Ionicons name="qr-code-outline" size={16} color="rgba(255,255,255,0.7)" />
          <Text style={styles.hintText}>
            {phase === 'validating'
              ? 'Sedang memvalidasi lokasi dan waktu QR...'
              : 'Arahkan kamera ke QR Code absensi di kantor'}
          </Text>
        </View>
      </View>

      {/* Result Modal */}
      {(phase === 'success' || phase === 'error') && result && (
        <Animated.View
          style={[
            styles.resultModal,
            {
              opacity: resultAnim,
              transform: [{ scale: resultAnim }],
            },
          ]}
        >
          <View
            style={[
              styles.resultCard,
              { borderTopColor: phase === 'success' ? Colors.statusPresent : Colors.statusAbsent },
            ]}
          >
            {/* Result Icon */}
            <View
              style={[
                styles.resultIcon,
                { backgroundColor: phase === 'success' ? Colors.statusPresent + '20' : Colors.statusAbsent + '20' },
              ]}
            >
              <Ionicons
                name={phase === 'success' ? 'checkmark-circle' : 'close-circle'}
                size={56}
                color={phase === 'success' ? Colors.statusPresent : Colors.statusAbsent}
              />
            </View>

            <Text
              style={[
                styles.resultTitle,
                { color: phase === 'success' ? Colors.statusPresent : Colors.statusAbsent },
              ]}
            >
              {phase === 'success' ? 'Absensi Berhasil!' : 'Absensi Gagal'}
            </Text>

            <Text style={styles.resultMessage}>{result.message}</Text>

            {result.distance !== undefined && (
              <View style={styles.resultDistanceRow}>
                <Ionicons name="location-outline" size={14} color={Colors.outline} />
                <Text style={styles.resultDistanceText}>
                  Jarak: {Math.round(result.distance)} meter dari kantor
                </Text>
              </View>
            )}

            {/* Action buttons */}
            {phase === 'success' ? (
              <TouchableOpacity
                style={[styles.resultButton, { backgroundColor: Colors.statusPresent }]}
                onPress={() => router.replace('/(tabs)')}
                activeOpacity={0.85}
              >
                <Ionicons name="home-outline" size={18} color="#fff" style={{ marginRight: 6 }} />
                <Text style={styles.resultButtonText}>Kembali ke Beranda</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.resultButtonRow}>
                <TouchableOpacity
                  style={[styles.resultButtonOutline, { flex: 1 }]}
                  onPress={() => router.back()}
                  activeOpacity={0.8}
                >
                  <Text style={styles.resultButtonOutlineText}>Batal</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.resultButton, { flex: 1, backgroundColor: Colors.primaryContainer }]}
                  onPress={resetScan}
                  activeOpacity={0.85}
                >
                  <Ionicons name="refresh-outline" size={16} color="#fff" style={{ marginRight: 4 }} />
                  <Text style={styles.resultButtonText}>Coba Lagi</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </Animated.View>
      )}
    </View>
  );
}

const VIEWFINDER_SIZE = 260;
const CORNER_SIZE = 24;
const CORNER_THICKNESS = 4;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.gutterMobile,
    paddingTop: Spacing.stackSm,
    paddingBottom: Spacing.stackMd,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  closeButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBarTitle: {
    ...Typography.headlineSm,
    color: '#ffffff',
    fontSize: 16,
  },
  torchButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  distanceIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    gap: 6,
    marginBottom: Spacing.stackMd,
  },
  distanceText: {
    ...Typography.labelMd,
    color: '#fff',
    fontSize: 13,
  },
  viewfinderWrapper: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  viewfinder: {
    width: VIEWFINDER_SIZE,
    height: VIEWFINDER_SIZE,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: CORNER_SIZE,
    height: CORNER_SIZE,
    borderColor: Colors.primaryContainer,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderTopLeftRadius: BorderRadius.md,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderTopRightRadius: BorderRadius.md,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: CORNER_THICKNESS,
    borderLeftWidth: CORNER_THICKNESS,
    borderBottomLeftRadius: BorderRadius.md,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER_THICKNESS,
    borderRightWidth: CORNER_THICKNESS,
    borderBottomRightRadius: BorderRadius.md,
  },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: Colors.primaryContainer,
    opacity: 0.8,
  },
  validatingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.lg,
  },
  validatingText: {
    ...Typography.labelMd,
    color: '#fff',
    marginTop: 8,
  },
  bottomHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'center',
    paddingHorizontal: Spacing.stackLg,
    paddingVertical: Spacing.stackSm,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: BorderRadius.full,
    marginBottom: Spacing.stackXxl,
  },
  hintText: {
    ...Typography.labelSm,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
  },

  // Result Modal
  resultModal: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.gutterMobile,
  },
  resultCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.xl,
    padding: Spacing.stackLg,
    width: '100%',
    alignItems: 'center',
    borderTopWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 10,
  },
  resultIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.stackMd,
  },
  resultTitle: {
    ...Typography.headlineMd,
    marginBottom: Spacing.stackSm,
    textAlign: 'center',
  },
  resultMessage: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.stackSm,
  },
  resultDistanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: Spacing.stackMd,
  },
  resultDistanceText: {
    ...Typography.labelSm,
    color: Colors.outline,
  },
  resultButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.md,
    height: 48,
    marginTop: Spacing.stackSm,
    paddingHorizontal: Spacing.stackLg,
    width: '100%',
  },
  resultButtonText: {
    ...Typography.labelLg,
    color: '#fff',
  },
  resultButtonRow: {
    flexDirection: 'row',
    gap: Spacing.stackSm,
    width: '100%',
    marginTop: Spacing.stackSm,
  },
  resultButtonOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.md,
    height: 48,
    borderWidth: 1.5,
    borderColor: Colors.outlineVariant,
  },
  resultButtonOutlineText: {
    ...Typography.labelLg,
    color: Colors.onSurface,
  },

  // Permission screen
  permissionContainer: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  permissionContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.stackLg,
  },
  permissionTitle: {
    ...Typography.headlineMd,
    color: Colors.onSurface,
    marginTop: Spacing.stackMd,
    marginBottom: Spacing.stackSm,
  },
  permissionText: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.stackLg,
  },
  permissionButton: {
    backgroundColor: Colors.primaryContainer,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.stackXl,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionButtonText: {
    ...Typography.labelLg,
    color: '#fff',
  },
});

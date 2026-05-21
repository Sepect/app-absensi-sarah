import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../hooks/useAuth';
import { useAttendance } from '../../hooks/useAttendance';
import { useReports } from '../../hooks/useReports';
import { Colors, Spacing, BorderRadius, Typography } from '../../constants/theme';
import { formatDate, formatTime, getGreeting, getStatusColor, getStatusLabel, formatMonth, parseDate } from '../../services/utils';
import { Attendance, DailyReport, AttendanceSummary } from '../../types';

const { width } = Dimensions.get('window');



// ─── Sub-components ──────────────────────────────────────────────────────────────

function StatCard({
  value,
  label,
  color,
  icon,
}: {
  value: number;
  label: string;
  color: string;
  icon: string;
}) {
  return (
    <View style={[styles.statCard, { borderTopColor: color }]}>
      <View style={[styles.statIconBg, { backgroundColor: color + '18' }]}>
        <Ionicons name={icon as any} size={18} color={color} />
      </View>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function AttendanceStatusCard({ attendance }: { attendance: Attendance | null }) {
  const router = useRouter();
  const now = new Date();
  const isCheckedIn = !!attendance?.scan_in_time;
  const isCheckedOut = !!attendance?.scan_out_time;

  return (
    <View style={styles.attendanceCard}>
      <View style={styles.attendanceCardHeader}>
        <View>
          <Text style={styles.attendanceCardTitle}>Status Hari Ini</Text>
          <Text style={styles.attendanceCardDate}>{formatDate(now, { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
        </View>
        {attendance ? (
          <View style={[styles.statusPill, { backgroundColor: getStatusColor(attendance.status) + '20' }]}>
            <View style={[styles.statusDot, { backgroundColor: getStatusColor(attendance.status) }]} />
            <Text style={[styles.statusPillText, { color: getStatusColor(attendance.status) }]}>
              {getStatusLabel(attendance.status)}
            </Text>
          </View>
        ) : (
          <View style={[styles.statusPill, { backgroundColor: Colors.outline + '20' }]}>
            <View style={[styles.statusDot, { backgroundColor: Colors.outline }]} />
            <Text style={[styles.statusPillText, { color: Colors.outline }]}>Belum Absen</Text>
          </View>
        )}
      </View>

      {/* Check-in / Check-out Timeline */}
      <View style={styles.scanTimeline}>
        <View style={styles.scanTimelineItem}>
          <View style={[styles.scanTimelineIcon, isCheckedIn ? styles.scanTimelineIconActive : styles.scanTimelineIconInactive]}>
            <Ionicons
              name={isCheckedIn ? 'checkmark' : 'time-outline'}
              size={16}
              color={isCheckedIn ? '#fff' : Colors.outline}
            />
          </View>
          <View style={styles.scanTimelineContent}>
            <Text style={styles.scanTimelineLabel}>Scan Masuk</Text>
            <Text style={[styles.scanTimelineTime, { color: isCheckedIn ? Colors.statusPresent : Colors.outline }]}>
              {isCheckedIn ? formatTime(attendance!.scan_in_time!) : '--:--'}
            </Text>
          </View>
        </View>

        <View style={[styles.scanTimelineLine, isCheckedOut ? styles.scanTimelineLineActive : {}]} />

        <View style={styles.scanTimelineItem}>
          <View style={[styles.scanTimelineIcon, isCheckedOut ? styles.scanTimelineIconActive : styles.scanTimelineIconInactive]}>
            <Ionicons
              name={isCheckedOut ? 'checkmark' : 'time-outline'}
              size={16}
              color={isCheckedOut ? '#fff' : Colors.outline}
            />
          </View>
          <View style={styles.scanTimelineContent}>
            <Text style={styles.scanTimelineLabel}>Scan Pulang</Text>
            <Text style={[styles.scanTimelineTime, { color: isCheckedOut ? Colors.statusPresent : Colors.outline }]}>
              {isCheckedOut ? formatTime(attendance!.scan_out_time!) : '--:--'}
            </Text>
          </View>
        </View>
      </View>

      {/* Scan Button */}
      <TouchableOpacity
        style={[
          styles.scanButton,
          isCheckedOut ? styles.scanButtonDone : (isCheckedIn ? styles.scanButtonOut : styles.scanButtonIn),
        ]}
        onPress={() => !isCheckedOut && router.push({
          pathname: '/screens/scan',
          params: { isCheckedIn: isCheckedIn ? 'true' : 'false' }
        })}
        disabled={isCheckedOut}
        activeOpacity={0.85}
      >
        <Ionicons
          name={isCheckedOut ? 'checkmark-circle' : 'qr-code-outline'}
          size={20}
          color="#fff"
          style={{ marginRight: 8 }}
        />
        <Text style={styles.scanButtonText}>
          {isCheckedOut
            ? 'Absensi Hari Ini Selesai'
            : isCheckedIn
            ? 'Scan QR Pulang'
            : 'Scan QR Masuk Sekarang'}
        </Text>
      </TouchableOpacity>

      {isCheckedIn && attendance?.distance_meters && (
        <View style={styles.distanceRow}>
          <Ionicons name="location-outline" size={12} color={Colors.outline} />
          <Text style={styles.distanceText}>
            Jarak saat absen: {Math.round(attendance.distance_meters)} meter dari kantor
          </Text>
        </View>
      )}
    </View>
  );
}

// ─── Main Home Screen ─────────────────────────────────────────────────────────────

export default function HomeScreen() {
  const { user, logout } = useAuth();
  const { getTodayStatus, getSummary } = useAttendance();
  const { getAllReports } = useReports();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
  const [summary, setSummary] = useState<AttendanceSummary>({
    hadir: 0,
    terlambat: 0,
    alpha: 0,
    izin: 0,
    total_hari_kerja: 0,
  });
  const [recentReports, setRecentReports] = useState<DailyReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const isCheckedIn = !!todayAttendance?.scan_in_time;
  const now = new Date();

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const today = new Date();
      const [attendanceData, summaryData, reportsData] = await Promise.all([
        getTodayStatus(),
        getSummary(),
        getAllReports({ month: today.getMonth() + 1, year: today.getFullYear() }),
      ]);

      setTodayAttendance(attendanceData);
      setSummary(summaryData);
      setRecentReports(reportsData.slice(0, 3));
    } catch (error) {
      console.error('Failed to load home data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [getTodayStatus, getSummary, getAllReports]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="light" />

      {/* Header Gradient */}
      <LinearGradient
        colors={['#003d9b', '#0052cc']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.decorCircle} />
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <Text style={styles.greeting}>{getGreeting()},</Text>
            <Text style={styles.userName} numberOfLines={1}>
              {user?.profile?.nama_lengkap?.split(' ')[0] ?? 'Peserta'} 👋
            </Text>
            <Text style={styles.headerSubtext}>
              {formatDate(now, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.avatarCircle}
              onPress={() => router.push('/(tabs)/profil')}
              activeOpacity={0.8}
            >
              <Ionicons name="person" size={24} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primaryContainer}
          />
        }
      >
        {/* Today Attendance Card */}
        <AttendanceStatusCard attendance={todayAttendance} />

        {/* Stats Section */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Rekap Bulan Ini</Text>
          <Text style={styles.sectionSubtitle}>
            {summary.hadir + summary.terlambat}/{summary.total_hari_kerja} hari
          </Text>
        </View>

        <View style={styles.statsGrid}>
          <StatCard value={summary.hadir} label="Hadir" color={Colors.statusPresent} icon="checkmark-circle" />
          <StatCard value={summary.terlambat} label="Terlambat" color={Colors.statusLate} icon="time" />
          <StatCard value={summary.alpha} label="Alpha" color={Colors.statusAbsent} icon="close-circle" />
          <StatCard value={summary.izin} label="Izin" color={Colors.statusIzin} icon="information-circle" />
        </View>

        {/* Progress Bar */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressLabel}>Tingkat Kehadiran</Text>
            <Text style={styles.progressValue}>
              {Math.round(((summary.hadir + summary.terlambat) / summary.total_hari_kerja) * 100)}%
            </Text>
          </View>
          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                {
                  width: `${((summary.hadir + summary.terlambat) / summary.total_hari_kerja) * 100}%` as any,
                },
              ]}
            />
          </View>
          <Text style={styles.progressNote}>
            {summary.hadir + summary.terlambat} dari {summary.total_hari_kerja} hari kerja
          </Text>
        </View>

        {/* Quick Actions */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Aksi Cepat</Text>
        </View>

        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.quickActionItem}
            onPress={() => router.push({
              pathname: '/screens/scan',
              params: { isCheckedIn: isCheckedIn ? 'true' : 'false' }
            })}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#0052cc', '#1a6de0']}
              style={styles.quickActionIcon}
            >
              <Ionicons name="qr-code" size={24} color="#fff" />
            </LinearGradient>
            <Text style={styles.quickActionLabel}>Scan QR</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionItem}
            onPress={() => router.push('/screens/report-create')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#36B37E', '#27a26d']}
              style={styles.quickActionIcon}
            >
              <Ionicons name="create" size={24} color="#fff" />
            </LinearGradient>
            <Text style={styles.quickActionLabel}>Laporan</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionItem}
            onPress={() => router.push('/(tabs)/riwayat')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#FFAB00', '#e09600']}
              style={styles.quickActionIcon}
            >
              <Ionicons name="calendar" size={24} color="#fff" />
            </LinearGradient>
            <Text style={styles.quickActionLabel}>Riwayat</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionItem}
            onPress={() => router.push('/screens/izin')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#FF5630', '#ff7454']}
              style={styles.quickActionIcon}
            >
              <Ionicons name="document-text" size={24} color="#fff" />
            </LinearGradient>
            <Text style={styles.quickActionLabel}>Izin</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionItem}
            onPress={() => router.push('/(tabs)/profil')}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#9B59B6', '#8e44ad']}
              style={styles.quickActionIcon}
            >
              <Ionicons name="person" size={24} color="#fff" />
            </LinearGradient>
            <Text style={styles.quickActionLabel}>Profil</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Reports */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Laporan Terkini</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/laporan')} activeOpacity={0.7}>
            <Text style={styles.sectionLink}>Lihat Semua</Text>
          </TouchableOpacity>
        </View>

        {recentReports.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={40} color={Colors.outlineVariant} />
            <Text style={styles.emptyStateText}>Belum ada laporan harian</Text>
          </View>
        ) : (
          recentReports.map((report) => (
            <TouchableOpacity
              key={report.id}
              style={styles.reportRow}
              onPress={() => router.push({ pathname: '/screens/report-detail', params: { id: report.id } })}
              activeOpacity={0.8}
            >
              <View style={styles.reportDateBadge}>
                <Text style={styles.reportDateDay}>
                  {parseDate(report.report_date).getDate()}
                </Text>
                <Text style={styles.reportDateMonth}>
                  {formatMonth(report.report_date, 'short')}
                </Text>
              </View>
              <View style={styles.reportContent}>
                <Text style={styles.reportDate}>
                  {formatDate(report.report_date, { weekday: 'long', day: 'numeric', month: 'long' })}
                </Text>
                <Text style={styles.reportDesc} numberOfLines={2}>{report.description}</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color={Colors.outline} />
            </TouchableOpacity>
          ))
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surfaceContainerLow,
  },
  header: {
    paddingHorizontal: Spacing.gutterMobile,
    paddingTop: Spacing.stackMd,
    paddingBottom: Spacing.stackXxl,
    overflow: 'hidden',
  },
  decorCircle: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.06)',
    top: -80,
    right: -40,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerLeft: { flex: 1, marginRight: 12 },
  greeting: {
    ...Typography.labelMd,
    color: 'rgba(255,255,255,0.75)',
  },
  userName: {
    ...Typography.headlineLgMobile,
    color: '#ffffff',
    marginTop: 2,
  },
  headerSubtext: {
    ...Typography.labelSm,
    color: 'rgba(255,255,255,0.6)',
    marginTop: 4,
  },
  headerRight: {},
  avatarCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: Spacing.gutterMobile,
    paddingTop: Spacing.stackLg,
    marginTop: -Spacing.stackLg,
  },

  // Attendance Card
  attendanceCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.xl,
    padding: Spacing.stackLg,
    marginBottom: Spacing.stackMd,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  attendanceCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.stackMd,
  },
  attendanceCardTitle: {
    ...Typography.labelMd,
    color: Colors.onSurfaceVariant,
  },
  attendanceCardDate: {
    ...Typography.headlineSm,
    color: Colors.onSurface,
    marginTop: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusPillText: {
    ...Typography.labelSm,
  },
  scanTimeline: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.stackMd,
  },
  scanTimelineItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  scanTimelineIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  scanTimelineIconActive: {
    backgroundColor: Colors.statusPresent,
  },
  scanTimelineIconInactive: {
    backgroundColor: Colors.surfaceContainerHigh,
  },
  scanTimelineContent: { flex: 1 },
  scanTimelineLabel: {
    ...Typography.labelSm,
    color: Colors.onSurfaceVariant,
  },
  scanTimelineTime: {
    ...Typography.headlineSm,
    marginTop: 1,
  },
  scanTimelineLine: {
    height: 2,
    width: 24,
    backgroundColor: Colors.surfaceContainerHighest,
    marginHorizontal: 4,
    borderRadius: 1,
  },
  scanTimelineLineActive: {
    backgroundColor: Colors.statusPresent,
  },
  scanButton: {
    height: 52,
    borderRadius: BorderRadius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.stackSm,
  },
  scanButtonIn: {
    backgroundColor: Colors.primaryContainer,
  },
  scanButtonOut: {
    backgroundColor: Colors.statusAbsent,
  },
  scanButtonDone: {
    backgroundColor: Colors.statusPresent,
    opacity: 0.85,
  },
  scanButtonText: {
    ...Typography.labelLg,
    color: '#fff',
  },
  distanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    gap: 4,
  },
  distanceText: {
    ...Typography.labelSm,
    color: Colors.outline,
  },

  // Stats
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.stackMd,
    marginTop: Spacing.stackSm,
  },
  sectionTitle: {
    ...Typography.headlineSm,
    color: Colors.onSurface,
  },
  sectionSubtitle: {
    ...Typography.labelSm,
    color: Colors.outline,
  },
  sectionLink: {
    ...Typography.labelMd,
    color: Colors.primaryContainer,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: Spacing.stackSm,
    marginBottom: Spacing.stackMd,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.lg,
    padding: Spacing.stackMd,
    alignItems: 'center',
    borderTopWidth: 3,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  statIconBg: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  statValue: {
    ...Typography.headlineLgMobile,
    fontSize: 22,
    lineHeight: 28,
  },
  statLabel: {
    ...Typography.labelSm,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
    textAlign: 'center',
  },

  // Progress
  progressCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.lg,
    padding: Spacing.stackMd,
    marginBottom: Spacing.stackMd,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  progressLabel: {
    ...Typography.labelMd,
    color: Colors.onSurface,
  },
  progressValue: {
    ...Typography.labelMd,
    color: Colors.primaryContainer,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: BorderRadius.full,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.primaryContainer,
    borderRadius: BorderRadius.full,
  },
  progressNote: {
    ...Typography.labelSm,
    color: Colors.outline,
  },

  // Quick Actions
  quickActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
    marginBottom: Spacing.stackLg,
    rowGap: Spacing.stackMd,
  },
  quickActionItem: {
    width: '33.33%',
    alignItems: 'center',
  },
  quickActionIcon: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  quickActionLabel: {
    ...Typography.labelSm,
    color: Colors.onSurface,
    textAlign: 'center',
  },

  // Recent Reports
  reportRow: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.lg,
    padding: Spacing.stackMd,
    marginBottom: Spacing.stackSm,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  reportDateBadge: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.stackMd,
  },
  reportDateDay: {
    ...Typography.headlineSm,
    color: Colors.primary,
    fontSize: 16,
    lineHeight: 20,
  },
  reportDateMonth: {
    ...Typography.labelSm,
    color: Colors.primary,
    fontSize: 10,
    lineHeight: 13,
  },
  reportContent: { flex: 1, marginRight: 8 },
  reportDate: {
    ...Typography.labelMd,
    color: Colors.onSurface,
    marginBottom: 2,
  },
  reportDesc: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
    fontSize: 13,
  },

  // Empty State
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.stackXl,
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderStyle: 'dashed',
    marginBottom: Spacing.stackMd,
  },
  emptyStateText: {
    ...Typography.bodyMd,
    color: Colors.outline,
    marginTop: Spacing.stackSm,
  },
});

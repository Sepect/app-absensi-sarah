import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, BorderRadius, Typography } from '../../constants/theme';
import { formatDate, formatMonth, formatTime, parseDate } from '../../services/utils';
import { DailyReport } from '../../types';
import { useReports } from '../../hooks/useReports';


// ─── Report Card ────────────────────────────────────────────────────────────
function ReportCard({ report }: { report: DailyReport }) {
  const router = useRouter();
  const date = parseDate(report.report_date);
  const isToday = report.report_date === new Date().toISOString().split('T')[0];

  return (
    <TouchableOpacity
      style={styles.reportCard}
      onPress={() => router.push({ pathname: '/screens/report-detail', params: { id: report.id, date: report.report_date } })}
      activeOpacity={0.8}
    >
      {/* Left: Date badge */}
      <View style={[styles.dateBadge, isToday && styles.dateBadgeToday]}>
        <Text style={[styles.dateBadgeDay, isToday && styles.dateBadgeDayToday]}>
          {date.getDate()}
        </Text>
        <Text style={[styles.dateBadgeMonth, isToday && styles.dateBadgeMonthToday]}>
          {formatMonth(report.report_date, 'short')}
        </Text>
        {isToday && <Text style={styles.dateBadgeTodayLabel}>Hari ini</Text>}
      </View>

      {/* Right: Content */}
      <View style={styles.reportContent}>
        <View style={styles.reportHeader}>
          <Text style={styles.reportDate}>
            {formatDate(report.report_date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>
          {isToday && (
            <View style={styles.todayPill}>
              <Text style={styles.todayPillText}>Hari Ini</Text>
            </View>
          )}
        </View>
        <Text style={styles.reportDescription} numberOfLines={3}>
          {report.description}
        </Text>
        <View style={styles.reportFooter}>
          <Ionicons name="checkmark-circle" size={14} color={Colors.statusPresent} />
          <Text style={styles.reportFooterText}>Terkirim</Text>
          <View style={styles.dot} />
          <Text style={styles.reportFooterText}>
            {formatTime(report.created_at)}
          </Text>
        </View>
      </View>

      <Ionicons name="chevron-forward" size={16} color={Colors.outline} />
    </TouchableOpacity>
  );
}

// ─── Main Screen ────────────────────────────────────────────────────────────
export default function LaporanScreen() {
  const router = useRouter();
  const [reports, setReports] = useState<DailyReport[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const { getAllReports, isLoading } = useReports();
  const today = new Date().toISOString().split('T')[0];
  const hasReportToday = reports.some((r) => r.report_date === today);

  const fetchReports = useCallback(async () => {
    try {
      const data = await getAllReports();
      setReports(data);
    } catch (err) {
      console.error('Failed to fetch reports:', err);
    }
  }, [getAllReports]);

  useFocusEffect(
    useCallback(() => {
      fetchReports();
    }, [fetchReports])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchReports();
    setRefreshing(false);
  }, [fetchReports]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Laporan Harian</Text>
          <Text style={styles.headerSubtitle}>{reports.length} laporan dibuat</Text>
        </View>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push('/screens/report-create')}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.addButtonText}>Buat Laporan</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primaryContainer} />
        }
      >
        {/* Today reminder banner */}
        {!hasReportToday && (
          <TouchableOpacity
            style={styles.reminderBanner}
            onPress={() => router.push('/screens/report-create')}
            activeOpacity={0.9}
          >
            <View style={styles.reminderIcon}>
              <Ionicons name="alert-circle" size={20} color={Colors.statusLate} />
            </View>
            <View style={styles.reminderContent}>
              <Text style={styles.reminderTitle}>Laporan hari ini belum diisi</Text>
              <Text style={styles.reminderSubtitle}>Ketuk untuk mengisi laporan harian sekarang</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={Colors.statusLate} />
          </TouchableOpacity>
        )}

        {/* Reports list */}
        {isLoading && !refreshing ? (
          <ActivityIndicator size="large" color={Colors.primaryContainer} style={{ marginVertical: 40 }} />
        ) : reports.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIcon}>
              <Ionicons name="document-text-outline" size={48} color={Colors.outlineVariant} />
            </View>
            <Text style={styles.emptyTitle}>Belum Ada Laporan</Text>
            <Text style={styles.emptyText}>
              Mulai isi laporan harian pertama Anda untuk merekam aktivitas magang.
            </Text>
            <TouchableOpacity
              style={styles.emptyButton}
              onPress={() => router.push('/screens/report-create')}
              activeOpacity={0.85}
            >
              <Ionicons name="add" size={18} color="#fff" />
              <Text style={styles.emptyButtonText}>Buat Laporan Pertama</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <Text style={styles.sectionLabel}>Semua Laporan</Text>
            {reports.map((report) => (
              <ReportCard key={report.id} report={report} />
            ))}
          </>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.gutterMobile,
    paddingVertical: Spacing.stackMd,
    backgroundColor: Colors.surfaceContainerLowest,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
  },
  headerTitle: {
    ...Typography.headlineMd,
    color: Colors.onSurface,
  },
  headerSubtitle: {
    ...Typography.labelSm,
    color: Colors.outline,
    marginTop: 2,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryContainer,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.stackMd,
    height: 40,
    gap: 4,
    shadowColor: Colors.primaryContainer,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  addButtonText: {
    ...Typography.labelMd,
    color: '#fff',
  },
  scrollContent: {
    padding: Spacing.gutterMobile,
  },
  reminderBanner: {
    backgroundColor: Colors.statusLate + '15',
    borderWidth: 1,
    borderColor: Colors.statusLate + '40',
    borderRadius: BorderRadius.lg,
    padding: Spacing.stackMd,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.stackMd,
  },
  reminderIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.statusLate + '25',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.stackSm,
  },
  reminderContent: { flex: 1 },
  reminderTitle: {
    ...Typography.labelMd,
    color: '#8a6600',
  },
  reminderSubtitle: {
    ...Typography.labelSm,
    color: '#8a6600',
    opacity: 0.8,
    marginTop: 2,
  },
  sectionLabel: {
    ...Typography.labelMd,
    color: Colors.onSurfaceVariant,
    marginBottom: Spacing.stackSm,
  },
  reportCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.lg,
    padding: Spacing.stackMd,
    marginBottom: Spacing.stackSm,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  dateBadge: {
    width: 52,
    minHeight: 56,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.stackMd,
    padding: 4,
  },
  dateBadgeToday: {
    backgroundColor: Colors.primaryContainer,
  },
  dateBadgeDay: {
    ...Typography.headlineMd,
    color: Colors.primary,
    fontSize: 18,
    lineHeight: 22,
  },
  dateBadgeDayToday: {
    color: '#ffffff',
  },
  dateBadgeMonth: {
    ...Typography.labelSm,
    color: Colors.primary,
    fontSize: 11,
  },
  dateBadgeMonthToday: {
    color: 'rgba(255,255,255,0.85)',
  },
  dateBadgeTodayLabel: {
    ...Typography.labelSm,
    color: 'rgba(255,255,255,0.85)',
    fontSize: 9,
    marginTop: 2,
  },
  reportContent: { flex: 1, marginRight: 4 },
  reportHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 4,
  },
  reportDate: {
    ...Typography.labelMd,
    color: Colors.onSurface,
    flex: 1,
  },
  todayPill: {
    backgroundColor: Colors.primaryFixed,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
  },
  todayPillText: {
    ...Typography.labelSm,
    color: Colors.primary,
    fontSize: 10,
  },
  reportDescription: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 6,
  },
  reportFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  reportFooterText: {
    ...Typography.labelSm,
    color: Colors.outline,
  },
  dot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: Colors.outline,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.stackXxl,
    paddingHorizontal: Spacing.stackLg,
  },
  emptyIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.stackMd,
  },
  emptyTitle: {
    ...Typography.headlineSm,
    color: Colors.onSurface,
    marginBottom: Spacing.stackSm,
    textAlign: 'center',
  },
  emptyText: {
    ...Typography.bodyMd,
    color: Colors.outline,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.stackLg,
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.primaryContainer,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.stackLg,
    height: 48,
    gap: 6,
  },
  emptyButtonText: {
    ...Typography.labelLg,
    color: '#fff',
  },
});

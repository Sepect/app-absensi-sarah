import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, BorderRadius, Typography } from '../../constants/theme';
import { formatDate, formatTime, formatMonth, parseDate } from '../../services/utils';
import { DailyReport } from '../../types';
import { useReports } from '../../hooks/useReports';


export default function ReportDetailScreen() {
  const { id, date } = useLocalSearchParams<{ id: string; date?: string }>();
  const router = useRouter();
  const [report, setReport] = useState<DailyReport | null>(null);
  const { getReportByDate, isLoading } = useReports();

  useEffect(() => {
    async function loadReport() {
      if (date) {
        const data = await getReportByDate(date);
        setReport(data);
      }
    }
    loadReport();
  }, [date, getReportByDate]);

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={22} color={Colors.onSurface} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Detail Laporan</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.notFound}>
          <ActivityIndicator size="large" color={Colors.primaryContainer} />
        </View>
      </SafeAreaView>
    );
  }

  if (!report) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={22} color={Colors.onSurface} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Detail Laporan</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.notFound}>
          <Ionicons name="document-text-outline" size={64} color={Colors.outlineVariant} />
          <Text style={styles.notFoundText}>Laporan tidak ditemukan</Text>
          <TouchableOpacity style={styles.notFoundBtn} onPress={() => router.back()}>
            <Text style={styles.notFoundBtnText}>Kembali</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const reportDate = parseDate(report.report_date);
  const createdAt = parseDate(report.created_at);
  const isToday = report.report_date === new Date().toISOString().split('T')[0];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={22} color={Colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Detail Laporan</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Date Hero */}
        <View style={styles.dateHero}>
          <View style={[styles.dateBadge, isToday && styles.dateBadgeToday]}>
            <Text style={[styles.dateBadgeDay, isToday && styles.dateBadgeDayToday]}>
              {reportDate.getDate()}
            </Text>
            <Text style={[styles.dateBadgeMonth, isToday && styles.dateBadgeMonthToday]}>
              {formatMonth(report.report_date, 'long')}
            </Text>
            <Text style={[styles.dateBadgeYear, isToday && styles.dateBadgeYearToday]}>
              {reportDate.getFullYear()}
            </Text>
          </View>
          <View style={styles.dateInfo}>
            <Text style={styles.dateFullLabel}>
              {formatDate(reportDate, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </Text>
            {isToday && (
              <View style={styles.todayPill}>
                <Text style={styles.todayPillText}>Hari Ini</Text>
              </View>
            )}
            <Text style={styles.submittedAt}>
              Dikirim pukul {formatTime(createdAt)}
            </Text>
            <View style={styles.statusRow}>
              <View style={styles.submittedBadge}>
                <Ionicons name="checkmark-circle" size={13} color={Colors.statusPresent} />
                <Text style={styles.submittedBadgeText}>Terkirim</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Description Card */}
        <View style={styles.descriptionCard}>
          <View style={styles.descriptionHeader}>
            <Ionicons name="document-text" size={18} color={Colors.primaryContainer} />
            <Text style={styles.descriptionTitle}>Laporan Kegiatan</Text>
          </View>
          <Text style={styles.descriptionText}>{report.description}</Text>

          {/* Word count */}
          <View style={styles.wordCount}>
            <Ionicons name="text-outline" size={12} color={Colors.outline} />
            <Text style={styles.wordCountText}>
              {report.description.split(/\s+/).filter(Boolean).length} kata
              {' · '}
              {report.description.length} karakter
            </Text>
          </View>
        </View>

        {/* Metadata card */}
        <View style={styles.metaCard}>
          <View style={styles.metaRow}>
            <Ionicons name="calendar-outline" size={16} color={Colors.primaryContainer} />
            <Text style={styles.metaLabel}>Tanggal Laporan</Text>
            <Text style={styles.metaValue}>
              {formatDate(reportDate, { day: 'numeric', month: 'long', year: 'numeric' })}
            </Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaRow}>
            <Ionicons name="time-outline" size={16} color={Colors.primaryContainer} />
            <Text style={styles.metaLabel}>Waktu Kirim</Text>
            <Text style={styles.metaValue}>{formatTime(createdAt)}</Text>
          </View>
          <View style={styles.metaDivider} />
          <View style={styles.metaRow}>
            <Ionicons name="shield-checkmark-outline" size={16} color={Colors.primaryContainer} />
            <Text style={styles.metaLabel}>Status</Text>
            <View style={styles.metaStatusBadge}>
              <Ionicons name="checkmark-circle" size={13} color={Colors.statusPresent} />
              <Text style={[styles.metaValue, { color: Colors.statusPresent }]}>Terkirim</Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.actionButtonOutline} onPress={() => router.back()} activeOpacity={0.8}>
            <Ionicons name="arrow-back-outline" size={18} color={Colors.primaryContainer} />
            <Text style={styles.actionButtonOutlineText}>Kembali</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.gutterMobile,
    paddingVertical: Spacing.stackSm,
    backgroundColor: Colors.surfaceContainerLowest,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    ...Typography.headlineSm,
    color: Colors.onSurface,
    fontSize: 16,
  },
  scrollContent: {
    padding: Spacing.gutterMobile,
  },

  // Date Hero
  dateHero: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.xl,
    padding: Spacing.stackMd,
    marginBottom: Spacing.stackMd,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.stackMd,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  dateBadge: {
    width: 72,
    height: 80,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateBadgeToday: {
    backgroundColor: Colors.primaryContainer,
  },
  dateBadgeDay: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    lineHeight: 32,
    color: Colors.primary,
  },
  dateBadgeDayToday: { color: '#fff' },
  dateBadgeMonth: {
    ...Typography.labelSm,
    color: Colors.primary,
  },
  dateBadgeMonthToday: { color: 'rgba(255,255,255,0.85)' },
  dateBadgeYear: {
    ...Typography.labelSm,
    color: Colors.primary,
    fontSize: 10,
    opacity: 0.7,
  },
  dateBadgeYearToday: { color: 'rgba(255,255,255,0.7)' },
  dateInfo: { flex: 1 },
  dateFullLabel: {
    ...Typography.labelMd,
    color: Colors.onSurface,
    marginBottom: 4,
  },
  todayPill: {
    backgroundColor: Colors.primaryFixed,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: BorderRadius.full,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  todayPillText: {
    ...Typography.labelSm,
    color: Colors.primary,
    fontSize: 10,
  },
  submittedAt: {
    ...Typography.labelSm,
    color: Colors.outline,
    marginBottom: 6,
  },
  statusRow: {
    flexDirection: 'row',
  },
  submittedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.statusPresent + '15',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BorderRadius.full,
  },
  submittedBadgeText: {
    ...Typography.labelSm,
    color: Colors.statusPresent,
  },

  // Description
  descriptionCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.xl,
    padding: Spacing.stackMd,
    marginBottom: Spacing.stackMd,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  descriptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.stackMd,
    paddingBottom: Spacing.stackSm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
  },
  descriptionTitle: {
    ...Typography.headlineSm,
    color: Colors.onSurface,
    fontSize: 16,
  },
  descriptionText: {
    ...Typography.bodyMd,
    color: Colors.onSurface,
    lineHeight: 24,
    marginBottom: Spacing.stackMd,
  },
  wordCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingTop: Spacing.stackSm,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceContainerHigh,
  },
  wordCountText: {
    ...Typography.labelSm,
    color: Colors.outline,
  },

  // Metadata
  metaCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.xl,
    padding: Spacing.stackMd,
    marginBottom: Spacing.stackMd,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 8,
  },
  metaLabel: {
    ...Typography.labelMd,
    color: Colors.onSurfaceVariant,
    flex: 1,
  },
  metaValue: {
    ...Typography.labelMd,
    color: Colors.onSurface,
  },
  metaStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaDivider: {
    height: 1,
    backgroundColor: Colors.surfaceContainerHigh,
    marginLeft: 24,
  },

  // Actions
  actionRow: {
    gap: Spacing.stackSm,
  },
  actionButtonOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 48,
    borderRadius: BorderRadius.lg,
    borderWidth: 1.5,
    borderColor: Colors.primaryContainer,
  },
  actionButtonOutlineText: {
    ...Typography.labelLg,
    color: Colors.primaryContainer,
  },

  // Not Found
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.stackLg,
  },
  notFoundText: {
    ...Typography.headlineSm,
    color: Colors.onSurfaceVariant,
    marginTop: Spacing.stackMd,
    marginBottom: Spacing.stackLg,
  },
  notFoundBtn: {
    backgroundColor: Colors.primaryContainer,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.stackLg,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notFoundBtnText: {
    ...Typography.labelMd,
    color: '#fff',
  },
});

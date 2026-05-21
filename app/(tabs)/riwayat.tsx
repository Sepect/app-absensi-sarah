import React, { useState, useCallback, useEffect } from 'react';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, BorderRadius, Typography } from '../../constants/theme';
import { formatDate, formatTime, getStatusColor, getStatusLabel, parseDate } from '../../services/utils';
import { Attendance } from '../../types';
import { useAttendance } from '../../hooks/useAttendance';



// ─── Calendar Month View ──────────────────────────────────────────────────────
const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

function CalendarView({
  year,
  month,
  attendances,
}: {
  year: number;
  month: number; // 0-indexed
  attendances: Attendance[];
}) {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const attendanceMap = attendances.reduce((acc, att) => {
    const dObj = parseDate(att.attendance_date);
    const day = dObj.getDate();
    if (
      dObj.getMonth() === month &&
      dObj.getFullYear() === year
    ) {
      acc[day] = att.status;
    }
    return acc;
  }, {} as Record<number, string>);

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <View style={calStyles.calendar}>
      {/* Day headers */}
      <View style={calStyles.dayHeaders}>
        {DAYS.map((d) => (
          <Text key={d} style={calStyles.dayHeader}>{d}</Text>
        ))}
      </View>
      {/* Day grid */}
      <View style={calStyles.grid}>
        {cells.map((day, idx) => {
          if (!day) return <View key={`empty-${idx}`} style={calStyles.dayCell} />;
          const status = attendanceMap[day];
          const today = new Date();
          const isToday = today.getDate() === day && today.getMonth() === month && today.getFullYear() === year;
          return (
            <View key={day} style={calStyles.dayCell}>
              <View
                style={[
                  calStyles.dayCircle,
                  isToday && calStyles.dayCircleToday,
                  status && { backgroundColor: getStatusColor(status) + '25' },
                ]}
              >
                <Text
                  style={[
                    calStyles.dayText,
                    isToday && calStyles.dayTextToday,
                    status && { color: getStatusColor(status) },
                  ]}
                >
                  {day}
                </Text>
                {status && (
                  <View
                    style={[calStyles.dayDot, { backgroundColor: getStatusColor(status) }]}
                  />
                )}
              </View>
            </View>
          );
        })}
      </View>
      {/* Legend */}
      <View style={calStyles.legend}>
        {[
          { status: 'hadir', label: 'Hadir' },
          { status: 'terlambat', label: 'Terlambat' },
          { status: 'alpha', label: 'Alpha' },
          { status: 'izin', label: 'Izin' },
        ].map(({ status, label }) => (
          <View key={status} style={calStyles.legendItem}>
            <View style={[calStyles.legendDot, { backgroundColor: getStatusColor(status) }]} />
            <Text style={calStyles.legendText}>{label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const calStyles = StyleSheet.create({
  calendar: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.xl,
    padding: Spacing.stackMd,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    marginBottom: Spacing.stackMd,
  },
  dayHeaders: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  dayHeader: {
    flex: 1,
    textAlign: 'center',
    ...Typography.labelSm,
    color: Colors.outline,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleToday: {
    borderWidth: 2,
    borderColor: Colors.primaryContainer,
  },
  dayText: {
    ...Typography.labelSm,
    color: Colors.onSurface,
    fontSize: 13,
  },
  dayTextToday: {
    color: Colors.primaryContainer,
    fontFamily: 'Inter_700Bold',
  },
  dayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    position: 'absolute',
    bottom: 4,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: Spacing.stackMd,
    borderTopWidth: 1,
    borderTopColor: Colors.outlineVariant,
    paddingTop: Spacing.stackSm,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    ...Typography.labelSm,
    color: Colors.onSurfaceVariant,
  },
});

// ─── Attendance Row ───────────────────────────────────────────────────────────
function AttendanceRow({ item }: { item: Attendance }) {
  const statusColor = getStatusColor(item.status);
  return (
    <View style={[styles.row, { borderLeftColor: statusColor }]}>
      <View style={styles.rowLeft}>
        <Text style={styles.rowDate}>
          {formatDate(item.attendance_date, { weekday: 'short', day: 'numeric', month: 'short' })}
        </Text>
        <View style={styles.rowTimes}>
          <View style={styles.rowTimeItem}>
            <Ionicons name="log-in-outline" size={13} color={Colors.statusPresent} />
            <Text style={styles.rowTimeText}>
              {item.scan_in_time ? formatTime(item.scan_in_time) : '---'}
            </Text>
          </View>
          <View style={styles.rowTimeDivider} />
          <View style={styles.rowTimeItem}>
            <Ionicons name="log-out-outline" size={13} color={Colors.statusAbsent} />
            <Text style={styles.rowTimeText}>
              {item.scan_out_time ? formatTime(item.scan_out_time) : '---'}
            </Text>
          </View>
          {item.distance_meters && (
            <>
              <View style={styles.rowTimeDivider} />
              <View style={styles.rowTimeItem}>
                <Ionicons name="location-outline" size={13} color={Colors.outline} />
                <Text style={styles.rowTimeText}>{Math.round(item.distance_meters)}m</Text>
              </View>
            </>
          )}
        </View>
      </View>
      <View style={[styles.statusBadge, { backgroundColor: statusColor + '20' }]}>
        <Text style={[styles.statusBadgeText, { color: statusColor }]}>
          {getStatusLabel(item.status)}
        </Text>
      </View>
    </View>
  );
}

// ─── Main Screen ─────────────────────────────────────────────────────────────
export default function RiwayatScreen() {
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('calendar');
  const [refreshing, setRefreshing] = useState(false);
  const [history, setHistory] = useState<Attendance[]>([]);
  const { getHistory, isLoading } = useAttendance();

  const fetchHistory = useCallback(async (m: number, y: number) => {
    try {
      const data = await getHistory({ month: m, year: y });
      setHistory(data);
    } catch (err) {
      console.error('Failed to fetch history:', err);
    }
  }, [getHistory]);

  useEffect(() => {
    fetchHistory(selectedMonth + 1, selectedYear);
  }, [selectedMonth, selectedYear, fetchHistory]);

  const prevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear(selectedYear - 1);
    } else {
      setSelectedMonth(selectedMonth - 1);
    }
  };

  const nextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear(selectedYear + 1);
    } else {
      setSelectedMonth(selectedMonth + 1);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchHistory(selectedMonth + 1, selectedYear);
    setRefreshing(false);
  }, [selectedMonth, selectedYear, fetchHistory]);

  const filteredHistory = history;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Riwayat Absensi</Text>

        {/* View Mode Toggle */}
        <View style={styles.viewToggle}>
          <TouchableOpacity
            style={[styles.viewToggleBtn, viewMode === 'calendar' && styles.viewToggleBtnActive]}
            onPress={() => setViewMode('calendar')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="calendar-outline"
              size={16}
              color={viewMode === 'calendar' ? Colors.primaryContainer : Colors.outline}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.viewToggleBtn, viewMode === 'list' && styles.viewToggleBtnActive]}
            onPress={() => setViewMode('list')}
            activeOpacity={0.8}
          >
            <Ionicons
              name="list-outline"
              size={16}
              color={viewMode === 'list' ? Colors.primaryContainer : Colors.outline}
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primaryContainer} />
        }
      >
        {/* Month Navigator */}
        <View style={styles.monthNav}>
          <TouchableOpacity onPress={prevMonth} style={styles.monthNavBtn} activeOpacity={0.7}>
            <Ionicons name="chevron-back" size={20} color={Colors.primaryContainer} />
          </TouchableOpacity>
          <Text style={styles.monthTitle}>
            {MONTHS[selectedMonth]} {selectedYear}
          </Text>
          <TouchableOpacity onPress={nextMonth} style={styles.monthNavBtn} activeOpacity={0.7}>
            <Ionicons name="chevron-forward" size={20} color={Colors.primaryContainer} />
          </TouchableOpacity>
        </View>

        {isLoading && !refreshing ? (
          <ActivityIndicator size="large" color={Colors.primaryContainer} style={{ marginVertical: 40 }} />
        ) : (
          <>
            {viewMode === 'calendar' ? (
              <CalendarView
                year={selectedYear}
                month={selectedMonth}
                attendances={filteredHistory}
              />
            ) : null}

            {/* List */}
            <Text style={styles.listTitle}>
              Detail {MONTHS[selectedMonth]} {selectedYear}
            </Text>
            {filteredHistory.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="calendar-outline" size={48} color={Colors.outlineVariant} />
                <Text style={styles.emptyStateTitle}>Tidak Ada Data</Text>
                <Text style={styles.emptyStateText}>Tidak ada rekap absensi untuk bulan ini</Text>
              </View>
            ) : (
              filteredHistory.map((item) => <AttendanceRow key={item.id} item={item} />)
            )}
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
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: BorderRadius.md,
    padding: 2,
  },
  viewToggleBtn: {
    width: 36,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.sm,
  },
  viewToggleBtnActive: {
    backgroundColor: Colors.surfaceContainerLowest,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  scrollContent: {
    padding: Spacing.gutterMobile,
  },
  monthNav: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.stackMd,
  },
  monthNavBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: {
    ...Typography.headlineSm,
    color: Colors.onSurface,
  },
  listTitle: {
    ...Typography.labelMd,
    color: Colors.onSurfaceVariant,
    marginBottom: Spacing.stackSm,
    marginTop: Spacing.stackSm,
  },
  row: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.lg,
    padding: Spacing.stackMd,
    marginBottom: Spacing.stackSm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  rowLeft: { flex: 1 },
  rowDate: {
    ...Typography.labelMd,
    color: Colors.onSurface,
    marginBottom: 4,
  },
  rowTimes: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  rowTimeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  rowTimeText: {
    ...Typography.labelSm,
    color: Colors.onSurfaceVariant,
  },
  rowTimeDivider: {
    width: 1,
    height: 12,
    backgroundColor: Colors.outlineVariant,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    marginLeft: Spacing.stackSm,
  },
  statusBadgeText: {
    ...Typography.labelSm,
    fontSize: 11,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.stackXxl,
  },
  emptyStateTitle: {
    ...Typography.headlineSm,
    color: Colors.onSurfaceVariant,
    marginTop: Spacing.stackSm,
  },
  emptyStateText: {
    ...Typography.bodyMd,
    color: Colors.outline,
    marginTop: 4,
  },
});

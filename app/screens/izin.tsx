import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, BorderRadius, Typography } from '../../constants/theme';
import { formatDate } from '../../services/utils';
import { izinAPI } from '../../services/api';

interface IzinRequestItem {
  id: number;
  jenis: string;
  jenis_label: string;
  tanggal_mulai: string;
  tanggal_selesai: string;
  durasi_hari: number;
  alasan: string;
  bukti: string | null;
  status: 'pending' | 'disetujui' | 'ditolak';
  status_label: string;
  created_at: string;
}

export default function IzinScreen() {
  const router = useRouter();
  const [requests, setRequests] = useState<IzinRequestItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchRequests = async () => {
    try {
      const response = await izinAPI.getAll();
      if (response.data && response.data.success) {
        setRequests(response.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch izin requests:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const onRefresh = () => {
    setIsRefreshing(true);
    fetchRequests();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'disetujui':
        return {
          bg: '#E3FCEF',
          text: '#006644',
          icon: 'checkmark-circle',
        };
      case 'ditolak':
        return {
          bg: '#FFEBE6',
          text: '#BF2600',
          icon: 'close-circle',
        };
      default:
        return {
          bg: '#FFF0B3',
          text: '#172B4D',
          icon: 'time',
        };
    }
  };

  const getJenisBadgeStyle = (jenis: string) => {
    switch (jenis) {
      case 'sakit':
        return { bg: '#FFEBE6', text: '#BF2600' };
      case 'cuti':
        return { bg: '#DEEBFF', text: '#0747A6' };
      default:
        return { bg: '#EAE6FF', text: '#403294' };
    }
  };

  const renderItem = ({ item }: { item: IzinRequestItem }) => {
    const statusStyle = getStatusColor(item.status);
    const jenisStyle = getJenisBadgeStyle(item.jenis);

    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={[styles.jenisBadge, { backgroundColor: jenisStyle.bg }]}>
            <Text style={[styles.jenisText, { color: jenisStyle.text }]}>
              {item.jenis_label}
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
            <Ionicons
              name={statusStyle.icon as any}
              size={14}
              color={statusStyle.text}
              style={{ marginRight: 4 }}
            />
            <Text style={[styles.statusText, { color: statusStyle.text }]}>
              {item.status_label}
            </Text>
          </View>
        </View>

        <View style={styles.cardContent}>
          <View style={styles.dateRow}>
            <Ionicons name="calendar-outline" size={16} color={Colors.outline} />
            <Text style={styles.dateText}>
              {formatDate(new Date(item.tanggal_mulai), { day: 'numeric', month: 'short' })} -{' '}
              {formatDate(new Date(item.tanggal_selesai), { day: 'numeric', month: 'short', year: 'numeric' })}
            </Text>
            <View style={styles.dot} />
            <Text style={styles.durationText}>{item.durasi_hari} Hari</Text>
          </View>

          <Text style={styles.reasonText} numberOfLines={3}>
            {item.alasan}
          </Text>

          {item.bukti && (
            <View style={styles.evidenceRow}>
              <Ionicons name="attach" size={16} color={Colors.primaryContainer} />
              <Text style={styles.evidenceText} numberOfLines={1}>
                Bukti Lampiran Terlampir
              </Text>
            </View>
          )}
        </View>

        <View style={styles.cardFooter}>
          <Text style={styles.timestampText}>
            Diajukan pada: {formatDate(new Date(item.created_at), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.onSurface} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Riwayat Pengajuan Izin</Text>
        <View style={{ width: 40 }} />
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primaryContainer} />
        </View>
      ) : (
        <FlatList
          data={requests}
          keyExtractor={(item) => item.id.toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={onRefresh}
              tintColor={Colors.primaryContainer}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View style={styles.emptyIconContainer}>
                <Ionicons name="document-text-outline" size={48} color={Colors.outline} />
              </View>
              <Text style={styles.emptyTitle}>Belum Ada Pengajuan Izin</Text>
              <Text style={styles.emptySubtitle}>
                Semua pengajuan izin sakit, cuti, atau keperluan mendesak Anda akan muncul di sini.
              </Text>
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => router.push('/screens/izin-create')}
                activeOpacity={0.8}
              >
                <Ionicons name="add" size={20} color="#fff" style={{ marginRight: 4 }} />
                <Text style={styles.emptyButtonText}>Buat Pengajuan</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}

      {/* Floating Action Button */}
      {requests.length > 0 && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => router.push('/screens/izin-create')}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      )}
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
    fontWeight: '700',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    padding: Spacing.gutterMobile,
    paddingBottom: 100,
  },
  card: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.lg,
    padding: Spacing.stackMd,
    marginBottom: Spacing.stackMd,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  jenisBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.sm,
  },
  jenisText: {
    ...Typography.labelSm,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  statusText: {
    ...Typography.labelSm,
    fontWeight: '600',
  },
  cardContent: {
    marginBottom: 12,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  dateText: {
    ...Typography.labelMd,
    color: Colors.onSurface,
    marginLeft: 6,
    fontWeight: '600',
  },
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.outline,
    marginHorizontal: 8,
  },
  durationText: {
    ...Typography.labelMd,
    color: Colors.primaryContainer,
    fontWeight: '700',
  },
  reasonText: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
    lineHeight: 20,
  },
  evidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    backgroundColor: Colors.primaryFixed,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: BorderRadius.sm,
    alignSelf: 'flex-start',
  },
  evidenceText: {
    ...Typography.labelSm,
    color: Colors.primary,
    marginLeft: 4,
  },
  cardFooter: {
    borderTopWidth: 1,
    borderTopColor: Colors.outlineVariant,
    paddingTop: 8,
  },
  timestampText: {
    ...Typography.labelSm,
    color: Colors.outline,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 30,
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    ...Typography.headlineSm,
    color: Colors.onSurface,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  emptySubtitle: {
    ...Typography.bodyMd,
    color: Colors.outline,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  emptyButton: {
    backgroundColor: Colors.primaryContainer,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: BorderRadius.lg,
    shadowColor: Colors.primaryContainer,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  emptyButtonText: {
    ...Typography.labelLg,
    color: '#fff',
    fontWeight: '700',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: Colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primaryContainer,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 6,
  },
});

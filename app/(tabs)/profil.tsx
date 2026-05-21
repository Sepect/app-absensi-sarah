import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../hooks/useAuth';
import { Colors, Spacing, BorderRadius, Typography } from '../../constants/theme';
import { formatDate } from '../../services/utils';

interface InfoRowProps {
  icon: string;
  label: string;
  value: string;
}

function InfoRow({ icon, label, value }: InfoRowProps) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIconContainer}>
        <Ionicons name={icon as any} size={18} color={Colors.primaryContainer} />
      </View>
      <View style={styles.infoContent}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value || '—'}</Text>
      </View>
    </View>
  );
}

export default function ProfilScreen() {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    Alert.alert(
      'Keluar',
      'Apakah Anda yakin ingin keluar dari akun ini?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Keluar',
          style: 'destructive',
          onPress: () => logout(),
        },
      ]
    );
  };

  // Demo user data fallback
  const displayUser = user ?? {
    profile: {
      nama_lengkap: 'Budi Santoso',
      nim_nis: '21234567',
      asal_sekolah_kampus: 'Universitas Indonesia',
      nama_pembimbing: 'Dr. Siti Rahma, M.Kom',
      no_telp: '081234567890',
      kontak_darurat: '08198765432',
      alamat: 'Jl. Margonda Raya No. 45, Depok, Jawa Barat',
      foto_peserta: null,
    }
  };

  const profile = displayUser.profile;

  const joinDate = new Date();
  joinDate.setMonth(joinDate.getMonth() - 2);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profil Saya</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Profile Hero */}
        <View style={styles.profileHero}>
          {/* Avatar */}
          <View style={styles.avatarWrapper}>
            {profile?.foto_peserta ? (
              <Image
                source={{ uri: profile.foto_peserta }}
                style={styles.avatar}
              />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarInitials}>
                  {(profile?.nama_lengkap ?? 'U')
                    .split(' ')
                    .slice(0, 2)
                    .map((n: string) => n[0])
                    .join('')
                    .toUpperCase()}
                </Text>
              </View>
            )}
          </View>

          <Text style={styles.profileName}>{profile?.nama_lengkap ?? 'Peserta'}</Text>
          <Text style={styles.profileNIM}>{profile?.nim_nis ?? '-'}</Text>
          <Text style={styles.profileSchool}>{profile?.asal_sekolah_kampus ?? '-'}</Text>

          {/* Intern Badge */}
          <View style={styles.internBadge}>
            <Ionicons name="briefcase-outline" size={13} color={Colors.primaryContainer} />
            <Text style={styles.internBadgeText}>Peserta Magang Aktif</Text>
          </View>
        </View>

        {/* Magang Info Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="information-circle-outline" size={18} color={Colors.primaryContainer} />
            <Text style={styles.cardTitle}>Informasi Magang</Text>
          </View>
          <InfoRow icon="person-outline" label="Nama Lengkap" value={profile?.nama_lengkap ?? '-'} />
          <View style={styles.divider} />
          <InfoRow icon="card-outline" label="NIM / NIS" value={profile?.nim_nis ?? '-'} />
          <View style={styles.divider} />
          <InfoRow icon="school-outline" label="Asal Instansi" value={profile?.asal_sekolah_kampus ?? '-'} />
          <View style={styles.divider} />
          <InfoRow icon="people-outline" label="Nama Pembimbing" value={profile?.nama_pembimbing ?? '-'} />
          <View style={styles.divider} />
          <InfoRow
            icon="calendar-outline"
            label="Mulai Magang"
            value={formatDate(joinDate, { day: 'numeric', month: 'long', year: 'numeric' })}
          />
        </View>

        {/* Contact Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="call-outline" size={18} color={Colors.primaryContainer} />
            <Text style={styles.cardTitle}>Kontak</Text>
          </View>
          <InfoRow icon="phone-portrait-outline" label="No. Telepon" value={profile?.no_telp ?? '-'} />
          <View style={styles.divider} />
          <InfoRow icon="alert-circle-outline" label="Kontak Darurat" value={profile?.kontak_darurat ?? '-'} />
          <View style={styles.divider} />
          <InfoRow icon="home-outline" label="Alamat" value={profile?.alamat ?? '-'} />
        </View>

        {/* App Info Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="settings-outline" size={18} color={Colors.primaryContainer} />
            <Text style={styles.cardTitle}>Aplikasi</Text>
          </View>
          <View style={styles.appInfoRow}>
            <Text style={styles.appInfoLabel}>Versi Aplikasi</Text>
            <Text style={styles.appInfoValue}>1.0.0</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.appInfoRow}>
            <Text style={styles.appInfoLabel}>Sistem Validasi</Text>
            <Text style={styles.appInfoValue}>Haversine + QR Code</Text>
          </View>
          <View style={styles.divider} />
          <View style={styles.appInfoRow}>
            <Text style={styles.appInfoLabel}>Backend</Text>
            <Text style={styles.appInfoValue}>Laravel API</Text>
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.85}>
          <Ionicons name="log-out-outline" size={20} color={Colors.error} />
          <Text style={styles.logoutButtonText}>Keluar dari Akun</Text>
        </TouchableOpacity>

        <Text style={styles.versionNote}>Attendance Pro © 2025 — Sistem Absensi Magang</Text>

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
    paddingVertical: Spacing.stackMd,
    backgroundColor: Colors.surfaceContainerLowest,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
  },
  headerTitle: {
    ...Typography.headlineMd,
    color: Colors.onSurface,
  },
  scrollContent: {
    padding: Spacing.gutterMobile,
  },

  // Profile Hero
  profileHero: {
    alignItems: 'center',
    paddingVertical: Spacing.stackLg,
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.xl,
    marginBottom: Spacing.stackMd,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  avatarWrapper: {
    marginBottom: Spacing.stackMd,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    borderColor: Colors.primaryFixed,
  },
  avatarPlaceholder: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.primaryFixed,
  },
  avatarInitials: {
    ...Typography.headlineLgMobile,
    color: '#ffffff',
  },
  profileName: {
    ...Typography.headlineMd,
    color: Colors.onSurface,
    textAlign: 'center',
    marginBottom: 4,
  },
  profileNIM: {
    ...Typography.labelMd,
    color: Colors.primaryContainer,
    marginBottom: 4,
  },
  profileSchool: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    marginBottom: Spacing.stackSm,
  },
  internBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primaryFixed,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: BorderRadius.full,
  },
  internBadgeText: {
    ...Typography.labelSm,
    color: Colors.primaryContainer,
  },

  // Card
  card: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.xl,
    padding: Spacing.stackMd,
    marginBottom: Spacing.stackMd,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: Spacing.stackMd,
    paddingBottom: Spacing.stackSm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
  },
  cardTitle: {
    ...Typography.headlineSm,
    color: Colors.onSurface,
    fontSize: 16,
  },

  // Info Row
  infoRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: Spacing.stackSm,
  },
  infoIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.stackSm,
    marginTop: 2,
  },
  infoContent: { flex: 1 },
  infoLabel: {
    ...Typography.labelSm,
    color: Colors.onSurfaceVariant,
    marginBottom: 2,
  },
  infoValue: {
    ...Typography.bodyMd,
    color: Colors.onSurface,
    fontSize: 14,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.surfaceContainerHigh,
    marginLeft: 40,
  },

  // App Info
  appInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.stackSm + 2,
  },
  appInfoLabel: {
    ...Typography.bodyMd,
    color: Colors.onSurface,
    fontSize: 14,
  },
  appInfoValue: {
    ...Typography.labelMd,
    color: Colors.onSurfaceVariant,
  },

  // Logout
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.errorContainer,
    borderRadius: BorderRadius.lg,
    height: 52,
    marginBottom: Spacing.stackMd,
    borderWidth: 1,
    borderColor: Colors.error + '30',
  },
  logoutButtonText: {
    ...Typography.labelLg,
    color: Colors.error,
  },
  versionNote: {
    ...Typography.labelSm,
    color: Colors.outline,
    textAlign: 'center',
    marginBottom: Spacing.stackSm,
  },
});

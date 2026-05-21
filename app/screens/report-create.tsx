import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, BorderRadius, Typography } from '../../constants/theme';
import { formatDate } from '../../services/utils';
import { useAuth } from '../../hooks/useAuth';
import { useReports } from '../../hooks/useReports';

export default function ReportCreateScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { createReport, isLoading } = useReports();
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  const [description, setDescription] = useState('');
  const maxChars = 1000;

  const handleSubmit = async () => {
    if (!description.trim()) {
      Alert.alert('Peringatan', 'Deskripsi laporan tidak boleh kosong.');
      return;
    }
    if (description.trim().length < 20) {
      Alert.alert('Peringatan', 'Deskripsi laporan terlalu singkat. Minimal 20 karakter.');
      return;
    }

    const result = await createReport({
      report_date: todayStr,
      description: description.trim(),
    });

    if (result.success) {
      Alert.alert('Berhasil!', 'Laporan harian berhasil dikirim.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } else {
      Alert.alert('Gagal', result.message);
    }
  };

  const charCount = description.length;
  const charPercentage = charCount / maxChars;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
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
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle}>Laporan Harian</Text>
          <Text style={styles.headerDate}>
            {formatDate(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.submitHeaderBtn, (!description.trim() || isLoading) && styles.submitHeaderBtnDisabled]}
          onPress={handleSubmit}
          disabled={!description.trim() || isLoading}
          activeOpacity={0.8}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.submitHeaderBtnText}>Kirim</Text>
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={0}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Info Banner */}
          <View style={styles.infoBanner}>
            <Ionicons name="information-circle-outline" size={18} color={Colors.primaryContainer} />
            <Text style={styles.infoBannerText}>
              Isi laporan dengan kegiatan yang Anda lakukan hari ini selama jam magang. Laporan ini akan ditinjau oleh pembimbing.
            </Text>
          </View>

          {/* Intern Info */}
          <View style={styles.internInfo}>
            <View style={styles.internAvatar}>
              <Text style={styles.internAvatarText}>
                {(user?.profile?.nama_lengkap ?? 'B')
                  .split(' ')
                  .slice(0, 2)
                  .map((n: string) => n[0])
                  .join('')
                  .toUpperCase()}
              </Text>
            </View>
            <View>
              <Text style={styles.internName}>{user?.profile?.nama_lengkap ?? 'Peserta Magang'}</Text>
              <Text style={styles.internNIM}>{user?.profile?.nim_nis ?? '—'}</Text>
            </View>
          </View>

          {/* Description Field */}
          <View style={styles.fieldSection}>
            <Text style={styles.fieldLabel}>Deskripsi Kegiatan Hari Ini *</Text>
            <Text style={styles.fieldHint}>
              Ceritakan aktivitas magang Anda secara detail (minimal 20 karakter)
            </Text>
            <View style={[styles.textAreaWrapper, description.length > 0 && styles.textAreaWrapperFocused]}>
              <TextInput
                style={styles.textArea}
                placeholder="Contoh: Hari ini saya mengerjakan fitur otentikasi pengguna pada aplikasi mobile, melakukan debugging pada komponen kamera, serta menghadiri meeting mingguan tim untuk review progress sprint..."
                placeholderTextColor={Colors.outline}
                value={description}
                onChangeText={(t) => t.length <= maxChars && setDescription(t)}
                multiline
                textAlignVertical="top"
                maxLength={maxChars}
                returnKeyType="default"
              />
            </View>

            {/* Character count */}
            <View style={styles.charCountRow}>
              <View style={styles.charProgressBg}>
                <View
                  style={[
                    styles.charProgressFill,
                    {
                      width: `${Math.min(charPercentage * 100, 100)}%` as any,
                      backgroundColor: charPercentage > 0.9 ? Colors.statusAbsent : Colors.primaryContainer,
                    },
                  ]}
                />
              </View>
              <Text style={[styles.charCountText, charPercentage > 0.9 && { color: Colors.statusAbsent }]}>
                {charCount}/{maxChars}
              </Text>
            </View>
          </View>

          {/* Writing Prompts */}
          <View style={styles.promptsSection}>
            <Text style={styles.promptsTitle}>💡 Panduan Penulisan</Text>
            {[
              'Kegiatan utama yang dikerjakan',
              'Tools atau teknologi yang digunakan',
              'Kendala yang ditemui dan solusinya',
              'Rencana untuk hari berikutnya',
            ].map((prompt, i) => (
              <TouchableOpacity
                key={i}
                style={styles.promptItem}
                onPress={() => {
                  if (!description.endsWith('\n') && description.length > 0) {
                    setDescription(description + '\n• ' + prompt + ': ');
                  } else {
                    setDescription(description + '• ' + prompt + ': ');
                  }
                }}
                activeOpacity={0.7}
              >
                <Ionicons name="add-circle-outline" size={16} color={Colors.primaryContainer} />
                <Text style={styles.promptText}>{prompt}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, (!description.trim() || isLoading) && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={!description.trim() || isLoading}
            activeOpacity={0.85}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Ionicons name="send" size={18} color="#fff" style={{ marginRight: 8 }} />
                <Text style={styles.submitButtonText}>Kirim Laporan</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={{ height: 32 }} />
        </ScrollView>
      </KeyboardAvoidingView>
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
  headerCenter: {
    flex: 1,
    marginHorizontal: Spacing.stackSm,
  },
  headerTitle: {
    ...Typography.headlineSm,
    color: Colors.onSurface,
    fontSize: 16,
  },
  headerDate: {
    ...Typography.labelSm,
    color: Colors.outline,
    marginTop: 1,
  },
  submitHeaderBtn: {
    backgroundColor: Colors.primaryContainer,
    borderRadius: BorderRadius.md,
    paddingHorizontal: 16,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitHeaderBtnDisabled: {
    backgroundColor: Colors.surfaceContainerHighest,
  },
  submitHeaderBtnText: {
    ...Typography.labelMd,
    color: '#fff',
  },
  scrollContent: {
    padding: Spacing.gutterMobile,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Colors.primaryFixed,
    borderRadius: BorderRadius.lg,
    padding: Spacing.stackMd,
    marginBottom: Spacing.stackMd,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  infoBannerText: {
    ...Typography.bodyMd,
    color: Colors.primary,
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  internInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.stackSm,
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.lg,
    padding: Spacing.stackMd,
    marginBottom: Spacing.stackMd,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  internAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  internAvatarText: {
    ...Typography.labelMd,
    color: '#fff',
    fontSize: 14,
  },
  internName: {
    ...Typography.labelMd,
    color: Colors.onSurface,
  },
  internNIM: {
    ...Typography.labelSm,
    color: Colors.outline,
  },
  fieldSection: {
    marginBottom: Spacing.stackMd,
  },
  fieldLabel: {
    ...Typography.labelMd,
    color: Colors.onSurface,
    marginBottom: 4,
  },
  fieldHint: {
    ...Typography.labelSm,
    color: Colors.outline,
    marginBottom: Spacing.stackSm,
  },
  textAreaWrapper: {
    borderWidth: 1.5,
    borderColor: Colors.outlineVariant,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.surfaceContainerLowest,
    padding: Spacing.stackMd,
  },
  textAreaWrapperFocused: {
    borderColor: Colors.primaryContainer,
  },
  textArea: {
    ...Typography.bodyMd,
    color: Colors.onSurface,
    minHeight: 200,
    fontSize: 14,
    lineHeight: 22,
  },
  charCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  charProgressBg: {
    flex: 1,
    height: 4,
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: 2,
    overflow: 'hidden',
  },
  charProgressFill: {
    height: '100%',
    borderRadius: 2,
  },
  charCountText: {
    ...Typography.labelSm,
    color: Colors.outline,
    minWidth: 50,
    textAlign: 'right',
  },
  promptsSection: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.lg,
    padding: Spacing.stackMd,
    marginBottom: Spacing.stackMd,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  promptsTitle: {
    ...Typography.labelMd,
    color: Colors.onSurface,
    marginBottom: Spacing.stackSm,
  },
  promptItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 7,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceContainerHigh,
  },
  promptText: {
    ...Typography.bodyMd,
    color: Colors.onSurfaceVariant,
    fontSize: 13,
    flex: 1,
  },
  submitButton: {
    backgroundColor: Colors.primaryContainer,
    borderRadius: BorderRadius.lg,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.stackSm,
    shadowColor: Colors.primaryContainer,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
  },
  submitButtonDisabled: {
    backgroundColor: Colors.surfaceContainerHighest,
    shadowOpacity: 0,
    elevation: 0,
  },
  submitButtonText: {
    ...Typography.labelLg,
    color: '#fff',
  },
});

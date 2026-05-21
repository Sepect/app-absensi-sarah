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
  Modal,
  FlatList,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, BorderRadius, Typography } from '../../constants/theme';
import { formatDate } from '../../services/utils';
import { izinAPI } from '../../services/api';

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const DAYS_OF_WEEK = ['M', 'S', 'S', 'R', 'K', 'J', 'S'];

export default function IzinCreateScreen() {
  const router = useRouter();
  const [jenis, setJenis] = useState<'sakit' | 'cuti' | 'urgent'>('sakit');
  const [startDate, setStartDate] = useState(new Date());
  const [endDate, setEndDate] = useState(new Date());
  const [reason, setReason] = useState('');
  const [evidenceName, setEvidenceName] = useState<string | null>(null);
  
  // Custom Calendar Modal State
  const [calendarTarget, setCalendarTarget] = useState<'start' | 'end' | null>(null);
  const [calendarMonth, setCalendarMonth] = useState(new Date().getMonth());
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<Date | null>(null);

  // Evidence Modal State
  const [showEvidenceModal, setShowEvidenceModal] = useState(false);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const maxChars = 1000;

  // Open Calendar Picker
  const openCalendar = (target: 'start' | 'end') => {
    const activeDate = target === 'start' ? startDate : endDate;
    setCalendarTarget(target);
    setCalendarMonth(activeDate.getMonth());
    setCalendarYear(activeDate.getFullYear());
    setSelectedCalendarDate(activeDate);
  };

  // Close Calendar Picker
  const closeCalendar = () => {
    setCalendarTarget(null);
  };

  // Select Date in Calendar
  const handleSelectCalendarDate = (day: number) => {
    const newDate = new Date(calendarYear, calendarMonth, day, 12, 0, 0);
    setSelectedCalendarDate(newDate);
  };

  // Confirm Calendar Date Selection
  const confirmCalendarDate = () => {
    if (!selectedCalendarDate) return;
    
    if (calendarTarget === 'start') {
      setStartDate(selectedCalendarDate);
      if (endDate < selectedCalendarDate) {
        setEndDate(selectedCalendarDate);
      }
    } else if (calendarTarget === 'end') {
      if (selectedCalendarDate < startDate) {
        Alert.alert('Peringatan', 'Tanggal selesai tidak boleh sebelum tanggal mulai.');
        return;
      }
      setEndDate(selectedCalendarDate);
    }
    closeCalendar();
  };

  // Navigate Calendar Month
  const handlePrevMonth = () => {
    if (calendarMonth === 0) {
      setCalendarMonth(11);
      setCalendarYear(calendarYear - 1);
    } else {
      setCalendarMonth(calendarMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (calendarMonth === 11) {
      setCalendarMonth(0);
      setCalendarYear(calendarYear + 1);
    } else {
      setCalendarMonth(calendarMonth + 1);
    }
  };

  // Render Calendar Grid
  const renderCalendarGrid = () => {
    const daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
    const firstDayIndex = new Date(calendarYear, calendarMonth, 1).getDay();
    
    const cells: { id: string; day: number | null; isToday: boolean; isSelected: boolean; isDisabled: boolean }[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Empty cells before the first day of the month
    for (let i = 0; i < firstDayIndex; i++) {
      cells.push({ id: `empty-${i}`, day: null, isToday: false, isSelected: false, isDisabled: true });
    }

    // Days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      const cellDate = new Date(calendarYear, calendarMonth, day, 0, 0, 0);
      const isToday = cellDate.getTime() === today.getTime();
      const isSelected = selectedCalendarDate 
        ? cellDate.getDate() === selectedCalendarDate.getDate() && 
          cellDate.getMonth() === selectedCalendarDate.getMonth() && 
          cellDate.getFullYear() === selectedCalendarDate.getFullYear()
        : false;

      // Disallow past dates for start date, or dates before start date for end date
      let isDisabled = false;
      if (calendarTarget === 'start') {
        isDisabled = cellDate < today;
      } else if (calendarTarget === 'end') {
        const compareStart = new Date(startDate);
        compareStart.setHours(0, 0, 0, 0);
        isDisabled = cellDate < compareStart;
      }

      cells.push({
        id: `day-${day}`,
        day,
        isToday,
        isSelected,
        isDisabled,
      });
    }

    return (
      <View style={styles.calendarGrid}>
        {/* Days of week header */}
        <View style={styles.calendarWeekdays}>
          {DAYS_OF_WEEK.map((d, index) => (
            <Text key={index} style={styles.weekdayText}>{d}</Text>
          ))}
        </View>
        
        {/* Days grid */}
        <View style={styles.calendarDaysContainer}>
          {cells.map((cell) => {
            if (cell.day === null) {
              return <View key={cell.id} style={styles.calendarCellEmpty} />;
            }

            return (
              <TouchableOpacity
                key={cell.id}
                style={[
                  styles.calendarCell,
                  cell.isToday && styles.calendarCellToday,
                  cell.isSelected && styles.calendarCellSelected,
                  cell.isDisabled && styles.calendarCellDisabled,
                ]}
                disabled={cell.isDisabled}
                onPress={() => handleSelectCalendarDate(cell.day!)}
              >
                <Text
                  style={[
                    styles.calendarCellText,
                    cell.isSelected && styles.calendarCellTextSelected,
                    cell.isDisabled && styles.calendarCellTextDisabled,
                  ]}
                >
                  {cell.day}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  const handleSelectEvidenceMock = (type: string) => {
    const randomNum = Math.floor(Math.random() * 900) + 100;
    if (type === 'dokter') {
      setEvidenceName(`surat_keterangan_dokter_sakit_${randomNum}.pdf`);
    } else if (type === 'izin') {
      setEvidenceName(`surat_izin_keperluan_mendesak_${randomNum}.pdf`);
    } else {
      setEvidenceName(`dokumen_bukti_pendukung_${randomNum}.png`);
    }
    setShowEvidenceModal(false);
  };

  const handleRemoveEvidence = () => {
    setEvidenceName(null);
  };

  const handleSubmit = async () => {
    if (!reason.trim()) {
      Alert.alert('Peringatan', 'Alasan izin tidak boleh kosong.');
      return;
    }
    if (reason.trim().length < 10) {
      Alert.alert('Peringatan', 'Alasan izin terlalu pendek. Minimal 10 karakter.');
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        type: jenis,
        start_date: startDate.toISOString().split('T')[0],
        end_date: endDate.toISOString().split('T')[0],
        reason: reason.trim(),
        bukti: evidenceName || undefined,
      };

      const response = await izinAPI.create(payload);

      if (response.data && response.data.success) {
        Alert.alert('Berhasil!', 'Pengajuan izin berhasil dikirim.', [
          { text: 'OK', onPress: () => router.back() },
        ]);
      } else {
        Alert.alert('Gagal', response.data?.message || 'Gagal mengajukan izin.');
      }
    } catch (error: any) {
      console.error('Failed to submit izin request:', error);
      const errMsg = error.response?.data?.message || 'Koneksi ke server terputus.';
      Alert.alert('Gagal Mengajukan', errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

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
        <Text style={styles.headerTitle}>Buat Pengajuan Izin</Text>
        <View style={{ width: 40 }} />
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
          {/* Info Card */}
          <View style={styles.infoBanner}>
            <Ionicons name="information-circle-outline" size={18} color={Colors.primaryContainer} />
            <Text style={styles.infoBannerText}>
              Pengajuan izin yang disetujui akan otomatis mencatat kehadiran Anda sebagai "Izin" pada tanggal tersebut.
            </Text>
          </View>

          {/* Type Selection */}
          <View style={styles.fieldSection}>
            <Text style={styles.fieldLabel}>Pilih Jenis Izin *</Text>
            <View style={styles.jenisContainer}>
              <TouchableOpacity
                style={[
                  styles.jenisCard,
                  jenis === 'sakit' && styles.jenisCardSelectedSakit,
                ]}
                onPress={() => setJenis('sakit')}
                activeOpacity={0.8}
              >
                <View style={[styles.iconWrapper, { backgroundColor: '#FFEBE6' }]}>
                  <Ionicons name="medkit" size={22} color="#BF2600" />
                </View>
                <Text style={[styles.jenisLabelText, jenis === 'sakit' && styles.jenisLabelTextSelected]}>
                  Sakit
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.jenisCard,
                  jenis === 'cuti' && styles.jenisCardSelectedCuti,
                ]}
                onPress={() => setJenis('cuti')}
                activeOpacity={0.8}
              >
                <View style={[styles.iconWrapper, { backgroundColor: '#DEEBFF' }]}>
                  <Ionicons name="calendar" size={22} color="#0747A6" />
                </View>
                <Text style={[styles.jenisLabelText, jenis === 'cuti' && styles.jenisLabelTextSelected]}>
                  Cuti
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.jenisCard,
                  jenis === 'urgent' && styles.jenisCardSelectedUrgent,
                ]}
                onPress={() => setJenis('urgent')}
                activeOpacity={0.8}
              >
                <View style={[styles.iconWrapper, { backgroundColor: '#EAE6FF' }]}>
                  <Ionicons name="alert-circle" size={22} color="#403294" />
                </View>
                <Text style={[styles.jenisLabelText, jenis === 'urgent' && styles.jenisLabelTextSelected]}>
                  Penting
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Custom Date Selection */}
          <View style={styles.fieldSection}>
            <Text style={styles.fieldLabel}>Pilih Tanggal Izin *</Text>
            <View style={styles.datePickerContainer}>
              <View style={styles.datePickerCol}>
                <Text style={styles.datePickerSubLabel}>Tanggal Mulai</Text>
                <TouchableOpacity
                  style={styles.dateButton}
                  onPress={() => openCalendar('start')}
                  activeOpacity={0.7}
                >
                  <Ionicons name="calendar-outline" size={18} color={Colors.primaryContainer} />
                  <Text style={styles.dateButtonText}>
                    {formatDate(startDate, { day: 'numeric', month: 'short', year: 'numeric' })}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.datePickerCol}>
                <Text style={styles.datePickerSubLabel}>Tanggal Selesai</Text>
                <TouchableOpacity
                  style={styles.dateButton}
                  onPress={() => openCalendar('end')}
                  activeOpacity={0.7}
                >
                  <Ionicons name="calendar-outline" size={18} color={Colors.primaryContainer} />
                  <Text style={styles.dateButtonText}>
                    {formatDate(endDate, { day: 'numeric', month: 'short', year: 'numeric' })}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Reason Field */}
          <View style={styles.fieldSection}>
            <Text style={styles.fieldLabel}>Alasan / Keterangan Izin *</Text>
            <Text style={styles.fieldHint}>
              Jelaskan alasan pengajuan izin Anda secara detail (minimal 10 karakter)
            </Text>
            <View style={[styles.textAreaWrapper, reason.length > 0 && styles.textAreaWrapperFocused]}>
              <TextInput
                style={styles.textArea}
                placeholder="Tuliskan detail alasan pengajuan izin Anda..."
                placeholderTextColor={Colors.outline}
                value={reason}
                onChangeText={(t) => t.length <= maxChars && setReason(t)}
                multiline
                textAlignVertical="top"
                maxLength={maxChars}
                returnKeyType="default"
              />
            </View>
            <View style={styles.charCountRow}>
              <Text style={styles.charCountText}>
                {reason.length}/{maxChars} karakter
              </Text>
            </View>
          </View>

          {/* Evidence/Image Upload */}
          <View style={styles.fieldSection}>
            <Text style={styles.fieldLabel}>Lampirkan Bukti (Opsional)</Text>
            <Text style={styles.fieldHint}>
              Upload foto surat dokter, surat tugas, atau bukti pendukung lainnya
            </Text>
            
            {evidenceName ? (
              <View style={styles.evidenceFileRow}>
                <Ionicons name="document-attach" size={24} color={Colors.primaryContainer} />
                <View style={styles.evidenceFileInfo}>
                  <Text style={styles.evidenceFileName} numberOfLines={1}>{evidenceName}</Text>
                  <Text style={styles.evidenceFileSize}>PDF / Image Document (Simulasi)</Text>
                </View>
                <TouchableOpacity
                  style={styles.removeEvidenceBtn}
                  onPress={handleRemoveEvidence}
                  activeOpacity={0.8}
                >
                  <Ionicons name="close" size={20} color={Colors.outline} />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.uploadCard}
                onPress={() => setShowEvidenceModal(true)}
                activeOpacity={0.7}
              >
                <Ionicons name="cloud-upload-outline" size={32} color={Colors.outline} />
                <Text style={styles.uploadTitle}>Simulasikan Upload Bukti</Text>
                <Text style={styles.uploadSubtitle}>Pilih jenis surat keterangan yang valid</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={[styles.submitButton, (!reason.trim() || isSubmitting) && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={!reason.trim() || isSubmitting}
            activeOpacity={0.85}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Ionicons name="send" size={18} color="#fff" style={{ marginRight: 8 }} />
                <Text style={styles.submitButtonText}>Kirim Pengajuan Izin</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* CUSTOM CALENDAR MODAL */}
      <Modal
        visible={calendarTarget !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={closeCalendar}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.calendarCard}>
            <View style={styles.calendarHeader}>
              <TouchableOpacity style={styles.calendarArrowBtn} onPress={handlePrevMonth}>
                <Ionicons name="chevron-back" size={22} color={Colors.onSurface} />
              </TouchableOpacity>
              <Text style={styles.calendarMonthYear}>
                {MONTH_NAMES[calendarMonth]} {calendarYear}
              </Text>
              <TouchableOpacity style={styles.calendarArrowBtn} onPress={handleNextMonth}>
                <Ionicons name="chevron-forward" size={22} color={Colors.onSurface} />
              </TouchableOpacity>
            </View>

            {renderCalendarGrid()}

            <View style={styles.calendarFooter}>
              <TouchableOpacity style={styles.calendarCancelBtn} onPress={closeCalendar}>
                <Text style={styles.calendarCancelText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.calendarConfirmBtn} onPress={confirmCalendarDate}>
                <Text style={styles.calendarConfirmText}>Pilih</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* MOCK EVIDENCE MODAL */}
      <Modal
        visible={showEvidenceModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowEvidenceModal(false)}
      >
        <View style={styles.modalOverlayBottom}>
          <View style={styles.evidenceSelectCard}>
            <View style={styles.evidenceSelectHeader}>
              <Text style={styles.evidenceSelectTitle}>Pilih Lampiran Bukti</Text>
              <TouchableOpacity onPress={() => setShowEvidenceModal(false)}>
                <Ionicons name="close" size={24} color={Colors.onSurface} />
              </TouchableOpacity>
            </View>
            
            <TouchableOpacity
              style={styles.evidenceSelectItem}
              onPress={() => handleSelectEvidenceMock('dokter')}
            >
              <View style={[styles.evidenceIconBg, { backgroundColor: '#FFEBE6' }]}>
                <Ionicons name="medkit" size={20} color="#BF2600" />
              </View>
              <View style={styles.evidenceItemContent}>
                <Text style={styles.evidenceItemTitle}>Surat Keterangan Dokter</Text>
                <Text style={styles.evidenceItemDesc}>Format PDF simulasi untuk permohonan sakit</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.evidenceSelectItem}
              onPress={() => handleSelectEvidenceMock('izin')}
            >
              <View style={[styles.evidenceIconBg, { backgroundColor: '#DEEBFF' }]}>
                <Ionicons name="document-text" size={20} color="#0747A6" />
              </View>
              <View style={styles.evidenceItemContent}>
                <Text style={styles.evidenceItemTitle}>Surat Permohonan Izin / Tugas</Text>
                <Text style={styles.evidenceItemDesc}>Format PDF simulasi untuk urusan penting</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.evidenceSelectItem}
              onPress={() => handleSelectEvidenceMock('lainnya')}
            >
              <View style={[styles.evidenceIconBg, { backgroundColor: '#EAE6FF' }]}>
                <Ionicons name="images" size={20} color="#403294" />
              </View>
              <View style={styles.evidenceItemContent}>
                <Text style={styles.evidenceItemTitle}>Foto / Bukti Pendukung Lainnya</Text>
                <Text style={styles.evidenceItemDesc}>Format gambar PNG simulasi</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  scrollContent: {
    padding: Spacing.gutterMobile,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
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
  fieldSection: {
    marginBottom: Spacing.stackLg,
  },
  fieldLabel: {
    ...Typography.labelMd,
    color: Colors.onSurface,
    marginBottom: 6,
    fontWeight: '700',
  },
  fieldHint: {
    ...Typography.labelSm,
    color: Colors.outline,
    marginBottom: Spacing.stackSm,
  },
  jenisContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  jenisCard: {
    flex: 1,
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1.5,
    borderColor: Colors.outlineVariant,
    borderRadius: BorderRadius.lg,
    paddingVertical: 14,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  jenisCardSelectedSakit: {
    borderColor: '#BF2600',
    backgroundColor: '#FFEBE6',
  },
  jenisCardSelectedCuti: {
    borderColor: '#0747A6',
    backgroundColor: '#DEEBFF',
  },
  jenisCardSelectedUrgent: {
    borderColor: '#403294',
    backgroundColor: '#EAE6FF',
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  jenisLabelText: {
    ...Typography.labelSm,
    color: Colors.onSurfaceVariant,
    fontWeight: '600',
  },
  jenisLabelTextSelected: {
    color: Colors.onSurface,
    fontWeight: '700',
  },
  datePickerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  datePickerCol: {
    flex: 1,
  },
  datePickerSubLabel: {
    ...Typography.labelSm,
    color: Colors.onSurfaceVariant,
    marginBottom: 6,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1.5,
    borderColor: Colors.outlineVariant,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: 12,
  },
  dateButtonText: {
    ...Typography.bodyMd,
    color: Colors.onSurface,
    marginLeft: 8,
    fontWeight: '600',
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
    minHeight: 120,
    fontSize: 14,
    lineHeight: 22,
  },
  charCountRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 4,
  },
  charCountText: {
    ...Typography.labelSm,
    color: Colors.outline,
  },
  uploadCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: Colors.outline,
    borderRadius: BorderRadius.lg,
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadTitle: {
    ...Typography.labelMd,
    color: Colors.onSurface,
    marginTop: 8,
    fontWeight: '600',
  },
  uploadSubtitle: {
    ...Typography.labelSm,
    color: Colors.outline,
    marginTop: 2,
  },
  evidenceFileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLowest,
    borderWidth: 1.5,
    borderColor: Colors.outlineVariant,
    borderRadius: BorderRadius.lg,
    padding: 12,
  },
  evidenceFileInfo: {
    flex: 1,
    marginLeft: 12,
  },
  evidenceFileName: {
    ...Typography.labelMd,
    color: Colors.onSurface,
    fontWeight: '600',
  },
  evidenceFileSize: {
    ...Typography.labelSm,
    color: Colors.outline,
    marginTop: 2,
  },
  removeEvidenceBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButton: {
    backgroundColor: Colors.primaryContainer,
    borderRadius: BorderRadius.lg,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primaryContainer,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 4,
    marginTop: Spacing.stackSm,
  },
  submitButtonDisabled: {
    backgroundColor: Colors.surfaceContainerHighest,
    shadowOpacity: 0,
    elevation: 0,
  },
  submitButtonText: {
    ...Typography.labelLg,
    color: '#fff',
    fontWeight: '700',
  },

  // Calendar Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  calendarCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: BorderRadius.xl,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 4,
  },
  calendarArrowBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.surfaceContainerHigh,
  },
  calendarMonthYear: {
    ...Typography.headlineSm,
    fontSize: 16,
    color: Colors.onSurface,
    fontWeight: '700',
  },
  calendarGrid: {
    width: '100%',
  },
  calendarWeekdays: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outlineVariant,
    paddingBottom: 6,
  },
  weekdayText: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    ...Typography.labelSm,
    color: Colors.outline,
    fontWeight: '700',
  },
  calendarDaysContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  calendarCellEmpty: {
    width: `${100 / 7}%`,
    height: 40,
  },
  calendarCell: {
    width: `${100 / 7}%`,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.full,
    marginBottom: 4,
  },
  calendarCellToday: {
    borderWidth: 1.5,
    borderColor: Colors.primaryContainer,
  },
  calendarCellSelected: {
    backgroundColor: Colors.primaryContainer,
  },
  calendarCellDisabled: {
    opacity: 0.25,
  },
  calendarCellText: {
    ...Typography.bodyMd,
    fontSize: 14,
    color: Colors.onSurface,
  },
  calendarCellTextSelected: {
    color: '#fff',
    fontWeight: '700',
  },
  calendarCellTextDisabled: {
    color: Colors.outline,
  },
  calendarFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
    borderTopWidth: 1,
    borderTopColor: Colors.outlineVariant,
    paddingTop: 12,
  },
  calendarCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: BorderRadius.md,
  },
  calendarCancelText: {
    ...Typography.labelMd,
    color: Colors.outline,
  },
  calendarConfirmBtn: {
    backgroundColor: Colors.primaryContainer,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: BorderRadius.md,
  },
  calendarConfirmText: {
    ...Typography.labelMd,
    color: '#fff',
    fontWeight: '700',
  },

  // Evidence Bottom Sheet Styles
  modalOverlayBottom: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  evidenceSelectCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: 20,
    paddingBottom: 40,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 8,
  },
  evidenceSelectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  evidenceSelectTitle: {
    ...Typography.headlineSm,
    fontSize: 18,
    color: Colors.onSurface,
    fontWeight: '700',
  },
  evidenceSelectItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.surfaceContainerLow,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.outlineVariant,
  },
  evidenceIconBg: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  evidenceItemContent: {
    flex: 1,
  },
  evidenceItemTitle: {
    ...Typography.labelMd,
    color: Colors.onSurface,
    fontWeight: '700',
  },
  evidenceItemDesc: {
    ...Typography.labelSm,
    color: Colors.outline,
    marginTop: 2,
  },
});

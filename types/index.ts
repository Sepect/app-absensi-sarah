export interface User {
  id: number;
  nim_nis: string;
  nama_lengkap: string;
  asal_sekolah_kampus: string;
  no_telp: string;
  nama_pembimbing: string;
  alamat: string;
  foto_peserta: string | null;
  kontak_darurat: string;
  token?: string;
}

export type AttendanceStatus = 'hadir' | 'terlambat' | 'alpha' | 'izin';

export interface Attendance {
  id: number;
  intern_id: number;
  attendance_date: string; // ISO date string
  scan_in_time: string | null;
  scan_out_time: string | null;
  distance_meters: number | null;
  status: AttendanceStatus;
  qr_validated_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface DailyReport {
  id: number;
  intern_id: number;
  report_date: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface OfficeSettings {
  id: number;
  nama_instansi: string;
  latitude: number;
  longitude: number;
  radius_meters: number;
  waktu_masuk: string; // HH:mm
  waktu_pulang: string; // HH:mm
}

export interface ScanResult {
  success: boolean;
  message: string;
  data?: Attendance;
}

export interface AttendanceSummary {
  hadir: number;
  terlambat: number;
  alpha: number;
  izin: number;
  total_hari_kerja: number;
}

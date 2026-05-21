import { useState, useCallback } from 'react';
import { attendanceAPI } from '../services/api';
import { Attendance, ScanResult } from '../types';

interface UseAttendanceReturn {
  scanAttendance: (payload: {
    qr_data: string;
    qr_timestamp: string;
    lat: number;
    long: number;
    intern_id: number;
    scan_type: 'in' | 'out';
  }) => Promise<ScanResult>;
  getHistory: (params?: { month?: number; year?: number }) => Promise<Attendance[]>;
  getSummary: () => Promise<{
    hadir: number;
    terlambat: number;
    alpha: number;
    izin: number;
    total_hari_kerja: number;
  }>;
  getTodayStatus: () => Promise<Attendance | null>;
  isLoading: boolean;
  error: string | null;
}

export function useAttendance(): UseAttendanceReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scanAttendance = useCallback(async (payload: {
    qr_data: string;
    qr_timestamp: string;
    lat: number;
    long: number;
    intern_id: number;
    scan_type: 'in' | 'out';
  }): Promise<ScanResult> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await attendanceAPI.scan(payload);
      return {
        success: true,
        message: response.data.message ?? 'Absensi berhasil dicatat!',
        data: response.data.data,
      };
    } catch (err: any) {
      const message = err.response?.data?.message ?? 'Gagal memproses absensi. Coba lagi.';
      setError(message);
      return {
        success: false,
        message,
      };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getHistory = useCallback(async (params?: { month?: number; year?: number }): Promise<Attendance[]> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await attendanceAPI.getHistory(params);
      return response.data.data ?? [];
    } catch (err: any) {
      const message = err.response?.data?.message ?? 'Gagal mengambil riwayat absensi.';
      setError(message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getSummary = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await attendanceAPI.getSummary();
      return response.data.data;
    } catch (err: any) {
      const message = err.response?.data?.message ?? 'Gagal mengambil ringkasan.';
      setError(message);
      return { hadir: 0, terlambat: 0, alpha: 0, izin: 0, total_hari_kerja: 0 };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getTodayStatus = useCallback(async (): Promise<Attendance | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await attendanceAPI.getTodayStatus();
      return response.data.data ?? null;
    } catch (err: any) {
      const message = err.response?.data?.message ?? 'Gagal mengambil status hari ini.';
      setError(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    scanAttendance,
    getHistory,
    getSummary,
    getTodayStatus,
    isLoading,
    error,
  };
}
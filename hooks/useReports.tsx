import { useState, useCallback } from 'react';
import { reportAPI } from '../services/api';
import { DailyReport } from '../types';

interface UseReportsReturn {
  createReport: (data: { report_date: string; description: string }) => Promise<{ success: boolean; message: string }>;
  getAllReports: (params?: { month?: number; year?: number }) => Promise<DailyReport[]>;
  getReportByDate: (date: string) => Promise<DailyReport | null>;
  updateReport: (id: number, data: { description: string }) => Promise<{ success: boolean; message: string }>;
  isLoading: boolean;
  error: string | null;
}

export function useReports(): UseReportsReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createReport = useCallback(async (data: { report_date: string; description: string }): Promise<{ success: boolean; message: string }> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await reportAPI.create(data);
      return {
        success: true,
        message: response.data.message ?? 'Laporan berhasil dikirim.',
      };
    } catch (err: any) {
      const message = err.response?.data?.message ?? 'Gagal mengirim laporan. Coba lagi.';
      setError(message);
      return { success: false, message };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getAllReports = useCallback(async (params?: { month?: number; year?: number }): Promise<DailyReport[]> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await reportAPI.getAll(params);
      return response.data.data ?? [];
    } catch (err: any) {
      const message = err.response?.data?.message ?? 'Gagal mengambil laporan.';
      setError(message);
      return [];
    } finally {
      setIsLoading(false);
    }
  }, []);

  const getReportByDate = useCallback(async (date: string): Promise<DailyReport | null> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await reportAPI.getByDate(date);
      return response.data.data ?? null;
    } catch (err: any) {
      const message = err.response?.data?.message ?? 'Gagal mengambil laporan.';
      setError(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateReport = useCallback(async (id: number, data: { description: string }): Promise<{ success: boolean; message: string }> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await reportAPI.update(id, data);
      return {
        success: true,
        message: response.data.message ?? 'Laporan berhasil diperbarui.',
      };
    } catch (err: any) {
      const message = err.response?.data?.message ?? 'Gagal memperbarui laporan.';
      setError(message);
      return { success: false, message };
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    createReport,
    getAllReports,
    getReportByDate,
    updateReport,
    isLoading,
    error,
  };
}
import AsyncStorage from "@react-native-async-storage/async-storage";
import axios from "axios";
import { Platform } from "react-native";

// ─── Environment Configuration ─────────────────────────────────────────────────
//
// Switch between local development and production by changing ENV below.
//
// For iOS/Android emulator to access localhost:
//   - iOS: Use http://localhost:8000/api (localhost maps to host machine)
//   - Android Emulator: Use http://10.0.2.2:8000/api (emulator's special IP to host 127.0.0.1)
//   - For physical device: Use your computer's local IP (e.g., http://192.168.1.x:8000/api)
//
// For production, set the production URL below.
//

type Environment = "development" | "production";

const ENV: Environment = __DEV__ ? "development" : "production";

const ENVIRONMENTS = {
  development: {
    // Dynamically set based on the platform for local development
    baseURL: Platform.select({
      android: "http://192.168.1.193:8002/api", // Special IP for Android emulator to access host machine's localhost
      ios: "http://192.168.1.193:8002/api",    // iOS simulator can use localhost
      default: "http://192.168.1.193:8002/api",
    }),
    // If you are testing on a physical device, uncomment the line below and use your computer's local IP address:
    // baseURL: "http://[IP_ADDRESS]/api",
  },
  production: {
    // Update this to your production domain
    baseURL: "https://your-production-domain.com/api",
  },
};

const BASE_URL = ENVIRONMENTS[ENV].baseURL;

// ─── API Client Setup ──────────────────────────────────────────────────────────

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// Request interceptor to attach auth token
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem("auth_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expired - remove from storage
      await AsyncStorage.removeItem("auth_token");
      await AsyncStorage.removeItem("user_data");
    }
    return Promise.reject(error);
  },
);

// ─── Auth API ──────────────────────────────────────────────────────────────────

export const authAPI = {
  // Intern login (POST /api/login)
  login: (email: string, password: string) =>
    api.post("/login", { email, password }),

  // Admin login (POST /api/admin/login)
  adminLogin: (email: string, password: string) =>
    api.post("/admin/login", { email, password }),

  // Get user profile (GET /api/profile)
  getProfile: () => api.get("/profile"),

  // Logout (POST /api/logout)
  logout: () => api.post("/logout"),
};

// ─── Attendance API ────────────────────────────────────────────────────────────

export const attendanceAPI = {
  // Scan QR code for attendance (POST /api/absensi)
  scan: (payload: {
    qr_data: string;
    qr_timestamp: string;
    lat: number;
    long: number;
    intern_id: number;
    scan_type: "in" | "out";
  }) => api.post("/absensi", payload),

  // Get attendance history (GET /api/absensi/riwayat)
  getHistory: (params?: { month?: number; year?: number }) =>
    api.get("/absensi/riwayat", { params }),

  // Get attendance summary (GET /api/absensi/summary)
  getSummary: () => api.get("/absensi/summary"),

  // Get today's attendance status (GET /api/absensi/today)
  getTodayStatus: () => api.get("/absensi/today"),
};

// ─── Daily Reports API ────────────────────────────────────────────────────────

export const reportAPI = {
  // Get all reports (GET /api/laporan-harian)
  getAll: (params?: { month?: number; year?: number }) =>
    api.get("/laporan-harian", { params }),

  // Get report by date (GET /api/laporan-harian/{date})
  getByDate: (date: string) => api.get(`/laporan-harian/${date}`),

  // Create new report (POST /api/laporan-harian)
  create: (data: { report_date: string; description: string }) =>
    api.post("/laporan-harian", data),

  // Update existing report (PUT /api/laporan-harian/{id})
  update: (id: number, data: { description: string }) =>
    api.put(`/laporan-harian/${id}`, data),
};

// ─── Office Settings API ───────────────────────────────────────────────────────

export const settingsAPI = {
  // Get office settings (GET /api/office-settings)
  get: () => api.get("/office-settings"),
};

// ─── Izin (Permission/Leave) API ───────────────────────────────────────────────

export const izinAPI = {
  // Get all izin requests (GET /api/izin)
  getAll: () => api.get("/izin"),

  // Create new izin request (POST /api/izin)
  create: (data: {
    type: string;
    start_date: string;
    end_date: string;
    reason: string;
  }) => api.post("/izin", data),
};

// ─── Export ────────────────────────────────────────────────────────────────────

export { api, BASE_URL, ENV };
export default api;

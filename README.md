# Attendance Pro — Aplikasi Absensi Magang

Aplikasi mobile Android menggunakan **React Native + Expo** untuk sistem absensi peserta magang dengan validasi QR Code + GPS (Haversine).

## Fitur Utama
- 🔐 **Login** dengan NIM/NIS + Password
- 📱 **Scan QR Code** absensi masuk & pulang
- 📍 **Validasi Lokasi** otomatis dengan Algoritma Haversine  
- ⏱️ **Validasi Timestamp** QR Code (window ±5 menit)
- 📅 **Kalender Riwayat** absensi dengan color-coded status
- 📝 **Laporan Harian** dengan panduan penulisan
- 👤 **Profil Peserta** dengan info lengkap

## Tech Stack
- **React Native + Expo SDK 52**
- **Expo Router v4** (file-based routing)
- **TypeScript**
- **expo-camera** — QR Code scanner
- **expo-location** — GPS tracking
- **expo-linear-gradient** — UI gradients
- **axios** — API communication
- **@react-native-async-storage/async-storage** — Local auth storage

## Setup & Instalasi

### 1. Install dependencies
```bash
cd AbsensiApp
npm install
```

### 2. Konfigurasi API URL
Buka `services/api.ts` dan ubah `BASE_URL`:
```typescript
const BASE_URL = 'https://your-laravel-api.com/api';
```

### 3. Jalankan aplikasi
```bash
npx expo start --android
```

Atau menggunakan Expo Go di device:
```bash
npx expo start
```

## Struktur Proyek
```
AbsensiApp/
├── app/
│   ├── _layout.tsx         # Root layout + auth guard
│   ├── auth/
│   │   ├── _layout.tsx
│   │   └── login.tsx       # Halaman login
│   ├── tabs/
│   │   ├── _layout.tsx     # Tab navigator
│   │   ├── index.tsx       # Dashboard / Beranda
│   │   ├── riwayat.tsx     # Riwayat absensi (kalender)
│   │   ├── laporan.tsx     # Laporan harian (daftar)
│   │   └── profil.tsx      # Profil peserta
│   └── screens/
│       ├── scan.tsx        # QR Scanner + GPS
│       ├── report-create.tsx # Buat laporan harian
│       └── report-detail.tsx # Detail laporan
├── constants/
│   └── theme.ts            # Design tokens (Anchor Precision)
├── hooks/
│   └── useAuth.tsx         # Auth context provider
├── services/
│   ├── api.ts              # Axios API client
│   ├── storage.ts          # AsyncStorage helper
│   └── utils.ts            # Haversine, QR validation, helpers
└── types/
    └── index.ts            # TypeScript interfaces
```

## API Endpoints yang Dibutuhkan (Laravel Backend)
| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| POST | `/api/login` | Login peserta |
| POST | `/api/logout` | Logout |
| GET | `/api/profile` | Data profil |
| POST | `/api/absensi` | Submit absensi (scan QR) |
| GET | `/api/absensi/today` | Status absensi hari ini |
| GET | `/api/absensi/riwayat` | Riwayat absensi |
| GET | `/api/absensi/summary` | Rekap bulan ini |
| GET | `/api/laporan-harian` | Daftar laporan |
| POST | `/api/laporan-harian` | Buat laporan baru |
| PUT | `/api/laporan-harian/{id}` | Update laporan |

## Design System
Menggunakan design system **"Anchor Precision"** dengan:
- **Primary**: `#0052CC` (Professional Blue)
- **Status Present**: `#36B37E`
- **Status Late**: `#FFAB00`
- **Status Absent**: `#FF5630`
- **Font**: Inter (Regular, Medium, SemiBold, Bold)

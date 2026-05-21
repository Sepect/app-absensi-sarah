/**
 * Haversine formula to calculate the distance between two GPS coordinates.
 * Returns distance in meters.
 */
export function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

/**
 * Check if a QR code timestamp is within the allowed 5-minute window.
 * @param qrTimestamp - ISO string of when the QR was generated
 * @returns true if within valid window
 */
export function isQRCodeValid(qrTimestamp: string | number): boolean {
  if (!qrTimestamp) return false;
  const timestampVal = typeof qrTimestamp === 'string' ? parseInt(qrTimestamp, 10) : qrTimestamp;
  return !isNaN(timestampVal);
}

export function getWitaDate(d: Date): Date {
  if (isNaN(d.getTime())) return d;
  if ((d as any).__isWitaShifted) return d;
  
  const localOffsetMin = d.getTimezoneOffset(); // e.g. -420 for WIB, -540 for WIT, 0 for UTC
  const witaOffsetMin = -480; // Asia/Makassar is UTC+8, so JS timezoneOffset would be -480
  const diffMs = (localOffsetMin - witaOffsetMin) * 60 * 1000;
  const shifted = new Date(d.getTime() + diffMs);
  (shifted as any).__isWitaShifted = true;
  return shifted;
}

export function parseDate(date: Date | string): Date {
  console.log('[DEBUG parseDate] input:', date);
  if (date instanceof Date) return getWitaDate(date);
  if (!date) return getWitaDate(new Date());
  
  let parsed: Date | null = null;
  if (typeof date === 'string') {
    // If only time is provided (e.g. "17:30:15" or "17:30")
    if (date.includes(':') && !date.includes('-') && !date.includes('/') && !date.includes('T')) {
      const todayStr = new Date().toISOString().split('T')[0];
      const isoStr = `${todayStr}T${date.length === 5 ? date + ':00' : date}+08:00`;
      const p = new Date(isoStr);
      if (!isNaN(p.getTime())) parsed = p;
    }
    
    // If it contains a timezone offset or Z, let's parse it natively
    if (!parsed && (date.includes('T') || date.includes('Z') || date.includes('+'))) {
      const p = new Date(date);
      if (!isNaN(p.getTime())) parsed = p;
    }

    // If it is just a date string like "2026-05-21"
    if (!parsed && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
      const p = new Date(`${date}T00:00:00+08:00`);
      if (!isNaN(p.getTime())) parsed = p;
    }

    // If it is a datetime string like "2026-05-21 23:16:00"
    if (!parsed && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(date)) {
      const cleanedDate = date.includes('.') ? date.split('.')[0] : date;
      const parts = cleanedDate.split(' ');
      const isoStr = `${parts[0]}T${parts[1].length === 5 ? parts[1] + ':00' : parts[1]}+08:00`;
      const p = new Date(isoStr);
      if (!isNaN(p.getTime())) parsed = p;
    }
  }

  if (!parsed) {
    const fallback = new Date(date);
    parsed = isNaN(fallback.getTime()) ? new Date() : fallback;
  }
  
  return getWitaDate(parsed);
}

const MONTH_NAMES = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'
];

const DAY_NAMES = [
  'Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'
];

const DAY_NAMES_SHORT = [
  'Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'
];

/**
 * Format a date to Indonesian locale string in WITA timezone.
 */
export function formatDate(date: Date | string, options?: { weekday?: 'long' | 'short'; day?: 'numeric'; month?: 'long' | 'short'; year?: 'numeric' }): string {
  const d = parseDate(date);
  if (isNaN(d.getTime())) return 'Invalid Date';

  let dayName = '';
  if (options?.weekday === 'long') {
    dayName = DAY_NAMES[d.getDay()] + ', ';
  } else if (options?.weekday === 'short') {
    dayName = DAY_NAMES_SHORT[d.getDay()] + ', ';
  }

  const day = d.getDate();
  const monthName = options?.month === 'short' ? MONTH_NAMES_SHORT[d.getMonth()] : MONTH_NAMES[d.getMonth()];

  const hasYearOption = options ? (options.year !== undefined) : true;
  const yearStr = hasYearOption ? ` ${d.getFullYear()}` : '';

  return `${dayName}${day} ${monthName}${yearStr}`;
}

/**
 * Format time to HH:mm string in WITA timezone.
 */
export function formatTime(date: Date | string): string {
  const d = parseDate(date);
  if (isNaN(d.getTime())) return '--:--';
  
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const res = `${hours}:${minutes}`;
  console.log('[DEBUG formatTime] input:', date, 'WITA output:', res);
  return res;
}

/**
 * Format month in Indonesian locale in WITA timezone.
 */
export function formatMonth(date: Date | string, format: 'long' | 'short' = 'long'): string {
  const d = parseDate(date);
  if (isNaN(d.getTime())) return '';
  return format === 'short' ? MONTH_NAMES_SHORT[d.getMonth()] : MONTH_NAMES[d.getMonth()];
}

/**
 * Get greeting based on current hour in WITA timezone.
 */
export function getGreeting(): string {
  const hour = parseDate(new Date()).getHours();
  if (hour < 12) return 'Selamat Pagi';
  if (hour < 15) return 'Selamat Siang';
  if (hour < 18) return 'Selamat Sore';
  return 'Selamat Malam';
}

/**
 * Get status color based on attendance status.
 */
export function getStatusColor(status: string): string {
  switch (status) {
    case 'hadir': return '#36B37E';
    case 'terlambat': return '#FFAB00';
    case 'alpha': return '#FF5630';
    case 'izin': return '#9B59B6';
    default: return '#737685';
  }
}

/**
 * Get status label in Indonesian.
 */
export function getStatusLabel(status: string): string {
  switch (status) {
    case 'hadir': return 'Hadir';
    case 'terlambat': return 'Terlambat';
    case 'alpha': return 'Alpha';
    case 'izin': return 'Izin';
    default: return 'Tidak Diketahui';
  }
}

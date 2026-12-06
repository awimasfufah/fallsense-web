// Real-time Indonesian date & time formatting helper
export const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

/**
 * Returns formatted Indonesian date: e.g. "14 Oktober 2026" (WIB / Asia/Jakarta)
 */
export function getIndonesianDate(d: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(d);
  } catch {
    const day = String(d.getDate()).padStart(2, '0');
    const month = INDONESIAN_MONTHS[d.getMonth()];
    const year = d.getFullYear();
    return `${day} ${month} ${year}`;
  }
}

/**
 * Returns formatted Indonesian date for yesterday: e.g. "13 Oktober 2026"
 */
export function getIndonesianYesterday(): string {
  const d = new Date(Date.now() - 86400000);
  return getIndonesianDate(d);
}

/**
 * Returns formatted current time in WIB: e.g. "16:45:06"
 */
export function getIndonesianTime(d: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }).format(d);
  } catch {
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }
}

/**
 * Returns formatted short time in WIB: e.g. "16:45"
 */
export function getIndonesianShortTime(d: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(d);
  } catch {
    return d.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }
}

/**
 * Returns Date object as "YYYY-MM-DD"
 */
export function toIsoDateString(d: Date = new Date()): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Converts "YYYY-MM-DD" into Indonesian date "06 Oktober 2026"
 */
export function formatIsoToIndonesianDate(isoStr: string): string {
  if (!isoStr) return '';
  const parts = isoStr.split('-');
  if (parts.length !== 3) return isoStr;
  const year = parseInt(parts[0], 10);
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = String(parseInt(parts[2], 10)).padStart(2, '0');
  const monthName = INDONESIAN_MONTHS[monthIdx] || '';
  return `${day} ${monthName} ${year}`;
}

/**
 * Parses an Indonesian date string like "06 Oktober 2026" into "YYYY-MM-DD"
 */
export function parseIndonesianDateToIso(dateStr: string): string {
  if (!dateStr) return '';
  // Check if already in YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const parts = dateStr.trim().split(/\s+/);
  if (parts.length >= 3) {
    const day = String(parseInt(parts[0], 10)).padStart(2, '0');
    const monthName = parts[1];
    const year = parts[2];
    const monthIdx = INDONESIAN_MONTHS.findIndex(
      (m) => m.toLowerCase() === monthName.toLowerCase()
    );
    if (monthIdx !== -1) {
      const month = String(monthIdx + 1).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
  }
  return '';
}

import { ActiveNav } from '../types';

/**
 * Returns allowed navigation items for a given user role:
 * - User (Keluarga / Lansia): 'dashboard', 'analytics', 'notifications', 'settings' (tanpa unduh CSV, tanpa riwayat akun & manajemen pasien)
 * - Administrator: semua fitur ('dashboard', 'patients', 'analytics', 'notifications', 'history', 'settings')
 */
export function getAllowedNavs(role: string = ''): ActiveNav[] {
  const r = role.toLowerCase().trim();
  if (r.includes('admin') || (!r.includes('lansia') && !r.includes('keluarga') && role === 'Administrator')) {
    return [
      'dashboard',
      'patients',
      'analytics',
      'notifications',
      'history',
      'settings',
    ];
  }
  // User (Keluarga, Lansia, Pengguna Umum):
  return ['dashboard', 'analytics', 'notifications', 'settings'];
}

export function canAccessNav(role: string = '', nav: ActiveNav): boolean {
  return getAllowedNavs(role).includes(nav);
}

export function isRoleAdmin(role: string = ''): boolean {
  const r = role.toLowerCase().trim();
  return r.includes('admin') || (!r.includes('lansia') && !r.includes('keluarga') && role !== 'User');
}

export function isRoleKeluarga(role: string = ''): boolean {
  return role.toLowerCase().trim().includes('keluarga');
}

export function isRoleLansia(role: string = ''): boolean {
  return role.toLowerCase().trim().includes('lansia');
}

/**
 * Hak download CSV: Hanya Administrator yang berhak mengunduh file CSV / Excel.
 * User umum / Keluarga / Lansia tidak memiliki fitur download CSV.
 */
export function canDownloadCsv(role: string = ''): boolean {
  return isRoleAdmin(role);
}

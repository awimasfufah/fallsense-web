export interface Patient {
  id: string; // e.g. ID-001
  name: string;
  initials: string;
  age: number;
  gender: 'Perempuan' | 'Laki-laki';
  room?: string;
  device: string; // e.g. "ESP 32 + MPU-9250"
  ipAddress: string;
  battery: number;
  status: 'Aktif' | 'Alert' | 'Offline';
  heartRate: number; // bpm
  spo2: number; // %
  svm: number; // g
  roll: number; // deg
  pitch: number; // deg
  yaw: number; // deg
  uptime: string; // e.g. "08:24"
  updatedAt: string;
}

export interface TelemetryPoint {
  time: string;
  timestamp: number;
  svm: number;
  impactThreshold: number; // 1.4
  freefallThreshold: number; // 0.8
  roll: number;
  pitch: number;
  yaw: number;
  heartRate: number;
  spo2: number;
}

export interface EventLog {
  id: string;
  patientId: string;
  patientName: string;
  patientInitials: string;
  date: string; // e.g. "08 Mei 2026"
  time: string; // e.g. "08:42:17"
  type: 'Jatuh' | 'Anomali' | 'Sistem' | 'Aktivitas';
  title: string;
  svm: number; // e.g. 2.41
  location: string;
  severity: 'Kritis' | 'Sedang' | 'Rendah' | 'Normal';
  confirmed: boolean;
  confirmedBy?: string;
  confirmedAt?: string;
  notes?: string;
  heartRate?: number;
  spo2?: number;
}

export interface NotificationItem {
  id: string;
  patientId: string;
  patientName: string;
  patientInitials: string;
  title: string;
  description: string;
  location: string;
  time: string;
  date: string;
  isRead: boolean;
  isConfirmed: boolean;
  type: 'Jatuh' | 'Detak Jantung' | 'SpO2' | 'Sistem';
  svm?: number;
  heartRate?: number;
  spo2?: number;
}

export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: string;
  adminId: string;
  registeredDate: string;
  linkedPatient?: string;
  status?: string;
  telegramChatId?: string;
  telegramEnabled?: boolean;
  emergencyContactName?: string;
  emergencyPhone?: string;
}

export interface RegisteredUserAccount {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: 'Administrator' | 'Keluarga' | 'Lansia' | string;
  adminId?: string;
  registeredDate: string;
  linkedPatient?: string;
  status: 'Aktif' | 'Nonaktif';
  password?: string;
  telegramChatId?: string;
  telegramEnabled?: boolean;
  emergencyContactName?: string;
  emergencyPhone?: string;
}

export type AccountAuditAction =
  | 'LOGIN'
  | 'LOGOUT'
  | 'GANTI_PASSWORD'
  | 'UBAH_PROFIL'
  | 'DAFTAR_AKUN'
  | 'HAPUS_AKUN'
  | 'TAMBAH_PASIEN'
  | 'UBAH_PASIEN'
  | 'HAPUS_PASIEN'
  | 'KONFIRMASI_NOTIFIKASI'
  | 'KONFIRMASI_SEMUA_NOTIFIKASI'
  | 'BACA_NOTIFIKASI'
  | 'BACA_SEMUA_NOTIFIKASI'
  | 'SIMULASI_JATUH'
  | 'SIMULASI_ANOMALI'
  | 'UBAH_PENGATURAN_IOT'
  | 'UBAH_PENGATURAN_TELEGRAM'
  | 'UJI_COBA_TELEGRAM'
  | 'UBAH_NOMOR_DARURAT'
  | 'EKSPOR_DATA_CSV'
  | 'LIHAT_PASIEN'
  | 'NAVIGASI_HALAMAN'
  | 'UBAH_RENTANG_GRAFIK'
  | 'CARI_PASIEN'
  | 'CADANGAN_DATABASE'
  | 'VERIFIKASI_DATABASE'
  | 'UBAH_PENGATURAN';

export interface AccountAuditLog {
  id: string;
  time: string; // e.g. "14:20:15 WIB"
  date: string; // e.g. "11 Oktober 2026"
  action: AccountAuditAction;
  userName: string;
  userEmail: string;
  userRole: string;
  details: string;
  status: 'Sukses' | 'Peringatan' | 'Gagal';
  device?: string;
}

export interface DatabaseStatus {
  status: 'Aktif' | 'Error';
  type: string;
  filePath: string;
  fileSizeKb: number;
  lastSaved: string;
  counts: {
    users: number;
    patients: number;
    events: number;
    notifications: number;
    auditLogs: number;
    total: number;
  };
}

export interface UserPreferences {
  activeNav: ActiveNav;
  selectedPatientId: string;
  chartRange: '1m' | '5m' | '1h';
  searchQuery: string;
}

export type ActiveNav =
  | 'dashboard'
  | 'analytics'
  | 'patients'
  | 'history'
  | 'notifications'
  | 'settings';

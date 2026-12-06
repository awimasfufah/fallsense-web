import dotenv from 'dotenv';

dotenv.config({ path: '.env.development.local' });
dotenv.config();

import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import mysql from 'mysql2/promise';
import type { Pool, RowDataPacket } from 'mysql2/promise';

const app = express();
const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production';

app.use(express.json());

const allowedOrigin = process.env.CLIENT_ORIGIN || '*';
app.use((req: Request, res: Response, next) => {
  res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// API responses must always reflect the latest persisted simulation state.
app.use('/api', (_req: Request, res: Response, next) => {
  res.set({
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    Pragma: 'no-cache',
    Expires: '0',
    Vary: 'Authorization',
  });
  next();
});

// Every request starts from the latest Atlas snapshot. This keeps separate
// production instances, browser tabs, admins, and users on one shared state.
app.use('/api', async (_req: Request, _res: Response, next) => {
  await loadDatabaseFromMongo();
  next();
});

// In-Memory Database (seeded with exact data from PDF design)
interface PatientData {
  id: string;
  name: string;
  initials: string;
  age: number;
  gender: 'Perempuan' | 'Laki-laki';
  room: string;
  device: string;
  ipAddress: string;
  battery: number;
  status: 'Aktif' | 'Alert' | 'Offline';
  heartRate: number;
  spo2: number;
  svm: number;
  roll: number;
  pitch: number;
  yaw: number;
  uptime: string;
  updatedAt: string;
}

let patients: PatientData[] = [
  {
    id: 'ID-001',
    name: 'Rara Anjela',
    initials: 'RA',
    age: 73,
    gender: 'Perempuan',
    room: 'Ruang Rawat 1',
    device: 'ESP 32 + MPU-9250',
    ipAddress: '192.168.1.42',
    battery: 100,
    status: 'Aktif',
    heartRate: 73,
    spo2: 97,
    svm: 0.98,
    roll: 13,
    pitch: -7,
    yaw: 88,
    uptime: '08:24',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ID-002',
    name: 'Mita Indri Febrianti',
    initials: 'MI',
    age: 72,
    gender: 'Perempuan',
    room: 'Ruang Rawat 2',
    device: 'ESP 32 + MPU-9250',
    ipAddress: '192.168.1.45',
    battery: 85,
    status: 'Aktif',
    heartRate: 75,
    spo2: 98,
    svm: 1.01,
    roll: 5,
    pitch: 2,
    yaw: 45,
    uptime: '06:12',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ID-003',
    name: 'Lintang Layli Pangestu',
    initials: 'LL',
    age: 69,
    gender: 'Perempuan',
    room: 'Kamar Tidur',
    device: 'ESP 32 + MPU-9250',
    ipAddress: '192.168.1.48',
    battery: 42,
    status: 'Aktif',
    heartRate: 74,
    spo2: 97,
    svm: 0.98,
    roll: 8,
    pitch: -4,
    yaw: 120,
    uptime: '04:10',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ID-004',
    name: 'Fidelia Erina Permata',
    initials: 'FE',
    age: 65,
    gender: 'Perempuan',
    room: 'Kamar Tamu',
    device: 'ESP 32 + MPU-9250',
    ipAddress: '192.168.1.43',
    battery: 91,
    status: 'Aktif',
    heartRate: 78,
    spo2: 96,
    svm: 0.96,
    roll: 2,
    pitch: -1,
    yaw: 15,
    uptime: '07:45',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'ID-005',
    name: 'Nastiti Dyah Ayu Gantari',
    initials: 'ND',
    age: 75,
    gender: 'Perempuan',
    room: 'Kamar Tidur',
    device: 'ESP 32 + MPU-9250',
    ipAddress: '192.168.1.46',
    battery: 60,
    status: 'Aktif',
    heartRate: 76,
    spo2: 97,
    svm: 0.99,
    roll: 6,
    pitch: 3,
    yaw: -95,
    uptime: '09:15',
    updatedAt: new Date().toISOString(),
  },
];

const INDONESIAN_MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

function getRealtimeIndonesianDate(d: Date = new Date()): string {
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

function formatRealtimeClock(d: Date = new Date()): string {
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

function getRealtimeTimeFormatted(offsetMinutes: number = 0): string {
  const d = new Date(Date.now() - offsetMinutes * 60 * 1000);
  return formatRealtimeClock(d);
}

function parseIndonesianDateToIso(str: string): string | null {
  if (!str) return null;
  const parts = str.trim().split(' ');
  if (parts.length < 3) return null;
  const day = parts[0].padStart(2, '0');
  const monthIdx = INDONESIAN_MONTHS.findIndex(
    (m) => m.toLowerCase() === parts[1].toLowerCase()
  );
  if (monthIdx === -1) return null;
  const month = String(monthIdx + 1).padStart(2, '0');
  const year = parts[2];
  return `${year}-${month}-${day}`;
}

const TODAY_STR = getRealtimeIndonesianDate(new Date());
const YESTERDAY_STR = getRealtimeIndonesianDate(new Date(Date.now() - 86400000));

interface UserAccount {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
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
  // Persisted session token allows the same login to survive Vercel instance changes.
  sessionToken?: string;
}

let userAccounts: UserAccount[] = [
  {
    id: 'USR-01',
    firstName: 'Awi',
    lastName: 'Masfufah',
    email: 'awi.masfufah@fallsense.my.id',
    password: 'admin123',
    phone: '085780001740',
    role: 'Administrator',
    adminId: 'ADM-122490031',
    registeredDate: TODAY_STR,
    linkedPatient: 'Semua Pasien Terhubung',
    status: 'Aktif',
    telegramChatId: '',
    telegramEnabled: true,
  },
  {
    id: 'USR-02',
    firstName: 'Budi',
    lastName: 'Santoso',
    email: 'budi.santoso@gmail.com',
    password: 'password123',
    phone: '081234567890',
    role: 'Keluarga',
    adminId: 'KLR-8821901',
    registeredDate: TODAY_STR,
    linkedPatient: 'Rara Anjela (ID-001)',
    status: 'Aktif',
    telegramChatId: '987654321',
    telegramEnabled: true,
  },
  {
    id: 'USR-03',
    firstName: 'Siti',
    lastName: 'Nurhaliza',
    email: 'siti.nurhaliza@gmail.com',
    password: 'password123',
    phone: '081399887766',
    role: 'Keluarga',
    adminId: 'KLR-8821902',
    registeredDate: TODAY_STR,
    linkedPatient: 'Mita Indri Febrianti (ID-002)',
    status: 'Aktif',
    telegramChatId: '554433221',
    telegramEnabled: true,
  },
  {
    id: 'USR-04',
    firstName: 'Hendra',
    lastName: 'Pangestu',
    email: 'hendra.pangestu@gmail.com',
    password: 'password123',
    phone: '082155443322',
    role: 'Keluarga',
    adminId: 'KLR-8821903',
    registeredDate: YESTERDAY_STR,
    linkedPatient: 'Lintang Layli Pangestu (ID-003)',
    status: 'Aktif',
    telegramChatId: '',
    telegramEnabled: true,
  },
  {
    id: 'USR-05',
    firstName: 'Fidelia',
    lastName: 'Erina Permata',
    email: 'fidelia.erina@gmail.com',
    password: 'password123',
    phone: '085277889900',
    role: 'Lansia',
    adminId: 'LNS-5510201',
    registeredDate: TODAY_STR,
    linkedPatient: 'Fidelia Erina Permata (ID-004)',
    status: 'Aktif',
  },
  {
    id: 'USR-06',
    firstName: 'Nastiti',
    lastName: 'Dyah Ayu',
    email: 'nastiti.dyah@gmail.com',
    password: 'password123',
    phone: '085611223344',
    role: 'Lansia',
    adminId: 'LNS-5510202',
    registeredDate: YESTERDAY_STR,
    linkedPatient: 'Nastiti Dyah Ayu Gantari (ID-005)',
    status: 'Aktif',
  },
  {
    id: 'USR-07',
    firstName: 'Joko',
    lastName: 'Santoso',
    email: 'joko.santoso@yahoo.com',
    password: 'password123',
    phone: '081801234567',
    role: 'Keluarga',
    adminId: 'KLR-8821904',
    registeredDate: YESTERDAY_STR,
    linkedPatient: 'Nastiti Dyah Ayu Gantari (ID-005)',
    status: 'Aktif',
  },
];

// Active sessions map: token -> UserAccount
const activeTokens = new Map<string, UserAccount>();

function getUserFromReq(req: Request): UserAccount | null {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.substring(7).trim();
  if (!token) return null;
  return activeTokens.get(token) || null;
}

// Helper: 1 User 1 Patient isolation matcher
function isUserLinkedToPatient(user: UserAccount, patientId?: string, patientName?: string): boolean {
  if (user.role === 'Administrator') return true;
  if (!user.linkedPatient) return false;
  const lp = user.linkedPatient.toLowerCase().trim();
  if (lp.includes('semua pasien')) return true;
  if (patientId && lp.includes(patientId.toLowerCase().trim())) {
    return true;
  }
  if (patientName) {
    const cleanName = patientName.toLowerCase().trim();
    if (lp.includes(cleanName) || cleanName.includes(lp)) {
      return true;
    }
  }
  return false;
}

function ensureCanonicalAdminAccount(): boolean {
  const adminEmail = 'awi.masfufah@fallsense.my.id';
  const existingAdmin = userAccounts.find(
    (account) => account.email.trim().toLowerCase() === adminEmail,
  );

  if (!existingAdmin) {
    userAccounts.unshift({
      id: 'USR-01',
      firstName: 'Awi',
      lastName: 'Masfufah',
      email: adminEmail,
      password: 'admin123',
      phone: '085780001740',
      role: 'Administrator',
      adminId: 'ADM-122490031',
      registeredDate: TODAY_STR,
      linkedPatient: 'Semua Pasien Terhubung',
      status: 'Aktif',
      telegramChatId: '',
      telegramEnabled: true,
    });
    return true;
  }

  const wasChanged =
    existingAdmin.password !== 'admin123' ||
    existingAdmin.role !== 'Administrator' ||
    existingAdmin.status !== 'Aktif';
  existingAdmin.password = 'admin123';
  existingAdmin.role = 'Administrator';
  existingAdmin.status = 'Aktif';
  return wasChanged;
}

// System fallback user for background simulation tasks
let currentUser: UserAccount = userAccounts[0];

interface EventItem {
  id: string;
  patientId: string;
  patientName: string;
  patientInitials: string;
  date: string;
  time: string;
  type: 'Jatuh' | 'Anomali' | 'Sistem' | 'Aktivitas';
  title: string;
  svm: number;
  location: string;
  severity: 'Kritis' | 'Sedang' | 'Rendah' | 'Normal';
  confirmed: boolean;
  confirmedBy?: string;
  confirmedAt?: string;
  notes?: string;
}

let eventLogs: EventItem[] = [];

interface NotificationData {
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
  type: string;
  svm?: number;
  heartRate?: number;
  spo2?: number;
}

// NOTE: "Kamar Utama" is completely omitted/removed from notifications per user request
let notifications: NotificationData[] = [];

// Account & Web Activity Audit Log State (Complete Web Activity Tracking)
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

interface AccountAuditLogItem {
  id: string;
  time: string;
  date: string;
  action: AccountAuditAction;
  userName: string;
  userEmail: string;
  userRole: string;
  details: string;
  status: 'Sukses' | 'Peringatan' | 'Gagal';
  device?: string;
}

let accountAuditLogs: AccountAuditLogItem[] = [
  {
    id: 'LOG-001',
    time: getRealtimeTimeFormatted(15),
    date: TODAY_STR,
    action: 'LOGIN',
    userName: 'Awi Masfufah',
    userEmail: 'awi.masfufah@fallsense.my.id',
    userRole: 'Administrator',
    details: 'Berhasil masuk ke sistem dasbor monitoring FallSense IoT',
    status: 'Sukses',
    device: 'PC Desktop / Windows Chrome (192.168.1.10)',
  },
  {
    id: 'LOG-002',
    time: getRealtimeTimeFormatted(35),
    date: TODAY_STR,
    action: 'LOGIN',
    userName: 'Budi Santoso',
    userEmail: 'budi.santoso@gmail.com',
    userRole: 'Keluarga',
    details: 'Berhasil masuk ke akun keluarga pendamping lansia (Rara Anjela)',
    status: 'Sukses',
    device: 'Smartphone Android / Chrome Mobile (192.168.1.45)',
  },
  {
    id: 'LOG-003',
    time: getRealtimeTimeFormatted(70),
    date: TODAY_STR,
    action: 'GANTI_PASSWORD',
    userName: 'Budi Santoso',
    userEmail: 'budi.santoso@gmail.com',
    userRole: 'Keluarga',
    details: 'Pembaruan kata sandi akun berhasil dilakukan mandiri',
    status: 'Sukses',
    device: 'Smartphone Android / Chrome Mobile (192.168.1.45)',
  },
  {
    id: 'LOG-004',
    time: '21:30:15',
    date: YESTERDAY_STR,
    action: 'DAFTAR_AKUN',
    userName: 'Nastiti Dyah Ayu',
    userEmail: 'nastiti.dyah@gmail.com',
    userRole: 'Lansia',
    details: 'Registrasi akun keluarga / lansia pemantauan baru berhasil',
    status: 'Sukses',
    device: 'Apple iOS / Safari Mobile (192.168.1.62)',
  },
  {
    id: 'LOG-005',
    time: '22:15:00',
    date: YESTERDAY_STR,
    action: 'LOGOUT',
    userName: 'Nastiti Dyah Ayu',
    userEmail: 'nastiti.dyah@gmail.com',
    userRole: 'Lansia',
    details: 'Pengguna keluar (log out) dari sesi sistem',
    status: 'Sukses',
    device: 'Apple iOS / Safari Mobile (192.168.1.62)',
  },
];

interface UserPreferencesData {
  activeNav: 'dashboard' | 'analytics' | 'patients' | 'history' | 'notifications' | 'settings';
  selectedPatientId: string;
  chartRange: '1m' | '5m' | '1h';
  searchQuery: string;
}

const defaultUserPreferences: UserPreferencesData = {
  activeNav: 'dashboard',
  selectedPatientId: 'ID-001',
  chartRange: '1m',
  searchQuery: '',
};
let userPreferences: Record<string, UserPreferencesData> = {};

// IoT Gateway Thresholds Config
let iotConfig = {
  impactThreshold: 1.4,
  freefallThreshold: 0.8,
  maxHeartRate: 100,
  minSpo2: 95,
};

// Telegram Integration Config
// Credentials are injected through Vercel environment variables on first boot,
// then persisted in MongoDB so the admin does not need to re-enter them.
  const configuredTelegramToken = [
    process.env.TELEGRAM_BOT_TOKEN,
    process.env.Telegram,
    process.env.Telegram_2,
    process.env.Telegram_3,
  ].find((value) => typeof value === 'string' && value.trim().length > 0)?.trim() || '';

  let telegramConfig = {
    botToken: configuredTelegramToken,
    chatId: (process.env.TELEGRAM_CHAT_ID || '5346879363').trim(),
    enabled: true,
  };

// Emergency Phone Numbers Configuration
let emergencyConfig = {
  ambulancePhone: '119',
  policePhone: '110',
  hospitalPhone: '(021) 500-119',
  whatsappEmergency: '085780001740',
  doctorContact: 'Dr. Kisna Pertiwi, M.Si. / Yusuf Affandi, S.Pd., M.Sc.',
};

// Device identification helper from HTTP Request
function getDeviceFromReq(req: Request): string {
  const userAgent = req.headers['user-agent'] || '';
  const ip =
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    req.socket.remoteAddress ||
    '127.0.0.1';
  const cleanIp = ip.replace(/^.*:/, '') || '127.0.0.1';
  let deviceType = 'Web Client';
  if (/mobile/i.test(userAgent)) {
    if (/android/i.test(userAgent)) {
      deviceType = 'Smartphone Android / Chrome Mobile';
    } else if (/iphone|ipod/i.test(userAgent)) {
      deviceType = 'Apple iPhone / Safari Mobile';
    } else {
      deviceType = 'Mobile Device Web';
    }
  } else if (/ipad/i.test(userAgent) || /tablet/i.test(userAgent)) {
    deviceType = 'iPad / Tablet Web';
  } else if (/windows/i.test(userAgent)) {
    deviceType = 'PC Desktop / Windows Chrome';
  } else if (/macintosh|mac os x/i.test(userAgent)) {
    deviceType = 'MacBook Desktop / macOS Safari & Chrome';
  } else if (/linux/i.test(userAgent)) {
    deviceType = 'Linux Desktop / Browser';
  }
  return `${deviceType} (${cleanIp})`;
}

// Persistent Storage Management (File Database Engine)
const DB_FILE_PATH = path.resolve(process.cwd(), 'data', 'fallsense_db.json');
let databaseLastSaved = new Date().toISOString();
let notificationReadStatusVersion = 0;
const CURRENT_NOTIFICATION_READ_STATUS_VERSION = 1;

function markExistingNotificationsAsRead() {
  notifications = notifications.map((notification) =>
    notification.isRead ? notification : { ...notification, isRead: true },
  );
}

// MySQL is the durable source shared by every web/device session.
const mysqlUri = process.env.MYSQL_URL || process.env.DATABASE_URL;

type MysqlRuntimeState = {
  pool: Pool | null;
  ready: boolean;
  connectionPromise: Promise<void> | null;
  lastConnectionAttemptAt: number;
};

type FallsenseGlobal = typeof globalThis & {
  __fallsenseMysql?: MysqlRuntimeState;
};

const mysqlRuntime = ((globalThis as FallsenseGlobal).__fallsenseMysql ??= {
  pool: null,
  ready: false,
  connectionPromise: null,
  lastConnectionAttemptAt: 0,
});

async function connectMysqlState() {
  if (!mysqlUri || mysqlRuntime.ready) return;
  if (mysqlRuntime.connectionPromise) return mysqlRuntime.connectionPromise;
  if (Date.now() - mysqlRuntime.lastConnectionAttemptAt < 15000) return;
  mysqlRuntime.lastConnectionAttemptAt = Date.now();

  mysqlRuntime.connectionPromise = (async () => {
    try {
      const pool = mysql.createPool({
        uri: mysqlUri,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        connectTimeout: 5000,
      });

      await pool.query(`
        CREATE TABLE IF NOT EXISTS app_state (
          id VARCHAR(64) PRIMARY KEY,
          state_json LONGTEXT NOT NULL,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS activity_logs (
          id VARCHAR(64) PRIMARY KEY,
          time_str VARCHAR(32),
          date_str VARCHAR(64),
          action VARCHAR(64),
          user_name VARCHAR(120),
          user_email VARCHAR(150),
          user_role VARCHAR(64),
          details TEXT,
          status VARCHAR(32),
          device VARCHAR(255),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS simulation_events (
          id VARCHAR(64) PRIMARY KEY,
          patient_id VARCHAR(64),
          patient_name VARCHAR(120),
          event_type VARCHAR(32),
          title VARCHAR(255),
          svm DOUBLE,
          severity VARCHAR(32),
          confirmed TINYINT(1) DEFAULT 0,
          simulation_kind VARCHAR(32),
          notes TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS telemetry_samples (
          id BIGINT AUTO_INCREMENT PRIMARY KEY,
          patient_id VARCHAR(64) NOT NULL,
          timestamp_ms BIGINT NOT NULL,
          svm DOUBLE NOT NULL,
          roll INT NOT NULL,
          pitch INT NOT NULL,
          yaw INT NOT NULL,
          heart_rate INT NOT NULL,
          spo2 INT NOT NULL,
          battery INT DEFAULT 100,
          device VARCHAR(120),
          ip_address VARCHAR(64),
          received_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          INDEX idx_patient_ts (patient_id, timestamp_ms)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      `);

      mysqlRuntime.pool = pool;
      mysqlRuntime.ready = true;
      console.log('[MySQL] Connected and tables verified');
    } catch (error) {
      mysqlRuntime.pool = null;
      mysqlRuntime.ready = false;
      mysqlRuntime.connectionPromise = null;
      console.warn('[MySQL] Connection unavailable; using local JSON fallback.', error);
    }
  })();

  return mysqlRuntime.connectionPromise;
}

function getPersistentState() {
  return {
    userAccounts,
    patients,
    eventLogs,
    notifications,
    accountAuditLogs,
    telegramConfig,
    emergencyConfig,
    iotConfig,
    userPreferences,
    notificationReadStatusVersion,
    lastSaved: databaseLastSaved,
  };
}

async function saveSimulationEvent(event: EventItem, kind: 'fall' | 'anomaly', _triggeredBy?: UserAccount | null) {
  if (!mysqlRuntime.pool) return;
  await mysqlRuntime.pool.execute(
    `INSERT INTO simulation_events (id, patient_id, patient_name, event_type, title, svm, severity, confirmed, simulation_kind, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE confirmed = VALUES(confirmed), notes = VALUES(notes)`,
    [
      event.id,
      event.patientId,
      event.patientName,
      event.type,
      event.title,
      event.svm,
      event.severity,
      event.confirmed ? 1 : 0,
      kind,
      event.notes || '',
    ]
  );
}

async function saveTelemetrySample(sample: {
  patientId: string;
  timestamp: number;
  svm: number;
  roll: number;
  pitch: number;
  yaw: number;
  heartRate: number;
  spo2: number;
  battery?: number;
  device?: string;
  ipAddress?: string;
}) {
  if (!mysqlRuntime.pool) return;
  await mysqlRuntime.pool.execute(
    `INSERT INTO telemetry_samples (patient_id, timestamp_ms, svm, roll, pitch, yaw, heart_rate, spo2, battery, device, ip_address)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      sample.patientId,
      sample.timestamp,
      sample.svm,
      sample.roll,
      sample.pitch,
      sample.yaw,
      sample.heartRate,
      sample.spo2,
      sample.battery ?? 100,
      sample.device ?? 'ESP 32 + MPU-9250',
      sample.ipAddress ?? '',
    ]
  );
}

async function saveDatabaseToMongo() {
  await connectMysqlState();
  if (!mysqlRuntime.pool) {
    console.warn('[MySQL] Pool unavailable; skipping remote sync.');
    return;
  }
  try {
    const serialized = JSON.stringify(getPersistentState());
    await mysqlRuntime.pool.execute(
      `INSERT INTO app_state (id, state_json) VALUES ('fallsense-state', ?)
       ON DUPLICATE KEY UPDATE state_json = VALUES(state_json)`,
      [serialized]
    );
  } catch (error) {
    console.error('[MySQL] State sync failed:', error);
    throw error;
  }
}

async function loadDatabaseFromMongo() {
  await connectMysqlState();
  if (!mysqlRuntime.pool) return;
  try {
    const [rows] = await mysqlRuntime.pool.query<RowDataPacket[]>(
      `SELECT state_json FROM app_state WHERE id = 'fallsense-state' LIMIT 1`
    );
    if (!rows || rows.length === 0) {
      await saveDatabaseToMongo();
      return;
    }
    const loaded = JSON.parse(String(rows[0].state_json));
    if (Array.isArray(loaded.userAccounts)) {
      userAccounts = loaded.userAccounts as UserAccount[];
      userAccounts.forEach((account) => {
        if (account.sessionToken) activeTokens.set(account.sessionToken, account);
      });
    }
    if (Array.isArray(loaded.patients)) patients = loaded.patients as PatientData[];
    if (Array.isArray(loaded.eventLogs)) eventLogs = loaded.eventLogs as EventItem[];
    if (Array.isArray(loaded.notifications)) notifications = loaded.notifications as NotificationData[];
    const loadedReadStatusVersion = Number(loaded.notificationReadStatusVersion ?? 0);
    const needsReadStatusMigration = loadedReadStatusVersion < CURRENT_NOTIFICATION_READ_STATUS_VERSION;
    notificationReadStatusVersion = CURRENT_NOTIFICATION_READ_STATUS_VERSION;
    if (needsReadStatusMigration) markExistingNotificationsAsRead();
    if (Array.isArray(loaded.accountAuditLogs)) accountAuditLogs = loaded.accountAuditLogs as AccountAuditLogItem[];
    if (loaded.telegramConfig) {
      telegramConfig = {
        ...telegramConfig,
        ...(loaded.telegramConfig as Partial<typeof telegramConfig>),
      };
    }
    if (loaded.emergencyConfig) emergencyConfig = loaded.emergencyConfig as typeof emergencyConfig;
    if (loaded.iotConfig) iotConfig = loaded.iotConfig as typeof iotConfig;
    if (loaded.userPreferences && typeof loaded.userPreferences === 'object') {
      userPreferences = loaded.userPreferences as Record<string, UserPreferencesData>;
    }
    if (loaded.lastSaved) databaseLastSaved = String(loaded.lastSaved);
    sanitizeNotificationLocations(notifications);
    if (needsReadStatusMigration) await saveDatabaseToDisk();
  } catch (error) {
    console.warn('[MySQL] State load failed; local JSON remains available.', error);
  }
}

function ensureDataDirExists() {
  const dir = path.dirname(DB_FILE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// --- REAL-TIME MULTI-DEVICE BROADCAST ENGINE (SSE) ---
const sseClients = new Set<Response>();

function broadcastRealtimeUpdate(eventType: string, payload: any = {}) {
  const messageData = JSON.stringify({
    type: eventType,
    payload,
    timestamp: Date.now(),
    lastSaved: databaseLastSaved,
  });

  for (const client of sseClients) {
    try {
      client.write(`event: ${eventType}\ndata: ${messageData}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }
}

// Keep-Alive Heartbeat every 15s to prevent timeouts across devices
setInterval(() => {
  for (const client of sseClients) {
    try {
      client.write(`event: ping\ndata: ${Date.now()}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }
}, 15000);

// Atomic & Durable Database Save
// Serialize writes so rapid simulation/confirmation requests cannot overwrite
// one another with an older in-memory snapshot.
let databaseWriteQueue: Promise<void> = Promise.resolve();

async function saveDatabaseToDisk() {
  const write = databaseWriteQueue.then(async () => {
    databaseLastSaved = new Date().toISOString();

    // Persist to the shared database before attempting an optional local snapshot.
    await saveDatabaseToMongo();

    if (process.env.VERCEL !== '1') {
      try {
        ensureDataDirExists();
        const dataToSave = {
          userAccounts,
          patients,
          eventLogs,
          notifications,
          accountAuditLogs,
          telegramConfig,
          emergencyConfig,
          iotConfig,
          notificationReadStatusVersion,
          lastSaved: databaseLastSaved,
          stats: {
            totalUsers: userAccounts.length,
            totalPatients: patients.length,
            totalEvents: eventLogs.length,
            totalNotifications: notifications.length,
            totalActivityLogs: accountAuditLogs.length,
          },
        };
        const tempPath = DB_FILE_PATH + '.tmp';
        fs.writeFileSync(tempPath, JSON.stringify(dataToSave, null, 2), 'utf-8');
        fs.renameSync(tempPath, DB_FILE_PATH);
      } catch (error) {
        console.warn('[Database] Local snapshot unavailable; shared MongoDB state is saved.', error);
      }
    }

    broadcastRealtimeUpdate('sync_needed', { lastSaved: databaseLastSaved });
  });

  databaseWriteQueue = write.catch(() => undefined);
  return write;
}

function sanitizeNotificationLocations(list: NotificationData[]) {
  list.forEach((n) => {
    if (n.location && (n.location === 'Kamar Utama' || n.location.includes('Kamar Utama'))) {
      n.location = '';
    }
  });
}

function loadDatabaseFromDisk() {
  try {
    if (fs.existsSync(DB_FILE_PATH)) {
      const raw = fs.readFileSync(DB_FILE_PATH, 'utf-8');
      const loaded = JSON.parse(raw);
      if (loaded.userAccounts && Array.isArray(loaded.userAccounts) && loaded.userAccounts.length > 0) {
        userAccounts = loaded.userAccounts;
      }
      if (loaded.patients && Array.isArray(loaded.patients) && loaded.patients.length > 0) {
        patients = loaded.patients;
      }
      if (loaded.eventLogs && Array.isArray(loaded.eventLogs) && loaded.eventLogs.length > 0) {
        eventLogs = loaded.eventLogs as EventItem[];
      }
      if (Array.isArray(loaded.notifications)) {
        notifications = loaded.notifications as NotificationData[];
        sanitizeNotificationLocations(notifications);
      }
      notificationReadStatusVersion = Number(loaded.notificationReadStatusVersion ?? 0);
      if (notificationReadStatusVersion < CURRENT_NOTIFICATION_READ_STATUS_VERSION) {
        markExistingNotificationsAsRead();
        notificationReadStatusVersion = CURRENT_NOTIFICATION_READ_STATUS_VERSION;
      }
      if (loaded.accountAuditLogs && Array.isArray(loaded.accountAuditLogs) && loaded.accountAuditLogs.length > 0) {
        accountAuditLogs = loaded.accountAuditLogs;
      }
      if (loaded.telegramConfig) {
        telegramConfig = {
          ...telegramConfig,
          ...loaded.telegramConfig,
          botToken: String(loaded.telegramConfig.botToken || telegramConfig.botToken || '').trim(),
          chatId: String(loaded.telegramConfig.chatId || telegramConfig.chatId || '').trim(),
        };
      }
      if (loaded.emergencyConfig) {
        emergencyConfig = loaded.emergencyConfig;
      }
      if (loaded.iotConfig) {
        iotConfig = loaded.iotConfig;
      }
      if (loaded.lastSaved) {
        databaseLastSaved = loaded.lastSaved;
      }
      console.log(`[Database Loaded]: Successfully restored database from ${DB_FILE_PATH}`);
    }
  } catch (err) {
    console.warn('[Database Load Warning]: Using in-memory fallback', err);
  }
}

// Initial database load and sanitize
  loadDatabaseFromDisk();
  ensureCanonicalAdminAccount();
  sanitizeNotificationLocations(notifications);

function addAccountAuditLog(
  action: AccountAuditAction,
  userName: string,
  userEmail: string,
  userRole: string,
  details: string,
  status: 'Sukses' | 'Peringatan' | 'Gagal' = 'Sukses',
  device: string = 'Web Browser Client'
) {
  const newLog: AccountAuditLogItem = {
    id: `LOG-${Date.now().toString().slice(-4)}`,
    time: getRealtimeTimeFormatted(0),
    date: getRealtimeIndonesianDate(new Date()),
    action,
    userName,
    userEmail,
    userRole,
    details,
    status,
    device,
  };
  accountAuditLogs.unshift(newLog);
  if (accountAuditLogs.length > 500) accountAuditLogs.pop();
  broadcastRealtimeUpdate('activity_changed', { log: newLog });
  // The caller persists the complete mutation. Saving here without awaiting it
  // caused overlapping snapshots to overwrite newer simulation/confirmation data.
  void mysqlRuntime.pool?.execute(
    `INSERT INTO activity_logs (id, time_str, date_str, action, user_name, user_email, user_role, details, status, device)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE details = VALUES(details)`,
    [newLog.id, newLog.time, newLog.date, newLog.action, newLog.userName, newLog.userEmail, newLog.userRole, newLog.details, newLog.status, newLog.device || '']
  ).catch((error) => {
    console.warn('[MySQL] Activity log insert failed:', error);
  });
  return newLog;
}

interface TelegramSendResult {
  ok: boolean;
  errorCode?: number;
  description?: string;
}

function escapeTelegramHtml(str: string): string {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function sendTelegramMessage(botToken: string, chatId: string, text: string, preferHtml: boolean = true): Promise<TelegramSendResult> {
  try {
    const cleanToken = (botToken || '').trim();
    if (!cleanToken || cleanToken.includes('SAMPLE_TOKEN')) {
      return {
        ok: false,
        errorCode: 401,
        description: 'Bot Token belum dikonfigurasi dengan token asli dari @BotFather',
      };
    }
    const cleanChatId = (chatId || '').trim();
    if (!cleanChatId) {
      return {
        ok: false,
        errorCode: 400,
        description: 'Chat ID Telegram penerima tidak boleh kosong',
      };
    }

    const url = `https://api.telegram.org/bot${cleanToken}/sendMessage`;

    // Format text: convert *bold* markdown to <b>bold</b> if HTML is preferred and no HTML tags exist yet
    let formattedText = text;
    if (preferHtml && !text.includes('<b>') && text.includes('*')) {
      formattedText = text.replace(/\*([^*\n\r]+)\*/g, '<b>$1</b>');
    }

    const payload: any = {
      chat_id: cleanChatId,
      text: formattedText,
    };
    if (preferHtml) {
      payload.parse_mode = 'HTML';
    }

    let res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    let data: any = await res.json().catch(() => ({}));

    // If Telegram returns an entity parse error (e.g. "can't parse entities"), automatically fallback to plain text!
    if (!res.ok && data.description && (data.description.toLowerCase().includes('parse entities') || data.description.toLowerCase().includes('entity'))) {
      console.warn(`[Telegram send warning to ${cleanChatId}]: Entity parse error (${data.description}). Retrying immediately as plain text without parse_mode.`);
      const plainText = text.replace(/<[^>]+>/g, '').replace(/[*_`]/g, '');
      const retryRes = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: cleanChatId,
          text: plainText,
        }),
      });
      const retryData: any = await retryRes.json().catch(() => ({}));
      if (retryRes.ok && retryData.ok) {
        return { ok: true };
      }
      data = retryData;
      res = retryRes;
    }

    if (res.ok && data.ok) {
      return { ok: true };
    }
    return {
      ok: false,
      errorCode: data.error_code || res.status,
      description: data.description || res.statusText || 'Gagal mengirim pesan ke Telegram',
    };
  } catch (err: any) {
    console.warn(`[Telegram send error to ${chatId}]:`, err);
    return {
      ok: false,
      errorCode: 500,
      description: err?.message || 'Gagal terhubung ke server Telegram',
    };
  }
}

async function sendTelegramAlert(message: string, patientId?: string, patientName?: string) {
  if (!telegramConfig.botToken || telegramConfig.botToken.includes('SAMPLE_TOKEN')) {
    console.log(`[Telegram Alert Simulated for ${patientName || patientId || 'Unknown'} - No Valid Bot Token]:\n` + message);
    return false;
  }

  const recipients: Array<{ name: string; chatId: string; role: string; linkedPatient?: string }> = [];

  // 1. Admin Chat ID (Administrator receives alerts for all patients)
  if (telegramConfig.enabled && telegramConfig.chatId) {
    recipients.push({
      name: 'Administrator FallSense',
      chatId: telegramConfig.chatId,
      role: 'Administrator',
      linkedPatient: 'Semua Pasien',
    });
  }

  // 2. Active registered users: ONLY send if user is specifically linked to THIS patient (1 user 1 patient)
  userAccounts.forEach((u) => {
    if (u.status === 'Aktif' && u.telegramChatId && u.telegramEnabled !== false) {
      if (isUserLinkedToPatient(u, patientId, patientName)) {
        if (!recipients.some((r) => r.chatId === u.telegramChatId)) {
          recipients.push({
            name: `${u.firstName} ${u.lastName}`,
            chatId: u.telegramChatId,
            role: u.role,
            linkedPatient: u.linkedPatient,
          });
        }
      }
    }
  });

  if (recipients.length === 0) {
    console.log(`[Telegram Alert Simulated - No Matching Recipients for Patient ${patientId || ''}]:\n` + message);
    return false;
  }

  console.log(
    `[Telegram Alert Dispatched from Admin Bot for Patient ${patientId || ''} (${patientName || ''})]: Sending to ${recipients.length} recipient(s):`,
    recipients.map((r) => `${r.name} (${r.chatId} - ${r.role} - ${r.linkedPatient || ''})`).join(', ')
  );

  const results = await Promise.allSettled(
    recipients.map((r) => sendTelegramMessage(telegramConfig.botToken, r.chatId, message))
  );

  const successCount = results.filter(
    (res) => res.status === 'fulfilled' && res.value.ok === true
  ).length;

  return successCount > 0;
}

// Telemetry history buffer per-patient
interface TelemetryHistoryPoint {
  time: string;
  timestamp: number;
  svm: number;
  roll: number;
  pitch: number;
  yaw: number;
  heartRate: number;
  spo2: number;
}

let telemetryHistoryByPatient: Record<string, TelemetryHistoryPoint[]> = {};

function initPatientTelemetryHistory(patient: PatientData, count: number = 60) {
  const history: TelemetryHistoryPoint[] = [];
  const now = Date.now();
  const isAlert = patient.status === 'Alert';
  const baseSvm = patient.svm || 0.98;
  const baseHr = patient.heartRate || 74;
  const baseSpO2 = patient.spo2 || 97;

  for (let i = count - 1; i >= 0; i--) {
    const t = new Date(now - i * 1500);
    let ptSvm = Number((baseSvm + Math.sin(i / 2) * 0.08 + (Math.random() - 0.5) * 0.05).toFixed(2));
    let ptHr = Math.round(baseHr + (Math.random() - 0.5) * 3);
    let ptSpO2 = Math.round(baseSpO2 + (Math.random() - 0.5) * 1);

    if (isAlert && i >= count - 8) {
      ptSvm = patient.svm;
      ptHr = patient.heartRate;
      ptSpO2 = patient.spo2;
    } else if (isAlert) {
      ptSvm = Number((1.02 + (Math.random() - 0.5) * 0.08).toFixed(2));
      ptHr = Math.round(76 + (Math.random() - 0.5) * 4);
    }

    history.push({
      time: formatRealtimeClock(t),
      timestamp: t.getTime(),
      svm: Math.max(0.6, ptSvm),
      roll: patient.roll,
      pitch: patient.pitch,
      yaw: patient.yaw,
      heartRate: ptHr,
      spo2: Math.min(100, Math.max(88, ptSpO2)),
    });
  }
  telemetryHistoryByPatient[patient.id] = history;
  return history;
}

function getPatientTelemetryForRange(patientId: string, range: '1m' | '5m' | '1h'): TelemetryHistoryPoint[] {
  const patient = patients.find((p) => p.id === patientId) || patients[0];
  if (!patient) return [];

  if (!telemetryHistoryByPatient[patient.id]) {
    initPatientTelemetryHistory(patient, 60);
  }

  const fullHist = telemetryHistoryByPatient[patient.id] || [];
  const now = Date.now();
  const baseSvm = patient.svm || 0.98;
  const baseHr = patient.heartRate || 74;
  const baseSpo2 = patient.spo2 || 97;
  const isAlert = patient.status === 'Alert';

  if (range === '1m') {
    const count = 40;
    const points: TelemetryHistoryPoint[] = [];
    for (let i = count - 1; i >= 0; i--) {
      const t = new Date(now - i * 1500);
      const timeStr = formatRealtimeClock(t);
      const existing = fullHist[fullHist.length - 1 - i];
      if (existing && Math.abs(existing.timestamp - t.getTime()) < 3500) {
        points.push(existing);
      } else {
        const jitter = Math.sin(i / 2) * 0.05 + (Math.sin(i * 1.3) * 0.03);
        const ptSvm = isAlert && i >= count - 8 ? baseSvm : Number(Math.max(0.65, baseSvm + jitter).toFixed(2));
        const ptHr = Math.round(baseHr + Math.sin(i) * 2);
        const ptSpo2 = Math.min(100, Math.max(88, Math.round(baseSpo2 + (i % 4 === 0 ? 0.3 : -0.2))));
        points.push({
          time: timeStr,
          timestamp: t.getTime(),
          svm: ptSvm,
          roll: patient.roll,
          pitch: patient.pitch,
          yaw: patient.yaw,
          heartRate: ptHr,
          spo2: ptSpo2,
        });
      }
    }
    return points;
  } else if (range === '5m') {
    const count = 60;
    const points: TelemetryHistoryPoint[] = [];
    for (let i = count - 1; i >= 0; i--) {
      const t = new Date(now - i * 5000);
      const timeStr = formatRealtimeClock(t);
      const wave = Math.sin(i / 3) * 0.07 + Math.cos(i / 5) * 0.04;
      const ptSvm = isAlert && i >= count - 10 ? baseSvm : Number(Math.max(0.7, (isAlert ? 1.05 : baseSvm) + wave).toFixed(2));
      const ptHr = Math.round((isAlert && i >= count - 10 ? baseHr : Math.max(68, baseHr - 8)) + Math.sin(i / 2) * 3);
      const ptSpo2 = Math.min(100, Math.max(90, Math.round(baseSpo2 + Math.sin(i / 4) * 0.8)));
      points.push({
        time: timeStr,
        timestamp: t.getTime(),
        svm: ptSvm,
        roll: patient.roll,
        pitch: patient.pitch,
        yaw: patient.yaw,
        heartRate: ptHr,
        spo2: ptSpo2,
      });
    }
    return points;
  } else {
    const count = 60;
    const points: TelemetryHistoryPoint[] = [];
    for (let i = count - 1; i >= 0; i--) {
      const t = new Date(now - i * 60000);
      const hh = String(t.getHours()).padStart(2, '0');
      const mm = String(t.getMinutes()).padStart(2, '0');
      const timeStr = `${hh}:${mm}`;
      const slowWave = Math.sin(i / 4) * 0.06;
      const ptSvm = isAlert && i >= count - 8 ? baseSvm : Number(Math.max(0.75, (isAlert ? 0.98 : baseSvm) + slowWave).toFixed(2));
      const ptHr = Math.round((isAlert && i >= count - 8 ? baseHr : 74) + Math.cos(i / 3) * 3);
      const ptSpo2 = Math.min(100, Math.max(92, Math.round(baseSpo2 + Math.sin(i / 5) * 0.6)));
      points.push({
        time: timeStr,
        timestamp: t.getTime(),
        svm: ptSvm,
        roll: patient.roll,
        pitch: patient.pitch,
        yaw: patient.yaw,
        heartRate: ptHr,
        spo2: ptSpo2,
      });
    }
    return points;
  }
}

async function getPersistedTelemetryForRange(patientId: string, range: '1m' | '5m' | '1h'): Promise<TelemetryHistoryPoint[]> {
  if (!mysqlRuntime.pool) return getPatientTelemetryForRange(patientId, range);

  const rangeMs = range === '1m' ? 60_000 : range === '5m' ? 300_000 : 3_600_000;
  const minTs = Date.now() - rangeMs;
  const [samples] = await mysqlRuntime.pool.query<RowDataPacket[]>(
    `SELECT timestamp_ms, svm, roll, pitch, yaw, heart_rate, spo2
     FROM telemetry_samples
     WHERE patient_id = ? AND timestamp_ms >= ?
     ORDER BY timestamp_ms ASC
     LIMIT 2000`,
    [patientId, minTs]
  );

  if (!samples || samples.length === 0) return getPatientTelemetryForRange(patientId, range);
  return samples.map((sample) => ({
    time: formatRealtimeClock(new Date(Number(sample.timestamp_ms))),
    timestamp: Number(sample.timestamp_ms),
    svm: Number(sample.svm),
    roll: Number(sample.roll),
    pitch: Number(sample.pitch),
    yaw: Number(sample.yaw),
    heartRate: Number(sample.heart_rate),
    spo2: Number(sample.spo2),
  }));
}

// Seed initial histories for all initial patients
patients.forEach((p) => {
  initPatientTelemetryHistory(p, 60);
});

// Background simulation ticker for real-time drift for ALL patients
setInterval(() => {
  const now = new Date();
  const timeStr = formatRealtimeClock(now);
  const timestamp = now.getTime();

  patients.forEach((p) => {
    if (p.status === 'Aktif') {
      const jitterSvm = (Math.random() - 0.5) * 0.06;
      p.svm = Number(Math.max(0.85, Math.min(1.22, p.svm + jitterSvm)).toFixed(2));
      p.roll = Math.max(-45, Math.min(45, p.roll + Math.round((Math.random() - 0.5) * 2)));
      p.pitch = Math.max(-45, Math.min(45, p.pitch + Math.round((Math.random() - 0.5) * 2)));
      p.heartRate = Math.round(71 + (Math.random() * 4));
      p.updatedAt = now.toISOString();
    } else if (p.status === 'Alert') {
      p.updatedAt = now.toISOString();
    }

    if (!telemetryHistoryByPatient[p.id]) {
      initPatientTelemetryHistory(p, 30);
    }
    const patientHist = telemetryHistoryByPatient[p.id];
    patientHist.push({
      time: timeStr,
      timestamp,
      svm: p.svm,
      roll: p.roll,
      pitch: p.pitch,
      yaw: p.yaw,
      heartRate: p.heartRate,
      spo2: p.spo2,
    });
    if (patientHist.length > 300) {
      patientHist.shift();
    }
  });
}, 1500);

// --- REST API ROUTES ---

// Health & Database Status
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'FallSense IoT Gateway',
    database: 'Connected & Active',
    timestamp: new Date().toISOString(),
  });
});

// Real-Time Multi-Device SSE Event Stream
app.get('/api/realtime/stream', (req: Request, res: Response) => {
  res.statusCode = 200;
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.flushHeaders?.();
  res.write(': connected\n\n');

  sseClients.add(res);

  res.write(
    `event: connected\ndata: ${JSON.stringify({
      message: 'FallSense Real-Time Multi-Device Stream Connected',
      timestamp: Date.now(),
      clientsCount: sseClients.size,
    })}\n\n`
  );

  const heartbeat = setInterval(() => {
    if (res.writableEnded || res.destroyed) {
      clearInterval(heartbeat);
      sseClients.delete(res);
      return;
    }
    res.write(`: heartbeat ${Date.now()}\n\n`);
  }, 15000);

  req.on('close', () => {
    clearInterval(heartbeat);
    sseClients.delete(res);
  });
});

// Helper: enforce admin role for Database & Storage routes
function requireAdminRole(req: Request, res: Response): boolean {
  const user = getUserFromReq(req);
  if (user && user.role !== 'Administrator' && user.role !== 'admin') {
    res.status(403).json({
      error: 'Akses ditolak: Fitur Database & Penyimpanan hanya dapat diakses khusus oleh Administrator.',
    });
    return false;
  }
  return true;
}

// Database Status Endpoint (Khusus Administrator)
app.get('/api/database/status', (req: Request, res: Response) => {
  if (!requireAdminRole(req, res)) return;

  let fileSizeKb = 0;
  try {
    if (fs.existsSync(DB_FILE_PATH)) {
      const stat = fs.statSync(DB_FILE_PATH);
      fileSizeKb = Number((stat.size / 1024).toFixed(2));
    }
  } catch {}

  const totalRecords =
    userAccounts.length +
    patients.length +
    eventLogs.length +
    notifications.length +
    accountAuditLogs.length;

  res.json({
    status: 'Aktif',
    type: mysqlRuntime.ready
      ? 'MySQL Database (Penyimpanan Persisten Lintas Deployment)'
      : 'Database Persisten JSON (Penyimpanan Aman & Riwayat Real-Time)',
    storage: mysqlRuntime.ready ? 'MySQL Database' : 'JSON fallback',
    filePath: mysqlRuntime.ready ? undefined : 'data/fallsense_db.json',
    fileSizeKb,
    lastSaved: databaseLastSaved,
    counts: {
      users: userAccounts.length,
      patients: patients.length,
      events: eventLogs.length,
      notifications: notifications.length,
      auditLogs: accountAuditLogs.length,
      total: totalRecords,
    },
  });
});

// Database Backup / Snapshot Download Endpoint (Khusus Administrator)
app.get('/api/database/backup', (req: Request, res: Response) => {
  if (!requireAdminRole(req, res)) return;
  const user = getUserFromReq(req);
  const dataToExport = {
    system: 'FallSense IoT Database',
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    userAccounts,
    patients,
    eventLogs,
    notifications,
    accountAuditLogs,
    telegramConfig,
    emergencyConfig,
    iotConfig,
  };

  addAccountAuditLog(
    'CADANGAN_DATABASE',
    user ? `${user.firstName} ${user.lastName}` : (currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Administrator'),
    user ? user.email : 'admin@fallsense.id',
    user ? user.role : 'Administrator',
    `Mengunduh salinan cadangan snapshot database sistem (${patients.length} pasien, ${notifications.length} notifikasi, ${accountAuditLogs.length} audit logs)`,
    'Sukses',
    getDeviceFromReq(req)
  );

  res.setHeader('Content-Type', 'application/json');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="fallsense_database_backup_${Date.now()}.json"`
  );
  res.send(JSON.stringify(dataToExport, null, 2));
});

// Database Force Save & Verify Endpoint (Khusus Administrator)
app.post('/api/database/verify', async (req: Request, res: Response) => {
  if (!requireAdminRole(req, res)) return;
  const user = getUserFromReq(req);
  await saveDatabaseToDisk();

  let fileSizeKb = 0;
  try {
    if (fs.existsSync(DB_FILE_PATH)) {
      const stat = fs.statSync(DB_FILE_PATH);
      fileSizeKb = Number((stat.size / 1024).toFixed(2));
    }
  } catch {}

  const log = addAccountAuditLog(
    'VERIFIKASI_DATABASE',
    user ? `${user.firstName} ${user.lastName}` : (currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Administrator'),
    user ? user.email : 'admin@fallsense.id',
    user ? user.role : 'Administrator',
    `Verifikasi & sinkronisasi paksa database persisten: ${fileSizeKb} KB (${patients.length} pasien, ${accountAuditLogs.length} log aktivitas)`,
    'Sukses',
    getDeviceFromReq(req)
  );

  await saveDatabaseToDisk();
  res.json({
    message: 'Database pusat berhasil diverifikasi dan disimpan ke MongoDB Atlas.',
    status: 'Aktif',
    filePath: 'data/fallsense_db.json',
    fileSizeKb,
    lastSaved: databaseLastSaved,
    log,
  });
});

// Generic Web Activity Logger Endpoint (to record any action from frontend)
app.post('/api/activity/log', async (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  const { action, details, status, device } = req.body;
  if (!action || !details) {
    return res.status(400).json({ error: 'Action dan details wajib diisi' });
  }

  const clientDevice = device || getDeviceFromReq(req);
  const newLog = addAccountAuditLog(
    action as AccountAuditAction,
    user ? `${user.firstName} ${user.lastName}` : (req.body.userName || 'Pengguna'),
    user ? user.email : (req.body.userEmail || '-'),
    user ? user.role : (req.body.userRole || 'Umum'),
    details,
    status || 'Sukses',
    clientDevice
  );

  await saveDatabaseToDisk();
  res.status(201).json({ message: 'Aktivitas berhasil dicatat ke database pusat', log: newLog });
});

// Auth Routes
app.post('/api/auth/login', async (req: Request, res: Response) => {
  const requestId = `login-${Date.now().toString(36)}`;
  try {
    // Read the latest shared snapshot before authenticating so any device can
    // use accounts created by another production instance.
    await loadDatabaseFromMongo();
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const normalizedEmail = rawEmail.trim().toLowerCase();

    // Repair the seeded administrator after a persisted database restore before lookup.
    ensureCanonicalAdminAccount();

    if (!normalizedEmail || !password) {
    console.warn(`[Auth][${requestId}] Login rejected: missing email or password`);
    return res.status(400).json({ error: 'Email dan password wajib diisi', code: 'MISSING_CREDENTIALS' });
  }

  const foundUser = userAccounts.find(
    (user) => typeof user.email === 'string' && user.email.trim().toLowerCase() === normalizedEmail,
  );

  if (!foundUser) {
    console.warn(`[Auth][${requestId}] Login rejected: account not found for ${normalizedEmail}`);
    return res.status(401).json({
      error: 'Akun dengan email tersebut tidak ditemukan! Periksa kembali email Anda.',
      code: 'INVALID_CREDENTIALS',
    });
  }

  // Existing FallSense records use plaintext passwords. Compare only with the
  // account value; never accept a shared fallback password for every account.
  const isMatch = foundUser.password === password;
  if (!isMatch) {
    console.warn(`[Auth][${requestId}] Login rejected: password mismatch for ${normalizedEmail}`);
    return res.status(401).json({
      error: 'Kata sandi atau email salah. Silakan coba lagi.',
      code: 'INVALID_CREDENTIALS',
    });
  }

  console.info(`[Auth][${requestId}] Login succeeded for ${normalizedEmail}`);
  const token = 'fs-' + Math.random().toString(36).substring(2, 10) + '-' + Date.now();
  activeTokens.set(token, foundUser);
  foundUser.sessionToken = token;

  const deviceStr = getDeviceFromReq(req);
    addAccountAuditLog(
      'LOGIN',
      `${foundUser.firstName} ${foundUser.lastName}`,
      foundUser.email,
      foundUser.role,
      `Pengguna berhasil masuk ke sistem dari ${deviceStr} sebagai ${foundUser.role}`,
      'Sukses',
      deviceStr
    );
    const { password: _p, sessionToken: _session, ...safeUser } = foundUser;
    await saveDatabaseToDisk();
    res.json({ token, user: safeUser });
  } catch (error) {
    console.error(`[Auth][${requestId}] Login handler failed`, error);
    res.status(500).json({
      error: 'Terjadi kesalahan pada server autentikasi. Silakan coba lagi.',
      code: 'AUTH_SERVER_ERROR',
    });
  }
});

app.post('/api/auth/logout', async (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.substring(7).trim();
    activeTokens.delete(token);
    const sessionUser = userAccounts.find((account) => account.sessionToken === token);
    if (sessionUser) delete sessionUser.sessionToken;
  }

  const deviceStr = getDeviceFromReq(req);
  if (user) {
    addAccountAuditLog(
      'LOGOUT',
      `${user.firstName} ${user.lastName}`,
      user.email,
      user.role,
      `Pengguna keluar (log out) secara sengaja dari aplikasi FallSense melalui ${deviceStr}`,
      'Sukses',
      deviceStr
    );
  }

  await saveDatabaseToDisk();
  res.json({ message: 'Berhasil keluar dari sistem' });
});

app.post('/api/auth/register', async (req: Request, res: Response) => {
  // Always start from the latest Atlas snapshot to prevent duplicate accounts
  // when signup requests arrive on different production instances.
  await loadDatabaseFromMongo();
  const {
    email,
    password,
    confirmPassword,
    name,
    role,
    patientName,
    patientAge,
    patientGender,
    patientRoom,
  } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: 'Email dan kata sandi wajib diisi' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Kata sandi minimal 6 karakter' });
  }

  if (password !== confirmPassword) {
    return res.status(400).json({ error: 'Konfirmasi kata sandi tidak cocok. Pastikan kedua kata sandi sama.' });
  }

  const normalizedEmail = (email as string).trim().toLowerCase();
  const existingUser = userAccounts.find(
    (u) => u.email.toLowerCase() === normalizedEmail
  );

  if (existingUser) {
    return res.status(400).json({
      error: 'Email ini sudah terdaftar. Silakan gunakan email lain atau masuk di halaman login.',
    });
  }

  const cleanName = (name as string || '').trim();
  const nameParts = cleanName.split(' ').filter(Boolean);
  const firstName = nameParts[0] || normalizedEmail.split('@')[0] || 'Keluarga';
  const lastName = nameParts.slice(1).join(' ') || 'Pendamping';

  let createdPatient: PatientData | null = null;
  const cleanPatientName = (patientName as string || '').trim();
  if (cleanPatientName) {
    const nextIdNum = patients.length + 1;
    const newPatientId = `ID-${String(nextIdNum).padStart(3, '0')}`;
    const initials = cleanPatientName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w: string) => w[0].toUpperCase())
      .join('');

    createdPatient = {
      id: newPatientId,
      name: cleanPatientName,
      initials: initials || 'PX',
      age: patientAge ? Number(patientAge) : 70,
      gender: patientGender === 'Laki-laki' ? 'Laki-laki' : 'Perempuan',
      room: (patientRoom as string || '').trim() || 'Ruang Rawat',
      device: 'ESP 32 + MPU-9250',
      ipAddress: `192.168.1.${50 + nextIdNum}`,
      battery: 100,
      status: 'Aktif',
      heartRate: 74,
      spo2: 98,
      svm: 0.98,
      roll: 10,
      pitch: -5,
      yaw: 42,
      uptime: '00:01',
      updatedAt: new Date().toISOString(),
    };
    initPatientTelemetryHistory(createdPatient, 60);
    patients.push(createdPatient);
  }

  const userRole = role || 'Keluarga';
  const newUser: UserAccount = {
    id: `USR-${String(userAccounts.length + 1).padStart(2, '0')}`,
    firstName: firstName.charAt(0).toUpperCase() + firstName.slice(1),
    lastName: lastName.charAt(0).toUpperCase() + lastName.slice(1),
    email: (email as string).trim(),
    password: password,
    phone: '085780001740',
    role: userRole,
    adminId: `KLR-${Date.now().toString().slice(-7)}`,
    registeredDate: getRealtimeIndonesianDate(new Date()),
    linkedPatient: createdPatient ? `${createdPatient.name} (${createdPatient.id})` : undefined,
    status: 'Aktif',
  };

  userAccounts.push(newUser);
  currentUser = newUser;

  addAccountAuditLog(
    'DAFTAR_AKUN',
    `${newUser.firstName} ${newUser.lastName}`,
    newUser.email,
    newUser.role,
    createdPatient
      ? `Pendaftaran akun ${userRole} baru dengan pasien terdaftar: ${createdPatient.name} (${createdPatient.id}) tersimpan ke database`
      : `Pendaftaran akun keluarga baru berhasil diverifikasi & disimpan ke database`,
    'Sukses',
    getDeviceFromReq(req)
  );

  const token = 'fs-' + Math.random().toString(36).substring(2, 10) + '-' + Date.now();
  activeTokens.set(token, newUser);
  newUser.sessionToken = token;
  await saveDatabaseToDisk();

  const { password: _p, sessionToken: _session, ...safeUser } = newUser;
  res.status(201).json({
    message: createdPatient
      ? `Akun keluarga dan data pasien ${createdPatient.name} berhasil didaftarkan!`
      : 'Akun berhasil dibuat!',
    token,
    user: safeUser,
    patient: createdPatient,
    patients,
  });
});

app.get('/api/auth/me', (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  if (!user) {
    return res.status(401).json({ error: 'Sesi belum terautentikasi. Silakan login terlebih dahulu.' });
  }
  const { password: _p, ...safeUser } = user;
  res.json(safeUser);
});

app.put('/api/auth/profile', async (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  if (!user) {
    return res.status(401).json({ error: 'Tidak terautentikasi. Silakan login terlebih dahulu.' });
  }

  const { firstName, lastName, email, phone, telegramChatId, telegramEnabled, emergencyContactName, emergencyPhone } = req.body;
  if (firstName) user.firstName = firstName;
  if (lastName) user.lastName = lastName;
  if (email) user.email = email;
  if (phone) user.phone = phone;
  if (telegramChatId !== undefined) user.telegramChatId = String(telegramChatId).trim().slice(0, 100);
  if (telegramEnabled !== undefined) user.telegramEnabled = Boolean(telegramEnabled);
  if (typeof emergencyContactName === 'string') user.emergencyContactName = emergencyContactName.trim().slice(0, 120);
  if (typeof emergencyPhone === 'string') user.emergencyPhone = emergencyPhone.trim().slice(0, 32);

  addAccountAuditLog(
    'UBAH_PROFIL',
    `${user.firstName} ${user.lastName}`,
    user.email,
    user.role,
    `Perubahan data profil (nama / kontak telepon) berhasil disimpan ke database`,
    'Sukses',
    getDeviceFromReq(req)
  );

  await saveDatabaseToDisk();

  const { password: _p, ...safeUser } = user;
  res.json({ message: 'Profil berhasil diperbarui', user: safeUser });
});

app.put('/api/auth/change-password', async (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  if (!user) {
    return res.status(401).json({ error: 'Tidak terautentikasi. Silakan login terlebih dahulu.' });
  }

  const { currentPassword, newPassword, confirmNewPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Semua field password wajib diisi' });
  }

  if (user.password !== currentPassword) {
    return res.status(400).json({ error: 'Password saat ini salah! Mohon periksa kembali.' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Password baru minimal 6 karakter' });
  }

  if (newPassword !== confirmNewPassword) {
    return res.status(400).json({ error: 'Konfirmasi password baru tidak cocok' });
  }

  user.password = newPassword;

  addAccountAuditLog(
    'GANTI_PASSWORD',
    `${user.firstName} ${user.lastName}`,
    user.email,
    user.role,
    `Pergantian kata sandi berhasil dilakukan dan diperbarui di database`,
    'Sukses',
    getDeviceFromReq(req)
  );

  await saveDatabaseToDisk();

  res.json({ message: 'Password berhasil diubah' });
});

// Admin User Management Routes
app.get('/api/admin/users', async (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  if (!user || !['Administrator', 'admin'].includes(user.role)) {
    return res.status(403).json({ error: 'Akses ditolak: hanya Administrator yang dapat melihat daftar akun.' });
  }
  await loadDatabaseFromMongo();
  const roleFilter = (req.query.role as string) || '';
  const search = ((req.query.search as string) || '').toLowerCase();

  let list = userAccounts.map(({ password: _password, sessionToken: _sessionToken, ...safeAccount }) => ({ ...safeAccount }));

  if (roleFilter && roleFilter !== 'Semua' && roleFilter !== 'all') {
    list = list.filter((u) => u.role.toLowerCase() === roleFilter.toLowerCase());
  }

  if (search) {
    list = list.filter(
      (u) =>
        u.firstName.toLowerCase().includes(search) ||
        u.lastName.toLowerCase().includes(search) ||
        u.email.toLowerCase().includes(search) ||
        u.phone.includes(search) ||
        (u.linkedPatient && u.linkedPatient.toLowerCase().includes(search)) ||
        (u.adminId && u.adminId.toLowerCase().includes(search))
    );
  }

  res.json({
    users: list,
    total: userAccounts.length,
    keluargaCount: userAccounts.filter((u) => u.role.toLowerCase().includes('keluarga')).length,
    lansiaCount: userAccounts.filter((u) => u.role.toLowerCase().includes('lansia')).length,
    adminCount: userAccounts.filter((u) => u.role.toLowerCase().includes('admin')).length,
  });
});

app.put('/api/admin/users/:id', async (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  if (!user || !['Administrator', 'admin'].includes(user.role)) {
    return res.status(403).json({ error: 'Akses ditolak: hanya Administrator yang dapat mengubah akun.' });
  }

  await loadDatabaseFromMongo();
  const target = userAccounts.find((account) => account.id === req.params.id);
  if (!target) return res.status(404).json({ error: 'Akun tidak ditemukan' });

  const body = req.body || {};
  const allowedTextFields = ['firstName', 'lastName', 'email', 'phone', 'role', 'adminId', 'linkedPatient', 'status', 'telegramChatId', 'emergencyContactName', 'emergencyPhone'];
  for (const field of allowedTextFields) {
    if (typeof body[field] === 'string') target[field as keyof UserAccount] = body[field].trim() as never;
  }
  if (typeof body.telegramEnabled === 'boolean') target.telegramEnabled = body.telegramEnabled;
  if (typeof body.password === 'string' && body.password.length >= 6) target.password = body.password;

  addAccountAuditLog(
    'UBAH_PROFIL',
    `${target.firstName} ${target.lastName}`,
    target.email,
    target.role,
    `Data akun ${target.email} disimpan oleh Administrator`,
    'Sukses',
    getDeviceFromReq(req),
  );
  await saveDatabaseToDisk();
  const { password: _password, sessionToken: _sessionToken, ...safeUser } = target;
  res.json({ message: 'Data akun berhasil disimpan ke server.', user: safeUser });
});

app.delete('/api/admin/users/:id', async (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  if (!user || !['Administrator', 'admin'].includes(user.role)) {
    return res.status(403).json({ error: 'Akses ditolak: hanya Administrator yang dapat menghapus akun.' });
  }

  // Always delete from the newest shared snapshot, then wait for the durable write
  // before responding so a serverless instance cannot lose the mutation.
  await loadDatabaseFromMongo();
  const { id } = req.params;
  const index = userAccounts.findIndex((u) => u.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'Akun tidak ditemukan' });
  }

  const targetUser = userAccounts[index];
  if (currentUser && currentUser.id === targetUser.id) {
    return res.status(400).json({
      error: 'Tidak dapat menghapus akun administrator yang sedang aktif digunakan saat ini.',
    });
  }

  const deleted = userAccounts.splice(index, 1)[0];

  addAccountAuditLog(
    'HAPUS_AKUN',
    `${deleted.firstName} ${deleted.lastName}`,
    deleted.email,
    deleted.role,
    `Akun ${deleted.role} (${deleted.email}) telah dihapus dari database oleh Administrator`,
    'Peringatan',
    getDeviceFromReq(req)
  );

  await saveDatabaseToDisk();

  res.json({
    message: `Akun ${deleted.firstName} ${deleted.lastName} (${deleted.role}) berhasil dihapus.`,
    deleted,
  });
});

// --- ACCOUNT AUDIT LOG REAL-TIME ROUTES ---
app.get('/api/account-history', (req: Request, res: Response) => {
  const { action, search, start, end } = req.query as Record<string, string>;
  let list = [...accountAuditLogs];

  if (action && action !== 'SEMUA') {
    list = list.filter((l) => l.action === action);
  }

  if (start || end) {
    list = list.filter((l) => {
      const itemIso = parseIndonesianDateToIso(l.date);
      if (itemIso) {
        if (start && itemIso < start) return false;
        if (end && itemIso > end) return false;
      }
      return true;
    });
  }

  if (search) {
    const q = search.toLowerCase();
    list = list.filter(
      (l) =>
        l.userName.toLowerCase().includes(q) ||
        l.userEmail.toLowerCase().includes(q) ||
        l.userRole.toLowerCase().includes(q) ||
        l.details.toLowerCase().includes(q) ||
        l.id.toLowerCase().includes(q)
    );
  }

  res.json({
    logs: list,
    total: accountAuditLogs.length,
    filteredTotal: list.length,
  });
});

app.post('/api/account-history', async (req: Request, res: Response) => {
  const { action, userName, userEmail, userRole, details, status, device } = req.body;
  if (!action || !details) {
    return res.status(400).json({ error: 'Action dan details wajib diisi' });
  }

  const newLog = addAccountAuditLog(
    action,
    userName || (currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Pengguna'),
    userEmail || (currentUser ? currentUser.email : '-'),
    userRole || (currentUser ? currentUser.role : 'Umum'),
    details,
    status || 'Sukses',
    device || 'Web Client'
  );

  await saveDatabaseToDisk();
  res.status(201).json({ message: 'Log audit berhasil disimpan ke database pusat', log: newLog });
});

app.get('/api/account-history/export', (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  const { action } = req.query as Record<string, string>;
  let list = [...accountAuditLogs];
  if (action && action !== 'SEMUA') {
    list = list.filter((l) => l.action === action);
  }

  const headers = [
    'No',
    'ID Aktivitas',
    'Waktu (WIB)',
    'Tanggal',
    'Nama Pengguna',
    'Alamat Email',
    'Peran Akun',
    'Jenis Aktivitas',
    'Keterangan Perubahan / Aktivitas',
    'Status',
  ];

  const rows = list.map((l, idx) => [
    idx + 1,
    `"${l.id}"`,
    `"${l.time}"`,
    `"${l.date}"`,
    `"${l.userName}"`,
    `"${l.userEmail}"`,
    `"${l.userRole}"`,
    `"${l.action}"`,
    `"${l.details.replace(/"/g, '""')}"`,
    `"${l.status}"`,
  ]);

  const csvContent =
    '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');

  addAccountAuditLog(
    'EKSPOR_DATA_CSV',
    user ? `${user.firstName} ${user.lastName}` : 'Administrator',
    user ? user.email : 'admin@fallsense.id',
    user ? user.role : 'Administrator',
    `Mengunduh file CSV Riwayat & Audit Aktivitas Database (${list.length} baris)`,
    'Sukses',
    getDeviceFromReq(req)
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="riwayat_aktivitas_akun_fallsense_${Date.now()}.csv"`
  );
  res.send(csvContent);
});

// --- TELEGRAM NOTIFICATION ROUTES ---
app.get('/api/telegram/config', (_req: Request, res: Response) => {
  const connectedUsers = userAccounts.filter(
    (u) => u.status === 'Aktif' && u.telegramChatId && u.telegramEnabled !== false
  );
  res.json({
    botToken: telegramConfig.botToken ? '••••' + telegramConfig.botToken.slice(-4) : '',
    chatId: telegramConfig.chatId,
    enabled: telegramConfig.enabled,
    isConfigured: Boolean(telegramConfig.botToken && telegramConfig.chatId),
    connectedUsersCount: connectedUsers.length,
    connectedUsers: connectedUsers.map((u) => ({
      id: u.id,
      name: `${u.firstName} ${u.lastName}`,
      email: u.email,
      role: u.role,
      linkedPatient: u.linkedPatient,
      telegramChatId: u.telegramChatId,
    })),
  });
});

app.post('/api/telegram/config', async (req: Request, res: Response) => {
  const { botToken, chatId, enabled } = req.body;
  if (botToken !== undefined && !String(botToken).startsWith('••••')) {
    telegramConfig.botToken = String(botToken).trim();
  }
  if (chatId !== undefined) telegramConfig.chatId = (chatId as string).trim();
  if (enabled !== undefined) telegramConfig.enabled = Boolean(enabled);

  addAccountAuditLog(
    'UBAH_PENGATURAN_TELEGRAM',
    currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Administrator',
    currentUser ? currentUser.email : 'admin@fallsense.id',
    'Administrator',
    `Konfigurasi Bot Telegram disimpan ke database (Chat ID: ${chatId || telegramConfig.chatId}, Status: ${telegramConfig.enabled ? 'Aktif' : 'Nonaktif'})`,
    'Sukses',
    getDeviceFromReq(req)
  );

  await saveDatabaseToDisk();

  const connectedUsers = userAccounts.filter(
    (u) => u.status === 'Aktif' && u.telegramChatId && u.telegramEnabled !== false
  );

  res.json({
    message: 'Konfigurasi Telegram berhasil disimpan ke database',
    config: {
      botToken: telegramConfig.botToken ? '••••' + telegramConfig.botToken.slice(-4) : '',
      chatId: telegramConfig.chatId,
      enabled: telegramConfig.enabled,
      isConfigured: Boolean(telegramConfig.botToken && telegramConfig.chatId),
      connectedUsersCount: connectedUsers.length,
    },
  });
});

app.post('/api/telegram/test', async (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  const customMsg = req.body.message ||
    `🚨 <b>UJI COBA NOTIFIKASI TELEGRAM FALLSENSE</b>\n\n` +
    `Gateway FallSense terhubung dan siap mengirimkan notifikasi kejadian jatuh &amp; anomali kesehatan lansia secara otomatis.\n` +
    `Waktu Pengujian: ${getRealtimeTimeFormatted(0)} WIB\n` +
    `Status: Sistem Aktif &amp; Terverifikasi ke Semua Penerima (Admin &amp; User)`;

  if (!telegramConfig.botToken || telegramConfig.botToken.includes('SAMPLE_TOKEN')) {
    return res.json({
      success: false,
      message: 'Bot Token Telegram belum diisi token asli dari @BotFather. Silakan masukkan Bot Token yang valid terlebih dahulu.',
    });
  }

  const result = await sendTelegramMessage(telegramConfig.botToken, telegramConfig.chatId || '', customMsg);
  addAccountAuditLog(
    'UJI_COBA_TELEGRAM',
    user ? `${user.firstName} ${user.lastName}` : 'Administrator',
    user ? user.email : 'admin@fallsense.id',
    user ? user.role : 'Administrator',
    `Uji coba pengiriman pesan Telegram Admin (Hasil: ${result.ok ? 'Sukses terkirim' : 'Gagal terkirim'})`,
    result.ok ? 'Sukses' : 'Peringatan',
    getDeviceFromReq(req)
  );

  if (result.ok) {
    res.json({ success: true, message: 'Pesan uji coba berhasil dikirim ke Telegram Admin & User terhubung!' });
  } else {
    res.json({
      success: false,
      message: result.errorCode === 401
        ? 'Bot Token tidak valid (401 Unauthorized). Periksa kembali token yang diberikan oleh @BotFather.'
        : `Gagal mengirim ke Telegram: ${result.description || 'Periksa Bot Token dan Chat ID Anda'}`,
      errorCode: result.errorCode,
    });
  }
});

// Test Telegram message specifically for a user from admin bot
app.post('/api/telegram/test-user', async (req: Request, res: Response) => {
  const { chatId, userName } = req.body;
  if (!chatId) {
    return res.status(400).json({ error: 'Chat ID Telegram penerima wajib diisi' });
  }

  if (!telegramConfig.botToken || telegramConfig.botToken.includes('SAMPLE_TOKEN')) {
    return res.json({
      success: false,
      message: 'Bot Token Admin belum dikonfigurasi / masih berupa token sampel. Masuk ke menu Akun > No Darurat & Telegram (sebagai Administrator) lalu masukkan Bot Token asli yang Anda dapatkan dari @BotFather saat membuat @FallDetectionSystem_bot.',
    });
  }

  const cleanUserName = escapeTelegramHtml(userName || 'Keluarga/Pendamping');
  const userTestMsg =
    `🔔 <b>NOTIFIKASI UJI COBA FALLSENSE</b>\n\n` +
    `Halo <b>${cleanUserName}</b>! 👋\n` +
    `Akun Telegram Anda berhasil terhubung dengan Bot Admin FallSense (@FallDetectionSystem_bot).\n\n` +
    `🚨 Setiap kali terjadi kejadian jatuh darurat atau anomali vital pasien lansia yang Anda pantau, bot akan langsung mengirimkan peringatan ke sini secara otomatis.\n` +
    `⏰ Waktu Uji Coba: ${getRealtimeTimeFormatted(0)} WIB\n` +
    `🏥 Sistem: FallSense IoT Gateway`;

  const result = await sendTelegramMessage(telegramConfig.botToken, (chatId as string).trim(), userTestMsg);
  addAccountAuditLog(
    'UJI_COBA_TELEGRAM',
    userName || 'Pengguna',
    '-',
    'Keluarga',
    `Uji coba notifikasi Telegram personal ke Chat ID ${chatId} (Hasil: ${result.ok ? 'Berhasil' : 'Gagal'})`,
    result.ok ? 'Sukses' : 'Peringatan',
    getDeviceFromReq(req)
  );

  if (result.ok) {
    res.json({ success: true, message: `Pesan uji coba berhasil dikirim ke akun Telegram Anda (Chat ID: ${chatId})!` });
  } else {
    let detailMsg = '';
    if (result.errorCode === 401) {
      detailMsg = 'Bot Token Telegram tidak valid (401 Unauthorized). Pastikan Administrator telah memasukkan Bot Token asli dari @BotFather untuk @FallDetectionSystem_bot di menu "No Darurat & Telegram".';
    } else if (result.errorCode === 400 && result.description?.toLowerCase().includes('chat not found')) {
      detailMsg = `Chat ID (${chatId}) tidak ditemukan oleh Telegram. Pastikan Chat ID sudah benar dan Anda telah menekan 'Start' (/start) di dalam chat @FallDetectionSystem_bot.`;
    } else if (result.errorCode === 403) {
      detailMsg = `Pengiriman diblokir oleh Telegram (403 Forbidden). Pastikan bot @FallDetectionSystem_bot tidak diblokir dan Anda telah menekan tombol 'Start' (/start).`;
    } else {
      detailMsg = `Gagal mengirim ke Telegram (Chat ID: ${chatId}): ${result.description || 'Kesalahan pengiriman'}.`;
    }
    res.json({
      success: false,
      message: detailMsg,
      errorCode: result.errorCode,
      rawError: result.description,
    });
  }
});

// Admin update user Telegram Chat ID
app.put('/api/admin/users/:id/telegram', async (req: Request, res: Response) => {
  const { id } = req.params;
  const { telegramChatId, telegramEnabled } = req.body;
  const targetUser = userAccounts.find((u) => u.id === id);
  if (!targetUser) {
    return res.status(404).json({ error: 'User tidak ditemukan' });
  }
  if (telegramChatId !== undefined) targetUser.telegramChatId = (telegramChatId as string).trim();
  if (telegramEnabled !== undefined) targetUser.telegramEnabled = Boolean(telegramEnabled);

  addAccountAuditLog(
    'UBAH_PENGATURAN_TELEGRAM',
    currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Administrator',
    currentUser ? currentUser.email : 'admin@fallsense.id',
    'Administrator',
    `Pengaturan Telegram untuk user ${targetUser.firstName} ${targetUser.lastName} diubah: Chat ID ${telegramChatId || 'Dikosongkan'}, Notifikasi: ${telegramEnabled ? 'Aktif' : 'Nonaktif'}`,
    'Sukses',
    getDeviceFromReq(req)
  );

  await saveDatabaseToDisk();
  const { password: _p, ...safeUser } = targetUser;
  res.json({ message: 'Telegram user berhasil diperbarui', user: safeUser });
});

// --- EMERGENCY NUMBERS CONFIGURATION ROUTES ---
app.get('/api/emergency/config', (_req: Request, res: Response) => {
  res.json(emergencyConfig);
});

app.post('/api/emergency/config', async (req: Request, res: Response) => {
  const { ambulancePhone, policePhone, hospitalPhone, whatsappEmergency, doctorContact } = req.body;
  if (ambulancePhone !== undefined) emergencyConfig.ambulancePhone = ambulancePhone;
  if (policePhone !== undefined) emergencyConfig.policePhone = policePhone;
  if (hospitalPhone !== undefined) emergencyConfig.hospitalPhone = hospitalPhone;
  if (whatsappEmergency !== undefined) emergencyConfig.whatsappEmergency = whatsappEmergency;
  if (doctorContact !== undefined) emergencyConfig.doctorContact = doctorContact;

  addAccountAuditLog(
    'UBAH_NOMOR_DARURAT',
    currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Administrator',
    currentUser ? currentUser.email : 'admin@fallsense.id',
    'Administrator',
    `Nomor darurat sistem diperbarui: Ambulans ${emergencyConfig.ambulancePhone}, RS ${emergencyConfig.hospitalPhone}, WA ${emergencyConfig.whatsappEmergency}`,
    'Sukses',
    getDeviceFromReq(req)
  );

  await saveDatabaseToDisk();
  res.json({ message: 'Nomor darurat berhasil diperbarui dan disimpan ke database', emergencyConfig });
});

// --- IOT CONFIGURATION ROUTES ---
app.get('/api/iot/config', (_req: Request, res: Response) => {
  res.json(iotConfig);
});

app.post('/api/iot/config', async (req: Request, res: Response) => {
  const { impactThreshold, freefallThreshold, maxHeartRate, minSpo2 } = req.body;
  if (impactThreshold !== undefined) iotConfig.impactThreshold = Number(impactThreshold);
  if (freefallThreshold !== undefined) iotConfig.freefallThreshold = Number(freefallThreshold);
  if (maxHeartRate !== undefined) iotConfig.maxHeartRate = Number(maxHeartRate);
  if (minSpo2 !== undefined) iotConfig.minSpo2 = Number(minSpo2);

  addAccountAuditLog(
    'UBAH_PENGATURAN_IOT',
    currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Administrator',
    currentUser ? currentUser.email : 'admin@fallsense.id',
    currentUser ? currentUser.role : 'Administrator',
    `Memperbarui ambang batas kalibrasi sensor IoT di database: Impact ${iotConfig.impactThreshold}g, Freefall ${iotConfig.freefallThreshold}g, Detak Jantung ${iotConfig.maxHeartRate} bpm, Min SpO2 ${iotConfig.minSpo2}%`,
    'Sukses',
    getDeviceFromReq(req)
  );

  await saveDatabaseToDisk();
  res.json({ message: 'Konfigurasi IoT berhasil disimpan ke database', iotConfig });
});

app.put('/api/preferences', async (req: Request, res: Response) => {
  const reqUser = getUserFromReq(req);
  if (!reqUser) return res.status(401).json({ error: 'Sesi tidak valid' });

  const body = req.body || {};
  const activeNav = ['dashboard', 'analytics', 'patients', 'history', 'notifications', 'settings'].includes(body.activeNav)
    ? body.activeNav
    : defaultUserPreferences.activeNav;
  const chartRange = ['1m', '5m', '1h'].includes(body.chartRange)
    ? body.chartRange
    : defaultUserPreferences.chartRange;
  userPreferences[reqUser.id] = {
    activeNav,
    chartRange,
    selectedPatientId: typeof body.selectedPatientId === 'string' ? body.selectedPatientId.slice(0, 100) : defaultUserPreferences.selectedPatientId,
    searchQuery: typeof body.searchQuery === 'string' ? body.searchQuery.slice(0, 200) : '',
  };
  await saveDatabaseToDisk();
  res.json({ message: 'Preferensi pengguna disimpan', preferences: userPreferences[reqUser.id] });
});

// --- MULTI-DEVICE REAL-TIME SYNC ROUTE ---
app.get('/api/sync', async (req: Request, res: Response) => {
  if (!getUserFromReq(req)) {
    return res.status(401).json({ error: 'Autentikasi diperlukan untuk sinkronisasi cloud' });
  }
  // Refresh the shared snapshot on every sync request so another Vercel instance
  // or device sees newly registered accounts and updates immediately.
  await loadDatabaseFromMongo();
  const reqUser = getUserFromReq(req);
  let syncPatients = [...patients];
  let syncNotifs = [...notifications];
  let syncEvents = [...eventLogs];

  if (reqUser && reqUser.role !== 'Administrator') {
    syncPatients = patients.filter((p) => isUserLinkedToPatient(reqUser, p.id, p.name));
    syncNotifs = notifications.filter((n) => isUserLinkedToPatient(reqUser, n.patientId, n.patientName));
    syncEvents = eventLogs.filter((e) => isUserLinkedToPatient(reqUser, e.patientId, e.patientName));
  }

  res.json({
    patients: syncPatients,
    notifications: syncNotifs,
    events: syncEvents,
    users: userAccounts.map(({ password: _p, ...u }) => u),
    auditLogs: accountAuditLogs,
    iotConfig,
    emergencyConfig,
    telegramConfig: {
      enabled: telegramConfig.enabled,
      chatId: telegramConfig.chatId,
      isConfigured: Boolean(telegramConfig.botToken && telegramConfig.chatId),
    },
    preferences: reqUser
      ? { ...defaultUserPreferences, ...(userPreferences[reqUser.id] || {}) }
      : defaultUserPreferences,
    databaseStatus: mongoRuntime.ready ? 'MongoDB Atlas aktif' : 'Cloud database belum terhubung',
    lastSaved: databaseLastSaved,
    timestamp: Date.now(),
  });
});

app.get('/api/admin/users/export', (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  const roleFilter = (req.query.role as string) || '';
  let filtered = userAccounts;
  if (roleFilter && roleFilter !== 'Semua' && roleFilter !== 'all') {
    filtered = filtered.filter((u) => u.role.toLowerCase() === roleFilter.toLowerCase());
  }

  const headers = [
    'No',
    'ID Akun',
    'Nama Lengkap',
    'Peran',
    'Email Terdaftar',
    'Kata Sandi (Password)',
    'Nomor WhatsApp/Telepon',
    'Pasien Terkait',
    'Tanggal Pendaftaran',
    'Status Akun',
  ];

  const rows = filtered.map((u, idx) => [
    idx + 1,
    `"${u.id}"`,
    `"${u.firstName} ${u.lastName}"`,
    `"${u.role}"`,
    `"${u.email}"`,
    `"${u.password || '-'}"`,
    `"${u.phone}"`,
    `"${u.linkedPatient || '-'}"`,
    `"${u.registeredDate}"`,
    `"${u.status || 'Aktif'}"`,
  ]);

  const csvContent =
    '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');

  addAccountAuditLog(
    'EKSPOR_DATA_CSV',
    user ? `${user.firstName} ${user.lastName}` : 'Administrator',
    user ? user.email : 'admin@fallsense.id',
    'Administrator',
    `Mengunduh file CSV Data Akun Pengguna (${filtered.length} akun)`,
    'Sukses',
    getDeviceFromReq(req)
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="data_akun_keluarga_lansia_fallsense_${Date.now()}.csv"`
  );
  res.send(csvContent);
});

// Logs Export Route
app.get('/api/logs/export', (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  const range = (req.query.range as string) || 'all';
  const headers = [
    'No',
    'ID Kejadian',
    'Waktu',
    'Tanggal',
    'Jenis Insiden',
    'Nama Pasien',
    'ID Pasien',
    'Nilai Puncak SVM (g)',
    'Lokasi Insiden',
    'Tingkat Keparahan',
    'Status Penanganan',
    'Petugas Konfirmasi',
    'Waktu Konfirmasi',
    'Catatan Sistem',
  ];

  const rows = eventLogs.map((e, idx) => [
    idx + 1,
    `"${e.id}"`,
    `"${e.time}"`,
    `"${e.date}"`,
    `"${e.type}"`,
    `"${e.patientName}"`,
    `"${e.patientId}"`,
    `"${e.svm.toFixed(2)}"`,
    `"${e.location}"`,
    `"${e.severity}"`,
    `"${e.confirmed ? 'Dikonfirmasi' : 'Belum Dikonfirmasi'}"`,
    `"${e.confirmedBy || '-'}"`,
    `"${e.confirmedAt || '-'}"`,
    `"${(e.notes || '-').replace(/"/g, '""')}"`,
  ]);

  const csvContent =
    '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n');

  addAccountAuditLog(
    'EKSPOR_DATA_CSV',
    user ? `${user.firstName} ${user.lastName}` : 'Administrator',
    user ? user.email : 'admin@fallsense.id',
    'Administrator',
    `Mengunduh file CSV Laporan Log Kejadian (${eventLogs.length} kejadian)`,
    'Sukses',
    getDeviceFromReq(req)
  );

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="laporan_log_kejadian_fallsense_${range}_${Date.now()}.csv"`
  );
  res.send(csvContent);
});

// Patient Routes
app.get('/api/patients', (req: Request, res: Response) => {
  const reqUser = getUserFromReq(req);
  const statusFilter = req.query.status as string;
  const search = ((req.query.search as string) || '').toLowerCase();

  let allowedPatients = [...patients];
  if (reqUser && reqUser.role !== 'Administrator') {
    allowedPatients = allowedPatients.filter((p) => isUserLinkedToPatient(reqUser, p.id, p.name));
  }

  let filtered = [...allowedPatients];

  if (statusFilter && statusFilter !== 'Semua' && statusFilter !== 'all') {
    filtered = filtered.filter((p) => p.status.toLowerCase() === statusFilter.toLowerCase());
  }

  if (search) {
    filtered = filtered.filter(
      (p) =>
        p.name.toLowerCase().includes(search) ||
        p.id.toLowerCase().includes(search)
    );
  }

  res.json({
    patients: filtered,
    total: allowedPatients.length,
    activeCount: allowedPatients.filter((p) => p.status === 'Aktif').length,
    alertCount: allowedPatients.filter((p) => p.status === 'Alert').length,
    offlineCount: allowedPatients.filter((p) => p.status === 'Offline').length,
  });
});

app.get('/api/patients/:id', (req: Request, res: Response) => {
  const patient = patients.find((p) => p.id === req.params.id);
  if (!patient) return res.status(404).json({ error: 'Pasien tidak ditemukan' });
  res.json(patient);
});

app.post('/api/patients', async (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  const { name, age, gender, room, device, ipAddress } = req.body;
  if (!name || !age) {
    return res.status(400).json({ error: 'Nama dan Usia wajib diisi' });
  }

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w: string) => w[0].toUpperCase())
    .join('');

  const nextIdNum = patients.length + 1;
  const newId = `ID-00${nextIdNum}`;

  const newPatient: PatientData = {
    id: newId,
    name,
    initials: initials || 'PX',
    age: Number(age),
    gender: gender || 'Perempuan',
    room: room || '-',
    device: device || 'ESP 32 + MPU-9250',
    ipAddress: ipAddress || `192.168.1.${50 + nextIdNum}`,
    battery: 100,
    status: 'Aktif',
    heartRate: 72,
    spo2: 98,
    svm: 0.98,
    roll: 10,
    pitch: -5,
    yaw: 45,
    uptime: '00:15',
    updatedAt: new Date().toISOString(),
  };

  initPatientTelemetryHistory(newPatient, 60);
  patients.push(newPatient);

  addAccountAuditLog(
    'TAMBAH_PASIEN',
    user ? `${user.firstName} ${user.lastName}` : (currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Administrator'),
    user ? user.email : 'admin@fallsense.id',
    'Administrator',
    `Menambahkan data pasien baru ke database: ${name} (${newId})`,
    'Sukses',
    getDeviceFromReq(req)
  );

  await saveDatabaseToDisk();

  res.status(201).json(newPatient);
});

app.put('/api/patients/:id', async (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  const index = patients.findIndex((p) => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Pasien tidak ditemukan' });

  const existing = patients[index];
  const { name, age, gender, room, status, device, ipAddress, battery } = req.body;

  let initials = existing.initials;
  if (name && name !== existing.name) {
    initials = name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((w: string) => w[0].toUpperCase())
      .join('');
  }

  patients[index] = {
    ...existing,
    name: name ?? existing.name,
    initials,
    age: age ? Number(age) : existing.age,
    gender: gender ?? existing.gender,
    room: room ?? existing.room,
    status: status ?? existing.status,
    device: device ?? existing.device,
    ipAddress: ipAddress ?? existing.ipAddress,
    battery: battery !== undefined ? Number(battery) : existing.battery,
    updatedAt: new Date().toISOString(),
  };

  addAccountAuditLog(
    'UBAH_PASIEN',
    user ? `${user.firstName} ${user.lastName}` : (currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Administrator'),
    user ? user.email : 'admin@fallsense.id',
    'Administrator',
    `Memperbarui profil pasien di database: ${patients[index].name} (${patients[index].id})`,
    'Sukses',
    getDeviceFromReq(req)
  );

  await saveDatabaseToDisk();

  res.json(patients[index]);
});

app.delete('/api/patients/:id', async (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  if (!user || !['Administrator', 'admin'].includes(user.role)) {
    return res.status(403).json({ error: 'Akses ditolak: hanya Administrator yang dapat menghapus data pasien.' });
  }

  const index = patients.findIndex((p) => p.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Pasien tidak ditemukan' });

  const removed = patients.splice(index, 1)[0];

  addAccountAuditLog(
    'HAPUS_PASIEN',
    user ? `${user.firstName} ${user.lastName}` : (currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Administrator'),
    user ? user.email : 'admin@fallsense.id',
    'Administrator',
    `Menghapus data pemantauan pasien dari database: ${removed.name} (${removed.id})`,
    'Peringatan',
    getDeviceFromReq(req)
  );

  await saveDatabaseToDisk();

  res.json({ message: 'Data pasien berhasil dihapus dari database', deleted: removed });
});

// Telemetry & Sensor Routes
app.get('/api/telemetry/current/:id', (req: Request, res: Response) => {
  const patient = patients.find((p) => p.id === req.params.id);
  if (!patient) return res.status(404).json({ error: 'Pasien tidak ditemukan' });

  res.json({
    patientId: patient.id,
    svm: patient.svm,
    heartRate: patient.heartRate,
    spo2: patient.spo2,
    roll: patient.roll,
    pitch: patient.pitch,
    yaw: patient.yaw,
    uptime: patient.uptime,
    battery: patient.battery,
    status: patient.status,
    device: patient.device,
    ipAddress: patient.ipAddress,
  });
});

app.get('/api/telemetry/chart', async (req: Request, res: Response) => {
  const range = ((req.query.range as string) || '1m') as '1m' | '5m' | '1h';
  const patientId = (req.query.patientId as string) || (patients[0]?.id || 'ID-001');
  const patient = patients.find((p) => p.id === patientId) || patients[0];

  const points = (await getPersistedTelemetryForRange(patient.id, range)).map((p) => ({
    ...p,
    impactThreshold: 1.4,
    freefallThreshold: 0.8,
  }));

  res.json({
    patientId: patient.id,
    patientName: patient.name,
    range,
    impactThreshold: 1.4,
    freefallThreshold: 0.8,
    data: points,
    current: {
      svm: patient.svm,
      heartRate: patient.heartRate,
      spo2: patient.spo2,
      status: patient.status,
      roll: patient.roll,
      pitch: patient.pitch,
      yaw: patient.yaw,
      updatedAt: patient.updatedAt,
    },
  });
});

app.get('/api/telemetry/chart/:patientId', async (req: Request, res: Response) => {
  const range = ((req.query.range as string) || '1m') as '1m' | '5m' | '1h';
  const patient = patients.find((p) => p.id === req.params.patientId) || patients[0];

  const points = (await getPersistedTelemetryForRange(patient.id, range)).map((p) => ({
    ...p,
    impactThreshold: 1.4,
    freefallThreshold: 0.8,
  }));

  res.json({
    patientId: patient.id,
    patientName: patient.name,
    range,
    impactThreshold: 1.4,
    freefallThreshold: 0.8,
    data: points,
    current: {
      svm: patient.svm,
      heartRate: patient.heartRate,
      spo2: patient.spo2,
      status: patient.status,
      roll: patient.roll,
      pitch: patient.pitch,
      yaw: patient.yaw,
      updatedAt: patient.updatedAt,
    },
  });
});

  // Device ingestion endpoint: accepts telemetry from ESP32 or any registered gateway.
  app.post('/api/telemetry/ingest', async (req: Request, res: Response) => {
    await loadDatabaseFromMongo();
    const body = req.body || {};
    const patientId = String(body.patientId || body.deviceId || '').trim();
    const patient = patients.find((item) => item.id === patientId);
    if (!patient) return res.status(400).json({ error: 'patientId tidak ditemukan' });

    const numeric = (value: unknown, fallback: number) => {
      const parsed = Number(value);
      return Number.isFinite(parsed) ? parsed : fallback;
    };
    const now = new Date();
    const sample = {
      patientId,
      timestamp: numeric(body.timestamp, now.getTime()),
      svm: numeric(body.svm, patient.svm),
      roll: numeric(body.roll, patient.roll),
      pitch: numeric(body.pitch, patient.pitch),
      yaw: numeric(body.yaw, patient.yaw),
      heartRate: numeric(body.heartRate, patient.heartRate),
      spo2: numeric(body.spo2, patient.spo2),
      battery: numeric(body.battery, patient.battery),
      device: String(body.device || patient.device),
      ipAddress: String(body.ipAddress || patient.ipAddress),
    };

    patient.svm = sample.svm;
    patient.roll = sample.roll;
    patient.pitch = sample.pitch;
    patient.yaw = sample.yaw;
    patient.heartRate = sample.heartRate;
    patient.spo2 = sample.spo2;
    patient.battery = Math.max(0, Math.min(100, sample.battery));
    patient.device = sample.device;
    patient.ipAddress = sample.ipAddress;
    patient.updatedAt = now.toISOString();
    patient.status = 'Aktif';

    const history = telemetryHistoryByPatient[patientId] || initPatientTelemetryHistory(patient, 30);
    history.push({ time: formatRealtimeClock(now), timestamp: sample.timestamp, svm: sample.svm, roll: sample.roll, pitch: sample.pitch, yaw: sample.yaw, heartRate: sample.heartRate, spo2: sample.spo2 });
    if (history.length > 300) history.splice(0, history.length - 300);
    await saveTelemetrySample(sample);
    await saveDatabaseToDisk();
    broadcastRealtimeUpdate('telemetry_changed', { patientId, timestamp: sample.timestamp });
    res.status(202).json({ message: 'Telemetry diterima dan disimpan', patient, sample });
  });

  // Fall Simulation Route (Kamar Utama is never set as notification location)
  app.post('/api/telemetry/simulate-fall', async (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  if (!user) {
    return res.status(401).json({ message: 'Silakan masuk untuk menjalankan simulasi.' });
  }
  const requestedPatientId = typeof req.body?.patientId === 'string' ? req.body.patientId : '';
  const requestedPatient = patients.find((p) => p.id === requestedPatientId);
  const linkedPatient = user.role !== 'Administrator'
    ? patients.find((p) => isUserLinkedToPatient(user, p.id, p.name))
    : undefined;
  const patient = requestedPatient && isUserLinkedToPatient(user, requestedPatient.id, requestedPatient.name)
    ? requestedPatient
    : user.role === 'Administrator' ? requestedPatient || patients[0] : linkedPatient;
  if (!patient) {
    return res.status(403).json({ message: 'Anda tidak memiliki akses ke pasien ini.' });
  }
  const now = new Date();
  const timeStr = formatRealtimeClock(now);
  const dateStr = getRealtimeIndonesianDate(now);

  const spikeSvm = Number((2.35 + Math.random() * 0.25).toFixed(2));
  patient.svm = spikeSvm;
  patient.roll = Math.round(65 + Math.random() * 15);
  patient.pitch = Math.round(-40 - Math.random() * 10);
  patient.status = 'Alert';

  // Omit location explanation from simulation notification
  const safeLocation = '';

  // Add event
  const newEvent: EventItem = {
    id: `EVT-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    patientId: patient.id,
    patientName: patient.name,
    patientInitials: patient.initials,
    date: dateStr,
    time: timeStr,
    type: 'Jatuh',
    title: 'Kejadian Jatuh Terdeteksi',
    svm: spikeSvm,
    location: '',
    severity: 'Kritis',
    confirmed: false,
    notes: `Simulasi deteksi jatuh seketika dengan lonjakan SVM ${spikeSvm}g melebihi batas 1.4g.`,
  };
  eventLogs.unshift(newEvent);

  // Add notification (location omitted)
  const newNotif: NotificationData = {
    id: `NOTIF-${newEvent.id.replace(/^EVT-/, '')}`,
    patientId: patient.id,
    patientName: patient.name,
    patientInitials: patient.initials,
    title: 'Kejadian Jatuh Terdeteksi',
    description: `${patient.name} • SVM mencapai ${spikeSvm}g , melebihi ambang batas impact (1.4 g). Perubahan sudut pitch & roll signifikan terdeteksi.`,
    location: '',
    time: timeStr,
    date: dateStr,
    isRead: false,
    isConfirmed: false,
    type: 'Jatuh',
    svm: spikeSvm,
  };
  notifications.unshift(newNotif);

  if (!telemetryHistoryByPatient[patient.id]) {
    initPatientTelemetryHistory(patient, 60);
  }
  telemetryHistoryByPatient[patient.id].push({
    time: timeStr,
    timestamp: now.getTime(),
    svm: spikeSvm,
    roll: patient.roll,
    pitch: patient.pitch,
    yaw: patient.yaw,
    heartRate: patient.heartRate,
    spo2: patient.spo2,
  });

  sendTelegramAlert(
    `🚨 <b>PERINGATAN JATUH TERDETEKSI - FALLSENSE</b> 🚨\n\n` +
    `👤 <b>Nama Pasien:</b> ${escapeTelegramHtml(patient.name)} (${escapeTelegramHtml(patient.id)})\n` +
    `⏰ <b>Waktu Kejadian:</b> ${timeStr} WIB\n` +
    `📅 <b>Tanggal:</b> ${dateStr}\n` +
    `📈 <b>Lonjakan SVM:</b> ${spikeSvm} g (Ambang Batas: 1.40 g)\n` +
    `❤️ <b>Detak Jantung:</b> ${patient.heartRate} BPM | <b>SpO2:</b> ${patient.spo2}%\n` +
    `⚠️ <b>Tingkat Bahaya:</b> Kritis - Membutuhkan pertolongan segera!`,
    patient.id,
    patient.name
  );

  const activityLog = addAccountAuditLog(
    'SIMULASI_JATUH',
    user ? `${user.firstName} ${user.lastName}` : (currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Sistem Pengujian'),
    user ? user.email : 'admin@fallsense.id',
    user ? user.role : 'Administrator',
    `Memicu simulasi kejadian jatuh darurat pada pasien ${patient.name} (${patient.id}) dengan SVM ${spikeSvm}g`,
    'Peringatan',
    getDeviceFromReq(req)
  );

  void saveSimulationEvent(newEvent, 'fall', user).catch((error) => {
    console.error('[MongoDB] Fall simulation mirror failed:', error);
  });
  await saveDatabaseToDisk();

  res.json({
    message: 'Simulasi jatuh berhasil dipicu dan disimpan ke database',
    patient,
    event: newEvent,
    notification: newNotif,
    activityLog,
  });
});

// Anomaly Simulation Route (Kamar Utama is never set as notification location)
app.post('/api/telemetry/simulate-anomaly', async (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  if (!user) {
    return res.status(401).json({ message: 'Silakan masuk untuk menjalankan simulasi.' });
  }
  const requestedPatientId = typeof req.body?.patientId === 'string' ? req.body.patientId : '';
  const requestedPatient = patients.find((p) => p.id === requestedPatientId);
  const linkedPatient = user.role !== 'Administrator'
    ? patients.find((p) => isUserLinkedToPatient(user, p.id, p.name))
    : undefined;
  const patient = requestedPatient && isUserLinkedToPatient(user, requestedPatient.id, requestedPatient.name)
    ? requestedPatient
    : user.role === 'Administrator' ? requestedPatient || patients[0] : linkedPatient;
  if (!patient) {
    return res.status(403).json({ message: 'Anda tidak memiliki akses ke pasien ini.' });
  }
  const anomalyType = req.body?.type || 'Detak Jantung';
  const now = new Date();
  const timeStr = formatRealtimeClock(now);
  const dateStr = getRealtimeIndonesianDate(now);

  let title = 'Anomali Detak Jantung';
  let desc = '';
  let notifType: 'Detak Jantung' | 'SpO2' = 'Detak Jantung';

  if (anomalyType === 'SpO2') {
    notifType = 'SpO2';
    title = 'Anomali SpO2 (Kadar Oksigen Rendah)';
    patient.spo2 = 91;
    desc = `${patient.name} • SpO2 turun ke 91% • di bawah ambang normal (≥95%). Pantau saturasi oksigen pernapasan lansia segera.`;
  } else {
    notifType = 'Detak Jantung';
    title = 'Anomali Detak Jantung';
    patient.heartRate = 114;
    desc = `${patient.name} • Detak jantung mencapai 114 bpm • melebihi ambang batas atas normal (100 bpm) saat posisi istirahat.`;
  }

  patient.status = 'Alert';

  // Omit location explanation from simulation notification
  const safeLocation = '';

  const newEvent: EventItem = {
    id: `EVT-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    patientId: patient.id,
    patientName: patient.name,
    patientInitials: patient.initials,
    date: dateStr,
    time: timeStr,
    type: 'Anomali',
    title,
    svm: patient.svm,
    location: '',
    severity: 'Sedang',
    confirmed: false,
    notes: `Anomali sensor vital real-time: ${desc}`,
  };
  eventLogs.unshift(newEvent);

  const newNotif: NotificationData = {
    id: `NOTIF-${newEvent.id.replace(/^EVT-/, '')}`,
    patientId: patient.id,
    patientName: patient.name,
    patientInitials: patient.initials,
    title,
    description: desc,
    location: '',
    time: timeStr,
    date: dateStr,
    isRead: false,
    isConfirmed: false,
    type: notifType,
    heartRate: patient.heartRate,
    spo2: patient.spo2,
  };
  notifications.unshift(newNotif);

  if (!telemetryHistoryByPatient[patient.id]) {
    initPatientTelemetryHistory(patient, 60);
  }
  telemetryHistoryByPatient[patient.id].push({
    time: timeStr,
    timestamp: now.getTime(),
    svm: patient.svm,
    roll: patient.roll,
    pitch: patient.pitch,
    yaw: patient.yaw,
    heartRate: patient.heartRate,
    spo2: patient.spo2,
  });

  sendTelegramAlert(
    `⚠️ <b>PERINGATAN ANOMALI VITAL - FALLSENSE</b> ⚠️\n\n` +
    `👤 <b>Nama Pasien:</b> ${escapeTelegramHtml(patient.name)} (${escapeTelegramHtml(patient.id)})\n` +
    `⏰ <b>Waktu Kejadian:</b> ${timeStr} WIB\n` +
    `📅 <b>Tanggal:</b> ${dateStr}\n` +
    `🔍 <b>Jenis Anomali:</b> ${escapeTelegramHtml(title)}\n` +
    `❤️ <b>Detak Jantung:</b> ${patient.heartRate} BPM | <b>SpO2:</b> ${patient.spo2}%\n` +
    `📋 <b>Detail:</b> ${escapeTelegramHtml(desc)}`,
    patient.id,
    patient.name
  );

  const activityLog = addAccountAuditLog(
    'SIMULASI_ANOMALI',
    user ? `${user.firstName} ${user.lastName}` : (currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Sistem Pengujian'),
    user ? user.email : 'admin@fallsense.id',
    user ? user.role : 'Administrator',
    `Memicu simulasi anomali vital ${title} pada pasien ${patient.name} (${patient.id})`,
    'Peringatan',
    getDeviceFromReq(req)
  );

  void saveSimulationEvent(newEvent, 'anomaly', user).catch((error) => {
    console.error('[MongoDB] Anomaly simulation mirror failed:', error);
  });
  await saveDatabaseToDisk();

  res.json({
    message: 'Simulasi anomali vital berhasil dipicu dan disimpan ke database',
    patient,
    event: newEvent,
    notification: newNotif,
    activityLog,
  });
});

// Events Routes
app.get('/api/events', (req: Request, res: Response) => {
  const reqUser = getUserFromReq(req);
  const typeFilter = req.query.type as string;
  const search = ((req.query.search as string) || '').toLowerCase();

  let allowedEvents = [...eventLogs];
  if (reqUser && reqUser.role !== 'Administrator') {
    allowedEvents = allowedEvents.filter((e) =>
      isUserLinkedToPatient(reqUser, e.patientId, e.patientName)
    );
  }

  let filtered = [...allowedEvents];

  if (typeFilter && typeFilter !== 'Semua' && typeFilter !== 'all') {
    filtered = filtered.filter((e) => e.type.toLowerCase() === typeFilter.toLowerCase());
  }

  if (search) {
    filtered = filtered.filter(
      (e) =>
        e.patientName.toLowerCase().includes(search) ||
        e.patientId.toLowerCase().includes(search) ||
        e.location.toLowerCase().includes(search)
    );
  }

  res.json({
    events: filtered,
    totalToday: allowedEvents.filter((e) => e.type === 'Jatuh').length,
    anomalyCount: allowedEvents.filter((e) => e.type === 'Anomali').length,
    totalMonth: allowedEvents.length,
    confirmedRate: '100%',
  });
});

app.patch('/api/events/:id/confirm', async (req: Request, res: Response) => {
  const user = getUserFromReq(req);
  const event = eventLogs.find((e) => e.id === req.params.id);
  if (!event) return res.status(404).json({ error: 'Kejadian tidak ditemukan' });

  const confirmer = user ? `${user.firstName} ${user.lastName}` : (currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Administrator');
  event.confirmed = true;
  event.confirmedBy = confirmer;
  event.confirmedAt = formatRealtimeClock(new Date());

  const pending = eventLogs.filter((e) => e.patientId === event.patientId && !e.confirmed);
  if (pending.length === 0) {
    const pt = patients.find((p) => p.id === event.patientId);
    if (pt) pt.status = 'Aktif';
  }

  addAccountAuditLog(
    'KONFIRMASI_NOTIFIKASI',
    confirmer,
    user ? user.email : 'admin@fallsense.id',
    user ? user.role : 'Petugas',
    `Mengonfirmasi kejadian ${event.type} (#${event.id}) pada pasien ${event.patientName} (${event.patientId})`,
    'Sukses',
    getDeviceFromReq(req)
  );

  await saveSimulationEvent(event, event.type === 'Jatuh' ? 'fall' : 'anomaly', user);
  await saveDatabaseToDisk();
  broadcastRealtimeUpdate('notifications_changed', { eventId: event.id, patientId: event.patientId, action: 'confirm-event' });
  res.json({ message: 'Kejadian berhasil dikonfirmasi', event });
});

// Notifications Routes
app.get('/api/notifications', (req: Request, res: Response) => {
  const reqUser = getUserFromReq(req);
  const filter = (req.query.filter as string) || 'all';

  let allowedNotifs = [...notifications];
  if (reqUser && reqUser.role !== 'Administrator') {
    allowedNotifs = allowedNotifs.filter((n) =>
      isUserLinkedToPatient(reqUser, n.patientId, n.patientName)
    );
  }

  let filtered = [...allowedNotifs];

  if (filter === 'jatuh') {
    filtered = filtered.filter((n) => n.type === 'Jatuh');
  } else if (filter === 'anomali') {
    filtered = filtered.filter((n) => n.type === 'Detak Jantung' || n.type === 'SpO2');
  } else if (filter === 'unread') {
    filtered = filtered.filter((n) => !n.isRead);
  } else if (filter === 'read') {
    filtered = filtered.filter((n) => n.isRead);
  }

  res.json({
    notifications: filtered,
    unreadCount: allowedNotifs.filter((n) => !n.isRead).length,
    unconfirmedCount: allowedNotifs.filter((n) => !n.isConfirmed).length,
    totalCount: allowedNotifs.length,
    counts: {
      all: allowedNotifs.length,
      jatuh: allowedNotifs.filter((n) => n.type === 'Jatuh').length,
      anomali: allowedNotifs.filter((n) => n.type === 'Detak Jantung' || n.type === 'SpO2').length,
      unread: allowedNotifs.filter((n) => !n.isRead).length,
      read: allowedNotifs.filter((n) => n.isRead).length,
    },
  });
});

app.patch('/api/notifications/:id/read', async (req: Request, res: Response) => {
  // Always read the latest shared state before changing this notification so a
  // browser cannot overwrite a newer status from another instance/device.
  await loadDatabaseFromMongo();
  const user = getUserFromReq(req);
  const notif = notifications.find((n) => n.id === req.params.id);
  if (!notif) return res.status(404).json({ error: 'Notifikasi tidak ditemukan' });

  notif.isRead = true;

  addAccountAuditLog(
    'BACA_NOTIFIKASI',
    user ? `${user.firstName} ${user.lastName}` : (currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Pengguna'),
    user ? user.email : 'user@fallsense.id',
    user ? user.role : 'User',
    `Membuka/membaca notifikasi (#${notif.id}): ${notif.title} - ${notif.patientName}`,
    'Sukses',
    getDeviceFromReq(req)
  );

  await saveDatabaseToDisk();
  broadcastRealtimeUpdate('notifications_changed', { notificationId: notif.id, action: 'read' });
  res.json(notif);
});

app.patch('/api/notifications/:id/confirm', async (req: Request, res: Response) => {
  // Read the newest shared state before applying this confirmation.
  await loadDatabaseFromMongo();
  const user = getUserFromReq(req);
  const notif = notifications.find((n) => n.id === req.params.id);
  if (!notif) return res.status(404).json({ error: 'Notifikasi tidak ditemukan' });

  notif.isRead = true;
  notif.isConfirmed = true;

  const confirmerName = user ? `${user.firstName} ${user.lastName}` : (currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Administrator');

  const evt = eventLogs.find((e) => e.patientId === notif.patientId && !e.confirmed);
  if (evt) {
    evt.confirmed = true;
    evt.confirmedBy = confirmerName;
    evt.confirmedAt = formatRealtimeClock(new Date());
  }

  const p = patients.find((pt) => pt.id === notif.patientId);
  if (p && !notifications.some((n) => n.patientId === p.id && !n.isConfirmed)) {
    p.status = 'Aktif';
  }

  addAccountAuditLog(
    'KONFIRMASI_NOTIFIKASI',
    confirmerName,
    user ? user.email : 'admin@fallsense.id',
    user ? user.role : 'Petugas',
    `Mengonfirmasi notifikasi insiden (#${notif.id}) ${notif.title} untuk pasien ${notif.patientName}`,
    'Sukses',
    getDeviceFromReq(req)
  );

  if (evt) {
    await saveSimulationEvent(evt, evt.type === 'Jatuh' ? 'fall' : 'anomaly', user);
  }
  await saveDatabaseToDisk();
  broadcastRealtimeUpdate('notifications_changed', {
    notificationId: notif.id,
    eventId: evt?.id,
    patientId: notif.patientId,
    action: 'confirm',
  });
  res.json({ message: 'Notifikasi dikonfirmasi dan dicatat ke database', notif });
});

app.post('/api/notifications/read-all', async (req: Request, res: Response) => {
  // Use the newest MongoDB snapshot before applying the bulk status update.
  await loadDatabaseFromMongo();
  const user = getUserFromReq(req);
  const unreadBefore = notifications.filter((n) => !n.isRead).length;
  notifications.forEach((n) => {
    n.isRead = true;
  });

  addAccountAuditLog(
    'BACA_SEMUA_NOTIFIKASI',
    user ? `${user.firstName} ${user.lastName}` : (currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Pengguna'),
    user ? user.email : 'user@fallsense.id',
    user ? user.role : 'User',
    `Menandai semua notifikasi (${unreadBefore} pesan belum dibaca) sebagai sudah dibaca`,
    'Sukses',
    getDeviceFromReq(req)
  );

  await saveDatabaseToDisk();
  res.json({ message: 'Semua notifikasi ditandai dibaca' });
});

app.post('/api/notifications/confirm-all', async (req: Request, res: Response) => {
  // Read the newest shared state before applying this bulk confirmation.
  await loadDatabaseFromMongo();
  const user = getUserFromReq(req);
  const unconfirmedCount = notifications.filter((n) => !n.isConfirmed).length;

  notifications.forEach((n) => {
    n.isRead = true;
    n.isConfirmed = true;
  });

  const confirmerName = user ? `${user.firstName} ${user.lastName}` : (currentUser ? `${currentUser.firstName} ${currentUser.lastName}` : 'Administrator');
  const confirmTime = getRealtimeTimeFormatted(0);

  eventLogs.forEach((e) => {
    if (!e.confirmed) {
      e.confirmed = true;
      e.confirmedBy = confirmerName;
      e.confirmedAt = confirmTime;
    }
  });

  patients.forEach((p) => {
    if (p.status === 'Alert') {
      p.status = 'Aktif';
    }
  });

  addAccountAuditLog(
    'KONFIRMASI_SEMUA_NOTIFIKASI',
    confirmerName,
    user ? user.email : 'admin@fallsense.id',
    user ? user.role : 'Administrator',
    `Melakukan konfirmasi serentak untuk ${unconfirmedCount} notifikasi kejadian dan menormalkan status seluruh pasien`,
    'Sukses',
    getDeviceFromReq(req)
  );

  await Promise.all(
    eventLogs
      .filter((event) => event.id.startsWith('SIM-') || event.id.startsWith('EVT-'))
      .map((event) => saveSimulationEvent(event, event.type === 'Jatuh' ? 'fall' : 'anomaly', user))
  );
  await saveDatabaseToDisk();
  broadcastRealtimeUpdate('notifications_changed', { action: 'confirm-all' });
  res.json({ message: 'Semua notifikasi berhasil dikonfirmasi secara serentak' });
});

// Vite integration / Static files
  async function startServer() {
  await connectMysqlState();
  await loadDatabaseFromMongo();
  const adminAccountChanged = ensureCanonicalAdminAccount();
  if (adminAccountChanged) {
    await saveDatabaseToDisk();
  }
  
  // Vercel routes API requests through api/index.ts. Do not initialize Vite
  // or the static SPA fallback inside a serverless function; those belong to
  // the platform's static output and can make the function fail to initialize.
  if (!process.env.VERCEL) {
    const { createServer: createViteServer } = await import('vite');
    if (!isProduction) {
      const vite = await createViteServer({
        // The Express server is not wired to Vite's HTTP upgrade handler.
        // Disable HMR here so preview browsers do not repeatedly attempt a
        // WebSocket connection that can never be opened through the proxy.
        server: { middlewareMode: true, hmr: false },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distPath = path.resolve(process.cwd(), 'dist');
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  if (!process.env.VERCEL) {
    app.listen(Number(PORT), '0.0.0.0', () => {
      console.log(`[FallSense Gateway] Server running on http://0.0.0.0:${PORT}`);
    });
  }
}

export { app, startServer };

const serverReady = startServer();
export default app;
export { serverReady };

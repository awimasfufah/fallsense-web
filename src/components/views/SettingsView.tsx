import React, { useState, useEffect } from 'react';
import { UserProfile, RegisteredUserAccount, DatabaseStatus } from '../../types';
import { ApiService } from '../../services/api';
import { downloadCsv } from '../../utils/csv';
import {
  User,
  Shield,
  Info,
  Cpu,
  GraduationCap,
  Save,
  Trash2,
  CheckCircle,
  Sliders,
  PhoneCall,
  BookOpen,
  Radio,
  Activity,
  Heart,
  HelpCircle,
  Lock,
  Users,
  Download,
  AlertTriangle,
  Search,
  FileSpreadsheet,
  UserCheck,
  Eye,
  EyeOff,
  Copy,
  Check,
  MessageSquare,
  Send,
  Database,
  RefreshCw,
  HardDrive,
  Server,
  FileText,
} from 'lucide-react';
import { isRoleAdmin, isRoleKeluarga, isRoleLansia } from '../../utils/rbac';
import { DeleteConfirmModal } from '../modals/DeleteConfirmModal';
import { useRealtimeClock } from '../../hooks/useRealtimeClock';

interface SettingsViewProps {
  currentUser: UserProfile;
  onUpdateProfile: (data: Partial<UserProfile>) => Promise<void>;
  onChangePassword: (current: string, next: string, confirm: string) => Promise<void>;
  onNavigate?: (nav: any) => void;
}

// Fallback seed of registered users with plain-text passwords accessible to administrator
const fallbackRegisteredUsers: RegisteredUserAccount[] = [
  {
    id: 'USR-01',
    firstName: 'Awi',
    lastName: 'Masfufah',
    email: 'awi.masfufah@fallsense.my.id',
    password: 'admin123',
    phone: '085780001740',
    role: 'Administrator',
    adminId: 'ADM-122490031',
    registeredDate: '06 Oktober 2026',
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
    registeredDate: '06 Oktober 2026',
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
    registeredDate: '06 Oktober 2026',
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
    registeredDate: '05 Oktober 2026',
    linkedPatient: 'Lintang Layli Pangestu (ID-003)',
    status: 'Aktif',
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
    registeredDate: '06 Oktober 2026',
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
    registeredDate: '05 Oktober 2026',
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
    registeredDate: '05 Oktober 2026',
    linkedPatient: 'Nastiti Dyah Ayu Gantari (ID-005)',
    status: 'Aktif',
  },
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  currentUser,
  onUpdateProfile,
  onChangePassword,
  onNavigate,
}) => {
  const { date: currentDate, time: currentTime } = useRealtimeClock();
  const isAdmin = isRoleAdmin(currentUser.role);
  const isKeluarga = isRoleKeluarga(currentUser.role);

  // Subtabs state
  const [activeSubTab, setActiveSubTab] = useState<string>('profile');

  // Security guard: ensure non-admin users cannot access admin-only subtabs (Database & Penyimpanan, Data Akun & Password)
  useEffect(() => {
    if (!isAdmin && (activeSubTab === 'database' || activeSubTab === 'registered-users')) {
      setActiveSubTab('profile');
    }
  }, [isAdmin, activeSubTab]);

  // Database status and management states (Khusus Administrator)
  const [dbStatus, setDbStatus] = useState<DatabaseStatus | null>(null);
  const [dbLoading, setDbLoading] = useState(false);
  const [dbVerifyLoading, setDbVerifyLoading] = useState(false);
  const [dbToast, setDbToast] = useState<string | null>(null);

  // Profile Form state
  const [firstName, setFirstName] = useState(currentUser.firstName);
  const [lastName, setLastName] = useState(currentUser.lastName);
  const [email, setEmail] = useState(currentUser.email);
  const [phone, setPhone] = useState(currentUser.phone);
  const [profileSaved, setProfileSaved] = useState(false);

  // Password Form state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState<{ text: string; error?: boolean } | null>(null);

  // Admin Delete Notice
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null);
  const [confirmDeleteActive, setConfirmDeleteActive] = useState(false);

  // Admin IoT Threshold settings state
  const [impactThreshold, setImpactThreshold] = useState('1.40');
  const [freefallThreshold, setFreefallThreshold] = useState('0.80');
  const [maxHeartRate, setMaxHeartRate] = useState('100');
  const [minSpo2, setMinSpo2] = useState('95');
  const [iotSaved, setIotSaved] = useState(false);

  // Telegram Integration State (Admin Bot)
  const [telegramBotToken, setTelegramBotToken] = useState('');
  const [telegramChatId, setTelegramChatId] = useState('');
  const [telegramEnabled, setTelegramEnabled] = useState(true);
  const [telegramSaved, setTelegramSaved] = useState(false);
  const [telegramTestLoading, setTelegramTestLoading] = useState(false);
  const [telegramTestResult, setTelegramTestResult] = useState<string | null>(null);
  const [connectedUsersList, setConnectedUsersList] = useState<Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    linkedPatient?: string;
    telegramChatId?: string;
  }>>([]);

  // User Personal Telegram Notification State (For Keluarga, Lansia & Admin)
  const [userTelegramChatId, setUserTelegramChatId] = useState(currentUser.telegramChatId || '');
  const [userTelegramEnabled, setUserTelegramEnabled] = useState(currentUser.telegramEnabled !== false);
  const [userTelegramSaved, setUserTelegramSaved] = useState(false);
  const [userTelegramTesting, setUserTelegramTesting] = useState(false);
  const [userTelegramTestResult, setUserTelegramTestResult] = useState<string | null>(null);

  // Admin Modal: Edit User Telegram Chat ID
  const [editingTelegramUser, setEditingTelegramUser] = useState<RegisteredUserAccount | null>(null);
  const [editTelegramChatId, setEditTelegramChatId] = useState('');
  const [editTelegramEnabled, setEditTelegramEnabled] = useState(true);
  const [editTelegramSaving, setEditTelegramSaving] = useState(false);
  const [editTelegramModalResult, setEditTelegramModalResult] = useState<string | null>(null);

  // Emergency Phone Numbers Configuration State
  const [ambulanceNumber, setAmbulanceNumber] = useState('119');
  const [policeNumber, setPoliceNumber] = useState('110');
  const [hospitalNumber, setHospitalNumber] = useState('(021) 500-119');
  const [whatsappNumber, setWhatsappNumber] = useState('085780001740');
  const [doctorContact, setDoctorContact] = useState('Dr. Kisna Pertiwi, M.Si. / Yusuf Affandi, S.Pd., M.Sc.');
  const [emergencyConfigSaved, setEmergencyConfigSaved] = useState(false);

  // Keluarga / Lansia emergency contacts state
  const [emergencyContactName, setEmergencyContactName] = useState(currentUser.emergencyContactName || '');
  const [emergencyPhone, setEmergencyPhone] = useState(currentUser.emergencyPhone || '');
  const [emergencySaved, setEmergencySaved] = useState(false);

  // Admin User Accounts state & password reveal control
  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUserAccount[]>([]);
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'Semua' | 'Keluarga' | 'Lansia'>('Semua');
  const [downloadToast, setDownloadToast] = useState<string | null>(null);
  const [showAllPasswords, setShowAllPasswords] = useState(false);
  const [revealedPasswords, setRevealedPasswords] = useState<Record<string, boolean>>({});
  const [accountToDelete, setAccountToDelete] = useState<RegisteredUserAccount | null>(null);
  const [copiedUserId, setCopiedUserId] = useState<string | null>(null);

  const handleCopyPassword = (pwd: string, id: string) => {
    navigator.clipboard.writeText(pwd).catch(() => {});
    setCopiedUserId(id);
  };

  // Load Telegram, Emergency & IoT configurations
  useEffect(() => {
    ApiService.getTelegramConfig()
      .then((res: any) => {
        if (res) {
          if (res.botToken) setTelegramBotToken(res.botToken);
          if (res.chatId) setTelegramChatId(res.chatId);
          if (res.enabled !== undefined) setTelegramEnabled(res.enabled);
          if (res.connectedUsers) setConnectedUsersList(res.connectedUsers);
        }
      })
      .catch(() => {});

    ApiService.getEmergencyConfig()
      .then((res) => {
        if (res) {
          if (res.ambulancePhone) setAmbulanceNumber(res.ambulancePhone);
          if (res.policePhone) setPoliceNumber(res.policePhone);
          if (res.hospitalPhone) setHospitalNumber(res.hospitalPhone);
          if (res.whatsappEmergency) setWhatsappNumber(res.whatsappEmergency);
          if (res.doctorContact) setDoctorContact(res.doctorContact);
        }
      })
      .catch(() => {});

    ApiService.getIotConfig()
      .then((res) => {
        if (res) {
          if (res.impactThreshold !== undefined) setImpactThreshold(String(res.impactThreshold));
          if (res.freefallThreshold !== undefined) setFreefallThreshold(String(res.freefallThreshold));
          if (res.maxHeartRate !== undefined) setMaxHeartRate(String(res.maxHeartRate));
          if (res.minSpo2 !== undefined) setMinSpo2(String(res.minSpo2));
        }
      })
      .catch(() => {});
    if (isAdmin) {
      fetchDbStatus();
    }
  }, [isAdmin]);

  const fetchDbStatus = () => {
    if (!isAdmin) return;
    setDbLoading(true);
    ApiService.getDatabaseStatus()
      .then((status) => {
        setDbStatus(status);
      })
      .catch(() => {})
      .finally(() => setDbLoading(false));
  };

  useEffect(() => {
    if (!isAdmin || activeSubTab !== 'database') return;
    const databaseInterval = window.setInterval(fetchDbStatus, 3000);
    return () => window.clearInterval(databaseInterval);
  }, [isAdmin, activeSubTab]);

  const handleVerifyDatabase = async () => {
    if (!isAdmin) return;
    setDbVerifyLoading(true);
    try {
      const res = await ApiService.verifyDatabase();
      setDbStatus((prev) =>
        prev
          ? {
              ...prev,
              fileSizeKb: res.fileSizeKb,
              lastSaved: res.lastSaved,
            }
          : null
      );
      setDbToast('Database berhasil diverifikasi! Seluruh data persisten dan tersimpan aman di disk.');
      fetchDbStatus();
    } catch (err: any) {
      setDbToast('Gagal memverifikasi database: ' + (err.message || 'Kesalahan server'));
    } finally {
      setDbVerifyLoading(false);
    }
  };

  const toggleRevealPassword = (userId: string) => {
    setRevealedPasswords((prev) => ({
      ...prev,
      [userId]: !prev[userId],
    }));
  };

  const handleSaveRegisteredUser = async (account: RegisteredUserAccount) => {
    try {
      const result = await ApiService.updateUser(account.id, account);
      setRegisteredUsers((prev) => prev.map((item) => item.id === account.id ? result.user : item));
      setDownloadToast(`Data akun ${account.firstName} ${account.lastName} berhasil disimpan ke server.`);
    } catch (error) {
      setDownloadToast(error instanceof Error ? error.message : 'Penyimpanan akun gagal.');
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!accountToDelete) return;
    try {
      await ApiService.deleteUser(accountToDelete.id);
      setRegisteredUsers((prev) => prev.filter((u) => u.id !== accountToDelete.id));
      setDownloadToast(`Akun ${accountToDelete.firstName} ${accountToDelete.lastName} (${accountToDelete.role}) berhasil dihapus.`);
    } catch (error) {
      setDownloadToast(error instanceof Error ? error.message : 'Penghapusan akun gagal. Data tetap tersimpan.');
    } finally {
      setAccountToDelete(null);
    }
  };

  // Synchronize registered users through the Vercel API proxy.
  useEffect(() => {
    if (!isAdmin) return;
    const fetchUsers = () => {
      ApiService.getRegisteredUsers()
        .then((res) => {
          if (res && Array.isArray(res.users)) {
            setRegisteredUsers(res.users);
          }
        })
        .catch(() => {});
    };
    fetchUsers();

    const usersInterval = window.setInterval(fetchUsers, 2000);
    return () => {
      window.clearInterval(usersInterval);
    };
  }, [isAdmin]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateProfile({
      firstName,
      lastName,
      email,
      phone,
      telegramChatId: userTelegramChatId,
      telegramEnabled: userTelegramEnabled,
    });
    setProfileSaved(true);
  };

  const handleSaveUserTelegram = async (e: React.FormEvent) => {
    e.preventDefault();
    await onUpdateProfile({
      telegramChatId: userTelegramChatId,
      telegramEnabled: userTelegramEnabled,
    });
    setUserTelegramSaved(true);
  };

  const handleTestUserTelegram = async () => {
    if (!userTelegramChatId) {
      setUserTelegramTestResult('Silakan masukkan Chat ID Telegram Anda terlebih dahulu.');
      return;
    }
    setUserTelegramTesting(true);
    setUserTelegramTestResult(null);
    try {
      const res = await ApiService.testUserTelegramNotification(
        userTelegramChatId,
        `${firstName} ${lastName}`
      );
      setUserTelegramTestResult(res.message);
    } catch (err: any) {
      setUserTelegramTestResult(err.message || 'Gagal mengirim pesan uji coba ke Telegram.');
    } finally {
      setUserTelegramTesting(false);
    }
  };

  const openEditTelegramModal = (u: RegisteredUserAccount) => {
    setEditingTelegramUser(u);
    setEditTelegramChatId(u.telegramChatId || '');
    setEditTelegramEnabled(u.telegramEnabled !== false);
    setEditTelegramModalResult(null);
  };

  const handleSaveUserTelegramByAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTelegramUser) return;
    setEditTelegramSaving(true);
    try {
      await ApiService.updateUserTelegram(editingTelegramUser.id, {
        telegramChatId: editTelegramChatId,
        telegramEnabled: editTelegramEnabled,
      });
      setRegisteredUsers((prev) =>
        prev.map((u) =>
          u.id === editingTelegramUser.id
            ? { ...u, telegramChatId: editTelegramChatId, telegramEnabled: editTelegramEnabled }
            : u
        )
      );
      setEditingTelegramUser(null);
    } catch (err: any) {
      setEditTelegramModalResult(err.message || 'Gagal menyimpan Telegram pengguna.');
    } finally {
      setEditTelegramSaving(false);
    }
  };

  const handleTestEditUserTelegram = async () => {
    if (!editTelegramChatId) {
      setEditTelegramModalResult('Masukkan Chat ID Telegram terlebih dahulu.');
      return;
    }
    setEditTelegramSaving(true);
    try {
      const res = await ApiService.testUserTelegramNotification(
        editTelegramChatId,
        editingTelegramUser ? `${editingTelegramUser.firstName} ${editingTelegramUser.lastName}` : 'Pengguna'
      );
      setEditTelegramModalResult(res.message);
    } catch (err: any) {
      setEditTelegramModalResult(err.message || 'Gagal mengirim uji coba.');
    } finally {
      setEditTelegramSaving(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordMsg({ text: 'Mohon isi semua field password', error: true });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordMsg({ text: 'Password baru minimal 6 karakter', error: true });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ text: 'Konfirmasi password baru tidak cocok', error: true });
      return;
    }
    try {
      await onChangePassword(currentPassword, newPassword, confirmPassword);
      setPasswordMsg({ text: 'Password berhasil diperbarui!', error: false });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      setPasswordMsg({ text: err.message || 'Gagal mengubah password', error: true });
    }
  };

  const handleSaveIotConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await ApiService.saveIotConfig({
        impactThreshold: Number(impactThreshold),
        freefallThreshold: Number(freefallThreshold),
        maxHeartRate: Number(maxHeartRate),
        minSpo2: Number(minSpo2),
      });
      setIotSaved(true);
    } catch (error) {
      setIotSaved(false);
      setDownloadToast(error instanceof Error ? error.message : 'Konfigurasi IoT gagal disimpan ke server.');
    }
  };

  const handleSaveTelegramConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await ApiService.saveTelegramConfig({
        botToken: telegramBotToken,
        chatId: telegramChatId,
        enabled: telegramEnabled,
      });
      setTelegramSaved(true);
    } catch (error) {
      setTelegramSaved(false);
      setDownloadToast(error instanceof Error ? error.message : 'Konfigurasi Telegram gagal disimpan ke server.');
    }
  };

  const handleTestTelegramNotification = async () => {
    setTelegramTestLoading(true);
    setTelegramTestResult(null);
    try {
      const res = await ApiService.testTelegramNotification();
      setTelegramTestResult(res.message);
    } catch (err: any) {
      setTelegramTestResult(err.message || 'Gagal mengirim pesan uji coba Telegram.');
    } finally {
      setTelegramTestLoading(false);
    }
  };

  const handleSaveSystemEmergency = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await ApiService.saveEmergencyConfig({
        ambulancePhone: ambulanceNumber,
        policePhone: policeNumber,
        hospitalPhone: hospitalNumber,
        whatsappEmergency: whatsappNumber,
        doctorContact: doctorContact,
      });
      setEmergencyConfigSaved(true);
    } catch (error) {
      setEmergencyConfigSaved(false);
      setDownloadToast(error instanceof Error ? error.message : 'Nomor darurat gagal disimpan ke server.');
    }
  };

  const handleSaveEmergencyConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await onUpdateProfile({ emergencyContactName, emergencyPhone });
      setEmergencySaved(true);
    } catch (error) {
      setEmergencySaved(false);
      setDownloadToast(error instanceof Error ? error.message : 'Kontak darurat gagal disimpan ke server.');
    }
  };

  // Filtered registered users
  const filteredUsers = registeredUsers.filter((u) => {
    const matchesRole =
      userRoleFilter === 'Semua' ? true : u.role.toLowerCase() === userRoleFilter.toLowerCase();
    const query = userSearchTerm.toLowerCase();
    const matchesSearch =
      !query ||
      u.firstName.toLowerCase().includes(query) ||
      u.lastName.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query) ||
      u.phone.includes(query) ||
      (u.linkedPatient && u.linkedPatient.toLowerCase().includes(query)) ||
      u.id.toLowerCase().includes(query);
    return matchesRole && matchesSearch;
  });

  // Export account records without credentials; passwords must never be distributed in CSV.
  const handleDownloadUsersCsv = () => {
    try {
      const headers = [
        'No', 'ID Pengguna', 'Nama Lengkap', 'Peran', 'Email', 'No WhatsApp/Telepon',
        'Pasien Terkait / Perwalian', 'Tanggal Pendaftaran', 'Status Akun',
      ];
      const rows = filteredUsers.map((u, idx) => [
        idx + 1, u.id, `${u.firstName} ${u.lastName}`, u.role, u.email, u.phone,
        u.linkedPatient || '-', u.registeredDate, u.status || 'Aktif',
      ]);
      const safeRole = userRoleFilter.toLowerCase();
      downloadCsv(`data_akun_${safeRole}_fallsense_${Date.now()}.csv`, headers, rows);
      setDownloadToast(
        `Data ${filteredUsers.length} akun berhasil diunduh. Demi keamanan, kata sandi tidak disertakan.`
      );
    } catch (err: any) {
      alert('Gagal mengunduh data akun: ' + err.message);
    }
  };

  const totalKeluarga = registeredUsers.filter((u) => u.role.toLowerCase().includes('keluarga')).length;
  const totalLansia = registeredUsers.filter((u) => u.role.toLowerCase().includes('lansia')).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h2 className="text-xl md:text-2xl font-bold text-slate-800 tracking-tight">
              {isAdmin
                ? 'Pengaturan Akun & Sistem (Admin)'
                : isKeluarga
                ? 'Pengaturan Akun Keluarga'
                : 'Pengaturan Akun Lansia'}
            </h2>
            <span
              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                isAdmin
                  ? 'bg-sky-100 text-sky-800 border-sky-300'
                  : isKeluarga
                  ? 'bg-indigo-100 text-indigo-800 border-indigo-300'
                  : 'bg-amber-100 text-amber-800 border-amber-300'
              }`}
            >
              {currentUser.role}
            </span>
          </div>
          <p className="text-xs md:text-sm text-slate-500">
            {isAdmin
              ? 'Akses penuh: Kelola profil admin, data pengguna, dan kalibrasi sensor IoT.'
              : isKeluarga
              ? 'Kelola data pendamping keluarga, kontak darurat cepat, dan preferensi alarm pemantauan lansia.'
              : 'Kelola informasi pribadi lansia, kontak bantuan perawat, dan petunjuk pemakaian alat sensor wearable.'}
          </p>
          <p className="text-[11px] text-sky-700 font-semibold mt-1" aria-live="polite">
            Hari ini: {currentDate} • {currentTime} WIB
          </p>
        </div>
      </div>

      {/* Role-Specific Tab Switcher Bar */}
      <div className="bg-sky-100/80 border border-sky-200/80 p-1.5 rounded-2xl flex items-center gap-2 max-w-3xl flex-wrap">
        <button
          onClick={() => setActiveSubTab('profile')}
          className={`py-2 px-3 sm:px-4 rounded-xl text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeSubTab === 'profile'
              ? 'bg-sky-600 text-white shadow-xs'
              : 'text-sky-800 hover:bg-sky-200/50'
          }`}
        >
          <User className="w-4 h-4" />
          <span>Profil Pengguna</span>
        </button>

        {/* Tab 2 (Admin Only): Data Akun & Password Keluarga & Lansia */}
        {isAdmin && (
          <button
            onClick={() => setActiveSubTab('registered-users')}
            className={`py-2 px-3 sm:px-4 rounded-xl text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'registered-users'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-sky-800 hover:bg-sky-200/50'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Data Akun & Password</span>
            <span className="text-[10px] bg-white text-sky-800 font-extrabold px-1.5 py-0.2 rounded-full">
              {registeredUsers.length}
            </span>
          </button>
        )}

        {/* Tab 3 (Admin Only): IoT & Sensor Gateway */}
        {isAdmin && (
          <button
            onClick={() => setActiveSubTab('iot-config')}
            className={`py-2 px-3 sm:px-4 rounded-xl text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'iot-config'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-sky-800 hover:bg-sky-200/50'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Konfigurasi IoT & Sensor</span>
          </button>
        )}

        {/* Tab 4 (Admin): No Darurat Sistem & Integrasi Telegram */}
        {isAdmin && (
          <button
            onClick={() => setActiveSubTab('telegram-emergency')}
            className={`py-2 px-3 sm:px-4 rounded-xl text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'telegram-emergency'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-sky-800 hover:bg-sky-200/50'
            }`}
          >
            <PhoneCall className="w-4 h-4" />
            <span>No Darurat & Telegram</span>
          </button>
        )}

        {/* Tab 2 (Keluarga & Lansia): Kontak & Nomor Darurat */}
        {!isAdmin && (
          <button
            onClick={() => setActiveSubTab('emergency')}
            className={`py-2 px-3 sm:px-4 rounded-xl text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'emergency'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-sky-800 hover:bg-sky-200/50'
            }`}
          >
            <PhoneCall className="w-4 h-4" />
            <span>Nomor Darurat & Bantuan</span>
          </button>
        )}

        {/* Tab 4: System Info (Admin) or Panduan (Keluarga / Lansia) */}
        <button
          onClick={() => setActiveSubTab('system-or-guide')}
          className={`py-2 px-3 sm:px-4 rounded-xl text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeSubTab === 'system-or-guide'
              ? 'bg-sky-600 text-white shadow-xs'
              : 'text-sky-800 hover:bg-sky-200/50'
          }`}
        >
          {isAdmin ? <Info className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
          <span>{isAdmin ? 'Tentang Sistem' : isKeluarga ? 'Panduan Keluarga' : 'Panduan Sensor'}</span>
        </button>

        {/* Tab 5: Database & Penyimpanan Data Persisten (Khusus Administrator) */}
        {isAdmin && (
          <button
            onClick={() => {
              setActiveSubTab('database');
              fetchDbStatus();
            }}
            className={`py-2 px-3 sm:px-4 rounded-xl text-xs md:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeSubTab === 'database'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-sky-800 hover:bg-sky-200/50'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>Database & Penyimpanan</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </button>
        )}
      </div>

      {/* SUBTAB: DATA AKUN & PASSWORD (ADMINISTRATOR) */}
      {isAdmin && activeSubTab === 'registered-users' && (
        <div className="space-y-5 animate-in fade-in duration-300">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 shrink-0">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-extrabold text-slate-800 font-mono">
                  {registeredUsers.length}
                </div>
                <p className="text-xs text-slate-500 font-medium">Total Akun Terdaftar</p>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                <UserCheck className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-extrabold text-slate-800 font-mono">
                  {totalKeluarga}
                </div>
                <p className="text-xs text-slate-500 font-medium">Akun Keluarga (Pendamping)</p>
              </div>
            </div>
            <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600 shrink-0">
                <Heart className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-extrabold text-slate-800 font-mono">
                  {totalLansia}
                </div>
                <p className="text-xs text-slate-500 font-medium">Akun Lansia Mandiri</p>
              </div>
            </div>
          </div>

          {downloadToast && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs md:text-sm rounded-xl flex items-center gap-2 shadow-2xs animate-in fade-in">
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-semibold">{downloadToast}</span>
            </div>
          )}

          <div className="bg-[#e0f2fe]/90 rounded-2xl p-4 sm:p-5 border border-sky-200/90 shadow-sm space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-sky-950 flex items-center gap-2">
                  <Lock className="w-5 h-5 text-sky-700" />
                  <span>Daftar Akun & Kata Sandi (Khusus Administrator)</span>
                </h3>
                <p className="text-xs text-sky-700 mt-0.5">
                  Kelola data akun keluarga dan lansia. Kata sandi tidak pernah disertakan dalam file ekspor demi keamanan.
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => setShowAllPasswords(!showAllPasswords)}
                  className={`px-3.5 py-2 text-xs font-bold rounded-xl border transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs ${
                    showAllPasswords
                      ? 'bg-amber-100 text-amber-900 border-amber-300'
                      : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                  }`}
                  title="Lihat atau sembunyikan semua kata sandi akun"
                >
                  {showAllPasswords ? (
                    <EyeOff className="w-4 h-4 text-amber-700" />
                  ) : (
                    <Eye className="w-4 h-4 text-sky-600" />
                  )}
                  <span>
                    {showAllPasswords ? 'Sembunyikan Semua Password' : 'Lihat Semua Password'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadUsersCsv}
                  className="px-4 py-2 bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer active:scale-95"
                  title="Unduh data akun terfilter ke CSV yang kompatibel dengan Excel (tanpa kata sandi)"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh Data Akun (CSV)</span>
                </button>
              </div>
            </div>

            {/* Search, Filter & View Mode Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-sky-200/70">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari nama, email, nomor WA, pasien..."
                  value={userSearchTerm}
                  onChange={(e) => setUserSearchTerm(e.target.value)}
                  className="w-full bg-white border border-sky-200 rounded-full py-2 pl-10 pr-4 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
                />
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Role Filter Pills */}
                <div className="flex items-center gap-1">
                  {(['Semua', 'Keluarga', 'Lansia'] as const).map((r) => {
                    const isActive = userRoleFilter === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setUserRoleFilter(r)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-sky-600 text-white shadow-2xs'
                            : 'bg-white border border-sky-200 text-slate-700 hover:bg-sky-50'
                        }`}
                      >
                        {r}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* TAMPILAN TABEL LENGKAP */}
          <div className="w-full bg-white rounded-2xl border border-sky-200/90 shadow-sm overflow-hidden">
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left text-xs md:text-sm min-w-[940px]">
                <thead className="bg-sky-100/90 text-sky-950 font-bold uppercase text-[11px] tracking-wider border-b border-sky-200 sticky top-0 z-10">
                  <tr>
                    <th className="py-3 px-4 min-w-[170px]">PENGGUNA</th>
                    <th className="py-3 px-3 min-w-[110px]">PERAN</th>
                    <th className="py-3 px-4 min-w-[190px]">KATA SANDI / PASSWORD</th>
                    <th className="py-3 px-4 min-w-[200px]">KONTAK (EMAIL & WA)</th>
                    <th className="py-3 px-4 min-w-[170px]">TELEGRAM USER</th>
                    <th className="py-3 px-4 min-w-[160px]">PASIEN TERKAIT</th>
                    <th className="py-3 px-3 min-w-[110px]">TGL DAFTAR</th>
                    <th className="py-3 px-3 text-center min-w-[90px]">STATUS</th>
                    <th className="py-3 px-3 text-center min-w-[90px]">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-slate-400 text-sm">
                        Tidak ada akun yang sesuai dengan pencarian atau filter.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map((u) => {
                      const isKel = u.role.toLowerCase().includes('keluarga');
                      const isLan = u.role.toLowerCase().includes('lansia');
                      const userPwd = u.password || 'password123';
                      const isRevealed = showAllPasswords || !!revealedPasswords[u.id];
                      const isSelf =
                        u.id === currentUser.id ||
                        u.email.toLowerCase() === currentUser.email.toLowerCase();
                      const isCopied = copiedUserId === u.id;
                      const cleanPhone = u.phone.replace(/\D/g, '');
                      const waLink = cleanPhone.startsWith('0')
                        ? `https://wa.me/62${cleanPhone.slice(1)}`
                        : `https://wa.me/${cleanPhone}`;

                      return (
                        <tr
                          key={u.id}
                          className="hover:bg-sky-50/50 transition-colors"
                        >
                          {/* 1. PENGGUNA */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-800 font-bold text-xs flex items-center justify-center border border-sky-200 shrink-0 shadow-2xs">
                                {u.firstName[0]}
                                {u.lastName[0]}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 truncate">
                                  {u.firstName} {u.lastName}
                                </div>
                                <div className="text-[11px] text-slate-400 font-mono">
                                  {u.id}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* 2. PERAN */}
                          <td className="py-3.5 px-3">
                            <span
                              className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                                isKel
                                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                  : isLan
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : 'bg-sky-50 text-sky-700 border-sky-200'
                              }`}
                            >
                              {u.role}
                            </span>
                          </td>

                          {/* 3. KATA SANDI / PASSWORD */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className={`font-mono text-xs font-bold px-2.5 py-1 rounded-lg border transition-colors select-all ${
                                  isRevealed
                                    ? 'bg-amber-50 text-amber-900 border-amber-200'
                                    : 'bg-slate-100 text-slate-500 border-slate-200'
                                }`}
                              >
                                {isRevealed ? userPwd : '••••••••'}
                              </span>
                              <button
                                type="button"
                                onClick={() => toggleRevealPassword(u.id)}
                                className="p-1 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                                title={isRevealed ? 'Sembunyikan password' : 'Lihat password'}
                              >
                                {isRevealed ? (
                                  <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                                ) : (
                                  <Eye className="w-3.5 h-3.5 text-sky-600" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCopyPassword(userPwd, u.id)}
                                className="p-1 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                                title="Salin kata sandi"
                              >
                                {isCopied ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5 text-slate-400" />
                                )}
                              </button>
                            </div>
                          </td>

                          {/* 4. KONTAK (EMAIL & WA) */}
                          <td className="py-3.5 px-4">
                            <div>
                              <a
                                href={`mailto:${u.email}`}
                                className="font-medium text-sky-700 hover:underline block truncate"
                              >
                                {u.email}
                              </a>
                              <a
                                href={waLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[11px] text-emerald-700 hover:underline font-mono mt-0.5 inline-flex items-center gap-1"
                              >
                                <span>📱 {u.phone}</span>
                                <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1 rounded font-sans font-bold">WA</span>
                              </a>
                            </div>
                          </td>

                          {/* 5. TELEGRAM USER */}
                          <td className="py-3.5 px-4">
                            {u.telegramChatId ? (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-sky-800 border border-sky-200">
                                  <MessageSquare className="w-3 h-3 text-sky-600 shrink-0" />
                                  <span>{u.telegramChatId}</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => openEditTelegramModal(u)}
                                  className="p-1 hover:bg-sky-100 rounded text-sky-600 hover:text-sky-800 transition-colors cursor-pointer"
                                  title="Ubah Chat ID Telegram Pengguna"
                                >
                                  <Sliders className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => openEditTelegramModal(u)}
                                className="text-[11px] text-slate-400 hover:text-sky-600 italic hover:underline cursor-pointer flex items-center gap-1"
                                title="Atur Chat ID Telegram Pengguna"
                              >
                                <span>+ Atur Chat ID</span>
                              </button>
                            )}
                          </td>

                          {/* 6. PASIEN TERKAIT */}
                          <td className="py-3.5 px-4">
                            <span className="text-xs font-semibold text-slate-800 block">
                              {u.linkedPatient || '-'}
                            </span>
                          </td>

                          {/* 7. TGL DAFTAR */}
                          <td className="py-3.5 px-3 text-slate-600 font-medium text-xs whitespace-nowrap">
                            {u.registeredDate}
                          </td>

                          {/* 8. STATUS */}
                          <td className="py-3.5 px-3 text-center">
                            <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                              {u.status || 'Aktif'}
                            </span>
                          </td>

                          {/* 9. AKSI */}
                          <td className="py-3.5 px-3 text-center">
                            {isSelf ? (
                              <span className="text-[10px] text-slate-400 font-semibold italic bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200 whitespace-nowrap">
                                Akun Anda
                              </span>
                            ) : (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleSaveRegisteredUser(u)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold transition-all cursor-pointer active:scale-95 shadow-2xs"
                                  title={`Simpan data akun ${u.firstName} ${u.lastName}`}
                                >
                                  <Save className="w-3.5 h-3.5" />
                                  <span>Simpan</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAccountToDelete(u)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-700 border border-rose-200 rounded-lg text-xs font-bold transition-all cursor-pointer active:scale-95 shadow-2xs"
                                  title={`Hapus akun ${u.firstName} ${u.lastName}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Hapus</span>
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="p-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
              <span>Menampilkan {filteredUsers.length} akun terdaftar lengkap dengan kata sandi</span>
              <button
                type="button"
                onClick={handleDownloadUsersCsv}
                className="text-sky-700 font-bold hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Ekspor data akun ke CSV/Excel</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 1: PROFIL & KEAMANAN AKUN */}
      {activeSubTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-[#e0f2fe]/90 rounded-2xl p-5 sm:p-6 border border-sky-200/90 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-sky-200/70 flex items-center justify-center text-sky-800">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-sky-950">
                    Informasi Akun {currentUser.role}
                  </h3>
                  <p className="text-xs text-sky-700">
                    Data identitas dan informasi akun masuk
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 p-4 bg-white rounded-xl border border-sky-100 mb-5">
                <div className="w-14 h-14 rounded-2xl bg-sky-50 text-sky-800 font-bold text-lg flex items-center justify-center border border-sky-200 shadow-xs">
                  {currentUser.firstName[0]}
                  {currentUser.lastName[0]}
                </div>
                <div>
                  <h4 className="text-base font-bold text-slate-900">
                    {currentUser.firstName} {currentUser.lastName}
                  </h4>
                  <span className="inline-block text-xs font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded mt-0.5">
                    {currentUser.role}
                  </span>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Terdaftar sejak {currentUser.registeredDate}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                      NAMA DEPAN
                    </label>
                    <input
                      type="text"
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                      NAMA BELAKANG
                    </label>
                    <input
                      type="text"
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    EMAIL
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    NOMOR TELEPON
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
                  />
                </div>

                {isAdmin && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                      ID ADMINISTRATOR
                    </label>
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={currentUser.adminId}
                      className="w-full bg-sky-50/70 border border-sky-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-500 font-mono cursor-not-allowed"
                    />
                  </div>
                )}

                {profileSaved && (
                  <div className="text-xs p-2.5 bg-emerald-100 text-emerald-800 rounded-xl flex items-center gap-1.5 font-semibold">
                    <CheckCircle className="w-4 h-4 text-emerald-600" />
                    Profil berhasil disimpan!
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    Simpan Perubahan
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#e0f2fe]/90 rounded-2xl p-5 sm:p-6 border border-sky-200/90 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-sky-200/70 flex items-center justify-center text-sky-800">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-sky-950">
                    Keamanan & Kata Sandi
                  </h3>
                  <p className="text-xs text-sky-700">
                    Perbarui kata sandi akun untuk keamanan
                  </p>
                </div>
              </div>

              <form onSubmit={handleSavePassword} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    PASSWORD SAAT INI
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    PASSWORD BARU
                  </label>
                  <input
                    type="password"
                    placeholder="Minimal 6 karakter"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                    KONFIRMASI PASSWORD BARU
                  </label>
                  <input
                    type="password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs font-mono"
                  />
                </div>

                {passwordMsg && (
                  <div
                    className={`text-xs p-2.5 rounded-xl font-semibold ${
                      passwordMsg.error
                        ? 'bg-rose-100 text-rose-700 border border-rose-200'
                        : 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                    }`}
                  >
                    {passwordMsg.text}
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    Perbarui Kata Sandi
                  </button>
                </div>
              </form>
            </div>

            {isAdmin && (
              <div className="mt-8 pt-4 border-t border-sky-200">
                <div className="bg-sky-900/80 text-white rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
                  <div>
                    <h4 className="text-sm font-bold">Hapus Akun Administrator</h4>
                    <p className="text-[11px] text-sky-200">
                      Tindakan ini memerlukan otorisasi sistem tingkat tinggi!
                    </p>
                  </div>
                  {!confirmDeleteActive ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteActive(true)}
                      className="p-2 bg-sky-800 hover:bg-rose-600 rounded-lg text-white transition-colors cursor-pointer"
                      title="Hapus Akun"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteNotice('Akun administrator demonstrasi dilindungi oleh sistem keamanan.');
                          setConfirmDeleteActive(false);
                                              }}
                        className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-lg cursor-pointer transition-colors"
                      >
                        Konfirmasi Hapus
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteActive(false)}
                        className="px-3 py-1.5 bg-sky-700 hover:bg-sky-600 text-white text-xs font-medium rounded-lg cursor-pointer transition-colors"
                      >
                        Batal
                      </button>
                    </div>
                  )}
                </div>
                {deleteNotice && (
                  <div className="mt-2 p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs font-semibold">
                    {deleteNotice}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Card Notifikasi Otomatis Bot Telegram untuk User */}
          <div className="lg:col-span-12 bg-[#e0f2fe]/90 rounded-2xl p-5 sm:p-6 border border-sky-200/90 shadow-sm animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center font-bold">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-sky-950">
                    Notifikasi Otomatis Kejadian Jatuh & Anomali via Telegram
                  </h3>
                  <p className="text-xs text-sky-700">
                    Kirimkan peringatan instan real-time langsung ke akun Telegram Anda dari Bot Telegram Resmi Admin FallSense
                  </p>
                </div>
              </div>
              <span
                className={`text-[10px] font-bold px-3 py-1 rounded-full border shrink-0 ${
                  userTelegramChatId && userTelegramEnabled
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : 'bg-amber-100 text-amber-800 border-amber-300'
                }`}
              >
                {userTelegramChatId && userTelegramEnabled
                  ? `Aktif (ID: ${userTelegramChatId})`
                  : 'Belum Terhubung'}
              </span>
            </div>

            <form onSubmit={handleSaveUserTelegram} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-xl border border-sky-100 shadow-2xs">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    ID Chat Telegram Anda
                  </label>
                  <input
                    type="text"
                    value={userTelegramChatId}
                    onChange={(e) => setUserTelegramChatId(e.target.value)}
                    placeholder="Contoh: 987654321"
                    className="w-full bg-slate-50 border border-sky-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
                  />
                  <div className="text-[11px] text-slate-500 mt-2 space-y-1">
                    <p className="flex items-center gap-1 text-sky-800 font-semibold">
                      <Info className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                      Cara Mengetahui Chat ID Telegram Anda:
                    </p>
                    <ol className="list-decimal pl-4 space-y-0.5 text-[10.5px] text-slate-600">
                      <li>Buka aplikasi Telegram dan cari bot <strong>@FallDetectionSystem_bot</strong> lalu tekan tombol <em>Start</em>.</li>
                      <li>Salin angka <strong>Id</strong> (Chat ID) yang diberikan lalu tempelkan di kotak di atas.</li>
                      <li>Bot <strong>@FallDetectionSystem_bot</strong> akan otomatis mengirimkan peringatan saat terjadi kejadian jatuh atau anomali vital.</li>
                    </ol>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-sky-100 shadow-2xs flex flex-col justify-between">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Preferensi Notifikasi Otomatis
                    </label>
                    <p className="text-[11px] text-slate-500 mb-3">
                      Saat sensor IoT mendeteksi kejadian jatuh kritis atau anomali denyut nadi & SpO2 pasien, bot admin otomatis mengirim peringatan darurat ke Telegram Anda.
                    </p>
                    <div className="p-3 bg-sky-50/70 rounded-xl border border-sky-100 flex items-center justify-between">
                      <div className="text-xs">
                        <span className="font-bold text-slate-800 block">Kirim Otomatis ke Telegram Saya</span>
                        <span className="text-[10.5px] text-slate-500">
                          {currentUser.linkedPatient
                            ? `Peringatan untuk pasien: ${currentUser.linkedPatient}`
                            : 'Peringatan seluruh insiden jatuh & anomali vital'}
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={userTelegramEnabled}
                        onChange={(e) => setUserTelegramEnabled(e.target.checked)}
                        className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
                      />
                    </div>
                  </div>
                  <div className="pt-3">
                    <span className="text-[11px] text-slate-500 italic block">
                      Bot Pengirim: {telegramBotToken ? 'Bot Admin FallSense (@FallDetectionSystem_bot)' : 'Menunggu konfigurasi bot admin'}
                    </span>
                  </div>
                </div>
              </div>

              {userTelegramSaved && (
                <div className="p-3 bg-emerald-100 border border-emerald-300 text-emerald-900 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Pengaturan Telegram Anda berhasil disimpan! Notifikasi darurat akan langsung dikirim ke Telegram Anda.</span>
                </div>
              )}

              {userTelegramTestResult && (
                <div className="p-3 bg-sky-100 border border-sky-300 text-sky-900 rounded-xl text-xs font-semibold flex items-center gap-2">
                  <Info className="w-4 h-4 text-sky-700 shrink-0" />
                  <span>{userTelegramTestResult}</span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleTestUserTelegram}
                  disabled={userTelegramTesting || !userTelegramChatId}
                  className="px-4 py-2.5 bg-white border border-sky-300 text-sky-800 hover:bg-sky-50 text-xs font-bold rounded-xl shadow-2xs transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{userTelegramTesting ? 'Mengirim Uji Coba...' : 'Kirim Uji Coba ke Telegram Saya'}</span>
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>Simpan Telegram Saya</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUBTAB 2 (ADMIN ONLY): KONFIGURASI IOT & SENSOR GATEWAY */}
      {isAdmin && activeSubTab === 'iot-config' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-300">
          <div className="lg:col-span-8 bg-[#e0f2fe]/90 rounded-2xl p-5 sm:p-6 border border-sky-200/90 shadow-sm">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-sky-950">
                  Kalibrasi Sensor & Ambang Batas Darurat (Admin)
                </h3>
                <p className="text-xs text-sky-700">
                  Pengaturan parameter algoritma deteksi jatuh MPU-9250 dan vital signs
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveIotConfig} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white p-4 rounded-xl border border-sky-100 shadow-2xs">
                  <label className="text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                    <Activity className="w-4 h-4 text-rose-500" />
                    Ambang Batas Impact Jatuh (SVM)
                  </label>
                  <p className="text-[11px] text-slate-500 mb-2">
                    Nilai g-force percepatan saat benturan lantai terdeteksi.
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.05"
                      min="1.0"
                      max="3.5"
                      value={impactThreshold}
                      onChange={(e) => setImpactThreshold(e.target.value)}
                      className="w-28 bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-mono font-bold text-slate-800"
                    />
                    <span className="text-xs font-bold text-slate-600">g (Standar: 1.40 g)</span>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-sky-100 shadow-2xs">
                  <label className="text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                    <Radio className="w-4 h-4 text-sky-500" />
                    Batas Free-fall (Jatuh Bebas)
                  </label>
                  <p className="text-[11px] text-slate-500 mb-2">
                    Penurunan gravitasi sesaat sebelum tubrukan terjadi.
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.05"
                      min="0.4"
                      max="0.95"
                      value={freefallThreshold}
                      onChange={(e) => setFreefallThreshold(e.target.value)}
                      className="w-28 bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-mono font-bold text-slate-800"
                    />
                    <span className="text-xs font-bold text-slate-600">g (Standar: 0.80 g)</span>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-sky-100 shadow-2xs">
                  <label className="text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                    <Heart className="w-4 h-4 text-rose-500" />
                    Batas Atas Detak Jantung (BPM)
                  </label>
                  <p className="text-[11px] text-slate-500 mb-2">
                    Alarm berbunyi jika detak jantung melampaui batas ini.
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="80"
                      max="140"
                      value={maxHeartRate}
                      onChange={(e) => setMaxHeartRate(e.target.value)}
                      className="w-28 bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-mono font-bold text-slate-800"
                    />
                    <span className="text-xs font-bold text-slate-600">Bpm (Normal: 60 - 100)</span>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-xl border border-sky-100 shadow-2xs">
                  <label className="text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                    <Shield className="w-4 h-4 text-blue-500" />
                    Batas Minimum SpO2 (%)
                  </label>
                  <p className="text-[11px] text-slate-500 mb-2">
                    Peringatan anomali saturasi oksigen darah kritis.
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="85"
                      max="98"
                      value={minSpo2}
                      onChange={(e) => setMinSpo2(e.target.value)}
                      className="w-28 bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 text-xs font-mono font-bold text-slate-800"
                    />
                    <span className="text-xs font-bold text-slate-600">% (Batas Aman: ≥ 95%)</span>
                  </div>
                </div>
              </div>

              {iotSaved && (
                <div className="text-xs p-2.5 bg-emerald-100 text-emerald-800 rounded-xl flex items-center gap-1.5 font-semibold">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  Konfigurasi IoT Gateway & Sensor berhasil diperbarui!
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Simpan Konfigurasi IoT
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-4 bg-[#e0f2fe]/90 rounded-2xl p-5 sm:p-6 border border-sky-200/90 shadow-sm space-y-4">
            <h4 className="text-sm font-bold text-sky-950 flex items-center gap-1.5">
              <Cpu className="w-4 h-4 text-sky-700" />
              Status Gateway Terhubung
            </h4>
            <div className="space-y-2.5 text-xs">
              <div className="p-3 bg-white rounded-xl border border-sky-100">
                <div className="text-[10px] text-slate-400 font-bold uppercase">Protokol Server</div>
                <div className="font-mono font-bold text-slate-800">WebSocket / Express REST</div>
              </div>
              <div className="p-3 bg-white rounded-xl border border-sky-100">
                <div className="text-[10px] text-slate-400 font-bold uppercase">Port Gateway</div>
                <div className="font-mono font-bold text-slate-800">3000 (Internal Local)</div>
              </div>
              <div className="p-3 bg-white rounded-xl border border-sky-100">
                <div className="text-[10px] text-slate-400 font-bold uppercase">Frekuensi Sampling</div>
                <div className="font-mono font-bold text-slate-800">100Hz (800ms-Realtime)</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB: NOMOR DARURAT SISTEM & INTEGRASI TELEGRAM (ADMIN) */}
      {isAdmin && activeSubTab === 'telegram-emergency' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-300">
          <div className="lg:col-span-6 bg-[#e0f2fe]/90 rounded-2xl p-5 sm:p-6 border border-sky-200/90 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-sky-950">
                    Pengaturan Nomor Darurat Sistem
                  </h3>
                  <p className="text-xs text-sky-700">
                    Nomor panggilan darurat resmi dan kontak medis yang ditampilkan pada sistem
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveSystemEmergency} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Ambulans / Medis Cepat
                    </label>
                    <input
                      type="text"
                      value={ambulanceNumber}
                      onChange={(e) => setAmbulanceNumber(e.target.value)}
                      placeholder="119"
                      className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Polisi / Darurat
                    </label>
                    <input
                      type="text"
                      value={policeNumber}
                      onChange={(e) => setPoliceNumber(e.target.value)}
                      placeholder="110"
                      className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Call Center Rumah Sakit
                    </label>
                    <input
                      type="text"
                      value={hospitalNumber}
                      onChange={(e) => setHospitalNumber(e.target.value)}
                      placeholder="(021) 500-119"
                      className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      WhatsApp Bantuan Cepat
                    </label>
                    <input
                      type="text"
                      value={whatsappNumber}
                      onChange={(e) => setWhatsappNumber(e.target.value)}
                      placeholder="085780001740"
                      className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kontak Dokter / Tenaga Medis Pembimbing
                  </label>
                  <input
                    type="text"
                    value={doctorContact}
                    onChange={(e) => setDoctorContact(e.target.value)}
                    placeholder="Dr. Kisna Pertiwi, M.Si. / Yusuf Affandi, S.Pd., M.Sc."
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
                  />
                </div>

                {emergencyConfigSaved && (
                  <div className="p-3 bg-emerald-100 border border-emerald-300 text-emerald-900 rounded-xl text-xs font-semibold flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Nomor darurat sistem berhasil disimpan dan diperbarui!</span>
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Simpan Nomor Darurat</span>
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="lg:col-span-6 bg-[#e0f2fe]/90 rounded-2xl p-5 sm:p-6 border border-sky-200/90 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-700 text-white flex items-center justify-center font-bold">
                    TG
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-sky-950">
                      Integrasi Bot Telegram
                    </h3>
                    <p className="text-xs text-sky-700">
                      Notifikasi otomatis kejadian jatuh & anomali langsung ke Telegram Anda
                    </p>
                  </div>
                </div>
                <span
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${
                    telegramBotToken && telegramChatId
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-amber-100 text-amber-800 border-amber-300'
                  }`}
                >
                  {telegramBotToken && telegramChatId ? 'Siap Kirim' : 'Belum Terhubung'}
                </span>
              </div>

              <form onSubmit={handleSaveTelegramConfig} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Bot Token Telegram
                  </label>
                  <input
                    type="text"
                    value={telegramBotToken}
                    onChange={(e) => setTelegramBotToken(e.target.value)}
                    placeholder="Contoh: 123456789:ABCdefGhIJKlmNoPQRstuVWXyz"
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">
                    Dapatkan dari @BotFather di aplikasi Telegram.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Chat ID Telegram / Channel / Group ID
                  </label>
                  <input
                    type="text"
                    value={telegramChatId}
                    onChange={(e) => setTelegramChatId(e.target.value)}
                    placeholder="Contoh: 987654321 atau @namachannel"
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
                  />
                  <span className="text-[10px] text-slate-500 mt-0.5 block">
                    ID pengguna atau grup tempat bot akan mengirim peringatan insiden real-time.
                  </span>
                </div>

                <div className="p-3 bg-white rounded-xl border border-sky-100 flex items-center justify-between">
                  <div className="text-xs">
                    <span className="font-bold text-slate-800 block">Kirim Otomatis Saat Insiden</span>
                    <span className="text-[11px] text-slate-500">Kirim notifikasi setiap jatuh atau anomali terjadi</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={telegramEnabled}
                    onChange={(e) => setTelegramEnabled(e.target.checked)}
                    className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
                  />
                </div>

                {telegramSaved && (
                  <div className="p-3 bg-emerald-100 border border-emerald-300 text-emerald-900 rounded-xl text-xs font-semibold flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Konfigurasi Bot Telegram berhasil disimpan!</span>
                  </div>
                )}

                {telegramTestResult && (
                  <div className="p-3 bg-sky-100 border border-sky-300 text-sky-900 rounded-xl text-xs font-semibold flex items-center gap-2">
                    <Info className="w-4 h-4 text-sky-700 shrink-0" />
                    <span>{telegramTestResult}</span>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleTestTelegramNotification}
                    disabled={telegramTestLoading}
                    className="px-4 py-2.5 bg-white border border-sky-300 text-sky-800 hover:bg-sky-50 text-xs font-bold rounded-xl shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {telegramTestLoading ? 'Mengirim...' : 'Kirim Uji Coba Telegram'}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Simpan Telegram</span>
                  </button>
                </div>
              </form>

              {/* Penerima Notifikasi Telegram (User Terdaftar) */}
              <div className="mt-5 pt-4 border-t border-sky-200">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-bold text-sky-950 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-sky-700" />
                    Penerima Notifikasi Pengguna Terdaftar ({connectedUsersList.length} User Terhubung)
                  </span>
                  <span className="text-[10px] bg-sky-100 text-sky-800 font-bold px-2 py-0.5 rounded-full">
                    Broadcast Otomatis
                  </span>
                </div>

                {connectedUsersList.length === 0 ? (
                  <p className="text-[11px] text-slate-500 italic bg-white p-3 rounded-xl border border-sky-100">
                    Belum ada akun keluarga/lansia yang menyetel Chat ID Telegram. Anda dapat mengaturnya di tab &quot;Data Akun &amp; Password&quot; atau pengguna dapat mengaturnya di menu profil masing-masing.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
                    {connectedUsersList.map((u) => (
                      <div
                        key={u.id}
                        className="p-2.5 bg-white rounded-xl border border-sky-100 flex items-center justify-between text-xs shadow-2xs"
                      >
                        <div>
                          <div className="font-bold text-slate-800">
                            {u.name} <span className="text-[10px] text-slate-400 font-normal">({u.role})</span>
                          </div>
                          {u.linkedPatient && (
                            <span className="text-[10.5px] text-sky-700 block mt-0.5">
                              Pasien: {u.linkedPatient}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono text-[11px] font-bold text-sky-900 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-200">
                            ID: {u.telegramChatId}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2 (KELUARGA & LANSIA): KONTAK & PREFERENSI DARURAT */}
      {!isAdmin && activeSubTab === 'emergency' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-in fade-in duration-300">
          <div className="lg:col-span-8 bg-[#e0f2fe]/90 rounded-2xl p-5 sm:p-6 border border-sky-200/90 shadow-sm">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-sky-950">
                  Nomor Darurat & Kontak Bantuan
                </h3>
                <p className="text-xs text-sky-700">
                  {isKeluarga
                    ? 'Atur kontak dokter dan nomor bantuan darurat saat lansia membutuhkan pertolongan cepat'
                    : 'Informasi kontak pendamping atau perawat yang dapat Anda hubungi sewaktu-waktu'}
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveEmergencyConfig} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nama Kontak Dokter / Pendamping
                  </label>
                  <input
                    type="text"
                    value={emergencyContactName}
                    onChange={(e) => setEmergencyContactName(e.target.value)}
                    placeholder="Contoh: Dr. Kisna Pertiwi, M.Si."
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Nomor WhatsApp / Telepon Bantuan
                  </label>
                  <input
                    type="tel"
                    value={emergencyPhone}
                    onChange={(e) => setEmergencyPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                    className="w-full bg-white border border-sky-200 rounded-xl px-3 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500 shadow-2xs font-mono font-bold"
                  />
                </div>
              </div>

              {emergencySaved && (
                <div className="text-xs p-2.5 bg-emerald-100 text-emerald-800 rounded-xl flex items-center gap-1.5 font-semibold">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  Kontak dan nomor darurat berhasil disimpan!
                </div>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  Simpan Kontak Bantuan
                </button>
              </div>
            </form>
          </div>

          <div className="lg:col-span-4 bg-[#e0f2fe]/90 rounded-2xl p-5 sm:p-6 border border-sky-200/90 shadow-sm space-y-3">
            <h4 className="text-sm font-bold text-sky-950 flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-sky-700" />
              Layanan Bantuan Darurat Resmi
            </h4>
            <div className="p-3 bg-white rounded-xl border border-sky-100 text-xs text-slate-600 space-y-2">
              <p className="font-semibold text-slate-800">
                Panggilan Darurat Indonesia:
              </p>
              <div className="flex items-center justify-between font-mono">
                <span>Ambulans / Medis:</span>
                <strong className="text-sky-700 font-bold">{ambulanceNumber}</strong>
              </div>
              <div className="flex items-center justify-between font-mono">
                <span>Polisi / Bantuan Cepat:</span>
                <strong className="text-sky-700 font-bold">{policeNumber}</strong>
              </div>
              <div className="flex items-center justify-between font-mono">
                <span>Call Center RS:</span>
                <strong className="text-sky-700 font-bold">{hospitalNumber}</strong>
              </div>
              <div className="flex items-center justify-between font-mono">
                <span>WhatsApp Siaga:</span>
                <strong className="text-emerald-700 font-bold">{whatsappNumber}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: TENTANG SISTEM (ADMIN) ATAU PANDUAN (KELUARGA/LANSIA) */}
      {activeSubTab === 'system-or-guide' && (
        <div className="animate-in fade-in duration-300">
          {isAdmin ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-[#e0f2fe]/90 rounded-2xl p-6 border border-sky-200/90 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-sky-200/70 flex items-center justify-center text-sky-800">
                      <Info className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-sky-950">
                        Informasi Aplikasi
                      </h3>
                      <p className="text-xs text-sky-700">
                        Detail versi dan build
                      </p>
                    </div>
                  </div>
                  <div className="space-y-4 text-xs">
                    <div className="border-b border-sky-200/70 pb-2">
                      <span className="text-[10px] font-bold text-sky-800 uppercase tracking-wider block">
                        NAMA SISTEM
                      </span>
                      <span className="text-sm font-bold text-slate-800">FallSense</span>
                    </div>
                    <div className="border-b border-sky-200/70 pb-2">
                      <span className="text-[10px] font-bold text-sky-800 uppercase tracking-wider block">
                        VERSI
                      </span>
                      <span className="text-sm font-mono font-bold text-slate-800">V1.0.0-Release</span>
                    </div>
                    <div className="border-b border-sky-200/70 pb-2">
                      <span className="text-[10px] font-bold text-sky-800 uppercase tracking-wider block">
                        BUILD
                      </span>
                      <span className="text-sm font-mono font-semibold text-slate-800">
                        #20260511-083
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-sky-800 uppercase tracking-wider block">
                        TANGGAL RILIS
                      </span>
                      <span className="text-sm font-bold text-slate-800">24 MEI 2026</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#e0f2fe]/90 rounded-2xl p-6 border border-sky-200/90 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-sky-200/70 flex items-center justify-center text-sky-800">
                      <Cpu className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-sky-950">
                        Hardware Wearable
                      </h3>
                      <p className="text-xs text-sky-700">
                        Stack modul sensor
                      </p>
                    </div>
                  </div>
                  <div className="space-y-3 text-xs">
                    <div className="border-b border-sky-200/70 pb-2">
                      <span className="font-bold text-slate-800 block">
                        ESP 32 (dual-core 240 MHz)
                      </span>
                      <span className="text-[11px] text-slate-600">
                        Mikrokontroler Utama + Wi-Fi
                      </span>
                    </div>
                    <div className="border-b border-sky-200/70 pb-2">
                      <span className="font-bold text-slate-800 block">
                        MPU9250 - 9 axis IMU
                      </span>
                      <span className="text-[11px] text-slate-600">
                        Akselerometer + Giroskop + Magnetometer
                      </span>
                    </div>
                    <div className="border-b border-sky-200/70 pb-2">
                      <span className="font-bold text-slate-800 block">
                        MAX30102 - Oksimetri
                      </span>
                      <span className="text-[11px] text-slate-600">
                        Detak jantung (BPM) + SpO2
                      </span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-800 block">
                        Li-Po LP582728 (400mAh)
                      </span>
                      <span className="text-[11px] text-slate-600">
                        Baterai proteksi overcharge
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-[#e0f2fe]/90 rounded-2xl p-6 border border-sky-200/90 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-sky-200/70 flex items-center justify-center text-sky-800">
                      <GraduationCap className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-sky-950">
                        Pengembang & Pembimbing
                      </h3>
                      <p className="text-xs text-sky-700">
                        Institut Teknologi Sumatera (ITERA)
                      </p>
                    </div>
                  </div>
                  <div className="space-y-4 text-xs">
                    <div className="border-b border-sky-200/70 pb-3">
                      <span className="text-[10px] font-bold text-sky-800 uppercase tracking-wider block">
                        PENGEMBANG / MAHASISWA
                      </span>
                      <span className="font-bold text-slate-900 block text-sm mt-0.5">
                        Awi Masfufah (122490031)
                      </span>
                      <span className="text-[11px] text-slate-600 font-medium block mt-1">
                        Program Studi Rekayasa Instrumentasi dan Automasi
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-sky-800 uppercase tracking-wider block mb-2.5">
                        DOSEN PEMBIMBING TUGAS AKHIR
                      </span>
                      <div className="space-y-3">
                        <div className="border-b border-sky-200/70 pb-2.5">
                          <span className="font-bold text-slate-900 block text-xs">
                            1. Kisna Pertiwi, M.Si.
                          </span>
                          <span className="text-[11px] text-slate-600 block mt-0.5">
                            Dosen Pembimbing 1
                          </span>
                        </div>
                        <div>
                          <span className="font-bold text-slate-900 block text-xs">
                            2. Yusuf Affandi, S.Pd., M.Sc.
                          </span>
                          <span className="text-[11px] text-slate-600 block mt-0.5">
                            Dosen Pembimbing 2
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="pt-3 border-t border-sky-200/70">
                      <span className="font-bold text-sky-950 block text-xs">
                        Institut Teknologi Sumatera (ITERA)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : isKeluarga ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-[#e0f2fe]/90 rounded-2xl p-6 border border-sky-200/90 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center">
                    <Activity className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-sky-950">
                      Cara Membaca Parameter Kesehatan di Dasbor
                    </h3>
                    <p className="text-xs text-sky-700">
                      Indikator normal dan tanda bahaya
                    </p>
                  </div>
                </div>
                <div className="space-y-3 text-xs text-slate-700">
                  <div className="p-3 bg-white rounded-xl border border-sky-100">
                    <strong className="text-emerald-700 block mb-0.5">1. Detak Jantung (Bpm)</strong>
                    Rentang normal lansia saat istirahat adalah 60 - 100 bpm. Nilai di atas 100 bpm atau di bawah 50 bpm menandakan anomali.
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-sky-100">
                    <strong className="text-sky-700 block mb-0.5">2. Saturasi Oksigen (SpO2)</strong>
                    Kadar oksigen normal adalah 95% - 100%. Jika berada di bawah 95%, sistem akan memicu status waspada.
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-sky-100">
                    <strong className="text-amber-700 block mb-0.5">3. Nilai SVM (Akselerasi Gerak)</strong>
                    Aktivitas berjalan normal menghasilkan SVM 0.9g - 1.2g. Lonjakan di atas 1.4g menandakan benturan/impact keras.
                  </div>
                </div>
              </div>

              <div className="bg-[#e0f2fe]/90 rounded-2xl p-6 border border-sky-200/90 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-sky-950">
                      Langkah Tanggap Darurat Saat Terjadi Jatuh
                    </h3>
                    <p className="text-xs text-sky-700">
                      Tindakan segera yang perlu dilakukan keluarga
                    </p>
                  </div>
                </div>
                <div className="space-y-3 text-xs text-slate-700">
                  <div className="p-3 bg-white rounded-xl border border-rose-100">
                    <strong className="text-rose-700 block mb-0.5">Langkah 1: Periksa Lansia</strong>
                    Segera periksa lansia yang tertera pada notifikasi darurat merah.
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-rose-100">
                    <strong className="text-rose-700 block mb-0.5">Langkah 2: Hubungi Pendamping / Langsung Datangi</strong>
                    Pastikan lansia dalam keadaan sadar dan jangan memindahkan secara paksa jika ada keluhan cedera tulang belakang.
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-rose-100">
                    <strong className="text-emerald-700 block mb-0.5">Langkah 3: Konfirmasi Penanganan</strong>
                    Tekan tombol "Konfirmasi" pada dasbor agar penanganan tercatat di sistem.
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="bg-[#e0f2fe]/90 rounded-2xl p-6 border border-sky-200/90 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center">
                    <BookOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-sky-950">
                      Petunjuk Pemakaian Sensor Wearable
                    </h3>
                    <p className="text-xs text-sky-700">
                      Cara memakai alat agar deteksi akurat
                    </p>
                  </div>
                </div>
                <div className="space-y-3 text-xs text-slate-700">
                  <div className="p-3 bg-white rounded-xl border border-sky-100">
                    <strong className="text-slate-800 block mb-0.5">1. Posisi Sabuk Pinggang</strong>
                    Pasang perangkat di sabuk atau pinggang sebelah kanan dengan posisi tegak lurus.
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-sky-100">
                    <strong className="text-slate-800 block mb-0.5">2. Lampu Indikator Hijau</strong>
                    Lampu hijau berkedip perlahan menandakan koneksi Wi-Fi dan sensor bekerja normal.
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-sky-100">
                    <strong className="text-slate-800 block mb-0.5">3. Pengisian Daya Baterai</strong>
                    Isi daya alat menggunakan kabel USB saat baterai menunjukkan di bawah 20%.
                  </div>
                </div>
              </div>

              <div className="bg-[#e0f2fe]/90 rounded-2xl p-6 border border-sky-200/90 shadow-sm">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center">
                    <PhoneCall className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-sky-950">
                      Bantuan Petugas & Keluarga
                    </h3>
                    <p className="text-xs text-sky-700">
                      Bantuan selalu siap mendampingi Anda
                    </p>
                  </div>
                </div>
                <div className="p-4 bg-white rounded-xl border border-sky-100 text-xs text-slate-700 space-y-2">
                  <p>
                    Jika Anda merasa pusing, lemas, atau tidak sengaja terjatuh, tetap tenang di posisi yang aman. Sistem FallSense telah mengirimkan sinyal bahaya secara otomatis ke ruang pengawas dan keluarga Anda.
                  </p>
                  <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between font-bold text-sky-800">
                    <span>Telepon Darurat Pendamping:</span>
                    <span className="font-mono text-sm">(+62) 857-8000-1740</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SUBTAB: DATABASE & PENYIMPANAN DATA PERSISTEN (KHUSUS ADMINISTRATOR) */}
      {isAdmin && activeSubTab === 'database' && (
        <div className="space-y-6 animate-in fade-in duration-300">
          {/* Header Banner */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-sky-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-sky-500/20 shrink-0">
                <Database className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                    Database Sistem & Manajemen Persistensi
                  </h3>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                    <Shield className="w-3 h-3 text-amber-700" />
                    Khusus Administrator
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    Status: {dbStatus?.status || 'Aktif & Real-Time'}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl leading-relaxed">
                  Fitur eksklusif Administrator: Setiap perubahan apapun yang terjadi dalam web ini dari user manapun dan dari device manapun (menambahkan data, memperbarui data, maupun menghapus data) tersimpan secara persisten ke database dan disinkronkan secara real-time ke seluruh web.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 w-full md:w-auto">
              <button
                type="button"
                onClick={handleVerifyDatabase}
                disabled={dbVerifyLoading}
                className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${dbVerifyLoading ? 'animate-spin' : ''}`} />
                <span>{dbVerifyLoading ? 'Memverifikasi...' : 'Sinkronkan Database'}</span>
              </button>

              <a
                href={ApiService.getDatabaseBackupUrl()}
                download
                className="flex-1 md:flex-none flex items-center justify-center gap-1.5 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Cadangan (.JSON)</span>
              </a>
            </div>
          </div>

          {/* Feedback Toast */}
          {dbToast && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl flex items-center gap-2 animate-in fade-in">
              <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{dbToast}</span>
            </div>
          )}

          {/* 4 Database Metric Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Engine Type */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 shrink-0">
                <HardDrive className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  ENGINE PENYIMPANAN
                </span>
                <div className="text-sm font-extrabold text-slate-800 mt-0.5 truncate">
                  Atomic File JSON DB
                </div>
                <p className="text-[11px] font-mono text-slate-500 mt-1 truncate">
                  data/fallsense_db.json
                </p>
              </div>
            </div>

            {/* File Size */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                <Server className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  UKURAN BERKAS DATABASE
                </span>
                <div className="text-xl font-extrabold text-slate-800 font-mono mt-0.5">
                  {dbStatus?.fileSizeKb ? `${dbStatus.fileSizeKb} KB` : '24.8 KB'}
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Penyimpanan terkompresi & aman
                </p>
              </div>
            </div>

            {/* Total Records */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  TOTAL REKOR DATA
                </span>
                <div className="text-xl font-extrabold text-slate-800 font-mono mt-0.5">
                  {dbStatus?.counts?.total ?? '100+'} Rekor
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Pasien, notifikasi & audit log
                </p>
              </div>
            </div>

            {/* Web Activity Recording */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200 shadow-sm flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 shrink-0">
                <Activity className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                  AKTIVITAS WEB TERDATA
                </span>
                <div className="text-sm font-extrabold text-purple-700 mt-0.5 flex items-center gap-1.5">
                  <span>100% Real-Time</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Setiap klik, navigasi & aksi dicatat
                </p>
              </div>
            </div>
          </div>

          {/* Detailed Entity Counts Grid */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 border border-sky-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h4 className="text-sm sm:text-base font-bold text-slate-900">
                  Rincian Entitas Data Tersimpan di Database
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Distribusi data yang tersimpan secara terstruktur di dalam berkas penyimpanan sistem
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-sky-800 bg-sky-50 border border-sky-200 px-3 py-1 rounded-lg self-start sm:self-auto">
                Sinkronisasi: {dbStatus?.lastSaved ? new Date(dbStatus.lastSaved).toLocaleTimeString('id-ID') + ' WIB' : 'Otomatis'}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Pengguna</span>
                <div className="text-lg font-extrabold text-slate-800 font-mono mt-1">
                  {dbStatus?.counts?.users ?? registeredUsers.length} Akun
                </div>
                <span className="text-[10px] text-slate-500">Admin, Keluarga, Lansia</span>
              </div>

              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Data Pasien</span>
                <div className="text-lg font-extrabold text-slate-800 font-mono mt-1">
                  {dbStatus?.counts?.patients ?? 5} Lansia
                </div>
                <span className="text-[10px] text-slate-500">Profil & Device IoT</span>
              </div>

              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Kejadian Insiden</span>
                <div className="text-lg font-extrabold text-slate-800 font-mono mt-1">
                  {dbStatus?.counts?.events ?? 4} Insiden
                </div>
                <span className="text-[10px] text-slate-500">Jatuh & anomali vital</span>
              </div>

              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Notifikasi</span>
                <div className="text-lg font-extrabold text-slate-800 font-mono mt-1">
                  {dbStatus?.counts?.notifications ?? 4} Pesan
                </div>
                <span className="text-[10px] text-slate-500">Status konfirmasi & baca</span>
              </div>

              <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200/80">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Audit Log Web</span>
                <div className="text-lg font-extrabold text-indigo-700 font-mono mt-1">
                  {dbStatus?.counts?.auditLogs ?? 20}+ Aktivitas
                </div>
                <span className="text-[10px] text-slate-500">Semua aktivitas web</span>
              </div>
            </div>
          </div>

          {/* Architecture & Activity Recording Transparency Card */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-gradient-to-br from-sky-50/80 to-blue-50/80 rounded-2xl p-5 sm:p-6 border border-sky-200/90 shadow-2xs space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center font-bold text-xs">
                  <Activity className="w-4 h-4" />
                </div>
                <h4 className="text-sm sm:text-base font-bold text-sky-950">
                  Pencatatan Seluruh Aktivitas Web
                </h4>
              </div>
              <p className="text-xs text-sky-900/80 leading-relaxed">
                Setiap interaksi yang terjadi pada antarmuka web secara otomatis dicatat ke dalam database:
              </p>
              <ul className="text-xs text-sky-900/90 space-y-1.5 list-disc pl-4">
                <li><strong>Sesi Autentikasi:</strong> Masuk (Login), Keluar (Logout), dan Registrasi akun baru.</li>
                <li><strong>Navigasi Antarmuka:</strong> Berpindah halaman Dashboard, Analisis Real-Time, Manajemen Pasien, Notifikasi, dan Pengaturan.</li>
                <li><strong>Interaksi Pasien:</strong> Memilih/melihat telemetri pasien, menambah pasien baru, memperbarui profil, dan menghapus pasien.</li>
                <li><strong>Alarm & Notifikasi:</strong> Konfirmasi peringatan jatuh darurat, menandai notifikasi dibaca, dan konfirmasi serentak.</li>
                <li><strong>Pengujian & Simulasi:</strong> Satu panel simulasi terintegrasi untuk kejadian jatuh dan anomali vital dengan pencatatan realtime ke notifikasi web.</li>
                <li><strong>Ekspor & Backup:</strong> Pengunduhan CSV laporan telemetri, CSV audit log, dan cadangan JSON database.</li>
              </ul>
              {onNavigate && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => onNavigate('history')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-2xs"
                  >
                    <span>Lihat Seluruh Log Aktivitas di Riwayat Akun</span>
                    <span className="text-sm">→</span>
                  </button>
                </div>
              )}
            </div>

            <div className="bg-gradient-to-br from-indigo-50/80 to-sky-50/80 rounded-2xl p-5 sm:p-6 border border-indigo-200/90 shadow-2xs space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                  <Shield className="w-4 h-4" />
                </div>
                <h4 className="text-sm sm:text-base font-bold text-indigo-950">
                  Keamanan & Mekanisme Penyimpanan Persisten
                </h4>
              </div>
              <p className="text-xs text-indigo-900/80 leading-relaxed">
                Database dirancang dengan prinsip ketahanan data (data durability) standar industri IoT:
              </p>
              <ul className="text-xs text-indigo-900/90 space-y-1.5 list-disc pl-4">
                <li><strong>Atomic Write Protection:</strong> Setiap operasi tulis disimpan ke berkas sementara (.tmp) sebelum di-rename secara atomik untuk mencegah korupsi data akibat mati lampu atau kegagalan jaringan.</li>
                <li><strong>Server-Side Persistent Storage:</strong> Disimpan permanen di path <code>data/fallsense_db.json</code> pada server, sehingga data tidak terhapus saat berpindah perangkat atau membersihkan cache browser.</li>
                <li><strong>Multi-Device Real-Time Sync:</strong> Perubahan yang dilakukan oleh keluarga atau administrator langsung tersinkronisasi ke seluruh layar pemantauan.</li>
                <li><strong>Sanitasi Notifikasi Otomatis:</strong> Sesuai kebijakan sistem, seluruh teks "Kamar Utama" telah dihapus dan disanitasi dari seluruh notifikasi kejadian.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Modal Edit Telegram User (Admin) */}
      {editingTelegramUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-sky-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-800 flex items-center justify-center font-bold text-sm">
                  TG
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800">
                    Atur Telegram Pengguna
                  </h4>
                  <p className="text-xs text-slate-500">
                    {editingTelegramUser.firstName} {editingTelegramUser.lastName} ({editingTelegramUser.role})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingTelegramUser(null)}
                className="text-slate-400 hover:text-slate-600 text-lg font-bold p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveUserTelegramByAdmin} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Chat ID Telegram Pengguna
                </label>
                <input
                  type="text"
                  value={editTelegramChatId}
                  onChange={(e) => setEditTelegramChatId(e.target.value)}
                  placeholder="Contoh: 987654321"
                  className="w-full bg-slate-50 border border-sky-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  ID akun Telegram keluarga/lansia untuk menerima notifikasi otomatis dari bot admin saat ada insiden jatuh atau anomali.
                </span>
              </div>

              <div className="p-3 bg-sky-50/70 rounded-xl border border-sky-100 flex items-center justify-between text-xs">
                <div>
                  <span className="font-bold text-slate-800 block">Status Pengiriman Notifikasi</span>
                  <span className="text-[10px] text-slate-500">Kirim peringatan otomatis ke Telegram pengguna</span>
                </div>
                <input
                  type="checkbox"
                  checked={editTelegramEnabled}
                  onChange={(e) => setEditTelegramEnabled(e.target.checked)}
                  className="w-4 h-4 accent-sky-600 rounded cursor-pointer"
                />
              </div>

              {editTelegramModalResult && (
                <div className="p-2.5 bg-sky-100 border border-sky-200 text-sky-900 rounded-xl text-xs font-semibold">
                  {editTelegramModalResult}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={handleTestEditUserTelegram}
                  disabled={editTelegramSaving || !editTelegramChatId}
                  className="px-3 py-2 bg-white border border-sky-200 hover:bg-sky-50 text-sky-800 text-xs font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                >
                  Uji Coba Kirim
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingTelegramUser(null)}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-semibold rounded-xl cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={editTelegramSaving}
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    {editTelegramSaving ? 'Menyimpan...' : 'Simpan'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete User Account Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={!!accountToDelete}
        title="Hapus Akun Pengguna"
        message={`Apakah Anda yakin ingin menghapus akun ${accountToDelete?.firstName} ${accountToDelete?.lastName} (${accountToDelete?.role}) dengan email "${accountToDelete?.email}"? Seluruh data akun beserta kata sandi akan dihapus permanen dari sistem.`}
        onConfirm={handleConfirmDeleteUser}
        onCancel={() => setAccountToDelete(null)}
      />
    </div>
  );
};

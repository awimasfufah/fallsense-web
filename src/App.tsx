import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Patient,
  TelemetryPoint,
  EventLog,
  NotificationItem,
  UserProfile,
  ActiveNav,
  AccountAuditLog,
  UserPreferences,
} from './types';
import { ApiService } from './services/api';
import { TopNavbar } from './components/TopNavbar';
import { Sidebar } from './components/Sidebar';
import { BottomNavbar } from './components/BottomNavbar';
import { DashboardView } from './components/views/DashboardView';
import { RealTimeAnalyticsView } from './components/views/RealTimeAnalyticsView';
import { PatientManagementView } from './components/views/PatientManagementView';
import { AccountHistoryView } from './components/views/AccountHistoryView';
import { NotificationsView } from './components/views/NotificationsView';
import { SettingsView } from './components/views/SettingsView';
import { LoginView } from './components/views/LoginView';
import { RegisterView } from './components/views/RegisterView';
import { SplashView } from './components/views/SplashView';
import { AddPatientModal } from './components/modals/AddPatientModal';
import { EventDetailModal } from './components/modals/EventDetailModal';
import { DeleteConfirmModal } from './components/modals/DeleteConfirmModal';
import {
  getIndonesianDate,
  getIndonesianTime,
  getIndonesianShortTime,
} from './utils/date';
import { getAllowedNavs, canAccessNav, canDownloadCsv } from './utils/rbac';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

// Initial fallback mock data in case network is disconnected
const todayDateStr = getIndonesianDate();

const defaultUser: UserProfile = {
  id: 'USR-01',
  firstName: 'Awi',
  lastName: 'Masfufah',
  email: 'awi.masfufah@fallsense.my.id',
  phone: '085780001740',
  role: 'Administrator',
  adminId: 'ADM-122490031',
  registeredDate: todayDateStr,
};

const defaultPatients: Patient[] = [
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


const SESSION_USER_KEY = 'fallsense_session_user';

export default function App() {
  // App flow stage: 'splash' -> 'login' / 'register' -> 'main'
  const [appStage, setAppStage] = useState<'splash' | 'login' | 'register' | 'main'>('splash');
  const [activeNav, setActiveNav] = useState<ActiveNav>('dashboard');
  const [currentUser, setCurrentUser] = useState<UserProfile>(() => {
    if (typeof window !== 'undefined') {
      // Clear legacy localStorage auto-login keys
      localStorage.removeItem('carepulse_user');
      localStorage.removeItem('fallsense_auth_token');
      const saved = sessionStorage.getItem(SESSION_USER_KEY);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (parsed && parsed.role) return parsed;
        } catch {}
      }
    }
    return defaultUser;
  });

  const [patients, setPatients] = useState<Patient[]>(defaultPatients);
  const [selectedPatientId, setSelectedPatientId] = useState<string>('ID-001');
  const [events, setEvents] = useState<EventLog[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [accountLogs, setAccountLogs] = useState<AccountAuditLog[]>([]);
  const [chartRange, setChartRange] = useState<'1m' | '5m' | '1h'>('1m');
  const [searchQuery, setSearchQuery] = useState('');
  const [preferencesLoaded, setPreferencesLoaded] = useState(false);

  // Modals state
  const [isAddPatientOpen, setIsAddPatientOpen] = useState(false);
  const [patientToEdit, setPatientToEdit] = useState<Patient | null>(null);
  const [patientToDelete, setPatientToDelete] = useState<Patient | null>(null);
  const [selectedEventForModal, setSelectedEventForModal] = useState<EventLog | null>(null);

  // Helper to generate realistic multi-range telemetry series per patient
  const generatePatientTelemetryPoints = useCallback(
    (p: Patient, range: '1m' | '5m' | '1h'): TelemetryPoint[] => {
      const now = Date.now();
      const count = range === '1m' ? 35 : range === '5m' ? 60 : 60;
      const intervalMs = range === '1m' ? 1500 : range === '5m' ? 5000 : 60000;
      const isAlert = p.status === 'Alert';
      const baseSvm = p.svm || 0.98;
      const baseHr = p.heartRate || 74;
      const baseSpo2 = p.spo2 || 97;
      const points: TelemetryPoint[] = [];

      for (let i = count - 1; i >= 0; i--) {
        const t = new Date(now - i * intervalMs);
        const timeStr =
          range === '1h'
            ? getIndonesianShortTime(t)
            : getIndonesianTime(t);

        let ptSvm: number;
        let ptHr: number;
        let ptSpo2: number;

        if (isAlert && i >= count - 8) {
          ptSvm = baseSvm;
          ptHr = baseHr;
          ptSpo2 = baseSpo2;
        } else if (isAlert) {
          ptSvm = Number((1.02 + Math.sin(i / 2) * 0.08).toFixed(2));
          ptHr = Math.round(76 + Math.sin(i) * 3);
          ptSpo2 = Math.min(100, Math.max(90, Math.round(baseSpo2 + 1)));
        } else {
          ptSvm = Number((baseSvm + Math.sin(i / 2) * 0.06 + (Math.random() - 0.5) * 0.04).toFixed(2));
          ptHr = Math.round(baseHr + (Math.random() - 0.5) * 3);
          ptSpo2 = Math.min(100, Math.max(94, Math.round(baseSpo2 + (Math.random() - 0.5) * 1)));
        }

        points.push({
          time: timeStr,
          timestamp: t.getTime(),
          svm: Math.max(0.65, ptSvm),
          impactThreshold: 1.4,
          freefallThreshold: 0.8,
          roll: p.roll,
          pitch: p.pitch,
          yaw: p.yaw,
          heartRate: ptHr,
          spo2: ptSpo2,
        });
      }
      return points;
    },
    []
  );

  // State: Per-patient real-time telemetry buffer
  const [telemetryByPatient, setTelemetryByPatient] = useState<Record<string, TelemetryPoint[]>>(() => {
    const initialMap: Record<string, TelemetryPoint[]> = {};
    defaultPatients.forEach((p) => {
      const now = Date.now();
      const count = 35;
      const baseSvm = p.svm || 0.98;
      const baseHr = p.heartRate || 74;
      const baseSpo2 = p.spo2 || 97;
      const isAlert = p.status === 'Alert';
      const pts: TelemetryPoint[] = [];

      for (let i = count - 1; i >= 0; i--) {
        const t = new Date(now - i * 1500);
        const timeStr = getIndonesianTime(t);
        const ptSvm = isAlert && i >= count - 8 ? baseSvm : Number((baseSvm + Math.sin(i / 2) * 0.06).toFixed(2));
        const ptHr = Math.round(baseHr + (Math.random() - 0.5) * 2);
        const ptSpo2 = Math.min(100, Math.max(90, Math.round(baseSpo2)));

        pts.push({
          time: timeStr,
          timestamp: t.getTime(),
          svm: Math.max(0.65, ptSvm),
          impactThreshold: 1.4,
          freefallThreshold: 0.8,
          roll: p.roll,
          pitch: p.pitch,
          yaw: p.yaw,
          heartRate: ptHr,
          spo2: ptSpo2,
        });
      }
      initialMap[p.id] = pts;
    });
    return initialMap;
  });

  // Fetch initial data from Express API
  const loadDataFromApi = useCallback(async () => {
    try {
      const token = ApiService.getToken();
      if (token) {
        const me = await ApiService.getProfile();
        if (me && me.id && me.role) {
          setCurrentUser(me);
          sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(me));
        }
      }
    } catch {
      // Keep state
    }

    try {
      const patientRes = await ApiService.getPatients();
      if (patientRes && patientRes.patients) {
        setPatients(patientRes.patients);
      }
    } catch {
      // Keep state
    }

    try {
      const eventRes = await ApiService.getEvents();
      if (eventRes && eventRes.events) {
        setEvents(eventRes.events);
      }
    } catch {
      // Keep state
    }

    try {
      const notifRes = await ApiService.getNotifications();
      if (notifRes && notifRes.notifications) {
        setNotifications(notifRes.notifications);
      }
    } catch {
      // Keep state
    }

    try {
      const auditRes = await ApiService.getAccountLogs();
      if (auditRes && auditRes.logs) {
        setAccountLogs(auditRes.logs);
      }
    } catch {
      // Keep state
    }

  }, []);

  useEffect(() => {
    if (appStage === 'main') {
      loadDataFromApi();
    }
  }, [appStage, loadDataFromApi]);

  // Multi-Device Real-Time Sync function: synchronizes all state with the persistent database
  const syncFromApi = useCallback(async () => {
    try {
      const sync = await ApiService.syncState();
      if (!sync) return;

      if (Array.isArray(sync.patients)) {
        setPatients((prev) => {
          if (prev.length !== sync.patients.length) {
            return sync.patients;
          }
          const differs = prev.some((p) => {
            const sp = sync.patients.find((item) => item.id === p.id);
            if (!sp) return true;
            return (
              p.name !== sp.name ||
              p.status !== sp.status ||
              p.room !== sp.room ||
              p.age !== sp.age ||
              p.gender !== sp.gender ||
              p.device !== sp.device ||
              p.ipAddress !== sp.ipAddress ||
              p.battery !== sp.battery ||
              p.svm !== sp.svm ||
              p.heartRate !== sp.heartRate ||
              p.spo2 !== sp.spo2 ||
              p.roll !== sp.roll ||
              p.pitch !== sp.pitch ||
              p.yaw !== sp.yaw ||
              p.updatedAt !== sp.updatedAt
            );
          });
          return differs ? sync.patients : prev;
        });
      }

      if (Array.isArray(sync.notifications)) {
        setNotifications((prev) => {
      const nextNotifications = sync.notifications;
          const differs =
            nextNotifications.length !== prev.length ||
            nextNotifications.some((next, index) => {
              const current = prev[index];
              return (
                !current ||
                next.id !== current.id ||
                next.isConfirmed !== current.isConfirmed ||
                next.isRead !== current.isRead ||
                next.title !== current.title ||
                next.time !== current.time ||
                next.date !== current.date
              );
            });
          return differs ? nextNotifications : prev;
        });
      }

      if (Array.isArray(sync.events)) {
        setEvents((prev) => {
          if (prev.length !== sync.events.length) {
            return sync.events;
          }
          const differs = prev.some((e) => {
            const se = sync.events.find((item) => item.id === e.id);
            if (!se) return true;
            return (
              e.id !== se.id ||
              e.confirmed !== se.confirmed ||
              e.confirmedBy !== se.confirmedBy ||
              e.confirmedAt !== se.confirmedAt ||
              e.time !== se.time ||
              e.svm !== se.svm
            );
          });
          return differs ? sync.events : prev;
        });
      }

      if (sync.preferences) {
        // Navigation is local UI state. Do not overwrite the page the user is
        // currently viewing when realtime sync returns an older preference.
        setSelectedPatientId(sync.preferences.selectedPatientId);
        setChartRange(sync.preferences.chartRange);
        setSearchQuery(sync.preferences.searchQuery);
        setPreferencesLoaded(true);
      }

      if (Array.isArray(sync.auditLogs)) {
        setAccountLogs((prev) => {
          if (prev.length !== sync.auditLogs.length || prev[0]?.id !== sync.auditLogs[0]?.id) {
            return sync.auditLogs;
          }
          return prev;
        });
      }
    } catch {
      // Ignore network blip
    }
  }, []);

  // Multi-device synchronization uses SSE for low latency and a serialized polling
  // watchdog so a slow database request cannot overwrite a newer browser state.
  const syncInFlightRef = useRef(false);
  useEffect(() => {
    if (appStage !== 'main') return;

    const syncOnce = async () => {
      if (syncInFlightRef.current) return;
      syncInFlightRef.current = true;
      try {
        await syncFromApi();
      } finally {
        syncInFlightRef.current = false;
      }
    };

    // SSE is the low-latency path; polling remains a watchdog for reconnects,
    // serverless cold starts, and updates made while the stream is unavailable.
    void syncOnce();
    const stream = new EventSource(ApiService.getRealtimeStreamUrl());
    const handleRealtimeEvent = () => {
      void syncOnce();
    };
    stream.addEventListener('sync_needed', handleRealtimeEvent);
    stream.addEventListener('activity_changed', handleRealtimeEvent);
    stream.addEventListener('telemetry_changed', handleRealtimeEvent);
    stream.addEventListener('notifications_changed', handleRealtimeEvent);

    const syncInterval = window.setInterval(syncOnce, 5000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') void syncOnce();
    };
    window.addEventListener('visibilitychange', handleVisibility);

    return () => {
      stream.removeEventListener('sync_needed', handleRealtimeEvent);
      stream.removeEventListener('activity_changed', handleRealtimeEvent);
      stream.removeEventListener('telemetry_changed', handleRealtimeEvent);
      stream.removeEventListener('notifications_changed', handleRealtimeEvent);
      stream.close();
      window.clearInterval(syncInterval);
      window.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [appStage, syncFromApi]);

  useEffect(() => {
    if (appStage !== 'main' || !preferencesLoaded) return;
    const saveTimer = window.setTimeout(() => {
      void ApiService.savePreferences({ activeNav, selectedPatientId, chartRange, searchQuery });
    }, 250);
    return () => window.clearTimeout(saveTimer);
  }, [appStage, preferencesLoaded, activeNav, selectedPatientId, chartRange, searchQuery]);

  // Fetch chart data specifically when selected patient or range changes
  useEffect(() => {
    if (appStage !== 'main') return;
    let isMounted = true;
    ApiService.getTelemetryChart(chartRange, selectedPatientId)
      .then((res) => {
        if (isMounted && res && res.data && res.data.length > 0) {
          setTelemetryByPatient((prev) => ({
            ...prev,
            [selectedPatientId]: res.data,
          }));
        }
      })
      .catch(() => {
        const pt = patients.find((p) => p.id === selectedPatientId) || patients[0];
        if (pt && isMounted) {
          setTelemetryByPatient((prev) => ({
            ...prev,
            [selectedPatientId]: generatePatientTelemetryPoints(pt, chartRange),
          }));
        }
      });
    return () => {
      isMounted = false;
    };
  }, [selectedPatientId, chartRange, appStage, generatePatientTelemetryPoints, patients]);

  // Real-time synchronization loop (simulate live telemetry stream per individual patient)
  useEffect(() => {
    if (appStage !== 'main') return;

    const interval = setInterval(() => {
      const now = new Date();
      const timeStr =
        chartRange === '1h'
          ? getIndonesianShortTime(now)
          : getIndonesianTime(now);
      const timestamp = now.getTime();

      // 1. Update ALL patients with distinct realistic physiological variations
      setPatients((prevPatients) => {
        return prevPatients.map((p) => {
          if (p.status === 'Aktif') {
            const jitter = (Math.random() - 0.5) * 0.05;
            const newSvm = Number(Math.max(0.85, Math.min(1.22, p.svm + jitter)).toFixed(2));
            const newRoll = Math.max(-45, Math.min(45, p.roll + Math.round((Math.random() - 0.5) * 2)));
            const newPitch = Math.max(-45, Math.min(45, p.pitch + Math.round((Math.random() - 0.5) * 2)));
            const newHeart = Math.round(p.heartRate + (Math.random() - 0.5) * 2);
            const clampedHeart = Math.max(68, Math.min(84, newHeart));
            return {
              ...p,
              svm: newSvm,
              roll: newRoll,
              pitch: newPitch,
              heartRate: clampedHeart,
              updatedAt: now.toISOString(),
            };
          } else if (p.status === 'Alert') {
            const jitter = (Math.random() - 0.5) * 0.04;
            const newSvm = Number(Math.max(2.1, Math.min(2.55, p.svm + jitter)).toFixed(2));
            return {
              ...p,
              svm: newSvm,
              updatedAt: now.toISOString(),
            };
          }
          return p;
        });
      });

      // 2. Append new real-time tick to EACH patient's own telemetry history
      setTelemetryByPatient((prevMap) => {
        const nextMap: Record<string, TelemetryPoint[]> = { ...prevMap };
        patients.forEach((p) => {
          const existing = nextMap[p.id] || generatePatientTelemetryPoints(p, chartRange);
          const newPoint: TelemetryPoint = {
            time: timeStr,
            timestamp,
            svm: p.svm,
            impactThreshold: 1.4,
            freefallThreshold: 0.8,
            roll: p.roll,
            pitch: p.pitch,
            yaw: p.yaw,
            heartRate: p.heartRate,
            spo2: p.spo2,
          };
          const maxLen = chartRange === '1m' ? 40 : chartRange === '5m' ? 60 : 60;
          const updated = [...existing, newPoint];
          if (updated.length > maxLen) updated.shift();
          nextMap[p.id] = updated;
        });
        return nextMap;
      });
    }, 1500);

    return () => clearInterval(interval);
  }, [appStage, chartRange, patients, generatePatientTelemetryPoints]);

  // Determine accessible patients based on user role:
  // - Administrator: all patients
  // - Keluarga / Lansia: STRICTLY their 1 linked patient (1 user 1 patient)
  const userAccessiblePatients = useMemo(() => {
    if (currentUser.role === 'Administrator') {
      return patients;
    }
    const lp = (currentUser.linkedPatient || '').toLowerCase().trim();
    const fullName = `${currentUser.firstName} ${currentUser.lastName}`.toLowerCase().trim();
    const matched = patients.filter((p) => {
      if (lp) {
        if (lp.includes(p.id.toLowerCase())) return true;
        if (lp.includes(p.name.toLowerCase())) return true;
        if (p.name.toLowerCase().includes(lp)) return true;
      }
      if (currentUser.role === 'Lansia') {
        if (fullName.includes(p.name.toLowerCase()) || p.name.toLowerCase().includes(fullName)) return true;
        if (currentUser.firstName && p.name.toLowerCase().includes(currentUser.firstName.toLowerCase())) return true;
      }
      return false;
    });

    if (matched.length > 0) {
      return [matched[0]];
    }
    return [patients[0]];
  }, [currentUser, patients]);

  useEffect(() => {
    if (userAccessiblePatients.length > 0) {
      if (!userAccessiblePatients.some((p) => p.id === selectedPatientId)) {
        setSelectedPatientId(userAccessiblePatients[0].id);
      }
    }
  }, [userAccessiblePatients, selectedPatientId]);

  // Current selected patient
  const activePatient =
    userAccessiblePatients.find((p) => p.id === selectedPatientId) ||
    userAccessiblePatients[0] ||
    patients[0];

  // Active telemetry series for the currently selected patient
  const currentPatientTelemetry = useMemo(() => {
    if (telemetryByPatient[selectedPatientId]) {
      return telemetryByPatient[selectedPatientId];
    }
    const pt = patients.find((p) => p.id === selectedPatientId) || patients[0];
    return pt ? generatePatientTelemetryPoints(pt, chartRange) : [];
  }, [telemetryByPatient, selectedPatientId, chartRange, patients, generatePatientTelemetryPoints]);

  const accessiblePatientIds = useMemo(
    () => new Set(userAccessiblePatients.map((p) => p.id)),
    [userAccessiblePatients]
  );

  const visibleNotifications = useMemo(() => {
    if (currentUser.role === 'Administrator') return notifications;
    return notifications.filter((n) => accessiblePatientIds.has(n.patientId));
  }, [currentUser.role, notifications, accessiblePatientIds]);

  const visibleEvents = useMemo(() => {
    if (currentUser.role === 'Administrator') return events;
    return events.filter((e) => accessiblePatientIds.has(e.patientId));
  }, [currentUser.role, events, accessiblePatientIds]);

  // Show the newest unconfirmed simulation alert until it is manually confirmed.
  const criticalAlert =
    visibleNotifications.find(
      (n) => !n.isConfirmed && (n.type === 'Jatuh' || n.type === 'Detak Jantung' || n.type === 'SpO2')
    ) || null;

  // Handler: Confirm Alert
  const handleConfirmAlert = async (alertId: string) => {
    try {
      await ApiService.confirmNotification(alertId);
    } catch (error) {
      console.error('[FallSense] Konfirmasi notifikasi gagal disimpan:', error);
      return;
    }
    setNotifications((prev) =>
      prev.map((n) => (n.id === alertId ? { ...n, isConfirmed: true, isRead: true } : n))
    );
    // Also mark matching patient as normal if resolved
    const targetNotif = notifications.find((n) => n.id === alertId);
    if (targetNotif) {
      setPatients((prev) =>
        prev.map((p) => (p.id === targetNotif.patientId ? { ...p, status: 'Aktif' } : p))
      );
      setEvents((prev) =>
        prev.map((e) =>
          e.patientId === targetNotif.patientId && !e.confirmed
            ? { ...e, confirmed: true, confirmedBy: currentUser.firstName + ' ' + currentUser.lastName }
            : e
        )
      );
    }
    // Replace optimistic state with the durable shared snapshot immediately.
    await syncFromApi();
  };

  // Handler: Confirm All Alerts at once
  const handleConfirmAll = async () => {
    try {
      await ApiService.confirmAllNotifications();
    } catch (error) {
      console.error('[FallSense] Konfirmasi semua notifikasi gagal disimpan:', error);
      return;
    }
    setNotifications((prev) =>
      prev.map((n) => ({ ...n, isConfirmed: true, isRead: true }))
    );
    setEvents((prev) =>
      prev.map((e) => ({
        ...e,
        confirmed: true,
        confirmedBy: `${currentUser.firstName} ${currentUser.lastName}`,
      }))
    );
    setPatients((prev) =>
      prev.map((p) => (p.status === 'Alert' ? { ...p, status: 'Aktif' } : p))
    );
    // Replace optimistic state with the durable shared snapshot immediately.
    await syncFromApi();
  };

  // Only show incidents after the server has recorded them successfully.
  const handleTriggerFallDemo = async () => {
    const targetPatientId = currentUser.role === 'Administrator'
      ? selectedPatientId
      : userAccessiblePatients[0]?.id || selectedPatientId;
    const res = await ApiService.triggerSimulateFall(targetPatientId);
    if (!res?.notification || !res?.event || !res?.patient) return;
    setNotifications((prev) => [res.notification, ...prev.filter((item) => item.id !== res.notification.id)]);
    setEvents((prev) => [res.event, ...prev.filter((item) => item.id !== res.event.id)]);
    setPatients((prev) => prev.map((patient) => patient.id === res.patient.id ? res.patient : patient));
    if (res.activityLog) setAccountLogs((prev) => [res.activityLog, ...prev.filter((log) => log.id !== res.activityLog.id)]);
  };

  const handleTriggerAnomalyDemo = async () => {
    const targetPatientId = currentUser.role === 'Administrator'
      ? selectedPatientId
      : userAccessiblePatients[0]?.id || selectedPatientId;
    const res = await ApiService.triggerSimulateAnomaly(targetPatientId);
    if (!res?.notification || !res?.event || !res?.patient) return;
    setNotifications((prev) => [res.notification, ...prev.filter((item) => item.id !== res.notification.id)]);
    setEvents((prev) => [res.event, ...prev.filter((item) => item.id !== res.event.id)]);
    setPatients((prev) => prev.map((patient) => patient.id === res.patient.id ? res.patient : patient));
    if (res.activityLog) setAccountLogs((prev) => [res.activityLog, ...prev.filter((log) => log.id !== res.activityLog.id)]);
  };

  // Handler: Add or update patient
  const handleSavePatient = async (data: Partial<Patient>) => {
    if (patientToEdit) {
      const updated = await ApiService.updatePatient(patientToEdit.id, data);
      setPatients((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    } else {
      const created = await ApiService.createPatient(data);
      setPatients((prev) => [...prev, created]);
    }
    setPatientToEdit(null);
    await syncFromApi();
  };

  // Handler: Delete patient request
  const handleDeletePatient = (id: string) => {
    const pt = patients.find((p) => p.id === id);
    if (pt) {
      setPatientToDelete(pt);
    }
  };

  const handleConfirmDeletePatient = async () => {
    if (!patientToDelete) return;
    const id = patientToDelete.id;
    try {
      await ApiService.deletePatient(id);
    } catch (error) {
      console.error('[v0] Patient deletion failed:', error);
      return;
    }
    setPatients((prev) => prev.filter((p) => p.id !== id));
    if (selectedPatientId === id) {
      const remaining = patients.filter((p) => p.id !== id);
      setSelectedPatientId(remaining[0]?.id || '');
    }
    setPatientToDelete(null);
    syncFromApi();
  };

  // Handler: Update Admin Profile
  const handleUpdateProfile = async (data: Partial<UserProfile>) => {
    const res = await ApiService.updateProfile(data);
    if (res?.user) {
      setCurrentUser(res.user);
      sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(res.user));
    }
  };

  // Handler: Change Password
  const handleChangePassword = async (
    current: string,
    next: string,
    confirm: string
  ) => {
    await ApiService.changePassword(current, next, confirm);
  };

  // Handler: Explicit Logout
  const handleLogout = async () => {
    try {
      await ApiService.logout();
    } catch {}
    sessionStorage.removeItem(SESSION_USER_KEY);
    ApiService.clearToken();
    localStorage.removeItem('carepulse_user');
    localStorage.removeItem('fallsense_auth_token');
    setAppStage('login');
  };

  // Navigation Handler with Real-Time Web Activity Logging
  const handleNavigate = (nav: ActiveNav) => {
    setActiveNav(nav);
    const navLabels: Record<ActiveNav, string> = {
      dashboard: 'Dashboard Real-Time Monitoring',
      analytics: 'Analisis Real-Time & Sensor SVM',
      patients: 'Manajemen Data Pasien',
      history: 'Riwayat Audit Akun & Aktivitas Web',
      notifications: 'Notifikasi Kejadian & Alarm',
      settings: 'Pengaturan Sistem & Database',
    };
    ApiService.logActivity(
      'NAVIGASI_HALAMAN',
      `Membuka menu halaman: ${navLabels[nav] || nav}`,
      'Sukses',
      {
        userName: `${currentUser.firstName} ${currentUser.lastName}`,
        userEmail: currentUser.email,
        userRole: currentUser.role,
      }
    ).catch(() => {});
  };

  // Patient Selection Handler with Real-Time Web Activity Logging
  const handleSelectPatient = (id: string) => {
    setSelectedPatientId(id);
    const pt = patients.find((p) => p.id === id);
    if (pt) {
      ApiService.logActivity(
        'LIHAT_PASIEN',
        `Melihat pemantauan telemetri dan postur tubuh pasien ${pt.name} (${pt.id})`,
        'Sukses',
        {
          userName: `${currentUser.firstName} ${currentUser.lastName}`,
          userEmail: currentUser.email,
          userRole: currentUser.role,
        }
      ).catch(() => {});
    }
  };

  // Automatically enforce navigation permissions when role changes
  useEffect(() => {
    const allowed = getAllowedNavs(currentUser.role);
    if (!allowed.includes(activeNav)) {
      setActiveNav(allowed[0]);
    }
  }, [currentUser.role, activeNav]);

  // Unread notifications count
  const unreadCount = visibleNotifications.filter((n) => !n.isRead).length;

  // View: Splash Screen
  if (appStage === 'splash') {
    return (
      <SplashView
        onComplete={() => {
          // Check if user has an active authenticated session in this browser tab
          const token = ApiService.getToken();
          const saved = sessionStorage.getItem(SESSION_USER_KEY);
          if (token && saved) {
            try {
              const parsed = JSON.parse(saved);
              if (parsed && parsed.role) {
                setCurrentUser(parsed);
                const allowed = getAllowedNavs(parsed.role);
                setActiveNav(allowed[0] || 'dashboard');
                setAppStage('main');
                return;
              }
            } catch {}
          }
          // For any device accessing the web: ALWAYS go to login page first!
          setAppStage('login');
        }}
      />
    );
  }

  // View: Login Page
  if (appStage === 'login') {
    return (
      <LoginView
        onLoginSuccess={(user: UserProfile, token: string) => {
          setCurrentUser(user);
          sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(user));
          if (token) {
            ApiService.setToken(token);
          }
          const allowed = getAllowedNavs(user.role);
          setActiveNav(allowed[0] || 'dashboard');
          setAppStage('main');
        }}
        onNavigateToRegister={() => setAppStage('register')}
      />
    );
  }

  // View: Register Page
  if (appStage === 'register') {
    return (
      <RegisterView
        onRegisterSuccess={(newUser?: UserProfile, newPatient?: Patient, token?: string) => {
          if (newPatient) {
            setPatients((prev) => [newPatient, ...prev.filter((p) => p.id !== newPatient.id)]);
            setSelectedPatientId(newPatient.id);
          }
          if (newUser) {
            setCurrentUser(newUser);
            sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(newUser));
            if (token) {
              ApiService.setToken(token);
            }
            const allowed = getAllowedNavs(newUser.role);
            setActiveNav(allowed[0] || 'dashboard');
          }
          setAppStage('main');
        }}
        onNavigateToLogin={() => setAppStage('login')}
      />
    );
  }

  // View: Main Application
  return (
    <div className="h-[100dvh] min-h-[100dvh] w-screen overflow-hidden bg-gradient-to-br from-[#e0f2fe] via-[#f0f9ff] to-[#e8f4fc] flex flex-col antialiased selection:bg-sky-500 selection:text-white">
      {/* Top Navigation Bar */}
      <TopNavbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        unreadCount={unreadCount}
        onNavigate={handleNavigate}
        currentUser={currentUser}

        onLogout={handleLogout}
        patients={userAccessiblePatients}
        onSelectPatient={(id) => {
          handleSelectPatient(id);
          handleNavigate('dashboard');
        }}
        notifications={visibleNotifications}
        onConfirmAllNotifications={handleConfirmAll}
          onMarkAllAsRead={async () => {
            try {
              await ApiService.markAllNotificationsRead();
              setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
            } catch (error) {
              console.error('[FallSense] Perubahan status baca gagal disimpan:', error);
            }
          }}
          onMarkAsRead={async (id) => {
            try {
              await ApiService.markNotificationRead(id);
              setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
            } catch (error) {
              console.error('[FallSense] Perubahan status baca gagal disimpan:', error);
            }
          }}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <Sidebar
          activeNav={activeNav}
          onNavigate={handleNavigate}
          unreadCount={unreadCount}
          currentUserRole={currentUser.role}
          userInitials={`${currentUser.firstName[0]}${currentUser.lastName[0]}`}
        />

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-5 md:p-6 lg:p-8 pb-32 sm:pb-24 md:pb-8 max-w-7xl mx-auto w-full flex flex-col">
          {/* Access Control Guard */}
          {!canAccessNav(currentUser.role, activeNav) ? (
            <div className="bg-white rounded-3xl p-8 sm:p-12 text-center max-w-lg mx-auto border border-rose-200 shadow-xl my-8 animate-in fade-in">
              <div className="w-16 h-16 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto mb-4">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2">Akses Terbatas</h3>
              <p className="text-xs sm:text-sm text-slate-600 mb-6 leading-relaxed">
                Fitur ini tidak tersedia untuk peran <strong className="text-rose-600">{currentUser.role}</strong>. Hak akses penuh pada fitur ini dikhususkan untuk Administrator.
              </p>
              <button
                onClick={() => handleNavigate(getAllowedNavs(currentUser.role)[0])}
                className="px-6 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs rounded-xl shadow transition-all cursor-pointer inline-flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Halaman Yang Diizinkan</span>
              </button>
            </div>
          ) : (
            <>
              {/* View 1: Dasbor Utama */}
              {activeNav === 'dashboard' && (
                <DashboardView
                  patient={activePatient}
                  criticalAlert={criticalAlert}
                  onConfirmAlert={handleConfirmAlert}
                  onSelectPatient={handleSelectPatient}
                  allPatients={userAccessiblePatients}
                />
              )}

              {/* View 2: Grafik & Analisis Real-Time */}
              {activeNav === 'analytics' && (
                <RealTimeAnalyticsView
                  telemetryData={currentPatientTelemetry}
                  range={chartRange}
                  onRangeChange={setChartRange}
                  patients={userAccessiblePatients}
                  selectedPatientId={selectedPatientId}
                  onSelectPatient={handleSelectPatient}
  events={visibleEvents}
  onViewEventDetail={(evt) => setSelectedEventForModal(evt)}
  onSimulateFall={handleTriggerFallDemo}
  onSimulateAnomaly={handleTriggerAnomalyDemo}
                  canDownloadCsv={canDownloadCsv(currentUser.role)}
                />
              )}

              {/* View 3: Manajemen Pasien (Admin Only) */}
              {activeNav === 'patients' && (
                <PatientManagementView
                  patients={patients}
                  externalSearch={searchQuery}
                  onSearchChange={setSearchQuery}
                  onAddPatient={() => {
                    setPatientToEdit(null);
                    setIsAddPatientOpen(true);
                  }}
                  onEditPatient={(patient) => {
                    setPatientToEdit(patient);
                    setIsAddPatientOpen(true);
                  }}
                  onDeletePatient={handleDeletePatient}
                  onSelectPatient={(id) => {
                    handleSelectPatient(id);
                    handleNavigate('dashboard');
                  }}
                />
              )}

              {/* View 4: Riwayat Akun Real-Time */}
              {activeNav === 'history' && (
                <AccountHistoryView logs={accountLogs} />
              )}

              {/* View 5: Notifikasi */}
              {activeNav === 'notifications' && (
                <NotificationsView
                  notifications={visibleNotifications}
                  canDownloadCsv={canDownloadCsv(currentUser.role)}
                  onConfirmNotification={handleConfirmAlert}
                  onConfirmAllNotifications={handleConfirmAll}
          onMarkAllAsRead={async () => {
            try {
              await ApiService.markAllNotificationsRead();
              setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
            } catch (error) {
              console.error('[FallSense] Perubahan status baca gagal disimpan:', error);
            }
          }}
                />
              )}

              {/* View 6: Pengaturan Akun */}
              {activeNav === 'settings' && (
                <SettingsView
                  currentUser={currentUser}
                  onUpdateProfile={handleUpdateProfile}
                  onChangePassword={handleChangePassword}
                  onNavigate={handleNavigate}
                />
              )}
            </>
          )}

          {/* Spacer ekstra untuk memastikan seluruh konten terbawah tidak tertimpa bilah navigasi bawah di HP */}
          <div className="h-20 sm:h-24 md:hidden shrink-0 select-none pointer-events-none w-full" aria-hidden="true" />
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <BottomNavbar
        activeNav={activeNav}
        onNavigate={handleNavigate}
        unreadCount={unreadCount}
        currentUserRole={currentUser.role}
      />

      {/* Add / Edit Patient Modal */}
      <AddPatientModal
        isOpen={isAddPatientOpen}
        onClose={() => {
          setIsAddPatientOpen(false);
          setPatientToEdit(null);
        }}
        onSave={handleSavePatient}
        editPatient={patientToEdit}
      />

      {/* Event Incident Detail Modal */}
      <EventDetailModal
        event={selectedEventForModal}
        onClose={() => setSelectedEventForModal(null)}
        onConfirm={(id) => {
          handleConfirmAlert(id);
          setEvents((prev) =>
            prev.map((e) =>
              e.id === id
                ? {
                    ...e,
                    confirmed: true,
                    confirmedBy: `${currentUser.firstName} ${currentUser.lastName}`,
                  }
                : e
            )
          );
        }}
      />

      {/* Patient Delete Confirmation Modal */}
      <DeleteConfirmModal
        isOpen={!!patientToDelete}
        title="Hapus Data Pasien"
        message={`Apakah Anda yakin ingin menghapus data pasien ${patientToDelete?.name || ''} (${patientToDelete?.id || ''})? Tindakan ini tidak dapat dibatalkan.`}
        onConfirm={handleConfirmDeletePatient}
        onCancel={() => setPatientToDelete(null)}
      />
    </div>
  );
}

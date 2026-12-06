import {
  Patient,
  TelemetryPoint,
  EventLog,
  NotificationItem,
  UserProfile,
  RegisteredUserAccount,
  AccountAuditLog,
  AccountAuditAction,
  DatabaseStatus,
  UserPreferences,
} from '../types';

export class ApiService {
  private static baseUrl = ApiService.resolveBaseUrl();
  private static tokenKey = 'fallsense_auth_token';

  private static resolveBaseUrl(): string {
    // Always use the same-origin V0/Vercel proxy so every browser reaches the
    // deployed API through /api instead of a local or externally configured URL.
    return '/api';
  }

  static getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return sessionStorage.getItem(this.tokenKey);
  }

  static getRealtimeStreamUrl(): string {
    return `${this.baseUrl}/realtime/stream?transport=sse&_fresh=${Date.now()}`;
  }

  static setToken(token: string) {
    if (typeof window === 'undefined') return;
    sessionStorage.setItem(this.tokenKey, token);
  }

  static clearToken() {
    if (typeof window === 'undefined') return;
    sessionStorage.removeItem(this.tokenKey);
    localStorage.removeItem(this.tokenKey);
    localStorage.removeItem('carepulse_user');
  }

  // Helper for fetch requests
  private static async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...((options?.headers as Record<string, string>) || {}),
      };
      const token = this.getToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const method = (options?.method || 'GET').toUpperCase();
      const requestUrl = method === 'GET'
        ? `${this.baseUrl}${endpoint}${endpoint.includes('?') ? '&' : '?'}_fresh=${Date.now()}`
        : `${this.baseUrl}${endpoint}`;
      const response = await fetch(requestUrl, {
        ...options,
        cache: 'no-store',
        headers: {
          ...headers,
          'Cache-Control': 'no-cache, no-store, max-age=0',
          Pragma: 'no-cache',
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }

      return (await response.json()) as T;
    } catch (err: any) {
      console.warn(`[ApiService] Cloud request to ${endpoint} failed:`, err.message);
      throw err;
    }
  }

  // Auth API
  static async login(email: string, password: string): Promise<{ token: string; user: UserProfile }> {
    const res = await this.request<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res && res.token) {
      this.setToken(res.token);
    }
    return res;
  }

  static async register(data: {
    email: string;
    password: string;
    confirmPassword: string;
    name?: string;
    role?: string;
    patientName?: string;
    patientAge?: number;
    patientGender?: string;
    patientRoom?: string;
  }): Promise<{ message: string; user: UserProfile; patient?: Patient; patients?: Patient[] }> {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  static async getProfile(): Promise<UserProfile> {
    return this.request('/auth/me');
  }

  static async updateProfile(profile: Partial<UserProfile>): Promise<{ message: string; user: UserProfile }> {
    return this.request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profile),
    });
  }

  static async changePassword(currentPassword: string, newPassword: string, confirmNewPassword: string): Promise<{ message: string }> {
    return this.request('/auth/change-password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword, confirmNewPassword }),
    });
  }

  // Admin User Management API
  static async getRegisteredUsers(role?: string, search?: string): Promise<{
    users: RegisteredUserAccount[];
    total: number;
    keluargaCount: number;
    lansiaCount: number;
    adminCount: number;
  }> {
    const params = new URLSearchParams();
    if (role && role !== 'Semua') params.set('role', role);
    if (search) params.set('search', search);
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/admin/users${query}`);
  }

  static async updateUser(id: string, data: Partial<RegisteredUserAccount>): Promise<{ message: string; user: RegisteredUserAccount }> {
    return this.request(`/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  static async deleteUser(id: string): Promise<{ message: string; deleted?: RegisteredUserAccount }> {
    return this.request(`/admin/users/${id}`, {
      method: 'DELETE',
    });
  }

  static getExportUsersUrl(role?: string): string {
    const params = new URLSearchParams();
    if (role && role !== 'Semua') params.set('role', role);
    const query = params.toString() ? `?${params.toString()}` : '';
    return `/api/admin/users/export${query}`;
  }

  static getExportLogsUrl(range?: string): string {
    const params = new URLSearchParams();
    if (range) params.set('range', range);
    const query = params.toString() ? `?${params.toString()}` : '';
    return `/api/logs/export${query}`;
  }

  // Patients API
  static async getPatients(status?: string, search?: string): Promise<{
    patients: Patient[];
    total: number;
    activeCount: number;
    alertCount: number;
    offlineCount: number;
  }> {
    const params = new URLSearchParams();
    if (status && status !== 'Semua') params.set('status', status);
    if (search) params.set('search', search);
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/patients${query}`);
  }

  static async getPatientById(id: string): Promise<Patient> {
    return this.request(`/patients/${id}`);
  }

  static async createPatient(data: Partial<Patient>): Promise<Patient> {
    return this.request('/patients', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  static async updatePatient(id: string, data: Partial<Patient>): Promise<Patient> {
    return this.request(`/patients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  static async deletePatient(id: string): Promise<{ message: string }> {
    return this.request(`/patients/${id}`, {
      method: 'DELETE',
    });
  }

  // Telemetry API
  static async getTelemetryCurrent(patientId: string): Promise<{
    patientId: string;
    svm: number;
    heartRate: number;
    spo2: number;
    roll: number;
    pitch: number;
    yaw: number;
    uptime: string;
    battery: number;
    status: string;
    device: string;
    ipAddress: string;
  }> {
    return this.request(`/telemetry/current/${patientId}`);
  }

  static async getTelemetryChart(
    range: '1m' | '5m' | '1h' = '1m',
    patientId?: string
  ): Promise<{
    patientId: string;
    patientName?: string;
    range: string;
    impactThreshold: number;
    freefallThreshold: number;
    data: TelemetryPoint[];
    current?: any;
  }> {
    const params = new URLSearchParams();
    params.set('range', range);
    if (patientId) params.set('patientId', patientId);
    return this.request(`/telemetry/chart?${params.toString()}`);
  }


  static async triggerSimulateAnomaly(
    patientId?: string,
    type?: 'Detak Jantung' | 'SpO2',
    clientTime?: string,
    clientDate?: string
  ): Promise<{
    message: string;
    patient: Patient;
    event: EventLog;
    notification: NotificationItem;
    activityLog?: AccountAuditLog;
  }> {
    return this.request('/telemetry/simulate-anomaly', {
      method: 'POST',
      body: JSON.stringify({ patientId, type, clientTime, clientDate }),
    });
  }

  // Events API
  static async triggerSimulateFall(patientId?: string, clientTime?: string, clientDate?: string): Promise<any> {
    return this.request('/telemetry/simulate-fall', { method: 'POST', body: JSON.stringify({ patientId, clientTime, clientDate }) });
  }

  static async getEvents(type?: string, search?: string): Promise<{
    events: EventLog[];
    totalToday: number;
    anomalyCount: number;
    totalMonth: number;
    confirmedRate: string;
  }> {
    const params = new URLSearchParams();
    if (type && type !== 'Semua') params.set('type', type);
    if (search) params.set('search', search);
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/events${query}`);
  }

  static async confirmEvent(id: string): Promise<{ message: string; event: EventLog }> {
    return this.request(`/events/${id}/confirm`, {
      method: 'PATCH',
    });
  }

  // Notifications API
  static async getNotifications(filter: string = 'all'): Promise<{
    notifications: NotificationItem[];
    unreadCount: number;
    unconfirmedCount: number;
    totalCount: number;
    counts: {
      all: number;
      jatuh: number;
      anomali: number;
      unread: number;
      read: number;
    };
  }> {
    return this.request(`/notifications?filter=${filter}`);
  }

  static async markNotificationRead(id: string): Promise<NotificationItem> {
    return this.request(`/notifications/${id}/read`, {
      method: 'PATCH',
    });
  }

  static async confirmNotification(id: string): Promise<{ message: string; notif: NotificationItem }> {
    return this.request(`/notifications/${id}/confirm`, {
      method: 'PATCH',
    });
  }

  static async markAllNotificationsRead(): Promise<{ message: string }> {
    return this.request('/notifications/read-all', {
      method: 'POST',
    });
  }

  static async confirmAllNotifications(): Promise<{ message: string }> {
    return this.request('/notifications/confirm-all', {
      method: 'POST',
    });
  }

  // Auth Logout API
  static async logout(): Promise<{ message: string }> {
    try {
      const res = await this.request<{ message: string }>('/auth/logout', {
        method: 'POST',
      });
      this.clearToken();
      return res;
    } catch {
      this.clearToken();
      return { message: 'Logged out' };
    }
  }

  // Account Audit History API
  static async getAccountHistory(params?: {
    action?: string;
    search?: string;
    start?: string;
    end?: string;
  }): Promise<{ logs: AccountAuditLog[]; total: number; filteredTotal: number }> {
    const q = new URLSearchParams();
    if (params?.action && params.action !== 'SEMUA') q.set('action', params.action);
    if (params?.search) q.set('search', params.search);
    if (params?.start) q.set('start', params.start);
    if (params?.end) q.set('end', params.end);
    const query = q.toString() ? `?${q.toString()}` : '';
    return this.request(`/account-history${query}`);
  }

  static async getAccountLogs(params?: {
    action?: string;
    search?: string;
    start?: string;
    end?: string;
  }): Promise<{ logs: AccountAuditLog[]; total: number; filteredTotal: number }> {
    return this.getAccountHistory(params);
  }

  static async addAccountAuditLog(data: Partial<AccountAuditLog>): Promise<{ message: string; log: AccountAuditLog }> {
    return this.request('/account-history', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  static getExportAccountHistoryUrl(action?: string): string {
    const q = new URLSearchParams();
    if (action && action !== 'SEMUA') q.set('action', action);
    const query = q.toString() ? `?${q.toString()}` : '';
    return `/api/account-history/export${query}`;
  }

  // Telegram Integration API
  static async getTelegramConfig(): Promise<{
    botToken: string;
    chatId: string;
    enabled: boolean;
    isConfigured: boolean;
  }> {
    return this.request('/telegram/config');
  }

  static async saveTelegramConfig(config: {
    botToken: string;
    chatId: string;
    enabled: boolean;
  }): Promise<{ message: string; config: any }> {
    return this.request('/telegram/config', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  }

  static async testTelegramNotification(message?: string): Promise<{
    success: boolean;
    message: string;
  }> {
    return this.request('/telegram/test', {
      method: 'POST',
      body: JSON.stringify({ message }),
    });
  }

  static async testUserTelegramNotification(chatId: string, userName?: string): Promise<{
    success: boolean;
    message: string;
  }> {
    return this.request('/telegram/test-user', {
      method: 'POST',
      body: JSON.stringify({ chatId, userName }),
    });
  }

  static async updateUserTelegram(
    userId: string,
    data: { telegramChatId: string; telegramEnabled: boolean }
  ): Promise<{ message: string; user: RegisteredUserAccount }> {
    return this.request(`/admin/users/${userId}/telegram`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Emergency Configuration API
  static async getEmergencyConfig(): Promise<{
    ambulancePhone: string;
    policePhone: string;
    hospitalPhone: string;
    whatsappEmergency: string;
    doctorContact: string;
  }> {
    return this.request('/emergency/config');
  }

  static async saveEmergencyConfig(config: {
    ambulancePhone?: string;
    policePhone?: string;
    hospitalPhone?: string;
    whatsappEmergency?: string;
    doctorContact?: string;
  }): Promise<{ message: string; emergencyConfig: any }> {
    return this.request('/emergency/config', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  }

  // IoT Gateway Configuration API
  static async getIotConfig(): Promise<{
    impactThreshold: number;
    freefallThreshold: number;
    maxHeartRate: number;
    minSpo2: number;
  }> {
    return this.request('/iot/config');
  }

  static async saveIotConfig(config: {
    impactThreshold?: number;
    freefallThreshold?: number;
    maxHeartRate?: number;
    minSpo2?: number;
  }): Promise<{ message: string; iotConfig: any }> {
    return this.request('/iot/config', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  }

  // Database & Web Activity API
  static async getDatabaseStatus(): Promise<DatabaseStatus> {
    return this.request('/database/status');
  }

  static getDatabaseBackupUrl(): string {
    return '/api/database/backup';
  }

  static async verifyDatabase(): Promise<{
    message: string;
    status: string;
    filePath: string;
    fileSizeKb: number;
    lastSaved: string;
    log: AccountAuditLog;
  }> {
    return this.request('/database/verify', { method: 'POST' });
  }

  static async logActivity(
    action: AccountAuditAction,
    details: string,
    status: 'Sukses' | 'Peringatan' | 'Gagal' = 'Sukses',
    metadata?: { userName?: string; userEmail?: string; userRole?: string; device?: string }
  ): Promise<{ message: string; log: AccountAuditLog }> {
    try {
      return await this.request('/activity/log', {
        method: 'POST',
        body: JSON.stringify({
          action,
          details,
          status,
          ...metadata,
        }),
      });
    } catch {
      return {
        message: 'Logged locally',
        log: {
          id: `LOG-${Date.now().toString().slice(-4)}`,
          time: new Date().toLocaleTimeString('id-ID'),
          date: new Date().toLocaleDateString('id-ID'),
          action,
          userName: metadata?.userName || 'Pengguna',
          userEmail: metadata?.userEmail || '-',
          userRole: metadata?.userRole || 'Umum',
          details,
          status,
        },
      };
    }
  }

  static async savePreferences(preferences: UserPreferences): Promise<{ preferences: UserPreferences }> {
    return this.request('/preferences', {
      method: 'PUT',
      body: JSON.stringify(preferences),
    });
  }

  // Multi-Device Real-Time Sync API
  static async syncState(): Promise<{
    patients: Patient[];
    notifications: NotificationItem[];
    events: EventLog[];
    users: RegisteredUserAccount[];
    auditLogs: AccountAuditLog[];
    iotConfig: any;
    emergencyConfig: any;
    telegramConfig: any;
    preferences?: UserPreferences;
    databaseStatus?: string;
    lastSaved?: string;
    timestamp: number;
  }> {
    return this.request('/sync');
  }
}


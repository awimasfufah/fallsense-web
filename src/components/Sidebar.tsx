import React from 'react';
import {
  LayoutGrid,
  Users,
  Activity,
  Bell,
  Settings,
  UserCheck,
  Shield,
  HeartHandshake,
  Heart,
} from 'lucide-react';
import { ActiveNav } from '../types';
import { getAllowedNavs, isRoleAdmin, isRoleKeluarga } from '../utils/rbac';

interface SidebarProps {
  activeNav: ActiveNav;
  onNavigate: (nav: ActiveNav) => void;
  unreadCount: number;
  currentUserRole?: string;
  userInitials?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeNav,
  onNavigate,
  unreadCount,
  currentUserRole = 'Administrator',
  userInitials = 'AM',
}) => {
  const allNavItems: Array<{
    id: ActiveNav;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Dasbor Utama', icon: LayoutGrid },
    { id: 'patients', label: 'Manajemen Pasien', icon: Users },
    { id: 'analytics', label: 'Grafik & Analisis Real-Time', icon: Activity },
    { id: 'notifications', label: 'Notifikasi', icon: Bell, badge: unreadCount },
    { id: 'history', label: 'Riwayat Akun', icon: UserCheck },
    { id: 'settings', label: 'Pengaturan Akun', icon: Settings },
  ];

  // Restrict navigation items based on user role
  const allowedNavIds = getAllowedNavs(currentUserRole);
  const visibleNavItems = allNavItems.filter((item) =>
    allowedNavIds.includes(item.id)
  );

  return (
    <aside className="hidden md:flex w-16 md:w-20 bg-white/95 backdrop-blur-md border-r border-sky-200/70 flex-col items-center py-6 justify-between shrink-0 select-none shadow-sm z-20 sticky top-0 self-start h-full overflow-hidden">
      {/* Top Nav Icons */}
      <div className="flex flex-col items-center gap-5 w-full">
        {visibleNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              title={item.label}
              className={`relative group w-11 h-11 md:w-12 md:h-12 rounded-2xl flex items-center justify-center transition-all cursor-pointer ${
                isActive
                  ? 'bg-sky-100 text-sky-700 shadow-xs ring-1 ring-sky-300'
                  : 'text-slate-400 hover:text-sky-600 hover:bg-sky-50/80'
              }`}
            >
              <Icon
                className={`w-5 h-5 md:w-6 md:h-6 transition-transform group-hover:scale-110 ${
                  isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'
                }`}
              />
              {item.badge && item.badge > 0 ? (
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
              ) : null}

              {/* Tooltip */}
              <span className="absolute left-full ml-3 px-2.5 py-1 bg-sky-950 text-white text-xs rounded-md shadow-md opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 font-medium">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Bottom Profile & Role Shortcut */}
      <div className="flex flex-col items-center gap-1.5">
        <button
          onClick={() => onNavigate('settings')}
          title={`Profil ${currentUserRole}`}
          className={`w-10 h-10 rounded-full flex items-center justify-center transition-all cursor-pointer ${
            activeNav === 'settings'
              ? 'ring-2 ring-sky-500 shadow-xs'
              : 'hover:opacity-80'
          }`}
        >
          <div className="w-8 h-8 rounded-full border border-sky-300 flex items-center justify-center bg-sky-50 text-sky-800 text-xs font-bold">
            {userInitials}
          </div>
        </button>

        {/* Small Role Indicator Icon */}
        <div
          title={`Akses: ${currentUserRole}`}
          className="text-[9px] font-mono px-1 py-0.5 rounded text-slate-400"
        >
          {isRoleAdmin(currentUserRole) ? (
            <Shield className="w-3.5 h-3.5 text-sky-600" />
          ) : isRoleKeluarga(currentUserRole) ? (
            <HeartHandshake className="w-3.5 h-3.5 text-indigo-500" />
          ) : (
            <Heart className="w-3.5 h-3.5 text-amber-500" />
          )}
        </div>
      </div>
    </aside>
  );
};

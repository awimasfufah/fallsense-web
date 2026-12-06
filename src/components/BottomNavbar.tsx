import React from 'react';
import {
  LayoutGrid,
  Users,
  Activity,
  Bell,
  UserCheck,
  Settings,
} from 'lucide-react';
import { ActiveNav } from '../types';
import { getAllowedNavs } from '../utils/rbac';

interface BottomNavbarProps {
  activeNav: ActiveNav;
  onNavigate: (nav: ActiveNav) => void;
  unreadCount: number;
  currentUserRole?: string;
}

export const BottomNavbar: React.FC<BottomNavbarProps> = ({
  activeNav,
  onNavigate,
  unreadCount,
  currentUserRole = 'Administrator',
}) => {
  const allNavItems: Array<{
    id: ActiveNav;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Dasbor', icon: LayoutGrid },
    { id: 'patients', label: 'Pasien', icon: Users },
    { id: 'analytics', label: 'Grafik', icon: Activity },
    { id: 'notifications', label: 'Notifikasi', icon: Bell, badge: unreadCount },
    { id: 'history', label: 'Riwayat', icon: UserCheck },
    { id: 'settings', label: 'Akun', icon: Settings },
  ];

  // Restrict navigation items based on user role
  const allowedNavIds = getAllowedNavs(currentUserRole);
  const visibleNavItems = allNavItems.filter((item) =>
    allowedNavIds.includes(item.id)
  );

  return (
    <nav
      aria-label="Navigasi Bawah Seluler"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-xl border-t border-sky-200/90 shadow-[0_-4px_25px_rgba(2,132,199,0.08)] px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] flex items-center justify-around select-none"
    >
      {visibleNavItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeNav === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all cursor-pointer relative min-h-[46px] active:scale-95 ${
              isActive
                ? 'text-sky-600 font-bold bg-sky-50'
                : 'text-slate-500 hover:text-sky-600'
            }`}
          >
            <div className="relative">
              <Icon
                className={`w-5 h-5 transition-transform ${
                  isActive ? 'scale-110 stroke-[2.4]' : 'stroke-[1.8]'
                }`}
              />
              {item.badge && item.badge > 0 ? (
                <span className="absolute -top-1 -right-2.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-[10px] font-bold text-white flex items-center justify-center shadow-xs">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              ) : null}
            </div>
            <span
              className={`text-[10px] tracking-tight mt-0.5 leading-none ${
                isActive ? 'font-bold text-sky-700' : 'font-medium text-slate-500'
              }`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};

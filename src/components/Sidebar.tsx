import React, { useState, useMemo } from 'react';
import { useKost } from '../context/KostContext';
import { UserRole } from '../types/kost';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  Package,
  ShieldCheck,
  Database,
  LogOut,
  Bell,
  Heart,
  Menu,
  X,
  MapPin,
  QrCode,
  Megaphone,
  BarChart3,
  BookOpen,
  Camera,
  LayoutTemplate,
  PhoneCall,
} from 'lucide-react';
import { DynamicLogo } from './DynamicLogo';
import { LiveClock } from './LiveClock';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenAddTenant?: () => void;
  onOpenTenantLogin?: () => void;
  onOpenQrisManager?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  onOpenAddTenant,
  onOpenTenantLogin,
  onOpenQrisManager,
}) => {
  const {
    config,
    currentUser,
    payments,
    tenants,
    rooms,
    announcements,
    proofPhotos,
    technicians,
    logout,
  } = useKost();

  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Count active alerts (overdue payments + expiring leases within 30 days)
  const alertCount = useMemo(() => {
    const today = new Date();
    const overdue = payments.filter((p) => {
      if (p.status === 'overdue') return true;
      if (p.status === 'pending') {
        const dueDateObj = new Date(p.dueDate + 'T00:00:00');
        return dueDateObj < today;
      }
      return false;
    }).length;

    const expiringLeases = tenants.filter((t) => {
      if (!t.isActive || !t.leaseEndDate) return false;
      const endObj = new Date(t.leaseEndDate + 'T00:00:00');
      const diffDays = Math.ceil((endObj.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays <= 30;
    }).length;

    return overdue + expiringLeases;
  }, [payments, tenants]);

  // Unpaid payments count
  const unpaidCount = useMemo(() => {
    return payments.filter((p) => p.status === 'pending' || p.status === 'overdue').length;
  }, [payments]);

  // Active tenants count
  const activeTenantsCount = useMemo(() => {
    return tenants.filter((t) => t.isActive).length;
  }, [tenants]);

  interface NavItem {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
    badgeColor?: string;
    highlight?: boolean;
  }

  // Differentiated Navigation Items: Pemilik vs Staff
  const navItems: NavItem[] = useMemo(() => {
    if (currentUser.role === 'admin') {
      // Halaman Pemilik (Pak Memed - Admin): Laporan & Grafik, Kamar, Penghuni, Tagihan, Tata Tertib, Foto Fasilitas, Pengumuman, & Edit Tampilan
      return [
        {
          id: 'executive',
          label: 'Laporan & Grafik',
          icon: BarChart3,
          badge: 'Real-Time',
          badgeColor: 'bg-emerald-100 text-emerald-800',
        },
        {
          id: 'dashboard',
          label: 'Kamar Kost',
          icon: LayoutDashboard,
          badge: `${rooms.filter((r) => r.status === 'occupied').length}/${rooms.length}`,
          badgeColor: 'bg-emerald-100 text-emerald-800',
        },
        {
          id: 'tenants',
          label: 'Data Penghuni',
          icon: Users,
          badge: `${activeTenantsCount} Putri`,
          badgeColor: 'bg-slate-100 text-slate-700',
        },
        {
          id: 'payments',
          label: 'Tagihan & Bayar',
          icon: CreditCard,
          badge: unpaidCount > 0 ? `${unpaidCount} Tagihan` : undefined,
          badgeColor: 'bg-amber-100 text-amber-800',
        },
        {
          id: 'announcements',
          label: 'Pengumuman',
          icon: Megaphone,
          badge: `${announcements.length} Info`,
          badgeColor: 'bg-slate-100 text-slate-700',
        },
        {
          id: 'rules',
          label: 'Tata Tertib',
          icon: BookOpen,
          badge: `${config.rules.length} Aturan`,
          badgeColor: 'bg-slate-100 text-slate-700',
        },
        {
          id: 'facility-photos',
          label: 'Foto Fasilitas',
          icon: Camera,
          badge: `${proofPhotos.length} Foto`,
          badgeColor: 'bg-emerald-100 text-emerald-800',
        },
        {
          id: 'landing-cms',
          label: 'Edit Tampilan',
          icon: LayoutTemplate,
          badge: 'Khusus Admin',
          badgeColor: 'bg-indigo-100 text-indigo-800',
        },
      ];
    }

    // Halaman Staff (Pak Supartono): Monitoring Kamar, Ganti Foto Landing Page, Pengumuman, Penghuni, Tagihan, Fasilitas, Mitra Teknisi, Buku Tamu, Database
    return [
      {
        id: 'dashboard',
        label: 'Kamar Kost',
        icon: LayoutDashboard,
        badge: `${rooms.filter((r) => r.status === 'occupied').length}/${rooms.length}`,
        badgeColor: 'bg-emerald-100 text-emerald-800',
      },
      {
        id: 'facility-photos',
        label: 'Foto Landing Page',
        icon: Camera,
        badge: 'Ganti Foto',
        badgeColor: 'bg-emerald-100 text-emerald-800',
      },
      {
        id: 'announcements',
        label: 'Pengumuman',
        icon: Megaphone,
        badge: `${announcements.length} Info`,
        badgeColor: 'bg-slate-100 text-slate-700',
      },
      {
        id: 'tenants',
        label: 'Data Penghuni',
        icon: Users,
        badge: `${activeTenantsCount} Putri`,
        badgeColor: 'bg-slate-100 text-slate-700',
      },
      {
        id: 'payments',
        label: 'Tagihan & Bayar',
        icon: CreditCard,
        badge: unpaidCount > 0 ? `${unpaidCount} Tagihan` : undefined,
        badgeColor: 'bg-amber-100 text-amber-800',
      },
      {
        id: 'security',
        label: 'Buku Tamu',
        icon: ShieldCheck,
      },
      {
        id: 'inventory',
        label: 'Fasilitas & Servis',
        icon: Package,
      },
      {
        id: 'technicians',
        label: 'Mitra Teknisi',
        icon: PhoneCall,
        badge: `${technicians.length} Kontak`,
        badgeColor: 'bg-emerald-100 text-emerald-800',
      },
      {
        id: 'rules',
        label: 'Tata Tertib',
        icon: BookOpen,
      },
      {
        id: 'backend',
        label: 'Database & Backup',
        icon: Database,
      },
    ];
  }, [currentUser.role, rooms, activeTenantsCount, unpaidCount, announcements.length, proofPhotos.length, technicians.length, config.rules.length]);

  const handleNavClick = (tabId: string) => {
    setActiveTab(tabId);
    setIsMobileOpen(false);
  };

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return {
          label: 'PEMILIK KOST',
          bg: 'bg-emerald-500/10 text-emerald-700 border-emerald-300',
        };
      case 'staff':
        return {
          label: 'STAF PENGELOLA',
          bg: 'bg-blue-500/10 text-blue-700 border-blue-300',
        };
      case 'tenant':
        return {
          label: 'PENGHUNI',
          bg: 'bg-pink-500/10 text-pink-700 border-pink-300',
        };
      default:
        return { label: role, bg: 'bg-slate-100 text-slate-700 border-slate-300' };
    }
  };

  const roleInfo = getRoleBadge(currentUser.role);

  return (
    <>
      {/* Top Bar for Mobile & Tablet (< lg) - Compact & Clean */}
      <header className="lg:hidden sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-3 h-12 flex items-center justify-between gap-2 no-print">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setIsMobileOpen(true)}
            className="p-1.5 -ml-1 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors shrink-0"
            aria-label="Buka Menu Samping"
          >
            <Menu className="w-5 h-5" />
          </button>
          <DynamicLogo size="xs" />
          <h1 className="text-sm font-bold text-slate-900 tracking-tight truncate">
            {config.name}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <LiveClock badgeMode showSeconds={false} className="hidden sm:inline-flex" />

          {alertCount > 0 && (
            <button
              onClick={() => setActiveTab('payments')}
              className="px-2 py-1 text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200 rounded-lg flex items-center gap-1"
              title="Tagihan & Kontrak Perlu Perhatian"
            >
              <Bell className="w-3.5 h-3.5 text-amber-600" />
              <span>{alertCount}</span>
            </button>
          )}

          <button
            onClick={logout}
            title="Keluar / Logout"
            className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Backdrop for Mobile Drawer */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={() => setIsMobileOpen(false)}
        />
      )}

      {/* Vertical Sidebar Container: Slim w-60 */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-60 bg-white border-r border-slate-200/80 flex flex-col justify-between transition-transform duration-300 ease-in-out lg:translate-x-0 no-print shadow-xl lg:shadow-none ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top: Brand & Kost Header */}
        <div className="p-3.5 border-b border-slate-100 flex flex-col gap-2.5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <DynamicLogo size="sm" />
              <div>
                <h1 className="text-sm font-bold text-slate-900 tracking-tight leading-tight truncate">
                  {config.name}
                </h1>
                <span className="inline-flex items-center gap-1 text-[9px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded mt-0.5">
                  <Heart className="w-2.5 h-2.5 fill-emerald-600 text-emerald-600" />
                  <span>Kost Khusus Putri</span>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsMobileOpen(false)}
              className="lg:hidden p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-[10px] text-slate-500 flex items-center gap-1 truncate">
            <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
            <span className="truncate">Jl. Cipinang Cempedak IV, Jaktim</span>
          </p>

          <div className="pt-0.5">
            <LiveClock showSeconds className="text-[10px]" />
          </div>

          {/* Quick Action: QRIS (Hanya untuk Staf Lapangan) */}
          {currentUser.role === 'staff' && onOpenQrisManager && (
            <button
              type="button"
              onClick={() => {
                setIsMobileOpen(false);
                onOpenQrisManager();
              }}
              className="w-full py-1.5 px-2.5 rounded-lg bg-rose-50 hover:bg-rose-100/90 border border-rose-200/80 text-rose-700 text-[11px] font-bold flex items-center justify-center gap-1.5 shadow-2xs transition-all cursor-pointer active:scale-98"
              title="Buka Pusat Kelola & Upload QRIS Kost"
            >
              <QrCode className="w-3.5 h-3.5 text-rose-600" />
              <span>Kelola QRIS</span>
            </button>
          )}
        </div>

        {/* Middle: Navigation Links */}
        <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
          <div className="px-2 pb-1.5 text-[9px] font-bold uppercase tracking-wider text-slate-400">
            Menu Operasional
          </div>

          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold transition-all group cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-2.5 truncate">
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-colors ${
                      isActive
                        ? 'text-emerald-400'
                        : 'text-slate-400 group-hover:text-slate-700'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </div>

                {item.badge && (
                  <span
                    className={`text-[9px] font-semibold px-1.5 py-0.2 rounded-full shrink-0 ${
                      isActive ? 'bg-white/20 text-white' : item.badgeColor || 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          {/* Quick Notice if there are alerts */}
          {alertCount > 0 && (
            <div
              onClick={() => handleNavClick('payments')}
              className="mt-2.5 p-2.5 bg-amber-50/80 border border-amber-200 rounded-lg cursor-pointer hover:bg-amber-100/80 transition-colors text-left"
            >
              <div className="flex items-center gap-1.5 text-amber-900 font-bold text-xs">
                <Bell className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                <span>Perhatian ({alertCount})</span>
              </div>
              <p className="text-[10px] text-amber-800 mt-0.5 leading-snug">
                Ada tagihan sewa jatuh tempo atau kontrak berakhir.
              </p>
            </div>
          )}
        </div>

        {/* Bottom Section: User Profile & Only Logout Button */}
        <div className="p-2.5 border-t border-slate-200/80 bg-slate-50/60 space-y-2">
          {/* Active User Card */}
          <div className="p-2 bg-white rounded-lg border border-slate-200 flex items-center justify-between shadow-2xs">
            <div className="flex items-center gap-2 overflow-hidden">
              <div className="w-7 h-7 rounded-md bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0 border border-emerald-200">
                {currentUser.name.charAt(0)}
              </div>
              <div className="text-left overflow-hidden">
                <p className="text-xs font-bold text-slate-800 truncate leading-tight">{currentUser.name}</p>
                <span
                  className={`inline-block text-[8px] font-bold px-1 py-0.2 rounded border ${roleInfo.bg}`}
                >
                  {roleInfo.label}
                </span>
              </div>
            </div>
            <span className="text-[9px] font-mono text-slate-400 bg-slate-50 px-1 py-0.5 rounded border border-slate-100">
              @{currentUser.username}
            </span>
          </div>

          {/* Logout Button Only (Tema UI dihilangkan sesuai permintaan user) */}
          <button
            type="button"
            onClick={logout}
            className="w-full py-2 px-3 bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-700 hover:text-rose-700 rounded-xl font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs active:scale-98"
            title="Keluar ke Halaman Login"
          >
            <LogOut className="w-3.5 h-3.5 text-slate-500 hover:text-rose-600" />
            <span>Keluar / Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

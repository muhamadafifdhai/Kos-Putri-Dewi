import React, { useState, useMemo } from 'react';
import { useKost } from '../context/KostContext';
import { THEME_PRESETS } from '../utils/themeStyles';
import { ThemeTemplate, UserRole } from '../types/kost';
import {
  Building2,
  Palette,
  ShieldCheck,
  User,
  RotateCcw,
  KeyRound,
  CheckCircle2,
  Bell,
  LogIn,
  CreditCard,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { DynamicLogo } from './DynamicLogo';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onOpenAddTenant: () => void;
  onOpenTenantLogin?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenAddTenant,
  onOpenTenantLogin,
}) => {
  const {
    config,
    currentUser,
    switchRole,
    themeTemplate,
    setThemeTemplate,
    resetToDemoData,
    payments,
    tenants,
  } = useKost();
  const [showThemeMenu, setShowThemeMenu] = useState(false);
  const [showRoleMenu, setShowRoleMenu] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const theme = THEME_PRESETS[themeTemplate];

  // Count active alerts (overdue payments + expiring leases within 30 days)
  const alertCount = useMemo(() => {
    const today = new Date('2026-09-22T00:00:00');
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

  const navLinks =
    currentUser.role === 'tenant'
      ? [
          { id: 'portal', label: 'Tagihan & Portal' },
          { id: 'dashboard', label: 'Denah Kamar' },
        ]
      : currentUser.role === 'admin'
      ? [
          { id: 'dashboard', label: 'Ringkasan' },
          { id: 'announcements', label: 'Pengumuman' },
        ]
      : [
          { id: 'dashboard', label: 'Kamar' },
          { id: 'tenants', label: 'Penghuni' },
          { id: 'payments', label: 'Tagihan' },
          { id: 'inventory', label: 'Fasilitas' },
          { id: 'technicians', label: 'Mitra Teknisi' },
          { id: 'security', label: 'Buku Tamu' },
        ];

  return (
    <header className={`sticky top-0 z-40 w-full border-b ${theme.navBg} ${theme.navBorder} transition-colors duration-200 no-print`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Zone 1: Single-element Brand title wordmark */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setActiveTab('dashboard')}
              className="flex items-center gap-2.5 text-left focus:outline-none"
            >
              <DynamicLogo size="sm" />
              <div>
                <span className={`text-base font-bold tracking-tight ${theme.textPrimary}`}>
                  {config.name.split(' ')[0]}
                  <span className="font-semibold text-emerald-600"> Kost</span>
                </span>
              </div>
            </button>
          </div>

          {/* Zone 2: 4-6 clean text navigation links */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-2">
            {navLinks.map((link) => {
              const isActive = activeTab === link.id;
              return (
                <button
                  key={link.id}
                  onClick={() => setActiveTab(link.id)}
                  className={`px-3 py-1.5 text-sm font-medium transition-colors relative ${
                    isActive
                      ? `${theme.textPrimary} font-semibold`
                      : `${theme.textMuted} hover:${theme.textPrimary}`
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <span className={`absolute bottom-0 left-3 right-3 h-0.5 ${theme.accentBg} rounded-full`} />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Actions (Theme, Role & Quick Check-in) */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Dashboard Alert Notification Bell */}
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`relative p-2 rounded-lg border ${theme.cardBorder} ${theme.cardBg} ${
                alertCount > 0 ? 'text-rose-600 hover:text-rose-700' : `${theme.textMuted} hover:${theme.textPrimary}`
              } transition-colors flex items-center justify-center`}
              title={`${alertCount} Peringatan Operasional di Dashboard`}
            >
              <Bell className="w-4 h-4" />
              {alertCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[9px] font-bold text-white ring-2 ring-white animate-pulse">
                  {alertCount}
                </span>
              )}
            </button>

            {/* Theme Picker Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowThemeMenu(!showThemeMenu);
                  setShowRoleMenu(false);
                }}
                className={`p-2 rounded-lg border ${theme.cardBorder} ${theme.cardBg} ${theme.textMuted} hover:${theme.textPrimary} transition-colors flex items-center gap-1.5 text-xs font-medium`}
                title="Pilih Template Desain UI/UX"
              >
                <Palette className="w-4 h-4" />
                <span className="hidden lg:inline">{theme.name}</span>
              </button>

              {showThemeMenu && (
                <div className={`absolute right-0 mt-2 w-64 rounded-xl shadow-xl border ${theme.cardBorder} ${theme.cardBg} p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150`}>
                  <div className="px-2 py-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Template UI/UX
                  </div>
                  {(Object.keys(THEME_PRESETS) as ThemeTemplate[]).map((key) => {
                    const preset = THEME_PRESETS[key];
                    const isSelected = themeTemplate === key;
                    return (
                      <button
                        key={key}
                        onClick={() => {
                          setThemeTemplate(key);
                          setShowThemeMenu(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2 text-left rounded-lg text-xs font-medium transition-colors ${
                          isSelected ? `${theme.accentLight} ${theme.textPrimary}` : 'hover:bg-slate-100/80 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-3.5 h-3.5 rounded-full border border-black/10"
                            style={{ backgroundColor: preset.previewColor }}
                          />
                          <div>
                            <p className="font-semibold text-xs">{preset.name}</p>
                            <p className="text-[11px] text-slate-500 line-clamp-1">{preset.description}</p>
                          </div>
                        </div>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Role & JWT Session Switcher */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowRoleMenu(!showRoleMenu);
                  setShowThemeMenu(false);
                }}
                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border ${theme.cardBorder} ${theme.cardBg} text-xs font-medium ${theme.textSecondary} hover:${theme.textPrimary}`}
                title="Autentikasi JWT & Role"
              >
                <div
                  className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] ${
                    currentUser.role === 'tenant'
                      ? 'bg-purple-100 text-purple-800'
                      : currentUser.role === 'admin'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-blue-100 text-blue-800'
                  }`}
                >
                  {currentUser.role === 'admin'
                    ? 'AD'
                    : currentUser.role === 'staff'
                    ? 'ST'
                    : 'TG'}
                </div>
                <span className="hidden sm:inline font-medium">
                  {currentUser.role === 'admin'
                    ? 'Admin / Pemilik'
                    : currentUser.role === 'staff'
                    ? 'Staff Pengelola'
                    : `Penghuni (Km. ${currentUser.roomNumber || '?'})`}
                </span>
                <span className="text-[10px] px-1 py-0.5 rounded bg-slate-100 font-mono text-slate-500">
                  JWT
                </span>
              </button>

              {showRoleMenu && (
                <div className={`absolute right-0 mt-2 w-72 rounded-xl shadow-xl border ${theme.cardBorder} ${theme.cardBg} p-3 z-50 text-xs`}>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2">
                    <div className="flex items-center gap-1.5 text-slate-500 font-medium">
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Sesi JWT Terotentikasi</span>
                    </div>
                    <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded">
                      HS256 AKTIF
                    </span>
                  </div>

                  <p className="text-slate-900 font-semibold text-xs">{currentUser.name}</p>
                  <p className="text-slate-500 text-[11px] font-mono truncate mb-2.5">@{currentUser.username}</p>

                  <div className="p-2 bg-slate-50 rounded-lg text-[11px] text-slate-600 font-mono mb-3 break-all">
                    <span className="text-slate-400 block text-[9px] uppercase tracking-wide">Bearer Token (Header.Payload.Sig):</span>
                    {currentUser.token.substring(0, 32)}...
                  </div>

                  <div className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5 mb-2">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500 text-[11px]">Peran Terotentikasi:</span>
                      <span className="font-bold text-slate-800 text-[11px]">
                        {currentUser.role === 'admin' ? '👑 Pemilik (Super Admin)' : '💼 Staf Pengelola'}
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-relaxed">
                      Sesi ini terkunci pada peran akun yang dimasukkan saat login. Untuk berganti peran, silakan klik tombol Keluar / Logout di bawah.
                    </p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between">
                    <button
                      onClick={() => {
                        setShowRoleMenu(false);
                        setActiveTab('security');
                      }}
                      className="text-emerald-700 hover:text-emerald-800 text-[11px] font-medium flex items-center gap-1"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Inspektur Token & Keamanan
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Tenant Portal Action Button */}
            {currentUser.role === 'tenant' ? (
              <button
                onClick={() => setActiveTab('portal')}
                className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition-all"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Portal Kamar {currentUser.roomNumber}</span>
              </button>
            ) : (
              <button
                onClick={onOpenTenantLogin}
                className="px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
                title="Buka Portal Login Penghuni untuk bayar tagihan mandiri"
              >
                <LogIn className="w-3.5 h-3.5 text-emerald-600" />
                <span className="hidden sm:inline">Login Penghuni</span>
                <span className="sm:hidden">Penghuni</span>
              </button>
            )}

            {/* Quick Primary Action: + Penghuni Baru */}
            {currentUser.role !== 'tenant' && (
              <button
                onClick={onOpenAddTenant}
                className={`px-3 py-2 text-xs font-semibold rounded-lg ${theme.accentBg} ${theme.accentHover} ${theme.accentText} shadow-sm transition-all whitespace-nowrap flex items-center gap-1.5 cursor-pointer`}
              >
                <span>+ Masuk Penghuni</span>
              </button>
            )}

            {/* Reset Demo Button */}
            <button
              onClick={() => setShowResetConfirm(true)}
              className="p-2 text-slate-400 hover:text-slate-600 transition-colors rounded-lg"
              title="Reset Data Demo ke Awal"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Navigation Tabs */}
        <div className="md:hidden flex items-center gap-1 overflow-x-auto py-2 border-t border-slate-100 no-scrollbar">
          {navLinks.map((link) => {
            const isActive = activeTab === link.id;
            return (
              <button
                key={link.id}
                onClick={() => setActiveTab(link.id)}
                className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap transition-colors ${
                  isActive ? `${theme.accentBg} text-white` : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Reset Data Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-100">
            <h3 className="text-base font-bold text-slate-900 mb-2">Reset ke Data Awal?</h3>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              Tindakan ini akan mengembalikan semua kamar (16 unit), penghuni teladan, riwayat pembayaran September 2026, dan audit log ke kondisi demo bawaan.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Batal
              </button>
              <button
                onClick={() => {
                  resetToDemoData();
                  setShowResetConfirm(false);
                }}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
              >
                Ya, Reset Data
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { KostProvider, useKost } from './context/KostContext';
import { Sidebar } from './components/Sidebar';
import { LoginPage } from './components/LoginPage';
import { LandingPage } from './components/LandingPage';
import { DashboardView } from './components/DashboardView';
import { TenantsView } from './components/TenantsView';
import { PaymentsView } from './components/PaymentsView';
import { InventoryView } from './components/InventoryView';
import { SecurityView } from './components/SecurityView';
import { BackendExportView } from './components/BackendExportView';
import { RoomDrawer } from './components/RoomDrawer';
import { TenantPortalView } from './components/TenantPortalView';
import { AdminQrisManagerModal } from './components/AdminQrisManagerModal';
import { OwnerDashboardView } from './components/OwnerDashboardView';
import { AdminAnnouncementCenter } from './components/AdminAnnouncementCenter';
import { AdminRulesManager } from './components/AdminRulesManager';
import { AdminFacilityPhotosView } from './components/AdminFacilityPhotosView';
import { AdminLandingCmsView } from './components/AdminLandingCmsView';
import { TechnicianPartnersView } from './components/TechnicianPartnersView';
import { DynamicLogo } from './components/DynamicLogo';
import { LiveClock } from './components/LiveClock';
import { ErrorBoundary } from './components/ErrorBoundary';
import { THEME_PRESETS } from './utils/themeStyles';
import { Room, Tenant } from './types/kost';
import { BOOTSTRAPPED_ADMIN_EMAIL } from './services/firestoreSync';
import { Building2, Heart, MapPin, ShieldCheck, LogOut, UserCheck, Megaphone, ExternalLink, Cloud, RefreshCw, CheckCircle2 } from 'lucide-react';

/**
 * DEDICATED LAYOUT UNTUK PENGHUNI (TENANT)
 * Penghuni hanya melihat halaman portal miliknya sendiri:
 * - Tidak memiliki akses ke dashboard admin, monitoring kamar, data penghuni lain,
 *   inventaris, keamanan enkripsi, atau database backend.
 * - Dilengkapi tombol Keluar / Logout langsung ke halaman login.
 */
const TenantLayout: React.FC = () => {
  const { themeTemplate, currentUser, logout, config } = useKost();
  const theme = THEME_PRESETS[themeTemplate];

  return (
    <div className={`min-h-screen ${theme.pageBg} transition-colors duration-200 flex flex-col font-sans`}>
      {/* Dedicated Clean Header Khusus Penghuni Putri */}
      <header className="bg-white/90 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-40 px-3 sm:px-8 h-12 sm:h-auto sm:py-3.5 flex items-center justify-between gap-2 no-print shadow-xs">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <DynamicLogo size="sm" />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 leading-tight truncate">
                {config.name}
              </h1>
              <span className="hidden sm:flex text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded items-center gap-1">
                <Heart className="w-2.5 h-2.5 fill-emerald-600 text-emerald-600" />
                Khusus Putri
              </span>
            </div>
            <p className="hidden sm:flex text-[11px] text-slate-500 items-center gap-1 mt-0.5">
              <MapPin className="w-3 h-3 text-emerald-600 shrink-0" />
              <span>{config.address}</span>
            </p>
          </div>
        </div>

        {/* Tenant Profile Badge, Real-time Clock, & Logout Button */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <LiveClock badgeMode showSeconds className="hidden sm:inline-flex" />

          <div className="hidden sm:flex items-center gap-2 bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="font-semibold text-slate-800">{currentUser.name}</span>
            <span className="text-slate-300">·</span>
            <span className="font-mono font-bold text-slate-700">Kamar {currentUser.roomNumber}</span>
          </div>

          <button
            type="button"
            onClick={logout}
            className="py-1.5 px-2.5 sm:py-2 sm:px-3.5 rounded-lg sm:rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 hover:text-slate-900 text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer active:scale-95"
            title="Keluar dari sesi portal penghuni"
          >
            <LogOut className="w-3.5 h-3.5 text-slate-500" />
            <span className="sm:hidden">Keluar</span>
            <span className="hidden sm:inline">Keluar / Logout</span>
          </button>
        </div>
      </header>

      {/* Main Tenant Portal Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <TenantPortalView onLogout={logout} />
      </main>

      {/* Tenant Portal Footer */}
      <footer className="border-t border-slate-200/80 bg-white py-5 no-print mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-800">{config.name}</span>
            <span>·</span>
            <span>{config.address}</span>
          </div>
          <p className="text-slate-400 font-mono text-[11px]">
            Portal Layanan Mandiri & Cetak Kwitansi Resmi Penghuni
          </p>
        </div>
      </footer>
    </div>
  );
};

/**
 * DEDICATED LAYOUT UNTUK ADMIN & STAF
 * Menggunakan Sidebar samping, manajemen kamar, pembayaran, inventaris, dan database.
 */
const AdminStaffLayout: React.FC = () => {
  const {
    themeTemplate,
    config,
    currentUser,
    firebaseUser,
    linkCloudGoogle,
    isSyncingCloud,
    lastCloudSyncAt,
    syncWebToCloud,
    syncCloudToWeb,
  } = useKost();
  const theme = THEME_PRESETS[themeTemplate];

  const [activeTab, setActiveTab] = useState(currentUser.role === 'admin' ? 'executive' : 'dashboard');
  const [isQrisManagerOpen, setIsQrisManagerOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [isPreviewingLanding, setIsPreviewingLanding] = useState(false);
  const [cloudBannerMsg, setCloudBannerMsg] = useState<string | null>(null);

  const isCloudAdminLinked = firebaseUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;

  const handleConnectCloud = async () => {
    setCloudBannerMsg(null);
    const res = await linkCloudGoogle();
    setCloudBannerMsg(res.message);
  };

  const handlePushWebToCloud = async () => {
    setCloudBannerMsg(null);
    const res = await syncWebToCloud();
    setCloudBannerMsg(res.message);
  };

  const handlePullCloudToWeb = async () => {
    setCloudBannerMsg(null);
    const res = await syncCloudToWeb();
    setCloudBannerMsg(res.message);
  };

  const handleSelectRoom = (room: Room) => {
    setSelectedRoom(room);
  };

  const handleSelectTenant = (tenant: Tenant) => {
    setActiveTab('tenants');
  };

  return (
    <div className={`min-h-screen ${theme.pageBg} transition-colors duration-200 flex flex-col font-sans`}>
      {/* Side Navigation Bar (Navbar ke samping khusus Admin & Staf) */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenQrisManager={() => setIsQrisManagerOpen(true)}
      />

      {/* Main Content Area: Offset on Desktop by lg:pl-60 */}
      <div className="lg:pl-60 flex-1 flex flex-col min-w-0 transition-all">
        {/* Top Location Bar for Desktop with Real-Time Clock */}
        <div className="hidden lg:flex items-center justify-between px-6 py-3.5 bg-white/70 backdrop-blur-md border-b border-slate-200/80 no-print text-xs">
          <div className="flex items-center gap-2 text-slate-600">
            <span className="font-bold text-slate-900 flex items-center gap-1.5">
              <span>{config.name}</span>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                <Heart className="w-2.5 h-2.5 fill-emerald-600 text-emerald-600" />
                Khusus Putri
              </span>
            </span>
            <span className="text-slate-300">/</span>
            <span className="text-slate-500 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-600" />
              {config.address}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <LiveClock showDay showSeconds />

            {!isCloudAdminLinked ? (
              <button
                type="button"
                onClick={() => void handleConnectCloud()}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-xs shadow-2xs transition-all cursor-pointer"
                title="Hubungkan akun Google Admin untuk menerima booking & menyinkronkan data Cloud Firestore"
              >
                <Cloud className="w-3.5 h-3.5 text-emerald-600" />
                <span>Hubungkan Cloud</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={isSyncingCloud}
                  onClick={() => void handlePushWebToCloud()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold text-xs shadow-2xs transition-all cursor-pointer disabled:opacity-60"
                  title="Kirim dan samakan seluruh data web saat ini ke database Cloud Firestore"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-emerald-600 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                  <span>{isSyncingCloud ? 'Menyinkronkan...' : 'Sinkronkan ke Cloud'}</span>
                </button>
                <button
                  type="button"
                  disabled={isSyncingCloud}
                  onClick={() => void handlePullCloudToWeb()}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs shadow-2xs transition-all cursor-pointer disabled:opacity-60"
                  title="Muat ulang data terbaru dari Cloud Firestore ke web"
                >
                  <span>Muat Cloud</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsPreviewingLanding(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs shadow-2xs transition-all cursor-pointer"
              title="Pratinjau langsung tampilan Landing Page publik"
            >
              <ExternalLink className="w-3.5 h-3.5 text-slate-600" />
              <span>Lihat Landing Page</span>
            </button>
          </div>
        </div>

        {/* Cloud Sync Status & Action Bar (Mobile & Desktop) */}
        {!isCloudAdminLinked ? (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 no-print">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="text-amber-900">
                <span className="font-bold">Sinkronisasi Cloud belum aktif di perangkat ini.</span>{' '}
                <span>
                  Hubungkan akun Google Admin ({BOOTSTRAPPED_ADMIN_EMAIL}) agar data cloud &amp; web selalu sinkron.
                </span>
                {cloudBannerMsg && (
                  <p className="text-red-700 font-semibold mt-1">{cloudBannerMsg}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void handleConnectCloud()}
                className="shrink-0 self-start sm:self-auto px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
              >
                <Cloud className="w-3.5 h-3.5 text-emerald-400" />
                <span>Hubungkan Google Admin</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-emerald-50/80 border-b border-emerald-200 px-4 sm:px-6 py-2 no-print">
            <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5 text-emerald-900">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span className="font-semibold">Cloud Aktif:</span>
                <span className="font-mono text-[11px] bg-white/80 px-1.5 py-0.5 rounded border border-emerald-200">
                  {BOOTSTRAPPED_ADMIN_EMAIL}
                </span>
                {lastCloudSyncAt && (
                  <span className="text-[11px] text-emerald-700">· Sinkron {lastCloudSyncAt}</span>
                )}
                {cloudBannerMsg && (
                  <span className="text-[11px] font-semibold text-emerald-800 ml-1">— {cloudBannerMsg}</span>
                )}
              </div>
              <div className="flex items-center gap-2 lg:hidden">
                <button
                  type="button"
                  disabled={isSyncingCloud}
                  onClick={() => void handlePushWebToCloud()}
                  className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3 h-3 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                  <span>{isSyncingCloud ? 'Sync...' : 'Sinkronkan ke Cloud'}</span>
                </button>
                <button
                  type="button"
                  disabled={isSyncingCloud}
                  onClick={() => void handlePullCloudToWeb()}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 border border-emerald-200 text-emerald-800 font-semibold text-[11px] cursor-pointer disabled:opacity-60"
                >
                  Muat Cloud
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Main Viewport Container */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {/* Dynamic Operational Content View */}
          {activeTab === 'executive' && <OwnerDashboardView />}

          {activeTab === 'dashboard' && (
            <DashboardView
              onSelectRoom={handleSelectRoom}
              onGoToPayments={() => setActiveTab('payments')}
              onGoToTenants={() => setActiveTab('tenants')}
              onGoToInventory={() => setActiveTab('inventory')}
              onOpenQrisManager={() => setIsQrisManagerOpen(true)}
            />
          )}

          {activeTab === 'tenants' && (
            <TenantsView
              onSelectTenant={handleSelectTenant}
            />
          )}

          {activeTab === 'payments' && (
            <PaymentsView />
          )}

          {activeTab === 'security' && (
            <SecurityView />
          )}

          {activeTab === 'inventory' && (
            <InventoryView />
          )}

          {activeTab === 'technicians' && (
            <TechnicianPartnersView />
          )}

          {activeTab === 'announcements' && (
            <AdminAnnouncementCenter />
          )}

          {activeTab === 'rules' && (
            <AdminRulesManager />
          )}

          {activeTab === 'facility-photos' && (
            <AdminFacilityPhotosView />
          )}

          {activeTab === 'landing-cms' && (
            <AdminLandingCmsView onPreviewLanding={() => setIsPreviewingLanding(true)} />
          )}

          {activeTab === 'backend' && (
            <BackendExportView />
          )}
        </main>

        {/* Footer Admin */}
        <footer className="border-t border-slate-200/80 bg-white py-5 no-print mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-800">{config.name}</span>
              <span>·</span>
              <span>{config.address}</span>
            </div>
            <p className="text-slate-400 font-mono text-[11px]">
              Sistem Operasional &amp; Billing Kost Putri Dewi
            </p>
          </div>
        </footer>
      </div>

      {/* Operational Modals & Drawers: Staf & Admin */}
      {(currentUser.role === 'staff' || currentUser.role === 'admin') && (
        <>
          <RoomDrawer
            room={selectedRoom}
            onClose={() => setSelectedRoom(null)}
            onViewTenant={(tId) => {
              setSelectedRoom(null);
              setActiveTab('tenants');
            }}
            onRecordPaymentForRoom={(rId) => {
              setSelectedRoom(null);
              setActiveTab('payments');
            }}
            onOpenInventory={(roomNumber) => {
              setSelectedRoom(null);
              setActiveTab('inventory');
            }}
          />

          <AdminQrisManagerModal
            isOpen={isQrisManagerOpen}
            onClose={() => setIsQrisManagerOpen(false)}
          />
        </>
      )}

      {/* Full-Screen Landing Page Preview Modal */}
      {isPreviewingLanding && (
        <div className="fixed inset-0 z-50 bg-white overflow-y-auto">
          <div className="sticky top-0 z-50 bg-slate-900 text-white px-4 sm:px-6 py-2.5 flex items-center justify-between shadow-md">
            <div className="flex items-center gap-2 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-bold">Pratinjau Langsung Landing Page Publik</span>
              <span className="text-slate-400 hidden sm:inline">· Perubahan foto &amp; teks tampak depan langsung aktif di sini</span>
            </div>
            <button
              onClick={() => setIsPreviewingLanding(false)}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              ✕ Tutup Pratinjau
            </button>
          </div>
          <LandingPage
            onGoToLogin={() => setIsPreviewingLanding(false)}
            onBookingSuccess={() => {}}
          />
        </div>
      )}
    </div>
  );
};

/**
 * ROOT ROUTER / GATEKEEPER
 * 1. Jika belum login: Render LandingPage sebagai halaman pertama (fasilitas, promosi, harga, booking WA)
 *    Dapat beralih ke form login sederhana dengan tombol Masuk / Login.
 * 2. Jika login sebagai Penghuni: Render TenantLayout (hanya halaman portal penghuni)
 * 3. Jika login sebagai Admin/Staf: Render AdminStaffLayout (halaman monitoring & operasional kost)
 */
const AppRouter: React.FC = () => {
  const { isAuthenticated, currentUser } = useKost();
  const [publicView, setPublicView] = useState<'landing' | 'login'>('landing');

  if (!isAuthenticated) {
    if (publicView === 'login') {
      return (
        <LoginPage
          onLoginSuccess={() => {}}
          onBackToLanding={() => setPublicView('landing')}
        />
      );
    }

    return (
      <LandingPage
        onGoToLogin={() => setPublicView('login')}
        onBookingSuccess={() => {}}
      />
    );
  }

  if (currentUser.role === 'tenant') {
    return <TenantLayout />;
  }

  if (currentUser.role === 'admin' || currentUser.role === 'staff') {
    return <AdminStaffLayout />;
  }

  return (
    <LandingPage
      onGoToLogin={() => setPublicView('login')}
      onBookingSuccess={() => {}}
    />
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <KostProvider>
        <AppRouter />
      </KostProvider>
    </ErrorBoundary>
  );
}

import React, { useState } from 'react';
import { useKost } from '../context/KostContext';
import { FinancialReportingChart } from './FinancialReportingChart';
import { InventoryDamageChart } from './InventoryDamageChart';
import { AdminAnnouncementCenter } from './AdminAnnouncementCenter';
import { AdminRulesManager } from './AdminRulesManager';
import { AdminFacilityPhotosView } from './AdminFacilityPhotosView';
import { formatRupiah } from '../utils/security';
import {
  TrendingUp,
  Wrench,
  Megaphone,
  BarChart3,
  BookOpen,
  Camera,
  Layers,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import { LiveClock } from './LiveClock';

export const OwnerDashboardView: React.FC = () => {
  const { payments, inventory, announcements, config, currentUser, proofPhotos } = useKost();

  const [activeSection, setActiveSection] = useState<'all' | 'financial' | 'damage' | 'announcements' | 'rules' | 'photos'>('all');

  const currentMonthPeriod = 'September 2026';
  const currentPayments = payments.filter((p) => p.monthPeriod === currentMonthPeriod);
  const totalIncome = currentPayments
    .filter((p) => p.status === 'paid')
    .reduce((s, p) => s + p.totalAmount, 0);
  const totalUnpaid = currentPayments
    .filter((p) => p.status === 'pending' || p.status === 'overdue')
    .reduce((s, p) => s + p.totalAmount, 0);

  const damagedItemsCount = inventory.filter((i) => i.condition === 'damaged' || i.condition === 'fair').length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-10">
      {/* Top Header Card */}
      <div className="p-6 rounded-2xl bg-slate-900 text-white shadow-sm border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight">
              Dashboard Pemilik · {currentUser.name}
            </h1>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
              Super Admin
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Ringkasan operasional, pendapatan sewa, dan kondisi aset {config.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          <LiveClock badgeMode showSeconds className="bg-white/10 text-emerald-300 border-white/20" />
          <div className="flex items-center gap-2 text-xs font-mono text-slate-400 bg-white/5 px-3 py-1.5 rounded-xl border border-white/10">
            <span>Periode:</span>
            <strong className="text-white">{currentMonthPeriod}</strong>
          </div>
        </div>
      </div>

      {/* 4 Clean Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Pemasukan Lunas</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-lg sm:text-xl font-bold font-mono text-slate-900">
            {formatRupiah(totalIncome)}
          </div>
          <span className="text-[11px] text-emerald-600 font-medium">Bulan berjalan</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Tagihan Tertunda</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-lg sm:text-xl font-bold font-mono text-slate-900">
            {formatRupiah(totalUnpaid)}
          </div>
          <span className="text-[11px] text-amber-700 font-medium">Perlu ditagih</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Barang Butuh Servis</span>
            <Wrench className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-lg sm:text-xl font-bold font-mono text-slate-900">
            {damagedItemsCount} <span className="text-xs font-normal text-slate-500">Barang</span>
          </div>
          <span className="text-[11px] text-slate-500 font-medium">Dari {inventory.length} total aset</span>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Pengumuman Aktif</span>
            <Megaphone className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-lg sm:text-xl font-bold font-mono text-slate-900">
            {announcements.length} <span className="text-xs font-normal text-slate-500">Info</span>
          </div>
          <span className="text-[11px] text-slate-500 font-medium">Siap disiarkan ke penghuni</span>
        </div>
      </div>

      {/* Clean Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-semibold">
        {[
          { id: 'all', label: 'Semua Laporan', icon: Layers },
          { id: 'financial', label: 'Grafik Keuangan', icon: BarChart3 },
          { id: 'damage', label: `Kondisi Aset (${damagedItemsCount})`, icon: Wrench },
          { id: 'announcements', label: `Pengumuman (${announcements.length})`, icon: Megaphone },
          { id: 'rules', label: 'Tata Tertib', icon: BookOpen },
          { id: 'photos', label: `Foto Bukti (${proofPhotos.length})`, icon: Camera },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSection(tab.id as any)}
              className={`py-2 px-3.5 rounded-xl whitespace-nowrap flex items-center gap-1.5 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-slate-900 text-white shadow-2xs'
                  : 'bg-white text-slate-600 hover:text-slate-900 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. GRAFIK KEUANGAN */}
      {(activeSection === 'all' || activeSection === 'financial') && (
        <section className="space-y-3">
          <div className="flex items-center justify-between pb-1">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-600" />
              <span>Grafik Penerimaan Sewa Bulanan</span>
            </h2>
          </div>
          <FinancialReportingChart payments={payments} />
        </section>
      )}

      {/* 2. GRAFIK KERUSAKAN INVENTARIS */}
      {(activeSection === 'all' || activeSection === 'damage') && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between pb-1">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-amber-600" />
              <span>Status &amp; Kondisi Inventaris Kamar</span>
            </h2>
          </div>
          <InventoryDamageChart />
        </section>
      )}

      {/* 3. PUSAT PENGUMUMAN */}
      {(activeSection === 'all' || activeSection === 'announcements') && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between pb-1">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-blue-600" />
              <span>Pengumuman &amp; Pesan Penghuni</span>
            </h2>
          </div>
          <AdminAnnouncementCenter />
        </section>
      )}

      {/* 4. TATA TERTIB */}
      {(activeSection === 'all' || activeSection === 'rules') && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between pb-1">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-slate-700" />
              <span>Tata Tertib Kost</span>
            </h2>
          </div>
          <AdminRulesManager />
        </section>
      )}

      {/* 5. FOTO BUKTI FASILITAS */}
      {(activeSection === 'all' || activeSection === 'photos') && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between pb-1">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Camera className="w-4 h-4 text-emerald-600" />
              <span>Galeri Foto Fasilitas</span>
            </h2>
          </div>
          <AdminFacilityPhotosView />
        </section>
      )}
    </div>
  );
};

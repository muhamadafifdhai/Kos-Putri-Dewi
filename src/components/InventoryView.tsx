import React, { useState, useMemo } from 'react';
import { useKost } from '../context/KostContext';
import {
  InventoryItem,
  InventoryCategory,
  InventoryCondition,
} from '../types/kost';
import { formatRupiah, formatTanggalIndo } from '../utils/security';
import { THEME_PRESETS } from '../utils/themeStyles';
import { exportInventoryReportPdf } from '../utils/pdfGenerator';
import {
  AddInventoryModal,
  MaintenanceModal,
  QuickInspectModal,
} from './InventoryModals';
import {
  Boxes,
  Search,
  Plus,
  FileDown,
  Printer,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Wrench,
  Calendar,
  DollarSign,
  Filter,
  Tv,
  Bed,
  DoorClosed,
  ShowerHead,
  KeyRound,
  Fan,
  HelpCircle,
  Clock,
  History,
  Trash2,
  SlidersHorizontal,
  ChevronRight,
  ShieldCheck,
  LayoutGrid,
  List,
  Building,
  RotateCcw,
} from 'lucide-react';

export const InventoryView: React.FC = () => {
  const {
    inventory,
    rooms,
    config,
    currentUser,
    deleteInventoryItem,
    themeTemplate,
  } = useKost();
  const theme = THEME_PRESETS[themeTemplate];

  // Filtering states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCondition, setSelectedCondition] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedRoomFilter, setSelectedRoomFilter] = useState<string>('all');
  const [onlyDueForCheck, setOnlyDueForCheck] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');

  // Modal states
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedItemForMaintenance, setSelectedItemForMaintenance] = useState<InventoryItem | null>(null);
  const [selectedItemForInspect, setSelectedItemForInspect] = useState<InventoryItem | null>(null);
  const [selectedItemForHistory, setSelectedItemForHistory] = useState<InventoryItem | null>(null);

  // Today ISO string for due checks
  const todayStr = new Date().toISOString().split('T')[0];

  // Filtered Inventory List
  const filteredInventory = useMemo(() => {
    return inventory.filter((item) => {
      // Search
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        item.itemName.toLowerCase().includes(q) ||
        item.roomNumber.includes(q) ||
        item.assetCode.toLowerCase().includes(q) ||
        (item.brandModel && item.brandModel.toLowerCase().includes(q)) ||
        item.inspectorName.toLowerCase().includes(q) ||
        (item.notes && item.notes.toLowerCase().includes(q));

      // Condition
      let matchCondition = true;
      if (selectedCondition === 'tenant-reports') {
        matchCondition = !!item.reportedByTenant;
      } else if (selectedCondition !== 'all') {
        matchCondition = item.condition === selectedCondition;
      }

      // Category
      const matchCategory =
        selectedCategory === 'all' || item.category === selectedCategory;

      // Room / Floor
      let matchRoom = true;
      if (selectedRoomFilter === 'floor-1') {
        matchRoom = item.roomNumber.startsWith('1');
      } else if (selectedRoomFilter === 'floor-2') {
        matchRoom = item.roomNumber.startsWith('2');
      } else if (selectedRoomFilter === 'common') {
        matchRoom = ['Parkiran', 'Dapur', 'Ruang Tamu'].includes(item.roomNumber);
      } else if (selectedRoomFilter !== 'all') {
        matchRoom = item.roomNumber === selectedRoomFilter;
      }

      // Only due for check
      const matchDue = !onlyDueForCheck || (item.nextCheckDate && item.nextCheckDate <= todayStr);

      return matchSearch && matchCondition && matchCategory && matchRoom && matchDue;
    });
  }, [
    inventory,
    searchQuery,
    selectedCondition,
    selectedCategory,
    selectedRoomFilter,
    onlyDueForCheck,
    todayStr,
  ]);

  // Aggregate Stats
  const stats = useMemo(() => {
    const total = inventory.length;
    const good = inventory.filter((i) => i.condition === 'good').length;
    const fair = inventory.filter((i) => i.condition === 'fair').length;
    const damaged = inventory.filter((i) => i.condition === 'damaged').length;
    const replaced = inventory.filter((i) => i.condition === 'replaced').length;
    const tenantReports = inventory.filter((i) => !!i.reportedByTenant).length;
    const totalValue = inventory.reduce((sum, i) => sum + (i.estimatedValue || 0), 0);
    const dueCount = inventory.filter((i) => i.nextCheckDate && i.nextCheckDate <= todayStr).length;

    const goodRate = total > 0 ? Math.round((good / total) * 100) : 0;

    return { total, good, fair, damaged, replaced, tenantReports, totalValue, dueCount, goodRate };
  }, [inventory, todayStr]);

  const handleExportPdf = () => {
    exportInventoryReportPdf({
      config,
      inventory: filteredInventory,
      rooms,
      selectedRoomFilter,
      selectedConditionFilter: selectedCondition,
      generatedBy: `${currentUser.name} (${currentUser.role.toUpperCase()})`,
    });
  };

  const getCategoryIcon = (category: InventoryCategory) => {
    switch (category) {
      case 'electronic':
        return <Tv className="w-4 h-4 text-sky-600" />;
      case 'bedding':
        return <Bed className="w-4 h-4 text-emerald-600" />;
      case 'furniture':
        return <DoorClosed className="w-4 h-4 text-amber-600" />;
      case 'sanitary':
        return <ShowerHead className="w-4 h-4 text-indigo-600" />;
      case 'security':
        return <KeyRound className="w-4 h-4 text-violet-600" />;
      default:
        return <HelpCircle className="w-4 h-4 text-slate-500" />;
    }
  };

  const getConditionBadge = (condition: InventoryCondition) => {
    switch (condition) {
      case 'good':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" />
            Baik (Prima)
          </span>
        );
      case 'fair':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
            <AlertTriangle className="w-3 h-3" />
            Perlu Servis
          </span>
        );
      case 'damaged':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200 animate-pulse">
            <Flame className="w-3 h-3" />
            Rusak (Kritis)
          </span>
        );
      case 'replaced':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
            <CheckCircle2 className="w-3 h-3" />
            Diganti Baru
          </span>
        );
    }
  };

  const handleDeleteItem = (id: string, name: string, room: string) => {
    if (window.confirm(`Yakin ingin menghapus fasilitas "${name}" dari Kamar ${room}? Data riwayat perawatan terkait juga akan terhapus.`)) {
      deleteInventoryItem(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className={`p-2 rounded-xl ${theme.accentLight} ${theme.textPrimary}`}>
              <Boxes className="w-5 h-5" />
            </div>
            <h1 className={`text-xl font-bold tracking-tight ${theme.textPrimary}`}>
              Manajemen Inventaris & Fasilitas Kamar
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Pantau kondisi kelayakan fasilitas (AC, kasur, lemari, water heater) di setiap kamar secara berkala
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Add New Facility Button */}
          <button
            onClick={() => setIsAddModalOpen(true)}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg ${theme.accentBg} ${theme.accentHover} text-white shadow-sm flex items-center gap-1.5 transition-all`}
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Fasilitas</span>
          </button>

          {/* Export PDF Button */}
          <button
            onClick={handleExportPdf}
            className="px-3.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
            title="Unduh Dokumen Audit Inventaris format PDF Resmi"
          >
            <FileDown className="w-4 h-4 text-slate-600" />
            <span>Unduh PDF Audit</span>
          </button>

          {/* Print Button */}
          <button
            onClick={() => window.print()}
            className="p-1.5 text-slate-600 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg transition-colors shadow-2xs"
            title="Cetak Halaman"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* KPI Metric Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        {/* Total Assets */}
        <div className={`p-4 rounded-2xl border ${theme.cardBorder} ${theme.cardBg} shadow-2xs`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Fasilitas</span>
            <div className="p-1.5 bg-slate-100 rounded-lg text-slate-700">
              <Boxes className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-bold text-slate-900 mt-2 font-mono">{stats.total}</p>
          <p className="text-[11px] text-slate-500 mt-0.5">10 Kamar (2 Lantai) + Fasilitas Bersama</p>
        </div>

        {/* Good Condition */}
        <div className={`p-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 shadow-2xs`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-800">Kondisi Baik (Prima)</span>
            <div className="p-1.5 bg-emerald-100 rounded-lg text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-bold text-emerald-900 mt-2 font-mono">{stats.good}</p>
          <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
            {stats.goodRate}% Berfungsi Normal
          </p>
        </div>

        {/* Fair / Service Due */}
        <div className={`p-4 rounded-2xl border border-amber-200 bg-amber-50/50 shadow-2xs`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-amber-800">Perlu Perawatan</span>
            <div className="p-1.5 bg-amber-100 rounded-lg text-amber-700">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-bold text-amber-900 mt-2 font-mono">{stats.fair}</p>
          <p className="text-[11px] text-amber-700 font-medium mt-0.5">
            Butuh servis ringan berkala
          </p>
        </div>

        {/* Damaged / Critical */}
        <div className={`p-4 rounded-2xl border border-red-200 bg-red-50/50 shadow-2xs`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-red-800">Rusak / Ganti</span>
            <div className="p-1.5 bg-red-100 rounded-lg text-red-700">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <p className="text-xl sm:text-2xl font-bold text-red-900 mt-2 font-mono">{stats.damaged + stats.replaced}</p>
          <p className="text-[11px] text-red-700 font-medium mt-0.5">
            Tindakan teknis segera
          </p>
        </div>

        {/* Estimated Value */}
        <div className={`p-4 rounded-2xl border border-indigo-200 bg-indigo-50/40 shadow-2xs col-span-2 lg:col-span-1`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-indigo-900">Total Nilai Aset</span>
            <div className="p-1.5 bg-indigo-100 rounded-lg text-indigo-700">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <p className="text-lg sm:text-xl font-bold text-indigo-950 mt-2 font-mono truncate">
            {formatRupiah(stats.totalValue)}
          </p>
          <p className="text-[11px] text-indigo-700 mt-0.5">Estimasi Perolehan Fasilitas</p>
        </div>
      </div>

      {/* Tenant Damage Reports Alert Banner */}
      {stats.tenantReports > 0 && (
        <div className="bg-amber-50 border border-amber-200/90 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-900 shadow-2xs">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-100 text-amber-800 shrink-0">
              <Wrench className="w-5 h-5 text-amber-700" />
            </div>
            <div>
              <p className="font-bold text-slate-900 text-sm">
                Ada {stats.tenantReports} Laporan Kerusakan dari Penghuni Kamar
              </p>
              <p className="text-slate-600 text-[11px] mt-0.5">
                Penghuni kamar telah melapor melalui portal penghuni mandiri dan terhubung langsung ke inventaris ini.
              </p>
            </div>
          </div>
          <button
            onClick={() => setSelectedCondition('tenant-reports')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold shrink-0 transition-all cursor-pointer shadow-xs ${
              selectedCondition === 'tenant-reports'
                ? 'bg-slate-900 text-white'
                : 'bg-white hover:bg-slate-50 text-slate-800 border border-slate-300'
            }`}
          >
            {selectedCondition === 'tenant-reports' ? 'Sedang Difilter' : `Lihat Laporan Penghuni (${stats.tenantReports})`}
          </button>
        </div>
      )}

      {/* Filter Toolbar & Search */}
      <div className={`p-4 rounded-2xl border ${theme.cardBorder} ${theme.cardBg} shadow-2xs space-y-3`}>
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Bar */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari fasilitas (AC, kasur, lemari), kamar, merk, kode aset, pemeriksa..."
              className="w-full pl-9 pr-8 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-slate-50/50"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          {/* Quick Filter Selects */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Room / Floor Filter */}
            <select
              value={selectedRoomFilter}
              onChange={(e) => setSelectedRoomFilter(e.target.value)}
              className="text-xs font-medium px-2.5 py-2 border border-slate-200 rounded-xl bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              <option value="all">Semua Lokasi & Fasilitas ({rooms.length} Kamar)</option>
              <option value="floor-1">Lantai 1 (Kamar 101 - 105)</option>
              <option value="floor-2">Lantai 2 (Kamar 201 - 205)</option>
              <option value="common">Fasilitas Bersama (Parkir, Dapur, Ruang Tamu)</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.number}>
                  Kamar {r.number} ({r.type})
                </option>
              ))}
            </select>

            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="text-xs font-medium px-2.5 py-2 border border-slate-200 rounded-xl bg-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              <option value="all">Semua Kategori Fasilitas</option>
              <option value="electronic">Elektronik (AC, TV, Kulkas)</option>
              <option value="bedding">Kasur & Bedding</option>
              <option value="furniture">Furniture & Lemari</option>
              <option value="sanitary">Sanitari & Water Heater</option>
              <option value="security">Keamanan & Kunci</option>
            </select>

            {/* Due For Inspection Toggle */}
            <button
              onClick={() => setOnlyDueForCheck(!onlyDueForCheck)}
              className={`px-2.5 py-2 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-colors ${
                onlyDueForCheck
                  ? 'border-amber-500 bg-amber-50 text-amber-800 font-semibold'
                  : 'border-slate-200 hover:bg-slate-50 text-slate-600'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>Jatuh Tempo Cek ({stats.dueCount})</span>
            </button>

            {/* View Mode Toggle */}
            <div className="flex items-center border border-slate-200 rounded-xl overflow-hidden bg-slate-50 p-0.5">
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'table' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-400 hover:text-slate-700'
                }`}
                title="Tampilan Tabel Rinci"
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('cards')}
                className={`p-1.5 rounded-lg transition-colors ${
                  viewMode === 'cards' ? 'bg-white text-slate-900 shadow-2xs font-semibold' : 'text-slate-400 hover:text-slate-700'
                }`}
                title="Tampilan Kartu Visual"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Condition Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mr-1">
            Status Kondisi:
          </span>
          {[
            { id: 'all', label: `Semua (${inventory.length})` },
            { id: 'good', label: `Baik (${stats.good})`, color: 'text-emerald-700' },
            { id: 'fair', label: `Perlu Servis (${stats.fair})`, color: 'text-amber-700' },
            { id: 'damaged', label: `Rusak (${stats.damaged})`, color: 'text-red-700' },
            { id: 'tenant-reports', label: `Laporan Penghuni (${stats.tenantReports})`, color: 'text-amber-800' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSelectedCondition(tab.id)}
              className={`px-3 py-1 text-xs rounded-lg font-medium transition-all ${
                selectedCondition === tab.id
                  ? `${theme.accentBg} text-white font-semibold shadow-2xs`
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}

          {filteredInventory.length !== inventory.length && (
            <span className="text-xs text-slate-400 ml-auto">
              Menampilkan {filteredInventory.length} dari {inventory.length} item fasilitas
            </span>
          )}
        </div>
      </div>

      {/* Main Content: Table or Cards */}
      {filteredInventory.length === 0 ? (
        <div className={`p-12 text-center rounded-2xl border ${theme.cardBorder} ${theme.cardBg} shadow-2xs space-y-3`}>
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
            <Boxes className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">Tidak ada fasilitas yang cocok</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Tidak ditemukan fasilitas dengan kriteria filter yang Anda pilih. Coba sesuaikan kata kunci pencarian atau ubah filter kondisi.
          </p>
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedCondition('all');
              setSelectedCategory('all');
              setSelectedRoomFilter('all');
              setOnlyDueForCheck(false);
            }}
            className="px-4 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl transition-colors"
          >
            Reset Semua Filter
          </button>
        </div>
      ) : viewMode === 'table' ? (
        /* TABLE VIEW */
        <div className={`rounded-2xl border ${theme.cardBorder} ${theme.cardBg} shadow-2xs overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/80 text-slate-600 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-4 w-12 text-center">Unit</th>
                  <th className="py-3 px-4">Nama Fasilitas & Kode Aset</th>
                  <th className="py-3 px-4">Kategori & Merk</th>
                  <th className="py-3 px-4 text-center">Kondisi Fisik</th>
                  <th className="py-3 px-4">Pemeriksaan Terakhir</th>
                  <th className="py-3 px-4">Jadwal Cek Berikutnya</th>
                  <th className="py-3 px-4 text-right">Nilai Aset</th>
                  <th className="py-3 px-4 text-center w-36">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredInventory.map((item) => {
                  const room = rooms.find((r) => r.number === item.roomNumber);
                  const isDue = item.nextCheckDate && item.nextCheckDate <= todayStr;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/60 transition-colors group">
                      {/* Room Badge */}
                      <td className="py-3 px-4 text-center">
                        <span className="font-mono font-bold text-xs px-2 py-1 rounded-lg bg-slate-100 text-slate-800 border border-slate-200">
                          {item.roomNumber}
                        </span>
                        <span className="block text-[10px] text-slate-400 mt-0.5 font-medium">
                          {room ? room.type : ''}
                        </span>
                      </td>

                      {/* Name & Asset Code */}
                      <td className="py-3 px-4">
                        <div className="flex items-start gap-2.5">
                          <div className="p-2 rounded-xl bg-slate-100 mt-0.5 shrink-0">
                            {getCategoryIcon(item.category)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 leading-snug">{item.itemName}</p>
                            {item.reportedByTenant && (
                              <div className="mt-1 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-medium">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                                <span>Laporan {item.reportedByTenant.tenantName}:</span>
                                <span className="font-semibold italic max-w-xs truncate">"{item.reportedByTenant.description}"</span>
                              </div>
                            )}
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="font-mono text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 font-medium">
                                {item.assetCode}
                              </span>
                              {item.notes && !item.reportedByTenant && (
                                <span className="text-[11px] text-slate-400 max-w-xs truncate" title={item.notes}>
                                  · {item.notes}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Category & Brand */}
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-800">{item.brandModel || '-'}</p>
                        <p className="text-[10px] text-slate-400 capitalize">{item.category}</p>
                      </td>

                      {/* Condition Badge */}
                      <td className="py-3 px-4 text-center">
                        {getConditionBadge(item.condition)}
                      </td>

                      {/* Last Checked */}
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-800">
                          {item.lastCheckedDate ? formatTanggalIndo(item.lastCheckedDate) : '-'}
                        </p>
                        <p className="text-[10px] text-slate-400">Oleh {item.inspectorName}</p>
                      </td>

                      {/* Next Check */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`font-medium ${
                              isDue ? 'text-amber-700 font-bold' : 'text-slate-800'
                            }`}
                          >
                            {item.nextCheckDate ? formatTanggalIndo(item.nextCheckDate) : '-'}
                          </span>
                          {isDue && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.2 bg-amber-100 text-amber-800 rounded">
                              Jatuh Tempo
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Estimated Value */}
                      <td className="py-3 px-4 text-right font-mono font-medium text-slate-800">
                        {formatRupiah(item.estimatedValue || 0)}
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          {/* Quick Inspect Button */}
                          <button
                            onClick={() => setSelectedItemForInspect(item)}
                            className="p-1.5 text-emerald-700 hover:bg-emerald-50 border border-emerald-200 rounded-lg transition-colors"
                            title="Update Cepat Kondisi Fisik"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </button>

                          {/* Record Maintenance Button */}
                          <button
                            onClick={() => setSelectedItemForMaintenance(item)}
                            className="p-1.5 text-amber-700 hover:bg-amber-50 border border-amber-200 rounded-lg transition-colors"
                            title="Catat Servis / Perawatan"
                          >
                            <Wrench className="w-3.5 h-3.5" />
                          </button>

                          {/* View History Button */}
                          <button
                            onClick={() => setSelectedItemForHistory(item)}
                            className="p-1.5 text-slate-600 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors relative"
                            title="Riwayat Servis & Catatan Teknis"
                          >
                            <History className="w-3.5 h-3.5" />
                            {item.maintenanceHistory && item.maintenanceHistory.length > 0 && (
                              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-500" />
                            )}
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDeleteItem(item.id, item.itemName, item.roomNumber)}
                            className="p-1.5 text-red-600 hover:bg-red-50 border border-red-200 rounded-lg transition-colors opacity-70 hover:opacity-100"
                            title="Hapus Fasilitas"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* CARDS GRID VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredInventory.map((item) => {
            const room = rooms.find((r) => r.number === item.roomNumber);
            const isDue = item.nextCheckDate && item.nextCheckDate <= todayStr;

            return (
              <div
                key={item.id}
                className={`p-4 rounded-2xl border ${theme.cardBorder} ${theme.cardBg} shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-3`}
              >
                <div>
                  {/* Top Row: Room & Condition */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 border border-slate-200">
                        Kamar {item.roomNumber}
                      </span>
                      <span className="text-xs text-slate-400 font-medium">
                        {room ? room.type : ''}
                      </span>
                    </div>
                    {getConditionBadge(item.condition)}
                  </div>

                  {/* Title & Brand */}
                  <div className="flex items-start gap-2.5 mt-3">
                    <div className="p-2 rounded-xl bg-slate-100 shrink-0">
                      {getCategoryIcon(item.category)}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-900 leading-snug">{item.itemName}</h3>
                      <p className="text-xs text-slate-500">{item.brandModel || 'Spesifikasi Standar'}</p>
                      <span className="font-mono text-[10px] text-slate-400 mt-0.5 block">
                        {item.assetCode}
                      </span>
                    </div>
                  </div>

                  {/* Tenant Damage Report Callout */}
                  {item.reportedByTenant && (
                    <div className="mt-2.5 p-2.5 bg-amber-50 rounded-xl text-xs text-amber-900 border border-amber-200 space-y-1">
                      <div className="flex items-center justify-between text-[10px] font-bold text-amber-800">
                        <span className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-600 animate-pulse" />
                          Laporan {item.reportedByTenant.tenantName}
                        </span>
                        <span>{item.reportedByTenant.reportDate}</span>
                      </div>
                      <p className="italic text-[11px] leading-relaxed">
                        "{item.reportedByTenant.description}"
                      </p>
                    </div>
                  )}

                  {/* Notes if available */}
                  {item.notes && !item.reportedByTenant && (
                    <div className="mt-2.5 p-2 bg-slate-50 rounded-xl text-xs text-slate-600 border border-slate-100">
                      <p className="line-clamp-2 italic text-[11px] leading-relaxed">"{item.notes}"</p>
                    </div>
                  )}

                  {/* Inspection Info */}
                  <div className="mt-3 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Cek Terakhir:</span>
                      <span className="font-medium text-slate-700">
                        {item.lastCheckedDate ? formatTanggalIndo(item.lastCheckedDate) : '-'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-400 block">Jadwal Cek:</span>
                      <span className={`font-medium ${isDue ? 'text-amber-700 font-bold' : 'text-slate-700'}`}>
                        {item.nextCheckDate ? formatTanggalIndo(item.nextCheckDate) : '-'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Action Footer */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="font-mono font-bold text-xs text-slate-800">
                    {formatRupiah(item.estimatedValue || 0)}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => setSelectedItemForInspect(item)}
                      className="px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors flex items-center gap-1"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Cek</span>
                    </button>
                    <button
                      onClick={() => setSelectedItemForMaintenance(item)}
                      className="px-2.5 py-1 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors flex items-center gap-1"
                    >
                      <Wrench className="w-3 h-3" />
                      <span>Servis</span>
                    </button>
                    <button
                      onClick={() => setSelectedItemForHistory(item)}
                      className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
                      title="Lihat Riwayat Servis"
                    >
                      <History className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* History Modal Drawer */}
      {selectedItemForHistory && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-slate-900">Riwayat Servis & Perawatan</h3>
                <p className="text-xs text-slate-500">
                  Kamar {selectedItemForHistory.roomNumber} · {selectedItemForHistory.itemName}
                </p>
              </div>
              <button
                onClick={() => setSelectedItemForHistory(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                ✕
              </button>
            </div>

            <div className="py-4 space-y-3">
              {/* Asset Details */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs grid grid-cols-2 gap-2">
                <div>
                  <span className="text-slate-400 block text-[10px]">Kode Aset:</span>
                  <span className="font-mono font-bold text-slate-800">{selectedItemForHistory.assetCode}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Merk / Model:</span>
                  <span className="font-semibold text-slate-800">{selectedItemForHistory.brandModel || '-'}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Nilai Aset:</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {formatRupiah(selectedItemForHistory.estimatedValue || 0)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">Kondisi Terkini:</span>
                  <span className="font-semibold text-slate-800 uppercase">{selectedItemForHistory.condition}</span>
                </div>
              </div>

              <h4 className="text-xs font-bold text-slate-800 pt-2">Log Riwayat Perbaikan:</h4>

              {!selectedItemForHistory.maintenanceHistory || selectedItemForHistory.maintenanceHistory.length === 0 ? (
                <div className="text-center py-6 border border-dashed border-slate-200 rounded-xl">
                  <Wrench className="w-6 h-6 text-slate-300 mx-auto mb-1.5" />
                  <p className="text-xs text-slate-500">Belum ada catatan servis khusus untuk fasilitas ini.</p>
                  <button
                    onClick={() => {
                      const item = selectedItemForHistory;
                      setSelectedItemForHistory(null);
                      setSelectedItemForMaintenance(item);
                    }}
                    className="mt-2 px-3 py-1 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 rounded-lg"
                  >
                    + Catat Servis Sekarang
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {selectedItemForHistory.maintenanceHistory.map((log) => (
                    <div
                      key={log.id}
                      className="p-3 rounded-xl border border-slate-200 bg-white text-xs space-y-1.5 hover:border-slate-300 transition-colors"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{log.action}</span>
                        <span className="font-mono text-emerald-700 font-semibold">{formatRupiah(log.cost)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <span>📅 {formatTanggalIndo(log.date)}</span>
                        <span>·</span>
                        <span>👤 {log.performer}</span>
                        <span>·</span>
                        <span className="text-emerald-700 font-medium">Hasil: {log.conditionAfter.toUpperCase()}</span>
                      </div>
                      {log.notes && (
                        <p className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg italic">
                          "{log.notes}"
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-end">
              <button
                onClick={() => setSelectedItemForHistory(null)}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <AddInventoryModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />

      <MaintenanceModal
        item={selectedItemForMaintenance}
        isOpen={!!selectedItemForMaintenance}
        onClose={() => setSelectedItemForMaintenance(null)}
      />

      <QuickInspectModal
        item={selectedItemForInspect}
        isOpen={!!selectedItemForInspect}
        onClose={() => setSelectedItemForInspect(null)}
      />
    </div>
  );
};

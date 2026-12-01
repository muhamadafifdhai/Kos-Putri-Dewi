import React, { useState } from 'react';
import { useKost } from '../context/KostContext';
import { Room, RoomStatus } from '../types/kost';
import { formatRupiah } from '../utils/security';
import { THEME_PRESETS } from '../utils/themeStyles';
import { HERO_IMAGE } from '../data/initialData';
import { DashboardNotificationCenter } from './DashboardNotificationCenter';
import {
  BedDouble,
  DoorOpen,
  DollarSign,
  AlertTriangle,
  Send,
  Sparkles,
  Server,
  Layers,
  ChevronRight,
  Filter,
  Boxes,
  MapPin,
  Camera,
  Upload,
  RotateCcw,
  Car,
  Utensils,
  Armchair,
  CheckCircle2,
  ShieldCheck,
  Heart,
  QrCode,
} from 'lucide-react';
import { LiveClock } from './LiveClock';

interface DashboardViewProps {
  onSelectRoom: (room: Room) => void;
  onOpenAddTenant?: () => void;
  onGoToPayments: () => void;
  onGoToTenants: () => void;
  onGoToInventory?: () => void;
  onOpenQrisManager?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  onSelectRoom,
  onOpenAddTenant,
  onGoToPayments,
  onGoToTenants,
  onGoToInventory,
  onOpenQrisManager,
}) => {
  const { rooms, tenants, payments, inventory, config, themeTemplate, updateKostConfig, currentUser } = useKost();
  const theme = THEME_PRESETS[themeTemplate];

  const [selectedFloor, setSelectedFloor] = useState<number | 'all'>('all');
  const [selectedStatus, setSelectedStatus] = useState<RoomStatus | 'all'>('all');

  // Real-time connected hero image from config or custom storage
  const heroImageSrc = config.heroImageUrl || localStorage.getItem('kost_custom_hero_image') || HERO_IMAGE;
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [isUrlModalOpen, setIsUrlModalOpen] = useState(false);
  const [urlInput, setUrlInput] = useState('');

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          updateKostConfig({ heroImageUrl: result });
          try {
            localStorage.setItem('kost_custom_hero_image', result);
          } catch {
            // silent catch if storage quota is tight
          }
          setFeedbackMessage('Foto tampak depan berhasil diganti & langsung terkoneksi ke Landing Page!');
          setTimeout(() => setFeedbackMessage(null), 4500);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleApplyUrl = () => {
    if (!urlInput.trim()) return;
    updateKostConfig({ heroImageUrl: urlInput.trim() });
    try {
      localStorage.setItem('kost_custom_hero_image', urlInput.trim());
    } catch {}
    setUrlInput('');
    setIsUrlModalOpen(false);
    setFeedbackMessage('Foto URL berhasil diterapkan & langsung terkoneksi ke Landing Page!');
    setTimeout(() => setFeedbackMessage(null), 4500);
  };

  const handleResetImage = () => {
    updateKostConfig({ heroImageUrl: HERO_IMAGE });
    localStorage.removeItem('kost_custom_hero_image');
    setFeedbackMessage('Foto tampak depan dikembalikan ke foto asli bawaan.');
    setTimeout(() => setFeedbackMessage(null), 3000);
  };

  // KPI Calculations
  const totalRooms = rooms.length;
  const occupiedRooms = rooms.filter((r) => r.status === 'occupied').length;
  const availableRooms = rooms.filter((r) => r.status === 'available').length;
  const maintenanceRooms = rooms.filter((r) => r.status === 'maintenance').length;
  const reservedRooms = rooms.filter((r) => r.status === 'reserved').length;
  const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

  // Monthly financials for September 2026
  const septPayments = payments.filter((p) => p.monthPeriod === 'September 2026');
  const totalRevenueCollected = septPayments
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + p.totalAmount, 0);

  const pendingPayments = septPayments.filter((p) => p.status === 'pending');
  const overduePayments = septPayments.filter((p) => p.status === 'overdue');
  const totalOutstanding = [...pendingPayments, ...overduePayments].reduce(
    (sum, p) => sum + p.totalAmount,
    0
  );

  // Filtered rooms
  const filteredRooms = rooms.filter((room) => {
    const matchFloor = selectedFloor === 'all' || room.floor === selectedFloor;
    const matchStatus = selectedStatus === 'all' || room.status === selectedStatus;
    return matchFloor && matchStatus;
  });

  const getStatusBadge = (status: RoomStatus) => {
    switch (status) {
      case 'available':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Tersedia
          </span>
        );
      case 'occupied':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
            Terisi
          </span>
        );
      case 'maintenance':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
            Perbaikan
          </span>
        );
      case 'reserved':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 bg-purple-50 px-2 py-0.5 rounded-md border border-purple-200">
            <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
            Booking
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={`relative rounded-2xl overflow-hidden border ${theme.cardBorder} ${theme.cardBg} shadow-xs`}>
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 p-6 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                  <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                  Kost Khusus Putri
                </span>
                <span className="text-slate-300">·</span>
                <span className="text-xs text-slate-500">{config.address}</span>
                <span className="text-slate-300">·</span>
                <LiveClock badgeMode showSeconds />
              </div>
              <h1 className={`text-2xl font-bold tracking-tight ${theme.textPrimary} mb-1.5`}>
                {config.name}
              </h1>
              <p className={`text-xs ${theme.textMuted} leading-relaxed max-w-xl`}>
                Monitoring kamar, data penghuni, dan pencatatan tagihan sewa.
              </p>
            </div>

            {/* Quick action buttons */}
            <div className="flex flex-wrap items-center gap-2 mt-4 pt-4 border-t border-slate-100">
              <button
                onClick={onGoToTenants}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl ${theme.accentBg} ${theme.accentHover} text-white shadow-xs transition-all flex items-center gap-1.5`}
              >
                <span>Data Penghuni</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onGoToPayments}
                className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5"
              >
                <span>Tagihan Sewa</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              {onGoToInventory && (
                <button
                  onClick={onGoToInventory}
                  className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors flex items-center gap-1.5"
                >
                  <Boxes className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Fasilitas ({inventory.length})</span>
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[160px] lg:min-h-full bg-slate-900 overflow-hidden">
            <img
              src={heroImageSrc}
              alt={config.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />

            {/* Admin Photo Edit */}
            {currentUser?.role === 'admin' && (
              <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
                <label className="bg-white/95 hover:bg-white text-slate-800 text-[11px] font-bold px-2.5 py-1 rounded-lg shadow-md border border-slate-200 cursor-pointer flex items-center gap-1">
                  <Camera className="w-3 h-3 text-slate-700" />
                  <span>Foto</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageFileChange}
                    className="hidden"
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Okupansi */}
        <div className={`p-4 rounded-xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs`}>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Tingkat Okupansi</span>
            <BedDouble className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-bold font-mono tabular-nums ${theme.textPrimary}`}>
              {occupancyRate}%
            </span>
            <span className="text-xs text-slate-500">
              ({occupiedRooms}/{totalRooms} kamar)
            </span>
          </div>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
            <div
              className="bg-emerald-600 h-full rounded-full transition-all duration-500"
              style={{ width: `${occupancyRate}%` }}
            />
          </div>
        </div>

        {/* Kamar Kosong */}
        <div className={`p-4 rounded-xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs`}>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Kamar Kosong</span>
            <DoorOpen className="w-4 h-4 text-blue-600" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`text-2xl font-bold font-mono tabular-nums ${theme.textPrimary}`}>
              {availableRooms}
            </span>
            <span className="text-xs text-slate-500">siap huni</span>
          </div>
          <div className="flex items-center gap-2 mt-2 text-[11px] text-slate-500">
            <span>{maintenanceRooms} servis</span>
            <span>·</span>
            <span>{reservedRooms} booking</span>
          </div>
        </div>

        {/* Pemasukan Terkumpul */}
        <div className={`p-4 rounded-xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs`}>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Sewa Terkumpul</span>
            <DollarSign className="w-4 h-4 text-emerald-600" />
          </div>
          <div className={`text-xl sm:text-2xl font-bold font-mono tabular-nums text-emerald-700 truncate`}>
            {formatRupiah(totalRevenueCollected)}
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {septPayments.filter((p) => p.status === 'paid').length} transaksi lunas
          </p>
        </div>

        {/* Sisa Tagihan */}
        <div className={`p-4 rounded-xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs`}>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
            <span>Sisa Tagihan</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className={`text-xl sm:text-2xl font-bold font-mono tabular-nums text-amber-700 truncate`}>
            {formatRupiah(totalOutstanding)}
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {overduePayments.length} telat · {pendingPayments.length} menunggu
          </p>
        </div>
      </div>

      {/* Notification Center */}
      <DashboardNotificationCenter
        onSelectRoom={onSelectRoom}
        onGoToPayments={onGoToPayments}
        onGoToTenants={onGoToTenants}
      />

      {/* Real-time Room Availability Section */}
      <div className={`p-5 rounded-2xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs space-y-4`}>
        {/* Filter Controls Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className={`text-base font-bold ${theme.textPrimary} flex items-center gap-2`}>
              <Layers className="w-4 h-4 text-emerald-600" />
              Monitoring Ketersediaan Kamar Real-Time
            </h2>
            <p className="text-xs text-slate-500">
              Klik pada kotak kamar untuk melihat detail penghuni, mengubah status, atau check-in instan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Floor Selector Buttons */}
            <div className="flex items-center p-1 bg-slate-100 rounded-lg text-xs font-medium">
              <button
                onClick={() => setSelectedFloor('all')}
                className={`px-2.5 py-1 rounded-md transition-all ${
                  selectedFloor === 'all'
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Semua ({totalRooms} Kamar)
              </button>
              <button
                onClick={() => setSelectedFloor(1)}
                className={`px-2.5 py-1 rounded-md transition-all ${
                  selectedFloor === 1
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lantai 1 (5 Kamar · Rp 1 Jt · 10x6m)
              </button>
              <button
                onClick={() => setSelectedFloor(2)}
                className={`px-2.5 py-1 rounded-md transition-all ${
                  selectedFloor === 2
                    ? 'bg-white text-slate-900 shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Lantai 2 (5 Kamar · Rp 1,5 Jt · 15x10m · KM Dalam)
              </button>
            </div>

            {/* Status Quick Filter */}
            <div className="flex items-center gap-1">
              {(['all', 'available', 'occupied', 'maintenance', 'reserved'] as (RoomStatus | 'all')[]).map(
                (st) => {
                  const isSelected = selectedStatus === st;
                  const labelMap: Record<string, string> = {
                    all: 'Semua Status',
                    available: 'Tersedia',
                    occupied: 'Terisi',
                    maintenance: 'Perbaikan',
                    reserved: 'Booking',
                  };
                  return (
                    <button
                      key={st}
                      onClick={() => setSelectedStatus(st)}
                      className={`px-2 py-1 text-xs rounded-md transition-colors ${
                        isSelected
                          ? `${theme.accentBg} text-white font-medium`
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {labelMap[st]}
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </div>

        {/* Room Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {filteredRooms.map((room) => {
            const isOccupied = room.status === 'occupied';
            const occupant = isOccupied && room.currentTenantId
              ? tenants.find((t) => t.id === room.currentTenantId)
              : null;

            return (
              <div
                key={room.id}
                onClick={() => onSelectRoom(room)}
                className={`group cursor-pointer rounded-xl border p-4 transition-all duration-150 hover:shadow-md hover:border-slate-300 relative ${
                  room.status === 'available'
                    ? 'bg-white border-emerald-200/80 hover:border-emerald-300'
                    : room.status === 'occupied'
                    ? 'bg-white border-slate-200 hover:border-blue-300'
                    : room.status === 'maintenance'
                    ? 'bg-amber-50/40 border-amber-200'
                    : 'bg-purple-50/40 border-purple-200'
                }`}
              >
                {/* Room Header: Number & Status */}
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold font-mono text-slate-900 group-hover:text-emerald-700 transition-colors">
                      {room.number}
                    </span>
                    <span className="text-[10px] text-slate-500 font-medium px-1.5 py-0.5 rounded bg-slate-100">
                      Lt.{room.floor} · {room.type}
                    </span>
                  </div>
                  {getStatusBadge(room.status)}
                </div>

                {/* Price & Size */}
                <div className="text-xs text-slate-600 mb-2 flex items-center justify-between font-mono">
                  <span className="font-bold text-slate-900 tabular-nums">
                    {formatRupiah(room.priceMonthly)}
                  </span>
                  <span className="text-[11px] text-slate-500 font-semibold bg-slate-100 px-1.5 py-0.5 rounded">
                    {room.size}
                  </span>
                </div>

                {/* Facilities Badges */}
                <div className="flex flex-wrap gap-1 mb-2.5">
                  {room.facilities.slice(0, 3).map((f, idx) => (
                    <span
                      key={idx}
                      className="text-[10px] px-1.5 py-0.5 rounded bg-slate-50 text-slate-600 border border-slate-200/60"
                    >
                      {f}
                    </span>
                  ))}
                  {room.facilities.length > 3 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200/60 font-semibold">
                      +{room.facilities.length - 3}
                    </span>
                  )}
                </div>

                {/* Occupant or Available CTA */}
                <div className="pt-2.5 border-t border-slate-100 text-xs">
                  {isOccupied && occupant ? (
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-800 text-[11px] font-bold flex items-center justify-center shrink-0">
                        {occupant.fullName.charAt(0)}
                      </div>
                      <div className="truncate">
                        <p className="font-semibold text-slate-800 truncate text-xs">
                          {occupant.fullName}
                        </p>
                        <p className="text-[10px] text-slate-500 truncate">
                          Jatuh tempo: Tgl {occupant.dueDay}
                        </p>
                      </div>
                    </div>
                  ) : room.status === 'available' ? (
                    <div className="flex items-center justify-between text-emerald-700 font-semibold text-[11px]">
                      <span>Siap dihuni</span>
                      <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">
                        Check-in &rarr;
                      </span>
                    </div>
                  ) : room.status === 'maintenance' ? (
                    <p className="text-[11px] text-amber-700 font-medium line-clamp-1">
                      {room.notes || 'Sedang renovasi'}
                    </p>
                  ) : (
                    <p className="text-[11px] text-purple-700 font-medium line-clamp-1">
                      {room.notes || 'Sudah dibooking'}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {filteredRooms.length === 0 && (
          <div className="text-center py-10">
            <Filter className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">Tidak ada kamar yang cocok dengan filter</p>
            <p className="text-xs text-slate-500 mt-1">Coba ubah filter lantai atau status kamar.</p>
          </div>
        )}
      </div>

      {/* Quick Access Info Bar */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Aturan & Kebijakan Kost */}
        <div className={`p-5 rounded-2xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs`}>
          <h3 className={`text-sm font-bold ${theme.textPrimary} mb-2`}>
            Tata Tertib & Kebijakan Kost
          </h3>
          <ul className="space-y-1.5 text-xs text-slate-600">
            {config.rules.map((rule, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-emerald-600 font-bold">•</span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Info Rekening Pembayaran */}
        <div className={`p-5 rounded-2xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs flex flex-col justify-between`}>
          <div>
            <h3 className={`text-sm font-bold ${theme.textPrimary} mb-2`}>
              Rekening Resmi Penerimaan Sewa
            </h3>
            <p className="text-xs text-slate-500 mb-3">
              Informasi rekening ini tercantum secara otomatis pada kwitansi digital dan pesan pengingat WhatsApp ke penghuni.
            </p>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
              <p className="font-semibold text-slate-800">{config.bankAccount.bankName}</p>
              <p className="font-mono text-sm font-bold text-slate-900 tracking-wider">
                {config.bankAccount.accountNumber}
              </p>
              <p className="text-slate-600 text-xs">a.n. {config.bankAccount.accountHolder}</p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span className="text-slate-400 font-medium">Rekening Resmi Kost</span>
            <button
              onClick={onGoToTenants}
              className="text-emerald-700 font-semibold hover:underline"
            >
              Lihat Semua Penghuni &rarr;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

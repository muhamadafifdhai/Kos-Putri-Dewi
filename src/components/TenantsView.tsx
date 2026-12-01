import React, { useState, useMemo } from 'react';
import { useKost } from '../context/KostContext';
import { Tenant, PaymentStatus, Payment } from '../types/kost';
import { formatRupiah, maskNik, decryptSensitiveData, formatTanggalIndo } from '../utils/security';
import { THEME_PRESETS } from '../utils/themeStyles';
import { exportTenantsListPdf } from '../utils/pdfGenerator';
import { TenantCheckInModal } from './TenantCheckInModal';
import {
  Search,
  UserPlus,
  Lock,
  Unlock,
  MessageSquare,
  LogOut,
  Phone,
  ShieldCheck,
  User,
  AlertCircle,
  Building2,
  Calendar,
  FileDown,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Filter,
  RotateCcw,
  X,
  Layers,
  ChevronDown,
} from 'lucide-react';

interface TenantsViewProps {
  onOpenAddTenant?: () => void;
  onSelectTenant: (tenant: Tenant) => void;
}

export const TenantsView: React.FC<TenantsViewProps> = ({ onOpenAddTenant, onSelectTenant }) => {
  const { tenants, rooms, payments, checkoutTenant, currentUser, themeTemplate, config } = useKost();
  const theme = THEME_PRESETS[themeTemplate];

  // Search and Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [filterActive, setFilterActive] = useState<boolean | 'all'>(true);
  const [filterPaymentStatus, setFilterPaymentStatus] = useState<PaymentStatus | 'all'>('all');
  const [filterRoom, setFilterRoom] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>('September 2026');
  const [showEncryptedNik, setShowEncryptedNik] = useState(false);
  const [selectedTenantForCheckout, setSelectedTenantForCheckout] = useState<Tenant | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [checkInSuccessBanner, setCheckInSuccessBanner] = useState<string | null>(null);

  // Available months from payments
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    payments.forEach((p) => set.add(p.monthPeriod));
    const list = Array.from(set);
    const monthOrder: Record<string, number> = {
      Januari: 1,
      Februari: 2,
      Maret: 3,
      April: 4,
      Mei: 5,
      Juni: 6,
      Juli: 7,
      Agustus: 8,
      September: 9,
      Oktober: 10,
      November: 11,
      Desember: 12,
    };
    return list.sort((a, b) => {
      const [mA, yA] = a.split(' ');
      const [mB, yB] = b.split(' ');
      const yearDiff = parseInt(yB || '0', 10) - parseInt(yA || '0', 10);
      if (yearDiff !== 0) return yearDiff;
      return (monthOrder[mB] || 0) - (monthOrder[mA] || 0);
    });
  }, [payments]);

  // Available floors from rooms
  const floors = useMemo(() => {
    const set = new Set<number>();
    rooms.forEach((r) => set.add(r.floor));
    return Array.from(set).sort((a, b) => a - b);
  }, [rooms]);

  // Helper to get tenant's payment for the active/selected month
  const getTenantPayment = (tenantId: string, month: string = selectedMonth): Payment | null => {
    if (month !== 'all') {
      const p = payments.find((item) => item.tenantId === tenantId && item.monthPeriod === month);
      if (p) return p;
    }
    // Fallback: newest payment record for this tenant
    const tenantPayments = payments
      .filter((item) => item.tenantId === tenantId)
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate));
    return tenantPayments[0] || null;
  };

  // Map each tenant with their payment record & status for quick filtering
  const tenantsWithData = useMemo(() => {
    return tenants.map((tenant) => {
      const payment = getTenantPayment(tenant.id, selectedMonth);
      const paymentStatus: PaymentStatus | 'none' = payment ? payment.status : 'none';
      const room = rooms.find((r) => r.id === tenant.roomId);
      return {
        tenant,
        room,
        payment,
        paymentStatus,
      };
    });
  }, [tenants, rooms, payments, selectedMonth]);

  // Overall statistics for active tenants
  const paymentStats = useMemo(() => {
    const activeList = tenantsWithData.filter((item) => item.tenant.isActive);
    const paid = activeList.filter((item) => item.paymentStatus === 'paid').length;
    const pending = activeList.filter((item) => item.paymentStatus === 'pending').length;
    const overdue = activeList.filter((item) => item.paymentStatus === 'overdue').length;
    return {
      total: activeList.length,
      paid,
      pending,
      overdue,
    };
  }, [tenantsWithData]);

  // Filtered tenants based on search query and all filter criteria
  const filteredTenantItems = useMemo(() => {
    return tenantsWithData.filter(({ tenant, room, payment, paymentStatus }) => {
      // 1. Match Active Status
      if (filterActive !== 'all' && tenant.isActive !== filterActive) {
        return false;
      }

      // 2. Match Room / Floor Filter
      if (filterRoom !== 'all') {
        if (filterRoom.startsWith('floor-')) {
          const targetFloor = parseInt(filterRoom.replace('floor-', ''), 10);
          if (room?.floor !== targetFloor) return false;
        } else if (tenant.roomNumber !== filterRoom) {
          return false;
        }
      }

      // 3. Match Payment Status Filter
      if (filterPaymentStatus !== 'all') {
        if (paymentStatus !== filterPaymentStatus) {
          return false;
        }
      }

      // 4. Match Search Query (Name, Room Number, or Payment Status keyword)
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();

        // Payment status keyword matching
        let matchPaymentStatusKeyword = false;
        if (
          ('lunas'.includes(q) || 'paid'.includes(q) || 'sudah bayar'.includes(q)) &&
          paymentStatus === 'paid'
        ) {
          matchPaymentStatusKeyword = true;
        } else if (
          ('belum'.includes(q) ||
            'pending'.includes(q) ||
            'menunggu'.includes(q) ||
            'belum lunas'.includes(q) ||
            'belum bayar'.includes(q)) &&
          paymentStatus === 'pending'
        ) {
          matchPaymentStatusKeyword = true;
        } else if (
          ('tunggak'.includes(q) ||
            'tertunggak'.includes(q) ||
            'overdue'.includes(q) ||
            'telat'.includes(q) ||
            'terlambat'.includes(q)) &&
          paymentStatus === 'overdue'
        ) {
          matchPaymentStatusKeyword = true;
        }

        const matchName = tenant.fullName.toLowerCase().includes(q);
        const matchRoom =
          tenant.roomNumber.toLowerCase().includes(q) ||
          `kamar ${tenant.roomNumber}`.toLowerCase().includes(q) ||
          `kmr ${tenant.roomNumber}`.toLowerCase().includes(q);
        const matchPhone = tenant.phone.includes(q);
        const matchOccupation = tenant.occupation.toLowerCase().includes(q);
        const matchInstitution = tenant.institution.toLowerCase().includes(q);
        const matchNik = tenant.nik.includes(q);
        const matchEmergency = tenant.emergencyContactName.toLowerCase().includes(q);

        if (
          !matchName &&
          !matchRoom &&
          !matchPaymentStatusKeyword &&
          !matchPhone &&
          !matchOccupation &&
          !matchInstitution &&
          !matchNik &&
          !matchEmergency
        ) {
          return false;
        }
      }

      return true;
    });
  }, [tenantsWithData, filterActive, filterRoom, filterPaymentStatus, searchQuery]);

  const filteredTenants = useMemo(() => {
    return filteredTenantItems.map((item) => item.tenant);
  }, [filteredTenantItems]);

  const isFilterActive =
    searchQuery.trim() !== '' ||
    filterPaymentStatus !== 'all' ||
    filterRoom !== 'all' ||
    filterActive !== true ||
    selectedMonth !== 'September 2026';

  const resetFilters = () => {
    setSearchQuery('');
    setFilterPaymentStatus('all');
    setFilterRoom('all');
    setFilterActive(true);
    setSelectedMonth('September 2026');
  };

  const handleCheckoutConfirm = () => {
    if (!selectedTenantForCheckout) return;
    checkoutTenant(selectedTenantForCheckout.id);
    setSelectedTenantForCheckout(null);
  };

  const handleExportTenantsPdf = () => {
    exportTenantsListPdf({
      config,
      tenants: filteredTenants,
      rooms,
      includeDecryptedNik: showEncryptedNik,
      generatedBy: currentUser ? `${currentUser.name} (${currentUser.role.toUpperCase()})` : 'Administrator KostPro',
    });
  };

  const getWaLink = (
    phone: string,
    name: string,
    roomNo: string,
    status: PaymentStatus | 'none',
    payment: Payment | null
  ) => {
    let clean = phone.replace(/\D/g, '');
    if (clean.startsWith('0')) {
      clean = '62' + clean.slice(1);
    }

    let text = `Halo Kak ${name} (Kamar ${roomNo} Kost ${config.name}), salam hangat dari pengelola kost.`;

    if (status === 'overdue' && payment) {
      text = `Halo Kak ${name} (Kamar ${roomNo}), kami informasikan bahwa tagihan sewa kost periode *${payment.monthPeriod}* sebesar *${formatRupiah(
        payment.totalAmount
      )}* telah jatuh tempo pada ${payment.dueDate}. Mohon dapat segera melakukan pembayaran via transfer ke rekening pengelola dan konfirmasi bukti transfernya. Terima kasih. 🙏`;
    } else if (status === 'pending' && payment) {
      text = `Halo Kak ${name} (Kamar ${roomNo}), pengingat ramah tagihan sewa kost periode *${payment.monthPeriod}* sebesar *${formatRupiah(
        payment.totalAmount
      )}* jatuh tempo pada ${payment.dueDate}. Terima kasih. 🙏`;
    } else if (status === 'paid' && payment) {
      text = `Halo Kak ${name} (Kamar ${roomNo}), terima kasih atas pembayaran sewa kost periode *${payment.monthPeriod}* sebesar *${formatRupiah(
        payment.totalAmount
      )}* yang telah lunas tercatat. Kuitansi resmi dapat dicek di sistem. Semoga nyaman selalu! 🏡`;
    }

    return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="space-y-5">
      {/* Top Header & Action Buttons */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className={`text-xl font-bold ${theme.textPrimary} flex items-center gap-2`}>
            <User className="w-5 h-5 text-emerald-600" />
            Data Penghuni
          </h1>
          <p className="text-xs text-slate-500">
            {tenants.filter((t) => t.isActive).length} penghuni aktif terdaftar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Export Tenants PDF Button */}
          <button
            onClick={handleExportTenantsPdf}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
          >
            <FileDown className="w-3.5 h-3.5 text-slate-600" />
            <span>Unduh PDF</span>
          </button>

          {/* Security Toggle: Masking vs Decrypted NIK */}
          <button
            onClick={() => setShowEncryptedNik(!showEncryptedNik)}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              showEncryptedNik
                ? 'border-amber-400 bg-amber-50 text-amber-900 shadow-2xs'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {showEncryptedNik ? (
              <>
                <Unlock className="w-3.5 h-3.5 text-amber-600" />
                <span>NIK Lengkap</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-emerald-600" />
                <span>Lihat NIK</span>
              </>
            )}
          </button>

          {/* Tambah / Daftarkan Penghuni Baru Button */}
          <button
            onClick={() => {
              if (onOpenAddTenant) onOpenAddTenant();
              else setIsAddModalOpen(true);
            }}
            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer active:scale-95"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>+ Penghuni Baru</span>
          </button>
        </div>
      </div>

      {/* Success Notification Banner */}
      {checkInSuccessBanner && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-semibold flex items-center justify-between shadow-xs animate-in fade-in-50">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{checkInSuccessBanner}</span>
          </div>
          <button
            onClick={() => setCheckInSuccessBanner(null)}
            className="text-emerald-700 hover:text-emerald-900 font-bold p-1 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Security Banner if Unmasked */}
      {showEncryptedNik && (
        <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
          <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold">
              Mode Dekripsi Kriptografi NIK (Akses Otorisasi Role: {currentUser.role.toUpperCase()})
            </p>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              Data NIK di bawah ini didekripsi dari ciphertext AES-256-GCM menggunakan Master Key di memori. Dalam database PostgreSQL port 5432, nilai asli tersimpan dalam bentuk terenkripsi biner untuk mencegah kebocoran data (OWASP Data Privacy compliance).
            </p>
          </div>
        </div>
      )}

      {/* Interactive Quick-Filter KPI Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* All Active */}
        <button
          onClick={() => {
            setFilterActive(true);
            setFilterPaymentStatus('all');
          }}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
            filterActive === true && filterPaymentStatus === 'all'
              ? 'border-slate-800 bg-slate-900 text-white shadow-sm ring-2 ring-slate-900/20'
              : 'border-slate-200 bg-white hover:border-slate-300 text-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium opacity-80 uppercase tracking-wider">
              Penghuni Aktif
            </span>
            <User className={`w-4 h-4 ${filterActive === true && filterPaymentStatus === 'all' ? 'text-slate-300' : 'text-slate-400'}`} />
          </div>
          <p className="text-xl font-bold mt-1 tabular-nums">{paymentStats.total}</p>
          <p className={`text-[10px] mt-0.5 ${filterActive === true && filterPaymentStatus === 'all' ? 'text-slate-300' : 'text-slate-500'}`}>
            Kamar terisi saat ini
          </p>
        </button>

        {/* Paid (Lunas) */}
        <button
          onClick={() => {
            setFilterActive(true);
            setFilterPaymentStatus('paid');
          }}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
            filterPaymentStatus === 'paid'
              ? 'border-emerald-600 bg-emerald-600 text-white shadow-sm ring-2 ring-emerald-500/30'
              : 'border-emerald-200 bg-emerald-50/70 hover:bg-emerald-100/60 text-emerald-950'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold opacity-90 uppercase tracking-wider">
              Lunas ({selectedMonth === 'all' ? 'Semua' : selectedMonth.split(' ')[0]})
            </span>
            <CheckCircle2 className={`w-4 h-4 ${filterPaymentStatus === 'paid' ? 'text-white' : 'text-emerald-600'}`} />
          </div>
          <p className="text-xl font-bold mt-1 tabular-nums">{paymentStats.paid}</p>
          <p className={`text-[10px] mt-0.5 ${filterPaymentStatus === 'paid' ? 'text-emerald-100' : 'text-emerald-700'}`}>
            Tagihan terbayar lunas
          </p>
        </button>

        {/* Pending (Belum Lunas) */}
        <button
          onClick={() => {
            setFilterActive(true);
            setFilterPaymentStatus('pending');
          }}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
            filterPaymentStatus === 'pending'
              ? 'border-amber-600 bg-amber-500 text-white shadow-sm ring-2 ring-amber-500/30'
              : 'border-amber-200 bg-amber-50/70 hover:bg-amber-100/60 text-amber-950'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold opacity-90 uppercase tracking-wider">
              Belum Lunas
            </span>
            <Clock className={`w-4 h-4 ${filterPaymentStatus === 'pending' ? 'text-white' : 'text-amber-600'}`} />
          </div>
          <p className="text-xl font-bold mt-1 tabular-nums">{paymentStats.pending}</p>
          <p className={`text-[10px] mt-0.5 ${filterPaymentStatus === 'pending' ? 'text-amber-100' : 'text-amber-700'}`}>
            Menunggu jatuh tempo
          </p>
        </button>

        {/* Overdue (Tertunggak) */}
        <button
          onClick={() => {
            setFilterActive(true);
            setFilterPaymentStatus('overdue');
          }}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
            filterPaymentStatus === 'overdue'
              ? 'border-red-600 bg-red-600 text-white shadow-sm ring-2 ring-red-500/30'
              : 'border-red-200 bg-red-50/70 hover:bg-red-100/60 text-red-950'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold opacity-90 uppercase tracking-wider">
              Tertunggak
            </span>
            <AlertTriangle className={`w-4 h-4 ${filterPaymentStatus === 'overdue' ? 'text-white' : 'text-red-600'}`} />
          </div>
          <p className="text-xl font-bold mt-1 tabular-nums">{paymentStats.overdue}</p>
          <p className={`text-[10px] mt-0.5 ${filterPaymentStatus === 'overdue' ? 'text-red-100' : 'text-red-700'}`}>
            Perlu pengingat tagihan
          </p>
        </button>
      </div>

      {/* Comprehensive Search and Filter Bar */}
      <div className={`p-4 rounded-xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs space-y-3`}>
        {/* Row 1: Search Input & Period Selector */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
          {/* Main Search Input */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              placeholder="Cari nama penghuni, nomor kamar (e.g. 101), atau status (lunas, pending, tertunggak)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 bg-slate-50/70 text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all placeholder:text-slate-400"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 rounded-full hover:bg-slate-200 transition-colors"
                title="Hapus pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Dropdowns */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Filter by Payment Status Dropdown */}
            <div className="relative min-w-[155px]">
              <select
                value={filterPaymentStatus}
                onChange={(e) => setFilterPaymentStatus(e.target.value as PaymentStatus | 'all')}
                className="w-full text-xs py-2.5 pl-3 pr-8 rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all appearance-none cursor-pointer"
              >
                <option value="all">Semua Status Bayar</option>
                <option value="paid">✓ Lunas (Paid)</option>
                <option value="pending">⏳ Belum Lunas (Pending)</option>
                <option value="overdue">⚠️ Tertunggak (Overdue)</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Filter by Room / Floor Dropdown */}
            <div className="relative min-w-[145px]">
              <select
                value={filterRoom}
                onChange={(e) => setFilterRoom(e.target.value)}
                className="w-full text-xs py-2.5 pl-3 pr-8 rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all appearance-none cursor-pointer"
              >
                <option value="all">Semua Kamar</option>
                <optgroup label="Berdasarkan Lantai">
                  {floors.map((floor) => (
                    <option key={`floor-${floor}`} value={`floor-${floor}`}>
                      Lantai {floor}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Unit Kamar Terisi">
                  {rooms
                    .filter((r) => r.currentTenantId)
                    .sort((a, b) => a.number.localeCompare(b.number))
                    .map((r) => (
                      <option key={r.id} value={r.number}>
                        Kamar {r.number} ({r.type})
                      </option>
                    ))}
                </optgroup>
              </select>
              <Building2 className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            {/* Billing Period Selector */}
            <div className="relative min-w-[150px]">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full text-xs py-2.5 pl-3 pr-8 rounded-xl border border-slate-200 bg-white font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all appearance-none cursor-pointer"
                title="Pilih periode tagihan untuk verifikasi status pembayaran"
              >
                <optgroup label="Periode Tagihan">
                  {availableMonths.map((month) => (
                    <option key={month} value={month}>
                      {month}
                    </option>
                  ))}
                </optgroup>
                <option value="all">Semua Periode</option>
              </select>
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Row 2: Occupancy Status Tabs & Reset Button */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
          {/* Tenant Status Tabs (Aktif / Alumni / Semua) */}
          <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl">
            <button
              onClick={() => setFilterActive(true)}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                filterActive === true
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Aktif Menghuni ({tenants.filter((t) => t.isActive).length})
            </button>
            <button
              onClick={() => setFilterActive(false)}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                filterActive === false
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Riwayat Alumni ({tenants.filter((t) => !t.isActive).length})
            </button>
            <button
              onClick={() => setFilterActive('all')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                filterActive === 'all'
                  ? 'bg-white text-slate-900 shadow-xs font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua ({tenants.length})
            </button>
          </div>

          {/* Filter Status Summary & Reset Action */}
          <div className="flex items-center gap-2.5">
            <span className="text-slate-500 text-xs">
              Menampilkan <strong className="text-slate-800 font-semibold">{filteredTenantItems.length}</strong> dari{' '}
              {tenants.length} penghuni
            </span>

            {isFilterActive && (
              <button
                onClick={resetFilters}
                className="px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg flex items-center gap-1 transition-colors cursor-pointer border border-emerald-200"
                title="Kembalikan semua filter ke awal"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Filter</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Tenants Table */}
      <div className={`rounded-xl border ${theme.cardBorder} ${theme.cardBg} overflow-hidden shadow-xs`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-500 font-semibold uppercase text-[11px] tracking-wider">
                <th className="py-3 px-4">Penghuni & Kamar</th>
                <th className="py-3 px-4">Status Pembayaran ({selectedMonth === 'all' ? 'Terbaru' : selectedMonth.split(' ')[0]})</th>
                <th className="py-3 px-4">NIK KTP (Proteksi AES)</th>
                <th className="py-3 px-4">Kontak & Darurat</th>
                <th className="py-3 px-4">Mulai Masuk & Jatuh Tempo</th>
                <th className="py-3 px-4 text-right">Tarif Sewa</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredTenantItems.map(({ tenant, room, payment, paymentStatus }) => {
                const isMasked = !showEncryptedNik;
                const displayedNik = isMasked
                  ? maskNik(tenant.nik)
                  : decryptSensitiveData(tenant.encryptedNik) || tenant.nik;

                return (
                  <tr
                    key={tenant.id}
                    className="hover:bg-slate-50/70 transition-colors group cursor-pointer"
                    onClick={() => onSelectTenant(tenant)}
                  >
                    {/* Column 1: Penghuni & Kamar */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden border border-emerald-200">
                          {tenant.avatarUrl ? (
                            <img
                              src={tenant.avatarUrl}
                              alt={tenant.fullName}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            tenant.fullName.charAt(0)
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-900 text-xs hover:text-emerald-700 transition-colors">
                              {tenant.fullName}
                            </span>
                            {!tenant.isActive && (
                              <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.2 rounded font-normal">
                                Alumni
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 text-[11px] text-slate-500">
                            <span className="font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200/50">
                              Kamar {tenant.roomNumber}
                            </span>
                            <span className="text-[10px] font-semibold text-pink-700 bg-pink-50 px-1 py-0.2 rounded border border-pink-200/60">
                              Putri
                            </span>
                            <span>·</span>
                            <span className="truncate max-w-[140px]">{tenant.occupation}</span>
                          </div>
                          {tenant.institution && (
                            <p className="text-[10px] text-slate-400 truncate max-w-[160px]">
                              {tenant.institution}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* Column 2: Status Pembayaran */}
                    <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                      <div className="space-y-1">
                        {paymentStatus === 'paid' && (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                              <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                              <span>Lunas</span>
                            </span>
                            <span className="text-[10px] text-slate-500 block font-medium mt-0.5">
                              {payment?.paymentDate ? formatTanggalIndo(payment.paymentDate) : 'Tepat Waktu'}{' '}
                              {payment?.paymentMethod && `(${payment.paymentMethod.toUpperCase()})`}
                            </span>
                          </div>
                        )}

                        {paymentStatus === 'pending' && (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200">
                              <Clock className="w-3 h-3 text-amber-600" />
                              <span>Belum Lunas</span>
                            </span>
                            <span className="text-[10px] text-amber-800 block font-medium mt-0.5">
                              Jatuh tempo: {payment?.dueDate ? formatTanggalIndo(payment.dueDate) : `Tgl ${tenant.dueDay}`}
                            </span>
                          </div>
                        )}

                        {paymentStatus === 'overdue' && (
                          <div>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200 animate-pulse">
                              <AlertTriangle className="w-3 h-3 text-red-600" />
                              <span>Tertunggak</span>
                            </span>
                            <span className="text-[10px] text-red-700 block font-bold font-mono mt-0.5">
                              Total: {formatRupiah(payment?.totalAmount || tenant.monthlyRate)}
                            </span>
                          </div>
                        )}

                        {paymentStatus === 'none' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 text-slate-500">
                            Belum Ada Tagihan
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Column 3: NIK & Kriptografi */}
                    <td className="py-3.5 px-4 font-mono" onClick={(e) => e.stopPropagation()}>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-xs font-semibold ${
                              isMasked ? 'text-slate-600' : 'text-amber-900 bg-amber-100/70 px-1 py-0.5 rounded'
                            }`}
                          >
                            {displayedNik}
                          </span>
                          {isMasked ? (
                            <span title="Terenkripsi AES-256">
                              <Lock className="w-3 h-3 text-slate-400" />
                            </span>
                          ) : (
                            <span title="Didekripsi oleh Admin">
                              <Unlock className="w-3 h-3 text-amber-600" />
                            </span>
                          )}
                        </div>
                        <span className="text-[9px] text-slate-400 block font-mono">
                          AES256: {tenant.encryptedNik.substring(10, 26)}...
                        </span>
                      </div>
                    </td>

                    {/* Column 4: Kontak & Darurat */}
                    <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 text-xs text-slate-700">
                          <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="font-mono">{tenant.phone}</span>
                        </div>
                        <p className="text-[10px] text-slate-500 truncate max-w-[160px]">
                          Darurat: {tenant.emergencyContactName} ({tenant.emergencyContactPhone})
                        </p>
                      </div>
                    </td>

                    {/* Column 5: Mulai Masuk & Jatuh Tempo */}
                    <td className="py-3.5 px-4 text-slate-600" onClick={(e) => e.stopPropagation()}>
                      <div className="space-y-0.5">
                        <span className="text-xs text-slate-800 block">
                          Masuk: {formatTanggalIndo(tenant.startDate)}
                        </span>
                        {tenant.leaseEndDate && (
                          <span className="text-[11px] text-amber-800 block font-medium">
                            Akhir Sewa: {formatTanggalIndo(tenant.leaseEndDate)}
                          </span>
                        )}
                        <span className="text-[11px] text-slate-500 block">
                          Jatuh tempo: Setiap tgl {tenant.dueDay}
                        </span>
                      </div>
                    </td>

                    {/* Column 6: Tarif Sewa */}
                    <td className="py-3.5 px-4 text-right font-mono" onClick={(e) => e.stopPropagation()}>
                      <span className="font-bold text-slate-900 tabular-nums text-xs">
                        {formatRupiah(tenant.monthlyRate)}
                      </span>
                      <span className="text-[10px] text-slate-400 block">
                        Deposit: {formatRupiah(tenant.depositAmount)}
                      </span>
                    </td>

                    {/* Column 7: Aksi */}
                    <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-1.5">
                        {/* WhatsApp Direct with smart reminder text */}
                        <a
                          href={getWaLink(tenant.phone, tenant.fullName, tenant.roomNumber, paymentStatus, payment)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            paymentStatus === 'overdue'
                              ? 'text-red-600 hover:bg-red-50'
                              : paymentStatus === 'pending'
                              ? 'text-amber-600 hover:bg-amber-50'
                              : 'text-emerald-600 hover:bg-emerald-50'
                          }`}
                          title={
                            paymentStatus === 'overdue'
                              ? 'Kirim Pesan Tagihan Tertunggak via WhatsApp'
                              : paymentStatus === 'pending'
                              ? 'Kirim Pengingat Jatuh Tempo via WhatsApp'
                              : 'Kirim Pesan WhatsApp'
                          }
                        >
                          <MessageSquare className="w-4 h-4" />
                        </a>

                        {/* Checkout button if active */}
                        {tenant.isActive && (
                          <button
                            onClick={() => setSelectedTenantForCheckout(tenant)}
                            className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            title="Check-out & Selesai Sewa"
                          >
                            <LogOut className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Empty State */}
        {filteredTenantItems.length === 0 && (
          <div className="text-center py-12 px-4">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-400">
              <Search className="w-6 h-6" />
            </div>
            <p className="text-sm font-bold text-slate-800">
              Tidak ada data penghuni yang cocok
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Tidak ditemukan data dengan kriteria pencarian "{searchQuery}" atau filter status pembayaran yang dipilih.
            </p>
            <div className="mt-4 flex items-center justify-center gap-2">
              <button
                onClick={resetFilters}
                className="px-3.5 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer"
              >
                Reset Semua Filter
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Checkout Confirmation Modal */}
      {selectedTenantForCheckout && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <LogOut className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Konfirmasi Check-out Penghuni
                </h3>
                <p className="text-xs text-slate-500">
                  Kamar {selectedTenantForCheckout.roomNumber} · {selectedTenantForCheckout.fullName}
                </p>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Nama Penghuni:</span>
                <span className="font-semibold text-slate-800">{selectedTenantForCheckout.fullName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Kamar:</span>
                <span className="font-semibold text-slate-800">Kamar {selectedTenantForCheckout.roomNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Uang Jaminan/Deposit:</span>
                <span className="font-bold text-emerald-700 font-mono">
                  {formatRupiah(selectedTenantForCheckout.depositAmount)}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Setelah konfirmasi, kamar akan otomatis diubah statusnya menjadi <strong>Tersedia (Siap Huni)</strong>. Pastikan kunci kamar telah dikembalikan dan cek fisik fasilitas kamar telah selesai dilakukan sebelum mengembalikan uang deposit.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setSelectedTenantForCheckout(null)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleCheckoutConfirm}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-xs cursor-pointer"
              >
                Ya, Selesaikan Sewa
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Pendaftaran / Check-in Penghuni Baru */}
      <TenantCheckInModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSuccess={(name, rNum) => {
          setCheckInSuccessBanner(`Penghuni ${name} berhasil didaftarkan di Kamar ${rNum}!`);
          setTimeout(() => setCheckInSuccessBanner(null), 5000);
        }}
      />
    </div>
  );
};

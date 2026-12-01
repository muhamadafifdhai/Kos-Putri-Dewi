import React, { useState, useMemo } from 'react';
import { useKost } from '../context/KostContext';
import { Payment, Tenant, Room, PaymentMethod } from '../types/kost';
import { formatRupiah, formatTanggalIndo } from '../utils/security';
import { THEME_PRESETS } from '../utils/themeStyles';
import {
  AlertTriangle,
  Calendar,
  Clock,
  Send,
  CreditCard,
  UserCheck,
  ChevronRight,
  Filter,
  Search,
  CheckCircle2,
  CalendarCheck,
  X,
  AlertCircle,
  Sparkles,
  Phone,
  BedDouble,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Bell,
  SlidersHorizontal,
} from 'lucide-react';

interface DashboardNotificationCenterProps {
  onSelectRoom: (room: Room) => void;
  onGoToPayments: () => void;
  onGoToTenants: () => void;
}

export const DashboardNotificationCenter: React.FC<DashboardNotificationCenterProps> = ({
  onSelectRoom,
  onGoToPayments,
  onGoToTenants,
}) => {
  const {
    rooms,
    tenants,
    payments,
    config,
    themeTemplate,
    extendLease,
    markTenantContacted,
    recordPayment,
  } = useKost();
  const theme = THEME_PRESETS[themeTemplate];

  // Base simulation reference date: 2026-09-22
  const today = useMemo(() => new Date('2026-09-22T00:00:00'), []);
  const todayStr = '2026-09-22';

  // Filters state
  const [activeTab, setActiveTab] = useState<'all' | 'overdue' | 'lease'>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'urgent' | 'upcoming'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>([]);

  // Modals state
  const [extendingTenant, setExtendingTenant] = useState<Tenant | null>(null);
  const [selectedMonthsToAdd, setSelectedMonthsToAdd] = useState<number>(3);
  const [customEndDate, setCustomEndDate] = useState<string>('');
  const [extendSuccessMsg, setExtendSuccessMsg] = useState<string>('');

  const [payingPayment, setPayingPayment] = useState<Payment | null>(null);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('transfer');
  const [payNotes, setPayNotes] = useState<string>('');
  const [paySuccessMsg, setPaySuccessMsg] = useState<string>('');

  // 1. Process Overdue Payments
  const overdueAlerts = useMemo(() => {
    return payments
      .filter((p) => {
        if (p.status === 'overdue') return true;
        if (p.status === 'pending') {
          const dueDateObj = new Date(p.dueDate + 'T00:00:00');
          return dueDateObj < today;
        }
        return false;
      })
      .map((p) => {
        const dueDateObj = new Date(p.dueDate + 'T00:00:00');
        const diffMs = today.getTime() - dueDateObj.getTime();
        const daysLate = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
        const tenant = tenants.find((t) => t.id === p.tenantId);
        const room = rooms.find((r) => r.id === p.roomId || r.number === p.roomNumber);

        return {
          id: `alert-overdue-${p.id}`,
          type: 'overdue' as const,
          payment: p,
          tenant,
          room,
          daysLate,
          isUrgent: daysLate >= 7,
          title: `Tagihan Sewa Lewat Jatuh Tempo (${daysLate} Hari)`,
          amount: p.totalAmount,
        };
      })
      .sort((a, b) => b.daysLate - a.daysLate);
  }, [payments, tenants, rooms, today]);

  // 2. Process Upcoming Lease Expirations
  const leaseAlerts = useMemo(() => {
    return tenants
      .filter((t) => t.isActive && t.leaseEndDate)
      .map((t) => {
        const endObj = new Date(t.leaseEndDate + 'T00:00:00');
        const diffMs = endObj.getTime() - today.getTime();
        const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
        const room = rooms.find((r) => r.id === t.roomId || r.number === t.roomNumber);

        // We notify if expired (daysRemaining < 0) or expiring within 30 days
        const isExpiring = daysRemaining <= 30;

        return {
          id: `alert-lease-${t.id}`,
          type: 'lease' as const,
          tenant: t,
          room,
          daysRemaining,
          isExpiring,
          isExpired: daysRemaining < 0,
          isUrgent: daysRemaining <= 7,
          title:
            daysRemaining < 0
              ? `Kontrak Habis ${Math.abs(daysRemaining)} Hari Lalu`
              : daysRemaining === 0
              ? 'Kontrak Berakhir Hari Ini'
              : `Masa Sewa Berakhir dalam ${daysRemaining} Hari`,
        };
      })
      .filter((item) => item.isExpiring)
      .sort((a, b) => a.daysRemaining - b.daysRemaining);
  }, [tenants, rooms, today]);

  // Combined and filtered items
  const filteredOverdue = useMemo(() => {
    return overdueAlerts.filter((item) => {
      if (dismissedAlertIds.includes(item.id)) return false;
      if (severityFilter === 'urgent' && !item.isUrgent) return false;
      if (severityFilter === 'upcoming' && item.isUrgent) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = item.payment.tenantName.toLowerCase().includes(q);
        const matchRoom = item.payment.roomNumber.toLowerCase().includes(q);
        const matchInvoice = item.payment.invoiceNumber.toLowerCase().includes(q);
        return matchName || matchRoom || matchInvoice;
      }
      return true;
    });
  }, [overdueAlerts, dismissedAlertIds, severityFilter, searchQuery]);

  const filteredLease = useMemo(() => {
    return leaseAlerts.filter((item) => {
      if (dismissedAlertIds.includes(item.id)) return false;
      if (severityFilter === 'urgent' && !item.isUrgent && !item.isExpired) return false;
      if (severityFilter === 'upcoming' && (item.isUrgent || item.isExpired)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = item.tenant.fullName.toLowerCase().includes(q);
        const matchRoom = item.tenant.roomNumber.toLowerCase().includes(q);
        return matchName || matchRoom;
      }
      return true;
    });
  }, [leaseAlerts, dismissedAlertIds, severityFilter, searchQuery]);

  const totalOverdueCount = overdueAlerts.filter((i) => !dismissedAlertIds.includes(i.id)).length;
  const totalLeaseCount = leaseAlerts.filter((i) => !dismissedAlertIds.includes(i.id)).length;
  const totalAlertsCount = totalOverdueCount + totalLeaseCount;

  // Total overdue sum
  const totalOverdueNominal = overdueAlerts.reduce((sum, item) => sum + item.amount, 0);

  // Helper to open WhatsApp for Overdue Payment
  const handleSendPaymentReminder = (p: Payment, tenant?: Tenant) => {
    const phone = tenant?.phone || config.phone;
    let clean = phone.replace(/\D/g, '');
    if (clean.startsWith('0')) {
      clean = '62' + clean.slice(1);
    }

    const message = `Halo Kak ${p.tenantName} (Kamar ${p.roomNumber}), salam hangat dari Pengelola ${config.name}.

Kami ingin menginformasikan bahwa tagihan sewa periode *${p.monthPeriod}* sebesar *${formatRupiah(
      p.totalAmount
    )}* telah melewati jatuh tempo pada *${formatTanggalIndo(p.dueDate)}*.

Pembayaran dapat ditransfer ke rekening resmi:
🏦 *${config.bankAccount.bankName}*
🔢 *${config.bankAccount.accountNumber}*
👤 a.n. *${config.bankAccount.accountHolder}*

Mohon bantuannya untuk melakukan konfirmasi dengan mengirimkan bukti transfer jika sudah membayar. Jika ada kendala, silakan hubungi kami. Terimakasih! 🙏`;

    if (tenant) {
      markTenantContacted(tenant.id);
    }
    window.open(`https://wa.me/${clean}?text=${encodeURIComponent(message)}`, '_blank');
  };

  // Helper to open WhatsApp for Lease Renewal Inquiries
  const handleSendLeaseReminder = (tenant: Tenant, daysRemaining: number) => {
    let clean = tenant.phone.replace(/\D/g, '');
    if (clean.startsWith('0')) {
      clean = '62' + clean.slice(1);
    }

    const leaseDateFormatted = tenant.leaseEndDate
      ? formatTanggalIndo(tenant.leaseEndDate)
      : 'akhir bulan ini';

    let urgencyPhrase = `akan berakhir pada tanggal *${leaseDateFormatted}* (tersisa ${daysRemaining} hari lagi)`;
    if (daysRemaining < 0) {
      urgencyPhrase = `telah berakhir pada tanggal *${leaseDateFormatted}*`;
    } else if (daysRemaining === 0) {
      urgencyPhrase = `berakhir pada hari ini (*${leaseDateFormatted}*)`;
    }

    const message = `Halo Kak ${tenant.fullName}, salam dari Pengelola ${config.name}.

Kami menginformasikan bahwa masa kontrak sewa Kamar *${tenant.roomNumber}* ${urgencyPhrase}.

Apakah Kakak berencana untuk memperpanjang sewa kost ke periode berikutnya, atau ada rencana untuk check-out/pindah?

Mohon konfirmasinya agar kami dapat menyiapkan administrasi atau jadwal inspeksi kamar. Terimakasih banyak ya Kak! 🙏`;

    markTenantContacted(tenant.id);
    window.open(`https://wa.me/${clean}?text=${encodeURIComponent(message)}`, '_blank');
  };

  // Quick Extend Lease Submission
  const handleExtendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendingTenant) return;

    const result = extendLease(
      extendingTenant.id,
      selectedMonthsToAdd,
      customEndDate || undefined
    );

    if (result.success) {
      setExtendSuccessMsg(result.message);
      setTimeout(() => {
        setExtendSuccessMsg('');
        setExtendingTenant(null);
        setCustomEndDate('');
      }, 1200);
    }
  };

  // Quick Payment Recording Submission
  const handleRecordPaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingPayment) return;

    recordPayment(
      payingPayment.id,
      payMethod,
      payNotes || `Pelunasan via Dashboard Notification Center (${payMethod.toUpperCase()})`
    );

    setPaySuccessMsg(
      `Pembayaran invoice ${payingPayment.invoiceNumber} sebesar ${formatRupiah(
        payingPayment.totalAmount
      )} berhasil dicatat lunas!`
    );

    setTimeout(() => {
      setPaySuccessMsg('');
      setPayingPayment(null);
      setPayNotes('');
    }, 1200);
  };

  if (totalAlertsCount === 0) {
    return null;
  }

  return (
    <div
      className={`rounded-2xl border ${theme.cardBorder} ${theme.cardBg} shadow-xs overflow-hidden transition-all duration-200`}
    >
      {/* Top Banner Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 bg-gradient-to-r from-amber-500/10 via-rose-500/5 to-transparent">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-amber-500 text-white shadow-xs">
              <Bell className="w-5 h-5 animate-wiggle" />
              <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                {totalAlertsCount}
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className={`text-base sm:text-lg font-bold ${theme.textPrimary}`}>
                  Pusat Peringatan & Operasional Kost
                </h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-600 animate-pulse" />
                  {totalOverdueCount} Tertunggak · {totalLeaseCount} Kontrak Berakhir
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Perhatikan tagihan melewati batas waktu dan kontrak penghuni yang mendekati jatuh
                tempo sewa per {formatTanggalIndo(todayStr)}.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-end sm:self-center">
            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 rounded-lg border border-slate-200 transition-colors flex items-center gap-1"
            >
              {isCollapsed ? (
                <>
                  <span>Buka Notifikasi</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  <span>Sembunyikan</span>
                  <ChevronUp className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        </div>

        {/* Collapsed view summary */}
        {isCollapsed && (
          <div className="mt-3 pt-3 border-t border-slate-200/60 flex flex-wrap items-center justify-between text-xs text-slate-600 gap-2">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 font-medium text-rose-700">
                <AlertTriangle className="w-3.5 h-3.5" />
                {totalOverdueCount} Tagihan Menunggak ({formatRupiah(totalOverdueNominal)})
              </span>
              <span className="flex items-center gap-1.5 font-medium text-amber-700">
                <Calendar className="w-3.5 h-3.5" />
                {totalLeaseCount} Kontrak Sewa Segera Berakhir
              </span>
            </div>
            <button
              onClick={() => setIsCollapsed(false)}
              className="text-xs font-semibold text-emerald-700 hover:underline flex items-center gap-1"
            >
              Lihat dan tindak lanjuti sekarang
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Expanded Content Area */}
      {!isCollapsed && (
        <div className="p-4 sm:p-5 space-y-4">
          {/* Controls Bar: Tabs & Search */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-2 border-b border-slate-100">
            {/* Navigation Tabs */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl text-xs font-medium">
              <button
                onClick={() => setActiveTab('all')}
                className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                  activeTab === 'all'
                    ? 'bg-white text-slate-900 shadow-xs font-bold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Semua Perhatian</span>
                <span className="px-1.5 py-0.2 rounded-full bg-slate-200 text-slate-700 text-[10px] font-semibold">
                  {totalAlertsCount}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('overdue')}
                className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                  activeTab === 'overdue'
                    ? 'bg-rose-600 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-rose-700'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Tagihan Tertunggak</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    activeTab === 'overdue' ? 'bg-rose-700 text-white' : 'bg-rose-100 text-rose-800'
                  }`}
                >
                  {totalOverdueCount}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('lease')}
                className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                  activeTab === 'lease'
                    ? 'bg-amber-600 text-white shadow-xs font-bold'
                    : 'text-slate-600 hover:text-amber-700'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Masa Sewa Berakhir</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                    activeTab === 'lease'
                      ? 'bg-amber-700 text-white'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {totalLeaseCount}
                </span>
              </button>
            </div>

            {/* Filter Urgency & Search */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-52">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari penghuni / kamar..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 text-xs bg-white rounded-lg border border-slate-200 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value as any)}
                className="px-2.5 py-1.5 text-xs bg-white rounded-lg border border-slate-200 text-slate-700 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="all">Semua Urgensi</option>
                <option value="urgent">Mendesak (≤ 7 Hari / Telat)</option>
                <option value="upcoming">30 Hari Kedepan</option>
              </select>
            </div>
          </div>

          {/* Cards Grid / List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {/* OVERDUE ALERTS */}
            {(activeTab === 'all' || activeTab === 'overdue') &&
              filteredOverdue.map((item) => (
                <div
                  key={item.id}
                  className="relative p-4 rounded-xl border border-rose-200 bg-rose-50/40 hover:bg-rose-50/70 transition-all flex flex-col justify-between space-y-3 group shadow-2xs"
                >
                  {/* Card Header */}
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-rose-600 text-white">
                          <AlertTriangle className="w-3 h-3" />
                          Terlambat {item.daysLate} Hari
                        </span>
                        <span className="text-[11px] font-mono text-slate-500">
                          {item.payment.invoiceNumber}
                        </span>
                      </div>
                      <button
                        onClick={() =>
                          setDismissedAlertIds((prev) => [...prev, item.id])
                        }
                        title="Sembunyikan sementara"
                        className="text-slate-400 hover:text-slate-600 p-0.5 rounded-md"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 group-hover:text-rose-900 transition-colors">
                          {item.payment.tenantName}
                        </h4>
                        <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-2">
                          <span className="font-semibold text-rose-700 bg-white px-1.5 py-0.5 rounded border border-rose-200">
                            Kamar {item.payment.roomNumber}
                          </span>
                          <span>· Periode {item.payment.monthPeriod}</span>
                        </p>
                      </div>

                      <div className="text-right">
                        <span className="text-xs text-slate-500 block">Total Tagihan</span>
                        <span className="text-base font-bold font-mono text-rose-700">
                          {formatRupiah(item.payment.totalAmount)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-2 text-[11px] text-slate-600 flex items-center gap-3">
                      <span>
                        Jatuh tempo: <strong>{formatTanggalIndo(item.payment.dueDate)}</strong>
                      </span>
                      {item.payment.penalty > 0 && (
                        <span className="text-rose-600">
                          (Termasuk denda: {formatRupiah(item.payment.penalty)})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="pt-2 border-t border-rose-200/70 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleSendPaymentReminder(item.payment, item.tenant)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 rounded-lg transition-colors flex items-center gap-1 shadow-2xs"
                      >
                        <Send className="w-3 h-3" />
                        <span>Kirim WA Tagihan</span>
                      </button>

                      <button
                        onClick={() => setPayingPayment(item.payment)}
                        className="px-2.5 py-1.5 text-xs font-semibold text-rose-900 bg-white hover:bg-rose-100 rounded-lg border border-rose-300 transition-colors flex items-center gap-1"
                      >
                        <CreditCard className="w-3 h-3" />
                        <span>Catat Bayar</span>
                      </button>
                    </div>

                    {item.room && (
                      <button
                        onClick={() => onSelectRoom(item.room!)}
                        className="text-xs text-slate-600 hover:text-slate-900 hover:underline flex items-center gap-0.5"
                      >
                        <span>Lihat Kamar</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}

            {/* LEASE EXPIRATION ALERTS */}
            {(activeTab === 'all' || activeTab === 'lease') &&
              filteredLease.map((item) => {
                const isUrgent = item.isUrgent;
                const isExpired = item.isExpired;

                return (
                  <div
                    key={item.id}
                    className={`relative p-4 rounded-xl border transition-all flex flex-col justify-between space-y-3 group shadow-2xs ${
                      isExpired
                        ? 'border-red-300 bg-red-50/40 hover:bg-red-50/70'
                        : isUrgent
                        ? 'border-amber-300 bg-amber-50/40 hover:bg-amber-50/70'
                        : 'border-blue-200 bg-blue-50/30 hover:bg-blue-50/60'
                    }`}
                  >
                    {/* Card Header */}
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md text-white ${
                              isExpired
                                ? 'bg-red-600 animate-pulse'
                                : isUrgent
                                ? 'bg-amber-600'
                                : 'bg-blue-600'
                            }`}
                          >
                            <Calendar className="w-3 h-3" />
                            {isExpired
                              ? `Lewat ${Math.abs(item.daysRemaining)} Hari`
                              : item.daysRemaining === 0
                              ? 'Berakhir Hari Ini'
                              : `Tersisa ${item.daysRemaining} Hari`}
                          </span>

                          <span className="text-[11px] font-mono text-slate-500">
                            Kontrak {item.tenant.leaseDurationMonths || 6} Bulan
                          </span>
                        </div>

                        <button
                          onClick={() =>
                            setDismissedAlertIds((prev) => [...prev, item.id])
                          }
                          title="Sembunyikan sementara"
                          className="text-slate-400 hover:text-slate-600 p-0.5 rounded-md"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-bold text-slate-900 group-hover:text-amber-950 transition-colors">
                            {item.tenant.fullName}
                          </h4>
                          <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-2">
                            <span className="font-semibold text-slate-800 bg-white px-1.5 py-0.5 rounded border border-slate-200">
                              Kamar {item.tenant.roomNumber}
                            </span>
                            <span>· {item.tenant.occupation}</span>
                          </p>
                        </div>

                        <div className="text-right">
                          <span className="text-xs text-slate-500 block">Akhir Masa Sewa</span>
                          <span
                            className={`text-xs sm:text-sm font-bold ${
                              isExpired
                                ? 'text-red-700'
                                : isUrgent
                                ? 'text-amber-800'
                                : 'text-slate-800'
                            }`}
                          >
                            {item.tenant.leaseEndDate
                              ? formatTanggalIndo(item.tenant.leaseEndDate)
                              : '-'}
                          </span>
                        </div>
                      </div>

                      {/* Follow-up status */}
                      <div className="mt-2 text-[11px] text-slate-600 flex items-center justify-between">
                        <span>
                          Tarif Sewa: <strong>{formatRupiah(item.tenant.monthlyRate)}/bln</strong>
                        </span>
                        {item.tenant.lastContactedDate ? (
                          <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 flex items-center gap-1 font-medium">
                            <CheckCircle2 className="w-3 h-3" />
                            Dihubungi {formatTanggalIndo(item.tenant.lastContactedDate)}
                          </span>
                        ) : (
                          <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                            Belum dihubungi
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Card Actions */}
                    <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleSendLeaseReminder(item.tenant, item.daysRemaining)}
                          className="px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 rounded-lg transition-colors flex items-center gap-1 shadow-2xs"
                        >
                          <Send className="w-3 h-3" />
                          <span>Tanya Perpanjangan WA</span>
                        </button>

                        <button
                          onClick={() => {
                            setExtendingTenant(item.tenant);
                            setSelectedMonthsToAdd(3);
                          }}
                          className="px-2.5 py-1.5 text-xs font-semibold text-blue-900 bg-white hover:bg-blue-50 rounded-lg border border-blue-300 transition-colors flex items-center gap-1"
                        >
                          <CalendarCheck className="w-3 h-3 text-blue-600" />
                          <span>Perpanjang Sewa</span>
                        </button>
                      </div>

                      {item.room && (
                        <button
                          onClick={() => onSelectRoom(item.room!)}
                          className="text-xs text-slate-600 hover:text-slate-900 hover:underline flex items-center gap-0.5"
                        >
                          <span>Kamar {item.room.number}</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Empty state if search/filter yields 0 */}
          {((activeTab === 'overdue' && filteredOverdue.length === 0) ||
            (activeTab === 'lease' && filteredLease.length === 0) ||
            (activeTab === 'all' &&
              filteredOverdue.length === 0 &&
              filteredLease.length === 0)) && (
            <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-800">
                Tidak ada peringatan aktif untuk kriteria pencarian ini
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Semua tagihan terbayar sesuai jadwal dan tidak ada kontrak yang mendekati jatuh tempo.
              </p>
            </div>
          )}

          {/* Bottom helper info */}
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-500 gap-2 border-t border-slate-100">
            <span className="flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Peringatan diperbarui otomatis berdasarkan data kontrak & pembayaran database real-time.
            </span>
            <div className="flex items-center gap-3">
              <button
                onClick={onGoToPayments}
                className="font-medium text-emerald-700 hover:underline"
              >
                Lihat Seluruh Pembayaran ({payments.length})
              </button>
              <span>·</span>
              <button
                onClick={onGoToTenants}
                className="font-medium text-emerald-700 hover:underline"
              >
                Lihat Daftar Penghuni ({tenants.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: Extend Lease Modal */}
      {extendingTenant && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                  <CalendarCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Perpanjangan Kontrak Masa Sewa
                  </h3>
                  <p className="text-xs text-slate-500">
                    Kamar {extendingTenant.roomNumber} · {extendingTenant.fullName}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setExtendingTenant(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleExtendSubmit} className="p-5 space-y-4">
              {extendSuccessMsg && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  {extendSuccessMsg}
                </div>
              )}

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Tanggal Berakhir Saat Ini:</span>
                  <span className="font-bold text-slate-800">
                    {extendingTenant.leaseEndDate
                      ? formatTanggalIndo(extendingTenant.leaseEndDate)
                      : '-'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Tarif Sewa Bulanan:</span>
                  <span className="font-bold text-slate-800 font-mono">
                    {formatRupiah(extendingTenant.monthlyRate)}/bulan
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Pilih Durasi Tambahan Perpanjangan:
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[1, 3, 6, 12].map((months) => (
                    <button
                      key={months}
                      type="button"
                      onClick={() => {
                        setSelectedMonthsToAdd(months);
                        setCustomEndDate('');
                      }}
                      className={`py-2 px-2 text-xs font-bold rounded-xl border text-center transition-all ${
                        selectedMonthsToAdd === months && !customEndDate
                          ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      +{months} Bulan
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Atau Tentukan Tanggal Berakhir Kustom:
                </label>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-xl text-xs text-blue-900">
                <p className="font-semibold">Simulasi Tanggal Baru:</p>
                <p className="mt-0.5">
                  {customEndDate ? (
                    <span>Kontrak baru akan berakhir pada: <strong>{formatTanggalIndo(customEndDate)}</strong></span>
                  ) : (
                    (() => {
                      const base = extendingTenant.leaseEndDate
                        ? new Date(extendingTenant.leaseEndDate)
                        : new Date();
                      base.setMonth(base.getMonth() + selectedMonthsToAdd);
                      const computed = base.toISOString().split('T')[0];
                      return (
                        <span>
                          Kontrak baru akan berakhir pada:{' '}
                          <strong>{formatTanggalIndo(computed)}</strong> (+
                          {selectedMonthsToAdd} bulan dari akhir kontrak sebelumnya).
                        </span>
                      );
                    })()
                  )}
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setExtendingTenant(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-colors shadow-xs flex items-center gap-1.5"
                >
                  <CalendarCheck className="w-3.5 h-3.5" />
                  Konfirmasi Perpanjangan Sewa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Quick Record Payment Modal */}
      {payingPayment && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 bg-rose-50/70 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Catat Pelunasan Tagihan Sewa
                  </h3>
                  <p className="text-xs text-slate-500">
                    {payingPayment.invoiceNumber} · Kamar {payingPayment.roomNumber} ({payingPayment.tenantName})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPayingPayment(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleRecordPaymentSubmit} className="p-5 space-y-4">
              {paySuccessMsg && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  {paySuccessMsg}
                </div>
              )}

              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Periode Tagihan:</span>
                  <span className="font-bold text-slate-800">{payingPayment.monthPeriod}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Pokok Sewa:</span>
                  <span className="font-mono">{formatRupiah(payingPayment.amount)}</span>
                </div>
                {payingPayment.penalty > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>Denda Keterlambatan:</span>
                    <span className="font-mono">+{formatRupiah(payingPayment.penalty)}</span>
                  </div>
                )}
                <div className="flex justify-between pt-1.5 border-t border-slate-200 text-sm font-bold text-slate-900">
                  <span>Total Pelunasan:</span>
                  <span className="font-mono text-emerald-700">
                    {formatRupiah(payingPayment.totalAmount)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Metode Pembayaran:
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'transfer', label: 'BCA Transfer' },
                    { id: 'qris', label: 'QRIS' },
                    { id: 'cash', label: 'Tunai / Cash' },
                    { id: 'va', label: 'Virtual Acc' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setPayMethod(m.id as PaymentMethod)}
                      className={`py-2 px-1 text-xs font-bold rounded-xl border text-center transition-all ${
                        payMethod === m.id
                          ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan / Keterangan Pelunasan:
                </label>
                <input
                  type="text"
                  placeholder="Misal: Bukti transfer diterima via WA / dititipkan ke penjaga kost"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setPayingPayment(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-colors shadow-xs flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Konfirmasi Lunas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { useKost } from '../context/KostContext';
import { Payment, PaymentMethod, Tenant, Room } from '../types/kost';
import { formatRupiah, formatTanggalIndo, angkaTerbilang } from '../utils/security';
import { exportInvoiceReceiptPdf } from '../utils/pdfGenerator';
import { THEME_PRESETS } from '../utils/themeStyles';
import {
  CreditCard,
  QrCode,
  Building,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Receipt,
  Download,
  Copy,
  Check,
  ShieldCheck,
  LogOut,
  Calendar,
  Sparkles,
  Phone,
  MessageSquare,
  FileText,
  X,
  ExternalLink,
  ChevronRight,
  Home,
  Info,
  Megaphone,
  Pin,
  Upload,
  Camera,
  Wrench,
  Plus,
  Send,
  Hammer,
} from 'lucide-react';
import { LiveClock } from './LiveClock';

interface TenantPortalViewProps {
  onBackToAdmin?: () => void;
  onLogout?: () => void;
}

export const TenantPortalView: React.FC<TenantPortalViewProps> = ({ onBackToAdmin, onLogout }) => {
  const {
    currentUser,
    tenants,
    rooms,
    payments,
    recordPayment,
    config,
    themeTemplate,
    inventory,
    announcements,
    updateKostConfig,
    reportTenantDamage,
    logout,
  } = useKost();
  const theme = THEME_PRESETS[themeTemplate];

  const handleLogoutClick = () => {
    if (onLogout) onLogout();
    else if (onBackToAdmin) onBackToAdmin();
    else logout();
  };

  // Current logged in tenant
  const currentTenant: Tenant | undefined = tenants.find(
    (t) => t.id === currentUser.tenantId || t.fullName === currentUser.name
  );

  // Tenant's room
  const currentRoom: Room | undefined = currentTenant
    ? rooms.find((r) => r.id === currentTenant.roomId)
    : undefined;

  // Relevant announcements for this tenant based on room floor
  const tenantFloor = currentRoom?.floor || 1;
  const relevantAnnouncements = announcements.filter((a) => {
    if (a.targetAudience === 'all') return true;
    if (a.targetAudience === 'floor1' && tenantFloor === 1) return true;
    if (a.targetAudience === 'floor2' && tenantFloor >= 2) return true;
    return false;
  });

  const pinnedOrUrgentAnnouncement = relevantAnnouncements.find(
    (a) => a.isPinned || a.category === 'urgent'
  ) || relevantAnnouncements[0];

  // Tenant's payments
  const tenantPayments = currentTenant
    ? payments.filter((p) => p.tenantId === currentTenant.id || p.tenantName === currentTenant.fullName)
    : [];

  const unpaidPayments = tenantPayments.filter(
    (p) => p.status === 'pending' || p.status === 'overdue'
  );
  const paidPayments = tenantPayments.filter((p) => p.status === 'paid');

  // Checkout modal state
  const [selectedPaymentForPay, setSelectedPaymentForPay] = useState<Payment | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('qris');
  const [paymentNote, setPaymentNote] = useState('');
  const [copiedBank, setCopiedBank] = useState(false);
  const [copiedVa, setCopiedVa] = useState(false);
  const [copiedNmid, setCopiedNmid] = useState(false);
  const [zoomQris, setZoomQris] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState<string | null>(null);

  const [uploadFeedback, setUploadFeedback] = useState<string | null>(null);

  const handleDownloadQris = () => {
    const qrisUrl = config.qrisImageUrl || '/qris.svg';
    const a = document.createElement('a');
    a.href = qrisUrl;
    a.download = `QRIS-Pembayaran-${config.name.replace(/\s+/g, '-')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopyNmid = () => {
    const nmid = config.qrisNmid || 'ID1026486772746';
    navigator.clipboard.writeText(nmid);
    setCopiedNmid(true);
    setTimeout(() => setCopiedNmid(false), 2000);
  };

  const handleUploadDirectQris = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          updateKostConfig({ qrisImageUrl: result, qrisNmid: 'ID1026486772746' });
          setUploadFeedback('Foto QRIS asli berhasil diterapkan tanpa modifikasi AI!');
          setTimeout(() => setUploadFeedback(null), 4000);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleResetToStandardQris = () => {
    updateKostConfig({ qrisImageUrl: '/qris.svg', qrisNmid: 'ID1026486772746' });
    setUploadFeedback('Dikembalikan ke QRIS Standar Nasional scannable.');
    setTimeout(() => setUploadFeedback(null), 3000);
  };

  // Receipt Modal state
  const [selectedReceipt, setSelectedReceipt] = useState<Payment | null>(null);

  // Active sub-tab in portal
  const [portalTab, setPortalTab] = useState<'bills' | 'room' | 'damage-report' | 'announcements' | 'contact'>('bills');

  // Damage reporting state for tenant
  const [selectedReportItemId, setSelectedReportItemId] = useState<string>('');
  const [customReportItemName, setCustomReportItemName] = useState<string>('');
  const [reportDamageDesc, setReportDamageDesc] = useState<string>('');
  const [reportCondition, setReportCondition] = useState<'damaged' | 'fair'>('damaged');
  const [reportSuccessBanner, setReportSuccessBanner] = useState<string | null>(null);
  const [reportErrorBanner, setReportErrorBanner] = useState<string | null>(null);
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  if (!currentTenant) {
    return (
      <div className="p-8 text-center max-w-md mx-auto my-12 bg-white rounded-2xl shadow-sm border border-slate-200">
        <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
        <h2 className="text-base font-bold text-slate-800">Sesi Penghuni Tidak Ditemukan</h2>
        <p className="text-xs text-slate-500 mt-1 mb-5">
          Data penghuni untuk akun ini tidak aktif atau telah dihapus.
        </p>
        <button
          onClick={handleLogoutClick}
          className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white rounded-xl text-xs font-semibold cursor-pointer"
        >
          Kembali ke Halaman Login
        </button>
      </div>
    );
  }

  // Handle Pay Execution
  const handleExecutePayment = () => {
    if (!selectedPaymentForPay) return;
    setIsProcessing(true);

    setTimeout(() => {
      recordPayment(
        selectedPaymentForPay.id,
        selectedMethod,
        paymentNote || `Dibayar mandiri oleh penghuni via ${selectedMethod.toUpperCase()}`
      );
      setIsProcessing(false);
      setPaymentSuccess(selectedPaymentForPay.invoiceNumber);

      setTimeout(() => {
        setPaymentSuccess(null);
        setSelectedPaymentForPay(null);
        setPaymentNote('');
      }, 1500);
    }, 1000);
  };

  const handleCopyBank = () => {
    navigator.clipboard.writeText(config.bankAccount.accountNumber);
    setCopiedBank(true);
    setTimeout(() => setCopiedBank(false), 2000);
  };

  const handleCopyVa = () => {
    const vaNumber = `88012${currentTenant.phone.replace(/\D/g, '').slice(-9)}`;
    navigator.clipboard.writeText(vaNumber);
    setCopiedVa(true);
    setTimeout(() => setCopiedVa(false), 2000);
  };

  // WhatsApp Pengelola Link
  const getAdminWaLink = () => {
    const clean = config.phone.replace(/\D/g, '').startsWith('0')
      ? '62' + config.phone.replace(/\D/g, '').slice(1)
      : config.phone.replace(/\D/g, '');
    const text = `Halo Pengelola ${config.name}, saya ${currentTenant.fullName} penghuni Kamar ${currentTenant.roomNumber}. Mau menanyakan perihal...`;
    return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`;
  };

  // Inventory items for this room
  const roomInventory = inventory.filter(
    (item) => item.roomNumber === currentTenant.roomNumber
  );

  // Items reported or needing maintenance in this room
  const roomReportedItems = roomInventory.filter(
    (item) => item.reportedByTenant || item.condition === 'damaged' || item.condition === 'fair'
  );

  const getDamageReportWaLink = (itemName: string, desc: string) => {
    const cleanPhone = (config.phone || '085117242758').replace(/\D/g, '').startsWith('0')
      ? '62' + (config.phone || '085117242758').replace(/\D/g, '').slice(1)
      : (config.phone || '085117242758').replace(/\D/g, '');

    const text = `Halo Pak Memed (Pengelola ${config.name}),\n\nSaya ${currentTenant.fullName} (Penghuni Kamar ${currentTenant.roomNumber}) ingin melaporkan kendala/kerusakan barang fasilitas:\n- Fasilitas/Barang: ${itemName}\n- Rincian Kerusakan: ${desc}\n- Tanggal Laporan: ${new Date().toISOString().split('T')[0]}\n\nLaporan ini juga sudah saya catat di sistem portal penghuni. Mohon bantuan pengecekan dan perbaikannya. Terima kasih!`;
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`;
  };

  const handleTenantReportDamage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setReportErrorBanner(null);

    let finalItemName = '';
    let category: any = 'other';
    let targetInventoryId: string | undefined = undefined;

    if (selectedReportItemId && selectedReportItemId !== 'custom') {
      const foundItem = roomInventory.find((i) => i.id === selectedReportItemId);
      if (foundItem) {
        finalItemName = foundItem.itemName;
        category = foundItem.category;
        targetInventoryId = foundItem.id;
      }
    } else {
      finalItemName = customReportItemName.trim();
    }

    if (!finalItemName) {
      setReportErrorBanner('Mohon pilih fasilitas atau tuliskan nama barang yang rusak.');
      return;
    }

    if (!reportDamageDesc.trim()) {
      setReportErrorBanner('Mohon jelaskan rincian kerusakan barang agar pengelola dapat segera menindaklanjuti.');
      return;
    }

    setIsSubmittingReport(true);

    try {
      reportTenantDamage({
        inventoryItemId: targetInventoryId,
        roomNumber: currentTenant.roomNumber,
        itemName: finalItemName,
        category,
        condition: reportCondition,
        damageDescription: reportDamageDesc.trim(),
        reporterName: currentTenant.fullName,
        reporterPhone: currentTenant.phone,
      });

      setIsSubmittingReport(false);
      setReportSuccessBanner(`Laporan kerusakan "${finalItemName}" berhasil dicatat dan langsung terhubung ke Inventaris Admin! Pengelola akan segera memeriksa.`);
      
      // Reset form
      setReportDamageDesc('');
      setCustomReportItemName('');
      setSelectedReportItemId('');

      setTimeout(() => {
        setReportSuccessBanner(null);
      }, 6000);
    } catch {
      setIsSubmittingReport(false);
      setReportErrorBanner('Gagal mengirim laporan. Silakan coba lagi atau hubungi WhatsApp pengelola.');
    }
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      {/* Top Banner: Tenant Identity & Navigation Mode Switch */}
      <div className="bg-gradient-to-r from-emerald-800 via-teal-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
        {/* Background decorative glows */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-teal-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center font-bold text-2xl text-emerald-300 shadow-inner">
              {currentTenant.roomNumber}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-400/30">
                  Portal Penghuni Mandiri
                </span>
                <span className="text-xs text-slate-300 font-mono">
                  Sesi Aktif: Kamar {currentTenant.roomNumber}
                </span>
                <LiveClock badgeMode showSeconds className="bg-white/10 text-emerald-200 border-white/20 text-[11px] py-0.5" />
              </div>
              <h1 className="text-xl sm:text-2xl font-bold mt-1 text-white">
                Halo, {currentTenant.fullName}!
              </h1>
              <p className="text-xs text-emerald-100/80 mt-0.5">
                {config.name} · {currentTenant.occupation} ({currentTenant.institution})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={getAdminWaLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-semibold text-white flex items-center gap-2 transition-all"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-300" />
              <span>Hubungi Pengelola</span>
            </a>

            <button
              onClick={handleLogoutClick}
              className="px-4 py-2 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold flex items-center gap-2 transition-all shadow-md cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-slate-700" />
              <span>Keluar dari Akun</span>
            </button>
          </div>
        </div>

        {/* Quick Stats Strip */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-white/10 text-xs">
          <div>
            <span className="text-emerald-200/70 block text-[11px]">Tipe Kamar</span>
            <span className="font-bold text-white text-sm">
              {currentRoom?.type || 'Standard'} (Lt.{currentRoom?.floor || 1})
            </span>
          </div>
          <div>
            <span className="text-emerald-200/70 block text-[11px]">Sewa Per Bulan</span>
            <span className="font-bold text-white text-sm">
              {formatRupiah(currentTenant.monthlyRate)}
            </span>
          </div>
          <div>
            <span className="text-emerald-200/70 block text-[11px]">Jatuh Tempo Bulanan</span>
            <span className="font-bold text-white text-sm">
              Setiap Tanggal {currentTenant.dueDay}
            </span>
          </div>
          <div>
            <span className="text-emerald-200/70 block text-[11px]">Status Kontrak Sewa</span>
            <span className="font-bold text-emerald-300 text-sm">
              s/d {currentTenant.leaseEndDate || '-'}
            </span>
          </div>
        </div>
      </div>

      {/* Broadcast Alert Banner if there are announcements */}
      {pinnedOrUrgentAnnouncement && (
        <div
          className={`p-4 sm:p-5 rounded-2xl border shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
            pinnedOrUrgentAnnouncement.category === 'urgent'
              ? 'bg-red-50/90 border-red-200 text-red-950'
              : pinnedOrUrgentAnnouncement.category === 'maintenance'
              ? 'bg-amber-50/90 border-amber-200 text-amber-950'
              : pinnedOrUrgentAnnouncement.category === 'security'
              ? 'bg-purple-50/90 border-purple-200 text-purple-950'
              : 'bg-emerald-50/90 border-emerald-200 text-emerald-950'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${
                pinnedOrUrgentAnnouncement.category === 'urgent'
                  ? 'bg-red-600 text-white'
                  : pinnedOrUrgentAnnouncement.category === 'maintenance'
                  ? 'bg-amber-600 text-white'
                  : pinnedOrUrgentAnnouncement.category === 'security'
                  ? 'bg-purple-600 text-white'
                  : 'bg-emerald-700 text-white'
              }`}
            >
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/80 shadow-2xs">
                  {pinnedOrUrgentAnnouncement.isPinned ? '📌 Pengumuman Penting' : 'Pemberitahuan Terkini'}
                </span>
                <span className="text-[10px] opacity-75 font-mono">
                  {pinnedOrUrgentAnnouncement.createdAt} WIB
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-bold mt-1">
                {pinnedOrUrgentAnnouncement.title}
              </h3>
              <p className="text-xs opacity-90 line-clamp-2 mt-0.5 max-w-3xl">
                {pinnedOrUrgentAnnouncement.content}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPortalTab('announcements')}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold shadow-xs border border-slate-200 shrink-0 flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-95"
          >
            <span>Buka Pengumuman ({relevantAnnouncements.length})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Navigation Sub-Tabs for Tenant */}
      <div className="flex flex-wrap border-b border-slate-200 bg-white rounded-2xl p-1 shadow-xs text-xs font-semibold gap-1 sm:gap-0">
        <button
          onClick={() => setPortalTab('bills')}
          className={`flex-1 min-w-[120px] py-2.5 px-3 sm:px-4 rounded-xl flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
            portalTab === 'bills'
              ? `${theme.accentBg} text-white shadow-xs`
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Tagihan ({unpaidPayments.length})</span>
        </button>

        <button
          onClick={() => setPortalTab('announcements')}
          className={`flex-1 min-w-[120px] py-2.5 px-3 sm:px-4 rounded-xl flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
            portalTab === 'announcements'
              ? `${theme.accentBg} text-white shadow-xs`
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Megaphone className="w-4 h-4" />
          <span>Pengumuman ({relevantAnnouncements.length})</span>
        </button>

        <button
          onClick={() => setPortalTab('room')}
          className={`flex-1 min-w-[110px] py-2.5 px-3 sm:px-4 rounded-xl flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
            portalTab === 'room'
              ? `${theme.accentBg} text-white shadow-xs`
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Home className="w-4 h-4" />
          <span>Fasilitas</span>
        </button>

        <button
          onClick={() => setPortalTab('damage-report')}
          className={`flex-1 min-w-[120px] py-2.5 px-3 sm:px-4 rounded-xl flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
            portalTab === 'damage-report'
              ? `${theme.accentBg} text-white shadow-xs`
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Wrench className="w-4 h-4" />
          <span>Lapor Rusak</span>
          {roomReportedItems.length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
              {roomReportedItems.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setPortalTab('contact')}
          className={`flex-1 min-w-[110px] py-2.5 px-3 sm:px-4 rounded-xl flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
            portalTab === 'contact'
              ? `${theme.accentBg} text-white shadow-xs`
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
          }`}
        >
          <Info className="w-4 h-4" />
          <span>Tata Tertib</span>
        </button>

        <button
          type="button"
          onClick={() => setZoomQris(true)}
          className="py-2.5 px-3.5 rounded-xl flex items-center justify-center gap-1.5 transition-colors cursor-pointer bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-200 font-semibold shrink-0 shadow-2xs"
          title="Buka QRIS Resmi Pembayaran Kost untuk Scan / Bayar"
        >
          <QrCode className="w-4 h-4 text-slate-600" />
          <span>QRIS Kost</span>
          <span className="text-[10px] bg-slate-900 text-white px-1.5 py-0.5 rounded-md font-bold">
            Scan
          </span>
        </button>
      </div>

      {/* TAB CONTENT: BILLS & PAYMENTS */}
      {portalTab === 'bills' && (
        <div className="space-y-6">
          {/* QRIS Resmi Pembayaran Kost (Uploaded by Admin) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div
                className="w-16 h-16 sm:w-20 sm:h-20 bg-white p-1 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-center shrink-0 cursor-pointer hover:border-slate-400 hover:scale-102 transition-all relative group"
                onClick={() => setZoomQris(true)}
                title="Klik untuk memperbesar QRIS"
              >
                <img
                  src={config.qrisImageUrl || '/qris.svg'}
                  alt="QRIS Resmi Kost Putri Dewi"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-xl"
                />
                <span className="absolute -bottom-1 -right-1 bg-slate-900 text-white text-[8px] font-bold px-1.5 py-0.5 rounded-md shadow-xs">
                  Perbesar
                </span>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm sm:text-base font-bold text-slate-900">QRIS Resmi {config.name}</h3>
                  <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full">
                    Diupload Pengelola
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Scan menggunakan m-Banking (BCA, Mandiri, BRI, BNI) atau E-Wallet (GoPay, OVO, ShopeePay, DANA)
                </p>
                <div className="flex items-center gap-3 mt-1.5 text-xs">
                  <span className="font-mono text-slate-700 font-bold">NMID: {config.qrisNmid || 'ID1026486772746'}</span>
                  <button
                    type="button"
                    onClick={handleCopyNmid}
                    className="text-slate-700 hover:text-slate-900 font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedNmid ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedNmid ? 'Tersalin' : 'Salin NMID'}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setZoomQris(true)}
                className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
              >
                <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                <span>Perbesar Layar</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadQris}
                className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh QRIS</span>
              </button>
            </div>
          </div>

          {/* Active / Unpaid Bills Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-600" />
                <span>Tagihan Menunggu Pembayaran</span>
                {unpaidPayments.length > 0 && (
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                    {unpaidPayments.length} Perlu Dibayar
                  </span>
                )}
              </h2>
            </div>

            {unpaidPayments.length === 0 ? (
              <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-6 text-center">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-2" />
                <h3 className="text-sm font-bold text-emerald-900">
                  Semua Tagihan Sewa Telah Lunas!
                </h3>
                <p className="text-xs text-emerald-700 mt-1 max-w-md mx-auto">
                  Terima kasih atas kedisiplinan pembayaran sewa kost Anda. Riwayat kuitansi resmi
                  pembayaran Anda dapat dilihat dan diunduh pada tabel riwayat di bawah.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {unpaidPayments.map((bill) => {
                  const isOverdue = bill.status === 'overdue';
                  return (
                    <div
                      key={bill.id}
                      className={`rounded-2xl p-5 border ${
                        isOverdue
                          ? 'border-rose-200 bg-rose-50/40 shadow-xs ring-1 ring-rose-300'
                          : 'border-amber-200 bg-amber-50/30 shadow-xs'
                      } relative overflow-hidden flex flex-col justify-between`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[11px] font-mono font-bold text-slate-500">
                            {bill.invoiceNumber}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                              isOverdue
                                ? 'bg-rose-100 text-rose-700 border border-rose-200'
                                : 'bg-amber-100 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {isOverdue ? '⚠️ Lewat Jatuh Tempo' : '⏳ Menunggu Pembayaran'}
                          </span>
                        </div>

                        <h3 className="text-base font-bold text-slate-900">
                          Sewa Kamar Periode {bill.monthPeriod}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Jatuh tempo: <span className="font-semibold text-slate-700">{formatTanggalIndo(bill.dueDate)}</span>
                        </p>

                        {/* Breakdown */}
                        <div className="mt-4 pt-3 border-t border-slate-200/80 space-y-1.5 text-xs">
                          <div className="flex justify-between text-slate-600">
                            <span>Sewa Pokok Kamar:</span>
                            <span className="font-mono">{formatRupiah(bill.amount)}</span>
                          </div>
                          {bill.penalty > 0 && (
                            <div className="flex justify-between text-rose-600 font-semibold">
                              <span>Denda Keterlambatan:</span>
                              <span className="font-mono">+{formatRupiah(bill.penalty)}</span>
                            </div>
                          )}
                          {bill.discount > 0 && (
                            <div className="flex justify-between text-emerald-600 font-semibold">
                              <span>Diskon / Potongan:</span>
                              <span className="font-mono">-{formatRupiah(bill.discount)}</span>
                            </div>
                          )}
                          <div className="flex justify-between text-slate-900 font-bold text-sm pt-2 border-t border-slate-200">
                            <span>Total Harus Dibayar:</span>
                            <span className="text-emerald-700 font-mono text-base">
                              {formatRupiah(bill.totalAmount)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-5">
                        <button
                          onClick={() => {
                            setSelectedPaymentForPay(bill);
                            setSelectedMethod('qris');
                          }}
                          className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 shadow-xs flex items-center justify-center gap-2 transition-colors cursor-pointer active:scale-98"
                        >
                          <CreditCard className="w-4 h-4 text-emerald-400" />
                          <span>Bayar Sekarang ({formatRupiah(bill.totalAmount)})</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Payment History & Digital Receipts Section */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Riwayat Pembayaran & Kuitansi Digital
                </h3>
                <p className="text-xs text-slate-500">
                  Daftar transaksi sewa yang telah terverifikasi lunas
                </p>
              </div>
              <span className="text-xs text-slate-500 font-medium">
                {paidPayments.length} Kuitansi Tercatat
              </span>
            </div>

            {paidPayments.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                Belum ada riwayat pembayaran yang tercatat lunas.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-100">
                    <tr>
                      <th className="p-3 pl-4">No. Invoice</th>
                      <th className="p-3">Periode Sewa</th>
                      <th className="p-3">Tanggal Bayar</th>
                      <th className="p-3">Metode</th>
                      <th className="p-3 text-right">Jumlah</th>
                      <th className="p-3 text-center">Status</th>
                      <th className="p-3 pr-4 text-center">Kuitansi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paidPayments.map((pay) => (
                      <tr key={pay.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="p-3 pl-4 font-mono font-bold text-slate-800">
                          {pay.invoiceNumber}
                        </td>
                        <td className="p-3 text-slate-700 font-medium">
                          {pay.monthPeriod}
                        </td>
                        <td className="p-3 text-slate-600">
                          {pay.paymentDate ? formatTanggalIndo(pay.paymentDate) : '-'}
                        </td>
                        <td className="p-3">
                          <span className="font-semibold uppercase text-slate-600 bg-slate-100 px-2 py-0.5 rounded text-[10px]">
                            {pay.paymentMethod || 'Transfer'}
                          </span>
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-slate-900">
                          {formatRupiah(pay.totalAmount)}
                        </td>
                        <td className="p-3 text-center">
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                            <Check className="w-3 h-3 text-emerald-600" />
                            LUNAS
                          </span>
                        </td>
                        <td className="p-3 pr-4 text-center">
                          <button
                            onClick={() => setSelectedReceipt(pay)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                          >
                            <FileText className="w-3 h-3" />
                            <span>Lihat Kuitansi</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT: ROOM & INVENTORY */}
      {portalTab === 'room' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Building className="w-4 h-4 text-emerald-600" />
              Spesifikasi Unit Kamar {currentTenant.roomNumber}
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 block text-[10px]">Lantai</span>
                <span className="font-bold text-slate-800 text-sm">Lantai {currentRoom?.floor || 1}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 block text-[10px]">Dimensi Luas</span>
                <span className="font-bold text-slate-800 text-sm">{currentRoom?.size || '3 x 4 m'}</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-400 block text-[10px]">Tipe Kamar</span>
                <span className="font-bold text-slate-800 text-sm">{currentRoom?.type || 'Standard'}</span>
              </div>
            </div>

            <div>
              <span className="text-xs font-semibold text-slate-700 block mb-2">
                Fasilitas Termasuk dalam Kamar:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {currentRoom?.facilities.map((fac, idx) => (
                  <span
                    key={idx}
                    className="text-xs font-medium px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200"
                  >
                    ✓ {fac}
                  </span>
                ))}
              </div>
            </div>

            {/* Fasilitas Umum Bersama */}
            <div className="pt-3 border-t border-slate-100">
              <span className="text-xs font-semibold text-slate-700 block mb-2">
                Fasilitas Bersama Seluruh Penghuni Kost:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(config.commonFacilities || [
                  'Parkiran Luas (Motor & Mobil berkanopi & CCTV)',
                  'Dapur Bersama (Kompor, Kulkas, Dispenser Galon)',
                  'Ruang Tamu & Gazebo Santai Penerimaan Tamu',
                ]).map((cf, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-purple-50/60 border border-purple-100 text-xs text-purple-900 font-medium flex items-center gap-2"
                  >
                    <span className="w-2 h-2 rounded-full bg-purple-500 shrink-0" />
                    <span>{cf}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Inventory Inspection inside room */}
            <div className="pt-4 border-t border-slate-100">
              <h4 className="text-xs font-bold text-slate-800 mb-2">
                Inventaris & Aset Perlengkapan Kamar ({roomInventory.length} Barang):
              </h4>
              {roomInventory.length === 0 ? (
                <p className="text-xs text-slate-400">Belum ada catatan inventaris khusus kamar ini.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {roomInventory.map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-xl border border-slate-200 text-xs flex items-center justify-between"
                    >
                      <div>
                        <span className="font-bold text-slate-800 block">{item.itemName}</span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {item.brandModel || item.category}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          item.condition === 'good' ? 'bg-emerald-100 text-emerald-800' :
                          item.condition === 'damaged' ? 'bg-red-50 text-red-700 border border-red-200' :
                          'bg-amber-100 text-amber-800'
                        }`}>
                          {item.condition === 'good' ? 'Kondisi Baik' : item.condition === 'damaged' ? 'Rusak' : 'Perlu Servis'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedReportItemId(item.id);
                            setPortalTab('damage-report');
                          }}
                          className="text-[10px] font-semibold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-lg border border-slate-200 transition-colors flex items-center gap-1 cursor-pointer"
                          title="Laporkan kendala/kerusakan barang ini"
                        >
                          <Wrench className="w-2.5 h-2.5 text-slate-500" />
                          <span>Lapor</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-emerald-600" />
              Informasi Masa Sewa
            </h3>
            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Mulai Check-In:</span>
                <span className="font-bold text-slate-800">{currentTenant.startDate}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Durasi Kontrak:</span>
                <span className="font-bold text-slate-800">{currentTenant.leaseDurationMonths || 6} Bulan</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Berakhir Pada:</span>
                <span className="font-bold text-emerald-700">{currentTenant.leaseEndDate || '-'}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500">Deposit Jaminan:</span>
                <span className="font-bold font-mono text-slate-800">
                  {formatRupiah(currentTenant.depositAmount)}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 space-y-1">
              <span className="font-bold block">💡 Perpanjangan Kontrak:</span>
              <p>
                Konfirmasi perpanjangan sewa disarankan dilakukan minimal 2 minggu sebelum tanggal kontrak habis.
              </p>
            </div>

            {/* QRIS Sewa Kamar Card (Uploaded by Admin) */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                  <QrCode className="w-3.5 h-3.5 text-slate-600" />
                  <span>QRIS Sewa Kamar Ini</span>
                </span>
                <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full border border-emerald-300">
                  Resmi Pengelola
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Sewa kamar Rp {formatRupiah(currentTenant.monthlyRate).replace('Rp\u00a0', '')} / bln dapat dibayar dengan scan QRIS resmi di bawah:
              </p>
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 flex flex-col items-center">
                <div
                  className="w-32 aspect-[3/4] bg-white p-1.5 rounded-lg border border-slate-200 shadow-2xs cursor-pointer hover:scale-102 transition-transform overflow-hidden flex items-center justify-center"
                  onClick={() => setZoomQris(true)}
                  title="Perbesar QRIS"
                >
                  <img
                    src={config.qrisImageUrl || '/qris.svg'}
                    alt="QRIS Sewa Kamar"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="w-full mt-2 pt-1.5 border-t border-slate-200 flex items-center justify-between text-[10px]">
                  <span className="font-mono text-slate-600 font-bold truncate">NMID: {config.qrisNmid || 'ID1026486772746'}</span>
                  <button
                    type="button"
                    onClick={handleCopyNmid}
                    className="text-slate-700 font-bold hover:underline"
                  >
                    {copiedNmid ? 'Tersalin' : 'Salin'}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setZoomQris(true)}
                  className="py-1.5 px-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Perbesar</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadQris}
                  className="py-1.5 px-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>Unduh</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: LAPOR BARANG RUSAK (TERHUBUNG KE INVENTARIS ADMIN) */}
      {portalTab === 'damage-report' && (
        <div className="space-y-6">
          {/* Info Banner */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start sm:items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center shrink-0 border border-slate-200">
                <Wrench className="w-5 h-5 text-slate-700" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-slate-900">
                    Lapor Kerusakan Barang / Fasilitas Kamar {currentTenant.roomNumber}
                  </h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                    Terhubung ke Inventaris Admin
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Laporan Anda akan otomatis tercatat di data inventaris pengelola dan riwayat pemeliharaan kost untuk ditindaklanjuti.
                </p>
              </div>
            </div>

            <a
              href={getDamageReportWaLink(
                selectedReportItemId && selectedReportItemId !== 'custom'
                  ? (roomInventory.find((i) => i.id === selectedReportItemId)?.itemName || 'Barang Fasilitas')
                  : (customReportItemName || 'Fasilitas Kamar'),
                reportDamageDesc || 'Ada barang/fasilitas yang mengalami kendala'
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-2 transition-all shrink-0 cursor-pointer shadow-xs"
            >
              <MessageSquare className="w-3.5 h-3.5 text-emerald-400" />
              <span>Hubungi Pak Memed (WA)</span>
            </a>
          </div>

          {/* Feedback messages */}
          {reportSuccessBanner && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-start gap-3 animate-in fade-in-50">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Laporan Berhasil Dikirim!</p>
                <p className="mt-0.5 text-emerald-800">{reportSuccessBanner}</p>
              </div>
            </div>
          )}

          {reportErrorBanner && (
            <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-3 animate-in fade-in-50">
              <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Perhatian</p>
                <p className="mt-0.5 text-red-800">{reportErrorBanner}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Form Input Laporan Kerusakan */}
            <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Hammer className="w-4 h-4 text-slate-700" />
                  <span>Formulir Laporan Kendala / Kerusakan</span>
                </h3>
                <span className="text-[11px] text-slate-400 font-mono">
                  Kamar {currentTenant.roomNumber} · {currentTenant.fullName}
                </span>
              </div>

              <form onSubmit={handleTenantReportDamage} className="space-y-4">
                {/* 1. Pilih Fasilitas */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Pilih Barang / Fasilitas yang Rusak: <span className="text-slate-900">*</span>
                  </label>
                  <select
                    value={selectedReportItemId}
                    onChange={(e) => setSelectedReportItemId(e.target.value)}
                    className="w-full text-xs p-3 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-800"
                  >
                    <option value="">-- Pilih dari Fasilitas Kamar {currentTenant.roomNumber} --</option>
                    {roomInventory.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.itemName} ({item.brandModel || item.category}) - Kondisi: {item.condition === 'good' ? 'Baik' : item.condition === 'damaged' ? 'Rusak' : 'Perlu Servis'}
                      </option>
                    ))}
                    <option value="custom">+ Barang / Fasilitas Lainnya (Ketik Manual)</option>
                  </select>
                </div>

                {/* If custom or no item selected, show text field */}
                {selectedReportItemId === 'custom' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1">
                      Nama Fasilitas / Barang: <span className="text-slate-900">*</span>
                    </label>
                    <input
                      type="text"
                      value={customReportItemName}
                      onChange={(e) => setCustomReportItemName(e.target.value)}
                      placeholder="Contoh: Kran Wastafel, Lampu Kamar Mandi, Saklar Listrik, Gagang Pintu"
                      className="w-full text-xs p-3 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-800"
                    />
                  </div>
                )}

                {/* 2. Tingkat Kerusakan / Kondisi */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Tingkat Kendala:
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <label
                      className={`p-3 rounded-xl border text-xs cursor-pointer flex items-center gap-2 transition-all ${
                        reportCondition === 'damaged'
                          ? 'border-slate-900 bg-slate-50 font-bold text-slate-900'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="reportCondition"
                        value="damaged"
                        checked={reportCondition === 'damaged'}
                        onChange={() => setReportCondition('damaged')}
                        className="text-slate-900 focus:ring-slate-800"
                      />
                      <span>Rusak / Tidak Berfungsi</span>
                    </label>

                    <label
                      className={`p-3 rounded-xl border text-xs cursor-pointer flex items-center gap-2 transition-all ${
                        reportCondition === 'fair'
                          ? 'border-slate-900 bg-slate-50 font-bold text-slate-900'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <input
                        type="radio"
                        name="reportCondition"
                        value="fair"
                        checked={reportCondition === 'fair'}
                        onChange={() => setReportCondition('fair')}
                        className="text-slate-900 focus:ring-slate-800"
                      />
                      <span>Perlu Servis / Gejala Kendala</span>
                    </label>
                  </div>
                </div>

                {/* 3. Deskripsi Kerusakan */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-1">
                    Rincian Kerusakan &amp; Letak Kendala: <span className="text-slate-900">*</span>
                  </label>
                  <textarea
                    rows={4}
                    value={reportDamageDesc}
                    onChange={(e) => setReportDamageDesc(e.target.value)}
                    placeholder="Jelaskan secara jelas apa yang rusak atau tidak berfungsi. Contoh: Kran wastafel bocor air menetes terus sejak tadi malam, mohon teknisi mengecek karet seal-nya."
                    className="w-full text-xs p-3 rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-800 resize-none leading-relaxed"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Semakin detail penjelasan Anda, semakin cepat pengelola membawa suku cadang pengganti yang tepat.
                  </p>
                </div>

                {/* Action Buttons */}
                <div className="pt-2 flex flex-col sm:flex-row items-center gap-3">
                  <button
                    type="submit"
                    disabled={isSubmittingReport}
                    className="w-full sm:flex-1 py-3 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSubmittingReport ? 'Menyimpan ke Inventaris...' : 'Kirim Laporan ke Inventaris Admin'}</span>
                  </button>

                  <a
                    href={getDamageReportWaLink(
                      selectedReportItemId && selectedReportItemId !== 'custom'
                        ? (roomInventory.find((i) => i.id === selectedReportItemId)?.itemName || 'Barang Fasilitas')
                        : (customReportItemName || 'Fasilitas Kamar'),
                      reportDamageDesc || 'Ada kendala fasilitas'
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto py-3 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Kirim via WA Pak Memed</span>
                  </a>
                </div>
              </form>
            </div>

            {/* Riwayat / Status Laporan Kerusakan Kamar Ini */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-600" />
                  <span>Riwayat Laporan Kamar Ini</span>
                </h3>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {roomReportedItems.length} Catatan
                </span>
              </div>

              {roomReportedItems.length === 0 ? (
                <div className="text-center py-8 px-4 rounded-xl bg-slate-50 border border-slate-100 space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                  <p className="text-xs font-bold text-slate-800">Semua Fasilitas Terpantau Baik</p>
                  <p className="text-[11px] text-slate-500">
                    Belum ada laporan kerusakan aktif untuk Kamar {currentTenant.roomNumber}.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {roomReportedItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="font-bold text-slate-900 block">{item.itemName}</span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            Kode Aset: {item.assetCode}
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            item.condition === 'damaged'
                              ? 'bg-red-50 text-red-700 border border-red-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {item.condition === 'damaged' ? 'Rusak' : 'Perlu Servis'}
                        </span>
                      </div>

                      {item.reportedByTenant && (
                        <div className="p-2 rounded-lg bg-white border border-slate-200/80 text-[11px] space-y-1">
                          <div className="flex justify-between text-slate-500 text-[10px]">
                            <span>Pelapor: {item.reportedByTenant.tenantName}</span>
                            <span>{item.reportedByTenant.reportDate}</span>
                          </div>
                          <p className="text-slate-800 italic">
                            "{item.reportedByTenant.description}"
                          </p>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                        <span className="flex items-center gap-1 text-emerald-700 font-medium">
                          <CheckCircle2 className="w-3 h-3" />
                          Tercatat di Inventaris Admin
                        </span>
                        <span>{item.lastCheckedDate}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-1">
                <span className="font-bold text-slate-800 block">ℹ️ Alur Penanganan:</span>
                <p>
                  Setelah laporan dikirim, data otomatis masuk ke tabel Fasilitas Admin. Petugas akan segera memeriksa dan menindaklanjuti.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: ANNOUNCEMENTS & BROADCAST */}
      {portalTab === 'announcements' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Megaphone className="w-5 h-5 text-slate-800" />
                <span>Papan Pengumuman & Broadcast Kost</span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                  {relevantAnnouncements.length} Pesan Aktif
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pengumuman resmi dan informasi penting dari Pengelola Kost Putri Dewi untuk kenyamanan bersama.
              </p>
            </div>

            <a
              href={getAdminWaLink()}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 transition-all shrink-0"
            >
              <MessageSquare className="w-4 h-4 text-emerald-600" />
              <span>Ada Pertanyaan? Hubungi Pengelola</span>
            </a>
          </div>

          {/* Official QRIS Channel Announcement Card */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div
                className="w-14 h-14 bg-white p-1 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-center shrink-0 cursor-pointer hover:scale-105 transition-all"
                onClick={() => setZoomQris(true)}
                title="Perbesar QRIS"
              >
                <img
                  src={config.qrisImageUrl || '/qris.svg'}
                  alt="QRIS Kost Putri Dewi"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-xl"
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-slate-900">Saluran QRIS Resmi Pembayaran Kost</h4>
                  <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full">
                    Diupload Pengelola
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Hindari penipuan. Pastikan seluruh pembayaran sewa hanya ditujukan ke QRIS resmi ber-NMID <b className="font-mono">{config.qrisNmid || 'ID1026486772746'}</b> atas nama <b>{config.name}</b>.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setZoomQris(true)}
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Scan / Perbesar</span>
              </button>
            </div>
          </div>

          {relevantAnnouncements.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs">
              <Megaphone className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-sm font-bold text-slate-700">Belum Ada Pesan Broadcast</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                Saat ini tidak ada pengumuman mendesak. Seluruh fasilitas dan operasional kost berjalan normal.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {relevantAnnouncements.map((ann) => {
                const isUrgent = ann.category === 'urgent';
                const isMaintenance = ann.category === 'maintenance';
                const isSecurity = ann.category === 'security';
                const isPayment = ann.category === 'payment';

                // WhatsApp ask link about this specific announcement
                const askWaLink = () => {
                  const clean = config.phone.replace(/\D/g, '').startsWith('0')
                    ? '62' + config.phone.replace(/\D/g, '').slice(1)
                    : config.phone.replace(/\D/g, '');
                  const msg = `Halo Pengelola Kost Putri Dewi, saya ${currentTenant.fullName} (Kamar ${currentTenant.roomNumber}). Mau menanyakan mengenai pengumuman "${ann.title}"...`;
                  return `https://wa.me/${clean}?text=${encodeURIComponent(msg)}`;
                };

                return (
                  <div
                    key={ann.id}
                    className={`p-5 rounded-2xl border transition-all shadow-xs ${
                      isUrgent
                        ? 'bg-red-50/50 border-red-200 border-l-4 border-l-red-500'
                        : isMaintenance
                        ? 'bg-amber-50/50 border-amber-200 border-l-4 border-l-amber-500'
                        : isSecurity
                        ? 'bg-purple-50/50 border-purple-200 border-l-4 border-l-purple-500'
                        : isPayment
                        ? 'bg-emerald-50/50 border-emerald-200 border-l-4 border-l-emerald-500'
                        : 'bg-white border-slate-200 border-l-4 border-l-blue-500'
                    }`}
                  >
                    <div className="space-y-3">
                      {/* Meta Tags */}
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        {ann.isPinned && (
                          <span className="inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 border border-amber-300">
                            <Pin className="w-3 h-3 fill-amber-600 text-amber-600" />
                            <span>Pengumuman Prioritas</span>
                          </span>
                        )}

                        <span
                          className={`inline-flex items-center gap-1 font-semibold px-2.5 py-0.5 rounded-md border ${
                            isUrgent
                              ? 'bg-red-100 text-red-800 border-red-300'
                              : isMaintenance
                              ? 'bg-amber-100 text-amber-800 border-amber-300'
                              : isSecurity
                              ? 'bg-purple-100 text-purple-800 border-purple-300'
                              : isPayment
                              ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                              : 'bg-blue-100 text-blue-800 border-blue-300'
                          }`}
                        >
                          {ann.category === 'urgent' && '🚨 Mendesak'}
                          {ann.category === 'maintenance' && '🔧 Pemeliharaan Fasilitas'}
                          {ann.category === 'security' && '🛡️ Tata Tertib & Keamanan'}
                          {ann.category === 'payment' && '💳 Info Sewa & Pembayaran'}
                          {ann.category === 'event' && '🎉 Kegiatan Bersama'}
                          {ann.category === 'general' && '📢 Informasi Umum'}
                        </span>

                        <span className="inline-flex items-center gap-1 text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                          Sasaran: {ann.targetAudience === 'all' ? 'Semua Kamar' : ann.targetAudience === 'floor1' ? 'Lantai 1' : 'Lantai 2'}
                        </span>

                        <span className="text-slate-400 font-mono text-[10px] ml-auto">
                          {ann.createdAt} WIB
                        </span>
                      </div>

                      {/* Announcement Title */}
                      <h3 className="text-base font-bold text-slate-900 leading-snug">
                        {ann.title}
                      </h3>

                      {/* Announcement Body */}
                      <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line bg-white/80 p-3.5 rounded-xl border border-slate-200/70">
                        {ann.content}
                      </div>

                      {/* Footer Actions */}
                      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500">
                        <div className="flex items-center gap-1.5">
                          <span>Diumumkan oleh:</span>
                          <span className="font-semibold text-slate-800">{ann.author}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <a
                            href={askWaLink()}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>Tanya Pengelola via WA</span>
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB CONTENT: RULES & CONTACT */}
      {portalTab === 'contact' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Tata Tertib &amp; Peraturan Kost</span>
              </h3>
              {config.situationalModeName && (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
                  Mode: {config.situationalModeName}
                </span>
              )}
            </div>

            {/* Situational Notice from Owner (Pak Memed) */}
            {config.situationalNotice && (
              <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 text-xs space-y-1.5 shadow-2xs">
                <div className="flex items-center gap-1.5 font-bold text-amber-950">
                  <Megaphone className="w-3.5 h-3.5 text-amber-600" />
                  <span>Maklumat Suasana Khusus dari Pemilik Kost (Pak Memed)</span>
                </div>
                <p className="text-amber-900 text-xs leading-relaxed">
                  {config.situationalNotice}
                </p>
                {config.rulesLastUpdated && (
                  <span className="text-[10px] text-amber-700 block">
                    Diperbarui oleh Pemilik: {config.rulesLastUpdated}
                  </span>
                )}
              </div>
            )}

            <div className="space-y-2 text-xs text-slate-600">
              {config.rules.map((rule, idx) => (
                <div key={idx} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100/70 transition-colors">
                  <span className="w-5 h-5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed text-slate-800">{rule}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Phone className="w-4 h-4 text-emerald-600" />
              Kontak Pengelola & Bantuan Darurat
            </h3>
            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl border border-slate-200 space-y-1">
                <span className="text-slate-400 block text-[10px]">Alamat Kost</span>
                <p className="font-semibold text-slate-800">{config.address}</p>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 space-y-1">
                <span className="text-slate-400 block text-[10px]">Contact Person (Pemilik Kost)</span>
                <p className="font-bold text-slate-900 text-sm">Pak Memed</p>
                <p className="font-bold text-emerald-700 font-mono">{config.phone || '085117242758'}</p>
                <a
                  href={getAdminWaLink()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Hubungi Pak Memed via WhatsApp</span>
                </a>
              </div>
            </div>
          </div>

          {/* QRIS Resmi Rekening Kost (Uploaded by Admin) */}
          <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div
                className="w-16 h-16 sm:w-20 sm:h-20 bg-white p-1 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-center shrink-0 cursor-pointer hover:scale-105 transition-transform"
                onClick={() => setZoomQris(true)}
                title="Perbesar QRIS"
              >
                <img
                  src={config.qrisImageUrl || '/qris.svg'}
                  alt="QRIS Resmi Rekening Kost"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain rounded-xl"
                />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm sm:text-base font-bold text-slate-900">QRIS Resmi Pembayaran Kost</h4>
                  <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full">
                    Diupload Pengelola
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  NMID: <b className="font-mono text-slate-800">{config.qrisNmid || 'ID1026486772746'}</b> · Bank: <b>{config.bankAccount.bankName}</b> (No. Rek: <b className="font-mono">{config.bankAccount.accountNumber}</b> a/n {config.bankAccount.accountHolder})
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Foto QRIS ini diunggah langsung oleh pemilik kost untuk seluruh penghuni putri.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setZoomQris(true)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Perbesar QR</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadQris}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Gambar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CHECKOUT MODAL: SELF-SERVICE PAYMENT */}
      {selectedPaymentForPay && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Pembayaran Sewa Mandiri</h3>
                  <p className="text-[11px] text-slate-500 font-mono">
                    {selectedPaymentForPay.invoiceNumber} · {selectedPaymentForPay.monthPeriod}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedPaymentForPay(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Total Amount Banner */}
            <div className="p-4 bg-emerald-900 text-white flex items-center justify-between">
              <div>
                <span className="text-[11px] text-emerald-200 block">Total Tagihan:</span>
                <span className="text-xl font-bold font-mono">
                  {formatRupiah(selectedPaymentForPay.totalAmount)}
                </span>
              </div>
              <div className="text-right text-[11px] text-emerald-200">
                <span>Kamar {currentTenant.roomNumber}</span>
                <span className="block">{currentTenant.fullName}</span>
              </div>
            </div>

            {/* Payment Method Tabs */}
            <div className="p-5 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-2">
                  Pilih Saluran Pembayaran:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedMethod('qris')}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      selectedMethod === 'qris'
                        ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500 text-emerald-900 font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <QrCode className="w-5 h-5 mx-auto mb-1 text-emerald-700" />
                    <span className="text-xs block">QRIS</span>
                    <span className="text-[9px] text-slate-400">Instan & Bebas Biaya</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedMethod('transfer')}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      selectedMethod === 'transfer'
                        ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500 text-emerald-900 font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <Building className="w-5 h-5 mx-auto mb-1 text-blue-700" />
                    <span className="text-xs block">Transfer Bank</span>
                    <span className="text-[9px] text-slate-400">BCA Manual</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedMethod('va')}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      selectedMethod === 'va'
                        ? 'border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500 text-emerald-900 font-bold'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <Receipt className="w-5 h-5 mx-auto mb-1 text-purple-700" />
                    <span className="text-xs block">Virtual Account</span>
                    <span className="text-[9px] text-slate-400">BCA / Mandiri</span>
                  </button>
                </div>
              </div>

              {/* METHOD 1: QRIS */}
              {selectedMethod === 'qris' && (
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 pb-2 border-b border-slate-200">
                    <span className="flex items-center gap-1.5">
                      <QrCode className="w-3.5 h-3.5 text-slate-600" />
                      <span>QRIS Nasional ({config.name})</span>
                    </span>
                    <span className="text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 text-[10px]">
                      Aktif & Siap Scan
                    </span>
                  </div>

                  {/* Real Official QRIS Card */}
                  <div className="max-w-[250px] mx-auto bg-white p-3 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center justify-center relative group">
                    {config.qrisImageUrl && config.qrisImageUrl.startsWith('data:') && (
                      <span className="mb-1.5 px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full border border-emerald-300">
                        Foto Asli Aktif
                      </span>
                    )}
                    <img
                      src={config.qrisImageUrl || '/qris.svg'}
                      alt="QRIS Pembayaran Resmi Kost"
                      referrerPolicy="no-referrer"
                      className="w-full h-auto object-contain rounded-xl cursor-pointer hover:scale-[1.02] transition-transform"
                      onClick={() => setZoomQris(true)}
                    />

                    <div className="w-full mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
                      <span className="font-mono text-slate-500 font-medium truncate">
                        NMID: {config.qrisNmid || 'ID1026486772746'}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyNmid}
                        className="text-slate-700 hover:text-slate-900 font-semibold flex items-center gap-0.5 shrink-0 cursor-pointer"
                      >
                        {copiedNmid ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedNmid ? 'Tersalin' : 'Salin'}</span>
                      </button>
                    </div>
                  </div>

                  {uploadFeedback && (
                    <div className="p-2 bg-emerald-50 border border-emerald-200 rounded-xl text-center text-[11px] text-emerald-800 font-semibold animate-in fade-in duration-200">
                      {uploadFeedback}
                    </div>
                  )}

                  {/* Action buttons: Download, Zoom & Upload Original */}
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleDownloadQris}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-100 shadow-xs transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-600" />
                      <span>Unduh QRIS</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setZoomQris(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors cursor-pointer"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                      <span>Perbesar QR</span>
                    </button>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-emerald-50 border border-emerald-300 rounded-lg text-emerald-700 hover:bg-emerald-100 shadow-xs transition-colors cursor-pointer">
                      <Upload className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Pasang Foto Asli QR</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadDirectQris}
                        className="hidden"
                      />
                    </label>
                    {config.qrisImageUrl && config.qrisImageUrl.startsWith('data:') && (
                      <button
                        type="button"
                        onClick={handleResetToStandardQris}
                        className="text-[11px] text-slate-500 hover:text-slate-800 underline block w-full text-center mt-1 cursor-pointer"
                      >
                        Reset ke QRIS Standar
                      </button>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Buka aplikasi <b>BCA Mobile, Livin, GoPay, OVO, ShopeePay, atau DANA</b> lalu scan kode QR di atas atau pilih dari galeri foto.
                  </p>
                </div>
              )}

              {/* METHOD 2: Bank Transfer */}
              {selectedMethod === 'transfer' && (
                <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-200 text-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-blue-900">{config.bankAccount.bankName}</span>
                    <button
                      type="button"
                      onClick={handleCopyBank}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-white px-2.5 py-1 rounded-lg border border-blue-300 hover:bg-blue-100 transition-colors"
                    >
                      {copiedBank ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedBank ? 'Tersalin!' : 'Salin Rekening'}</span>
                    </button>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Nomor Rekening:</span>
                    <span className="font-mono text-base font-bold text-slate-900 tracking-wider">
                      {config.bankAccount.accountNumber}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Atas Nama:</span>
                    <span className="font-semibold text-slate-800">
                      {config.bankAccount.accountHolder}
                    </span>
                  </div>
                </div>
              )}

              {/* METHOD 3: Virtual Account */}
              {selectedMethod === 'va' && (
                <div className="p-4 rounded-2xl bg-purple-50/50 border border-purple-200 text-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-purple-900">BCA / Mandiri Virtual Account</span>
                    <button
                      type="button"
                      onClick={handleCopyVa}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-purple-700 bg-white px-2.5 py-1 rounded-lg border border-purple-300 hover:bg-purple-100 transition-colors"
                    >
                      {copiedVa ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                      <span>{copiedVa ? 'Tersalin!' : 'Salin VA'}</span>
                    </button>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Nomor Virtual Account (Otomatis):</span>
                    <span className="font-mono text-base font-bold text-slate-900 tracking-wider">
                      88012{currentTenant.phone.replace(/\D/g, '').slice(-9)}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500">
                    Pembayaran akan diverifikasi otomatis oleh sistem dalam hitungan detik.
                  </p>
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Catatan Pembayaran (Opsional):
                </label>
                <input
                  type="text"
                  value={paymentNote}
                  onChange={(e) => setPaymentNote(e.target.value)}
                  placeholder="Contoh: Sudah transfer via BCA Mobile jam 10 pagi..."
                  className="w-full text-xs p-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>

              {/* Success Banner */}
              {paymentSuccess && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2 animate-in zoom-in-95">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                  <div>
                    <p className="font-bold">Pembayaran Berhasil Diverifikasi!</p>
                    <p className="text-[11px] text-emerald-700">Kuitansi digital resmi telah diterbitkan.</p>
                  </div>
                </div>
              )}

              {/* Confirm Button */}
              <button
                type="button"
                disabled={isProcessing || Boolean(paymentSuccess)}
                onClick={handleExecutePayment}
                className={`w-full py-3 rounded-xl text-xs font-bold text-white shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  isProcessing
                    ? 'bg-slate-400 cursor-not-allowed'
                    : 'bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98]'
                }`}
              >
                {isProcessing ? (
                  <>
                    <span className="animate-spin text-sm">⏳</span>
                    <span>Memproses Verifikasi Pembayaran...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Konfirmasi Saya Sudah Membayar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DIGITAL RECEIPT MODAL */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-emerald-600" />
                <h3 className="text-sm font-bold text-slate-900">Kuitansi Pembayaran Resmi</h3>
              </div>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-3 font-mono">
              <div className="text-center pb-2 border-b border-slate-200">
                <h4 className="font-bold text-slate-900 text-sm font-sans">{config.name}</h4>
                <p className="text-[10px] text-slate-500 font-sans">{config.address}</p>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-500">No. Bukti / Invoice:</span>
                <span className="font-bold text-slate-900">{selectedReceipt.invoiceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Nama Penghuni:</span>
                <span className="font-bold text-slate-900">{selectedReceipt.tenantName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Kamar:</span>
                <span className="font-bold text-slate-900">Kamar {selectedReceipt.roomNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Periode Sewa:</span>
                <span className="font-bold text-slate-900">{selectedReceipt.monthPeriod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tanggal Lunas:</span>
                <span className="font-bold text-slate-900">
                  {selectedReceipt.paymentDate ? formatTanggalIndo(selectedReceipt.paymentDate) : '-'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Metode Bayar:</span>
                <span className="font-bold uppercase text-slate-900">
                  {selectedReceipt.paymentMethod || 'TRANSFER'}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-200 flex justify-between text-sm font-bold text-emerald-800">
                <span>Total Lunas:</span>
                <span>{formatRupiah(selectedReceipt.totalAmount)}</span>
              </div>

              <div className="pt-1 text-[10px] text-slate-600 font-sans italic">
                Terbilang: #{angkaTerbilang(selectedReceipt.totalAmount)}#
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  exportInvoiceReceiptPdf({
                    config,
                    payment: selectedReceipt,
                    tenant: currentTenant,
                    room: currentRoom,
                    generatedBy: 'Portal Mandiri Penghuni Kost Putri Dewi',
                  });
                }}
                className="w-full sm:flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Kuitansi PDF</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.print();
                  } catch {
                    exportInvoiceReceiptPdf({
                      config,
                      payment: selectedReceipt,
                      tenant: currentTenant,
                      room: currentRoom,
                    });
                  }
                }}
                className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>Cetak</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-semibold"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QRIS Fullscreen / Zoom Modal */}
      {zoomQris && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setZoomQris(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl relative animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setZoomQris(false)}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-[10px] font-semibold tracking-wider uppercase text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                QRIS Standar Pembayaran Nasional
              </span>
              <h3 className="text-base font-bold text-slate-900 mt-1">{config.name}</h3>
              <div className="flex items-center justify-center gap-2 mt-1">
                <p className="text-xs text-slate-600 font-mono font-bold">NMID: {config.qrisNmid || 'ID1026486772746'}</p>
                <button
                  type="button"
                  onClick={handleCopyNmid}
                  className="text-slate-700 hover:text-slate-900 text-[10px] font-semibold flex items-center gap-0.5 cursor-pointer"
                >
                  {copiedNmid ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedNmid ? 'Tersalin' : 'Salin'}</span>
                </button>
              </div>
            </div>

            <div className="bg-white p-3 rounded-2xl border-2 border-slate-200 shadow-inner">
              <span className="inline-block mb-2 px-2.5 py-0.5 bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded-full border border-emerald-300">
                {config.qrisImageUrl && config.qrisImageUrl.startsWith('data:') ? 'Foto Asli WhatsApp dari Pengelola' : 'Barcode Standar Bank Indonesia'}
              </span>
              <img
                src={config.qrisImageUrl || '/qris.svg'}
                alt="QRIS Pembayaran Resmi Kost"
                referrerPolicy="no-referrer"
                className="w-full h-auto object-contain rounded-xl max-h-[360px] mx-auto"
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleDownloadQris}
                  className="flex-1 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Simpan Gambar</span>
                </button>
                <button
                  type="button"
                  onClick={() => setZoomQris(false)}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { useKost } from '../context/KostContext';
import { THEME_PRESETS } from '../utils/themeStyles';
import {
  X,
  LogIn,
  KeyRound,
  ShieldCheck,
  Phone,
  User,
  Building,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ArrowRight,
  Receipt,
  Lock,
} from 'lucide-react';

interface TenantLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess?: () => void;
}

export const TenantLoginModal: React.FC<TenantLoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess,
}) => {
  const { tenants, payments, loginAsTenant, themeTemplate, config } = useKost();
  const theme = THEME_PRESETS[themeTemplate];

  const [activeTab, setActiveTab] = useState<'quick' | 'phone' | 'nik'>('quick');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [roomNumber, setRoomNumber] = useState('');
  const [nikInput, setNikInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  if (!isOpen) return null;

  // Active tenants
  const activeTenants = tenants.filter((t) => t.isActive);

  // Helper to check if tenant has unpaid bills
  const getTenantBillsSummary = (tenantId: string) => {
    const tenantPayments = payments.filter((p) => p.tenantId === tenantId);
    const unpaid = tenantPayments.filter((p) => p.status === 'pending' || p.status === 'overdue');
    return {
      totalUnpaid: unpaid.length,
      hasOverdue: unpaid.some((p) => p.status === 'overdue'),
      unpaidAmount: unpaid.reduce((sum, p) => sum + p.totalAmount, 0),
    };
  };

  const handleSelectTenant = (tenantId: string) => {
    setErrorMsg('');
    const res = loginAsTenant(tenantId);
    if (res.success) {
      setSuccessMsg(res.message);
      setTimeout(() => {
        setSuccessMsg('');
        onClose();
        if (onLoginSuccess) onLoginSuccess();
      }, 700);
    } else {
      setErrorMsg(res.message);
    }
  };

  const handlePhoneLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanInputPhone = phoneNumber.trim().replace(/\D/g, '');
    const cleanRoom = roomNumber.trim();

    if (!cleanInputPhone) {
      setErrorMsg('Harap masukkan nomor WhatsApp / HP yang terdaftar.');
      return;
    }

    const matched = activeTenants.find((t) => {
      const tPhone = t.phone.replace(/\D/g, '');
      const matchPhone = tPhone.endsWith(cleanInputPhone) || cleanInputPhone.endsWith(tPhone) || tPhone === cleanInputPhone;
      if (cleanRoom) {
        return matchPhone && t.roomNumber.toLowerCase() === cleanRoom.toLowerCase();
      }
      return matchPhone;
    });

    if (matched) {
      handleSelectTenant(matched.id);
    } else {
      setErrorMsg(
        'Nomor WhatsApp atau kamar tidak cocok dengan penghuni aktif terdaftar. Silakan gunakan tab Masuk Cepat (Demo) di atas.'
      );
    }
  };

  const handleNikLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanNik = nikInput.trim().replace(/\D/g, '');
    const cleanRoom = roomNumber.trim();

    if (!cleanNik) {
      setErrorMsg('Harap masukkan NIK KTP yang terdaftar.');
      return;
    }

    const matched = activeTenants.find((t) => {
      const matchNik = t.nik.replace(/\D/g, '').endsWith(cleanNik) || t.nik.replace(/\D/g, '') === cleanNik;
      if (cleanRoom) {
        return matchNik && t.roomNumber.toLowerCase() === cleanRoom.toLowerCase();
      }
      return matchNik;
    });

    if (matched) {
      handleSelectTenant(matched.id);
    } else {
      setErrorMsg('Data NIK atau kamar tidak ditemukan. Silakan periksa kembali atau pilih akun cepat demo.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className={`w-full max-w-lg ${theme.cardBg} rounded-2xl shadow-2xl border ${theme.cardBorder} overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-150`}>
        {/* Header */}
        <div className={`p-5 border-b ${theme.cardBorder} flex items-center justify-between ${theme.accentLight}`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl ${theme.accentBg} text-white flex items-center justify-center shadow-xs`}>
              <LogIn className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className={`text-base font-bold ${theme.textPrimary}`}>Portal Penghuni Kos</h2>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-emerald-100 text-emerald-800 border border-emerald-300">
                  Bayar Tagihan Mandiri
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Masuk untuk cek tagihan sewa, bayar via QRIS/Transfer, dan unduh kuitansi digital
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Selection */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-semibold">
          <button
            onClick={() => {
              setActiveTab('quick');
              setErrorMsg('');
            }}
            className={`flex-1 py-3 px-3 flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
              activeTab === 'quick'
                ? 'border-emerald-600 text-emerald-800 bg-white font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Pilih Akun Cepat (Demo)</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('phone');
              setErrorMsg('');
            }}
            className={`flex-1 py-3 px-3 flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
              activeTab === 'phone'
                ? 'border-emerald-600 text-emerald-800 bg-white font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Phone className="w-3.5 h-3.5" />
            <span>No. WhatsApp & Kamar</span>
          </button>
          <button
            onClick={() => {
              setActiveTab('nik');
              setErrorMsg('');
            }}
            className={`flex-1 py-3 px-3 flex items-center justify-center gap-1.5 border-b-2 transition-all cursor-pointer ${
              activeTab === 'nik'
                ? 'border-emerald-600 text-emerald-800 bg-white font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>NIK & Kamar</span>
          </button>
        </div>

        {/* Alerts */}
        {errorMsg && (
          <div className="p-3 mx-5 mt-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 mx-5 mt-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span className="font-semibold">{successMsg} Membuka portal...</span>
          </div>
        )}

        <div className="p-5">
          {/* TAB 1: Quick One-Click Tenant Selection */}
          {activeTab === 'quick' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-medium">Pilih salah satu penghuni di bawah ini:</span>
                <span className="text-[11px] text-emerald-600 font-semibold bg-emerald-50 px-2 py-0.5 rounded">
                  {activeTenants.length} Akun Tersedia
                </span>
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                {activeTenants.map((t) => {
                  const billSummary = getTenantBillsSummary(t.id);
                  return (
                    <button
                      key={t.id}
                      onClick={() => handleSelectTenant(t.id)}
                      className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition-all flex items-center justify-between gap-3 group cursor-pointer bg-white shadow-2xs hover:shadow-sm"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-slate-700 text-xs group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                          {t.roomNumber}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-xs text-slate-900 group-hover:text-emerald-800 transition-colors">
                              {t.fullName}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 font-medium">
                              Kamar {t.roomNumber}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 font-mono">
                            WA: {t.phone} · {t.occupation}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        {billSummary.totalUnpaid > 0 ? (
                          <div className="flex flex-col items-end">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                                billSummary.hasOverdue
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-amber-100 text-amber-700'
                              }`}
                            >
                              <Receipt className="w-2.5 h-2.5" />
                              {billSummary.totalUnpaid} Tagihan Aktif
                            </span>
                            <span className="text-[10px] text-slate-500 mt-0.5">
                              Rp {billSummary.unpaidAmount.toLocaleString('id-ID')}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            Lunas Terbayar
                          </span>
                        )}
                        <span className="text-[10px] font-semibold text-emerald-600 group-hover:underline flex items-center gap-0.5 justify-end mt-1">
                          Masuk <ArrowRight className="w-2.5 h-2.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Sistem otomatis mengautentikasi sesi JWT untuk peran <b>TENANT</b> dengan akses terisolasi hanya pada data tagihan kamar bersangkutan.
                </span>
              </div>
            </div>
          )}

          {/* TAB 2: Phone + Room Number Form */}
          {activeTab === 'phone' && (
            <form onSubmit={handlePhoneLogin} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Nomor HP / WhatsApp Terdaftar <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="Contoh: 081234567891"
                    className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                    required
                  />
                </div>
                <p className="text-[10px] text-slate-400 mt-1">
                  Nomor yang didaftarkan pengelola saat pertama kali check-in kos.
                </p>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Nomor Kamar (Opsional)
                </label>
                <div className="relative">
                  <Building className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="Contoh: 101, 102, 201"
                    className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
                💡 <b>Tips Pengujian Demo:</b> Gunakan nomor <code>081234567891</code> (Amanda Putri - Kamar 102) atau <code>081234567890</code> (Rizky - Kamar 101).
              </div>

              <button
                type="submit"
                className={`w-full py-2.5 text-xs font-semibold text-white rounded-xl ${theme.accentBg} ${theme.accentHover} shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer`}
              >
                <LogIn className="w-4 h-4" />
                <span>Masuk ke Portal Tagihan</span>
              </button>
            </form>
          )}

          {/* TAB 3: NIK + Room Number Form */}
          {activeTab === 'nik' && (
            <form onSubmit={handleNikLogin} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Nomor NIK KTP (16 Digit atau 4 Digit Terakhir) <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={nikInput}
                    onChange={(e) => setNikInput(e.target.value)}
                    placeholder="Contoh: 327301... atau 4 digit belakang"
                    className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Nomor Kamar <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Building className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    placeholder="Contoh: 101, 102, 201"
                    className="w-full text-xs pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 font-mono"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className={`w-full py-2.5 text-xs font-semibold text-white rounded-xl ${theme.accentBg} ${theme.accentHover} shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer`}
              >
                <LogIn className="w-4 h-4" />
                <span>Verifikasi NIK & Masuk</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

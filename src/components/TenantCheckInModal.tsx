import React, { useState, useEffect } from 'react';
import { useKost } from '../context/KostContext';
import { formatRupiah } from '../utils/security';
import {
  X,
  UserPlus,
  Building,
  Calendar,
  CreditCard,
  Phone,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';

interface TenantCheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
  preSelectedRoomId?: string;
  onSuccess?: (tenantName: string, roomNumber: string) => void;
}

export const TenantCheckInModal: React.FC<TenantCheckInModalProps> = ({
  isOpen,
  onClose,
  preSelectedRoomId,
  onSuccess,
}) => {
  const { rooms, addTenant } = useKost();

  const availableRooms = rooms.filter(
    (r) => r.status === 'available' || r.status === 'reserved' || r.id === preSelectedRoomId
  );

  const [roomId, setRoomId] = useState<string>('');
  const [fullName, setFullName] = useState('');
  const [nik, setNik] = useState('');
  const [phone, setPhone] = useState('');
  const [occupation, setOccupation] = useState('');
  const [institution, setInstitution] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [leaseDurationMonths, setLeaseDurationMonths] = useState<number>(6);
  const [monthlyRate, setMonthlyRate] = useState<number>(1000000);
  const [depositAmount, setDepositAmount] = useState<number>(500000);
  const [dueDay, setDueDay] = useState<number>(5);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync room price when room changes
  useEffect(() => {
    if (preSelectedRoomId) {
      setRoomId(preSelectedRoomId);
      const target = rooms.find((r) => r.id === preSelectedRoomId);
      if (target) {
        setMonthlyRate(target.priceMonthly);
      }
    } else if (availableRooms.length > 0 && !roomId) {
      setRoomId(availableRooms[0].id);
      setMonthlyRate(availableRooms[0].priceMonthly);
    }
  }, [preSelectedRoomId, rooms]);

  const handleRoomSelect = (selectedId: string) => {
    setRoomId(selectedId);
    const target = rooms.find((r) => r.id === selectedId);
    if (target) {
      setMonthlyRate(target.priceMonthly);
    }
  };

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanNik = nik.replace(/[^0-9]/g, '');
    if (cleanNik.length < 10) {
      setErrorMsg('Nomor NIK KTP minimal 10 digit angka.');
      return;
    }

    const cleanPhone = phone.replace(/[^0-9]/g, '');
    if (cleanPhone.length < 9) {
      setErrorMsg('Nomor WhatsApp tidak valid (minimal 9 digit).');
      return;
    }

    if (!fullName.trim()) {
      setErrorMsg('Nama lengkap penghuni wajib diisi.');
      return;
    }

    if (!emergencyPhone.trim()) {
      setErrorMsg('Nomor telepon darurat/orang tua wajib diisi untuk keamanan.');
      return;
    }

    const selectedRoom = rooms.find((r) => r.id === roomId);
    if (!selectedRoom) {
      setErrorMsg('Silakan pilih kamar yang tersedia.');
      return;
    }

    setIsSubmitting(true);

    try {
      const result = addTenant({
        roomId: selectedRoom.id,
        roomNumber: selectedRoom.number,
        fullName: fullName.trim(),
        nik: cleanNik,
        phone: cleanPhone.startsWith('0') ? cleanPhone : '0' + cleanPhone,
        emergencyContactName: emergencyName.trim() || 'Orang Tua / Wali',
        emergencyContactPhone: emergencyPhone.trim(),
        occupation: occupation.trim() || 'Mahasiswi / Karyawati',
        institution: institution.trim() || 'Kost Putri Dewi',
        startDate,
        dueDay,
        monthlyRate,
        depositAmount,
        gender: 'female',
        leaseDurationMonths,
      });

      setIsSubmitting(false);

      if (result.success) {
        if (onSuccess) {
          onSuccess(fullName.trim(), selectedRoom.number);
        }
        onClose();
      } else {
        setErrorMsg(result.message || 'Gagal mendaftarkan penghuni.');
      }
    } catch {
      setIsSubmitting(false);
      setErrorMsg('Terjadi kesalahan saat menyimpan data penghuni.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 my-auto animate-in fade-in-50 zoom-in-95">
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Pendaftaran &amp; Check-In Penghuni Baru
              </h2>
              <p className="text-xs text-slate-500">
                Catat biodata resmi penghuni kamar kost dan otomatis buatkan tagihan perdana.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="mt-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Section 1: Pemilihan Kamar & Biaya */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Building className="w-4 h-4 text-emerald-600" />
              <span>Unit Kamar &amp; Rencana Sewa</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Pilih Kamar Tersedia <span className="text-rose-500">*</span>
                </label>
                <select
                  value={roomId}
                  onChange={(e) => handleRoomSelect(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  {availableRooms.length === 0 ? (
                    <option value="">Tidak ada kamar kosong</option>
                  ) : (
                    availableRooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        Kamar {r.number} (Lantai {r.floor} · {r.type} · {formatRupiah(r.priceMonthly)}/bln)
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Tanggal Mulai Masuk (Check-In) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Durasi Kontrak Sewa
                </label>
                <select
                  value={leaseDurationMonths}
                  onChange={(e) => setLeaseDurationMonths(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value={1}>1 Bulan</option>
                  <option value={3}>3 Bulan</option>
                  <option value={6}>6 Bulan (Standar)</option>
                  <option value={12}>12 Bulan (1 Tahun)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Tanggal Jatuh Tempo Bulanan
                </label>
                <select
                  value={dueDay}
                  onChange={(e) => setDueDay(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                >
                  <option value={1}>Setiap Tanggal 1</option>
                  <option value={5}>Setiap Tanggal 5 (Bawaan)</option>
                  <option value={10}>Setiap Tanggal 10</option>
                  <option value={15}>Setiap Tanggal 15</option>
                  <option value={20}>Setiap Tanggal 20</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Tarif Sewa Pokok (Rp/Bulan)
                </label>
                <input
                  type="number"
                  value={monthlyRate}
                  onChange={(e) => setMonthlyRate(Number(e.target.value))}
                  required
                  min={100000}
                  step={50000}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Uang Jaminan / Deposit (Rp)
                </label>
                <input
                  type="number"
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(Number(e.target.value))}
                  min={0}
                  step={50000}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Biodata Penghuni */}
          <div className="space-y-3">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Identitas Penghuni (Terenkripsi AES-256)</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Nama Lengkap Penghuni <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Siti Aisyah"
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Nomor KTP / NIK (16 Digit) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={nik}
                  onChange={(e) => setNik(e.target.value)}
                  placeholder="317508..."
                  required
                  maxLength={16}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  No. WhatsApp Aktif <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08123456789"
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Profesi / Pekerjaan
                </label>
                <input
                  type="text"
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  placeholder="Mahasiswi / Karyawati"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-slate-700 font-semibold mb-1">
                  Kampus / Kantor / Instansi
                </label>
                <input
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="Contoh: Universitas Negeri Jakarta (UNJ) / Bank Mandiri"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Kontak Darurat */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-600" />
              <span>Kontak Darurat (Orang Tua / Wali)</span>
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-slate-600 mb-1">Nama Wali / Orang Tua</label>
                <input
                  type="text"
                  value={emergencyName}
                  onChange={(e) => setEmergencyName(e.target.value)}
                  placeholder="Nama Orang Tua / Kerabat"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-slate-600 mb-1">No. HP Darurat <span className="text-rose-500">*</span></label>
                <input
                  type="tel"
                  value={emergencyPhone}
                  onChange={(e) => setEmergencyPhone(e.target.value)}
                  placeholder="08198765432"
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold cursor-pointer transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || availableRooms.length === 0}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold shadow-sm flex items-center gap-2 cursor-pointer transition-all active:scale-98"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isSubmitting ? 'Mendaftarkan...' : 'Konfirmasi Check-In Penghuni'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

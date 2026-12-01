import React, { useState, useEffect } from 'react';
import { useKost } from '../context/KostContext';
import { Room } from '../types/kost';
import { formatRupiah } from '../utils/security';
import {
  X,
  UserPlus,
  Home,
  User,
  Phone,
  CreditCard,
  Briefcase,
  Building,
  Calendar,
  AlertCircle,
  ShieldCheck,
  CheckCircle2,
  Lock,
} from 'lucide-react';

interface AddTenantModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultRoomId?: string;
  onSuccess?: (tenantId: string) => void;
}

export const AddTenantModal: React.FC<AddTenantModalProps> = ({
  isOpen,
  onClose,
  defaultRoomId,
  onSuccess,
}) => {
  const { rooms, addTenant } = useKost();

  // Filter available rooms (available or reserved)
  const availableRooms = rooms.filter(
    (r) => r.status === 'available' || r.status === 'reserved' || r.id === defaultRoomId
  );

  const [selectedRoomId, setSelectedRoomId] = useState<string>(
    defaultRoomId || (availableRooms[0]?.id ?? '')
  );

  const [fullName, setFullName] = useState('');
  const [nik, setNik] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [occupation, setOccupation] = useState('Karyawati Swasta');
  const [institution, setInstitution] = useState('');
  const [emergencyName, setEmergencyName] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [startDate, setStartDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [dueDay, setDueDay] = useState(1);
  const [depositAmount, setDepositAmount] = useState(500000);
  const [leaseDurationMonths, setLeaseDurationMonths] = useState(1);
  const [customMonthlyRate, setCustomMonthlyRate] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Update room when defaultRoomId changes
  useEffect(() => {
    if (defaultRoomId) {
      setSelectedRoomId(defaultRoomId);
    } else if (availableRooms.length > 0 && !selectedRoomId) {
      setSelectedRoomId(availableRooms[0].id);
    }
  }, [defaultRoomId, availableRooms, selectedRoomId]);

  const activeRoom = rooms.find((r) => r.id === selectedRoomId);
  const roomPrice = customMonthlyRate !== null ? customMonthlyRate : (activeRoom?.priceMonthly ?? 1000000);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!activeRoom) {
      setErrorMessage('Silakan pilih kamar yang akan dihuni.');
      return;
    }
    if (!fullName.trim()) {
      setErrorMessage('Nama lengkap penghuni wajib diisi.');
      return;
    }
    if (!phone.trim()) {
      setErrorMessage('Nomor WhatsApp / HP wajib diisi.');
      return;
    }
    if (!nik.trim() || nik.trim().length < 8) {
      setErrorMessage('Nomor NIK KTP wajib diisi minimal 8 digit.');
      return;
    }

    const result = addTenant({
      roomId: activeRoom.id,
      roomNumber: activeRoom.number,
      fullName: fullName.trim(),
      nik: nik.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      occupation: occupation.trim(),
      institution: institution.trim() || 'Umum',
      emergencyContactName: emergencyName.trim() || 'Orang Tua / Wali',
      emergencyContactPhone: emergencyPhone.trim() || phone.trim(),
      startDate,
      dueDay: Number(dueDay),
      monthlyRate: roomPrice,
      depositAmount: Number(depositAmount),
      leaseDurationMonths: Number(leaseDurationMonths),
      gender: 'wanita',
      notes: notes.trim() || undefined,
    });

    if (result.success) {
      onSuccess?.(result.tenantId || '');
      onClose();
    } else {
      setErrorMessage(result.message || 'Gagal mendaftarkan penghuni baru.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl border border-slate-200 my-8 animate-in fade-in-50">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold">
              <UserPlus className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Pendaftaran &amp; Check-In Penghuni Baru
              </h2>
              <p className="text-xs text-slate-500">
                Input data identitas, penetapan kamar, dan aktivasi sewa operasional Kost Putri Dewi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Kamar & Tarif */}
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span className="flex items-center gap-1.5">
                <Home className="w-4 h-4 text-emerald-600" />
                Pilihan Kamar Kost
              </span>
              <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                Khusus Putri
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                  Nomor Kamar Tersedia *
                </label>
                <select
                  value={selectedRoomId}
                  onChange={(e) => {
                    setSelectedRoomId(e.target.value);
                    setCustomMonthlyRate(null);
                  }}
                  required
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white text-slate-900 font-medium"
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
                <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                  Tarif Sewa Bulanan (Rp) *
                </label>
                <input
                  type="number"
                  value={roomPrice}
                  onChange={(e) => setCustomMonthlyRate(Number(e.target.value))}
                  required
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white font-mono font-bold text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* Data Identitas Penghuni */}
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Nama Lengkap Penghuni (Putri) *
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Siti Aisyah"
                  required
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  No. WhatsApp / HP Aktif *
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Contoh: 081234567890"
                  required
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white font-mono text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Nomor Induk Kependudukan (NIK) *
                  </label>
                  <span className="text-[10px] text-emerald-700 font-medium flex items-center gap-1">
                    <Lock className="w-3 h-3" /> Enkripsi AES-256
                  </span>
                </div>
                <input
                  type="text"
                  value={nik}
                  onChange={(e) => setNik(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="16 digit nomor KTP"
                  maxLength={16}
                  required
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white font-mono text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Pekerjaan / Profesi
                </label>
                <select
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white text-slate-900"
                >
                  <option value="Karyawati Swasta">Karyawati Swasta</option>
                  <option value="ASN / BUMN">ASN / BUMN</option>
                  <option value="Mahasiswi">Mahasiswi</option>
                  <option value="Medis / Perawat / Dokter">Medis / Tenaga Kesehatan</option>
                  <option value="Wiraswasta / Profesional">Wiraswasta / Profesional</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Nama Kampus / Perusahaan
                </label>
                <input
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="Contoh: PT Telkom / Univ. Trisakti"
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white text-slate-900"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  Email (Opsional untuk Kwitansi)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* Kontak Darurat Keluarga */}
          <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl space-y-2">
            <span className="text-[11px] font-bold text-amber-900 block">
              Kontak Darurat Keluarga (Wajib untuk Kost Putri)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                  Nama Orang Tua / Wali
                </label>
                <input
                  type="text"
                  value={emergencyName}
                  onChange={(e) => setEmergencyName(e.target.value)}
                  placeholder="Contoh: Bpk. Bambang (Ayah)"
                  className="w-full text-xs p-2 rounded-lg border border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white text-slate-900"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                  No. HP Orang Tua / Wali
                </label>
                <input
                  type="tel"
                  value={emergencyPhone}
                  onChange={(e) => setEmergencyPhone(e.target.value)}
                  placeholder="081xxxxxxxxx"
                  className="w-full text-xs p-2 rounded-lg border border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-500 bg-white font-mono text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* Jadwal & Pembayaran Masuk */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div>
              <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                Tgl Mulai Masuk
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white font-mono text-slate-900"
              />
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                Jatuh Tempo (Tgl)
              </label>
              <select
                value={dueDay}
                onChange={(e) => setDueDay(Number(e.target.value))}
                className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white text-slate-900 font-bold"
              >
                {[1, 5, 10, 15, 20, 25].map((d) => (
                  <option key={d} value={d}>
                    Setiap Tgl {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                Durasi Sewa
              </label>
              <select
                value={leaseDurationMonths}
                onChange={(e) => setLeaseDurationMonths(Number(e.target.value))}
                className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white text-slate-900"
              >
                <option value={1}>1 Bulan</option>
                <option value={3}>3 Bulan</option>
                <option value={6}>6 Bulan</option>
                <option value={12}>1 Tahun (12 Bln)</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-700 block mb-1">
                Uang Jaminan / Deposit
              </label>
              <input
                type="number"
                value={depositAmount}
                onChange={(e) => setDepositAmount(Number(e.target.value))}
                className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white font-mono text-slate-900"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-semibold text-slate-700 block mb-1">
              Catatan Khusus (Opsional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Membawa dispenser & setrika, motor Honda Beat"
              className="w-full text-xs p-2 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white text-slate-900"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 active:scale-[0.99] shadow-md flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>Simpan &amp; Aktifkan Penghuni</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

import React, { useState, useRef } from 'react';
import { Room, RoomStatus, InventoryCondition } from '../types/kost';
import { useKost } from '../context/KostContext';
import { formatRupiah } from '../utils/security';
import { THEME_PRESETS } from '../utils/themeStyles';
import { TenantCheckInModal } from './TenantCheckInModal';
import {
  X,
  BedDouble,
  CheckCircle2,
  Wrench,
  Bookmark,
  UserPlus,
  CreditCard,
  LogOut,
  Maximize2,
  Info,
  Boxes,
  AlertTriangle,
  Flame,
  Plus,
  ExternalLink,
  Send,
  Camera,
  Upload,
} from 'lucide-react';

interface RoomDrawerProps {
  room: Room | null;
  onClose: () => void;
  onCheckIn?: (roomId: string) => void;
  onViewTenant: (tenantId: string) => void;
  onRecordPaymentForRoom: (roomId: string) => void;
  onOpenInventory?: (roomNumber?: string) => void;
}

export const RoomDrawer: React.FC<RoomDrawerProps> = ({
  room,
  onClose,
  onCheckIn,
  onViewTenant,
  onRecordPaymentForRoom,
  onOpenInventory,
}) => {
  const {
    updateRoomStatus,
    checkoutTenant,
    tenants,
    payments,
    inventory,
    quickUpdateCondition,
    themeTemplate,
    config,
    updateRoomPhoto,
    currentUser,
  } = useKost();
  const theme = THEME_PRESETS[themeTemplate];
  const isAdmin = currentUser.role === 'admin';

  const roomPhotoInputRef = useRef<HTMLInputElement>(null);

  const [notesInput, setNotesInput] = useState(room?.notes || '');
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [isCheckInModalOpen, setIsCheckInModalOpen] = useState(false);
  const [isConfirmingCheckout, setIsConfirmingCheckout] = useState(false);

  if (!room) return null;

  const handleRoomPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && room) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
          updateRoomPhoto(room.id, result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const currentTenant = room.currentTenantId
    ? tenants.find((t) => t.id === room.currentTenantId)
    : null;

  const roomPayment = payments.find(
    (p) => p.roomId === room.id && p.monthPeriod === 'September 2026'
  );

  const roomInventory = inventory.filter((item) => item.roomNumber === room.number);

  const handleStatusChange = (newStatus: RoomStatus) => {
    updateRoomStatus(room.id, newStatus);
  };

  const handleSaveNotes = () => {
    updateRoomStatus(room.id, room.status, notesInput);
    setIsEditingNotes(false);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/40 backdrop-blur-xs flex justify-end">
      <div className={`w-full max-w-md ${theme.cardBg} h-full shadow-2xl flex flex-col border-l ${theme.cardBorder} animate-in slide-in-from-right duration-200`}>
        {/* Header */}
        <div className={`p-5 border-b ${theme.cardBorder} flex items-center justify-between`}>
          <div className="flex items-center gap-2.5">
            <div className={`w-10 h-10 rounded-xl ${theme.accentLight} flex items-center justify-center font-mono font-bold text-base ${theme.textPrimary}`}>
              {room.number}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className={`text-base font-bold ${theme.textPrimary}`}>Kamar {room.number}</h2>
                <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-slate-100 text-slate-700">
                  Lantai {room.floor}
                </span>
                <span className="text-xs px-2 py-0.5 rounded-full font-semibold bg-emerald-50 text-emerald-700">
                  {room.type}
                </span>
              </div>
              <p className="text-xs text-slate-500">{room.size} · {formatRupiah(room.priceMonthly)} / bulan</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Room Photo Evidence Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-emerald-600" />
                Foto Bukti Fisik Kamar {room.number}
              </label>
              {room.photoUrl && isAdmin && (
                <button
                  type="button"
                  onClick={() => roomPhotoInputRef.current?.click()}
                  className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-700 cursor-pointer"
                >
                  Ganti Foto
                </button>
              )}
            </div>

            {isAdmin && (
              <input
                type="file"
                ref={roomPhotoInputRef}
                onChange={handleRoomPhotoChange}
                accept="image/*"
                className="hidden"
              />
            )}

            {room.photoUrl ? (
              <div className="relative rounded-2xl overflow-hidden border border-slate-200 aspect-16/9 bg-slate-100 group shadow-xs">
                <img src={room.photoUrl} alt={`Kamar ${room.number}`} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent flex items-end justify-between p-3 text-white">
                  <span className="text-[11px] font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    Bukti Fisik Nyata
                  </span>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => updateRoomPhoto(room.id, '')}
                      className="p-1 rounded-md bg-black/60 hover:bg-red-600 text-white transition-colors text-[10px]"
                      title="Hapus foto ini"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </div>
            ) : isAdmin ? (
              /* EMPTY SLOT (Hanya untuk Admin) */
              <div
                onClick={() => roomPhotoInputRef.current?.click()}
                className="aspect-16/9 rounded-xl border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50 hover:bg-emerald-50/20 flex flex-col items-center justify-center gap-1.5 cursor-pointer transition-colors p-4 text-center group"
              >
                <div className="p-2 rounded-xl bg-white text-slate-400 group-hover:text-emerald-600 transition-colors shadow-2xs border border-slate-200">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-700 group-hover:text-emerald-700">
                    + Upload Foto Bukti Kamar {room.number}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    Slot foto masih kosong. Klik untuk mengisi gambar kondisi nyata kamar ini.
                  </p>
                </div>
              </div>
            ) : (
              /* READ-ONLY PLACEHOLDER (Untuk Staf) */
              <div className="aspect-16/9 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col items-center justify-center gap-1.5 p-4 text-center">
                <div className="p-2 rounded-xl bg-white text-slate-400 shadow-2xs border border-slate-200">
                  <Camera className="w-5 h-5" />
                </div>
                <p className="text-xs font-semibold text-slate-600">Belum ada foto fisik Kamar {room.number}</p>
                <p className="text-[10px] text-slate-400">Hanya Pemilik (Admin) yang berhak mengunggah foto bukti fisik kamar.</p>
              </div>
            )}
          </div>

          {/* Status Switcher */}
          <div>
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
              Status Kamar Saat Ini
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleStatusChange('available')}
                disabled={room.status === 'occupied'}
                className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs font-medium text-left transition-all ${
                  room.status === 'available'
                    ? 'border-emerald-500 bg-emerald-50/80 text-emerald-900 font-semibold'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600 disabled:opacity-40'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <div>
                  <p>Tersedia / Kosong</p>
                  <p className="text-[10px] text-slate-500 font-normal">Siap dihuni</p>
                </div>
              </button>

              <button
                onClick={() => handleStatusChange('occupied')}
                disabled={!room.currentTenantId}
                className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs font-medium text-left transition-all ${
                  room.status === 'occupied'
                    ? 'border-blue-500 bg-blue-50/80 text-blue-900 font-semibold'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600 disabled:opacity-40'
                }`}
              >
                <BedDouble className="w-4 h-4 text-blue-600 shrink-0" />
                <div>
                  <p>Terisi</p>
                  <p className="text-[10px] text-slate-500 font-normal">Ada penghuni</p>
                </div>
              </button>

              <button
                onClick={() => handleStatusChange('maintenance')}
                className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs font-medium text-left transition-all ${
                  room.status === 'maintenance'
                    ? 'border-amber-500 bg-amber-50/80 text-amber-900 font-semibold'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <Wrench className="w-4 h-4 text-amber-600 shrink-0" />
                <div>
                  <p>Perbaikan</p>
                  <p className="text-[10px] text-slate-500 font-normal">Renovasi / AC</p>
                </div>
              </button>

              <button
                onClick={() => handleStatusChange('reserved')}
                className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs font-medium text-left transition-all ${
                  room.status === 'reserved'
                    ? 'border-purple-500 bg-purple-50/80 text-purple-900 font-semibold'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                }`}
              >
                <Bookmark className="w-4 h-4 text-purple-600 shrink-0" />
                <div>
                  <p>Terbooking</p>
                  <p className="text-[10px] text-slate-500 font-normal">Sudah DP</p>
                </div>
              </button>
            </div>
            {room.status === 'occupied' && (
              <p className="text-[11px] text-slate-500 mt-2 flex items-center gap-1">
                <Info className="w-3.5 h-3.5" />
                Untuk mengosongkan kamar terisi, gunakan tombol Check-out penghuni di bawah.
              </p>
            )}
          </div>

          {/* Occupant Section */}
          <div className={`p-4 rounded-xl border ${theme.cardBorder} bg-slate-50/70 space-y-3`}>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Penghuni Aktif
              </span>
              {currentTenant && (
                <button
                  onClick={() => onViewTenant(currentTenant.id)}
                  className="text-xs text-emerald-700 font-semibold hover:underline flex items-center gap-1"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  Detail Profil
                </button>
              )}
            </div>

            {currentTenant ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm">
                    {currentTenant.fullName.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">{currentTenant.fullName}</h3>
                    <p className="text-xs text-slate-500">{currentTenant.occupation}</p>
                    <p className="text-xs font-mono text-slate-600">{currentTenant.phone}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200/70 text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Mulai Masuk:</span>
                    <span className="font-medium text-slate-800">{currentTenant.startDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Jatuh Tempo:</span>
                    <span className="font-medium text-slate-800">Setiap tanggal {currentTenant.dueDay}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Uang Jaminan/Deposit:</span>
                    <span className="font-medium text-slate-800">{formatRupiah(currentTenant.depositAmount)}</span>
                  </div>
                </div>

                {/* September Payment Status */}
                <div className="p-2.5 rounded-lg bg-white border border-slate-200 text-xs flex items-center justify-between">
                  <div>
                    <span className="text-slate-500 block text-[10px]">Status Sewa September 2026:</span>
                    {roomPayment?.status === 'paid' ? (
                      <span className="text-emerald-600 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Lunas ({formatRupiah(roomPayment.totalAmount)})
                      </span>
                    ) : roomPayment?.status === 'overdue' ? (
                      <span className="text-red-600 font-semibold">
                        Terlambat Bayar ({formatRupiah(roomPayment?.totalAmount || room.priceMonthly)})
                      </span>
                    ) : (
                      <span className="text-amber-600 font-semibold">
                        Menunggu Bayar ({formatRupiah(roomPayment?.totalAmount || room.priceMonthly)})
                      </span>
                    )}
                  </div>
                  {roomPayment?.status !== 'paid' && (
                    <button
                      onClick={() => onRecordPaymentForRoom(room.id)}
                      className="px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors"
                    >
                      Catat Lunas
                    </button>
                  )}
                </div>

                {/* Checkout Confirmation or Button */}
                {isConfirmingCheckout ? (
                  <div className="p-3 bg-red-50 border border-red-200 rounded-xl space-y-2 text-xs text-red-950 animate-in fade-in-50">
                    <p className="font-bold text-red-900">
                      Konfirmasi Check-out {currentTenant.fullName}?
                    </p>
                    <p className="text-[11px] text-red-700 leading-relaxed">
                      Kamar {room.number} akan dikosongkan. Uang deposit sebesar{' '}
                      <strong>{formatRupiah(currentTenant.depositAmount)}</strong> perlu dikembalikan setelah cek fisik fasilitas kamar.
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsConfirmingCheckout(false)}
                        className="flex-1 py-1.5 px-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          checkoutTenant(currentTenant.id);
                          setIsConfirmingCheckout(false);
                          onClose();
                        }}
                        className="flex-1 py-1.5 px-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer transition-colors shadow-xs"
                      >
                        Ya, Check-out
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setIsConfirmingCheckout(true)}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-200 text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Check-out &amp; Kosongkan Kamar</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="py-4 space-y-3 bg-slate-50 rounded-xl border border-slate-200/80 p-3.5">
                <div className="text-center">
                  <p className="text-xs font-bold text-slate-800">Kamar Kosong / Siap Huni</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Kamar ini siap ditempati. Anda dapat langsung mendaftarkan penghuni baru atau membagikan link booking.
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCheckInModalOpen(true)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-all shadow-xs cursor-pointer active:scale-98"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>+ Check-In Penghuni di Kamar Ini</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const waText = `Halo, Kamar ${room.number} di ${config.name} (Lantai ${room.floor}, ${room.size}, ${formatRupiah(room.priceMonthly)}/bulan) saat ini tersedia. Silakan daftar mandiri & booking di portal kost kami.`;
                      const waUrl = `https://wa.me/?text=${encodeURIComponent(waText)}`;
                      window.open(waUrl, '_blank');
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 text-slate-500" />
                    <span>Bagikan Link via WhatsApp</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Room Facilities & Tracked Inventory */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Boxes className="w-3.5 h-3.5 text-emerald-600" />
                Fasilitas & Inventaris Kamar ({roomInventory.length})
              </label>
              {onOpenInventory && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenInventory(room.number);
                  }}
                  className="text-xs text-emerald-700 font-semibold hover:underline flex items-center gap-1"
                >
                  <span>Kelola Lengkap</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              )}
            </div>

            {roomInventory.length > 0 ? (
              <div className="space-y-1.5">
                {roomInventory.map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-xl border border-slate-200/80 bg-white flex items-center justify-between text-xs hover:border-slate-300 transition-colors"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{item.itemName}</p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-500 mt-0.5">
                        <span className="font-mono text-slate-600">{item.assetCode}</span>
                        {item.brandModel && <span>· {item.brandModel}</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {/* Condition badge */}
                      {item.condition === 'good' ? (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Baik
                        </span>
                      ) : item.condition === 'fair' ? (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> Servis
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200 flex items-center gap-1">
                          <Flame className="w-3 h-3" /> Rusak
                        </span>
                      )}

                      {/* Quick condition selector */}
                      <select
                        value={item.condition}
                        onChange={(e) =>
                          quickUpdateCondition(item.id, e.target.value as InventoryCondition)
                        }
                        className="text-[11px] font-medium py-1 px-1.5 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        title="Ubah kondisi fasilitas"
                      >
                        <option value="good">Set Baik</option>
                        <option value="fair">Set Perlu Servis</option>
                        <option value="damaged">Set Rusak</option>
                        <option value="replaced">Set Diganti</option>
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {room.facilities.map((fac, i) => (
                  <span
                    key={i}
                    className="text-xs px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-medium"
                  >
                    {fac}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Room Notes */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Catatan Kamar & Pemeliharaan
              </label>
              {!isEditingNotes ? (
                <button
                  onClick={() => setIsEditingNotes(true)}
                  className="text-xs text-slate-500 hover:text-slate-800"
                >
                  Ubah
                </button>
              ) : (
                <button
                  onClick={handleSaveNotes}
                  className="text-xs text-emerald-600 font-semibold"
                >
                  Simpan
                </button>
              )}
            </div>
            {isEditingNotes ? (
              <textarea
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="Contoh: Lampu kamar mandi diganti LED 9W, AC terakhir diservis 12 Agustus 2026..."
                className="w-full text-xs p-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-1 focus:ring-emerald-500 bg-white"
                rows={3}
              />
            ) : (
              <p className="text-xs text-slate-600 italic bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                {room.notes || 'Belum ada catatan pemeliharaan khusus.'}
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className={`p-4 border-t ${theme.cardBorder} flex items-center justify-between bg-slate-50`}>
          <span className="text-[11px] text-slate-500 font-mono">
            ID: {room.id}
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>

      {/* Modal Check-In Langsung ke Kamar Ini */}
      <TenantCheckInModal
        isOpen={isCheckInModalOpen}
        onClose={() => setIsCheckInModalOpen(false)}
        preSelectedRoomId={room.id}
        onSuccess={() => onClose()}
      />
    </div>
  );
};

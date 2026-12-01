import React, { useState } from 'react';
import { useKost } from '../context/KostContext';
import {
  InventoryItem,
  InventoryCategory,
  InventoryCondition,
  MaintenanceRecord,
  Room,
} from '../types/kost';
import { formatRupiah } from '../utils/security';
import { THEME_PRESETS } from '../utils/themeStyles';
import {
  X,
  Plus,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  Flame,
  ShieldCheck,
  Calendar,
  DollarSign,
  UserCheck,
  Tag,
  Sparkles,
} from 'lucide-react';

interface AddInventoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultRoomNumber?: string;
}

const PRESET_FACILITIES = [
  { name: 'AC Split 1/2 PK Inverter', category: 'electronic' as InventoryCategory, brand: 'Daikin FTKQ15UVM4', value: 4200000 },
  { name: 'AC Split 1 PK Inverter', category: 'electronic' as InventoryCategory, brand: 'Daikin Multi S 1 PK', value: 5500000 },
  { name: 'Kasur Springbed Queen (160x200)', category: 'bedding' as InventoryCategory, brand: 'Guhdo Standard Plush Top', value: 3100000 },
  { name: 'Kasur Springbed Single (120x200)', category: 'bedding' as InventoryCategory, brand: 'Central Deluxe Single', value: 2000000 },
  { name: 'Lemari Pakaian 2 Pintu Cermin', category: 'furniture' as InventoryCategory, brand: 'Olympic Lunar 2D', value: 1450000 },
  { name: 'Meja Kerja & Kursi Ergonomis', category: 'furniture' as InventoryCategory, brand: 'Informa Study Desk Set', value: 850000 },
  { name: 'Smart TV LED 32 Inch FHD', category: 'electronic' as InventoryCategory, brand: 'Xiaomi Mi TV A2 32"', value: 2100000 },
  { name: 'Water Heater Listrik 15 Liter', category: 'sanitary' as InventoryCategory, brand: 'Ariston Andris2 RS 15L', value: 2750000 },
  { name: 'Kulkas Mini Bar 50 Liter', category: 'electronic' as InventoryCategory, brand: 'Gea RS-06DR Mini Bar', value: 1350000 },
  { name: 'Smart Digital Door Lock RFID', category: 'security' as InventoryCategory, brand: 'Bardi Smart Lock Handle', value: 1650000 },
  { name: 'Kipas Angin Dinding 16 Inch', category: 'electronic' as InventoryCategory, brand: 'Maspion MWF-4001', value: 350000 },
  { name: 'Set Shower & Sanitary Toto', category: 'sanitary' as InventoryCategory, brand: 'Toto Sanitary Standard', value: 2400000 },
];

export const AddInventoryModal: React.FC<AddInventoryModalProps> = ({
  isOpen,
  onClose,
  defaultRoomNumber,
}) => {
  const { rooms, addInventoryItem, currentUser, themeTemplate } = useKost();
  const theme = THEME_PRESETS[themeTemplate];

  const todayStr = new Date().toISOString().split('T')[0];
  const next3Months = new Date();
  next3Months.setMonth(next3Months.getMonth() + 3);
  const next3MonthsStr = next3Months.toISOString().split('T')[0];

  const [roomNumber, setRoomNumber] = useState(defaultRoomNumber || (rooms[0]?.number || '101'));
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<InventoryCategory>('electronic');
  const [brandModel, setBrandModel] = useState('');
  const [condition, setCondition] = useState<InventoryCondition>('good');
  const [estimatedValue, setEstimatedValue] = useState<number>(2000000);
  const [purchaseDate, setPurchaseDate] = useState(todayStr);
  const [lastCheckedDate, setLastCheckedDate] = useState(todayStr);
  const [nextCheckDate, setNextCheckDate] = useState(next3MonthsStr);
  const [inspectorName, setInspectorName] = useState(currentUser.name);
  const [notes, setNotes] = useState('');

  if (!isOpen) return null;

  const handleApplyPreset = (preset: typeof PRESET_FACILITIES[0]) => {
    setItemName(preset.name);
    setCategory(preset.category);
    setBrandModel(preset.brand);
    setEstimatedValue(preset.value);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemName.trim()) return;

    const matchedRoom = rooms.find((r) => r.number === roomNumber);
    const roomId = matchedRoom ? matchedRoom.id : `room-${roomNumber}`;

    addInventoryItem({
      roomId,
      roomNumber,
      itemName: itemName.trim(),
      category,
      brandModel: brandModel.trim() || undefined,
      condition,
      lastCheckedDate,
      nextCheckDate,
      inspectorName: inspectorName.trim() || currentUser.name,
      notes: notes.trim() || undefined,
      purchaseDate,
      estimatedValue: Number(estimatedValue) || 0,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className={`px-6 py-4 border-b border-slate-100 flex items-center justify-between ${theme.accentLight}`}>
          <div className="flex items-center gap-2">
            <div className={`w-9 h-9 rounded-xl ${theme.accentBg} text-white flex items-center justify-center shadow-xs`}>
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className={`text-base font-bold ${theme.textPrimary}`}>Tambah Fasilitas / Inventaris Baru</h3>
              <p className="text-xs text-slate-500">Daftarkan aset kamar untuk pelacakan kondisi berkala</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-white/60">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Quick Preset Selector */}
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1.5 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Pilih Cepat Template Fasilitas Standar:
            </label>
            <div className="flex gap-1.5 overflow-x-auto pb-2 no-scrollbar">
              {PRESET_FACILITIES.slice(0, 6).map((p, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => handleApplyPreset(p)}
                  className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50 text-slate-700 whitespace-nowrap transition-colors"
                >
                  {p.name.split(' ')[0]} {p.name.split(' ')[1]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Target Room */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Unit Kamar *</label>
              <select
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                className="w-full text-xs font-medium px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                required
              >
                {rooms.map((r) => (
                  <option key={r.id} value={r.number}>
                    Kamar {r.number} ({r.type} - Lt. {r.floor})
                  </option>
                ))}
              </select>
            </div>

            {/* Category */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Kategori Fasilitas *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as InventoryCategory)}
                className="w-full text-xs font-medium px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
                required
              >
                <option value="electronic">Elektronik (AC, TV, Kulkas, Kipas)</option>
                <option value="bedding">Kasur & Bedding (Springbed, Bantal)</option>
                <option value="furniture">Furniture (Lemari, Meja, Kursi)</option>
                <option value="sanitary">Sanitari (Shower, Water Heater, Kloset)</option>
                <option value="security">Keamanan (Smart Lock, Kunci Silinder)</option>
                <option value="other">Lainnya</option>
              </select>
            </div>
          </div>

          {/* Item Name */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Nama Fasilitas / Aset *</label>
            <input
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="Contoh: AC Split 1/2 PK Inverter, Lemari 2 Pintu Cermin"
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Brand & Model */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Merk / Seri Model</label>
              <input
                type="text"
                value={brandModel}
                onChange={(e) => setBrandModel(e.target.value)}
                placeholder="Contoh: Daikin FTKQ15UVM4, Olympic Lunar"
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>

            {/* Estimated Value */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Estimasi Nilai Aset (Rp)</label>
              <input
                type="number"
                value={estimatedValue}
                onChange={(e) => setEstimatedValue(Number(e.target.value))}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
                min={0}
                step={50000}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Condition */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Kondisi Awal</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as InventoryCondition)}
                className="w-full text-xs font-medium px-2.5 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none bg-white"
              >
                <option value="good">Baik (Normal)</option>
                <option value="fair">Perlu Perawatan</option>
                <option value="damaged">Rusak (Butuh Servis)</option>
                <option value="replaced">Diganti Baru</option>
              </select>
            </div>

            {/* Last Checked */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Tanggal Cek Fisik</label>
              <input
                type="date"
                value={lastCheckedDate}
                onChange={(e) => setLastCheckedDate(e.target.value)}
                className="w-full text-xs px-2.5 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
              />
            </div>

            {/* Next Check */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Jadwal Cek Berikut</label>
              <input
                type="date"
                value={nextCheckDate}
                onChange={(e) => setNextCheckDate(e.target.value)}
                className="w-full text-xs px-2.5 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Purchase Date */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Tanggal Pembelian / Pengadaan</label>
              <input
                type="date"
                value={purchaseDate}
                onChange={(e) => setPurchaseDate(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none font-mono"
              />
            </div>

            {/* Inspector */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Nama Petugas Pemeriksa</label>
              <input
                type="text"
                value={inspectorName}
                onChange={(e) => setInspectorName(e.target.value)}
                placeholder="Nama staf atau teknisi"
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Catatan Kondisi / Serial Number</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Catatan fisik, status garansi, petunjuk operasional..."
              rows={2}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className={`px-5 py-2 text-xs font-semibold text-white rounded-xl ${theme.accentBg} ${theme.accentHover} shadow-sm transition-all`}
            >
              Simpan Fasilitas
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface MaintenanceModalProps {
  item: InventoryItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export const MaintenanceModal: React.FC<MaintenanceModalProps> = ({ item, isOpen, onClose }) => {
  const { recordMaintenance, currentUser, themeTemplate } = useKost();
  const theme = THEME_PRESETS[themeTemplate];

  const todayStr = new Date().toISOString().split('T')[0];
  const [action, setAction] = useState('');
  const [cost, setCost] = useState<number>(100000);
  const [performer, setPerformer] = useState('Surya Teknik Mandiri');
  const [conditionAfter, setConditionAfter] = useState<InventoryCondition>('good');
  const [notes, setNotes] = useState('');

  if (!isOpen || !item) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!action.trim()) return;

    recordMaintenance(item.id, {
      date: todayStr,
      action: action.trim(),
      cost: Number(cost) || 0,
      performer: performer.trim() || currentUser.name,
      conditionAfter,
      notes: notes.trim(),
    });

    onClose();
  };

  const actionPresets = [
    'Cuci AC rutin & pembersihan filter',
    'Servis AC + Isi Ulang Freon R32',
    'Perbaikan & pelumasan engsel pintu lemari',
    'Pembersihan kasur & deep cleaning steam',
    'Penggantian baterai & sinkronisasi smart lock',
    'Perbaikan kebocoran kran & pembersihan shower',
    'Pengecekan elemen pemanas water heater',
  ];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-amber-50/70">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-xs">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Catat Perawatan / Servis Fasilitas</h3>
              <p className="text-xs text-slate-500">
                Kamar {item.roomNumber} · {item.itemName} ({item.assetCode})
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-white/60">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Item Context Pill */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs flex items-center justify-between">
            <div>
              <span className="text-slate-500 block">Kondisi Terakhir:</span>
              <span className="font-semibold text-slate-800 uppercase">{item.condition}</span>
            </div>
            <div className="text-right">
              <span className="text-slate-500 block">Nilai Fasilitas:</span>
              <span className="font-semibold text-slate-800">{formatRupiah(item.estimatedValue || 0)}</span>
            </div>
          </div>

          {/* Quick Action Presets */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Pilih Jenis Tindakan Cepat:</label>
            <div className="flex flex-wrap gap-1.5">
              {actionPresets.map((p, idx) => (
                <button
                  type="button"
                  key={idx}
                  onClick={() => setAction(p)}
                  className="px-2.5 py-1 text-[11px] font-medium rounded-lg border border-slate-200 hover:border-amber-500 hover:bg-amber-50 text-slate-700 transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Action Description */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Uraian Pekerjaan / Servis *</label>
            <input
              type="text"
              value={action}
              onChange={(e) => setAction(e.target.value)}
              placeholder="Contoh: Pembersihan filter indoor, cuci evaporator, ganti kapasitor"
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Cost */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Biaya Perawatan (Rp)</label>
              <input
                type="number"
                value={cost}
                onChange={(e) => setCost(Number(e.target.value))}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none font-mono"
                min={0}
                step={5000}
              />
            </div>

            {/* Performer / Vendor */}
            <div>
              <label className="text-xs font-semibold text-slate-700 block mb-1">Teknisi / Pelaksana</label>
              <input
                type="text"
                value={performer}
                onChange={(e) => setPerformer(e.target.value)}
                placeholder="Nama vendor atau teknisi"
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Condition After Service */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Kondisi Setelah Servis *</label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setConditionAfter('good')}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  conditionAfter === 'good'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-400/40'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Baik (Prima)
              </button>

              <button
                type="button"
                onClick={() => setConditionAfter('fair')}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  conditionAfter === 'fair'
                    ? 'border-amber-500 bg-amber-50 text-amber-800 ring-2 ring-amber-400/40'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                Cukup / Pantau
              </button>

              <button
                type="button"
                onClick={() => setConditionAfter('damaged')}
                className={`py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                  conditionAfter === 'damaged'
                    ? 'border-red-500 bg-red-50 text-red-800 ring-2 ring-red-400/40'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Flame className="w-3.5 h-3.5 text-red-600" />
                Masih Rusak
              </button>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1">Catatan Hasil & Garansi Servis</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Garansi servis 30 hari, saran penggantian filter berikutnya..."
              rows={2}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
          </div>

          {/* Buttons */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-white rounded-xl bg-amber-600 hover:bg-amber-700 shadow-sm transition-all"
            >
              Simpan Riwayat Servis
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface QuickInspectModalProps {
  item: InventoryItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export const QuickInspectModal: React.FC<QuickInspectModalProps> = ({ item, isOpen, onClose }) => {
  const { quickUpdateCondition, currentUser } = useKost();
  const [selectedCond, setSelectedCond] = useState<InventoryCondition>(item?.condition || 'good');
  const [note, setNote] = useState('');

  if (!isOpen || !item) return null;

  const handleSave = () => {
    quickUpdateCondition(item.id, selectedCond, note.trim() || undefined);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Update Kondisi Cepat</h3>
            <p className="text-xs text-slate-500">
              Kamar {item.roomNumber} · {item.itemName}
            </p>
          </div>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 mb-4">
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Status Fisik Terkini:</label>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCond('good')}
                className={`py-2 px-1 text-center rounded-xl border text-xs font-semibold transition-all ${
                  selectedCond === 'good'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-300'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Baik
              </button>
              <button
                type="button"
                onClick={() => setSelectedCond('fair')}
                className={`py-2 px-1 text-center rounded-xl border text-xs font-semibold transition-all ${
                  selectedCond === 'fair'
                    ? 'border-amber-500 bg-amber-50 text-amber-800 ring-2 ring-amber-300'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Perlu Servis
              </button>
              <button
                type="button"
                onClick={() => setSelectedCond('damaged')}
                className={`py-2 px-1 text-center rounded-xl border text-xs font-semibold transition-all ${
                  selectedCond === 'damaged'
                    ? 'border-red-500 bg-red-50 text-red-800 ring-2 ring-red-300'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Rusak
              </button>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-1">Catatan Pemeriksa (Opsional):</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Sudah dibersihkan, suhu dingin normal"
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            />
          </div>

          <p className="text-[11px] text-slate-400 italic">
            * Tanggal cek otomatis diset ke hari ini dan jadwal berikutnya diset +3 bulan oleh {currentUser.name}.
          </p>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl"
          >
            Batal
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs"
          >
            Simpan Update
          </button>
        </div>
      </div>
    </div>
  );
};

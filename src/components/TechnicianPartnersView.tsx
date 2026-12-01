import React, { useState, useMemo } from 'react';
import { useKost } from '../context/KostContext';
import { TechnicianPartner, TechnicianSpecialty, InventoryItem } from '../types/kost';
import {
  Wrench,
  PhoneCall,
  Phone,
  MessageSquare,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  MapPin,
  DollarSign,
  AlertTriangle,
  Zap,
  Droplet,
  Tv,
  KeyRound,
  Hammer,
  ShieldCheck,
  Edit2,
  Trash2,
  X,
  Send,
  Star,
  ExternalLink,
} from 'lucide-react';
import { formatRupiah } from '../utils/security';

export const TechnicianPartnersView: React.FC = () => {
  const {
    technicians,
    addTechnician,
    updateTechnician,
    deleteTechnician,
    inventory,
    currentUser,
    config,
  } = useKost();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpecialty, setSelectedSpecialty] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingTech, setEditingTech] = useState<TechnicianPartner | null>(null);

  // Quick Dispatch Modal State (panggil teknisi untuk barang rusak spesifik)
  const [dispatchItem, setDispatchItem] = useState<InventoryItem | null>(null);
  const [selectedTechForDispatch, setSelectedTechForDispatch] = useState<TechnicianPartner | null>(null);
  const [customProblemNote, setCustomProblemNote] = useState('');
  const [dispatchSuccess, setDispatchSuccess] = useState(false);

  // Form states for Add/Edit
  const [formName, setFormName] = useState('');
  const [formBusiness, setFormBusiness] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formSpecialty, setFormSpecialty] = useState<TechnicianSpecialty>('electronic');
  const [formAddress, setFormAddress] = useState('');
  const [formHours, setFormHours] = useState('08:00 - 21:00 WIB');
  const [formFee, setFormFee] = useState('Rp 50.000 - Rp 100.000');
  const [formNotes, setFormNotes] = useState('');
  const [formIsAvailable, setFormIsAvailable] = useState(true);

  // List of damaged inventory items needing attention
  const damagedItems = useMemo(() => {
    return inventory.filter(
      (item) => item.condition === 'damaged' || !!item.reportedByTenant
    );
  }, [inventory]);

  // Filtered Technicians
  const filteredTechnicians = useMemo(() => {
    return technicians.filter((tech) => {
      const matchSearch =
        tech.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (tech.businessName && tech.businessName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        tech.specialtyLabel.toLowerCase().includes(searchQuery.toLowerCase()) ||
        tech.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (tech.notes && tech.notes.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchSpecialty =
        selectedSpecialty === 'all' || tech.specialty === selectedSpecialty;

      return matchSearch && matchSpecialty;
    });
  }, [technicians, searchQuery, selectedSpecialty]);

  const openAddModal = () => {
    setEditingTech(null);
    setFormName('');
    setFormBusiness('');
    setFormPhone('');
    setFormSpecialty('electronic');
    setFormAddress('');
    setFormHours('08:00 - 20:00 WIB');
    setFormFee('Rp 50.000 - Rp 100.000');
    setFormNotes('');
    setFormIsAvailable(true);
    setIsAddModalOpen(true);
  };

  const openEditModal = (tech: TechnicianPartner) => {
    setEditingTech(tech);
    setFormName(tech.name);
    setFormBusiness(tech.businessName || '');
    setFormPhone(tech.phone);
    setFormSpecialty(tech.specialty);
    setFormAddress(tech.address);
    setFormHours(tech.operationalHours);
    setFormFee(tech.estimatedFee || '');
    setFormNotes(tech.notes || '');
    setFormIsAvailable(tech.isAvailable);
    setIsAddModalOpen(true);
  };

  const handleSaveTech = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formPhone.trim()) {
      alert('Nama dan nomor telepon teknisi wajib diisi.');
      return;
    }

    const specialtyLabels: Record<TechnicianSpecialty, string> = {
      electronic: 'Spesialis Elektronik (AC, TV, Kulkas, Dispenser)',
      electrical: 'Kelistrikan PLN, Stop Kontak & MCB Anjlok',
      sanitary: 'Pompa Air, Pipa Ledeng & Sanitasi Kamar Mandi',
      keys_doors: 'Gagang Pintu Kamar, Kunci Macet & Engsel',
      carpentry: 'Tukang Bangunan, Atap Bocor & Plafon',
      general: 'Perbaikan Fasilitas Umum & Teknisi Serbaguna',
    };

    if (editingTech) {
      updateTechnician(editingTech.id, {
        name: formName.trim(),
        businessName: formBusiness.trim() || undefined,
        phone: formPhone.trim(),
        specialty: formSpecialty,
        specialtyLabel: specialtyLabels[formSpecialty],
        address: formAddress.trim(),
        operationalHours: formHours.trim(),
        estimatedFee: formFee.trim() || undefined,
        notes: formNotes.trim() || undefined,
        isAvailable: formIsAvailable,
      });
    } else {
      addTechnician({
        name: formName.trim(),
        businessName: formBusiness.trim() || undefined,
        phone: formPhone.trim(),
        specialty: formSpecialty,
        specialtyLabel: specialtyLabels[formSpecialty],
        address: formAddress.trim(),
        operationalHours: formHours.trim(),
        estimatedFee: formFee.trim() || undefined,
        notes: formNotes.trim() || undefined,
        isAvailable: formIsAvailable,
        rating: 5.0,
      });
    }

    setIsAddModalOpen(false);
  };

  const handleDeleteTech = (tech: TechnicianPartner) => {
    if (window.confirm(`Hapus kontak mitra teknisi "${tech.name}" dari sistem?`)) {
      deleteTechnician(tech.id);
    }
  };

  const getSpecialtyBadge = (specialty: TechnicianSpecialty) => {
    switch (specialty) {
      case 'electronic':
        return {
          icon: Tv,
          label: 'Elektronik & AC',
          color: 'bg-blue-50 text-blue-700 border-blue-200',
          dot: 'bg-blue-500',
        };
      case 'electrical':
        return {
          icon: Zap,
          label: 'Listrik & MCB',
          color: 'bg-amber-50 text-amber-800 border-amber-200',
          dot: 'bg-amber-500',
        };
      case 'sanitary':
        return {
          icon: Droplet,
          label: 'Pipa & Pompa Air',
          color: 'bg-cyan-50 text-cyan-800 border-cyan-200',
          dot: 'bg-cyan-500',
        };
      case 'keys_doors':
        return {
          icon: KeyRound,
          label: 'Kunci & Pintu',
          color: 'bg-purple-50 text-purple-700 border-purple-200',
          dot: 'bg-purple-500',
        };
      case 'carpentry':
        return {
          icon: Hammer,
          label: 'Tukang Bangunan',
          color: 'bg-orange-50 text-orange-800 border-orange-200',
          dot: 'bg-orange-500',
        };
      default:
        return {
          icon: Wrench,
          label: 'Teknisi Umum',
          color: 'bg-slate-100 text-slate-800 border-slate-200',
          dot: 'bg-slate-500',
        };
    }
  };

  // Helper to build WhatsApp message
  const getWhatsAppCallUrl = (tech: TechnicianPartner, problemDesc?: string, roomNo?: string) => {
    let cleanPhone = tech.phone.replace(/[^0-9]/g, '');
    if (cleanPhone.startsWith('0')) {
      cleanPhone = '62' + cleanPhone.slice(1);
    }

    const staffName = currentUser?.name || 'Staf Operasional';
    const kostName = config.name || 'Kost Putri Dewi';
    const address = config.address || 'Jl. Cipinang Cempedak IV No. 55, Jakarta Timur';

    let msg = `Halo ${tech.name},\nSaya ${staffName} dari pengelola ${kostName} (${address}).\n\n`;

    if (problemDesc) {
      msg += `🚨 *PANGGILAN PERBAIKAN DARURAT*\n`;
      if (roomNo) msg += `📍 Lokasi: Kamar ${roomNo}\n`;
      msg += `🛠️ Kendala Kerusakan: ${problemDesc}\n\n`;
      msg += `Apakah Mas/Pak sedang senggang dan bisa datang ke kost untuk melakukan pengecekan/perbaikan hari ini? Mohon konfirmasinya ya. Terima kasih!`;
    } else {
      msg += `Kami membutuhkan bantuan teknis perbaikan fasilitas di kost. Apakah Mas/Pak sedang senggang untuk bisa dihubungi atau berkunjung ke kost hari ini? Terima kasih!`;
    }

    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
  };

  // Dispatch item to technician
  const handleOpenDispatchForItem = (item: InventoryItem) => {
    setDispatchItem(item);
    setCustomProblemNote(
      item.reportedByTenant
        ? `Laporan Penghuni: ${item.reportedByTenant.description}`
        : item.notes || `Kerusakan pada ${item.itemName}`
    );

    // Auto select recommended tech based on category
    let matchedTech = technicians.find((t) => {
      if (item.category === 'electronic' && t.specialty === 'electronic') return true;
      if (item.category === 'sanitary' && t.specialty === 'sanitary') return true;
      if (item.category === 'security' && t.specialty === 'keys_doors') return true;
      return false;
    });

    if (!matchedTech) matchedTech = technicians[0];
    setSelectedTechForDispatch(matchedTech || null);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-600 text-white flex items-center justify-center shrink-0 shadow-md">
            <PhoneCall className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                Mitra Teknisi &amp; Panggilan Cepat
              </h1>
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                {technicians.length} Kontak Siaga
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Kontak cepat teknisi servis elektronik, AC, listrik, air, dan perbaikan fasilitas kost.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start md:self-auto">
          <button
            type="button"
            onClick={openAddModal}
            className="py-2.5 px-4 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Mitra Baru</span>
          </button>
        </div>
      </div>

      {/* Alert Banner: Damaged items needing technician */}
      {damagedItems.length > 0 && (
        <div className="bg-amber-50/90 border border-amber-200/90 rounded-2xl p-4 sm:p-5 shadow-xs">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-amber-900">
                  Ada {damagedItems.length} Fasilitas / Barang Rusak yang Perlu Ditangani Teknisi
                </h3>
                <span className="text-[11px] font-semibold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-md">
                  Perlu Servis
                </span>
              </div>
              <p className="text-xs text-amber-800 mt-1">
                Barang-barang berikut terdeteksi berstatus rusak atau dilaporkan langsung oleh penghuni kamar. Anda dapat langsung memilih teknisi dan mengirim detail kerusakan via WhatsApp atau Telepon.
              </p>

              {/* Damaged items horizontal list */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mt-3">
                {damagedItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 bg-white rounded-xl border border-amber-200/80 shadow-2xs flex items-center justify-between gap-2 hover:border-amber-300 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-900 text-white">
                          Kamar {item.roomNumber}
                        </span>
                        <h4 className="text-xs font-bold text-slate-800 truncate">
                          {item.itemName}
                        </h4>
                      </div>
                      <p className="text-[11px] text-slate-500 truncate mt-0.5">
                        {item.reportedByTenant
                          ? `Laporan: "${item.reportedByTenant.description}"`
                          : item.brandModel || 'Alat rusak'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenDispatchForItem(item)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200 text-[11px] font-bold shrink-0 flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <PhoneCall className="w-3.5 h-3.5" />
                      <span>Panggilkan</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari teknisi berdasarkan nama, jenis perbaikan (AC, Listrik, Pompa), atau alamat..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {[
              { id: 'all', label: 'Semua Kategori' },
              { id: 'electronic', label: 'AC & Elektronik' },
              { id: 'electrical', label: 'Listrik & MCB' },
              { id: 'sanitary', label: 'Pipa & Pompa' },
              { id: 'keys_doors', label: 'Kunci & Pintu' },
              { id: 'carpentry', label: 'Bangunan' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedSpecialty(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  selectedSpecialty === tab.id
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid of Technician Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredTechnicians.map((tech) => {
          const specialtyInfo = getSpecialtyBadge(tech.specialty);
          const SpecialtyIcon = specialtyInfo.icon;
          const cleanPhone = tech.phone.replace(/[^0-9]/g, '');

          return (
            <div
              key={tech.id}
              className={`bg-white rounded-2xl border transition-all duration-200 flex flex-col justify-between overflow-hidden shadow-xs hover:shadow-md ${
                tech.isAvailable
                  ? 'border-slate-200/90 hover:border-emerald-300'
                  : 'border-slate-200/60 opacity-80 bg-slate-50/50'
              }`}
            >
              <div className="p-5 space-y-4">
                {/* Header Card: Specialty & Availability */}
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${specialtyInfo.color}`}
                  >
                    <SpecialtyIcon className="w-3.5 h-3.5" />
                    <span>{specialtyInfo.label}</span>
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateTechnician(tech.id, { isAvailable: !tech.isAvailable })
                      }
                      title="Klik untuk ubah status siaga"
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                        tech.isAvailable
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          : 'bg-slate-200 text-slate-600 border border-slate-300'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          tech.isAvailable ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                        }`}
                      />
                      <span>{tech.isAvailable ? 'Siap Dipanggil' : 'Sedang Sibuk'}</span>
                    </button>

                    {/* Action menu: Edit / Delete */}
                    <div className="flex items-center">
                      <button
                        type="button"
                        onClick={() => openEditModal(tech)}
                        className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100"
                        title="Edit Data Mitra"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTech(tech)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                        title="Hapus Mitra"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Technician Name & Business */}
                <div>
                  <h3 className="text-base font-bold text-slate-900 tracking-tight flex items-center justify-between">
                    <span>{tech.name}</span>
                    {tech.rating && (
                      <span className="text-[11px] font-bold text-amber-600 flex items-center gap-0.5">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        <span>{tech.rating.toFixed(1)}</span>
                      </span>
                    )}
                  </h3>
                  {tech.businessName && (
                    <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                      {tech.businessName}
                    </p>
                  )}
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                    {tech.specialtyLabel}
                  </p>
                </div>

                {/* Details: Address, Hours, Fee */}
                <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span className="line-clamp-1">{tech.address}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{tech.operationalHours}</span>
                  </div>
                  {tech.estimatedFee && (
                    <div className="flex items-center gap-2">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="font-medium text-emerald-800">{tech.estimatedFee}</span>
                    </div>
                  )}
                </div>

                {/* Notes */}
                {tech.notes && (
                  <p className="text-[11px] text-slate-500 italic bg-white px-2 py-1 rounded border border-slate-100">
                    "{tech.notes}"
                  </p>
                )}
              </div>

              {/* Bottom Quick Action Buttons: Call & WA */}
              <div className="p-4 bg-slate-50/70 border-t border-slate-100 grid grid-cols-2 gap-2.5">
                {/* 1. Direct Phone Call */}
                <a
                  href={`tel:${cleanPhone}`}
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-all active:scale-95 text-center cursor-pointer"
                  title={`Telfon langsung ${tech.name} (${tech.phone})`}
                >
                  <Phone className="w-4 h-4" />
                  <span>Telfon Sekarang</span>
                </a>

                {/* 2. Direct WhatsApp Call / Chat */}
                <a
                  href={getWhatsAppCallUrl(tech)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2.5 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition-all active:scale-95 text-center cursor-pointer"
                  title={`Buka WhatsApp ke ${tech.name}`}
                >
                  <MessageSquare className="w-4 h-4 text-emerald-600" />
                  <span>Kirim WA</span>
                </a>
              </div>
            </div>
          );
        })}

        {filteredTechnicians.length === 0 && (
          <div className="col-span-full py-16 text-center bg-white rounded-2xl border border-slate-200">
            <Wrench className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800">
              Tidak Ada Mitra Teknisi yang Sesuai
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-4">
              Tidak ditemukan data mitra teknisi untuk kata kunci pencarian atau kategori yang dipilih.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="py-2 px-4 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700"
            >
              Tambah Kontak Teknisi Baru
            </button>
          </div>
        )}
      </div>

      {/* Modal: Tambah / Edit Mitra Teknisi */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {editingTech ? 'Edit Data Mitra Teknisi' : 'Tambah Mitra Teknisi Baru'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Simpan kontak teknisi langganan untuk penanganan fasilitas kost
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTech} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Teknisi <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Misal: Mas Joko Santoso"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Usaha / Bengkel (Opsional)
                </label>
                <input
                  type="text"
                  value={formBusiness}
                  onChange={(e) => setFormBusiness(e.target.value)}
                  placeholder="Misal: Berkah Pendingin Teknik (AC & Kulkas)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nomor WhatsApp / Telfon <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    required
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    placeholder="Misal: 081288992211"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Spesialisasi Kerusakan <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formSpecialty}
                    onChange={(e) => setFormSpecialty(e.target.value as TechnicianSpecialty)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                  >
                    <option value="electronic">AC, Kulkas &amp; Alat Elektronik</option>
                    <option value="electrical">Kelistrikan, MCB &amp; Stop Kontak</option>
                    <option value="sanitary">Pompa Air, Pipa Ledeng &amp; Toren</option>
                    <option value="keys_doors">Kunci Pintu, Silinder &amp; Engsel</option>
                    <option value="carpentry">Tukang Bangunan, Atap &amp; Plafon</option>
                    <option value="general">Teknisi Serbaguna / Fasilitas Umum</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alamat / Patokan Bengkel Terdekat
                </label>
                <input
                  type="text"
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  placeholder="Misal: Jl. Cipinang Muara No. 12 (1.2 km dari kost)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Jam Operasional / Kesiagaan
                  </label>
                  <input
                    type="text"
                    value={formHours}
                    onChange={(e) => setFormHours(e.target.value)}
                    placeholder="Misal: 07:30 - 21:00 WIB"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Estimasi Biaya Jasa / Tarif
                  </label>
                  <input
                    type="text"
                    value={formFee}
                    onChange={(e) => setFormFee(e.target.value)}
                    placeholder="Misal: Rp 75.000 Cuci AC"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Catatan Tambahan (Keahlian / Reputasi)
                </label>
                <textarea
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="Misal: Langganan utama kost, bawa tangga sendiri, respon ramah..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="tech-available-toggle"
                  checked={formIsAvailable}
                  onChange={(e) => setFormIsAvailable(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <label htmlFor="tech-available-toggle" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Teknisi ini berstatus siaga (siap dihubungi kapan saja)
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="py-2.5 px-5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm"
                >
                  {editingTech ? 'Simpan Perubahan' : 'Tambahkan Mitra'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Dispatch Technician for Damaged Item */}
      {dispatchItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    Panggil Teknisi untuk Fasilitas Rusak
                  </h3>
                  <p className="text-xs text-slate-500">
                    Kamar {dispatchItem.roomNumber} — {dispatchItem.itemName}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDispatchItem(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">{dispatchItem.itemName}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-100 text-rose-800">
                    Status: Rusak
                  </span>
                </div>
                <p className="text-slate-600">Kode Aset: {dispatchItem.assetCode}</p>
                {dispatchItem.reportedByTenant && (
                  <p className="text-amber-800 font-medium">
                    Dilaporkan oleh: {dispatchItem.reportedByTenant.tenantName} ({dispatchItem.reportedByTenant.reportDate})
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pilih Teknisi yang Akan Dihubungi
                </label>
                <select
                  value={selectedTechForDispatch?.id || ''}
                  onChange={(e) => {
                    const found = technicians.find((t) => t.id === e.target.value);
                    setSelectedTechForDispatch(found || null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-white"
                >
                  {technicians.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} — {t.specialtyLabel} ({t.phone})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Pesan / Catatan Kerusakan untuk Teknisi
                </label>
                <textarea
                  rows={3}
                  value={customProblemNote}
                  onChange={(e) => setCustomProblemNote(e.target.value)}
                  placeholder="Jelaskan kendala kerusakan fasilitas..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>

              {selectedTechForDispatch && (
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-emerald-900">
                      Teknisi Terpilih: {selectedTechForDispatch.name}
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-700">
                      {selectedTechForDispatch.phone}
                    </span>
                  </div>
                  <p className="text-emerald-800 text-[11px]">
                    Estimasi tarif: {selectedTechForDispatch.estimatedFee || 'Sesuai kesepakatan'}
                  </p>

                  <div className="grid grid-cols-2 gap-2 pt-2">
                    <a
                      href={`tel:${selectedTechForDispatch.phone.replace(/[^0-9]/g, '')}`}
                      className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs text-center cursor-pointer"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>Telfon Sekarang</span>
                    </a>
                    <a
                      href={getWhatsAppCallUrl(
                        selectedTechForDispatch,
                        customProblemNote,
                        dispatchItem.roomNumber
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="py-2.5 px-3 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs text-center cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Kirim via WA</span>
                    </a>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

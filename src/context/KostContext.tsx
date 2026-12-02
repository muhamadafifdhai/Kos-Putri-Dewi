import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { User, signInWithPopup, signOut, onAuthStateChanged } from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  BookingRequestRecord,
  deleteDocFromCloud,
  fetchAllCloudData,
  markBookingRequestStatus,
  mergeRoomsWithTenRoomCatalog,
  resolveCloudRole,
  saveAnnouncementToCloud,
  saveAuditLogToCloud,
  saveGuestToCloud,
  saveInventoryToCloud,
  saveNightCheckToCloud,
  savePaymentToCloud,
  saveProofPhotoToCloud,
  savePublicConfigToCloud,
  saveRoomToCloud,
  saveTechnicianToCloud,
  saveTenantToCloud,
  seedMissingCollectionsToCloud,
  subscribeAdminCollections,
  subscribeBookingRequests,
  subscribePublicCollections,
  subscribeTenantScopedCollections,
  submitBookingRequestToCloud,
  syncPublicRoomsFromRooms,
  syncWebDataToCloud,
  tenantMarkPaymentPaidInCloud,
} from '../services/firestoreSync';
import {
  Room,
  Tenant,
  Payment,
  AuditLog,
  UserSession,
  UserRole,
  ThemeTemplate,
  KostConfig,
  RoomStatus,
  PaymentMethod,
  InventoryItem,
  InventoryCondition,
  InventoryCategory,
  MaintenanceRecord,
  Announcement,
  AnnouncementCategory,
  AnnouncementAudience,
  ProofPhoto,
  TechnicianPartner,
  GuestEntry,
  SecurityNightCheck,
} from '../types/kost';
import {
  INITIAL_ROOMS,
  INITIAL_TENANTS,
  INITIAL_PAYMENTS,
  INITIAL_AUDIT_LOGS,
  DEFAULT_KOST_CONFIG,
  INITIAL_ANNOUNCEMENTS,
  INITIAL_TECHNICIANS,
  INITIAL_GUESTS,
  INITIAL_NIGHT_CHECKS,
} from '../data/initialData';
import { INITIAL_PROOF_PHOTOS } from '../data/initialProofPhotos';
import { INITIAL_INVENTORY } from '../data/initialInventory';
import { generateJwtToken, encryptSensitiveData } from '../utils/security';

interface KostContextType {
  rooms: Room[];
  tenants: Tenant[];
  payments: Payment[];
  auditLogs: AuditLog[];
  inventory: InventoryItem[];
  config: KostConfig;
  currentUser: UserSession;
  isAuthenticated: boolean;
  firebaseUser: User | null;
  isAuthReady: boolean;
  isCloudConnected: boolean;
  isSyncingCloud: boolean;
  lastCloudSyncAt: string | null;
  syncWebToCloud: () => Promise<{ success: boolean; message: string }>;
  syncCloudToWeb: () => Promise<{ success: boolean; message: string }>;
  themeTemplate: ThemeTemplate;
  setThemeTemplate: (theme: ThemeTemplate) => void;
  switchRole: (role: UserRole, targetTenantId?: string) => void;
  loginAsAdmin: () => void;
  loginAsStaff: () => void;
  loginAsTenant: (tenantId: string) => { success: boolean; message: string };
  loginWithGoogle: () => Promise<{ success: boolean; message: string }>;
  linkCloudGoogle: () => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  logoutTenant: () => void;
  addTenant: (data: Omit<Tenant, 'id' | 'encryptedNik' | 'isActive'>) => { success: boolean; message: string; tenantId?: string };
  submitPublicBooking: (
    data: Omit<Tenant, 'id' | 'encryptedNik' | 'isActive'>
  ) => Promise<{ success: boolean; message: string; tenantId?: string; savedToCloud?: boolean }>;
  checkoutTenant: (tenantId: string) => { success: boolean; message: string };
  recordPayment: (paymentId: string, method: PaymentMethod, notes?: string, proofUrl?: string) => void;
  createManualPayment: (data: Omit<Payment, 'id' | 'invoiceNumber'>) => void;
  updateRoomStatus: (roomId: string, status: RoomStatus, notes?: string) => void;
  addAuditLog: (action: string, details: string, queryType?: 'PARAMETERIZED_SQL' | 'RAW_SQL_BLOCKED', status?: 'SUCCESS' | 'BLOCKED') => void;
  addInventoryItem: (data: Omit<InventoryItem, 'id' | 'assetCode' | 'maintenanceHistory'>) => void;
  updateInventoryItem: (id: string, updates: Partial<InventoryItem>) => void;
  deleteInventoryItem: (id: string) => void;
  recordMaintenance: (itemId: string, record: Omit<MaintenanceRecord, 'id'>) => void;
  quickUpdateCondition: (itemId: string, newCondition: InventoryCondition, notes?: string) => void;
  reportTenantDamage: (data: {
    inventoryItemId?: string;
    roomNumber: string;
    itemName: string;
    category?: InventoryCategory;
    condition: InventoryCondition;
    damageDescription: string;
    reporterName: string;
    reporterPhone?: string;
  }) => { success: boolean; message: string; itemId: string };
  extendLease: (tenantId: string, additionalMonths: number, customEndDate?: string) => { success: boolean; message: string };
  markTenantContacted: (tenantId: string) => void;
  resetToDemoData: () => void;
  announcements: Announcement[];
  addAnnouncement: (data: Omit<Announcement, 'id' | 'createdAt'>) => { success: boolean; message: string };
  deleteAnnouncement: (id: string) => void;
  togglePinAnnouncement: (id: string) => void;
  updateKostConfig: (updates: Partial<KostConfig>) => void;
  proofPhotos: ProofPhoto[];
  addProofPhoto: (photo: Omit<ProofPhoto, 'id' | 'uploadedAt' | 'verified'>) => void;
  updateProofPhoto: (id: string, updates: Partial<ProofPhoto>) => void;
  deleteProofPhoto: (id: string) => void;
  updateRoomPhoto: (roomId: string, photoUrl: string) => void;
  technicians: TechnicianPartner[];
  addTechnician: (partner: Omit<TechnicianPartner, 'id'>) => void;
  updateTechnician: (id: string, updates: Partial<TechnicianPartner>) => void;
  deleteTechnician: (id: string) => void;
  guests: GuestEntry[];
  addGuestEntry: (entry: Omit<GuestEntry, 'id' | 'status' | 'checkInTime'>) => { success: boolean; message: string };
  checkOutGuest: (guestId: string) => void;
  deleteGuestEntry: (guestId: string) => void;
  nightChecks: SecurityNightCheck[];
  addNightCheck: (check: Omit<SecurityNightCheck, 'id' | 'timestamp'>) => void;
  generateMonthlyInvoices: (monthPeriod: string) => { created: number; skipped: number };
}

const KostContext = createContext<KostContextType | undefined>(undefined);

const ADMIN_USER = {
  id: 'usr-admin-01',
  username: 'admin',
  name: 'Pak Memed',
  role: 'admin' as UserRole,
};

const STAFF_USER = {
  id: 'usr-staff-02',
  username: 'staff',
  name: 'Pak Supartono',
  role: 'staff' as UserRole,
};

const GUEST_USER: UserSession = {
  id: '',
  username: '',
  name: 'Tamu',
  role: 'tenant',
  token: '',
  expiresAt: '',
};

export const KostProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Local storage keys
  const STORAGE_PREFIX = 'kost_putri_dewi_v3_';

  const [rooms, setRooms] = useState<Room[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}rooms`);
    if (!saved) return INITIAL_ROOMS;
    try {
      const parsed: Room[] = JSON.parse(saved);
      if (!Array.isArray(parsed)) return INITIAL_ROOMS;
      return parsed.map((r) => {
        if (r.photoUrl && r.photoUrl.startsWith('data:')) return r;
        const defaultPhoto = r.floor === 1 ? '/images/kamar-standard.png' : '/images/kamar-vip.png';
        if (
          !r.photoUrl ||
          r.photoUrl.startsWith('/src/assets/images/') ||
          r.photoUrl.startsWith('/assets/aistudio/')
        ) {
          return { ...r, photoUrl: defaultPhoto };
        }
        return r;
      });
    } catch {
      return INITIAL_ROOMS;
    }
  });

  const [tenants, setTenants] = useState<Tenant[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}tenants`);
    if (!saved) return INITIAL_TENANTS;
    try {
      const parsed: Tenant[] = JSON.parse(saved);
      // Ensure leaseEndDate is present for demo consistency
      return parsed.map((t) => {
        if (!t.leaseEndDate) {
          const init = INITIAL_TENANTS.find((item) => item.id === t.id);
          if (init?.leaseEndDate) {
            return {
              ...t,
              leaseEndDate: init.leaseEndDate,
              leaseDurationMonths: init.leaseDurationMonths || 6,
              lastContactedDate: init.lastContactedDate,
            };
          }
          // Default fallback
          const start = new Date(t.startDate || '2026-01-01');
          start.setMonth(start.getMonth() + 6);
          return {
            ...t,
            leaseDurationMonths: t.leaseDurationMonths || 6,
            leaseEndDate: start.toISOString().split('T')[0],
          };
        }
        return t;
      });
    } catch {
      return INITIAL_TENANTS;
    }
  });

  const [payments, setPayments] = useState<Payment[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}payments`);
    if (!saved) return INITIAL_PAYMENTS;
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length < 15) {
        return INITIAL_PAYMENTS;
      }
      return parsed;
    } catch {
      return INITIAL_PAYMENTS;
    }
  });

  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}audit_logs`);
    return saved ? JSON.parse(saved) : INITIAL_AUDIT_LOGS;
  });

  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}inventory`);
    if (!saved) return INITIAL_INVENTORY;
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      return INITIAL_INVENTORY;
    } catch {
      return INITIAL_INVENTORY;
    }
  });

  const [announcements, setAnnouncements] = useState<Announcement[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}announcements`);
    if (!saved) return INITIAL_ANNOUNCEMENTS;
    try {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      return INITIAL_ANNOUNCEMENTS;
    } catch {
      return INITIAL_ANNOUNCEMENTS;
    }
  });

  const [themeTemplate, setThemeTemplateState] = useState<ThemeTemplate>(() => {
    return (localStorage.getItem(`${STORAGE_PREFIX}theme`) as ThemeTemplate) || 'minimal-slate';
  });

  const [currentUser, setCurrentUser] = useState<UserSession>(() => {
    // Only restore session from sessionStorage (tab session), never persistent auto-login
    const saved = sessionStorage.getItem(`${STORAGE_PREFIX}session_user`);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {}
    }
    return GUEST_USER;
  });

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    // Strictly no auto-login on browser restart / new session
    const saved = sessionStorage.getItem(`${STORAGE_PREFIX}session_user`);
    return Boolean(saved);
  });

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState<boolean>(false);
  const [isCloudConnected, setIsCloudConnected] = useState<boolean>(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState<boolean>(false);
  const [lastCloudSyncAt, setLastCloudSyncAt] = useState<string | null>(null);
  const hasSeededRef = useRef<boolean>(false);
  const processingBookingsRef = useRef<Set<string>>(new Set());
  const roomsRef = useRef<Room[]>(rooms);

  // Clean up legacy localStorage auth keys to prevent accidental auto-login
  useEffect(() => {
    localStorage.removeItem(`${STORAGE_PREFIX}auth_active`);
  }, []);

  const [config, setConfig] = useState<KostConfig>(() => {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}config`);
    const rawCustomHero = localStorage.getItem('kost_custom_hero_image');
    const customHeroImage =
      rawCustomHero && (rawCustomHero.startsWith('/src/assets/images/') || rawCustomHero.startsWith('/assets/aistudio/'))
        ? '/images/fasad-depan.png'
        : rawCustomHero;
    if (!saved) {
      return customHeroImage ? { ...DEFAULT_KOST_CONFIG, heroImageUrl: customHeroImage } : DEFAULT_KOST_CONFIG;
    }
    try {
      const parsed = JSON.parse(saved);
      if (parsed.bankAccount && parsed.bankAccount.accountHolder?.includes('Dewi Maharani')) {
        parsed.bankAccount.accountHolder = 'Pak Memed (Kost Putri Dewi)';
      }
      if (!parsed.phone || parsed.phone === '081234567890') {
        parsed.phone = '085117242758';
      }
      if (
        parsed.heroImageUrl &&
        (parsed.heroImageUrl.startsWith('/src/assets/images/') || parsed.heroImageUrl.startsWith('/assets/aistudio/'))
      ) {
        parsed.heroImageUrl = '/images/fasad-depan.png';
      }
      const isCustomDataUrl = typeof parsed.qrisImageUrl === 'string' && parsed.qrisImageUrl.startsWith('data:');
      return {
        ...DEFAULT_KOST_CONFIG,
        ...parsed,
        heroImageUrl: parsed.heroImageUrl || customHeroImage || DEFAULT_KOST_CONFIG.heroImageUrl,
        phone: !parsed.phone || parsed.phone === '081234567890' ? '085117242758' : parsed.phone,
        qrisImageUrl: isCustomDataUrl ? parsed.qrisImageUrl : DEFAULT_KOST_CONFIG.qrisImageUrl,
        qrisNmid: parsed.qrisNmid || DEFAULT_KOST_CONFIG.qrisNmid,
      };
    } catch {
      return customHeroImage ? { ...DEFAULT_KOST_CONFIG, heroImageUrl: customHeroImage } : DEFAULT_KOST_CONFIG;
    }
  });

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem(`${STORAGE_PREFIX}config`, JSON.stringify(config));
    if (config.heroImageUrl) {
      try {
        localStorage.setItem('kost_custom_hero_image', config.heroImageUrl);
      } catch {}
    }
  }, [config]);

  const updateKostConfig = (updates: Partial<KostConfig>) => {
    if (updates.heroImageUrl) {
      try {
        localStorage.setItem('kost_custom_hero_image', updates.heroImageUrl);
      } catch {}
    }
    const nextConfig = { ...config, ...updates };
    setConfig(nextConfig);

    const updatedRoomsForCloud: Room[] = [];
    if (updates.floor1Price !== undefined || updates.floor2Price !== undefined) {
      setRooms((prev) =>
        prev.map((r) => {
          const nextPrice =
            r.floor === 1 && updates.floor1Price !== undefined
              ? updates.floor1Price
              : r.floor === 2 && updates.floor2Price !== undefined
                ? updates.floor2Price
                : r.priceMonthly;
          if (nextPrice !== r.priceMonthly) {
            const updatedRoom = { ...r, priceMonthly: nextPrice };
            updatedRoomsForCloud.push(updatedRoom);
            return updatedRoom;
          }
          return r;
        })
      );
    }

    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void savePublicConfigToCloud(nextConfig);
      updatedRoomsForCloud.forEach((r) => {
        void saveRoomToCloud(r);
      });
    }
    addAuditLog('UPDATE_CONFIG', 'Memperbarui konfigurasi sistem & tampilan landing page kost', 'PARAMETERIZED_SQL');
  };

  // Sync to local storage & keep latest rooms ref
  useEffect(() => {
    roomsRef.current = rooms;
    localStorage.setItem(`${STORAGE_PREFIX}rooms`, JSON.stringify(rooms));
  }, [rooms]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_PREFIX}tenants`, JSON.stringify(tenants));
  }, [tenants]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_PREFIX}payments`, JSON.stringify(payments));
  }, [payments]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_PREFIX}audit_logs`, JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_PREFIX}inventory`, JSON.stringify(inventory));
  }, [inventory]);

  useEffect(() => {
    localStorage.setItem(`${STORAGE_PREFIX}announcements`, JSON.stringify(announcements));
  }, [announcements]);

  const [proofPhotos, setProofPhotos] = useState<ProofPhoto[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}proof_photos`);
    const migrated = localStorage.getItem(`${STORAGE_PREFIX}real_photos_v5`);
    if (!saved) {
      localStorage.setItem(`${STORAGE_PREFIX}real_photos_v5`, 'true');
      return INITIAL_PROOF_PHOTOS;
    }
    try {
      const parsed: ProofPhoto[] = JSON.parse(saved);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        localStorage.setItem(`${STORAGE_PREFIX}real_photos_v5`, 'true');
        return INITIAL_PROOF_PHOTOS;
      }
      if (!migrated) {
        const defaultMap = new Map(INITIAL_PROOF_PHOTOS.map((p) => [p.id, p]));
        const updatedList = parsed.map((item) => {
          const replacement = defaultMap.get(item.id);
          if (
            replacement &&
            !item.imageUrl.startsWith('data:') &&
            replacement.imageUrl.startsWith('/images/') &&
            item.imageUrl !== replacement.imageUrl
          ) {
            return replacement;
          }
          return item;
        });
        const existingIds = new Set(updatedList.map((p) => p.id));
        const newDefaults = INITIAL_PROOF_PHOTOS.filter((p) => !existingIds.has(p.id));
        localStorage.setItem(`${STORAGE_PREFIX}real_photos_v5`, 'true');
        return [...newDefaults, ...updatedList];
      }
      return parsed;
    } catch {
      return INITIAL_PROOF_PHOTOS;
    }
  });

  useEffect(() => {
    localStorage.setItem(`${STORAGE_PREFIX}proof_photos`, JSON.stringify(proofPhotos));
  }, [proofPhotos]);

  const addProofPhoto = (data: Omit<ProofPhoto, 'id' | 'uploadedAt' | 'verified'>) => {
    const newPhoto: ProofPhoto = {
      ...data,
      id: `proof-${Date.now()}`,
      uploadedAt: new Date().toISOString().split('T')[0],
      verified: true,
    };
    setProofPhotos((prev) => [newPhoto, ...prev]);
    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void saveProofPhotoToCloud(newPhoto);
    }
    addAuditLog('UPLOAD_PROOF_PHOTO', `Mengunggah foto bukti fisik [${data.title}] kategori ${data.category}`, 'PARAMETERIZED_SQL');
  };

  const updateProofPhoto = (id: string, updates: Partial<ProofPhoto>) => {
    const existing = proofPhotos.find((p) => p.id === id);
    const updated = existing ? { ...existing, ...updates } : undefined;
    setProofPhotos((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
    if (updated && auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void saveProofPhotoToCloud(updated);
    }
    addAuditLog('UPDATE_PROOF_PHOTO', `Memperbarui foto bukti fisik ID ${id}`, 'PARAMETERIZED_SQL');
  };

  const deleteProofPhoto = (id: string) => {
    setProofPhotos((prev) => prev.filter((p) => p.id !== id));
    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void deleteDocFromCloud('proof_photos', id);
    }
    addAuditLog('DELETE_PROOF_PHOTO', `Menghapus foto bukti fisik ID ${id}`, 'PARAMETERIZED_SQL');
  };

  const updateRoomPhoto = (roomId: string, photoUrl: string) => {
    const target = rooms.find((r) => r.id === roomId);
    const updated = target ? { ...target, photoUrl } : undefined;
    setRooms((prev) => prev.map((r) => (r.id === roomId ? { ...r, photoUrl } : r)));
    if (updated && auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void saveRoomToCloud(updated);
    }
    addAuditLog('UPDATE_ROOM_PHOTO', `Memperbarui foto bukti fisik untuk kamar ID ${roomId}`, 'PARAMETERIZED_SQL');
  };

  const [technicians, setTechnicians] = useState<TechnicianPartner[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}technicians`);
    if (!saved) return INITIAL_TECHNICIANS;
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_TECHNICIANS;
    } catch {
      return INITIAL_TECHNICIANS;
    }
  });

  useEffect(() => {
    localStorage.setItem(`${STORAGE_PREFIX}technicians`, JSON.stringify(technicians));
  }, [technicians]);

  const addTechnician = (data: Omit<TechnicianPartner, 'id'>) => {
    const newPartner: TechnicianPartner = {
      ...data,
      id: `tech-${Date.now()}`,
    };
    setTechnicians((prev) => [newPartner, ...prev]);
    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void saveTechnicianToCloud(newPartner);
    }
    addAuditLog('ADD_TECHNICIAN', `Menambahkan mitra teknisi baru [${data.name}] (${data.specialtyLabel})`, 'PARAMETERIZED_SQL');
  };

  const updateTechnician = (id: string, updates: Partial<TechnicianPartner>) => {
    const target = technicians.find((t) => t.id === id);
    const updated = target ? { ...target, ...updates } : undefined;
    setTechnicians((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...updates } : t))
    );
    if (updated && auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void saveTechnicianToCloud(updated);
    }
    addAuditLog('UPDATE_TECHNICIAN', `Memperbarui data mitra teknisi [${id}]`, 'PARAMETERIZED_SQL');
  };

  const deleteTechnician = (id: string) => {
    const partner = technicians.find((t) => t.id === id);
    setTechnicians((prev) => prev.filter((t) => t.id !== id));
    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void deleteDocFromCloud('technicians', id);
    }
    addAuditLog('DELETE_TECHNICIAN', `Menghapus mitra teknisi [${partner ? partner.name : id}]`, 'PARAMETERIZED_SQL');
  };

  // =========================================================================
  // BUKU TAMU & OPERASIONAL KEAMANAN KOST PUTRI
  // =========================================================================
  const [guests, setGuests] = useState<GuestEntry[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}guests`);
    if (!saved) return INITIAL_GUESTS;
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_GUESTS;
    } catch {
      return INITIAL_GUESTS;
    }
  });

  useEffect(() => {
    localStorage.setItem(`${STORAGE_PREFIX}guests`, JSON.stringify(guests));
  }, [guests]);

  const addGuestEntry = (entry: Omit<GuestEntry, 'id' | 'status' | 'checkInTime'>) => {
    const now = new Date();
    const formattedTime = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const newGuest: GuestEntry = {
      ...entry,
      id: `gst-${Date.now()}`,
      checkInTime: formattedTime,
      status: 'active',
    };
    setGuests((prev) => [newGuest, ...prev]);
    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void saveGuestToCloud(newGuest);
    }
    addAuditLog('REGISTER_GUEST', `Mencatat tamu berkunjung: ${entry.guestName} (${entry.guestGender}) ke Kamar ${entry.roomNumber} - Penghuni: ${entry.tenantName}`, 'PARAMETERIZED_SQL');
    return { success: true, message: `Tamu ${entry.guestName} berhasil dicatat di buku tamu.` };
  };

  const checkOutGuest = (guestId: string) => {
    const now = new Date();
    const formattedTime = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const existing = guests.find((g) => g.id === guestId);
    setGuests((prev) =>
      prev.map((g) => (g.id === guestId ? { ...g, status: 'checked_out', checkOutTime: formattedTime } : g))
    );
    if (existing && auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void saveGuestToCloud({ ...existing, status: 'checked_out', checkOutTime: formattedTime });
    }
    addAuditLog('CHECKOUT_GUEST', `Check-out tamu ID ${guestId}`, 'PARAMETERIZED_SQL');
  };

  const deleteGuestEntry = (guestId: string) => {
    setGuests((prev) => prev.filter((g) => g.id !== guestId));
    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void deleteDocFromCloud('guests', guestId);
    }
    addAuditLog('DELETE_GUEST_ENTRY', `Menghapus catatan buku tamu ID ${guestId}`, 'PARAMETERIZED_SQL');
  };

  const [nightChecks, setNightChecks] = useState<SecurityNightCheck[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_PREFIX}night_checks`);
    if (!saved) return INITIAL_NIGHT_CHECKS;
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_NIGHT_CHECKS;
    } catch {
      return INITIAL_NIGHT_CHECKS;
    }
  });

  useEffect(() => {
    localStorage.setItem(`${STORAGE_PREFIX}night_checks`, JSON.stringify(nightChecks));
  }, [nightChecks]);

  const addNightCheck = (check: Omit<SecurityNightCheck, 'id' | 'timestamp'>) => {
    const now = new Date();
    const formattedTime = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const newRecord: SecurityNightCheck = {
      ...check,
      id: `chk-${Date.now()}`,
      timestamp: formattedTime,
    };
    setNightChecks((prev) => [newRecord, ...prev]);
    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void saveNightCheckToCloud(newRecord);
    }
    addAuditLog('SECURITY_NIGHT_CHECK', `Pencatatan kontrol keamanan malam hari oleh ${check.officerName}`, 'PARAMETERIZED_SQL');
  };

  // =========================================================================
  // GENERATE TAGIHAN BULANAN MASSAL (BATCH INVOICING)
  // =========================================================================
  const generateMonthlyInvoices = (monthPeriod: string) => {
    const activeTenants = tenants.filter((t) => t.isActive);
    let createdCount = 0;
    let skippedCount = 0;
    const newPaymentsToAdd: Payment[] = [];

    const [monthName, yearStr] = monthPeriod.split(' ');
    const year = parseInt(yearStr || '2026', 10);
    const monthMap: Record<string, string> = {
      Januari: '01',
      Februari: '02',
      Maret: '03',
      April: '04',
      Mei: '05',
      Juni: '06',
      Juli: '07',
      Agustus: '08',
      September: '09',
      Oktober: '10',
      November: '11',
      Desember: '12',
    };
    const monthNum = monthMap[monthName] || '10';

    activeTenants.forEach((t) => {
      const alreadyHas = payments.some(
        (p) => p.tenantId === t.id && p.monthPeriod.toLowerCase() === monthPeriod.toLowerCase()
      );
      if (alreadyHas) {
        skippedCount++;
        return;
      }

      const dueDayFormatted = String(t.dueDay || 5).padStart(2, '0');
      const invoiceNumber = `KPD-${year}${monthNum}-${t.roomNumber}-${Math.floor(100 + Math.random() * 900)}`;

      newPaymentsToAdd.push({
        id: `pay-${Date.now()}-${t.id}`,
        invoiceNumber,
        tenantId: t.id,
        tenantName: t.fullName,
        roomId: t.roomId,
        roomNumber: t.roomNumber,
        monthPeriod,
        dueDate: `${year}-${monthNum}-${dueDayFormatted}`,
        amount: t.monthlyRate,
        penalty: 0,
        discount: 0,
        totalAmount: t.monthlyRate,
        status: 'pending',
        notes: `Tagihan sewa berkala ${monthPeriod} - Kamar ${t.roomNumber}`,
      });
      createdCount++;
    });

    if (newPaymentsToAdd.length > 0) {
      setPayments((prev) => [...newPaymentsToAdd, ...prev]);
      if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
        newPaymentsToAdd.forEach((p) => {
          const tenant = tenants.find((t) => t.id === p.tenantId);
          void savePaymentToCloud(p, tenant?.email);
        });
      }
      addAuditLog(
        'GENERATE_BATCH_INVOICES',
        `Membuat ${createdCount} tagihan berkala untuk periode ${monthPeriod}`,
        'PARAMETERIZED_SQL'
      );
    }

    return { created: createdCount, skipped: skippedCount };
  };

  useEffect(() => {
    localStorage.setItem(`${STORAGE_PREFIX}theme`, themeTemplate);
  }, [themeTemplate]);

  const setThemeTemplate = (theme: ThemeTemplate) => {
    setThemeTemplateState(theme);
    addAuditLog('CHANGE_THEME', `Mengganti template UI/UX ke: ${theme}`, 'PARAMETERIZED_SQL');
  };

  const addAuditLog = (
    action: string,
    details: string,
    queryType: 'PARAMETERIZED_SQL' | 'RAW_SQL_BLOCKED' = 'PARAMETERIZED_SQL',
    status: 'SUCCESS' | 'BLOCKED' = 'SUCCESS'
  ) => {
    const newLog: AuditLog = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      actor: `${currentUser.username} (${currentUser.name})`,
      role: currentUser.role.toUpperCase(),
      action,
      details,
      ipAddress: '180.252.164.21',
      status,
      queryType,
    };
    setAuditLogs((prev) => [newLog, ...prev.slice(0, 49)]); // Keep last 50 logs
    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void saveAuditLogToCloud(newLog);
    }
  };

  const loginAsAdmin = () => {
    const base = ADMIN_USER;
    const token = generateJwtToken(base);
    const session: UserSession = {
      ...base,
      token,
      expiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    };
    setCurrentUser(session);
    setIsAuthenticated(true);
    sessionStorage.setItem(`${STORAGE_PREFIX}session_user`, JSON.stringify(session));
    addAuditLog('LOGIN_ADMIN', 'Pemilik Kost [Pak Memed] berhasil masuk ke sistem.', 'PARAMETERIZED_SQL');
  };

  const loginAsStaff = () => {
    const base = STAFF_USER;
    const token = generateJwtToken(base);
    const session: UserSession = {
      ...base,
      token,
      expiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    };
    setCurrentUser(session);
    setIsAuthenticated(true);
    sessionStorage.setItem(`${STORAGE_PREFIX}session_user`, JSON.stringify(session));
    addAuditLog('LOGIN_STAFF', 'Staf Operasional [Pak Supartono] berhasil masuk ke sistem.', 'PARAMETERIZED_SQL');
  };

  const loginAsTenant = (tenantId: string): { success: boolean; message: string } => {
    const tenant = tenants.find((t) => t.id === tenantId);
    if (!tenant) {
      return { success: false, message: 'Data penghuni tidak ditemukan.' };
    }
    const tenantSession: UserSession = {
      id: tenant.id,
      username: tenant.phone || `penghuni_${tenant.roomNumber}`,
      name: tenant.fullName,
      role: 'tenant',
      tenantId: tenant.id,
      roomNumber: tenant.roomNumber,
      token: generateJwtToken({
        id: tenant.id,
        username: tenant.phone || tenant.roomNumber,
        name: tenant.fullName,
        role: 'tenant',
      }),
      expiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    };
    setCurrentUser(tenantSession);
    setIsAuthenticated(true);
    sessionStorage.setItem(`${STORAGE_PREFIX}session_user`, JSON.stringify(tenantSession));
    addAuditLog(
      'TENANT_LOGIN',
      `Penghuni [${tenant.fullName}] (Kamar ${tenant.roomNumber}) berhasil masuk ke Portal Pembayaran Mandiri.`,
      'PARAMETERIZED_SQL'
    );
    return { success: true, message: `Selamat datang, ${tenant.fullName}!` };
  };

  const logout = () => {
    const oldName = currentUser.name;
    setIsAuthenticated(false);
    setCurrentUser(GUEST_USER);
    sessionStorage.removeItem(`${STORAGE_PREFIX}session_user`);
    localStorage.removeItem(`${STORAGE_PREFIX}auth_active`);
    if (auth.currentUser) {
      void signOut(auth);
    }
    addAuditLog('LOGOUT', `Pengguna [${oldName}] telah keluar dari sistem.`, 'PARAMETERIZED_SQL');
  };

  const logoutTenant = () => {
    logout();
  };

  const loginWithGoogle = async (): Promise<{ success: boolean; message: string }> => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      const role = await resolveCloudRole(user.uid, user.email);
      if (role === 'admin') {
        loginAsAdmin();
        return { success: true, message: 'Berhasil masuk sebagai Admin (Cloud Sync aktif).' };
      }
      if (role === 'staff') {
        loginAsStaff();
        return { success: true, message: 'Berhasil masuk sebagai Staf.' };
      }
      const matchedTenant = tenants.find(
        (t) => t.email && user.email && t.email.toLowerCase() === user.email.toLowerCase()
      );
      if (matchedTenant) {
        return loginAsTenant(matchedTenant.id);
      }
      await signOut(auth);
      return {
        success: false,
        message: `Email ${user.email || ''} belum terdaftar sebagai pengelola atau penghuni aktif.`,
      };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal masuk dengan Google.';
      return { success: false, message: msg };
    }
  };

  const linkCloudGoogle = async (): Promise<{ success: boolean; message: string }> => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user.email?.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL) {
        return {
          success: false,
          message: `Gunakan akun Google pengelola (${BOOTSTRAPPED_ADMIN_EMAIL}) untuk sinkronisasi database cloud.`,
        };
      }
      return { success: true, message: 'Database Cloud Firestore terhubung & sinkronisasi real-time aktif!' };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal menghubungkan akun Google.';
      return { success: false, message: msg };
    }
  };

  const switchRole = (role: UserRole, targetTenantId?: string) => {
    // Keamanan: Penghuni tidak diizinkan mengubah role ke admin atau staf
    if (currentUser.role === 'tenant') {
      return;
    }
    if (role === 'tenant') {
      const activeTenant = targetTenantId
        ? tenants.find((t) => t.id === targetTenantId)
        : tenants.find((t) => t.isActive);
      if (activeTenant) {
        loginAsTenant(activeTenant.id);
        return;
      }
    }
    const base = role === 'admin' ? ADMIN_USER : STAFF_USER;
    const token = generateJwtToken(base);
    const session: UserSession = {
      ...base,
      token,
      expiresAt: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
    };
    setCurrentUser(session);
    sessionStorage.setItem(`${STORAGE_PREFIX}session_user`, JSON.stringify(session));
    addAuditLog('SWITCH_ROLE', `Beralih peran akun menjadi ${role.toUpperCase()} (JWT token di-regenerate)`, 'PARAMETERIZED_SQL');
  };

  const addTenant = (data: Omit<Tenant, 'id' | 'encryptedNik' | 'isActive'>) => {
    // Check if room is available
    const targetRoom = rooms.find((r) => r.id === data.roomId);
    if (!targetRoom || (targetRoom.status !== 'available' && targetRoom.status !== 'reserved')) {
      return { success: false, message: 'Kamar yang dipilih sedang tidak tersedia.' };
    }

    const newId = `tenant-${Date.now()}`;
    const encryptedNik = encryptSensitiveData(data.nik);

    const duration = data.leaseDurationMonths || 6;
    let leaseEndDate = data.leaseEndDate;
    if (!leaseEndDate) {
      const start = new Date(data.startDate || new Date().toISOString().split('T')[0]);
      start.setMonth(start.getMonth() + duration);
      leaseEndDate = start.toISOString().split('T')[0];
    }

    const newTenant: Tenant = {
      ...data,
      id: newId,
      gender: data.gender || 'female',
      encryptedNik,
      isActive: true,
      leaseDurationMonths: duration,
      leaseEndDate,
    };

    const updatedRoom: Room = {
      ...targetRoom,
      status: 'occupied',
      currentTenantId: newId,
      currentTenantName: data.fullName,
    };

    // Update room status
    setRooms((prev) => prev.map((r) => (r.id === data.roomId ? updatedRoom : r)));

    setTenants((prev) => [newTenant, ...prev]);

    // Automatically generate first month billing invoice
    const currentMonth = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date());
    const invoiceNum = `INV/${new Date().getFullYear()}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${targetRoom.number}`;

    const newPayment: Payment = {
      id: `pay-${Date.now()}`,
      invoiceNumber: invoiceNum,
      tenantId: newId,
      tenantName: data.fullName,
      roomId: data.roomId,
      roomNumber: targetRoom.number,
      monthPeriod: currentMonth,
      dueDate: data.startDate,
      amount: data.monthlyRate,
      penalty: 0,
      discount: 0,
      totalAmount: data.monthlyRate,
      status: 'pending',
      notes: `Tagihan bulan pertama saat check-in kamar ${targetRoom.number}`,
    };

    setPayments((prev) => [newPayment, ...prev]);

    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void (async () => {
        await saveRoomToCloud(updatedRoom);
        await Promise.all([
          saveTenantToCloud(newTenant),
          savePaymentToCloud(newPayment, newTenant.email),
        ]);
      })();
    }

    addAuditLog(
      'ADD_TENANT',
      `Menambahkan penghuni baru [${data.fullName}] di Kamar ${targetRoom.number}. NIK dienkripsi dengan AES-256-GCM. Tagihan perdana digenerate otomatis.`,
      'PARAMETERIZED_SQL'
    );

    return {
      success: true,
      message: `Penghuni ${data.fullName} berhasil didaftarkan di Kamar ${targetRoom.number}!`,
      tenantId: newId,
    };
  };

  const submitPublicBooking = async (
    data: Omit<Tenant, 'id' | 'encryptedNik' | 'isActive'>
  ): Promise<{ success: boolean; message: string; tenantId?: string; savedToCloud?: boolean }> => {
    const targetRoom = rooms.find((r) => r.id === data.roomId);
    if (!targetRoom || (targetRoom.status !== 'available' && targetRoom.status !== 'reserved')) {
      return { success: false, message: 'Kamar yang dipilih sedang tidak tersedia.' };
    }

    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      const adminRes = addTenant(data);
      return { ...adminRes, savedToCloud: true };
    }

    const encryptedNik = encryptSensitiveData(data.nik);
    const bookingId = `bk-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;

    try {
      await submitBookingRequestToCloud({
        id: bookingId,
        roomId: targetRoom.id,
        roomNumber: targetRoom.number,
        fullName: data.fullName,
        nik: data.nik,
        encryptedNik,
        phone: data.phone,
        emergencyContactName: data.emergencyContactName || 'Orang Tua / Wali',
        emergencyContactPhone: data.emergencyContactPhone,
        occupation: data.occupation,
        institution: data.institution || 'Kost Putri Dewi',
        startDate: data.startDate,
        monthlyRate: data.monthlyRate ?? targetRoom.priceMonthly,
        depositAmount: data.depositAmount ?? 500000,
        leaseDurationMonths: data.leaseDurationMonths || 6,
        status: 'pending',
        createdAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Gagal mengirim data booking ke Firestore:', error);
      return {
        success: false,
        message: 'Gagal menyimpan booking ke database cloud. Pastikan koneksi internet aktif lalu coba lagi.',
      };
    }

    const localResult = addTenant(data);
    return {
      success: localResult.success,
      message: localResult.message,
      tenantId: localResult.tenantId,
      savedToCloud: true,
    };
  };

  const checkoutTenant = (tenantId: string) => {
    const tenant = tenants.find((t) => t.id === tenantId);
    if (!tenant) return { success: false, message: 'Penghuni tidak ditemukan.' };

    const updatedTenant = { ...tenant, isActive: false };
    const targetRoom = rooms.find((r) => r.id === tenant.roomId);
    const updatedRoom = targetRoom
      ? {
          ...targetRoom,
          status: 'available' as const,
          currentTenantId: undefined,
          currentTenantName: undefined,
        }
      : undefined;

    // Set tenant inactive
    setTenants((prev) => prev.map((t) => (t.id === tenantId ? updatedTenant : t)));

    // Reset room to available
    if (updatedRoom) {
      setRooms((prev) => prev.map((r) => (r.id === tenant.roomId ? updatedRoom : r)));
    }

    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void saveTenantToCloud(updatedTenant);
      if (updatedRoom) void saveRoomToCloud(updatedRoom);
    }

    addAuditLog(
      'CHECKOUT_TENANT',
      `Penghuni [${tenant.fullName}] melakukan check-out dari Kamar ${tenant.roomNumber}. Kamar kembali berstatus Kosong / Tersedia.`,
      'PARAMETERIZED_SQL'
    );

    return { success: true, message: `Check-out berhasil. Kamar ${tenant.roomNumber} kini berstatus tersedia.` };
  };

  const extendLease = (
    tenantId: string,
    additionalMonths: number,
    customEndDate?: string
  ): { success: boolean; message: string } => {
    const tenant = tenants.find((t) => t.id === tenantId);
    if (!tenant) return { success: false, message: 'Penghuni tidak ditemukan.' };

    let newEndDate = customEndDate;
    if (!newEndDate) {
      const baseDate = tenant.leaseEndDate ? new Date(tenant.leaseEndDate) : new Date();
      baseDate.setMonth(baseDate.getMonth() + additionalMonths);
      newEndDate = baseDate.toISOString().split('T')[0];
    }

    const extendedTenant: Tenant = {
      ...tenant,
      leaseEndDate: newEndDate,
      leaseDurationMonths: (tenant.leaseDurationMonths || 6) + additionalMonths,
      lastContactedDate: new Date().toISOString().split('T')[0],
    };

    setTenants((prev) => prev.map((t) => (t.id === tenantId ? extendedTenant : t)));

    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void saveTenantToCloud(extendedTenant);
    }

    addAuditLog(
      'EXTEND_LEASE',
      `Perpanjangan kontrak sewa Kamar ${tenant.roomNumber} (${tenant.fullName}) hingga ${newEndDate} (+${additionalMonths} bulan)`,
      'PARAMETERIZED_SQL'
    );

    return {
      success: true,
      message: `Kontrak sewa ${tenant.fullName} (Kamar ${tenant.roomNumber}) berhasil diperpanjang hingga ${newEndDate}!`,
    };
  };

  const markTenantContacted = (tenantId: string) => {
    const today = new Date().toISOString().split('T')[0];
    const tenant = tenants.find((t) => t.id === tenantId);
    setTenants((prev) =>
      prev.map((t) => (t.id === tenantId ? { ...t, lastContactedDate: today } : t))
    );
    if (tenant) {
      if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
        void saveTenantToCloud({ ...tenant, lastContactedDate: today });
      }
      addAuditLog(
        'CONTACT_TENANT',
        `Pemberitahuan/pengingat telah dikirimkan ke penghuni ${tenant.fullName} (Kamar ${tenant.roomNumber})`,
        'PARAMETERIZED_SQL'
      );
    }
  };

  const recordPayment = (
    paymentId: string,
    method: PaymentMethod,
    notes?: string,
    proofUrl?: string
  ) => {
    const today = new Date().toISOString().split('T')[0];
    const pay = payments.find((p) => p.id === paymentId);
    setPayments((prev) =>
      prev.map((p) => {
        if (p.id === paymentId) {
          return {
            ...p,
            status: 'paid',
            paymentDate: today,
            paymentMethod: method,
            notes: notes || p.notes,
            proofUrl: proofUrl || p.proofUrl,
          };
        }
        return p;
      })
    );

    if (pay) {
      if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
        const tenant = tenants.find((t) => t.id === pay.tenantId);
        void savePaymentToCloud(
          {
            ...pay,
            status: 'paid',
            paymentDate: today,
            paymentMethod: method,
            notes: notes || pay.notes,
            proofUrl: proofUrl || pay.proofUrl,
          },
          tenant?.email
        );
      } else if (auth.currentUser?.emailVerified) {
        void tenantMarkPaymentPaidInCloud(paymentId, method, today, notes || pay.notes, proofUrl || pay.proofUrl);
      }
      const actorLabel =
        currentUser.role === 'tenant'
          ? `Penghuni [${currentUser.name}] (Mandiri)`
          : `${currentUser.name} (${currentUser.role.toUpperCase()})`;
      addAuditLog(
        'RECORD_PAYMENT',
        `Pelunasan pembayaran [${pay.invoiceNumber}] sejumlah Rp ${pay.totalAmount.toLocaleString('id-ID')} via ${method.toUpperCase()} (${pay.tenantName} - Kamar ${pay.roomNumber}) dicatat oleh ${actorLabel}`,
        'PARAMETERIZED_SQL'
      );
    }
  };

  const createManualPayment = (data: Omit<Payment, 'id' | 'invoiceNumber'>) => {
    const invoiceNum = `INV/${new Date().getFullYear()}/${String(new Date().getMonth() + 1).padStart(2, '0')}/${data.roomNumber}-${Math.floor(Math.random() * 900 + 100)}`;
    const newPay: Payment = {
      ...data,
      id: `pay-${Date.now()}`,
      invoiceNumber: invoiceNum,
    };

    setPayments((prev) => [newPay, ...prev]);
    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      const tenant = tenants.find((t) => t.id === data.tenantId);
      void savePaymentToCloud(newPay, tenant?.email);
    }
    addAuditLog(
      'CREATE_BILL',
      `Membuat tagihan manual ${invoiceNum} untuk ${data.tenantName} (Kamar ${data.roomNumber}) periode ${data.monthPeriod}`,
      'PARAMETERIZED_SQL'
    );
  };

  const updateRoomStatus = (roomId: string, status: RoomStatus, notes?: string) => {
    const room = rooms.find((r) => r.id === roomId);
    setRooms((prev) =>
      prev.map((r) => {
        if (r.id === roomId) {
          return {
            ...r,
            status,
            notes: notes !== undefined ? notes : r.notes,
          };
        }
        return r;
      })
    );

    if (room) {
      if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
        void saveRoomToCloud({
          ...room,
          status,
          notes: notes !== undefined ? notes : room.notes,
        });
      }
      addAuditLog('UPDATE_ROOM', `Mengubah status Kamar ${room.number} menjadi [${status.toUpperCase()}]`, 'PARAMETERIZED_SQL');
    }
  };

  const addInventoryItem = (data: Omit<InventoryItem, 'id' | 'assetCode' | 'maintenanceHistory'>) => {
    const categoryPrefix = data.category.slice(0, 4).toUpperCase();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const assetCode = `INV-${data.roomNumber}-${categoryPrefix}-${randomSuffix}`;
    const newItem: InventoryItem = {
      ...data,
      id: `inv-${Date.now()}`,
      assetCode,
      maintenanceHistory: [],
    };
    setInventory((prev) => [newItem, ...prev]);
    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void saveInventoryToCloud(newItem);
    }
    addAuditLog(
      'ADD_INVENTORY',
      `Menambahkan fasilitas inventaris [${data.itemName}] di Kamar ${data.roomNumber} (${assetCode})`,
      'PARAMETERIZED_SQL'
    );
  };

  const updateInventoryItem = (id: string, updates: Partial<InventoryItem>) => {
    const existing = inventory.find((item) => item.id === id);
    setInventory((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...updates } : item))
    );
    if (existing && auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void saveInventoryToCloud({ ...existing, ...updates });
    }
    addAuditLog('UPDATE_INVENTORY', `Memperbarui data fasilitas inventaris ID ${id}`, 'PARAMETERIZED_SQL');
  };

  const deleteInventoryItem = (id: string) => {
    const item = inventory.find((i) => i.id === id);
    setInventory((prev) => prev.filter((i) => i.id !== id));
    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void deleteDocFromCloud('inventory', id);
    }
    if (item) {
      addAuditLog('DELETE_INVENTORY', `Menghapus fasilitas [${item.itemName}] dari Kamar ${item.roomNumber}`, 'PARAMETERIZED_SQL');
    }
  };

  const recordMaintenance = (itemId: string, record: Omit<MaintenanceRecord, 'id'>) => {
    const newRecord: MaintenanceRecord = {
      ...record,
      id: `mnt-${Date.now()}`,
    };
    const target = inventory.find((i) => i.id === itemId);
    const updatedTarget = target
      ? {
          ...target,
          condition: record.conditionAfter,
          lastCheckedDate: record.date,
          maintenanceHistory: [newRecord, ...(target.maintenanceHistory || [])],
          notes: record.notes
            ? `${target.notes ? target.notes + ' | ' : ''}Servis: ${record.action} (${record.date})`
            : target.notes,
        }
      : undefined;
    setInventory((prev) =>
      prev.map((item) => (item.id === itemId && updatedTarget ? updatedTarget : item))
    );
    if (updatedTarget && auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void saveInventoryToCloud(updatedTarget);
    }
    addAuditLog(
      'MAINTENANCE_LOG',
      `Mencatat perawatan/servis [${record.action}] untuk fasilitas ${target ? target.itemName : itemId} di Kamar ${target ? target.roomNumber : '-'} (Biaya: Rp ${record.cost.toLocaleString()})`,
      'PARAMETERIZED_SQL'
    );
  };

  const quickUpdateCondition = (itemId: string, newCondition: InventoryCondition, notes?: string) => {
    const today = new Date().toISOString().split('T')[0];
    const next = new Date();
    next.setMonth(next.getMonth() + 3);
    const nextCheckStr = next.toISOString().split('T')[0];

    const item = inventory.find((i) => i.id === itemId);
    const updatedItem = item
      ? {
          ...item,
          condition: newCondition,
          lastCheckedDate: today,
          nextCheckDate: nextCheckStr,
          inspectorName: currentUser.name,
          notes: notes !== undefined && notes !== '' ? notes : item.notes,
        }
      : undefined;

    setInventory((prev) =>
      prev.map((it) => (it.id === itemId && updatedItem ? updatedItem : it))
    );
    if (updatedItem && auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void saveInventoryToCloud(updatedItem);
    }
    addAuditLog(
      'INSPECT_INVENTORY',
      `Inspeksi kondisi fasilitas [${item ? item.itemName : itemId}] di Kamar ${item ? item.roomNumber : '-'}: status [${newCondition.toUpperCase()}] oleh ${currentUser.name}`,
      'PARAMETERIZED_SQL'
    );
  };

  const reportTenantDamage = (data: {
    inventoryItemId?: string;
    roomNumber: string;
    itemName: string;
    category?: InventoryCategory;
    condition: InventoryCondition;
    damageDescription: string;
    reporterName: string;
    reporterPhone?: string;
  }): { success: boolean; message: string; itemId: string } => {
    const today = new Date().toISOString().split('T')[0];
    let targetItemId = data.inventoryItemId;

    if (targetItemId) {
      const existing = inventory.find((i) => i.id === targetItemId);
      if (existing) {
        const newRecord: MaintenanceRecord = {
          id: `mnt-${Date.now()}`,
          date: today,
          action: `Laporan Kerusakan oleh Penghuni (${data.reporterName})`,
          cost: 0,
          performer: data.reporterName,
          conditionAfter: data.condition,
          notes: data.damageDescription,
        };
        const updatedItem: InventoryItem = {
          ...existing,
          condition: data.condition,
          lastCheckedDate: today,
          notes: `[Laporan Penghuni ${data.reporterName}]: ${data.damageDescription}`,
          reportedByTenant: {
            tenantName: data.reporterName,
            reportDate: today,
            description: data.damageDescription,
            phone: data.reporterPhone,
          },
          maintenanceHistory: [newRecord, ...(existing.maintenanceHistory || [])],
        };

        setInventory((prev) =>
          prev.map((item) => (item.id === targetItemId ? updatedItem : item))
        );
        if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
          void saveInventoryToCloud(updatedItem);
        }
      }
    } else {
      const categoryPrefix = (data.category || 'other').slice(0, 4).toUpperCase();
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const assetCode = `INV-${data.roomNumber}-${categoryPrefix}-${randomSuffix}`;
      const matchingRoom = rooms.find((r) => r.number === data.roomNumber);
      targetItemId = `inv-rep-${Date.now()}`;

      const newRecord: MaintenanceRecord = {
        id: `mnt-${Date.now()}`,
        date: today,
        action: `Laporan Kerusakan oleh Penghuni (${data.reporterName})`,
        cost: 0,
        performer: data.reporterName,
        conditionAfter: data.condition,
        notes: data.damageDescription,
      };

      const newItem: InventoryItem = {
        id: targetItemId,
        roomId: matchingRoom ? matchingRoom.id : `room-${data.roomNumber}`,
        roomNumber: data.roomNumber,
        itemName: data.itemName,
        category: data.category || 'other',
        assetCode,
        condition: data.condition,
        lastCheckedDate: today,
        nextCheckDate: today,
        inspectorName: data.reporterName,
        estimatedValue: 0,
        notes: `[Laporan Penghuni ${data.reporterName}]: ${data.damageDescription}`,
        reportedByTenant: {
          tenantName: data.reporterName,
          reportDate: today,
          description: data.damageDescription,
          phone: data.reporterPhone,
        },
        maintenanceHistory: [newRecord],
      };

      setInventory((prev) => [newItem, ...prev]);
      if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
        void saveInventoryToCloud(newItem);
      }
    }

    addAuditLog(
      'TENANT_DAMAGE_REPORT',
      `Penghuni [${data.reporterName}] melaporkan kerusakan [${data.itemName}] di Kamar ${data.roomNumber}: "${data.damageDescription}" (Status: ${data.condition.toUpperCase()})`,
      'PARAMETERIZED_SQL'
    );

    return {
      success: true,
      message: `Laporan kerusakan "${data.itemName}" berhasil dikirimkan ke pengelola kost.`,
      itemId: targetItemId || '',
    };
  };

  const addAnnouncement = (data: Omit<Announcement, 'id' | 'createdAt'>) => {
    const now = new Date();
    const formattedDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const newAnnouncement: Announcement = {
      ...data,
      id: `ann-${Date.now()}`,
      createdAt: formattedDate,
    };

    setAnnouncements((prev) => [newAnnouncement, ...prev]);
    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void saveAnnouncementToCloud(newAnnouncement);
    }
    addAuditLog(
      'BROADCAST_ANNOUNCEMENT',
      `Publikasi pesan broadcast "${data.title}" [${data.category.toUpperCase()}] untuk ${data.targetAudience === 'all' ? 'Semua Kamar' : data.targetAudience === 'floor1' ? 'Lantai 1' : 'Lantai 2'} oleh ${currentUser.name}`,
      'PARAMETERIZED_SQL'
    );
    return { success: true, message: 'Pesan pengumuman berhasil disiarkan ke portal seluruh penghuni!' };
  };

  const deleteAnnouncement = (id: string) => {
    const target = announcements.find((a) => a.id === id);
    setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    if (auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void deleteDocFromCloud('announcements', id);
    }
    if (target) {
      addAuditLog(
        'DELETE_ANNOUNCEMENT',
        `Menghapus pesan pengumuman broadcast: "${target.title}"`,
        'PARAMETERIZED_SQL'
      );
    }
  };

  const togglePinAnnouncement = (id: string) => {
    const target = announcements.find((a) => a.id === id);
    setAnnouncements((prev) =>
      prev.map((a) => (a.id === id ? { ...a, isPinned: !a.isPinned } : a))
    );
    if (target && auth.currentUser?.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
      void saveAnnouncementToCloud({ ...target, isPinned: !target.isPinned });
    }
  };

  // Real-time public Firestore sync (landing page & showcase data)
  useEffect(() => {
    const unsubs = subscribePublicCollections({
      onConfig: (cloudCfg) => {
        setConfig((prev) => ({ ...prev, ...cloudCfg }));
        setIsCloudConnected(true);
      },
      onPublicRooms: (publicRooms) => {
        if (auth.currentUser?.email?.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL) {
          setRooms(mergeRoomsWithTenRoomCatalog(publicRooms));
        }
        setIsCloudConnected(true);
      },
      onAnnouncements: (cloudAnns) => {
        setAnnouncements(cloudAnns);
      },
      onProofPhotos: (cloudPhotos) => {
        setProofPhotos(cloudPhotos);
      },
    });

    return () => {
      unsubs.forEach((u) => u());
    };
  }, []);

  const latestDataRef = useRef({
    config,
    rooms,
    tenants,
    payments,
    inventory,
    announcements,
    proofPhotos,
    technicians,
    guests,
    nightChecks,
    auditLogs,
  });

  latestDataRef.current = {
    config,
    rooms,
    tenants,
    payments,
    inventory,
    announcements,
    proofPhotos,
    technicians,
    guests,
    nightChecks,
    auditLogs,
  };

  const syncWebToCloud = async (): Promise<{ success: boolean; message: string }> => {
    if (auth.currentUser?.email?.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL) {
      return {
        success: false,
        message: `Hubungkan akun Google ${BOOTSTRAPPED_ADMIN_EMAIL} terlebih dahulu untuk menyinkronkan ke Cloud.`,
      };
    }
    setIsSyncingCloud(true);
    try {
      const { syncedCount } = await syncWebDataToCloud(latestDataRef.current);
      const stamp = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastCloudSyncAt(stamp);
      setIsCloudConnected(true);
      addAuditLog(
        'CLOUD_SYNC_PUSH',
        `Sinkronisasi penuh ${syncedCount} dokumen web ke Cloud Firestore (${BOOTSTRAPPED_ADMIN_EMAIL}) berhasil.`,
        'PARAMETERIZED_SQL'
      );
      return {
        success: true,
        message: `Berhasil menyinkronkan ${syncedCount} data web ke Cloud Firestore (${stamp}).`,
      };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal menyinkronkan data ke Cloud.';
      return { success: false, message: msg };
    } finally {
      setIsSyncingCloud(false);
    }
  };

  const syncCloudToWeb = async (): Promise<{ success: boolean; message: string }> => {
    if (auth.currentUser?.email?.toLowerCase() !== BOOTSTRAPPED_ADMIN_EMAIL) {
      return {
        success: false,
        message: `Hubungkan akun Google ${BOOTSTRAPPED_ADMIN_EMAIL} terlebih dahulu untuk memuat data Cloud.`,
      };
    }
    setIsSyncingCloud(true);
    try {
      const cloud = await fetchAllCloudData();
      if (cloud.config) setConfig((prev) => ({ ...prev, ...cloud.config }));
      if (cloud.rooms) setRooms(mergeRoomsWithTenRoomCatalog(cloud.rooms));
      if (cloud.tenants) setTenants(cloud.tenants);
      if (cloud.payments) setPayments(cloud.payments);
      if (cloud.inventory) setInventory(cloud.inventory);
      if (cloud.announcements) setAnnouncements(cloud.announcements);
      if (cloud.proofPhotos) setProofPhotos(cloud.proofPhotos);
      if (cloud.technicians) setTechnicians(cloud.technicians);
      if (cloud.guests) setGuests(cloud.guests);
      if (cloud.nightChecks) setNightChecks(cloud.nightChecks);
      if (cloud.auditLogs) setAuditLogs(cloud.auditLogs);
      const stamp = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastCloudSyncAt(stamp);
      setIsCloudConnected(true);
      return {
        success: true,
        message: `Data web berhasil diperbarui dari Cloud Firestore (${stamp}).`,
      };
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Gagal memuat data dari Cloud.';
      return { success: false, message: msg };
    } finally {
      setIsSyncingCloud(false);
    }
  };

  // Firebase Auth state & private role-scoped Firestore subscriptions
  useEffect(() => {
    let privateUnsubs: (() => void)[] = [];
    let isDisposed = false;

    const markSyncedNow = () => {
      setLastCloudSyncAt(
        new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    };

    const promotePendingBooking = async (bk: BookingRequestRecord) => {
      if (processingBookingsRef.current.has(bk.id)) return;
      processingBookingsRef.current.add(bk.id);

      try {
        const baseRoom =
          roomsRef.current.find((r) => r.id === bk.roomId) ||
          INITIAL_ROOMS.find((r) => r.id === bk.roomId) || {
            id: bk.roomId,
            number: bk.roomNumber,
            floor: Number(bk.roomNumber.startsWith('2') ? 2 : 1) as 1 | 2,
            type: (bk.roomNumber.startsWith('2') ? 'Deluxe' : 'Standard') as Room['type'],
            priceMonthly: bk.monthlyRate,
            size: '3x4 m',
            facilities: ['Kasur', 'Lemari', 'WiFi'],
            status: 'available' as const,
          };

        const tenantId = `tenant-${bk.id}`;
        const duration = bk.leaseDurationMonths || 6;
        const start = new Date(bk.startDate || new Date().toISOString().split('T')[0]);
        start.setMonth(start.getMonth() + duration);
        const leaseEndDate = start.toISOString().split('T')[0];

        const newTenant: Tenant = {
          id: tenantId,
          roomId: bk.roomId,
          roomNumber: bk.roomNumber,
          fullName: bk.fullName,
          nik: bk.nik,
          encryptedNik: bk.encryptedNik,
          phone: bk.phone,
          emergencyContactName: bk.emergencyContactName,
          emergencyContactPhone: bk.emergencyContactPhone,
          occupation: bk.occupation,
          institution: bk.institution || 'Kost Putri Dewi',
          startDate: bk.startDate,
          dueDay: 5,
          monthlyRate: bk.monthlyRate,
          depositAmount: bk.depositAmount ?? 500000,
          isActive: true,
          gender: 'female',
          leaseDurationMonths: duration,
          leaseEndDate,
        };

        const updatedRoom: Room = {
          ...baseRoom,
          status: 'occupied',
          currentTenantId: tenantId,
          currentTenantName: bk.fullName,
        };

        const now = new Date();
        const currentMonth = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(now);
        const invoiceNum = `INV/${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}/${bk.roomNumber}`;
        const newPayment: Payment = {
          id: `pay-${bk.id}`,
          invoiceNumber: invoiceNum,
          tenantId,
          tenantName: bk.fullName,
          roomId: bk.roomId,
          roomNumber: bk.roomNumber,
          monthPeriod: currentMonth,
          dueDate: bk.startDate,
          amount: bk.monthlyRate,
          penalty: 0,
          discount: 0,
          totalAmount: bk.monthlyRate,
          status: 'pending',
          notes: `Tagihan bulan pertama booking online - Kamar ${bk.roomNumber}`,
        };

        // Ensure room exists in Firestore first (required by firestore.rules exists() check on tenants/payments)
        await saveRoomToCloud(updatedRoom);
        await Promise.all([
          saveTenantToCloud(newTenant),
          savePaymentToCloud(newPayment),
          saveAuditLogToCloud({
            id: `log-${bk.id}`,
            timestamp: now.toISOString().replace('T', ' ').substring(0, 19),
            actor: 'Booking Online (Landing Page)',
            role: 'PUBLIC',
            action: 'PUBLIC_BOOKING_APPROVED',
            details: `Booking online penghuni [${bk.fullName}] untuk Kamar ${bk.roomNumber} otomatis masuk ke data penghuni & tagihan.`,
            ipAddress: 'Cloud Sync',
            status: 'SUCCESS',
            queryType: 'PARAMETERIZED_SQL',
          }),
        ]);
        await markBookingRequestStatus(bk.id, 'processed');
        markSyncedNow();
      } catch (error) {
        processingBookingsRef.current.delete(bk.id);
        console.error('Gagal memproses booking masuk:', error);
      }
    };

    const authUnsub = onAuthStateChanged(auth, async (user) => {
      privateUnsubs.forEach((u) => u());
      privateUnsubs = [];
      setFirebaseUser(user);
      setIsAuthReady(true);

      if (!user || !user.emailVerified) {
        return;
      }

      const email = user.email?.toLowerCase() || '';
      if (email === BOOTSTRAPPED_ADMIN_EMAIL) {
        setIsCloudConnected(true);
        if (!hasSeededRef.current) {
          hasSeededRef.current = true;
          try {
            await seedMissingCollectionsToCloud(latestDataRef.current);
            await syncPublicRoomsFromRooms();
            markSyncedNow();
          } catch (err) {
            console.error('Initial seed warning:', err);
          }
        }
        if (isDisposed || auth.currentUser?.uid !== user.uid) return;

        privateUnsubs = [
          ...subscribeAdminCollections({
            onRooms: (list) => {
              const merged = mergeRoomsWithTenRoomCatalog(list);
              setRooms(merged);
              void syncPublicRoomsFromRooms(merged);
              markSyncedNow();
            },
            onTenants: (list) => {
              setTenants(list);
              markSyncedNow();
            },
            onPayments: (list) => {
              setPayments(list);
              markSyncedNow();
            },
            onInventory: (list) => setInventory(list),
            onTechnicians: (list) => setTechnicians(list),
            onGuests: (list) => setGuests(list),
            onNightChecks: (list) => setNightChecks(list),
            onAuditLogs: (list) => setAuditLogs(list),
          }),
          subscribeBookingRequests((pendingBookings) => {
            pendingBookings.forEach((bk) => {
              void promotePendingBooking(bk);
            });
          }),
        ];
      } else if (email) {
        privateUnsubs = subscribeTenantScopedCollections(email, {
          onTenants: (scopedTenants) => {
            if (scopedTenants.length > 0) {
              setTenants((prev) => {
                const map = new Map(prev.map((t) => [t.id, t]));
                scopedTenants.forEach((t) => map.set(t.id, t));
                return Array.from(map.values());
              });
              markSyncedNow();
            }
          },
          onPayments: (scopedPayments) => {
            if (scopedPayments.length > 0) {
              setPayments((prev) => {
                const map = new Map(prev.map((p) => [p.id, p]));
                scopedPayments.forEach((p) => map.set(p.id, p));
                return Array.from(map.values());
              });
              markSyncedNow();
            }
          },
        });
      }
    });

    return () => {
      isDisposed = true;
      authUnsub();
      privateUnsubs.forEach((u) => u());
    };
  }, []);

  const resetToDemoData = () => {
    setRooms(INITIAL_ROOMS);
    setTenants(INITIAL_TENANTS);
    setPayments(INITIAL_PAYMENTS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setInventory(INITIAL_INVENTORY);
    setAnnouncements(INITIAL_ANNOUNCEMENTS);
    localStorage.removeItem(`${STORAGE_PREFIX}rooms`);
    localStorage.removeItem(`${STORAGE_PREFIX}tenants`);
    localStorage.removeItem(`${STORAGE_PREFIX}payments`);
    localStorage.removeItem(`${STORAGE_PREFIX}audit_logs`);
    localStorage.removeItem(`${STORAGE_PREFIX}inventory`);
    localStorage.removeItem(`${STORAGE_PREFIX}announcements`);
    addAuditLog('SYSTEM_RESET', 'Mereset seluruh data ke konfigurasi demo bawaan', 'PARAMETERIZED_SQL');
  };

  return (
    <KostContext.Provider
      value={{
        rooms,
        tenants,
        payments,
        auditLogs,
        inventory,
        announcements,
        config,
        currentUser,
        isAuthenticated,
        firebaseUser,
        isAuthReady,
        isCloudConnected,
        isSyncingCloud,
        lastCloudSyncAt,
        syncWebToCloud,
        syncCloudToWeb,
        themeTemplate,
        setThemeTemplate,
        switchRole,
        loginAsAdmin,
        loginAsStaff,
        loginAsTenant,
        loginWithGoogle,
        linkCloudGoogle,
        logout,
        logoutTenant,
        addTenant,
        submitPublicBooking,
        checkoutTenant,
        recordPayment,
        createManualPayment,
        updateRoomStatus,
        addAuditLog,
        addInventoryItem,
        updateInventoryItem,
        deleteInventoryItem,
        recordMaintenance,
        quickUpdateCondition,
        reportTenantDamage,
        extendLease,
        markTenantContacted,
        resetToDemoData,
        addAnnouncement,
        deleteAnnouncement,
        togglePinAnnouncement,
        updateKostConfig,
        proofPhotos,
        addProofPhoto,
        updateProofPhoto,
        deleteProofPhoto,
        updateRoomPhoto,
        technicians,
        addTechnician,
        updateTechnician,
        deleteTechnician,
        guests,
        addGuestEntry,
        checkOutGuest,
        deleteGuestEntry,
        nightChecks,
        addNightCheck,
        generateMonthlyInvoices,
      }}
    >
      {children}
    </KostContext.Provider>
  );
};

export const useKost = () => {
  const context = useContext(KostContext);
  if (!context) {
    throw new Error('useKost must be used within a KostProvider');
  }
  return context;
};

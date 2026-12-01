export type RoomStatus = 'available' | 'occupied' | 'maintenance' | 'reserved';
export type RoomType = 'Standard' | 'Deluxe' | 'VIP';

export interface Room {
  id: string;
  number: string;
  floor: number;
  type: RoomType;
  priceMonthly: number;
  size: string; // e.g. "3x4 m"
  facilities: string[];
  status: RoomStatus;
  currentTenantId?: string;
  currentTenantName?: string;
  notes?: string;
  photoUrl?: string;
}

export interface Tenant {
  id: string;
  roomId: string;
  roomNumber: string;
  fullName: string;
  nik: string; // plain or masked
  encryptedNik: string; // AES encrypted string
  phone: string;
  email?: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  occupation: string; // Pekerjaan / Mahasiswa
  institution: string; // Nama Kantor / Universitas
  startDate: string; // YYYY-MM-DD
  dueDay: number; // Tanggal jatuh tempo (e.g. 5)
  monthlyRate: number;
  depositAmount: number;
  isActive: boolean;
  notes?: string;
  avatarUrl?: string;
  ktpPhotoUrl?: string;
  gender?: 'female' | 'wanita';
  leaseDurationMonths?: number; // Durasi sewa (misal 1, 3, 6, 12 bulan)
  leaseEndDate?: string; // Tanggal akhir masa sewa / kontrak (YYYY-MM-DD)
  lastContactedDate?: string; // Tanggal terakhir dihubungi pengelola (YYYY-MM-DD)
}

export type PaymentStatus = 'paid' | 'pending' | 'overdue';
export type PaymentMethod = 'transfer' | 'qris' | 'cash' | 'va';

export interface Payment {
  id: string;
  invoiceNumber: string;
  tenantId: string;
  tenantName: string;
  roomId: string;
  roomNumber: string;
  monthPeriod: string; // e.g., "September 2026"
  dueDate: string; // YYYY-MM-DD
  paymentDate?: string; // YYYY-MM-DD
  amount: number;
  penalty: number;
  discount: number;
  totalAmount: number;
  status: PaymentStatus;
  paymentMethod?: PaymentMethod;
  notes?: string;
  proofUrl?: string;
}

export interface AuditLog {
  id: string;
  timestamp: string;
  actor: string;
  role: string;
  action: string;
  details: string;
  ipAddress: string;
  status: 'SUCCESS' | 'BLOCKED';
  queryType?: 'PARAMETERIZED_SQL' | 'RAW_SQL_BLOCKED';
}

export type UserRole = 'admin' | 'staff' | 'tenant';

export interface UserSession {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  token: string;
  expiresAt: string;
  tenantId?: string;
  roomNumber?: string;
}

export type ThemeTemplate = 'minimal-slate' | 'emerald-clean' | 'warm-sand' | 'executive-dark';

export interface KostConfig {
  name: string;
  tagline: string;
  address: string;
  phone: string;
  bankAccount: {
    bankName: string;
    accountNumber: string;
    accountHolder: string;
  };
  qrisImageUrl?: string;
  qrisNmid?: string;
  rules: string[];
  commonFacilities?: string[];
  situationalNotice?: string;
  situationalModeName?: string;
  rulesLastUpdated?: string;
  // Dynamic Landing Page CMS Fields
  heroTitle?: string;
  heroSubtitle?: string;
  heroBadge?: string;
  heroImageUrl?: string;
  heroImageCaption?: string;
  promoBanner?: string;
  floor1Price?: number;
  floor2Price?: number;
  whatsappContactName?: string;
  // Dynamic Logo Customization
  logoType?: 'icon' | 'custom_image';
  logoUrl?: string;
  logoIcon?: 'building' | 'heart' | 'crown' | 'sparkles' | 'flower' | 'shield';
  logoBgGradient?: string;
  // Dynamic Landing Page Color & Layout Template
  landingThemeColor?: 'emerald' | 'slate' | 'rose' | 'indigo' | 'amber' | 'teal';
  landingLayoutStyle?: 'rounded-soft' | 'card-bordered' | 'minimalist' | 'cozy-warm';
  landingHeroLayout?: 'split' | 'centered';
  showPromoBanner?: boolean;
  showQuickStatsBadge?: boolean;
}

export type TechnicianSpecialty = 'electronic' | 'sanitary' | 'electrical' | 'keys_doors' | 'carpentry' | 'general';

export interface TechnicianPartner {
  id: string;
  name: string;
  businessName?: string;
  phone: string;
  specialty: TechnicianSpecialty;
  specialtyLabel: string;
  address: string;
  isAvailable: boolean;
  operationalHours: string;
  estimatedFee?: string;
  rating?: number;
  notes?: string;
}

export type InventoryCondition = 'good' | 'fair' | 'damaged' | 'replaced';
export type InventoryCategory = 'electronic' | 'furniture' | 'bedding' | 'sanitary' | 'security' | 'other';

export interface MaintenanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  action: string;
  cost: number;
  performer: string;
  conditionAfter: InventoryCondition;
  notes: string;
}

export interface InventoryItem {
  id: string;
  roomId: string;
  roomNumber: string;
  itemName: string;
  category: InventoryCategory;
  brandModel?: string;
  assetCode: string;
  condition: InventoryCondition;
  lastCheckedDate: string; // YYYY-MM-DD
  nextCheckDate: string; // YYYY-MM-DD
  inspectorName: string;
  notes?: string;
  purchaseDate?: string;
  estimatedValue: number;
  maintenanceHistory: MaintenanceRecord[];
  reportedByTenant?: {
    tenantName: string;
    reportDate: string;
    description: string;
    phone?: string;
  };
}

export type AnnouncementCategory = 'urgent' | 'maintenance' | 'general' | 'payment' | 'security' | 'event';
export type AnnouncementAudience = 'all' | 'floor1' | 'floor2';

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: AnnouncementCategory;
  createdAt: string; // YYYY-MM-DD HH:mm
  author: string;
  isPinned: boolean;
  targetAudience: AnnouncementAudience;
}

export type ProofPhotoCategory = 'room' | 'bathroom' | 'kitchen' | 'parking' | 'living' | 'other';

export interface ProofPhoto {
  id: string;
  title: string;
  category: ProofPhotoCategory;
  imageUrl: string;
  description?: string;
  roomNumber?: string;
  uploadedAt: string;
  verified: boolean;
}

export type GuestRelationship = 'Keluarga/Orang Tua' | 'Saudara Kandung' | 'Teman' | 'Kurir Paket' | 'Teknisi/Tukang' | 'Lainnya';

export interface GuestEntry {
  id: string;
  guestName: string;
  guestGender: 'Pria' | 'Wanita';
  guestPhone?: string;
  roomNumber: string;
  tenantName: string;
  relationship: GuestRelationship;
  purpose: string;
  checkInTime: string; // e.g. "2026-10-20 14:30"
  checkOutTime?: string;
  status: 'active' | 'checked_out';
  notes?: string;
  recordedBy: string;
}

export interface SecurityNightCheck {
  id: string;
  date: string;
  gateLocked: boolean; // Gembok gerbang utama terkunci jam 23:00
  corridorLightsOk: boolean; // Lampu koridor Lt 1 & 2 nyala
  cctvActive: boolean; // CCTV aktif & merekam
  noUnknownVehicles: boolean; // Kendaraan terdata rapi
  officerName: string;
  notes?: string;
  timestamp: string;
}


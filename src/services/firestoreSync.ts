import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
  writeBatch,
  Unsubscribe,
} from 'firebase/firestore';
import { db } from '../firebase';
import {
  Announcement,
  AuditLog,
  GuestEntry,
  InventoryItem,
  KostConfig,
  Payment,
  ProofPhoto,
  Room,
  SecurityNightCheck,
  TechnicianPartner,
  Tenant,
} from '../types/kost';
import { OperationType, handleFirestoreError } from '../utils/firestoreErrors';
import { clampString, compressImageForCloud } from '../utils/imageCompress';
import { INITIAL_ROOMS } from '../data/initialData';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'muhamad.afif634@smk.belajar.id';

export function getCleanTenRoomCatalog(): Room[] {
  return INITIAL_ROOMS.map((r) => ({
    ...r,
    facilities: [...r.facilities],
    status: 'available',
    currentTenantId: undefined,
    currentTenantName: undefined,
    notes: undefined,
  }));
}

export function mergeRoomsWithTenRoomCatalog(cloudRooms: Room[]): Room[] {
  const catalog = getCleanTenRoomCatalog();
  const map = new Map<string, Room>(catalog.map((r) => [r.id, r]));

  for (const cloudRoom of cloudRooms) {
    const base = map.get(cloudRoom.id);
    if (base) {
      map.set(cloudRoom.id, {
        ...base,
        ...cloudRoom,
        size: cloudRoom.size || base.size,
        photoUrl: cloudRoom.photoUrl || base.photoUrl,
        facilities:
          Array.isArray(cloudRoom.facilities) && cloudRoom.facilities.length > 0
            ? cloudRoom.facilities
            : base.facilities,
      });
    } else {
      map.set(cloudRoom.id, cloudRoom);
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    a.number.localeCompare(b.number, undefined, { numeric: true })
  );
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

export async function serializePublicConfig(cfg: KostConfig): Promise<Record<string, unknown>> {
  const heroImageUrl = cfg.heroImageUrl ? await compressImageForCloud(cfg.heroImageUrl) : undefined;
  const qrisImageUrl = cfg.qrisImageUrl ? await compressImageForCloud(cfg.qrisImageUrl) : undefined;
  const logoUrl = cfg.logoUrl ? await compressImageForCloud(cfg.logoUrl) : undefined;

  return stripUndefined({
    name: clampString(cfg.name || 'Kost Putri Dewi', 120),
    tagline: clampString(cfg.tagline, 240),
    address: clampString(cfg.address || 'Jl. Cipinang Cempedak IV No. 55', 300),
    phone: clampString(cfg.phone || '085117242758', 30),
    bankAccount: cfg.bankAccount,
    qrisImageUrl,
    qrisNmid: clampString(cfg.qrisNmid, 60),
    rules: Array.isArray(cfg.rules) ? cfg.rules.slice(0, 50).map((r) => String(r).slice(0, 300)) : [],
    commonFacilities: Array.isArray(cfg.commonFacilities)
      ? cfg.commonFacilities.slice(0, 50).map((f) => String(f).slice(0, 160))
      : [],
    situationalNotice: clampString(cfg.situationalNotice, 500),
    situationalModeName: clampString(cfg.situationalModeName, 100),
    rulesLastUpdated: clampString(cfg.rulesLastUpdated, 40),
    heroTitle: clampString(cfg.heroTitle, 200),
    heroSubtitle: clampString(cfg.heroSubtitle, 500),
    heroBadge: clampString(cfg.heroBadge, 120),
    heroImageUrl,
    heroImageCaption: clampString(cfg.heroImageCaption, 200),
    promoBanner: clampString(cfg.promoBanner, 300),
    floor1Price: typeof cfg.floor1Price === 'number' ? cfg.floor1Price : undefined,
    floor2Price: typeof cfg.floor2Price === 'number' ? cfg.floor2Price : undefined,
    whatsappContactName: clampString(cfg.whatsappContactName, 120),
    logoType: cfg.logoType,
    logoUrl,
    logoIcon: cfg.logoIcon,
    logoBgGradient: clampString(cfg.logoBgGradient, 100),
    landingThemeColor: cfg.landingThemeColor,
    landingLayoutStyle: cfg.landingLayoutStyle,
    landingHeroLayout: cfg.landingHeroLayout,
    showPromoBanner: typeof cfg.showPromoBanner === 'boolean' ? cfg.showPromoBanner : undefined,
    showQuickStatsBadge: typeof cfg.showQuickStatsBadge === 'boolean' ? cfg.showQuickStatsBadge : undefined,
    isPublic: true,
    updatedAt: new Date().toISOString(),
  });
}

export async function serializePublicRoom(room: Room): Promise<Record<string, unknown>> {
  const photoUrl = room.photoUrl ? await compressImageForCloud(room.photoUrl) : undefined;
  return stripUndefined({
    id: room.id,
    number: clampString(room.number, 20),
    floor: Number(room.floor),
    type: room.type,
    priceMonthly: Number(room.priceMonthly),
    size: clampString(room.size, 40),
    facilities: Array.isArray(room.facilities)
      ? room.facilities.slice(0, 25).map((f) => String(f).slice(0, 80))
      : [],
    status: room.status,
    photoUrl,
    isPublic: true,
    updatedAt: new Date().toISOString(),
  });
}

export async function serializeRoomRecord(room: Room): Promise<Record<string, unknown>> {
  const photoUrl = room.photoUrl ? await compressImageForCloud(room.photoUrl) : undefined;
  return stripUndefined({
    id: room.id,
    number: clampString(room.number, 20),
    floor: Number(room.floor),
    type: room.type,
    priceMonthly: Number(room.priceMonthly),
    size: clampString(room.size, 40),
    facilities: Array.isArray(room.facilities)
      ? room.facilities.slice(0, 25).map((f) => String(f).slice(0, 80))
      : [],
    status: room.status,
    currentTenantId: clampString(room.currentTenantId, 128),
    currentTenantName: clampString(room.currentTenantName, 120),
    notes: clampString(room.notes, 500),
    photoUrl,
    updatedAt: new Date().toISOString(),
  });
}

export async function serializeTenant(
  tenant: Tenant,
  existingCreatedAt?: string
): Promise<Record<string, unknown>> {
  const avatarUrl = tenant.avatarUrl ? await compressImageForCloud(tenant.avatarUrl) : undefined;
  const now = new Date().toISOString();
  return stripUndefined({
    id: tenant.id,
    roomId: tenant.roomId,
    roomNumber: clampString(tenant.roomNumber, 20),
    fullName: clampString(tenant.fullName, 120),
    nik: clampString(tenant.nik, 32),
    encryptedNik: clampString(tenant.encryptedNik, 256),
    phone: clampString(tenant.phone, 30),
    email: clampString(tenant.email, 160),
    ownerEmail: clampString(tenant.email, 160),
    emergencyContactName: clampString(tenant.emergencyContactName, 120),
    emergencyContactPhone: clampString(tenant.emergencyContactPhone, 30),
    occupation: clampString(tenant.occupation, 100),
    institution: clampString(tenant.institution, 150),
    startDate: clampString(tenant.startDate, 20),
    dueDay: Number(tenant.dueDay || 5),
    monthlyRate: Number(tenant.monthlyRate || 0),
    depositAmount: Number(tenant.depositAmount || 0),
    isActive: Boolean(tenant.isActive),
    notes: clampString(tenant.notes, 500),
    avatarUrl,
    gender: tenant.gender || 'female',
    leaseDurationMonths: tenant.leaseDurationMonths ? Number(tenant.leaseDurationMonths) : undefined,
    leaseEndDate: clampString(tenant.leaseEndDate, 20),
    lastContactedDate: clampString(tenant.lastContactedDate, 20),
    createdAt: existingCreatedAt || now,
    updatedAt: now,
  });
}

export async function serializePayment(
  payment: Payment,
  ownerEmail?: string,
  existingCreatedAt?: string
): Promise<Record<string, unknown>> {
  const proofUrl = payment.proofUrl ? await compressImageForCloud(payment.proofUrl) : undefined;
  const now = new Date().toISOString();
  return stripUndefined({
    id: payment.id,
    invoiceNumber: clampString(payment.invoiceNumber, 64),
    tenantId: payment.tenantId,
    tenantName: clampString(payment.tenantName, 120),
    ownerEmail: clampString(ownerEmail, 160),
    roomId: payment.roomId,
    roomNumber: clampString(payment.roomNumber, 20),
    monthPeriod: clampString(payment.monthPeriod, 40),
    dueDate: clampString(payment.dueDate, 20),
    paymentDate: clampString(payment.paymentDate, 20),
    amount: Number(payment.amount || 0),
    penalty: Number(payment.penalty || 0),
    discount: Number(payment.discount || 0),
    totalAmount: Number(payment.totalAmount || 0),
    status: payment.status,
    paymentMethod: payment.paymentMethod,
    notes: clampString(payment.notes, 500),
    proofUrl,
    createdAt: existingCreatedAt || now,
    updatedAt: now,
  });
}

export function serializeInventoryItem(item: InventoryItem): Record<string, unknown> {
  return stripUndefined({
    id: item.id,
    roomId: clampString(item.roomId, 128),
    roomNumber: clampString(item.roomNumber, 20),
    itemName: clampString(item.itemName, 120),
    category: item.category,
    brandModel: clampString(item.brandModel, 120),
    assetCode: clampString(item.assetCode, 60),
    condition: item.condition,
    lastCheckedDate: clampString(item.lastCheckedDate, 20),
    nextCheckDate: clampString(item.nextCheckDate, 20),
    inspectorName: clampString(item.inspectorName, 100),
    notes: clampString(item.notes, 600),
    purchaseDate: clampString(item.purchaseDate, 20),
    estimatedValue: Number(item.estimatedValue || 0),
    maintenanceHistory: Array.isArray(item.maintenanceHistory) ? item.maintenanceHistory.slice(0, 50) : [],
    reportedByTenant: item.reportedByTenant,
    updatedAt: new Date().toISOString(),
  });
}

export function serializeAnnouncement(ann: Announcement): Record<string, unknown> {
  return stripUndefined({
    id: ann.id,
    title: clampString(ann.title, 150),
    content: clampString(ann.content, 1500),
    category: ann.category,
    createdAt: clampString(ann.createdAt, 30),
    author: clampString(ann.author, 100),
    isPinned: Boolean(ann.isPinned),
    targetAudience: ann.targetAudience,
    isPublic: true,
  });
}

export async function serializeProofPhoto(photo: ProofPhoto): Promise<Record<string, unknown>> {
  const imageUrl = await compressImageForCloud(photo.imageUrl);
  return stripUndefined({
    id: photo.id,
    title: clampString(photo.title, 120),
    category: photo.category,
    imageUrl,
    description: clampString(photo.description, 400),
    roomNumber: clampString(photo.roomNumber, 20),
    uploadedAt: clampString(photo.uploadedAt, 20),
    verified: Boolean(photo.verified),
    isPublic: true,
  });
}

export function serializeTechnician(tech: TechnicianPartner): Record<string, unknown> {
  return stripUndefined({
    id: tech.id,
    name: clampString(tech.name, 120),
    businessName: clampString(tech.businessName, 120),
    phone: clampString(tech.phone, 30),
    specialty: tech.specialty,
    specialtyLabel: clampString(tech.specialtyLabel, 80),
    address: clampString(tech.address, 240),
    isAvailable: Boolean(tech.isAvailable),
    operationalHours: clampString(tech.operationalHours, 80),
    estimatedFee: clampString(tech.estimatedFee, 80),
    rating: tech.rating,
    notes: clampString(tech.notes, 300),
  });
}

export function serializeGuest(guest: GuestEntry): Record<string, unknown> {
  return stripUndefined({
    id: guest.id,
    guestName: clampString(guest.guestName, 120),
    guestGender: guest.guestGender,
    guestPhone: clampString(guest.guestPhone, 30),
    roomNumber: clampString(guest.roomNumber, 20),
    tenantName: clampString(guest.tenantName, 120),
    relationship: clampString(guest.relationship, 60),
    purpose: clampString(guest.purpose, 250),
    checkInTime: clampString(guest.checkInTime, 30),
    checkOutTime: clampString(guest.checkOutTime, 30),
    status: guest.status,
    notes: clampString(guest.notes, 300),
    recordedBy: clampString(guest.recordedBy, 100),
  });
}

export function serializeNightCheck(check: SecurityNightCheck): Record<string, unknown> {
  return stripUndefined({
    id: check.id,
    date: clampString(check.date, 20),
    gateLocked: Boolean(check.gateLocked),
    corridorLightsOk: Boolean(check.corridorLightsOk),
    cctvActive: Boolean(check.cctvActive),
    noUnknownVehicles: Boolean(check.noUnknownVehicles),
    officerName: clampString(check.officerName, 100),
    notes: clampString(check.notes, 500),
    timestamp: clampString(check.timestamp, 30),
  });
}

export function serializeAuditLog(log: AuditLog): Record<string, unknown> {
  return stripUndefined({
    id: log.id,
    timestamp: clampString(log.timestamp, 30),
    actor: clampString(log.actor, 120),
    role: clampString(log.role, 30),
    action: clampString(log.action, 80),
    details: clampString(log.details, 600),
    ipAddress: clampString(log.ipAddress, 64),
    status: log.status,
    queryType: log.queryType,
    createdAt: new Date().toISOString(),
  });
}

export async function resolveCloudRole(
  uid: string,
  email: string | null
): Promise<'admin' | 'staff' | 'tenant'> {
  if (email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
    return 'admin';
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', uid));
    if (adminSnap.exists()) return 'admin';
    const staffSnap = await getDoc(doc(db, 'staff_users', uid));
    if (staffSnap.exists()) return 'staff';
  } catch {
    // User is not an admin/staff entry
  }
  return 'tenant';
}

export async function savePublicConfigToCloud(cfg: KostConfig): Promise<void> {
  const path = 'public_config/main';
  try {
    const payload = await serializePublicConfig(cfg);
    await setDoc(doc(db, 'public_config', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveRoomToCloud(room: Room): Promise<void> {
  try {
    const [pubPayload, privPayload] = await Promise.all([
      serializePublicRoom(room),
      serializeRoomRecord(room),
    ]);
    await Promise.all([
      setDoc(doc(db, 'public_rooms', room.id), pubPayload),
      setDoc(doc(db, 'rooms', room.id), privPayload),
    ]);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `rooms/${room.id}`);
  }
}

export async function saveTenantToCloud(tenant: Tenant): Promise<void> {
  const path = `tenants/${tenant.id}`;
  try {
    const existingSnap = await getDoc(doc(db, 'tenants', tenant.id));
    const existingCreatedAt = existingSnap.exists()
      ? (existingSnap.data()?.createdAt as string | undefined)
      : undefined;
    const payload = await serializeTenant(tenant, existingCreatedAt);
    await setDoc(doc(db, 'tenants', tenant.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function savePaymentToCloud(payment: Payment, ownerEmail?: string): Promise<void> {
  const path = `payments/${payment.id}`;
  try {
    const existingSnap = await getDoc(doc(db, 'payments', payment.id));
    const existingData = existingSnap.exists() ? existingSnap.data() : undefined;
    const existingCreatedAt = existingData?.createdAt as string | undefined;
    const effectiveOwnerEmail = ownerEmail || (existingData?.ownerEmail as string | undefined);
    const payload = await serializePayment(payment, effectiveOwnerEmail, existingCreatedAt);
    await setDoc(doc(db, 'payments', payment.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function tenantMarkPaymentPaidInCloud(
  paymentId: string,
  method: string,
  paymentDate: string,
  notes?: string,
  proofUrl?: string
): Promise<void> {
  const path = `payments/${paymentId}`;
  try {
    const compressedProof = proofUrl ? await compressImageForCloud(proofUrl) : undefined;
    await updateDoc(
      doc(db, 'payments', paymentId),
      stripUndefined({
        status: 'paid',
        paymentMethod: method,
        paymentDate,
        notes: clampString(notes, 500),
        proofUrl: compressedProof,
        updatedAt: new Date().toISOString(),
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveInventoryToCloud(item: InventoryItem): Promise<void> {
  const path = `inventory/${item.id}`;
  try {
    await setDoc(doc(db, 'inventory', item.id), serializeInventoryItem(item));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDocFromCloud(collectionName: string, id: string): Promise<void> {
  const path = `${collectionName}/${id}`;
  try {
    await deleteDoc(doc(db, collectionName, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveAnnouncementToCloud(ann: Announcement): Promise<void> {
  const path = `announcements/${ann.id}`;
  try {
    await setDoc(doc(db, 'announcements', ann.id), serializeAnnouncement(ann));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveProofPhotoToCloud(photo: ProofPhoto): Promise<void> {
  const path = `proof_photos/${photo.id}`;
  try {
    const payload = await serializeProofPhoto(photo);
    await setDoc(doc(db, 'proof_photos', photo.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveTechnicianToCloud(tech: TechnicianPartner): Promise<void> {
  const path = `technicians/${tech.id}`;
  try {
    await setDoc(doc(db, 'technicians', tech.id), serializeTechnician(tech));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveGuestToCloud(guest: GuestEntry): Promise<void> {
  const path = `guests/${guest.id}`;
  try {
    await setDoc(doc(db, 'guests', guest.id), serializeGuest(guest));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveNightCheckToCloud(check: SecurityNightCheck): Promise<void> {
  const path = `night_checks/${check.id}`;
  try {
    await setDoc(doc(db, 'night_checks', check.id), serializeNightCheck(check));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveAuditLogToCloud(log: AuditLog): Promise<void> {
  const path = `audit_logs/${log.id}`;
  try {
    await setDoc(doc(db, 'audit_logs', log.id), serializeAuditLog(log));
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface SeedPayload {
  config: KostConfig;
  rooms: Room[];
  tenants: Tenant[];
  payments: Payment[];
  inventory: InventoryItem[];
  announcements: Announcement[];
  proofPhotos: ProofPhoto[];
  technicians: TechnicianPartner[];
  guests: GuestEntry[];
  nightChecks: SecurityNightCheck[];
  auditLogs: AuditLog[];
}

interface BatchWriteOp {
  ref: ReturnType<typeof doc>;
  data: Record<string, unknown>;
}

async function commitInChunks(ops: BatchWriteOp[], chunkSize = 350): Promise<void> {
  for (let i = 0; i < ops.length; i += chunkSize) {
    const chunk = ops.slice(i, i + chunkSize);
    const batch = writeBatch(db);
    for (const op of chunk) {
      batch.set(op.ref, op.data);
    }
    await batch.commit();
  }
}

export async function seedMissingCollectionsToCloud(seed: SeedPayload): Promise<boolean> {
  try {
    const [
      cfgSnap,
      roomsSnap,
      publicRoomsSnap,
      tenantsSnap,
      paymentsSnap,
      invSnap,
      annSnap,
      photosSnap,
      techSnap,
      guestsSnap,
      nightSnap,
      auditSnap,
    ] = await Promise.all([
      getDocs(query(collection(db, 'public_config'), where('isPublic', '==', true))),
      getDocs(collection(db, 'rooms')),
      getDocs(query(collection(db, 'public_rooms'), where('isPublic', '==', true))),
      getDocs(collection(db, 'tenants')),
      getDocs(collection(db, 'payments')),
      getDocs(collection(db, 'inventory')),
      getDocs(query(collection(db, 'announcements'), where('isPublic', '==', true))),
      getDocs(query(collection(db, 'proof_photos'), where('isPublic', '==', true))),
      getDocs(collection(db, 'technicians')),
      getDocs(collection(db, 'guests')),
      getDocs(collection(db, 'night_checks')),
      getDocs(collection(db, 'audit_logs')),
    ]);

    let seededAny = false;
    const prereqOps: BatchWriteOp[] = [];

    if (cfgSnap.empty) {
      prereqOps.push({
        ref: doc(db, 'public_config', 'main'),
        data: await serializePublicConfig(seed.config),
      });
    }

    const catalog = getCleanTenRoomCatalog();
    const existingRoomsMap = new Map(roomsSnap.docs.map((d) => [d.id, d.data() as Room]));
    const existingPublicRoomIds = new Set(publicRoomsSnap.docs.map((d) => d.id));
    const cloudTenants = tenantsSnap.docs.map((d) => d.data() as Tenant);
    const hasCloudTenants = !tenantsSnap.empty;
    const activeTenants = cloudTenants.filter((t) => t.isActive);
    const activeTenantIds = new Set(activeTenants.map((t) => t.id));
    const activeTenantByRoom = new Map(activeTenants.map((t) => [t.roomId, t]));

    if (roomsSnap.empty && tenantsSnap.empty) {
      const mergedSeedRooms = mergeRoomsWithTenRoomCatalog(seed.rooms);
      for (const r of mergedSeedRooms) {
        if (!existingPublicRoomIds.has(r.id)) {
          prereqOps.push({
            ref: doc(db, 'public_rooms', r.id),
            data: await serializePublicRoom(r),
          });
        }
        prereqOps.push({
          ref: doc(db, 'rooms', r.id),
          data: await serializeRoomRecord(r),
        });
      }
    } else {
      for (const catRoom of catalog) {
        const existingRoom = existingRoomsMap.get(catRoom.id);
        const tenantForRoom = hasCloudTenants ? activeTenantByRoom.get(catRoom.id) : undefined;
        let targetRoom: Room;
        let roomNeedsWrite = false;

        if (!existingRoom) {
          targetRoom = tenantForRoom
            ? {
                ...catRoom,
                status: 'occupied',
                currentTenantId: tenantForRoom.id,
                currentTenantName: tenantForRoom.fullName,
              }
            : catRoom;
          roomNeedsWrite = true;
        } else {
          targetRoom = existingRoom;
          if (hasCloudTenants) {
            if (tenantForRoom) {
              if (
                existingRoom.status !== 'occupied' ||
                existingRoom.currentTenantId !== tenantForRoom.id ||
                existingRoom.currentTenantName !== tenantForRoom.fullName
              ) {
                targetRoom = {
                  ...existingRoom,
                  status: 'occupied',
                  currentTenantId: tenantForRoom.id,
                  currentTenantName: tenantForRoom.fullName,
                };
                roomNeedsWrite = true;
              }
            } else if (
              existingRoom.status === 'occupied' &&
              existingRoom.currentTenantId &&
              !activeTenantIds.has(existingRoom.currentTenantId)
            ) {
              targetRoom = {
                ...existingRoom,
                status: 'available',
                currentTenantId: undefined,
                currentTenantName: undefined,
              };
              roomNeedsWrite = true;
            }
          }
        }

        if (roomNeedsWrite) {
          prereqOps.push({
            ref: doc(db, 'rooms', targetRoom.id),
            data: await serializeRoomRecord(targetRoom),
          });
          prereqOps.push({
            ref: doc(db, 'public_rooms', targetRoom.id),
            data: await serializePublicRoom(targetRoom),
          });
        } else if (!existingPublicRoomIds.has(targetRoom.id)) {
          prereqOps.push({
            ref: doc(db, 'public_rooms', targetRoom.id),
            data: await serializePublicRoom(targetRoom),
          });
        }
      }
    }

    if (prereqOps.length > 0) {
      await commitInChunks(prereqOps);
      seededAny = true;
    }

    const dependentOps: BatchWriteOp[] = [];
    const tenantEmailMap = new Map(seed.tenants.map((t) => [t.id, t.email]));

    if (tenantsSnap.empty) {
      for (const t of seed.tenants) {
        dependentOps.push({
          ref: doc(db, 'tenants', t.id),
          data: await serializeTenant(t),
        });
      }
    }

    if (paymentsSnap.empty) {
      for (const p of seed.payments) {
        dependentOps.push({
          ref: doc(db, 'payments', p.id),
          data: await serializePayment(p, tenantEmailMap.get(p.tenantId)),
        });
      }
    }

    if (invSnap.empty) {
      for (const inv of seed.inventory) {
        dependentOps.push({
          ref: doc(db, 'inventory', inv.id),
          data: serializeInventoryItem(inv),
        });
      }
    }

    if (annSnap.empty) {
      for (const ann of seed.announcements) {
        dependentOps.push({
          ref: doc(db, 'announcements', ann.id),
          data: serializeAnnouncement(ann),
        });
      }
    }

    if (photosSnap.empty) {
      for (const photo of seed.proofPhotos) {
        dependentOps.push({
          ref: doc(db, 'proof_photos', photo.id),
          data: await serializeProofPhoto(photo),
        });
      }
    }

    if (techSnap.empty) {
      for (const tech of seed.technicians) {
        dependentOps.push({
          ref: doc(db, 'technicians', tech.id),
          data: serializeTechnician(tech),
        });
      }
    }

    if (guestsSnap.empty) {
      for (const guest of seed.guests) {
        dependentOps.push({
          ref: doc(db, 'guests', guest.id),
          data: serializeGuest(guest),
        });
      }
    }

    if (nightSnap.empty) {
      for (const chk of seed.nightChecks) {
        dependentOps.push({
          ref: doc(db, 'night_checks', chk.id),
          data: serializeNightCheck(chk),
        });
      }
    }

    if (auditSnap.empty) {
      for (const log of seed.auditLogs.slice(0, 20)) {
        dependentOps.push({
          ref: doc(db, 'audit_logs', log.id),
          data: serializeAuditLog(log),
        });
      }
    }

    if (dependentOps.length > 0) {
      await commitInChunks(dependentOps);
      seededAny = true;
    }

    return seededAny;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seed_initial_data');
  }
}

export const seedInitialFirestoreIfEmpty = seedMissingCollectionsToCloud;

export async function syncWebDataToCloud(seed: SeedPayload): Promise<{ syncedCount: number }> {
  try {
    const [tenantsSnap, paymentsSnap, guestsSnap, nightSnap, auditSnap] = await Promise.all([
      getDocs(collection(db, 'tenants')),
      getDocs(collection(db, 'payments')),
      getDocs(collection(db, 'guests')),
      getDocs(collection(db, 'night_checks')),
      getDocs(collection(db, 'audit_logs')),
    ]);

    const existingTenants = new Map(
      tenantsSnap.docs.map((d) => [
        d.id,
        {
          createdAt: d.data()?.createdAt as string | undefined,
          ownerEmail: d.data()?.ownerEmail as string | undefined,
        },
      ])
    );
    const existingPayments = new Map(
      paymentsSnap.docs.map((d) => [
        d.id,
        {
          createdAt: d.data()?.createdAt as string | undefined,
          ownerEmail: d.data()?.ownerEmail as string | undefined,
        },
      ])
    );
    const existingGuestIds = new Set(guestsSnap.docs.map((d) => d.id));
    const existingNightIds = new Set(nightSnap.docs.map((d) => d.id));
    const existingAuditIds = new Set(auditSnap.docs.map((d) => d.id));

    // Phase 1: Write config + rooms + public_rooms first (required by tenant/payment exists() checks)
    const phase1Ops: BatchWriteOp[] = [
      {
        ref: doc(db, 'public_config', 'main'),
        data: await serializePublicConfig(seed.config),
      },
    ];
    for (const r of seed.rooms) {
      phase1Ops.push({
        ref: doc(db, 'public_rooms', r.id),
        data: await serializePublicRoom(r),
      });
      phase1Ops.push({
        ref: doc(db, 'rooms', r.id),
        data: await serializeRoomRecord(r),
      });
    }
    await commitInChunks(phase1Ops);

    // Phase 2: Write tenants, payments, inventory, announcements, photos, technicians, new guests/checks/logs
    const phase2Ops: BatchWriteOp[] = [];
    const tenantEmailMap = new Map(seed.tenants.map((t) => [t.id, t.email]));

    for (const t of seed.tenants) {
      const existing = existingTenants.get(t.id);
      const effectiveTenant = existing?.ownerEmail && !t.email ? { ...t, email: existing.ownerEmail } : t;
      phase2Ops.push({
        ref: doc(db, 'tenants', t.id),
        data: await serializeTenant(effectiveTenant, existing?.createdAt),
      });
    }

    for (const p of seed.payments) {
      const existing = existingPayments.get(p.id);
      const ownerEmail = tenantEmailMap.get(p.tenantId) || existing?.ownerEmail;
      phase2Ops.push({
        ref: doc(db, 'payments', p.id),
        data: await serializePayment(p, ownerEmail, existing?.createdAt),
      });
    }

    for (const inv of seed.inventory) {
      phase2Ops.push({
        ref: doc(db, 'inventory', inv.id),
        data: serializeInventoryItem(inv),
      });
    }

    for (const ann of seed.announcements) {
      phase2Ops.push({
        ref: doc(db, 'announcements', ann.id),
        data: serializeAnnouncement(ann),
      });
    }

    for (const photo of seed.proofPhotos) {
      phase2Ops.push({
        ref: doc(db, 'proof_photos', photo.id),
        data: await serializeProofPhoto(photo),
      });
    }

    for (const tech of seed.technicians) {
      phase2Ops.push({
        ref: doc(db, 'technicians', tech.id),
        data: serializeTechnician(tech),
      });
    }

    for (const guest of seed.guests) {
      if (!existingGuestIds.has(guest.id)) {
        phase2Ops.push({
          ref: doc(db, 'guests', guest.id),
          data: serializeGuest(guest),
        });
      }
    }

    for (const chk of seed.nightChecks) {
      if (!existingNightIds.has(chk.id)) {
        phase2Ops.push({
          ref: doc(db, 'night_checks', chk.id),
          data: serializeNightCheck(chk),
        });
      }
    }

    for (const log of seed.auditLogs.slice(0, 20)) {
      if (!existingAuditIds.has(log.id)) {
        phase2Ops.push({
          ref: doc(db, 'audit_logs', log.id),
          data: serializeAuditLog(log),
        });
      }
    }

    await commitInChunks(phase2Ops);

    // Phase 3: Allowed partial updates for existing guests
    for (const guest of seed.guests) {
      if (existingGuestIds.has(guest.id)) {
        await updateDoc(
          doc(db, 'guests', guest.id),
          stripUndefined({
            status: guest.status,
            checkOutTime: clampString(guest.checkOutTime, 30),
            notes: clampString(guest.notes, 300),
          })
        );
      }
    }

    return { syncedCount: phase1Ops.length + phase2Ops.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'sync_web_to_cloud');
  }
}

export async function fetchAllCloudData(): Promise<Partial<SeedPayload>> {
  try {
    const [
      cfgSnap,
      roomsSnap,
      tenantsSnap,
      paymentsSnap,
      invSnap,
      annSnap,
      photosSnap,
      techSnap,
      guestsSnap,
      nightSnap,
      auditSnap,
    ] = await Promise.all([
      getDocs(query(collection(db, 'public_config'), where('isPublic', '==', true))),
      getDocs(collection(db, 'rooms')),
      getDocs(collection(db, 'tenants')),
      getDocs(collection(db, 'payments')),
      getDocs(collection(db, 'inventory')),
      getDocs(query(collection(db, 'announcements'), where('isPublic', '==', true))),
      getDocs(query(collection(db, 'proof_photos'), where('isPublic', '==', true))),
      getDocs(collection(db, 'technicians')),
      getDocs(collection(db, 'guests')),
      getDocs(collection(db, 'night_checks')),
      getDocs(collection(db, 'audit_logs')),
    ]);

    return {
      config: !cfgSnap.empty ? (cfgSnap.docs[0].data() as KostConfig) : undefined,
      rooms: !roomsSnap.empty
        ? mergeRoomsWithTenRoomCatalog(roomsSnap.docs.map((d) => d.data() as Room))
        : undefined,
      tenants: !tenantsSnap.empty ? tenantsSnap.docs.map((d) => d.data() as Tenant) : undefined,
      payments: !paymentsSnap.empty
        ? paymentsSnap.docs
            .map((d) => d.data() as Payment)
            .sort((a, b) => b.dueDate.localeCompare(a.dueDate))
        : undefined,
      inventory: !invSnap.empty ? invSnap.docs.map((d) => d.data() as InventoryItem) : undefined,
      announcements: !annSnap.empty
        ? annSnap.docs
            .map((d) => d.data() as Announcement)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : undefined,
      proofPhotos: !photosSnap.empty
        ? photosSnap.docs
            .map((d) => d.data() as ProofPhoto)
            .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))
        : undefined,
      technicians: !techSnap.empty
        ? techSnap.docs.map((d) => d.data() as TechnicianPartner)
        : undefined,
      guests: !guestsSnap.empty
        ? guestsSnap.docs
            .map((d) => d.data() as GuestEntry)
            .sort((a, b) => b.checkInTime.localeCompare(a.checkInTime))
        : undefined,
      nightChecks: !nightSnap.empty
        ? nightSnap.docs
            .map((d) => d.data() as SecurityNightCheck)
            .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
        : undefined,
      auditLogs: !auditSnap.empty
        ? auditSnap.docs
            .map((d) => d.data() as AuditLog)
            .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
            .slice(0, 50)
        : undefined,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'fetch_all_cloud_data');
  }
}

export async function syncPublicRoomsFromRooms(sourceRooms?: Room[]): Promise<void> {
  try {
    const [roomsSnap, publicSnap] = await Promise.all([
      sourceRooms ? Promise.resolve(null) : getDocs(collection(db, 'rooms')),
      getDocs(collection(db, 'public_rooms')),
    ]);

    const roomsList: Room[] = sourceRooms
      ? sourceRooms
      : roomsSnap
        ? roomsSnap.docs.map((d) => d.data() as Room)
        : [];

    if (roomsList.length === 0) return;

    const pubMap = new Map(publicSnap.docs.map((d) => [d.id, d.data() as Room]));
    const ops: BatchWriteOp[] = [];

    for (const r of roomsList) {
      const pub = pubMap.get(r.id);
      const facilitiesChanged =
        !pub ||
        JSON.stringify(pub.facilities || []) !== JSON.stringify(r.facilities || []);
      const needsUpdate =
        !pub ||
        pub.number !== r.number ||
        pub.floor !== r.floor ||
        pub.type !== r.type ||
        pub.priceMonthly !== r.priceMonthly ||
        pub.size !== r.size ||
        pub.status !== r.status ||
        (pub.photoUrl || '') !== (r.photoUrl || '') ||
        facilitiesChanged;

      if (needsUpdate) {
        ops.push({
          ref: doc(db, 'public_rooms', r.id),
          data: await serializePublicRoom(r),
        });
      }
    }

    if (ops.length > 0) {
      await commitInChunks(ops);
    }

    const roomIds = new Set(roomsList.map((r) => r.id));
    for (const pubDoc of publicSnap.docs) {
      if (!roomIds.has(pubDoc.id)) {
        await deleteDoc(doc(db, 'public_rooms', pubDoc.id));
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'public_rooms');
  }
}

export function subscribePublicCollections(handlers: {
  onConfig: (cfg: Partial<KostConfig>) => void;
  onPublicRooms: (rooms: Room[]) => void;
  onAnnouncements: (anns: Announcement[]) => void;
  onProofPhotos: (photos: ProofPhoto[]) => void;
}): Unsubscribe[] {
  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      query(collection(db, 'public_config'), where('isPublic', '==', true)),
      (snap) => {
        if (!snap.empty) {
          const data = snap.docs[0].data() as Partial<KostConfig>;
          handlers.onConfig(data);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'public_config');
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'public_rooms'), where('isPublic', '==', true)),
      (snap) => {
        if (!snap.empty || !snap.metadata.fromCache) {
          const list = snap.docs
            .map((d) => d.data() as Room)
            .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));
          handlers.onPublicRooms(list);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'public_rooms');
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'announcements'), where('isPublic', '==', true)),
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => d.data() as Announcement)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          handlers.onAnnouncements(list);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'announcements');
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'proof_photos'), where('isPublic', '==', true)),
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => d.data() as ProofPhoto)
            .sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
          handlers.onProofPhotos(list);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'proof_photos');
      }
    )
  );

  return unsubs;
}

export function subscribeAdminCollections(handlers: {
  onRooms: (rooms: Room[]) => void;
  onTenants: (tenants: Tenant[]) => void;
  onPayments: (payments: Payment[]) => void;
  onInventory: (items: InventoryItem[]) => void;
  onTechnicians: (techs: TechnicianPartner[]) => void;
  onGuests: (guests: GuestEntry[]) => void;
  onNightChecks: (checks: SecurityNightCheck[]) => void;
  onAuditLogs: (logs: AuditLog[]) => void;
}): Unsubscribe[] {
  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      collection(db, 'rooms'),
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => d.data() as Room)
            .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));
          handlers.onRooms(list);
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'rooms')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'tenants'),
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map((d) => d.data() as Tenant);
          handlers.onTenants(list);
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'tenants')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'payments'),
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => d.data() as Payment)
            .sort((a, b) => b.dueDate.localeCompare(a.dueDate));
          handlers.onPayments(list);
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'payments')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'inventory'),
      (snap) => {
        if (!snap.empty) {
          handlers.onInventory(snap.docs.map((d) => d.data() as InventoryItem));
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'inventory')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'technicians'),
      (snap) => {
        if (!snap.empty) {
          handlers.onTechnicians(snap.docs.map((d) => d.data() as TechnicianPartner));
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'technicians')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'guests'),
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => d.data() as GuestEntry)
            .sort((a, b) => b.checkInTime.localeCompare(a.checkInTime));
          handlers.onGuests(list);
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'guests')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'night_checks'),
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => d.data() as SecurityNightCheck)
            .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
          handlers.onNightChecks(list);
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'night_checks')
    )
  );

  unsubs.push(
    onSnapshot(
      collection(db, 'audit_logs'),
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs
            .map((d) => d.data() as AuditLog)
            .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
          handlers.onAuditLogs(list.slice(0, 50));
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'audit_logs')
    )
  );

  return unsubs;
}

export function subscribeTenantScopedCollections(
  email: string,
  handlers: {
    onTenants: (tenants: Tenant[]) => void;
    onPayments: (payments: Payment[]) => void;
  }
): Unsubscribe[] {
  const unsubs: Unsubscribe[] = [];

  unsubs.push(
    onSnapshot(
      query(collection(db, 'tenants'), where('ownerEmail', '==', email)),
      (snap) => {
        if (!snap.empty) {
          handlers.onTenants(snap.docs.map((d) => d.data() as Tenant));
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'tenants')
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'payments'), where('ownerEmail', '==', email)),
      (snap) => {
        if (!snap.empty) {
          handlers.onPayments(snap.docs.map((d) => d.data() as Payment));
        }
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'payments')
    )
  );

  return unsubs;
}

export interface BookingRequestRecord {
  id: string;
  roomId: string;
  roomNumber: string;
  fullName: string;
  nik: string;
  encryptedNik: string;
  phone: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  occupation: string;
  institution: string;
  startDate: string;
  monthlyRate: number;
  depositAmount: number;
  leaseDurationMonths: number;
  status: 'pending' | 'processed' | 'cancelled';
  createdAt: string;
}

export function serializeBookingRequest(data: BookingRequestRecord): BookingRequestRecord {
  const safeRoomId = String(data.roomId || 'room-101').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || 'room-101';
  const safeId = String(data.id || `bk-${Date.now()}`).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128) || `bk-${Date.now()}`;
  const cleanNik = String(data.nik || '').replace(/[^0-9]/g, '').slice(0, 32);
  const safeNik = cleanNik.length >= 6 ? cleanNik : String(data.nik || '000000').slice(0, 32).padEnd(6, '0');
  const rawPhone = String(data.phone || '080000').trim();
  const safePhone = rawPhone.length >= 6 ? rawPhone.slice(0, 30) : rawPhone.padEnd(6, '0');
  const rawEmergPhone = String(data.emergencyContactPhone || safePhone).trim();
  const safeEmergPhone = rawEmergPhone.length >= 4 ? rawEmergPhone.slice(0, 30) : rawEmergPhone.padEnd(4, '0');
  const duration = Math.min(60, Math.max(1, Number(data.leaseDurationMonths || 6)));

  return {
    id: safeId,
    roomId: safeRoomId,
    roomNumber: clampString(data.roomNumber || '101', 20) || '101',
    fullName: clampString(data.fullName || 'Calon Penghuni', 120) || 'Calon Penghuni',
    nik: safeNik,
    encryptedNik: clampString(data.encryptedNik || 'ENC', 256) || 'ENC',
    phone: safePhone,
    emergencyContactName: clampString(data.emergencyContactName || 'Orang Tua / Wali', 120) || 'Orang Tua / Wali',
    emergencyContactPhone: safeEmergPhone,
    occupation: clampString(data.occupation || 'Mahasiswi / Karyawati', 100) || 'Mahasiswi / Karyawati',
    institution: clampString(data.institution || 'Kost Putri Dewi', 150) || 'Kost Putri Dewi',
    startDate: clampString(data.startDate || new Date().toISOString().split('T')[0], 20) || new Date().toISOString().split('T')[0],
    monthlyRate: Math.max(0, Number(data.monthlyRate || 0)),
    depositAmount: Math.max(0, Number(data.depositAmount ?? 500000)),
    leaseDurationMonths: duration,
    status: data.status || 'pending',
    createdAt: clampString(data.createdAt || new Date().toISOString(), 40) || new Date().toISOString(),
  };
}

export async function submitBookingRequestToCloud(data: BookingRequestRecord): Promise<void> {
  const payload = serializeBookingRequest({ ...data, status: 'pending' });
  const path = `booking_requests/${payload.id}`;
  try {
    await setDoc(doc(db, 'booking_requests', payload.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markBookingRequestStatus(
  bookingId: string,
  status: 'processed' | 'cancelled'
): Promise<void> {
  const path = `booking_requests/${bookingId}`;
  try {
    await updateDoc(doc(db, 'booking_requests', bookingId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeBookingRequests(
  onPendingBookings: (items: BookingRequestRecord[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'booking_requests'), where('status', '==', 'pending')),
    (snap) => {
      const items = snap.docs
        .map((d) => d.data() as BookingRequestRecord)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      onPendingBookings(items);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, 'booking_requests')
  );
}

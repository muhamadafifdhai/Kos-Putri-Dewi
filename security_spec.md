# Security Specification — Kost Putri Dewi Firestore

## 1. Data Invariants
1. **Public Showcase Isolation**: `public_config`, `public_rooms`, `proof_photos`, and `announcements` must never contain tenant PII (`nik`, `encryptedNik`, `phone`, `email`, `emergencyContactPhone`). Every public document must carry `isPublic == true`.
2. **PII Isolation**: `tenants` and `payments` contain PII (`phone`, `nik`, `encryptedNik`, `ownerEmail`). Only verified admins/staff or the matching verified tenant (`existing().ownerEmail == request.auth.token.email`) may read their own record.
3. **Immutable Audit Trail**: `audit_logs` are strictly append-only (`create` only for verified staff/admin, `update` and `delete` permanently `false`).
4. **Payment Terminal State Lock**: Once a payment reaches `status == 'paid'`, a tenant cannot modify it back to `pending` or alter `totalAmount`/`amount`. Only a verified admin/staff can adjust paid records.
5. **Path ID & Payload Boundary Hardening**: All document IDs must match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every string/list field has explicit `.size()` bounds so documents remain far below Firestore's 1MB limit.
6. **Privilege Escalation Prevention**: Clients cannot self-assign entries in `/admins` or `/staff_users`; only bootstrapped/verified admins can manage role documents.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated read of `/tenants/t-101` (`PERMISSION_DENIED`)
2. Unverified-email user attempting `create` on `/announcements/ann-1` (`PERMISSION_DENIED`)
3. Non-admin authenticated user injecting shadow field `isVerifiedAdmin: true` in `/public_rooms/101` (`PERMISSION_DENIED`)
4. Tenant attempting to read another tenant's payment `/payments/pay-other` (`PERMISSION_DENIED`)
5. Tenant attempting to modify `totalAmount` from `1500000` to `1` during payment update (`PERMISSION_DENIED`)
6. Tenant attempting to revert a `'paid'` payment back to `'pending'` (`PERMISSION_DENIED`)
7. Client attempting to `update` or `delete` `/audit_logs/log-1` (`PERMISSION_DENIED`)
8. Unauthenticated user attempting `list` on `/tenants` (`PERMISSION_DENIED`)
9. Non-admin attempting self-promotion by writing `/admins/{uid}` (`PERMISSION_DENIED`)
10. Oversized `> 128` char or special-character document ID `/rooms/bad$id` (`PERMISSION_DENIED`)
11. Unbounded array injection (`facilities` with > 25 items) on `/public_rooms/101` (`PERMISSION_DENIED`)
12. Email spoofing attempt where `token.email` matches admin email but `token.email_verified == false` (`PERMISSION_DENIED`)

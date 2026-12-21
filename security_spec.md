# Security Specification & Dirty Dozen Threat Audit — Finisher Pandey

## 1. Data Invariants
1. **Leads PII Protection**: `leads/{leadId}` contains visitor phone numbers and qualification notes. Non-admins may NEVER `get`, `list`, `update`, or `delete` any lead document. Public creation is strictly constrained to `status == 'new'` and server timestamp `createdAt == request.time`.
2. **Review Moderation Gate**: Public visitors creating a `reviews/{reviewId}` document MUST set `status == 'pending'`. Only verified Coach Admins (`isAdmin()`) may set `status` to `'published'` or `'rejected'`, or list non-published reviews.
3. **Schedule Integrity**: Only verified Coach Admins (`isAdmin()`) may create, update, or delete `batches/{batchId}` slots. Public `list` is restricted to `resource.data.isActive == true`.
4. **Admin Isolation & Email Verification**: `isAdmin()` enforces `request.auth.token.email_verified == true` alongside either a bootstrapped trusted admin email (`vilasahi@gmail.com` or `23avnishpandey@gmail.com`) or an `/admins/$(request.auth.uid)` record. Non-admins cannot read or write `/admins/{adminId}`.
5. **Immutable Timestamps & Keys**: `createdAt` is immutable on update and validated against `request.time` on creation. Every write strictly checks `hasAll` / `hasOnly` and `affectedKeys().hasOnly(...)`.

## 2. Dirty Dozen Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Unauthenticated Lead Scrape**: `get` or `list` `/leads` without auth -> Denied (`isAdmin()` fails).
2. **Signed-in Non-Admin Lead Scrape**: `list` `/leads` signed in as `random.user@gmail.com` -> Denied (`isAdmin()` fails).
3. **Spoofed Unverified Admin Email**: `list` `/leads` with `email == '23avnishpandey@gmail.com'` and `email_verified == false` -> Denied (`email_verified == true` required).
4. **Shadow Field Injection on Lead Create**: Create `/leads/abc` with `{ name, phone, source, status: 'new', createdAt, isVipAdmin: true }` -> Denied (`keys().hasOnly(...)` blocks ghost key).
5. **Lead Status Bypass on Create**: Create `/leads/abc` with `status: 'enrolled'` -> Denied (`status == 'new'` enforced for non-admins).
6. **Lead Timestamp Forgery**: Create `/leads/abc` with backdated client timestamp instead of `request.time` -> Denied (`createdAt == request.time`).
7. **ID Poisoning**: Create `/leads/` + 500-char ID or `/leads/bad$id` -> Denied (`isValidId` regex & size <= 128).
8. **Resource Exhaustion / Denial of Wallet**: Create `/leads/abc` with 50KB `message` -> Denied (`message.size() <= 600`).
9. **Self-Published Review Spoof**: Unauthenticated/non-admin create `/reviews/rev1` with `status: 'published'` -> Denied (`status == 'pending'` enforced for public).
10. **Blanket Pending Review Scrape**: Unauthenticated `list` `/reviews` without `where('status', '==', 'published')` -> Denied (`resource.data.status == 'published' || isAdmin()`).
11. **Non-Admin Batch Tampering**: Signed-in member attempts `update` on `/batches/b1` setting `availability: 'Open'` -> Denied (`isAdmin()` required).
12. **Privilege Escalation**: Signed-in non-admin attempts `set` `/admins/{theirUid}` with `{ role: 'coach_admin' }` -> Denied (`isAdmin()` required).

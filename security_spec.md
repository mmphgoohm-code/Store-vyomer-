# Sidi Zouine Market — Security Specification

## 1. Data Invariants
1. **Default-Deny Catch-All**: Every unmatched document path denies all reads and writes.
2. **Identity & Privilege Isolation**: No user can create or update their `profiles/{uid}` document with `role == 'admin'` or change `isBanned`. Admin privilege is verified exclusively via `exists(/databases/$(database)/documents/admins/$(request.auth.uid))` or verified bootstrapped admin email (`ediymoha@gmail.com` with `email_verified == true`).
3. **PII Protection**: `profiles/{uid}` (email, personal phone, city) is strictly readable only by the owner or an admin. `orders/{orderId}` and `inquiries/{inquiryId}` are readable only by buyer/sender, seller, or admin.
4. **Immutable Ownership & Timestamps**: `ownerId`, `buyerId`, `sellerId`, `userId`, `senderId`, `reporterId`, and `createdAt` cannot be modified after creation. `createdAt` and `updatedAt` must equal `request.time`.
5. **Duplicate Review & Favorite Prevention**: Reviews and favorites use deterministic document IDs (`{uid}_{targetType}_{targetId}`), and clients can only write a document whose `userId` matches `request.auth.uid` and whose rating is an integer `1..5`.
6. **Terminal Order Locking**: Once an order reaches `completed` or `cancelled`, non-admin updates are strictly rejected.
7. **Admin-Only Configuration**: `categories`, `featured_ads`, `settings`, and `admins` accept writes exclusively from verified admins.
8. **Payload Bounds**: Every string enforces `.size()` limits, image arrays enforce `size() <= 6`, and IDs enforce `^[a-zA-Z0-9_\-]+$` (length `<= 128`).

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Self-Admin Escalation** (`profiles/{uid}` create): `{ "role": "admin", "isBanned": false }`
2. **Unban Self** (`profiles/{uid}` update): `{ "isBanned": false }` by banned user
3. **Email Spoof Admin** (`categories/cat1` create): token has `email: "ediymoha@gmail.com"` with `email_verified: false`
4. **Other User PII Read** (`profiles/otherUid` get): authenticated non-owner reads another user's profile
5. **Shadow Ghost Field** (`products/p1` update): `{ "title": "Phone", "isFeatured": true }` by non-admin seller
6. **Owner Impersonation** (`products/p2` create): `{ "ownerId": "victimUid" }`
7. **Timestamp Forgery** (`products/p3` create): `{ "createdAt": "2020-01-01T00:00:00Z" }`
8. **ID Poisoning** (`stores/` + 300-char string create): exceeds `isValidId` limit of 128 chars
9. **Terminal Order Reopen** (`orders/o1` update): changing `status` from `'completed'` back to `'new'` by non-admin
10. **Blanket Order Scrape** (`orders` list): non-participant querying all orders
11. **Value Poisoning** (`orders/o2` update): setting `status: 12345` or a 10KB string
12. **Array Flood** (`products/p4` create): `images` array with 25 entries (`> 6`)

## 3. Master Relationships
- `products.storeId` & `services.storeId` reference vendor stores owned by `ownerId`.
- `orders/{orderId}/items/{itemId}` inherits read access from parent `orders/{orderId}` (`buyerId`, `sellerId`, or admin).
- `favorites`, `reviews`, and `inquiries` tie directly to the authenticated user's `uid`.

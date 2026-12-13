# Security Specification — HainoTeko GP-9 Orders & Google Sheets Sync

## 1. Data Invariants
1. Customer orders (`/orders/{orderId}`) contain PII (`fullName`, `phone`, `address`). Public storefront shoppers may create a new order document with `status == 'pending'`, `syncedToSheet == false`, server timestamps (`request.time`), and server-verified pricing matching `/storePricing/gp9` (or default ₦45,000 + zone fees when unconfigured), while historical order totals remain immutable on admin updates. Public shoppers and non-admin users can NEVER read, list, update, or delete any order.
2. Only a verified administrator (`request.auth.token.email == 'kadisa2030@gmail.com' && request.auth.token.email_verified == true`, or a document in `/admins/{uid}`) may read, list, update, or delete `/orders/{orderId}`, modify `/storePricing/gp9`, modify `/watchPrices/{watchId}`, modify `/watches/{watchId}`, or access `/adminConfig/{configId}`.
3. Order updates by admins are strictly partitioned into named actions (`status` + `updatedAt`, or `syncedToSheet` + `updatedAt`) with immutable `orderCode`, `createdAt`, `fullName`, `phone`, `address`, `total`, `quantity`, and `deliveryZone`.
4. Document IDs are bounded (`<= 128` chars) and alphanumeric/dash/underscore only (`^[a-zA-Z0-9_-]+$`).

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. Public `get` or `list` on `/orders` without admin auth -> DENIED.
2. Authenticated non-admin user attempting `get` or `list` on `/orders` -> DENIED.
3. Unverified email spoof (`email: 'kadisa2030@gmail.com'`, `email_verified: false`) -> DENIED.
4. Create order with ghost/shadow field (`isAdmin: true` or `discount: 99999`) -> DENIED via `hasOnly`.
5. Create order with spoofed price (`unitOfferPrice: 1`, `total: 1`) -> DENIED via arithmetic invariant against active store pricing.
6. Create order with pre-approved status (`status: 'delivered'`) -> DENIED (`status == 'pending'` required on create).
7. Create order with client-forged timestamp (`createdAt != request.time`) -> DENIED.
8. Create order with oversized address (`address` > 250 chars) or junk document ID (`../bad!id` > 128 chars) -> DENIED.
9. Create order with invalid deliveryZone (`deliveryZone: 'mars'`) or out-of-range quantity (`quantity: 0` or `99`) -> DENIED.
10. Admin update attempting to mutate immutable `total` or `createdAt` -> DENIED via `affectedKeys().hasOnly(...)` + immutability check.
11. Unauthenticated or non-admin read/write on `/adminConfig/googleSheets` -> DENIED.
12. Non-admin attempting to write self into `/admins/{uid}` -> DENIED (`allow write: if false`).
13. Non-admin attempting `create`, `update`, or `delete` on `/watches/{watchId}` -> DENIED.
14. Public `get` or `list` query for `/watches` where `featuredOnLanding == false` -> DENIED (`allow get`/`list` requires `resource.data.featuredOnLanding == true || isAdmin()`).
15. Admin creating a watch with unsafe image scheme (`javascript:...` or `data:text/html`) or > 250KB payload -> DENIED via `isValidWatchImage`.
16. Admin creating a watch with empty `highlights`, > 3 highlights, or client-forged `createdBy` / `createdAt` -> DENIED.
17. Non-admin attempting to `create`, `update`, or `delete` `/storePricing/gp9` or `/watchPrices/{watchId}`, or any `list` query on `/storePricing` -> DENIED.
18. Admin writing invalid pricing (`offerPriceNgn > regularPriceNgn`, negative delivery fees, `priceNgn < 1000`, or `regularPriceNgn` between `1` and `priceNgn - 1`) -> DENIED.



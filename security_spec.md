# ZevoraTech Security Specification

## 1. Data Invariants
1. **Product Integrity**: A product cannot exist without a valid existing `categoryId` in `/categories/{categoryId}`, non-negative `price` and `stock`, bounded string lengths, and server-verified `createdAt`/`updatedAt`. Only a verified Admin (`zevoratech14@gmail.com` with `email_verified == true` or listed in `/admins/{uid}`) may create, update, or delete products or categories.
2. **Order PII Isolation & Integrity**: Customer orders contain PII (`customerName`, `phone`, `city`, `address`). Public shoppers can create an order with `status == 'Pending'`, bounded `itemsSummary` (1–30 items), and `createdAt == updatedAt == request.time`. Only verified Admins may read, list, update status, or delete orders.
3. **Review Authenticity**: Reviews reference an existing product in `/products/{productId}`, require `rating` between 1 and 5, contain no PII, and are immutable to public users after creation. Only Admins may delete or moderate reviews.
4. **Subscriber & Inquiry Privacy**: Newsletter `subscribers` and `contactMessages` allow validated public creation with `request.time` timestamps and strict field allowlists, while `get`, `list`, `update`, and `delete` are restricted exclusively to verified Admins.
5. **Store Settings Protection**: `/settings/store` is readable publicly for storefront WhatsApp/shipping configuration, but writable exclusively by verified Admins.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: User with `email: "zevoratech14@gmail.com"` and `email_verified: false` attempts to create a product in `/products/p1`.
2. **Non-Admin Price Tampering**: Standard user attempts `update` on `/products/p1` to set `price: 0.01`.
3. **Shadow Ghost Field on Order**: Shopper submits an order to `/orders/o1` with valid fields plus ghost field `isPaid: true` or `adminOverride: true`.
4. **Order Status Shortcutting**: Shopper creates an order to `/orders/o1` with `status: "Delivered"` instead of `"Pending"`.
5. **Order PII Enumeration (`list` / `get`)**: Non-admin user attempts `getDocs(collection(db, 'orders'))` or `getDoc(doc(db, 'orders', 'o1'))`.
6. **Subscriber PII Enumeration**: Non-admin user attempts `list` on `/subscribers`.
7. **Contact Message Enumeration**: Non-admin user attempts `list` on `/contactMessages`.
8. **Orphan Product Reference**: Admin attempts to create a product referencing a nonexistent `categoryId: "nonexistent_cat"`.
9. **Orphan Review Reference**: Shopper attempts to create a review referencing a nonexistent `productId: "fake_prod"`.
10. **ID Poisoning**: Attempt to create `/products/<200-char invalid id with spaces>` or path traversal ID.
11. **Timestamp Forgery**: Shopper creates an order with backdated `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
12. **Oversized Array / Denial of Wallet**: Shopper creates an order with 500 items in `itemsSummary` or a 1MB string in `address`.

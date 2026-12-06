/**
 * Security rules verification specification for ZevoraTech Firestore rules.
 * Tests the Dirty Dozen adversarial payloads documented in security_spec.md.
 */

export const DIRTY_DOZEN_CASES = [
  {
    name: '1. Unverified Admin Email Spoof',
    collection: 'products',
    operation: 'create',
    auth: { uid: 'spoof-1', email: 'zevoratech14@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '2. Non-Admin Price Tampering',
    collection: 'products',
    operation: 'update',
    auth: { uid: 'shopper-1', email: 'user@example.com', email_verified: true },
    payload: { price: 0.01 },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '3. Shadow Ghost Field on Order',
    collection: 'orders',
    operation: 'create',
    auth: null,
    payload: { isPaid: true, adminOverride: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '4. Order Status Shortcutting',
    collection: 'orders',
    operation: 'create',
    auth: null,
    payload: { status: 'Delivered' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '5. Order PII Enumeration',
    collection: 'orders',
    operation: 'list',
    auth: { uid: 'shopper-1', email: 'user@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '6. Subscriber PII Enumeration',
    collection: 'subscribers',
    operation: 'list',
    auth: { uid: 'shopper-1', email: 'user@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '7. Contact Message Enumeration',
    collection: 'contactMessages',
    operation: 'list',
    auth: { uid: 'shopper-1', email: 'user@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '8. Orphan Product Reference',
    collection: 'products',
    operation: 'create',
    auth: { uid: 'admin-1', email: 'zevoratech14@gmail.com', email_verified: true },
    payload: { categoryId: 'nonexistent_cat' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '9. Orphan Review Reference',
    collection: 'reviews',
    operation: 'create',
    auth: null,
    payload: { productId: 'fake_prod' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '10. ID Poisoning',
    collection: 'products',
    operation: 'create',
    docId: 'invalid id with spaces and / slashes',
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '11. Timestamp Forgery',
    collection: 'orders',
    operation: 'create',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED'
  },
  {
    name: '12. Oversized Array / Denial of Wallet',
    collection: 'orders',
    operation: 'create',
    payload: { itemsSummaryCount: 500 },
    expected: 'PERMISSION_DENIED'
  }
];

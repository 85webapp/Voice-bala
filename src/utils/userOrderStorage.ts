import { OrderItem, UserProfile } from '../types';

const ORDERS_STORAGE_PREFIX = 'ctc_user_orders_v3_user_';
const GUEST_ORDERS_STORAGE_KEY = 'ctc_user_orders_v3_guest';
const LEGACY_SHARED_ORDERS_KEY = 'ctc_user_orders_v2';

/**
 * Computes a strict, normalized storage scope ID for the logged-in user account.
 * Returns null when the user is logged out so no account's data can leak across sessions.
 */
export function getUserScopeId(profile: Partial<UserProfile> | null | undefined): string | null {
  if (!profile || !profile.isLoggedIn) return null;
  const raw = (profile.ctcId || profile.phone || profile.email || '').trim().toLowerCase();
  if (!raw) return null;
  return raw.replace(/[^a-z0-9._-]/g, '_');
}

export function getOrdersStorageKey(scopeId: string | null): string {
  return scopeId ? `${ORDERS_STORAGE_PREFIX}${scopeId}` : GUEST_ORDERS_STORAGE_KEY;
}

/**
 * Determines whether a stored OrderItem belongs in the "Request" tab vs the "Form" tab.
 */
export function isRequestOrder(order: Partial<OrderItem> | null | undefined): boolean {
  if (!order) return false;
  if (order.submissionType === 'request') return true;
  if (order.submissionType === 'form') return false;
  if (order.showStatus === 'Request' || order.showStatus === 'Request 1-Hour Callback') {
    return true;
  }
  if (order.showStatus === 'Form') return false;
  const title = (order.docTitle || '').toLowerCase();
  const stamp = (order.stampDenomination || '').toLowerCase();
  return (
    title.includes('1-hour callback') ||
    title.includes('callback request') ||
    stamp.includes('callback request') ||
    stamp.includes('service request')
  );
}

/**
 * Strips any sensitive fields before persisting lightweight order/request tracking entries locally.
 */
export function sanitizeOrderForLocalStorage(order: OrderItem, ownerScopeId: string | null): OrderItem {
  const sanitized: OrderItem = {
    orderId: order.orderId,
    docTitle: order.docTitle,
    createdAt: order.createdAt,
    date: order.date,
    deliveryHours: order.deliveryHours,
    deliveryFee: order.deliveryFee,
    baseFee: order.baseFee,
    totalFee: order.totalFee,
    paymentStatus: order.paymentStatus,
    status: order.status,
    ...(order.customStatusText ? { customStatusText: order.customStatusText } : {}),
    ...(order.statusUpdatedAt ? { statusUpdatedAt: order.statusUpdatedAt } : {}),
    pendingHours: order.pendingHours,
    applicantName: order.applicantName,
    applicantPhone: order.applicantPhone,
    state: order.state,
    stampDenomination: order.stampDenomination,
    submissionType: isRequestOrder(order) ? 'request' : 'form',
    ...(order.showStatus ? { showStatus: order.showStatus } : {}),
    ...(ownerScopeId ? { ownerId: ownerScopeId } : {}),
    ...(order.isPhysicalCourier ? { isPhysicalCourier: order.isPhysicalCourier } : {}),
    ...(order.shippingAddress ? { shippingAddress: order.shippingAddress } : {}),
    ...(order.pincode ? { pincode: order.pincode } : {}),
    ...(order.shippingPhone ? { shippingPhone: order.shippingPhone } : {}),
    ...(order.shippingStatus ? { shippingStatus: order.shippingStatus } : {})
  };
  return sanitized;
}

/**
 * Removes the legacy shared orders bucket so no old unowned records ever leak into another user's dashboard.
 */
export function purgeLegacySharedOrdersKey(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LEGACY_SHARED_ORDERS_KEY);
  } catch {
    // ignore storage errors
  }
}

export function loadScopedOrders(scopeId: string | null): OrderItem[] {
  if (typeof window === 'undefined') return [];
  purgeLegacySharedOrdersKey();
  const key = getOrdersStorageKey(scopeId);
  try {
    const saved = window.localStorage.getItem(key);
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((o: OrderItem) => {
      if (!o || !o.orderId) return false;
      if (o.orderId === 'CTC-849120' || o.orderId === 'CTC-520194') return false;
      // Defense-in-depth strict account match
      if (scopeId) {
        return !o.ownerId || o.ownerId === scopeId;
      }
      return !o.ownerId;
    });
  } catch {
    return [];
  }
}

export function saveScopedOrders(scopeId: string | null, orders: OrderItem[]): void {
  if (typeof window === 'undefined') return;
  purgeLegacySharedOrdersKey();
  const key = getOrdersStorageKey(scopeId);
  try {
    const safeOrders = orders
      .filter((o) => {
        if (!o || !o.orderId) return false;
        if (scopeId) return !o.ownerId || o.ownerId === scopeId;
        return !o.ownerId;
      })
      .map((o) => sanitizeOrderForLocalStorage(o, scopeId));
    window.localStorage.setItem(key, JSON.stringify(safeOrders));
  } catch {
    // ignore storage errors
  }
}

export function clearGuestOrders(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(GUEST_ORDERS_STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * Safely updates a temporary Order ID to its confirmed sequential ID strictly within
 * whichever isolated user/guest bucket originally created that order.
 */
export function updateOrderIdInScopedStorage(tempOrderId: string, confirmedOrderId: string): string | null {
  if (typeof window === 'undefined' || !tempOrderId || !confirmedOrderId || tempOrderId === confirmedOrderId) {
    return null;
  }
  let matchedStorageKey: string | null = null;
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key) continue;
      if (key !== GUEST_ORDERS_STORAGE_KEY && !key.startsWith(ORDERS_STORAGE_PREFIX)) continue;
      const saved = window.localStorage.getItem(key);
      if (!saved) continue;
      const parsed = JSON.parse(saved);
      if (!Array.isArray(parsed)) continue;
      let changed = false;
      const next = parsed.map((o: any) => {
        if (o && o.orderId === tempOrderId) {
          changed = true;
          return { ...o, orderId: confirmedOrderId };
        }
        return o;
      });
      if (changed) {
        window.localStorage.setItem(key, JSON.stringify(next));
        matchedStorageKey = key;
      }
    }
  } catch {
    // ignore storage errors
  }
  return matchedStorageKey;
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Lock,
  LogOut,
  MessageSquarePlus,
  PhoneCall,
  RefreshCw,
  Search,
  Send,
  Shield,
  Truck,
  User,
  X,
  XCircle
} from 'lucide-react';
import { showToast } from '../services/toastService';

type OpsTab = 'Confirmed' | 'Pending' | 'Cancelled' | 'SendRequest';
type BackendOrderStatus = 'Confirmed' | 'Pending' | 'Cancelled' | 'Custom';

interface OpsOrderRecord {
  id: number;
  orderId: string;
  firstPartyName: string;
  formName: string;
  docDate: string;
  docTime: string;
  timestamp: string;
  totalPrice: string;
  deliveryType: string;
  showStatus?: string;
  submissionType?: 'form' | 'request';
  orderStatus: BackendOrderStatus;
  customStatusText: string;
  statusUpdatedAt: string;
}

function isRequestOpsRecord(order: OpsOrderRecord): boolean {
  if (order.submissionType === 'request') return true;
  if (order.submissionType === 'form') return false;
  if (order.showStatus === 'Request' || order.showStatus === 'Request 1-Hour Callback') {
    return true;
  }
  if (order.showStatus === 'Form') return false;
  const formLower = (order.formName || '').toLowerCase();
  const delLower = (order.deliveryType || '').toLowerCase();
  return (
    formLower.includes('1-hour callback') ||
    formLower.includes('callback request') ||
    delLower.includes('callback request') ||
    delLower.includes('service consultation')
  );
}

interface DeskOperationsModalProps {
  onClose: () => void;
}

export const DeskOperationsModal: React.FC<DeskOperationsModalProps> = ({ onClose }) => {
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [authUsername, setAuthUsername] = useState('');
  const [requiresSetup, setRequiresSetup] = useState(false);
  const [checkingConfig, setCheckingConfig] = useState(true);

  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [deskCategory, setDeskCategory] = useState<'form' | 'request'>('form');
  const [activeTab, setActiveTab] = useState<OpsTab>('Confirmed');
  const [orders, setOrders] = useState<OpsOrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Inline custom message editor state for Send Request tab
  const [selectedRequestOrderId, setSelectedRequestOrderId] = useState<string | null>(null);
  const [customMessageInput, setCustomMessageInput] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/orders/ops', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'auth-status' })
        });
        const data = await res.json().catch(() => ({}));
        if (!cancelled && res.ok && data?.success) {
          setRequiresSetup(!data.configured);
        }
      } catch {
        // Keep standard login view
      } finally {
        if (!cancelled) setCheckingConfig(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchOrders = useCallback(async (tokenToUse: string) => {
    setLoadingOrders(true);
    try {
      const res = await fetch('/api/orders/ops', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${tokenToUse}`
        },
        body: JSON.stringify({ action: 'list' })
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setAuthToken(null);
        setAuthError('Session expired. Please sign in again.');
        return;
      }
      if (!res.ok || !data?.success) {
        showToast(data?.error || 'Unable to load order records.', 'error');
        return;
      }
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch {
      showToast('Network error loading order records.', 'error');
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const trimmedUser = usernameInput.trim();
    const trimmedPass = passwordInput.trim();
    if (!trimmedUser || !trimmedPass) {
      setAuthError('Please enter both username and password.');
      return;
    }

    setAuthLoading(true);
    try {
      const action = requiresSetup ? 'bootstrap-setup' : 'login';
      const res = await fetch('/api/orders/ops', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          username: trimmedUser,
          password: trimmedPass
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data?.token) {
        if (data?.requiresSetup) {
          setRequiresSetup(true);
        }
        setAuthError(data?.error || 'Authentication failed.');
        return;
      }
      setAuthToken(data.token);
      setAuthUsername(data.username || trimmedUser);
      setRequiresSetup(false);
      setPasswordInput('');
      await fetchOrders(data.token);
    } catch {
      setAuthError('Could not connect to verification service.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleUpdateStatus = async (
    orderId: string,
    targetStatus: BackendOrderStatus,
    customText = ''
  ) => {
    if (!authToken) return;
    if (targetStatus === 'Custom' && !customText.trim()) {
      showToast('Please enter a message before clicking Send.', 'warning');
      return;
    }

    setUpdatingOrderId(orderId);
    try {
      const res = await fetch('/api/orders/ops', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          action: 'update-status',
          orderId,
          orderStatus: targetStatus,
          customStatusText: customText.trim()
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        setAuthToken(null);
        setAuthError('Session expired. Please sign in again.');
        return;
      }
      if (!res.ok || !data?.success || !data?.order) {
        showToast(data?.error || 'Could not update order status.', 'error');
        return;
      }

      const updated: OpsOrderRecord = data.order;
      setOrders((prev) => prev.map((o) => (o.orderId === updated.orderId ? updated : o)));

      if (targetStatus === 'Custom') {
        setSelectedRequestOrderId(null);
        setCustomMessageInput('');
        showToast(`Status message sent for ${orderId}`, 'success');
      } else {
        showToast(`${orderId} marked as ${targetStatus}`, 'success');
      }
    } catch {
      showToast('Failed to update status. Please try again.', 'error');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleSignOut = () => {
    setAuthToken(null);
    setAuthUsername('');
    setOrders([]);
    setSelectedRequestOrderId(null);
    setCustomMessageInput('');
    setPasswordInput('');
  };

  const formCategoryOrders = useMemo(
    () => orders.filter((o) => !isRequestOpsRecord(o)),
    [orders]
  );

  const requestCategoryOrders = useMemo(
    () => orders.filter((o) => isRequestOpsRecord(o)),
    [orders]
  );

  const categoryOrders = deskCategory === 'request' ? requestCategoryOrders : formCategoryOrders;

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return categoryOrders;
    return categoryOrders.filter(
      (o) =>
        o.orderId.toLowerCase().includes(q) ||
        o.formName.toLowerCase().includes(q) ||
        o.firstPartyName.toLowerCase().includes(q) ||
        o.customStatusText.toLowerCase().includes(q) ||
        o.orderStatus.toLowerCase().includes(q) ||
        (o.showStatus || '').toLowerCase().includes(q)
    );
  }, [categoryOrders, searchQuery]);

  const counts = useMemo(() => {
    return {
      Confirmed: categoryOrders.filter((o) => o.orderStatus === 'Confirmed').length,
      Pending: categoryOrders.filter((o) => o.orderStatus === 'Pending').length,
      Cancelled: categoryOrders.filter((o) => o.orderStatus === 'Cancelled').length,
      Custom: categoryOrders.filter((o) => o.orderStatus === 'Custom').length
    };
  }, [categoryOrders]);

  const { primaryOrders, secondaryOrders } = useMemo(() => {
    if (activeTab === 'SendRequest') {
      return {
        primaryOrders: filteredOrders.filter((o) => o.orderStatus === 'Custom'),
        secondaryOrders: filteredOrders.filter((o) => o.orderStatus !== 'Custom')
      };
    }
    return {
      primaryOrders: filteredOrders.filter((o) => o.orderStatus === activeTab),
      secondaryOrders: filteredOrders.filter((o) => o.orderStatus !== activeTab)
    };
  }, [activeTab, filteredOrders]);

  const getStatusDisplay = (order: OpsOrderRecord) => {
    if (order.orderStatus === 'Custom' && order.customStatusText) {
      return {
        label: order.customStatusText,
        badgeClass: 'bg-blue-50 text-[#1e40af] border-blue-200'
      };
    }
    switch (order.orderStatus) {
      case 'Confirmed':
        return {
          label: 'Confirmed',
          badgeClass: 'bg-emerald-50 text-[#15803d] border-emerald-200'
        };
      case 'Cancelled':
        return {
          label: 'Cancelled',
          badgeClass: 'bg-rose-50 text-rose-700 border-rose-200'
        };
      default:
        return {
          label: 'Pending',
          badgeClass: 'bg-amber-50 text-amber-800 border-amber-200'
        };
    }
  };

  const renderOrderCard = (order: OpsOrderRecord, isInActiveStatus: boolean) => {
    const statusInfo = getStatusDisplay(order);
    const isBusy = updatingOrderId === order.orderId;
    const isComposingHere = activeTab === 'SendRequest' && selectedRequestOrderId === order.orderId;

    const handleCircleAction = () => {
      if (isBusy) return;
      if (activeTab === 'SendRequest') {
        if (selectedRequestOrderId === order.orderId) {
          setSelectedRequestOrderId(null);
          setCustomMessageInput('');
        } else {
          setSelectedRequestOrderId(order.orderId);
          setCustomMessageInput(order.customStatusText || '');
        }
        return;
      }
      void handleUpdateStatus(order.orderId, activeTab);
    };

    const getCircleClass = () => {
      if (activeTab === 'SendRequest') {
        return isComposingHere || order.orderStatus === 'Custom'
          ? 'bg-[#1e40af] border-[#1e40af] text-white'
          : 'bg-white border-slate-300 text-slate-400 hover:border-[#1e40af] hover:text-[#1e40af]';
      }
      if (isInActiveStatus) {
        if (activeTab === 'Confirmed') return 'bg-[#15803d] border-[#15803d] text-white';
        if (activeTab === 'Cancelled') return 'bg-rose-600 border-rose-600 text-white';
        return 'bg-amber-500 border-amber-500 text-white';
      }
      if (activeTab === 'Confirmed') {
        return 'bg-white border-slate-300 text-slate-400 hover:border-[#15803d] hover:text-[#15803d]';
      }
      if (activeTab === 'Cancelled') {
        return 'bg-white border-slate-300 text-slate-400 hover:border-rose-600 hover:text-rose-600';
      }
      return 'bg-white border-slate-300 text-slate-400 hover:border-amber-500 hover:text-amber-600';
    };

    return (
      <div
        key={order.orderId}
        className={`bg-white border rounded-xl p-3.5 sm:p-4 transition-all ${
          isInActiveStatus ? 'border-slate-300 shadow-2xs' : 'border-slate-200/90'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div>
              <h4 className="text-sm font-bold text-slate-900 leading-snug break-words">
                {order.formName}
              </h4>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-xs font-bold text-[#1e40af] bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md">
                  {order.orderId}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                    isRequestOpsRecord(order)
                      ? 'bg-emerald-50 text-[#15803d] border-emerald-200'
                      : 'bg-blue-50 text-blue-700 border-blue-200'
                  }`}
                >
                  {isRequestOpsRecord(order) ? order.showStatus || 'Request' : 'Form'}
                </span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-md border max-w-full break-words ${statusInfo.badgeClass}`}
                >
                  {statusInfo.label}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 pt-1 text-xs text-slate-600">
              <div className="flex items-center gap-1.5 min-w-0">
                <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">
                  <strong className="text-slate-800">First Party:</strong> {order.firstPartyName}
                </span>
              </div>

              <div className="flex items-center gap-1.5 min-w-0">
                <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">
                  {order.docDate} · {order.docTime}
                </span>
              </div>

              <div className="flex items-center gap-1.5 min-w-0">
                <Truck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{order.deliveryType}</span>
              </div>

              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                <span>Total: ₹{order.totalPrice}</span>
              </div>
            </div>
          </div>

          {/* Right-Side Round Action Selector */}
          <button
            type="button"
            disabled={isBusy}
            onClick={handleCircleAction}
            aria-label={
              activeTab === 'SendRequest'
                ? `Write status message for ${order.orderId}`
                : `Mark ${order.orderId} as ${activeTab}`
            }
            title={
              activeTab === 'SendRequest'
                ? 'Click to type custom status message'
                : `Mark as ${activeTab}`
            }
            className={`shrink-0 mt-1 w-9 h-9 rounded-full border-2 flex items-center justify-center transition-all cursor-pointer disabled:opacity-50 ${getCircleClass()}`}
          >
            {isBusy ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : activeTab === 'SendRequest' ? (
              <MessageSquarePlus className="w-4 h-4" />
            ) : (
              <Check className="w-4 h-4 stroke-[2.75]" />
            )}
          </button>
        </div>

        {/* Inline Send Request Composer */}
        {isComposingHere && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleUpdateStatus(order.orderId, 'Custom', customMessageInput);
            }}
            className="mt-3 pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              value={customMessageInput}
              onChange={(e) => setCustomMessageInput(e.target.value)}
              maxLength={280}
              placeholder="Enter status update or request message for user..."
              className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1e40af]"
              autoFocus
            />
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="submit"
                disabled={isBusy || !customMessageInput.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#15803d] hover:bg-[#166534] disabled:opacity-50 text-white font-bold text-xs cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedRequestOrderId(null);
                  setCustomMessageInput('');
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs overflow-y-auto flex items-center justify-center p-3 sm:p-5 animate-fadeIn">
      <div className="w-full max-w-3xl bg-[#f8fafc] rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="px-5 py-4 bg-white border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#1e40af] flex items-center justify-center">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900">
                {authToken ? 'Order Operations Desk' : 'Authorized Desk Verification'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {authToken
                  ? `Signed in as ${authUsername} · Syncs live to user Dashboard`
                  : 'Enter authorized server credentials to access order controls'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {authToken && (
              <>
                <button
                  type="button"
                  onClick={() => void fetchOrders(authToken)}
                  disabled={loadingOrders}
                  title="Refresh orders"
                  className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 hover:text-[#1e40af] cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${loadingOrders ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Sign out"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close panel"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!authToken ? (
          <div className="p-5 sm:p-8 flex items-center justify-center">
            <form
              onSubmit={handleAuthSubmit}
              className="w-full max-w-sm bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#1e40af]">
                <Lock className="w-4 h-4" />
                <span>
                  {checkingConfig
                    ? 'Checking access configuration...'
                    : requiresSetup
                    ? 'First-Time Access Setup'
                    : 'Operator Sign In'}
                </span>
              </div>

              {requiresSetup && !checkingConfig && (
                <p className="text-xs text-slate-600 bg-blue-50 border border-blue-200 rounded-xl p-3 leading-relaxed">
                  Server environment variables are not set yet in this environment. Set one-time local credentials below, or configure{' '}
                  <code className="font-mono font-bold">ADMIN_USERNAME</code> and{' '}
                  <code className="font-mono font-bold">ADMIN_PASSWORD</code> in Vercel Environment Variables.
                </p>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Username
                </label>
                <input
                  type="text"
                  autoComplete="username"
                  value={usernameInput}
                  onChange={(e) => setUsernameInput(e.target.value)}
                  placeholder="Enter username"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1e40af]"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={requiresSetup ? 'new-password' : 'current-password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    placeholder="Enter password"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1e40af]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {authError && (
                <div className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading || checkingConfig}
                className="w-full py-2.5 rounded-xl bg-[#1e40af] hover:bg-[#1e3a8a] disabled:opacity-60 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                {authLoading
                  ? 'Verifying...'
                  : requiresSetup
                  ? 'Save Credentials & Enter'
                  : 'Sign In'}
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {/* Form / Request 2-Option Slider */}
            <div
              role="tablist"
              aria-label="Filter between Forms and Requests"
              className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-slate-100 border border-slate-200"
            >
              <button
                type="button"
                role="tab"
                aria-selected={deskCategory === 'form'}
                onClick={() => {
                  setDeskCategory('form');
                  setSelectedRequestOrderId(null);
                  setCustomMessageInput('');
                }}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                  deskCategory === 'form'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                <FileText className="w-4 h-4 shrink-0" />
                <span>Form</span>
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-full font-bold ${
                    deskCategory === 'form'
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {formCategoryOrders.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={deskCategory === 'request'}
                onClick={() => {
                  setDeskCategory('request');
                  setSelectedRequestOrderId(null);
                  setCustomMessageInput('');
                }}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer ${
                  deskCategory === 'request'
                    ? 'bg-[#15803d] text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                <PhoneCall className="w-4 h-4 shrink-0" />
                <span>Request</span>
                <span
                  className={`text-[11px] px-1.5 py-0.5 rounded-full font-bold ${
                    deskCategory === 'request'
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {requestCategoryOrders.length}
                </span>
              </button>
            </div>

            {/* 4 Tabs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('Confirmed');
                  setSelectedRequestOrderId(null);
                }}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'Confirmed'
                    ? 'bg-[#15803d] text-white border-[#15803d] shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#15803d]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Confirmed Order</span>
                <span className="opacity-80">({counts.Confirmed})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('Pending');
                  setSelectedRequestOrderId(null);
                }}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'Pending'
                    ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-amber-500'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Pending Order</span>
                <span className="opacity-80">({counts.Pending})</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('Cancelled');
                  setSelectedRequestOrderId(null);
                }}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'Cancelled'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-rose-500'
                }`}
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Cancelled Order</span>
                <span className="opacity-80">({counts.Cancelled})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('SendRequest')}
                className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeTab === 'SendRequest'
                    ? 'bg-[#1e40af] text-white border-[#1e40af] shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-[#1e40af]'
                }`}
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>Send Request</span>
                <span className="opacity-80">({counts.Custom})</span>
              </button>
            </div>

            {/* Search Filter */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by Order ID (cot_har_...), Form Name, or First Party Name..."
                className="w-full bg-white border border-slate-200 rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1e40af]"
              />
            </div>

            {/* Order List */}
            {loadingOrders && orders.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
                Loading stored order metadata...
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
                {deskCategory === 'request'
                  ? 'No request records found yet.'
                  : 'No form order records found yet.'}
              </div>
            ) : (
              <div className="space-y-4">
                {/* Section 1: Orders matching active tab */}
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1">
                    {activeTab === 'SendRequest'
                      ? `Orders With Custom Request Status (${primaryOrders.length})`
                      : `${activeTab} Orders (${primaryOrders.length})`}
                  </div>
                  {primaryOrders.length === 0 ? (
                    <div className="bg-white border border-dashed border-slate-300 rounded-xl p-4 text-xs text-slate-500 text-center">
                      {activeTab === 'SendRequest'
                        ? 'No custom request messages set yet. Tap the circle on any order below to write a message.'
                        : `No orders in ${activeTab} yet. Tap the round circle on any order below to move it here.`}
                    </div>
                  ) : (
                    primaryOrders.map((order) => renderOrderCard(order, true))
                  )}
                </div>

                {/* Section 2: Other orders ready to update */}
                {secondaryOrders.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-200">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1">
                      {activeTab === 'SendRequest'
                        ? `All Other Orders — Tap circle to send custom message (${secondaryOrders.length})`
                        : `Other Orders — Tap circle on right to mark ${activeTab} (${secondaryOrders.length})`}
                    </div>
                    {secondaryOrders.map((order) => renderOrderCard(order, false))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

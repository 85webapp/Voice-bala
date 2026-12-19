import React, { lazy, Suspense, useState, useEffect } from 'react';
import { ArrowRight, FileText, Building2, ShieldCheck, FileCheck2, BellRing, Globe2, Landmark, Headphones, ListChecks } from 'lucide-react';
import { getServiceItemIcon } from './utils/serviceIcons';
import { Header } from './components/Header';
import { HeroBanner } from './components/HeroBanner';
import { SearchBar } from './components/SearchBar';
import { DocumentRow } from './components/DocumentRow';
import { PoliciesSection } from './components/PoliciesSection';
import { PolicyPageView } from './components/PolicyPageView';
import { CheckStepsView } from './components/CheckStepsView';
import { SupportPageView } from './components/SupportPageView';
import { BottomNav, TabType } from './components/BottomNav';
import { DashboardView } from './components/DashboardView';
import { AgreementsView } from './components/AgreementsView';
import { MenuView } from './components/MenuView';
import { ProfileModal } from './components/ProfileModal';
import { SettingsModal } from './components/SettingsModal';
import { AuthModal } from './components/AuthModal';
import { AgentWelcomeModal } from './components/AgentWelcomeModal';
import { ServiceFormView } from './components/ServiceFormView';
import { GstRegistrationWizard } from './components/GstRegistrationWizard';
import { UdyamRegistrationWizard } from './components/UdyamRegistrationWizard';
import { FloatingActions } from './components/FloatingActions';
import { INITIAL_FRONT_DOCUMENTS, FEATURED_11_AGREEMENTS_ORDER } from './data/documentsData';
import { SERVICE_CATEGORIES, ServiceCategory } from './data/servicesData';
import { POLICIES_DATA } from './data/policiesData';
import { LegalDocument, OrderItem, PolicySection, UserProfile } from './types';
import { useDisplayLanguage } from './hooks/useDisplayLanguage';
import { playServiceVoice, stopServiceVoice, initVoiceAndMicPermissions, prefetchServiceVoice, prefetchBatchVoices, setStoredVoiceAiPersona, isServiceVoicePlaying } from './services/googleVoiceGuidance';
import { CategoryBanner } from './components/CategoryBanner';
import { ToastContainer } from './components/ToastContainer';
import { initBackgroundSubmissionQueue, prefetchWizardNetworking } from './services/encryptionService';
import {
  loadDocumentWizardModule,
  loadRentLeaseWizardModule,
  loadCommercialNocWizardModule,
  loadGstNocWizardModule,
  preloadAllWizardChunks
} from './utils/wizardPreload';
import { useBackStep } from './utils/backNavigation';
import {
  clearGuestOrders,
  getUserScopeId,
  loadScopedOrders,
  purgeLegacySharedOrdersKey,
  saveScopedOrders
} from './utils/userOrderStorage';

const DocumentWizardView = lazy(() => loadDocumentWizardModule().then((module) => ({ default: module.DocumentWizardView })));
const RentLeaseWizardView = lazy(() => loadRentLeaseWizardModule().then((module) => ({ default: module.RentLeaseWizardView })));
const CommercialNocWizardView = lazy(() => loadCommercialNocWizardModule().then((module) => ({ default: module.CommercialNocWizardView })));
const GstNocWizardView = lazy(() => loadGstNocWizardModule().then((module) => ({ default: module.GstNocWizardView })));

type HomeCategory = 'agreements' | 'registrations' | 'insurance' | 'filings' | 'notices' | 'website' | 'bank-loans' | 'support';

const HOME_CATEGORIES: { id: HomeCategory; label: string; icon: typeof FileText }[] = [
  { id: 'agreements', label: 'Forms', icon: FileText },
  { id: 'filings', label: 'Filings', icon: FileCheck2 },
  { id: 'insurance', label: 'Insurance', icon: ShieldCheck },
  { id: 'registrations', label: 'Registrations', icon: Building2 },
  { id: 'notices', label: 'Notices', icon: BellRing },
  { id: 'website', label: 'Website', icon: Globe2 },
  { id: 'bank-loans', label: 'Bank Loan', icon: Landmark },
  { id: 'support', label: 'Call & Support', icon: Headphones }
];

const CATEGORY_TITLES: Record<HomeCategory, string> = {
  agreements: 'Popular Agreements & Affidavits',
  registrations: 'Popular Registrations',
  insurance: 'Popular Insurance',
  filings: 'Popular Filings',
  notices: 'Notice Handling & Compliance',
  website: 'Website & Digital Branding',
  'bank-loans': 'Bank Loan & Finance Files',
  support: '24/7 Dedicated Contact Support'
};

export default function App() {
  useDisplayLanguage({ translateDom: true });
  // Active Bottom Tab: 'home' | 'dashboard' | 'agreements' | 'menu'
  const [activeTab, setActiveTab] = useState<TabType>('home');
  const [searchQuery, setSearchQuery] = useState('');

  // Dedicated Policy Full Page state
  const [activePolicyPage, setActivePolicyPage] = useState<PolicySection | null>(null);

  // Dedicated 5-Page Document Wizard Full Page state
  const [activeWizardDoc, setActiveWizardDoc] = useState<LegalDocument | null>(null);

  // Home Category Tabs: 'agreements' | 'registrations' | 'insurance' | 'filings'
  const [homeCategory, setHomeCategory] = useState<HomeCategory>('agreements');
  const [activeService, setActiveService] = useState<{ category: ServiceCategory; title: string } | null>(null);

  // Modals & dedicated full pages state
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isAgentWelcomeOpen, setIsAgentWelcomeOpen] = useState(false);
  const [isSupportPageOpen, setIsSupportPageOpen] = useState(false);
  const [isCheckStepsOpen, setIsCheckStepsOpen] = useState(false);
  const [checkStepsAutoPlay, setCheckStepsAutoPlay] = useState(false);

  // Centralized 1-step-at-a-time phone/browser Back button unwind stack (LIFO)
  useBackStep(activeTab !== 'home', () => {
    stopServiceVoice();
    setActiveTab('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
  useBackStep(activeTab === 'home' && homeCategory !== 'agreements', () => {
    stopServiceVoice();
    setHomeCategory('agreements');
    setActiveService(null);
  });
  useBackStep(activePolicyPage !== null, () => {
    setActivePolicyPage(null);
  });
  useBackStep(isCheckStepsOpen, () => {
    stopServiceVoice();
    setCheckStepsAutoPlay(false);
    setIsCheckStepsOpen(false);
  });
  useBackStep(isSupportPageOpen, () => {
    stopServiceVoice();
    setIsSupportPageOpen(false);
  });
  useBackStep(activeService !== null, () => {
    stopServiceVoice();
    setActiveService(null);
  });
  useBackStep(activeWizardDoc !== null, () => {
    stopServiceVoice();
    setActiveWizardDoc(null);
  });
  useBackStep(isProfileOpen, () => {
    setIsProfileOpen(false);
  });
  useBackStep(isSettingsOpen, () => {
    setIsSettingsOpen(false);
  });
  useBackStep(isAuthOpen, () => {
    setIsAuthOpen(false);
  });
  useBackStep(isAgentWelcomeOpen, () => {
    stopServiceVoice();
    setIsAgentWelcomeOpen(false);
  });

  // User Profile
  const [profile, setProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('ctc_user_profile_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed.isLoggedIn === 'boolean') {
          return parsed;
        }
      }
    } catch {}
    return {
      name: '',
      phone: '',
      email: '',
      city: '',
      state: '',
      isLoggedIn: false
    };
  });

  // Orders / Records - Strictly isolated per logged-in user account (zero cross-account leakage)
  const [orders, setOrders] = useState<OrderItem[]>(() => {
    purgeLegacySharedOrdersKey();
    try {
      const savedProfile = localStorage.getItem('ctc_user_profile_v2');
      if (savedProfile) {
        const parsedProfile = JSON.parse(savedProfile);
        const initialScope = getUserScopeId(parsedProfile);
        return loadScopedOrders(initialScope);
      }
    } catch {}
    return loadScopedOrders(null);
  });

  const activeUserScope = React.useMemo(
    () => getUserScopeId(profile),
    [profile.isLoggedIn, profile.ctcId, profile.phone, profile.email]
  );
  const loadedScopeRef = React.useRef<string | null>(activeUserScope);

  useEffect(() => {
    try {
      localStorage.setItem('ctc_user_profile_v2', JSON.stringify(profile));
    } catch {}
  }, [profile]);

  useEffect(() => {
    initVoiceAndMicPermissions();
    initBackgroundSubmissionQueue();
    prefetchWizardNetworking();

    const handleOrderIdResolved = (event: Event) => {
      const detail = (event as CustomEvent<{ tempOrderId?: string; confirmedOrderId?: string }>).detail;
      const tempId = detail?.tempOrderId;
      const confirmedId = detail?.confirmedOrderId;
      if (!tempId || !confirmedId || tempId === confirmedId) return;
      setOrders((prev) =>
        prev.map((o) => (o.orderId === tempId ? { ...o, orderId: confirmedId } : o))
      );
    };
    window.addEventListener('ctc-order-id-resolved', handleOrderIdResolved);

    let idleHandle: number | undefined;
    let timerHandle: number | undefined;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      idleHandle = win.requestIdleCallback(() => preloadAllWizardChunks(), { timeout: 1200 });
    } else {
      timerHandle = window.setTimeout(() => preloadAllWizardChunks(), 400);
    }

    return () => {
      window.removeEventListener('ctc-order-id-resolved', handleOrderIdResolved);
      if (idleHandle !== undefined && typeof win.cancelIdleCallback === 'function') {
        win.cancelIdleCallback(idleHandle);
      }
      if (timerHandle !== undefined) {
        window.clearTimeout(timerHandle);
      }
    };
  }, []);

  useEffect(() => {
    if (loadedScopeRef.current !== activeUserScope) {
      loadedScopeRef.current = activeUserScope;
      setOrders(loadScopedOrders(activeUserScope));
      return;
    }
    saveScopedOrders(activeUserScope, orders);
  }, [activeUserScope, orders]);

  const handleOrderCreated = (newOrder: OrderItem) => {
    const scopedOrder: OrderItem = {
      ...newOrder,
      ...(activeUserScope ? { ownerId: activeUserScope } : {})
    };
    setOrders((prev) => [scopedOrder, ...prev]);
  };

  const handleUpdateOrder = (updatedOrder: OrderItem) => {
    setOrders((prev) =>
      prev.map((o) => (o.orderId === updatedOrder.orderId ? updatedOrder : o))
    );
  };

  const handleSyncOrderStatuses = React.useCallback(
    (
      statusMap: Record<
        string,
        {
          orderStatus: 'Confirmed' | 'Pending' | 'Cancelled' | 'Custom';
          customStatusText: string;
          statusUpdatedAt: string;
        }
      >
    ) => {
      setOrders((prev) => {
        let changed = false;
        const next = prev.map((o) => {
          const live = statusMap[o.orderId];
          if (!live) return o;
          const nextCustom = live.orderStatus === 'Custom' ? live.customStatusText : '';
          if (
            o.status === live.orderStatus &&
            (o.customStatusText || '') === nextCustom &&
            (o.statusUpdatedAt || '') === (live.statusUpdatedAt || '')
          ) {
            return o;
          }
          changed = true;
          return {
            ...o,
            status: live.orderStatus,
            customStatusText: nextCustom,
            statusUpdatedAt: live.statusUpdatedAt
          };
        });
        return changed ? next : prev;
      });
    },
    []
  );

  const handleLogout = () => {
    const clearedProfile: UserProfile = {
      name: '',
      phone: '',
      email: '',
      city: '',
      state: '',
      isLoggedIn: false
    };
    clearGuestOrders();
    loadedScopeRef.current = null;
    setProfile(clearedProfile);
    setOrders([]);
    try {
      localStorage.setItem('ctc_user_profile_v2', JSON.stringify(clearedProfile));
    } catch {}
  };

  const handleLoginSuccess = (loginData: Partial<UserProfile>) => {
    // Build a clean profile for the newly signed-in account so no previous user's fields leak
    const nextProfile: UserProfile = {
      name: loginData.name || '',
      phone: loginData.phone || '',
      email: loginData.email || '',
      city: loginData.city || '',
      state: loginData.state || '',
      gstin: loginData.gstin,
      gender: loginData.gender,
      ctcId: loginData.ctcId,
      assistantMode: loginData.assistantMode,
      isLoggedIn: true
    };
    const nextScope = getUserScopeId(nextProfile);
    clearGuestOrders();
    loadedScopeRef.current = nextScope;
    setProfile(nextProfile);
    setOrders(loadScopedOrders(nextScope));
    // Persist synchronously before opening AgentWelcomeModal
    try {
      localStorage.setItem('ctc_user_profile_v2', JSON.stringify(nextProfile));
    } catch {}
    // Do not lock voice persona to gender at login; AgentWelcomeModal always plays the combined Lumi + Leo sequence
    setIsAgentWelcomeOpen(true);
  };

  const openDocumentWizard = (doc: LegalDocument) => {
    playServiceVoice(doc.title, true);
    setActiveWizardDoc(doc);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Filtered documents on Home
  const filteredHomeDocs = React.useMemo(() => {
    if (!searchQuery.trim()) {
      // Strict 1 to 11 exact ordering specified by user
      const mapByTitle = new Map(INITIAL_FRONT_DOCUMENTS.map((d) => [d.title.toLowerCase().trim(), d]));
      const featured: LegalDocument[] = [];
      for (const title of FEATURED_11_AGREEMENTS_ORDER) {
        const found = mapByTitle.get(title.toLowerCase().trim());
        if (found) featured.push(found);
      }
      return featured.length > 0 ? featured : INITIAL_FRONT_DOCUMENTS.slice(0, 11);
    }
    const q = searchQuery.toLowerCase().trim();
    return INITIAL_FRONT_DOCUMENTS.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  // Pre-warm opening voice audio for visible items so clicks speak instantaneously
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (homeCategory === 'agreements') {
        prefetchBatchVoices(filteredHomeDocs.slice(0, 14).map((d) => d.title));
      } else if (homeCategory === 'support') {
        prefetchServiceVoice('Call Support', true);
        prefetchServiceVoice('Check Steps', true);
      } else {
        const cat = SERVICE_CATEGORIES.find((c) => c.id === homeCategory);
        if (cat) prefetchBatchVoices(cat.services);
      }
    }, 150);
    return () => window.clearTimeout(timer);
  }, [homeCategory, filteredHomeDocs]);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col font-['Plus_Jakarta_Sans',sans-serif] selection:bg-blue-600 selection:text-white pb-16">
      <ToastContainer />
      {/* 1. Pure White Header */}
      <Header
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        orderCount={orders.length}
        onNavigateHome={() => {
          stopServiceVoice();
          setActiveWizardDoc(null);
          setActivePolicyPage(null);
          setActiveService(null);
          setIsSupportPageOpen(false);
          setIsCheckStepsOpen(false);
          setActiveTab('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Main Content Area */}
      <main className="flex-1 w-full">
        <Suspense fallback={<div className="mx-auto max-w-4xl px-4 py-8 text-sm text-slate-500" role="status">Loading document form...</div>}>
        {/* If dedicated full page document wizard is active */}
        {activeWizardDoc ? (
          (() => {
            const lowerTitle = activeWizardDoc.title.toLowerCase();
            const commonProps = {
              document: activeWizardDoc,
              onBack: () => {
                stopServiceVoice();
                setActiveWizardDoc(null);
              },
              onOrderCreated: handleOrderCreated,
              onNavigateToDashboard: () => {
                stopServiceVoice();
                setActiveWizardDoc(null);
                setActiveTab('dashboard');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            };

            // 1. Landlord NOC for GST (GST REG-01 Compliant)
            if (lowerTitle.includes('gst') || lowerTitle.includes('reg-01')) {
              return <GstNocWizardView {...commonProps} />;
            }

            // 2. Landlord NOC for Business (Commercial NOC Architecture)
            if (
              lowerTitle.includes('noc for business') ||
              (lowerTitle.includes('noc') && lowerTitle.includes('business')) ||
              lowerTitle.includes('commercial no-objection')
            ) {
              return <CommercialNocWizardView {...commonProps} />;
            }

            // 3. Rent & Lease Agreements (Real Estate Rent / Tenancy — Exclude Equipment & Machinery Lease)
            const isEquipmentOrMachinery = lowerTitle.includes('equipment') || lowerTitle.includes('machinery');
            if (
              !isEquipmentOrMachinery &&
              (
                /\brent\b/.test(lowerTitle) ||
                /\b(sub-?lease|lease)\b/.test(lowerTitle) ||
                /\btenancy\b/.test(lowerTitle)
              )
            ) {
              return <RentLeaseWizardView {...commonProps} />;
            }

            // 4. All Other Master Agreements & Affidavits
            return <DocumentWizardView {...commonProps} />;
          })()
        ) : isSupportPageOpen ? (
          /* Dedicated Full Page for 24/7 Call & Support */
          <SupportPageView
            onBack={() => setIsSupportPageOpen(false)}
            onOpenCheckSteps={() => {
              setCheckStepsAutoPlay(true);
              setIsSupportPageOpen(false);
              setIsCheckStepsOpen(true);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : isCheckStepsOpen ? (
          /* Check Steps (Cotrix Tcg) Dedicated View */
          <CheckStepsView
            autoPlayVoice={checkStepsAutoPlay}
            onBack={() => {
              stopServiceVoice();
              setCheckStepsAutoPlay(false);
              setIsCheckStepsOpen(false);
            }}
            onSelectAgreements={() => {
              stopServiceVoice();
              setCheckStepsAutoPlay(false);
              setIsCheckStepsOpen(false);
              setHomeCategory('agreements');
              setActiveTab('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        ) : activePolicyPage ? (
          /* If dedicated full page policy is active */
          <PolicyPageView
            policy={activePolicyPage}
            onBack={() => setActivePolicyPage(null)}
          />
        ) : activeTab === 'dashboard' ? (
          /* TAB 2: Dashboard */
          <DashboardView
            orders={orders}
            onUpdateOrder={handleUpdateOrder}
            onSyncOrderStatuses={handleSyncOrderStatuses}
          />
        ) : activeTab === 'agreements' ? (
          /* TAB 3: Agreements (Clean page with 7 categories and Make → buttons) */
          <AgreementsView
            onSelectDocument={openDocumentWizard}
          />
        ) : activeTab === 'menu' ? (
          /* TAB 4: Menu */
          <MenuView onSelectDocument={openDocumentWizard} />
        ) : (
          /* TAB 1: Home */
          activeService ? (
            activeService.title === 'GST Registration' ? (
              <GstRegistrationWizard
                onBack={() => { stopServiceVoice(); setActiveService(null); }}
                onOrderCreated={handleOrderCreated}
              />
            ) : activeService.title === 'MSME Udyam Registration' ? (
              <UdyamRegistrationWizard
                onBack={() => { stopServiceVoice(); setActiveService(null); }}
                onOrderCreated={handleOrderCreated}
              />
            ) : (
              <ServiceFormView
                category={activeService.category}
                title={activeService.title}
                onBack={() => { stopServiceVoice(); setActiveService(null); }}
                onOrderCreated={handleOrderCreated}
              />
            )
          ) : (
            <div className="max-w-4xl mx-auto px-4 py-5 sm:py-6">
              {/* Banner */}
              <HeroBanner />

              {/* Search Bar */}
              <SearchBar
                value={searchQuery}
                onChange={setSearchQuery}
                onSelectDocument={openDocumentWizard}
              />

              {/* Category Selection: Smooth horizontal scrollable slider */}
              <div className="flex items-center gap-2 sm:gap-2.5 my-4 overflow-x-auto no-scrollbar scroll-smooth flex-nowrap py-1.5 px-0.5">
                {HOME_CATEGORIES.map((tab) => {
                  const isSelected = homeCategory === tab.id;
                  const TabIcon = tab.icon;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={(e) => {
                        e.currentTarget.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
                        stopServiceVoice();
                        setHomeCategory(tab.id);
                        setActiveService(null);
                      }}
                      className={`inline-flex items-center gap-2 py-2 px-3.5 rounded-xl transition-all duration-150 cursor-pointer text-xs sm:text-sm select-none shrink-0 ${
                        isSelected
                          ? 'bg-white text-black font-extrabold border-2 border-black shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300 font-medium'
                      }`}
                    >
                      <TabIcon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-black' : 'text-slate-500'}`} />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Clean Sub-header */}
              <div className="mb-3 px-1">
                <h2 className="text-base sm:text-lg font-bold text-black">
                  {CATEGORY_TITLES[homeCategory]}
                </h2>
              </div>

              {/* Category-Specific Items */}
              {homeCategory === 'agreements' ? (
                <>
                  {/* The Rectangular Document Rows with Make → */}
                  <div className="space-y-1">
                    {filteredHomeDocs.map((doc) => (
                      <DocumentRow
                        key={doc.id}
                        document={doc}
                        onClick={openDocumentWizard}
                      />
                    ))}
                  </div>

                  {/* View All Button -> Matches Logo Royal Blue (#1e40af / hover #1e3a8a) */}
                  {!searchQuery.trim() && (
                    <div className="mt-5 mb-6 flex justify-center">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('agreements');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="w-full sm:w-auto min-w-[280px] bg-[#1e40af] hover:bg-[#1e3a8a] active:bg-[#172554] text-white font-bold text-sm sm:text-base py-3.5 px-8 rounded-xl shadow-md shadow-blue-900/20 hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer group"
                      >
                        <span>View All Categories</span>
                        <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  )}
                </>
              ) : homeCategory === 'support' ? (
                /* Contact Support Section mirroring other categories */
                <div className="space-y-3 mb-8">
                  {/* 1. Contact Support Row -> Opens Dedicated Support Full Page */}
                  <div
                    onMouseEnter={() => prefetchServiceVoice('Call Support')}
                    onPointerDown={() => prefetchServiceVoice('Call Support', true)}
                    onClick={() => {
                      if (!isServiceVoicePlaying('Call Support')) {
                        playServiceVoice('Call Support', true);
                      }
                      setIsSupportPageOpen(true);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (!isServiceVoicePlaying('Call Support')) {
                          playServiceVoice('Call Support', true);
                        }
                        setIsSupportPageOpen(true);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                    }}
                    className="group w-full bg-white hover:bg-blue-50/40 active:bg-blue-100/50 border border-slate-200/90 hover:border-blue-300 rounded-xl px-4 py-3.5 shadow-2xs hover:shadow-xs transition-all duration-200 flex items-center justify-between cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e40af]"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 pr-3">
                      <div className="shrink-0 w-10 h-10 rounded-lg bg-[#eff6ff] group-hover:bg-[#1e40af] text-[#1e40af] group-hover:text-white flex items-center justify-center transition-colors duration-200">
                        <Headphones className="w-5 h-5" />
                      </div>

                      <div className="flex flex-col text-left truncate">
                        <span className="text-sm sm:text-base font-semibold text-black group-hover:text-[#1e40af] transition-colors truncate">
                          24/7 Dedicated Support
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!isServiceVoicePlaying('Call Support')) {
                            playServiceVoice('Call Support', true);
                          }
                          setIsSupportPageOpen(true);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#15803d] group-hover:bg-[#166534] hover:bg-[#166534] text-white font-bold text-xs shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>Call or Messages</span>
                        <span className="font-extrabold text-sm">→</span>
                      </button>
                    </div>
                  </div>

                  {/* 2. Check Steps Row right below Contact Support per user request */}
                  <div
                    onMouseEnter={() => prefetchServiceVoice('Check Steps', true)}
                    onPointerDown={() => prefetchServiceVoice('Check Steps', true)}
                    onClick={() => {
                      playServiceVoice('Check Steps', true);
                      setCheckStepsAutoPlay(true);
                      setIsCheckStepsOpen(true);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        playServiceVoice('Check Steps', true);
                        setCheckStepsAutoPlay(true);
                        setIsCheckStepsOpen(true);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }
                    }}
                    className="group w-full bg-white hover:bg-blue-50/40 active:bg-blue-100/50 border border-slate-200/90 hover:border-blue-300 rounded-xl px-4 py-3.5 shadow-2xs hover:shadow-xs transition-all duration-200 flex items-center justify-between cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e40af]"
                  >
                    <div className="flex items-center gap-3.5 min-w-0 pr-3">
                      <div className="shrink-0 w-10 h-10 rounded-lg bg-[#eff6ff] group-hover:bg-[#1e40af] text-[#1e40af] group-hover:text-white flex items-center justify-center transition-colors duration-200">
                        <ListChecks className="w-5 h-5" />
                      </div>

                      <div className="flex flex-col text-left truncate">
                        <span className="text-sm sm:text-base font-semibold text-black group-hover:text-[#1e40af] transition-colors truncate">
                          Check Steps
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          playServiceVoice('Check Steps', true);
                          setCheckStepsAutoPlay(true);
                          setIsCheckStepsOpen(true);
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#15803d] group-hover:bg-[#166534] hover:bg-[#166534] text-white font-bold text-xs shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <span>Check Steps</span>
                        <span className="font-extrabold text-sm">→</span>
                      </button>
                    </div>
                  </div>

                  {/* Below that: Green button labeled "Go" */}
                  <div className="flex justify-center pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (!isServiceVoicePlaying('Call Support')) {
                          playServiceVoice('Call Support', true);
                        }
                        setIsSupportPageOpen(true);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="w-full sm:w-auto min-w-[200px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#15803d] hover:bg-[#166534] active:bg-[#14532d] text-white font-bold text-sm shadow-sm transition-all cursor-pointer"
                    >
                      <span>Go</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                (() => {
                  const currentCat = SERVICE_CATEGORIES.find((c) => c.id === homeCategory);
                  if (!currentCat) return null;
                  const q = searchQuery.toLowerCase().trim();
                  const filteredServices = currentCat.services.filter(
                    (s) => !q || s.toLowerCase().includes(q)
                  );

                  return (
                    <div className="space-y-1 mb-8">
                      {filteredServices.length === 0 ? (
                        <div className="p-8 text-center text-slate-500 bg-white rounded-xl border border-slate-200">
                          No matching services found for &ldquo;{searchQuery}&rdquo;.
                        </div>
                      ) : (
                        filteredServices.map((serviceName) => {
                          const ServiceIcon = getServiceItemIcon(serviceName, currentCat.icon);
                          return (
                            <div
                              key={serviceName}
                              onMouseEnter={() => prefetchServiceVoice(serviceName)}
                              onPointerDown={() => prefetchServiceVoice(serviceName, true)}
                              onClick={() => {
                                playServiceVoice(serviceName, true);
                                setActiveService({ category: currentCat, title: serviceName });
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  playServiceVoice(serviceName, true);
                                  setActiveService({ category: currentCat, title: serviceName });
                                }
                              }}
                              className="group w-full bg-white hover:bg-blue-50/40 active:bg-blue-100/50 border border-slate-200/90 hover:border-blue-300 rounded-xl px-4 py-3.5 mb-2.5 shadow-2xs hover:shadow-xs transition-all duration-200 flex items-center justify-between cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e40af]"
                            >
                              <div className="flex items-center gap-3.5 min-w-0 pr-3">
                                <div className="shrink-0 w-10 h-10 rounded-lg bg-[#eff6ff] group-hover:bg-[#1e40af] text-[#1e40af] group-hover:text-white flex items-center justify-center transition-colors duration-200">
                                  <ServiceIcon className="w-5 h-5" />
                                </div>

                                <div className="flex flex-col text-left truncate">
                                  <span className="text-sm sm:text-base font-semibold text-black group-hover:text-[#1e40af] transition-colors truncate">
                                    {serviceName}
                                  </span>
                                  <span className="text-xs text-slate-400 font-normal truncate">
                                    {currentCat.title} · Fast Service Filing
                                  </span>
                                </div>
                              </div>

                              <div className="shrink-0 flex items-center">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    playServiceVoice(serviceName, true);
                                    setActiveService({ category: currentCat, title: serviceName });
                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                  }}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#15803d] group-hover:bg-[#166534] hover:bg-[#166534] text-white font-bold text-xs shadow-xs transition-all cursor-pointer"
                                >
                                  <span>{homeCategory === 'filings' ? 'File' : 'Apply'}</span>
                                  <span className="font-extrabold text-sm">→</span>
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  );
                })()
              )}

              {/* Category-Specific Highlight Banner */}
              <CategoryBanner category={homeCategory} />

              {/* Section with Divider line & "Terms & Policies" in center and black bullet links */}
              <PoliciesSection
                onSelectPolicy={(policy) => {
                  if (policy.id === 'check-steps') {
                    stopServiceVoice();
                    setCheckStepsAutoPlay(false);
                    setActiveWizardDoc(null);
                    setActivePolicyPage(null);
                    setIsCheckStepsOpen(true);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    return;
                  }
                  setActiveWizardDoc(null);
                  setIsCheckStepsOpen(false);
                  setActivePolicyPage(policy);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>
          )
        )}
        </Suspense>
      </main>

      {/* Floating Action Buttons: Direct Call & WhatsApp */}
      <FloatingActions
        isLoggedIn={!!profile.isLoggedIn}
        onOpenAuth={() => setIsAuthOpen(true)}
      />

      {/* 4 Bottom Navigation Bar: Home | Dashboard | Agreements | Menu */}
      <BottomNav
        activeTab={activeTab}
        onChangeTab={(tab) => {
          stopServiceVoice();
          setActiveWizardDoc(null);
          setActivePolicyPage(null);
          setActiveService(null);
          setIsSupportPageOpen(false);
          setIsCheckStepsOpen(false);
          setActiveTab(tab);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />

      {/* Profile Modal */}
      {isProfileOpen && (
        <ProfileModal
          profile={profile}
          onSaveProfile={(updated) => {
            setProfile(updated);
            try {
              localStorage.setItem('ctc_user_profile_v2', JSON.stringify(updated));
            } catch {}
            if (updated.gender !== profile.gender) {
              setStoredVoiceAiPersona(updated.gender === 'male' ? 'leo' : 'lumi');
            }
          }}
          onClose={() => setIsProfileOpen(false)}
        />
      )}

      {/* Settings Modal */}
      {isSettingsOpen && (
        <SettingsModal
          profile={profile}
          onClose={() => setIsSettingsOpen(false)}
          onOpenPolicies={() => {
            setActiveWizardDoc(null);
            setIsCheckStepsOpen(false);
            setActivePolicyPage(POLICIES_DATA[0]);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenCheckSteps={() => {
            stopServiceVoice();
            setCheckStepsAutoPlay(false);
            setActiveWizardDoc(null);
            setActivePolicyPage(null);
            setIsCheckStepsOpen(true);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenAuth={() => setIsAuthOpen(true)}
          onLogout={handleLogout}
        />
      )}

      {/* Auth Modal */}
      {isAuthOpen && (
        <AuthModal
          onClose={() => setIsAuthOpen(false)}
          onLoginSuccess={handleLoginSuccess}
        />
      )}

      {/* Animated AI Agent Welcome Popup (Lio / Lumi) after Login */}
      {isAgentWelcomeOpen && (
        <AgentWelcomeModal
          userName={profile.name}
          gender={profile.gender}
          onContinueSelf={() => {
            const nextProfile: UserProfile = { ...profile, assistantMode: 'self' };
            setProfile(nextProfile);
            try {
              localStorage.setItem('ctc_user_profile_v2', JSON.stringify(nextProfile));
            } catch {}
            setIsAgentWelcomeOpen(false);
          }}
          onContinueWithAgent={(selectedPersona) => {
            const nextProfile: UserProfile = { ...profile, assistantMode: 'assistant' };
            setProfile(nextProfile);
            try {
              localStorage.setItem('ctc_user_profile_v2', JSON.stringify(nextProfile));
            } catch {}
            setStoredVoiceAiPersona(selectedPersona);
            setIsAgentWelcomeOpen(false);
          }}
        />
      )}
    </div>
  );
}

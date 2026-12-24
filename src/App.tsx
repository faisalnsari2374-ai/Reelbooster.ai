import { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { AiToolsView } from './components/AiToolsView';
import { AuthScreen } from './components/AuthScreen';
import { HistoryView } from './components/HistoryView';
import { HomeDashboard } from './components/HomeDashboard';
import { PlansView } from './components/PlansView';
import { ProfileView } from './components/ProfileView';
import { SettingsView } from './components/SettingsView';
import { SplashScreen } from './components/SplashScreen';
import { ToastStack } from './components/Toast';
import { VideoAnalyzerView } from './components/VideoAnalyzerView';
import { getPlanById } from './data/catalog';
import type {
  AppPage,
  HistoryItem,
  PaymentRequest,
  PlanId,
  ToastMessage,
  ToolId,
  UserProfileState,
} from './types/reelboost';
import {
  exportUserDataAsJson,
  getActiveSessionUserId,
  loadHistory,
  loadPaymentRequests,
  loadUserProfile,
  makeId,
  saveHistory,
  savePaymentRequests,
  saveUserProfile,
  setActiveSessionUserId,
  startGuestSession,
  todayIsoDate,
  updateProfilePlan,
} from './utils/storage';

const PAGE_TITLES: Record<AppPage, string> = {
  home: 'Dashboard',
  tools: 'AI Creator Tools',
  video: 'Video Upload & AI Lab',
  history: 'Generation History',
  plans: 'Plans & Credits',
  profile: 'Creator Profile',
  settings: 'Settings',
};

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [profile, setProfile] = useState<UserProfileState | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequest[]>([]);
  const [activePage, setActivePage] = useState<AppPage>('home');
  const [selectedToolId, setSelectedToolId] = useState<ToolId | null>(null);
  const [pendingHistoryItem, setPendingHistoryItem] = useState<HistoryItem | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((text: string, variant: ToastMessage['variant'] = 'info') => {
    const id = makeId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text, variant }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Restore saved local session on boot
  useEffect(() => {
    const userId = getActiveSessionUserId();
    if (!userId) return;
    const savedProfile = loadUserProfile(userId);
    if (savedProfile) {
      setProfile(savedProfile);
      setHistory(loadHistory(savedProfile.id));
      setPaymentRequests(loadPaymentRequests(savedProfile.id));
    }
  }, []);

  const handleAuthenticated = useCallback((nextProfile: UserProfileState) => {
    setProfile(nextProfile);
    setHistory(loadHistory(nextProfile.id));
    setPaymentRequests(loadPaymentRequests(nextProfile.id));
    setActivePage('home');
    pushToast(`Welcome, ${nextProfile.name.split(' ')[0]}`, 'success');
  }, [pushToast]);

  const handleContinueGuest = useCallback(() => {
    const guest = startGuestSession();
    setProfile(guest);
    setHistory(loadHistory(guest.id));
    setPaymentRequests(loadPaymentRequests(guest.id));
    setActivePage('home');
    pushToast('Signed in as Guest creator', 'info');
  }, [pushToast]);

  const handleSignOut = useCallback(() => {
    setActiveSessionUserId(null);
    setProfile(null);
    setHistory([]);
    setPaymentRequests([]);
    setSelectedToolId(null);
    setActivePage('home');
    pushToast('Signed out from this device', 'info');
  }, [pushToast]);

  const handleUpdateProfile = useCallback((patch: Partial<UserProfileState>) => {
    setProfile((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...patch };
      saveUserProfile(updated);
      return updated;
    });
  }, []);

  const lastChargeRef = useRef(0);

  const handleConsumeQuota = useCallback(
    (creditCost: number, isVideo: boolean): boolean => {
      if (!profile) return false;
      const today = todayIsoDate();
      const base =
        profile.dailyResetDate === today
          ? profile
          : {
              ...profile,
              dailyUsed: 0,
              dailyVideoUsed: 0,
              rewardedAdsWatchedToday: 0,
              dailyResetDate: today,
            };
      const plan = getPlanById(base.planId);

      const withinVideoLimit = !isVideo || base.dailyVideoUsed < plan.videoAnalysesPerDay;
      const withinDailyLimit = base.dailyUsed < plan.dailyLimit;
      const needsBonusCredit = !withinDailyLimit || !withinVideoLimit;

      if (needsBonusCredit && base.credits < creditCost) {
        return false;
      }

      const charge = needsBonusCredit ? creditCost : 0;
      lastChargeRef.current = charge;

      const updated: UserProfileState = {
        ...base,
        credits: base.credits - charge,
        dailyUsed: base.dailyUsed + 1,
        dailyVideoUsed: base.dailyVideoUsed + (isVideo ? 1 : 0),
        totalGenerated: base.totalGenerated + 1,
      };
      setProfile(updated);
      saveUserProfile(updated);
      return true;
    },
    [profile]
  );

  const handleRefundQuota = useCallback((_creditCost: number, isVideo: boolean) => {
    const refunded = lastChargeRef.current;
    lastChargeRef.current = 0;
    setProfile((prev) => {
      if (!prev) return prev;
      const updated: UserProfileState = {
        ...prev,
        credits: prev.credits + refunded,
        dailyUsed: Math.max(0, prev.dailyUsed - 1),
        dailyVideoUsed: Math.max(0, prev.dailyVideoUsed - (isVideo ? 1 : 0)),
        totalGenerated: Math.max(0, prev.totalGenerated - 1),
      };
      saveUserProfile(updated);
      return updated;
    });
  }, []);

  const handleSaveHistory = useCallback((item: HistoryItem) => {
    setHistory((prev) => {
      const next = [item, ...prev.filter((h) => h.id !== item.id)];
      if (profile) saveHistory(profile.id, next);
      return next;
    });
  }, [profile]);

  const handleToggleBookmark = useCallback((id: string) => {
    setHistory((prev) => {
      const next = prev.map((h) => (h.id === id ? { ...h, bookmarked: !h.bookmarked } : h));
      if (profile) saveHistory(profile.id, next);
      return next;
    });
  }, [profile]);

  const handleDeleteHistoryItem = useCallback((id: string) => {
    setHistory((prev) => {
      const next = prev.filter((h) => h.id !== id);
      if (profile) saveHistory(profile.id, next);
      return next;
    });
    pushToast('Removed from history', 'info');
  }, [profile, pushToast]);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    if (profile) saveHistory(profile.id, []);
    pushToast('Generation history cleared', 'info');
  }, [profile, pushToast]);

  const handleOpenTool = useCallback((toolId: ToolId) => {
    if (toolId === 'video-analysis') {
      setActivePage('video');
      return;
    }
    setSelectedToolId(toolId);
    setActivePage('tools');
  }, []);

  const handleOpenHistoryItem = useCallback((item: HistoryItem) => {
    setPendingHistoryItem(item);
    if (item.kind === 'video') {
      setActivePage('video');
    } else {
      setSelectedToolId(item.toolId);
      setActivePage('tools');
    }
  }, []);

  const handleSelectPlan = useCallback((planId: PlanId, cycle: 'monthly' | 'annual') => {
    setProfile((prev) => {
      if (!prev) return prev;
      const updated = updateProfilePlan(prev, planId, cycle);
      return updated;
    });
    const plan = getPlanById(planId);
    pushToast(`Switched to ${plan.name} (preview mode)`, 'success');
  }, [pushToast]);

  const handleAddCredits = useCallback((amount: number, source: 'rewarded-ad' | 'pack-preview') => {
    setProfile((prev) => {
      if (!prev) return prev;
      const updated: UserProfileState = {
        ...prev,
        credits: prev.credits + amount,
        rewardedAdsWatchedToday:
          source === 'rewarded-ad' ? prev.rewardedAdsWatchedToday + 1 : prev.rewardedAdsWatchedToday,
      };
      saveUserProfile(updated);
      return updated;
    });
    pushToast(
      source === 'rewarded-ad'
        ? `Added +${amount} credits from rewarded ad`
        : `Added +${amount} preview credits`,
      'success'
    );
  }, [pushToast]);

  const handleSubmitPaymentRequest = useCallback((request: PaymentRequest) => {
    setPaymentRequests((prev) => {
      const next = [request, ...prev];
      if (profile) savePaymentRequests(profile.id, next);
      return next;
    });
    pushToast('Payment reference saved as pending verification', 'success');
  }, [profile, pushToast]);

  const handleDeletePaymentRequest = useCallback((id: string) => {
    setPaymentRequests((prev) => {
      const next = prev.filter((r) => r.id !== id);
      if (profile) savePaymentRequests(profile.id, next);
      return next;
    });
    pushToast('Payment submission removed', 'info');
  }, [profile, pushToast]);

  const handleExportData = useCallback(() => {
    if (!profile) return;
    exportUserDataAsJson(profile, history);
    pushToast('Backup JSON downloaded', 'success');
  }, [profile, history, pushToast]);

  const clearPendingHistory = useCallback(() => {
    setPendingHistoryItem(null);
  }, []);

  if (showSplash) {
    return <SplashScreen onFinish={() => setShowSplash(false)} />;
  }

  if (!profile) {
    return (
      <>
        <AuthScreen
          onAuthenticated={handleAuthenticated}
          onContinueGuest={handleContinueGuest}
        />
        <ToastStack toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <>
      <AppShell
        activePage={activePage}
        onNavigate={(page) => {
          setActivePage(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        profile={profile}
        pageTitle={PAGE_TITLES[activePage]}
      >
        {activePage === 'home' && (
          <HomeDashboard
            profile={profile}
            history={history}
            onNavigate={setActivePage}
            onOpenTool={handleOpenTool}
            onOpenHistoryItem={handleOpenHistoryItem}
          />
        )}

        {activePage === 'tools' && (
          <AiToolsView
            profile={profile}
            selectedToolId={selectedToolId}
            onSelectTool={setSelectedToolId}
            onOpenVideoLab={() => setActivePage('video')}
            onOpenPlans={() => setActivePage('plans')}
            onConsumeQuota={handleConsumeQuota}
            onRefundQuota={handleRefundQuota}
            onSaveHistory={handleSaveHistory}
            onToggleBookmark={handleToggleBookmark}
            onToast={pushToast}
            initialHistoryItem={pendingHistoryItem}
            onClearInitialHistory={clearPendingHistory}
          />
        )}

        {activePage === 'video' && (
          <VideoAnalyzerView
            profile={profile}
            onConsumeQuota={handleConsumeQuota}
            onRefundQuota={handleRefundQuota}
            onSaveHistory={handleSaveHistory}
            onOpenPlans={() => setActivePage('plans')}
            onToast={pushToast}
            initialHistoryItem={pendingHistoryItem}
            onClearInitialHistory={clearPendingHistory}
          />
        )}

        {activePage === 'history' && (
          <HistoryView
            history={history}
            onOpenItem={handleOpenHistoryItem}
            onToggleBookmark={handleToggleBookmark}
            onDeleteItem={handleDeleteHistoryItem}
            onExportJson={handleExportData}
            onStartCreating={() => setActivePage('tools')}
            onToast={pushToast}
          />
        )}

        {activePage === 'plans' && (
          <PlansView
            profile={profile}
            paymentRequests={paymentRequests}
            onSelectPlan={handleSelectPlan}
            onAddCredits={handleAddCredits}
            onSubmitPaymentRequest={handleSubmitPaymentRequest}
            onDeletePaymentRequest={handleDeletePaymentRequest}
            onToast={pushToast}
          />
        )}

        {activePage === 'profile' && (
          <ProfileView
            profile={profile}
            history={history}
            onUpdateProfile={handleUpdateProfile}
            onNavigate={setActivePage}
            onToast={pushToast}
          />
        )}

        {activePage === 'settings' && (
          <SettingsView
            profile={profile}
            historyCount={history.length}
            onUpdateProfile={handleUpdateProfile}
            onExportData={handleExportData}
            onClearHistory={handleClearHistory}
            onSignOut={handleSignOut}
            onToast={pushToast}
          />
        )}
      </AppShell>
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

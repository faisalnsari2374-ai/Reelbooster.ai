import { ASSETS, getPlanById } from '../data/catalog';
import type {
  HistoryItem,
  LocalUserRecord,
  PaymentRequest,
  PlanId,
  UserProfileState,
} from '../types/reelboost';

const KEYS = {
  users: 'reelboost.users.v1',
  sessionUserId: 'reelboost.session.userId.v1',
  profilePrefix: 'reelboost.profile.v1.',
  historyPrefix: 'reelboost.history.v1.',
  paymentsPrefix: 'reelboost.payments.v1.',
} as const;

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function makeId(prefix = 'rb'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Minimal deterministic fallback only if SubtleCrypto is unavailable
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function makeSalt(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(12);
    crypto.getRandomValues(arr);
    return Array.from(arr)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return Math.random().toString(36).slice(2, 14);
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function getStoredUsers(): LocalUserRecord[] {
  return readJson<LocalUserRecord[]>(KEYS.users, []);
}

export function getActiveSessionUserId(): string | null {
  try {
    return localStorage.getItem(KEYS.sessionUserId);
  } catch {
    return null;
  }
}

export function setActiveSessionUserId(userId: string | null): void {
  try {
    if (userId) {
      localStorage.setItem(KEYS.sessionUserId, userId);
    } else {
      localStorage.removeItem(KEYS.sessionUserId);
    }
  } catch {
    // Ignore storage restriction
  }
}

export function buildDefaultProfile(user: {
  id: string;
  name: string;
  email: string;
  handle?: string;
  niche?: string;
  isGuest?: boolean;
}): UserProfileState {
  const freePlan = getPlanById('free');
  const slugHandle = user.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 18);
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    handle: user.handle || `@${slugHandle || 'creator'}`,
    niche: user.niche || 'Reels & Short-Form Video',
    avatarUrl: ASSETS.avatar,
    isGuest: Boolean(user.isGuest),
    planId: 'free',
    billingCycle: 'monthly',
    credits: freePlan.monthlyCredits,
    dailyUsed: 0,
    dailyVideoUsed: 0,
    dailyResetDate: todayIsoDate(),
    totalGenerated: 0,
    rewardedAdsWatchedToday: 0,
    defaultLanguage: 'bilingual',
    defaultTone: 'Engaging & Authentic',
    autoSaveHistory: true,
    hapticsEnabled: true,
    adBannerPreview: true,
  };
}

export function loadUserProfile(userId: string): UserProfileState | null {
  const profile = readJson<UserProfileState | null>(`${KEYS.profilePrefix}${userId}`, null);
  if (!profile) return null;

  // Automatic daily quota reset on new calendar day
  const today = todayIsoDate();
  if (profile.dailyResetDate !== today) {
    const resetProfile: UserProfileState = {
      ...profile,
      dailyUsed: 0,
      dailyVideoUsed: 0,
      rewardedAdsWatchedToday: 0,
      dailyResetDate: today,
    };
    saveUserProfile(resetProfile);
    return resetProfile;
  }
  return profile;
}

export function saveUserProfile(profile: UserProfileState): void {
  writeJson(`${KEYS.profilePrefix}${profile.id}`, profile);
}

export function loadHistory(userId: string): HistoryItem[] {
  return readJson<HistoryItem[]>(`${KEYS.historyPrefix}${userId}`, []);
}

export function saveHistory(userId: string, items: HistoryItem[]): void {
  // Keep latest 150 items so localStorage remains snappy
  writeJson(`${KEYS.historyPrefix}${userId}`, items.slice(0, 150));
}

export function loadPaymentRequests(userId: string): PaymentRequest[] {
  return readJson<PaymentRequest[]>(`${KEYS.paymentsPrefix}${userId}`, []);
}

export function savePaymentRequests(userId: string, items: PaymentRequest[]): void {
  writeJson(`${KEYS.paymentsPrefix}${userId}`, items.slice(0, 50));
}

export async function registerLocalAccount(input: {
  name: string;
  email: string;
  password: string;
  niche?: string;
}): Promise<{ profile?: UserProfileState; error?: string }> {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (name.length < 2) {
    return { error: 'Please enter your display name (at least 2 characters).' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: 'Please enter a valid email address.' };
  }
  if (password.length < 6) {
    return { error: 'Password must be at least 6 characters.' };
  }

  const users = getStoredUsers();
  if (users.some((u) => u.email === email)) {
    return { error: 'An account with this email already exists on this device. Please sign in.' };
  }

  const salt = makeSalt();
  const passwordHash = await sha256Hex(`${salt}:${password}`);
  const id = makeId('usr');
  const record: LocalUserRecord = {
    id,
    name,
    email,
    passwordHash,
    salt,
    handle: `@${name.toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 18) || 'creator'}`,
    niche: input.niche?.trim() || 'Reels & Short-Form Video',
    createdAt: new Date().toISOString(),
  };

  writeJson(KEYS.users, [...users, record]);
  const profile = buildDefaultProfile(record);
  saveUserProfile(profile);
  setActiveSessionUserId(id);
  return { profile };
}

export async function signInLocalAccount(input: {
  email: string;
  password: string;
}): Promise<{ profile?: UserProfileState; error?: string }> {
  const email = input.email.trim().toLowerCase();
  const password = input.password;
  const users = getStoredUsers();
  const found = users.find((u) => u.email === email);
  if (!found) {
    return { error: 'No local account found for that email. Create an account or continue as guest.' };
  }

  const candidateHash = await sha256Hex(`${found.salt}:${password}`);
  if (candidateHash !== found.passwordHash) {
    return { error: 'Incorrect password. Please try again.' };
  }

  setActiveSessionUserId(found.id);
  const existing = loadUserProfile(found.id) ?? buildDefaultProfile(found);
  saveUserProfile(existing);
  return { profile: existing };
}

export function startGuestSession(): UserProfileState {
  const guestId = 'guest_local';
  setActiveSessionUserId(guestId);
  const existing = loadUserProfile(guestId);
  if (existing) return existing;

  const profile = buildDefaultProfile({
    id: guestId,
    name: 'Creator Guest',
    email: 'guest@local.device',
    handle: '@reelboostcreator',
    niche: 'Reels & Gaming Shorts',
    isGuest: true,
  });
  saveUserProfile(profile);
  return profile;
}

export function updateProfilePlan(
  profile: UserProfileState,
  planId: PlanId,
  billingCycle: 'monthly' | 'annual'
): UserProfileState {
  const plan = getPlanById(planId);
  const nextCredits =
    profile.planId !== planId ? Math.max(profile.credits, plan.monthlyCredits) : profile.credits;
  const updated: UserProfileState = {
    ...profile,
    planId,
    billingCycle,
    credits: nextCredits,
  };
  saveUserProfile(updated);
  return updated;
}

export function exportUserDataAsJson(profile: UserProfileState, history: HistoryItem[]): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'ReelBoost AI',
    profile: {
      name: profile.name,
      handle: profile.handle,
      niche: profile.niche,
      planId: profile.planId,
      credits: profile.credits,
      totalGenerated: profile.totalGenerated,
      defaultLanguage: profile.defaultLanguage,
      defaultTone: profile.defaultTone,
    },
    history,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `reelboost-ai-backup-${todayIsoDate()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

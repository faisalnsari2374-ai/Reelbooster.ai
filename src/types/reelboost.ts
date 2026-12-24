export type AppPage =
  | 'home'
  | 'tools'
  | 'video'
  | 'history'
  | 'plans'
  | 'profile'
  | 'settings';

export type ToolId =
  | 'instagram-caption'
  | 'facebook-reel'
  | 'bilingual-caption'
  | 'hashtag-generator'
  | 'viral-script'
  | 'content-ideas'
  | 'cover-text'
  | 'video-analysis'
  | 'youtube-metadata'
  | 'bgmi-gaming';

export type ToolCategory = 'all' | 'social' | 'scripts' | 'gaming-yt' | 'video';

export type LanguageCode = 'en' | 'hi' | 'hinglish' | 'bilingual';

export type PlanId = 'free' | 'creator-pro' | 'studio-max';

export interface ToolDefinition {
  id: ToolId;
  name: string;
  shortName: string;
  description: string;
  category: Exclude<ToolCategory, 'all'>;
  platformHint: string;
  creditCost: number;
  iconName:
    | 'instagram'
    | 'facebook'
    | 'languages'
    | 'hash'
    | 'scroll'
    | 'lightbulb'
    | 'type'
    | 'video'
    | 'youtube'
    | 'gamepad';
  placeholder: string;
  quickPrompts: string[];
  accentClass: string;
  isVideoTool?: boolean;
  defaultDuration?: string;
}

export interface GeneratedItem {
  label: string;
  body: string;
  note?: string;
}

export interface ToolOutput {
  headline: string;
  summary: string;
  items: GeneratedItem[];
  hashtags: string[];
  ctaSuggestions: string[];
  proTip: string;
}

export interface VideoAnalysisOutput {
  summary: string;
  openingFeedback: string;
  hookStrength: 'Strong' | 'Average' | 'Needs Work';
  pacingNotes: string;
  visualSuggestions: string[];
  suggestedTitles: string[];
  englishCaption: string;
  hindiCaption: string;
  coverTextIdeas: string[];
  hashtags: string[];
  retentionTips: string[];
  bestPlatforms: string[];
}

export interface HistoryItem {
  id: string;
  toolId: ToolId;
  toolName: string;
  prompt: string;
  language: LanguageCode;
  tone: string;
  platform: string;
  createdAt: string;
  bookmarked: boolean;
  kind: 'text' | 'video';
  output?: ToolOutput;
  videoAnalysis?: VideoAnalysisOutput;
  videoMeta?: {
    fileName: string;
    sizeBytes: number;
    durationSec?: number;
  };
}

export interface SubscriptionPlan {
  id: PlanId;
  name: string;
  tagline: string;
  monthlyPriceInr: number;
  annualPriceInr: number;
  monthlyPriceUsd: number;
  dailyLimit: number;
  monthlyCredits: number;
  videoAnalysesPerDay: number;
  adsEnabled: boolean;
  features: string[];
  recommended?: boolean;
}

export interface CreditPack {
  id: string;
  credits: number;
  priceInr: number;
  priceUsd: number;
  label: string;
}

export interface AdMobPlacement {
  id: string;
  format: 'Rewarded Video' | 'Banner' | 'Interstitial';
  placementName: string;
  unitIdPlaceholder: string;
  trigger: string;
  rewardText?: string;
}

export interface PaymentRequest {
  id: string;
  itemType: 'plan' | 'credits';
  itemId: string;
  itemName: string;
  amountInr: number;
  billingCycle?: 'monthly' | 'annual';
  creditsAwarded?: number;
  utrNumber: string;
  payerUpiId?: string;
  method: 'qr' | 'upi-id';
  status: 'pending-verification';
  createdAt: string;
}

export interface LocalUserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  handle: string;
  niche: string;
  createdAt: string;
  isGuest?: boolean;
}

export interface UserProfileState {
  id: string;
  name: string;
  email: string;
  handle: string;
  niche: string;
  avatarUrl: string;
  isGuest: boolean;
  planId: PlanId;
  billingCycle: 'monthly' | 'annual';
  credits: number;
  dailyUsed: number;
  dailyVideoUsed: number;
  dailyResetDate: string; // YYYY-MM-DD
  totalGenerated: number;
  rewardedAdsWatchedToday: number;
  defaultLanguage: LanguageCode;
  defaultTone: string;
  autoSaveHistory: boolean;
  hapticsEnabled: boolean;
  adBannerPreview: boolean;
}

export interface GenerationRequestPayload {
  toolId: Exclude<ToolId, 'video-analysis'>;
  topic: string;
  tone: string;
  language: LanguageCode;
  platform: string;
  audience: string;
  duration: string;
  count: number;
  extra: string;
  gameMode: string;
  gameMap: string;
  weapon: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  variant: 'success' | 'error' | 'info';
}

declare global {
  interface Window {
    ReelBoostAdBridge?: {
      showRewardedAd?: (placementId: string) => Promise<{ rewarded: boolean; amount?: number }>;
      showInterstitial?: (placementId: string) => Promise<void>;
      setBannerVisible?: (visible: boolean, placementId: string) => void;
    };
  }
}

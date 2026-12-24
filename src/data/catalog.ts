import type {
  AdMobPlacement,
  CreditPack,
  LanguageCode,
  SubscriptionPlan,
  ToolDefinition,
} from '../types/reelboost';

export const ASSETS = {
  heroStudio: '/src/assets/images/hero_creator_studio_1798064818920.jpg',
  videoLab: '/src/assets/images/video_analysis_thumb_1798064819971.jpg',
  bgmiBanner: '/src/assets/images/bgmi_gaming_banner_1798064819848.jpg',
  avatar: '/src/assets/images/creator_avatar_1798064818789.jpg',
  upiQr: '/assets/aistudio/GooglePay_QR_2cbfc85e.png',
} as const;

export const UPI_PAYMENT_CONFIG = {
  payeeName: 'Faisal Ansari',
  upiId: 'faisalnsari2374@okicici',
  qrImagePath: ASSETS.upiQr,
  notePrefix: 'ReelBoost AI',
} as const;

export const LANGUAGE_OPTIONS: Array<{ value: LanguageCode; label: string; short: string }> = [
  { value: 'en', label: 'English', short: 'EN' },
  { value: 'hi', label: 'Hindi (हिंदी)', short: 'HI' },
  { value: 'hinglish', label: 'Hinglish', short: 'HI-EN' },
  { value: 'bilingual', label: 'Hindi + English', short: 'Both' },
];

export const TONE_OPTIONS = [
  'Engaging & Authentic',
  'Viral & High-Energy',
  'Bold & Punchy',
  'Funny & Relatable',
  'Storytelling & Emotional',
  'Clean & Educational',
  'Hype Gaming & Competitive',
];

export const PLATFORM_OPTIONS = [
  'Instagram Reels',
  'Facebook Reels',
  'YouTube Shorts',
  'YouTube Long-Form',
  'Multi-Platform',
];

export const BGMI_MODES = [
  'Classic Squad Rank Push',
  '1v4 Clutch Montage',
  'TDM / Arena Warehouse',
  'Sensitivity & Controls Guide',
  'Drop Location Rush',
  'Funny Squad Moments',
];

export const BGMI_MAPS = ['Erangel', 'Livik', 'Miramar', 'Sanhok', 'Vikendi', 'Warehouse TDM'];

export const TOOL_CATALOG: ToolDefinition[] = [
  {
    id: 'instagram-caption',
    name: 'AI Instagram Caption Generator',
    shortName: 'IG Captions',
    description: 'Scroll-stopping hooks, clean line breaks, tasteful emojis, and save-worthy CTAs.',
    category: 'social',
    platformHint: 'Instagram Reels',
    creditCost: 1,
    iconName: 'instagram',
    placeholder: 'e.g. Morning gym transformation vlog showing consistency over 90 days',
    quickPrompts: [
      '90-day fitness transformation reel shot at 5 AM',
      'Solo street food evening walk in Delhi under ₹200',
      'Minimalist desk setup upgrade for creators',
    ],
    accentClass: 'from-fuchsia-500/20 to-violet-600/20 text-fuchsia-300',
  },
  {
    id: 'facebook-reel',
    name: 'Facebook Reel Title & Description',
    shortName: 'FB Reels',
    description: 'Curiosity-first titles and relatable storytelling descriptions tailored for Facebook shares.',
    category: 'social',
    platformHint: 'Facebook Reels',
    creditCost: 1,
    iconName: 'facebook',
    placeholder: 'e.g. Unexpected act of kindness while delivering food in heavy rain',
    quickPrompts: [
      'Heartwarming roadside chai stall story during monsoon',
      '3 smartphone camera tricks that look like a DSLR',
      'Quick 10-minute high protein breakfast recipe',
    ],
    accentClass: 'from-blue-500/20 to-indigo-600/20 text-blue-300',
  },
  {
    id: 'bilingual-caption',
    name: 'Hindi & English Caption Generator',
    shortName: 'Hindi + EN',
    description: 'Natural paired English and Devanagari Hindi captions built for Indian creator feeds.',
    category: 'social',
    platformHint: 'Instagram & Facebook',
    creditCost: 1,
    iconName: 'languages',
    placeholder: 'e.g. Late night bike ride motivation about chasing your dreams quietly',
    quickPrompts: [
      'Hustling silently while building your first online business',
      'Festival family dinner reel filled with laughter',
      'Travel montage from Manali snowfall sunrise',
    ],
    accentClass: 'from-violet-500/20 to-indigo-600/20 text-violet-300',
  },
  {
    id: 'hashtag-generator',
    name: 'AI Hashtag Generator',
    shortName: 'Hashtags',
    description: 'Balanced broad, niche, trending, and low-competition hashtag sets ready to copy.',
    category: 'social',
    platformHint: 'IG · FB · YT Shorts',
    creditCost: 1,
    iconName: 'hash',
    placeholder: 'e.g. Budget Android phone photography tips for beginners in India',
    quickPrompts: [
      'Budget skincare routine for oily skin',
      'Streetwear fashion transitions in Mumbai',
      'BGMI sniper headshot montage',
    ],
    accentClass: 'from-cyan-500/20 to-blue-600/20 text-cyan-300',
  },
  {
    id: 'viral-script',
    name: 'Short Viral Video Script Generator',
    shortName: 'Viral Scripts',
    description: 'Scene-by-scene 15s–60s scripts with 3-second hooks, visual cues, and loop endings.',
    category: 'scripts',
    platformHint: 'Reels & Shorts',
    creditCost: 1,
    iconName: 'scroll',
    placeholder: 'e.g. Explain 3 editing mistakes killing your Reel watch time in under 35 seconds',
    quickPrompts: [
      '3 editing mistakes killing watch time in 30 seconds',
      'Day in the life of a college freelancer earning online',
      'Stop using default phone lighting — try this 2-lamp setup',
    ],
    accentClass: 'from-indigo-500/20 to-violet-600/20 text-indigo-300',
    defaultDuration: '30–45 seconds',
  },
  {
    id: 'content-ideas',
    name: 'AI Content Ideas Generator',
    shortName: 'Content Ideas',
    description: 'Shootable, original reel concepts complete with hooks, formats, and retention angles.',
    category: 'scripts',
    platformHint: 'Any Niche',
    creditCost: 1,
    iconName: 'lightbulb',
    placeholder: 'e.g. Tech review creator focusing on under ₹15,000 gadgets and real tests',
    quickPrompts: [
      'Personal finance tips for young Indian professionals',
      'Home workout creator with zero equipment',
      'Mobile video editing tutorials using CapCut & VN',
    ],
    accentClass: 'from-amber-500/20 to-violet-600/20 text-amber-300',
  },
  {
    id: 'cover-text',
    name: 'Reel Cover Text Generator',
    shortName: 'Cover Text',
    description: 'Ultra-short 2–6 word thumbnail headlines designed to stand out on a 3-column grid.',
    category: 'scripts',
    platformHint: 'Covers & Thumbnails',
    creditCost: 1,
    iconName: 'type',
    placeholder: 'e.g. How I went from 500 views to 100K on Instagram Reels in 30 days',
    quickPrompts: [
      'Zero budget lighting hack for crisp Reels',
      'Hidden Android setting that doubles battery life',
      'Mistakes I made during my first brand deal',
    ],
    accentClass: 'from-purple-500/20 to-blue-600/20 text-purple-300',
  },
  {
    id: 'video-analysis',
    name: 'Video Upload & AI Analysis',
    shortName: 'Video Lab',
    description: 'Upload a clip for multimodal hook review, pacing feedback, titles, captions, and tags.',
    category: 'video',
    platformHint: 'MP4 · WebM · MOV',
    creditCost: 2,
    iconName: 'video',
    placeholder: 'Upload a short clip under 12 MB for real frame-by-frame Gemini analysis.',
    quickPrompts: [],
    accentClass: 'from-violet-600/25 to-blue-600/25 text-violet-200',
    isVideoTool: true,
  },
  {
    id: 'youtube-metadata',
    name: 'YouTube Title, Description & Tags',
    shortName: 'YouTube SEO',
    description: 'High-CTR titles, structured SEO descriptions, comma-separated Studio tags, and pinned comment.',
    category: 'gaming-yt',
    platformHint: 'YouTube & Shorts',
    creditCost: 1,
    iconName: 'youtube',
    placeholder: 'e.g. Best budget wireless earbuds under ₹2000 full 7-day battery & mic test',
    quickPrompts: [
      'Top 5 AI apps for Android creators in 2026',
      'How to color grade smartphone footage step by step',
      'Full vlog: 48 hours exploring Jaipur on a budget',
    ],
    accentClass: 'from-rose-500/20 to-indigo-600/20 text-rose-300',
    defaultDuration: '8–12 min video',
  },
  {
    id: 'bgmi-gaming',
    name: 'BGMI Gaming Content Generator',
    shortName: 'BGMI Studio',
    description: 'Clutch titles, squad captions, cover text, edit cues, and esports hashtag packs for BGMI.',
    category: 'gaming-yt',
    platformHint: 'BGMI Reels & Shorts',
    creditCost: 1,
    iconName: 'gamepad',
    placeholder: 'e.g. Insane 1v4 last zone clutch in Pochinki with M416 + shotgun at 10 HP',
    quickPrompts: [
      'Last zone 1v4 clutch in Pochinki at 10 HP with M416',
      'Best zero-recoil 4-finger gyroscope sensitivity settings',
      'Hilarious squad betrayal moment during Erangel bridge camp',
    ],
    accentClass: 'from-indigo-500/25 to-cyan-500/20 text-indigo-300',
  },
];

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'free',
    name: 'Free Starter',
    tagline: 'Daily essentials for emerging creators',
    monthlyPriceInr: 0,
    annualPriceInr: 0,
    monthlyPriceUsd: 0,
    dailyLimit: 3,
    monthlyCredits: 10,
    videoAnalysesPerDay: 1,
    adsEnabled: true,
    features: [
      '3 daily AI generations across all text tools',
      '1 video clip analysis per day',
      'Hindi, English & Hinglish outputs',
      'Earn +2 bonus credits via Rewarded Ad slots',
      'Local generation history & JSON export',
    ],
  },
  {
    id: 'creator-pro',
    name: 'Creator Pro',
    tagline: 'For active Reels, Shorts & BGMI creators',
    monthlyPriceInr: 299,
    annualPriceInr: 249,
    monthlyPriceUsd: 4,
    dailyLimit: 40,
    monthlyCredits: 250,
    videoAnalysesPerDay: 10,
    adsEnabled: false,
    recommended: true,
    features: [
      '40 daily AI generations with instant reset',
      '10 video clip analyses per day',
      '250 bonus creator credits included',
      'Ad-free studio workspace',
      'Full YouTube SEO & BGMI packs unlocked',
    ],
  },
  {
    id: 'studio-max',
    name: 'Studio Max',
    tagline: 'For agencies, editors & high-output teams',
    monthlyPriceInr: 699,
    annualPriceInr: 579,
    monthlyPriceUsd: 9,
    dailyLimit: 120,
    monthlyCredits: 800,
    videoAnalysesPerDay: 30,
    adsEnabled: false,
    features: [
      '120 daily AI generations for bulk calendars',
      '30 video clip analyses per day',
      '800 bonus creator credits included',
      'Ad-free workspace with priority presets',
      'Bulk history backup & export tools',
    ],
  },
];

export const CREDIT_PACKS: CreditPack[] = [
  { id: 'pack-50', credits: 50, priceInr: 99, priceUsd: 1.5, label: 'Starter Refill' },
  { id: 'pack-150', credits: 150, priceInr: 249, priceUsd: 3.5, label: 'Creator Bundle' },
  { id: 'pack-500', credits: 500, priceInr: 649, priceUsd: 8.5, label: 'Studio Reserve' },
];

export const ADMOB_PLACEMENTS: AdMobPlacement[] = [
  {
    id: 'rewarded-credits',
    format: 'Rewarded Video',
    placementName: 'Extra Credits Reward',
    unitIdPlaceholder: 'ca-app-pub-XXXXXXXXXXXXXXXX/REWARDED_ID',
    trigger: 'User taps "Watch Ad (+2 Credits)" on Plans or quota prompt',
    rewardText: '+2 bonus credits (max 5/day)',
  },
  {
    id: 'banner-dashboard',
    format: 'Banner',
    placementName: 'Free Plan Footer Banner',
    unitIdPlaceholder: 'ca-app-pub-XXXXXXXXXXXXXXXX/BANNER_ID',
    trigger: 'Shown only to Free plan users on Home & Tools views',
  },
  {
    id: 'interstitial-milestone',
    format: 'Interstitial',
    placementName: 'Export / Every 5th Generation',
    unitIdPlaceholder: 'ca-app-pub-XXXXXXXXXXXXXXXX/INTERSTITIAL_ID',
    trigger: 'Capped cooldown for Free plan users after generation saves',
  },
];

export function getPlanById(planId: string): SubscriptionPlan {
  return SUBSCRIPTION_PLANS.find((p) => p.id === planId) ?? SUBSCRIPTION_PLANS[0];
}

export function getToolById(toolId: string): ToolDefinition {
  return TOOL_CATALOG.find((t) => t.id === toolId) ?? TOOL_CATALOG[0];
}

import {
  EXPERIENCE_LEVELS,
  EXPLANATION_STYLES,
  type ExperienceLevel,
  type ExplanationStyle,
  type TechCategory,
  type UserPreferences,
} from '../types/techpulse';

export const ALLOWED_USER_PROFILE_KEYS = [
  'uid',
  'displayName',
  'email',
  'experienceLevel',
  'explanationStyle',
  'interests',
  'theme',
  'notificationFrequency',
  'briefingsCompleted',
  'articlesRead',
  'modulesCompleted',
  'createdAt',
  'updatedAt',
] as const;

export const ALLOWED_PUBLIC_PROFILE_KEYS = [
  'uid',
  'displayName',
  'handle',
  'bio',
  'avatarHint',
  'bannerPresetId',
  'isDiscoverable',
  'createdAt',
  'updatedAt',
] as const;

export interface ComplianceCheckResult {
  status: 'ok' | 'patch' | 'recreate';
  patchFields?: Record<string, unknown>;
}

export function sanitizeFirestoreId(raw: string, fallback = 'item'): string {
  const normalized = (raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 128);
  if (normalized.length >= 1) return normalized;

  const cleanFallback = (fallback || 'item')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 128);
  return cleanFallback.length >= 1 ? cleanFallback : 'item';
}

export function isFirestoreTimestampLike(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as { toDate?: unknown; seconds?: unknown };
  return typeof candidate.toDate === 'function' || typeof candidate.seconds === 'number';
}

function isValidNonNegInt(value: unknown, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max;
}

export function inspectUserDocCompliance(
  data: Record<string, unknown> | undefined,
  uid: string,
  defaults: {
    displayName: string;
    preferences: UserPreferences;
    briefingsCompleted: number;
    articlesRead: number;
    modulesCompleted: number;
  }
): ComplianceCheckResult {
  if (!data || typeof data !== 'object') {
    return { status: 'recreate' };
  }
  if (data.uid !== uid || !isFirestoreTimestampLike(data.createdAt)) {
    return { status: 'recreate' };
  }

  const allowedSet = new Set<string>(ALLOWED_USER_PROFILE_KEYS);
  for (const key of Object.keys(data)) {
    if (!allowedSet.has(key)) {
      return { status: 'recreate' };
    }
  }

  const patchFields: Record<string, unknown> = {};

  if (
    typeof data.displayName !== 'string' ||
    data.displayName.trim().length < 1 ||
    data.displayName.length > 80
  ) {
    patchFields.displayName = defaults.displayName.trim().slice(0, 80) || 'Tech+ Reader';
  }

  if (data.email !== undefined && (typeof data.email !== 'string' || data.email.length > 160)) {
    patchFields.email = typeof data.email === 'string' ? data.email.slice(0, 160) : '';
  }

  if (!EXPERIENCE_LEVELS.includes(data.experienceLevel as ExperienceLevel)) {
    patchFields.experienceLevel = defaults.preferences.experienceLevel;
  }

  if (!EXPLANATION_STYLES.includes(data.explanationStyle as ExplanationStyle)) {
    patchFields.explanationStyle = defaults.preferences.explanationStyle;
  }

  const validInterests =
    Array.isArray(data.interests) &&
    data.interests.length <= 18 &&
    (data.interests.length === 0 ||
      (typeof data.interests[0] === 'string' && data.interests[0].length <= 60));
  if (!validInterests) {
    patchFields.interests = defaults.preferences.interests.slice(0, 18);
  }

  if (data.theme !== 'dark' && data.theme !== 'light' && data.theme !== 'system') {
    patchFields.theme = defaults.preferences.theme;
  }

  if (
    data.notificationFrequency !== 'daily' &&
    data.notificationFrequency !== 'important_only' &&
    data.notificationFrequency !== 'paused'
  ) {
    patchFields.notificationFrequency = defaults.preferences.notificationFrequency;
  }

  if (!isValidNonNegInt(data.briefingsCompleted, 100000)) {
    patchFields.briefingsCompleted = Math.max(0, Math.min(100000, Math.round(defaults.briefingsCompleted)));
  }

  if (!isValidNonNegInt(data.articlesRead, 1000000)) {
    patchFields.articlesRead = Math.max(0, Math.min(1000000, Math.round(defaults.articlesRead)));
  }

  if (!isValidNonNegInt(data.modulesCompleted, 100000)) {
    patchFields.modulesCompleted = Math.max(0, Math.min(100000, Math.round(defaults.modulesCompleted)));
  }

  if (!isFirestoreTimestampLike(data.updatedAt) || Object.keys(patchFields).length > 0) {
    return { status: 'patch', patchFields };
  }

  return { status: 'ok' };
}

export function inspectPublicProfileCompliance(
  data: Record<string, unknown> | undefined,
  uid: string,
  defaults: {
    displayName: string;
    handle: string;
    bio: string;
    bannerPresetId: string;
  }
): ComplianceCheckResult {
  if (!data || typeof data !== 'object') {
    return { status: 'recreate' };
  }
  if (data.uid !== uid || !isFirestoreTimestampLike(data.createdAt)) {
    return { status: 'recreate' };
  }

  const allowedSet = new Set<string>(ALLOWED_PUBLIC_PROFILE_KEYS);
  for (const key of Object.keys(data)) {
    if (!allowedSet.has(key)) {
      return { status: 'recreate' };
    }
  }

  const patchFields: Record<string, unknown> = {};

  if (
    typeof data.displayName !== 'string' ||
    data.displayName.trim().length < 1 ||
    data.displayName.length > 80
  ) {
    patchFields.displayName = defaults.displayName.trim().slice(0, 80) || 'Tech+ Reader';
  }

  if (
    typeof data.handle !== 'string' ||
    data.handle.length < 2 ||
    data.handle.length > 32 ||
    !/^@[a-z0-9_]+$/.test(data.handle)
  ) {
    patchFields.handle = defaults.handle;
  }

  if (typeof data.bio !== 'string' || data.bio.length > 160) {
    patchFields.bio = defaults.bio.slice(0, 160);
  }

  if (
    data.avatarHint !== undefined &&
    (typeof data.avatarHint !== 'string' || data.avatarHint.length > 300)
  ) {
    patchFields.avatarHint = typeof data.avatarHint === 'string' ? data.avatarHint.slice(0, 300) : '';
  }

  if (
    typeof data.bannerPresetId !== 'string' ||
    data.bannerPresetId.length < 1 ||
    data.bannerPresetId.length > 40
  ) {
    patchFields.bannerPresetId = defaults.bannerPresetId.slice(0, 40) || 'txp-horizon';
  }

  if (typeof data.isDiscoverable !== 'boolean') {
    patchFields.isDiscoverable = true;
  }

  if (!isFirestoreTimestampLike(data.updatedAt) || Object.keys(patchFields).length > 0) {
    return { status: 'patch', patchFields };
  }

  return { status: 'ok' };
}

export function extractReadingHistoryEntityId(
  storedItemId: string,
  itemType: 'article' | 'briefing' | 'module'
): string {
  const prefix = `${itemType}-`;
  return storedItemId.startsWith(prefix) ? storedItemId.slice(prefix.length) : storedItemId;
}

export function formatFirebaseAuthError(error: unknown, hostname?: string): string {
  const rawCode =
    error && typeof error === 'object' && 'code' in error && typeof (error as { code?: unknown }).code === 'string'
      ? (error as { code: string }).code
      : '';
  const rawMessage = error instanceof Error ? error.message : String(error || '');
  const codeMatch = rawMessage.match(/auth\/[a-z0-9-]+/i);
  const code = (rawCode || codeMatch?.[0] || '').toLowerCase();
  const host = hostname || 'this domain';

  switch (code) {
    case 'auth/unauthorized-domain':
      return `Sign-in is not authorized for ${host}. Add "${host}" under Firebase Console -> Authentication -> Settings -> Authorized domains.`;
    case 'auth/popup-blocked':
      return 'Google sign-in popup was blocked by your browser. Allow popups for this site and try again.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Google sign-in was closed before completing. Click Sign in with Google to try again.';
    case 'auth/network-request-failed':
      return 'Network error while reaching Google Sign-In. Check your connection and try again.';
    case 'auth/operation-not-allowed':
      return 'Google Sign-In is disabled in Firebase Authentication for this project.';
    case 'auth/user-disabled':
      return 'This Google account has been disabled in Firebase Authentication.';
    default:
      return rawMessage || 'Google sign-in failed. Please try again.';
  }
}

export function sanitizeTechInterests(interests: unknown, fallback: TechCategory[]): TechCategory[] {
  if (!Array.isArray(interests)) return fallback.slice(0, 18);
  const filtered = interests
    .filter((item): item is TechCategory => typeof item === 'string' && item.trim().length > 0 && item.length <= 60)
    .slice(0, 18);
  return filtered;
}

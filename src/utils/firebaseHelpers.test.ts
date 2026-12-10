import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractReadingHistoryEntityId,
  formatFirebaseAuthError,
  inspectPublicProfileCompliance,
  inspectUserDocCompliance,
  sanitizeFirestoreId,
} from './firebaseHelpers';
import type { UserPreferences } from '../types/techpulse';

const SAMPLE_PREFS: UserPreferences = {
  displayName: 'Varun Tech',
  interests: ['Artificial Intelligence', 'Open Source'],
  experienceLevel: 'Intermediate',
  explanationStyle: 'Balanced technical explanations',
  theme: 'dark',
  notificationFrequency: 'daily',
  onboardingCompleted: true,
  interestsCompleted: true,
  readingSpeedWpm: 200,
  language: 'English',
  bannerPresetId: 'txp-horizon',
  bio: 'Engineering news and AI systems.',
};

const FAKE_TS = { toDate: () => new Date('2026-12-09T12:00:00Z'), seconds: 1765281600 };

test('sanitizeFirestoreId ensures Firestore rules isValidId pattern', () => {
  assert.equal(sanitizeFirestoreId('yt:video/abc.123'), 'yt-video-abc-123');
  assert.equal(sanitizeFirestoreId('   '), 'item');
  assert.equal(sanitizeFirestoreId('///', 'story-mcp-agent-interop'), 'story-mcp-agent-interop');
  assert.match(sanitizeFirestoreId('https://news.ycombinator.com/item?id=42'), /^[a-zA-Z0-9_-]{1,128}$/);
});

test('inspectUserDocCompliance detects compliant, patchable, and legacy-recreate user docs', () => {
  const validDoc = {
    uid: 'uid123',
    displayName: 'Varun',
    email: 'varun@example.com',
    experienceLevel: 'Intermediate',
    explanationStyle: 'Balanced technical explanations',
    interests: ['Artificial Intelligence'],
    theme: 'dark',
    notificationFrequency: 'daily',
    briefingsCompleted: 1,
    articlesRead: 2,
    modulesCompleted: 0,
    createdAt: FAKE_TS,
    updatedAt: FAKE_TS,
  };

  assert.equal(
    inspectUserDocCompliance(validDoc, 'uid123', {
      displayName: 'Varun',
      preferences: SAMPLE_PREFS,
      briefingsCompleted: 1,
      articlesRead: 2,
      modulesCompleted: 0,
    }).status,
    'ok'
  );

  // Missing counters -> patch
  const missingCounters = { ...validDoc } as Record<string, unknown>;
  delete missingCounters.briefingsCompleted;
  delete missingCounters.modulesCompleted;
  const patchRes = inspectUserDocCompliance(missingCounters, 'uid123', {
    displayName: 'Varun',
    preferences: SAMPLE_PREFS,
    briefingsCompleted: 3,
    articlesRead: 2,
    modulesCompleted: 1,
  });
  assert.equal(patchRes.status, 'patch');
  assert.equal(patchRes.patchFields?.briefingsCompleted, 3);
  assert.equal(patchRes.patchFields?.modulesCompleted, 1);

  // Unknown legacy key or missing createdAt -> recreate
  const legacyDoc = { ...validDoc, onboardingCompleted: true };
  assert.equal(
    inspectUserDocCompliance(legacyDoc, 'uid123', {
      displayName: 'Varun',
      preferences: SAMPLE_PREFS,
      briefingsCompleted: 1,
      articlesRead: 2,
      modulesCompleted: 0,
    }).status,
    'recreate'
  );

  const missingCreatedAt = { ...validDoc } as Record<string, unknown>;
  delete missingCreatedAt.createdAt;
  assert.equal(
    inspectUserDocCompliance(missingCreatedAt, 'uid123', {
      displayName: 'Varun',
      preferences: SAMPLE_PREFS,
      briefingsCompleted: 1,
      articlesRead: 2,
      modulesCompleted: 0,
    }).status,
    'recreate'
  );
});

test('inspectPublicProfileCompliance flags invalid handles and legacy extra keys', () => {
  const validPub = {
    uid: 'uid123',
    displayName: 'Varun',
    handle: '@varun',
    bio: 'Systems engineer',
    bannerPresetId: 'txp-horizon',
    isDiscoverable: true,
    createdAt: FAKE_TS,
    updatedAt: FAKE_TS,
  };

  assert.equal(
    inspectPublicProfileCompliance(validPub, 'uid123', {
      displayName: 'Varun',
      handle: '@varun',
      bio: '',
      bannerPresetId: 'txp-horizon',
    }).status,
    'ok'
  );

  const badHandle = { ...validPub, handle: 'Bad Handle!' };
  const patchRes = inspectPublicProfileCompliance(badHandle, 'uid123', {
    displayName: 'Varun',
    handle: '@varun',
    bio: '',
    bannerPresetId: 'txp-horizon',
  });
  assert.equal(patchRes.status, 'patch');
  assert.equal(patchRes.patchFields?.handle, '@varun');

  const extraKey = { ...validPub, legacyFollowers: 5 };
  assert.equal(
    inspectPublicProfileCompliance(extraKey, 'uid123', {
      displayName: 'Varun',
      handle: '@varun',
      bio: '',
      bannerPresetId: 'txp-horizon',
    }).status,
    'recreate'
  );
});

test('extractReadingHistoryEntityId strips type prefixes cleanly', () => {
  assert.equal(
    extractReadingHistoryEntityId('briefing-briefing-2026-12-08', 'briefing'),
    'briefing-2026-12-08'
  );
  assert.equal(extractReadingHistoryEntityId('module-mod-mcp', 'module'), 'mod-mcp');
  assert.equal(extractReadingHistoryEntityId('story-123', 'article'), 'story-123');
});

test('formatFirebaseAuthError maps unauthorized-domain and popup errors cleanly', () => {
  const unauthMsg = formatFirebaseAuthError(
    { code: 'auth/unauthorized-domain', message: 'Firebase: Error (auth/unauthorized-domain).' },
    'techx-15.vercel.app'
  );
  assert.match(unauthMsg, /techx-15\.vercel\.app/);
  assert.match(unauthMsg, /Authorized domains/);

  const blockedMsg = formatFirebaseAuthError(new Error('Firebase: Error (auth/popup-blocked).'));
  assert.match(blockedMsg, /popup was blocked/i);
});

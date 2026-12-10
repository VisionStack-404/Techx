import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCreatorAccountFromPublisher,
  buildFollowDocId,
  COMMUNITY_SOCIAL_ACCOUNTS,
  computeSocialGraphLists,
  DEFAULT_FOLLOWED_ACCOUNT_IDS,
  filterSocialAccounts,
  mergeSocialAccounts,
  normalizeSocialHandle,
  validateSocialPostInput,
} from './social';

test('normalizeSocialHandle enforces Firestore-safe lowercase @handle pattern', () => {
  assert.equal(normalizeSocialHandle('Varun Tech+'), '@varun_tech');
  assert.equal(normalizeSocialHandle('Fireship (YouTube)'), '@fireship_youtube');
  assert.match(normalizeSocialHandle('!!!'), /^@[a-z0-9_]+$/);
});

test('buildFollowDocId produces deterministic Firestore-safe edge IDs', () => {
  const edgeId = buildFollowDocId('uid_alice_1', 'uid_bob_2');
  assert.equal(edgeId, 'uid_alice_1__uid_bob_2');
  assert.match(edgeId, /^[a-zA-Z0-9_-]+$/);
});

test('mergeSocialAccounts and computeSocialGraphLists compute followers and following dynamically', () => {
  const merged = mergeSocialAccounts({
    followedIds: [...DEFAULT_FOLLOWED_ACCOUNT_IDS, 'acc-arjun-systems'],
    remoteFollowerUids: ['real_user_99'],
    remoteProfiles: [
      {
        id: 'real_user_99',
        uid: 'real_user_99',
        displayName: 'Priya Dev',
        handle: '@priya_dev',
        bio: 'Rust & AI builder',
        category: 'Artificial Intelligence',
        bannerPresetId: 'kernel-glow',
        accountKind: 'member',
        verified: false,
        followersCount: 12,
        followingCount: 8,
      },
    ],
  });

  const graph = computeSocialGraphLists(merged, [...DEFAULT_FOLLOWED_ACCOUNT_IDS, 'acc-arjun-systems']);
  assert.equal(graph.followingCount, 3);
  assert.ok(graph.followersList.some((a) => a.uid === 'real_user_99'));
  assert.ok(graph.followersList.some((a) => a.uid === 'acc-maya-agents'));
  const arjun = merged.find((a) => a.id === 'acc-arjun-systems');
  assert.equal(arjun?.followersCount, 313); // incremented by 1 when followed
});

test('filterSocialAccounts searches by name, handle, bio, or category', () => {
  const res = filterSocialAccounts(COMMUNITY_SOCIAL_ACCOUNTS, 'eBPF');
  assert.equal(res.length, 1);
  assert.equal(res[0].handle, '@arjun_systems');
});

test('validateSocialPostInput validates empty, oversized, invalid URL, and valid inputs', () => {
  assert.equal(validateSocialPostInput('   ').valid, false);
  assert.equal(validateSocialPostInput('a'.repeat(501)).valid, false);
  assert.equal(validateSocialPostInput('Valid post', 'javascript:alert(1)').valid, false);

  const ok = validateSocialPostInput('Shipping MCP server v1 today!', 'https://github.com/modelcontextprotocol');
  assert.equal(ok.valid, true);
  if (ok.valid) {
    assert.equal(ok.content, 'Shipping MCP server v1 today!');
    assert.equal(ok.linkUrl, 'https://github.com/modelcontextprotocol');
  }
});

test('buildCreatorAccountFromPublisher creates a deterministic creator card', () => {
  const creator = buildCreatorAccountFromPublisher('OpenAI News', 'Artificial Intelligence');
  assert.equal(creator.handle, '@openai_news');
  assert.equal(creator.accountKind, 'creator');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesText = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8'));

test('firestore.rules enforces default-deny catch-all and rules_version 2', () => {
  assert.match(rulesText, /rules_version = '2';/);
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
});

test('every blueprint collection path has a matching rules block', () => {
  assert.match(rulesText, /match \/users\/\{userId\}/);
  assert.match(rulesText, /match \/collections\/\{collectionId\}/);
  assert.match(rulesText, /match \/savedItems\/\{itemId\}/);
  assert.match(rulesText, /match \/readingHistory\/\{historyId\}/);
  assert.match(rulesText, /match \/discussions\/\{discussionId\}/);
  assert.match(rulesText, /match \/likes\/\{likeUid\}/);
  assert.match(rulesText, /match \/publicProfiles\/\{userId\}/);
  assert.match(rulesText, /match \/follows\/\{followId\}/);
  assert.match(rulesText, /match \/socialPosts\/\{postId\}/);
  assert.ok(blueprint.firestore['/users/{userId}']);
  assert.ok(blueprint.firestore['/discussions/{discussionId}']);
  assert.ok(blueprint.firestore['/publicProfiles/{userId}']);
  assert.ok(blueprint.firestore['/follows/{followId}']);
  assert.ok(blueprint.firestore['/socialPosts/{postId}']);
});

test('Eight Pillars checks: email_verified, request.time, hasOnly, isValidId, and no blanket list', () => {
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /request\.time/);
  assert.match(rulesText, /affectedKeys\(\)\.hasOnly/);
  assert.match(rulesText, /function isValidId\(id\)/);
  assert.match(rulesText, /allow list: if false;/); // users collection never listable
  assert.match(rulesText, /resource\.data\.isReported == false/); // discussions list filtered
  assert.match(rulesText, /resource\.data\.isDiscoverable == true/); // publicProfiles list filtered
  assert.match(rulesText, /resource\.data\.followerUid == request\.auth\.uid \|\| resource\.data\.targetUid == request\.auth\.uid/); // follows list scoped
  assert.match(rulesText, /data\.targetUid != data\.followerUid/); // blocks self-follow
  assert.match(rulesText, /exists\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\)/); // Master Gate
});

# TechPulse Firestore Security Specification

## 1. Data Invariants
1. A `UserProfile` document at `/users/{userId}` can only be read, created, or updated by `request.auth.uid == userId` with verified email (`email_verified == true`), and `uid` must match `userId` and remain immutable.
2. Subcollections under `/users/{userId}/` (`collections`, `savedItems`, `readingHistory`) require the parent `/users/{userId}` document to exist (Master Gate), require `ownerUid == request.auth.uid`, and forbid listing across other users.
3. A `DiscussionPost` at `/discussions/{discussionId}` must have `authorUid == request.auth.uid` on creation, `isReported == false` initially, valid enum `kind`, bounded `content` length (2..1200 chars), and immutable `authorUid`, `storyId`, and `createdAt`.
4. Only the original author may edit `content`/`githubUrl`/`updatedAt` on a `DiscussionPost`; other authenticated verified users may only report a post (`isReported: false -> true`, `updatedAt`).
5. A `DiscussionLike` at `/discussions/{discussionId}/likes/{likeUid}` requires the parent discussion to exist, `likeUid == request.auth.uid`, and `userId == request.auth.uid`.
6. All `createdAt`, `updatedAt`, `savedAt`, `completedAt` fields must equal `request.time`.
7. All path IDs (`userId`, `collectionId`, `itemId`, `historyId`, `discussionId`, `likeUid`, `followId`, `postId`) must pass `isValidId()` (`^[a-zA-Z0-9_-]+$`, max 128 chars).
8. `PublicProfile` at `/publicProfiles/{userId}` strictly forbids PII fields (`email`), requires `uid == request.auth.uid`, valid `@handle` format, and `isDiscoverable == true` for list queries.
9. `FollowEdge` at `/follows/{followId}` enforces `followerUid == request.auth.uid`, prohibits self-following (`targetUid != followerUid`), restricts list reads to edges involving `request.auth.uid`, and is immutable once created (`update: false`).
10. `SocialPost` at `/socialPosts/{postId}` enforces `authorUid == request.auth.uid`, bounded `content` (1..500 chars), and author-only edit/delete.

## 2. Dirty Dozen Adversarial Payloads
1. **Unauthenticated read on user profile**: `GET /users/alice` with `auth == null` -> `PERMISSION_DENIED`.
2. **Cross-user profile read (PII leak)**: `GET /users/alice` as `bob` -> `PERMISSION_DENIED`.
3. **Unverified email profile create**: `CREATE /users/alice` with `email_verified: false` -> `PERMISSION_DENIED`.
4. **Shadow field injection on UserProfile**: `CREATE /users/alice` with extra `isAdmin: true` -> `PERMISSION_DENIED`.
5. **Identity spoofing on SavedItem**: `CREATE /users/alice/savedItems/s1` as `alice` with `ownerUid: "bob"` -> `PERMISSION_DENIED`.
6. **Orphaned subcollection write without parent UserProfile**: `CREATE /users/alice/collections/c1` when `/users/alice` does not exist -> `PERMISSION_DENIED`.
7. **Timestamp spoofing on SavedItem**: `CREATE /users/alice/savedItems/s1` with backdated `savedAt` != `request.time` -> `PERMISSION_DENIED`.
8. **ID poisoning with oversized/invalid ID**: `CREATE /users/alice/collections/../../evil` or 200-char ID -> `PERMISSION_DENIED`.
9. **Blanket list scraping on users**: `LIST /users` as signed-in user -> `PERMISSION_DENIED`.
10. **Discussion author impersonation**: `CREATE /discussions/d1` as `bob` with `authorUid: "alice"` -> `PERMISSION_DENIED`.
11. **Value poisoning on DiscussionPost update**: `UPDATE /discussions/d1` by `alice` setting `content` to 5000 chars or changing `authorUid` -> `PERMISSION_DENIED`.
12. **Reported post un-flagging / state shortcut**: `UPDATE /discussions/d1` by non-author attempting to edit `content` or reset `isReported: false` -> `PERMISSION_DENIED`.
13. **PII injection on PublicProfile**: `CREATE /publicProfiles/alice` with `email: "alice@example.com"` -> `PERMISSION_DENIED`.
14. **Self-follow / spoofed follower edge**: `CREATE /follows/bob__bob` with `followerUid == targetUid` or `followerUid != auth.uid` -> `PERMISSION_DENIED`.
15. **SocialPost impersonation or oversized content**: `CREATE /socialPosts/p1` as `bob` with `authorUid: "alice"` or `content.size() > 500` -> `PERMISSION_DENIED`.


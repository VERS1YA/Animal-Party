# Security Specification & Dirty Dozen Payloads (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: Private user contact fields (`email`, `contactHandle`) reside exclusively in `/users_private/{uid}` and are readable/writable only by `request.auth.uid == uid`. Listing `/users_private` is unconditionally denied.
2. **Self-Role & Team Immutability on Creation**: A user creating `/players/{uid}` cannot assign `teamId != ""` or `teamRole != "none"` during profile creation.
3. **Atomic Roster Synchronization**: Creating a team (`/teams/{teamId}`) requires an atomic batch creating the captain's `/teams/{teamId}/roster/{uid}` document and updating `/players/{uid}` with `teamRole == "captain"`.
4. **Terminal Request State Locking**: Once a `/team_requests/{requestId}` document leaves `status == "pending"` (`accepted`, `declined`, `cancelled`), no further updates are permitted.
5. **Query Trust Enforcement**: Every `allow list` rule evaluates `resource.data` directly (e.g., `isFreeAgent == true` on `/players`, `isPublic == true` on `/teams`, `playerId == request.auth.uid || captainId == request.auth.uid` on `/team_requests`).
6. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must match `request.time`, and `createdAt` is immutable on updates.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **PII Blanket Read**: Signed-in user `userB` attempts `get` or `list` on `/users_private/userA`.
2. **Shadow Field Injection on Player**: `userA` creates `/players/userA` with extra ghost field `isVerified: true`.
3. **Self-Assigned Captaincy on Player Create**: `userA` creates `/players/userA` with `teamRole: "captain"` and `teamId: "team_123"`.
4. **Player Identity Spoofing**: `userB` tries to create or update `/players/userA` with `uid: "userA"`.
5. **Blanket List Scraping of Non-Free-Agent Players**: `userB` runs unconstrained `list` query on `/players` expecting private non-free-agent profiles.
6. **Orphan Team Creation**: `userA` creates `/teams/team_123` without atomically creating `/teams/team_123/roster/userA`.
7. **Roster Cap Bypass**: Captain tries to update `/teams/team_123` setting `memberCount: 99`.
8. **Unauthorized Roster Injection**: `userB` (non-captain, no team) creates `/teams/team_123/roster/userB` without being invited or captain.
9. **Array Type Poisoning on `neededRoles`**: Captain sets `neededRoles: ["HACKED_ROLE"]` or an array of 10 items.
10. **Terminal State Replay on TeamRequest**: `userB` updates an already `"declined"` `/team_requests/req_1` back to `"accepted"`.
11. **Invite Forgery**: `userB` (not captain of `team_123`) creates a `team_requests` document with `type: "invite"`, `teamId: "team_123"`, `captainId: "userA"`.
12. **Resource Exhaustion / ID Poisoning**: User attempts to create `/teams/<1500_char_id>` or inject a 1MB string into `bio` or `description`.

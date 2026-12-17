/**
 * Security Rules Verification Suite (Dirty Dozen Adversarial Payloads)
 * Reference specification matching security_spec.md and firestore.rules.
 */

export interface SecurityTestCase {
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  authUid: string | null;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TEST_CASES: SecurityTestCase[] = [
  {
    name: '1. PII Blanket Read by non-owner',
    operation: 'get',
    path: '/users_private/userA',
    authUid: 'userB',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Shadow Field Injection on Player Create',
    operation: 'create',
    path: '/players/userA',
    authUid: 'userA',
    emailVerified: true,
    payload: {
      uid: 'userA',
      nickname: 'Shadow',
      gameTag: '#RU1',
      primaryRole: 'Мид',
      secondaryRole: 'Топ',
      rankTier: 'Мастер',
      mmr: 1200,
      bio: '',
      avatarId: 'cobalt',
      isFreeAgent: true,
      teamId: '',
      teamName: '',
      teamRole: 'none',
      isVerified: true, // ghost field
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Self-Assigned Captaincy on Player Create',
    operation: 'create',
    path: '/players/userA',
    authUid: 'userA',
    emailVerified: true,
    payload: {
      uid: 'userA',
      nickname: 'SpoofCap',
      gameTag: '#RU1',
      primaryRole: 'Мид',
      secondaryRole: 'Топ',
      rankTier: 'Мастер',
      mmr: 1200,
      bio: '',
      avatarId: 'cobalt',
      isFreeAgent: false,
      teamId: 'team_123',
      teamName: 'Fake',
      teamRole: 'captain',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Player Identity Spoofing',
    operation: 'update',
    path: '/players/userA',
    authUid: 'userB',
    emailVerified: true,
    payload: { nickname: 'Hacked' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Blanket List Scraping of Private Players',
    operation: 'list',
    path: '/players',
    authUid: 'userB',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Orphan Team Creation without Roster Batch',
    operation: 'create',
    path: '/teams/team_123',
    authUid: 'userA',
    emailVerified: true,
    payload: {
      id: 'team_123',
      name: 'Orphan',
      tag: 'ORP',
      captainId: 'userA',
      captainNickname: 'Cap',
      emblemId: 'cobalt_shield',
      description: '',
      region: 'RU',
      neededRoles: [],
      isRecruiting: true,
      isPublic: true,
      memberCount: 1,
      status: 'forming',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Roster Cap Bypass (memberCount = 99)',
    operation: 'update',
    path: '/teams/team_123',
    authUid: 'userA',
    emailVerified: true,
    payload: { memberCount: 99 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Unauthorized Roster Injection',
    operation: 'create',
    path: '/teams/team_123/roster/userB',
    authUid: 'userB',
    emailVerified: true,
    payload: {
      memberId: 'userB',
      uid: 'userB',
      isManual: false,
      roleInTeam: 'member',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Array Type Poisoning on neededRoles',
    operation: 'update',
    path: '/teams/team_123',
    authUid: 'userA',
    emailVerified: true,
    payload: { neededRoles: ['INVALID_ROLE'] },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Terminal State Replay on TeamRequest',
    operation: 'update',
    path: '/team_requests/req_1',
    authUid: 'userB',
    emailVerified: true,
    payload: { status: 'accepted' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Invite Forgery by Non-Captain',
    operation: 'create',
    path: '/team_requests/req_forge',
    authUid: 'userB',
    emailVerified: true,
    payload: {
      id: 'req_forge',
      type: 'invite',
      teamId: 'team_123',
      captainId: 'userA',
      playerId: 'userC',
      status: 'pending',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Resource Exhaustion / ID Poisoning',
    operation: 'create',
    path: `/teams/${'a'.repeat(500)}`,
    authUid: 'userA',
    emailVerified: true,
    payload: { id: 'a'.repeat(500) },
    expected: 'PERMISSION_DENIED',
  },
];

import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  normalizePrimaryRole,
  normalizeRankTier,
  normalizeSecondaryRole,
  normalizeSlotRole,
  type AvatarId,
  type EmblemId,
  type PlayerProfile,
  type PrimaryRole,
  type RankTier,
  type RegionCode,
  type RosterMember,
  type SecondaryRole,
  type SlotRole,
  type Team,
  type TeamRequest,
  type TeamStatus,
  type UserPrivate,
  VALIDATION_LIMITS,
} from '../types/tournament';

function normalizePlayer(raw: PlayerProfile): PlayerProfile {
  return {
    ...raw,
    primaryRole: normalizePrimaryRole(raw.primaryRole),
    secondaryRole: normalizeSecondaryRole(raw.secondaryRole),
    rankTier: normalizeRankTier(raw.rankTier),
  };
}

function normalizeRosterMember(raw: RosterMember): RosterMember {
  return {
    ...raw,
    primaryRole: normalizePrimaryRole(raw.primaryRole),
    rosterSlotRole: normalizeSlotRole(raw.rosterSlotRole),
    rankTier: normalizeRankTier(raw.rankTier),
  };
}

function normalizeTeam(raw: Team): Team {
  return {
    ...raw,
    neededRoles: Array.isArray(raw.neededRoles)
      ? raw.neededRoles.map((r) => normalizeSlotRole(r))
      : [],
  };
}

function normalizeRequest(raw: TeamRequest): TeamRequest {
  return {
    ...raw,
    playerRole: normalizePrimaryRole(raw.playerRole),
    playerRank: normalizeRankTier(raw.playerRank),
    desiredRole: normalizeSlotRole(raw.desiredRole),
  };
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`;
}

export function clampInt(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
}

export function sanitizeText(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export interface SavePlayerInput {
  nickname: string;
  gameTag: string;
  primaryRole: PrimaryRole;
  secondaryRole: SecondaryRole;
  rankTier: RankTier;
  mmr: number;
  bio: string;
  avatarId: AvatarId;
  isFreeAgent: boolean;
  contactHandle: string;
}

export async function fetchUserPrivate(uid: string): Promise<UserPrivate | null> {
  const path = `users_private/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users_private', uid));
    return snap.exists() ? (snap.data() as UserPrivate) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchPlayerProfile(uid: string): Promise<PlayerProfile | null> {
  const path = `players/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'players', uid));
    return snap.exists() ? normalizePlayer(snap.data() as PlayerProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchPublicTeams(maxCount = 50): Promise<Team[]> {
  const path = 'teams';
  try {
    const q = query(collection(db, path), where('isPublic', '==', true), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => normalizeTeam(d.data() as Team));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchFreeAgents(maxCount = 50): Promise<PlayerProfile[]> {
  const path = 'players';
  try {
    const q = query(collection(db, path), where('isFreeAgent', '==', true), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => normalizePlayer(d.data() as PlayerProfile));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchTeamById(teamId: string): Promise<Team | null> {
  const path = `teams/${teamId}`;
  try {
    const snap = await getDoc(doc(db, 'teams', teamId));
    return snap.exists() ? normalizeTeam(snap.data() as Team) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchTeamRoster(teamId: string): Promise<RosterMember[]> {
  const path = `teams/${teamId}/roster`;
  try {
    const q = query(
      collection(db, 'teams', teamId, 'roster'),
      where('roleInTeam', 'in', ['captain', 'member']),
      limit(10)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => normalizeRosterMember(d.data() as RosterMember));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyRequests(uid: string): Promise<TeamRequest[]> {
  const path = 'team_requests';
  try {
    const [asPlayerSnap, asCaptainSnap] = await Promise.all([
      getDocs(query(collection(db, path), where('playerId', '==', uid), limit(40))),
      getDocs(query(collection(db, path), where('captainId', '==', uid), limit(40))),
    ]);
    const map = new Map<string, TeamRequest>();
    asPlayerSnap.docs.forEach((d) => map.set(d.id, normalizeRequest(d.data() as TeamRequest)));
    asCaptainSnap.docs.forEach((d) => map.set(d.id, normalizeRequest(d.data() as TeamRequest)));
    return Array.from(map.values());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePlayerAccount(
  uid: string,
  email: string,
  input: SavePlayerInput,
  existingPlayer: PlayerProfile | null,
  existingPrivate: UserPrivate | null
): Promise<void> {
  const nickname = sanitizeText(input.nickname, VALIDATION_LIMITS.nicknameMax);
  const gameTag = sanitizeText(input.gameTag, VALIDATION_LIMITS.gameTagMax);
  const bio = sanitizeText(input.bio, VALIDATION_LIMITS.bioMax);
  const contactHandle = sanitizeText(input.contactHandle, VALIDATION_LIMITS.contactHandleMax);
  const mmr = clampInt(input.mmr, VALIDATION_LIMITS.mmrMin, VALIDATION_LIMITS.mmrMax);
  const safeEmail = sanitizeText(email || 'user@example.com', 120);

  if (nickname.length < VALIDATION_LIMITS.nicknameMin || !VALIDATION_LIMITS.nicknamePattern.test(nickname)) {
    throw new Error('Никнейм должен содержать от 2 до 24 допустимых символов.');
  }
  if (gameTag.length < VALIDATION_LIMITS.gameTagMin) {
    throw new Error('Укажите игровой ID / тег (от 2 символов).');
  }

  const isInTeam = Boolean(existingPlayer && existingPlayer.teamId !== '');
  const safeFreeAgent = isInTeam ? false : input.isFreeAgent;

  const batch = writeBatch(db);
  const now = serverTimestamp();

  const privateRef = doc(db, 'users_private', uid);
  if (!existingPrivate) {
    batch.set(privateRef, {
      uid,
      email: safeEmail,
      contactHandle,
      createdAt: now,
      updatedAt: now,
    });
  } else {
    batch.update(privateRef, {
      email: safeEmail,
      contactHandle,
      updatedAt: now,
    });
  }

  const playerRef = doc(db, 'players', uid);
  if (!existingPlayer) {
    batch.set(playerRef, {
      uid,
      nickname,
      gameTag,
      primaryRole: input.primaryRole,
      secondaryRole: input.secondaryRole,
      rankTier: input.rankTier,
      mmr,
      bio,
      avatarId: input.avatarId,
      isFreeAgent: safeFreeAgent,
      teamId: '',
      teamName: '',
      teamRole: 'none',
      createdAt: now,
      updatedAt: now,
    });
  } else {
    batch.update(playerRef, {
      nickname,
      gameTag,
      primaryRole: input.primaryRole,
      secondaryRole: input.secondaryRole,
      rankTier: input.rankTier,
      mmr,
      bio,
      avatarId: input.avatarId,
      isFreeAgent: safeFreeAgent,
      updatedAt: now,
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `players/${uid}`);
  }
}

export interface CreateTeamInput {
  presetTeamId?: string;
  name: string;
  tag: string;
  emblemId: EmblemId;
  description: string;
  region: RegionCode;
  neededRoles: SlotRole[];
  isRecruiting: boolean;
  captainSlotRole: SlotRole;
}

export async function createTeamAsCaptain(player: PlayerProfile, input: CreateTeamInput): Promise<string> {
  const name = sanitizeText(input.name, VALIDATION_LIMITS.teamNameMax);
  const tag = sanitizeText(input.tag.toUpperCase(), VALIDATION_LIMITS.teamTagMax);
  const description = sanitizeText(input.description, VALIDATION_LIMITS.teamDescriptionMax);

  if (name.length < VALIDATION_LIMITS.teamNameMin) {
    throw new Error('Название команды должно содержать минимум 2 символа.');
  }
  if (tag.length < VALIDATION_LIMITS.teamTagMin || !VALIDATION_LIMITS.teamTagPattern.test(tag)) {
    throw new Error('Тег команды должен состоять из 2–5 заглавных латинских букв или цифр.');
  }

  const teamId = input.presetTeamId ? input.presetTeamId : makeId('team');
  if (input.presetTeamId) {
    const existingSnap = await getDoc(doc(db, 'teams', teamId));
    if (existingSnap.exists()) {
      throw new Error('Этот турнирный слот команды уже занят другим капитаном.');
    }
  }

  const now = serverTimestamp();
  const batch = writeBatch(db);

  const teamRef = doc(db, 'teams', teamId);
  const rosterRef = doc(db, 'teams', teamId, 'roster', player.uid);
  const playerRef = doc(db, 'players', player.uid);

  batch.set(teamRef, {
    id: teamId,
    name,
    tag,
    captainId: player.uid,
    captainNickname: player.nickname,
    emblemId: input.emblemId,
    description,
    region: input.region,
    neededRoles: input.neededRoles.slice(0, 5),
    isRecruiting: input.isRecruiting,
    isPublic: true,
    memberCount: 1,
    status: 'forming',
    createdAt: now,
    updatedAt: now,
  });

  batch.set(rosterRef, {
    memberId: player.uid,
    uid: player.uid,
    isManual: false,
    nickname: player.nickname,
    gameTag: player.gameTag,
    primaryRole: player.primaryRole,
    rosterSlotRole: input.captainSlotRole,
    rankTier: player.rankTier,
    mmr: player.mmr,
    roleInTeam: 'captain',
    sourceRequestId: '',
    joinedAt: now,
    updatedAt: now,
  });

  batch.update(playerRef, {
    teamId,
    teamName: name,
    teamRole: 'captain',
    isFreeAgent: false,
    updatedAt: now,
  });

  try {
    await batch.commit();
    return teamId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `teams/${teamId}`);
  }
}

export interface UpdateTeamInput {
  name: string;
  tag: string;
  emblemId: EmblemId;
  description: string;
  region: RegionCode;
  neededRoles: SlotRole[];
  isRecruiting: boolean;
  status: TeamStatus;
}

export async function updateTeamDetails(teamId: string, input: UpdateTeamInput): Promise<void> {
  const name = sanitizeText(input.name, VALIDATION_LIMITS.teamNameMax);
  const tag = sanitizeText(input.tag.toUpperCase(), VALIDATION_LIMITS.teamTagMax);
  const description = sanitizeText(input.description, VALIDATION_LIMITS.teamDescriptionMax);

  if (name.length < VALIDATION_LIMITS.teamNameMin) {
    throw new Error('Название команды должно содержать минимум 2 символа.');
  }
  if (tag.length < VALIDATION_LIMITS.teamTagMin || !VALIDATION_LIMITS.teamTagPattern.test(tag)) {
    throw new Error('Тег команды должен состоять из 2–5 заглавных латинских букв или цифр.');
  }

  const path = `teams/${teamId}`;
  try {
    await updateDoc(doc(db, 'teams', teamId), {
      name,
      tag,
      emblemId: input.emblemId,
      description,
      region: input.region,
      neededRoles: input.neededRoles.slice(0, 5),
      isRecruiting: input.isRecruiting,
      status: input.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface ManualMemberInput {
  nickname: string;
  gameTag: string;
  primaryRole: PrimaryRole;
  rosterSlotRole: SlotRole;
  rankTier: RankTier;
  mmr: number;
}

export async function addManualRosterMember(team: Team, input: ManualMemberInput): Promise<void> {
  if (team.memberCount >= VALIDATION_LIMITS.maxRosterSize) {
    throw new Error('В команде уже максимальное количество игроков (7).');
  }
  const nickname = sanitizeText(input.nickname, VALIDATION_LIMITS.nicknameMax);
  const gameTag = sanitizeText(input.gameTag, VALIDATION_LIMITS.gameTagMax);
  const mmr = clampInt(input.mmr, VALIDATION_LIMITS.mmrMin, VALIDATION_LIMITS.mmrMax);

  if (nickname.length < VALIDATION_LIMITS.nicknameMin) {
    throw new Error('Никнейм игрока должен содержать минимум 2 символа.');
  }
  if (gameTag.length < VALIDATION_LIMITS.gameTagMin) {
    throw new Error('Укажите игровой ID / тег игрока.');
  }

  const memberId = makeId('manual');
  const now = serverTimestamp();
  const batch = writeBatch(db);

  batch.set(doc(db, 'teams', team.id, 'roster', memberId), {
    memberId,
    uid: '',
    isManual: true,
    nickname,
    gameTag,
    primaryRole: input.primaryRole,
    rosterSlotRole: input.rosterSlotRole,
    rankTier: input.rankTier,
    mmr,
    roleInTeam: 'member',
    sourceRequestId: '',
    joinedAt: now,
    updatedAt: now,
  });

  batch.update(doc(db, 'teams', team.id), {
    memberCount: team.memberCount + 1,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `teams/${team.id}/roster/${memberId}`);
  }
}

export async function updateRosterSlotRole(
  teamId: string,
  memberId: string,
  rosterSlotRole: SlotRole
): Promise<void> {
  const path = `teams/${teamId}/roster/${memberId}`;
  try {
    await updateDoc(doc(db, 'teams', teamId, 'roster', memberId), {
      rosterSlotRole,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeRosterMember(team: Team, member: RosterMember): Promise<void> {
  if (member.roleInTeam === 'captain') {
    throw new Error('Капитан не может исключить самого себя. Используйте расформирование команды.');
  }
  const now = serverTimestamp();
  const batch = writeBatch(db);

  batch.delete(doc(db, 'teams', team.id, 'roster', member.memberId));
  batch.update(doc(db, 'teams', team.id), {
    memberCount: Math.max(1, team.memberCount - 1),
    updatedAt: now,
  });

  if (!member.isManual && member.uid) {
    batch.update(doc(db, 'players', member.uid), {
      teamId: '',
      teamName: '',
      teamRole: 'none',
      isFreeAgent: false,
      updatedAt: now,
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `teams/${team.id}/roster/${member.memberId}`);
  }
}

export async function leaveTeamAsMember(team: Team, player: PlayerProfile): Promise<void> {
  const now = serverTimestamp();
  const batch = writeBatch(db);

  batch.delete(doc(db, 'teams', team.id, 'roster', player.uid));
  batch.update(doc(db, 'teams', team.id), {
    memberCount: Math.max(1, team.memberCount - 1),
    updatedAt: now,
  });
  batch.update(doc(db, 'players', player.uid), {
    teamId: '',
    teamName: '',
    teamRole: 'none',
    isFreeAgent: false,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `teams/${team.id}/roster/${player.uid}`);
  }
}

export async function disbandTeamAsCaptain(team: Team, player: PlayerProfile): Promise<void> {
  if (team.memberCount > 1) {
    throw new Error('Сначала исключите остальных участников состава перед расформированием команды.');
  }
  const now = serverTimestamp();
  const batch = writeBatch(db);

  batch.delete(doc(db, 'teams', team.id, 'roster', player.uid));
  batch.delete(doc(db, 'teams', team.id));
  batch.update(doc(db, 'players', player.uid), {
    teamId: '',
    teamName: '',
    teamRole: 'none',
    isFreeAgent: false,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `teams/${team.id}`);
  }
}

export async function sendTeamInvite(
  team: Team,
  freeAgent: PlayerProfile,
  desiredRole: SlotRole,
  message: string
): Promise<void> {
  if (team.memberCount >= VALIDATION_LIMITS.maxRosterSize) {
    throw new Error('Состав команды уже заполнен (7 из 7 игроков).');
  }
  const requestId = makeId('req');
  const now = serverTimestamp();
  const safeMessage = sanitizeText(message, VALIDATION_LIMITS.requestMessageMax);

  const batch = writeBatch(db);
  batch.set(doc(db, 'team_requests', requestId), {
    id: requestId,
    type: 'invite',
    teamId: team.id,
    teamName: team.name,
    teamTag: team.tag,
    captainId: team.captainId,
    playerId: freeAgent.uid,
    playerNickname: freeAgent.nickname,
    playerRole: freeAgent.primaryRole,
    playerRank: freeAgent.rankTier,
    playerMmr: freeAgent.mmr,
    desiredRole,
    message: safeMessage,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `team_requests/${requestId}`);
  }
}

export async function sendTeamApplication(
  team: Team,
  player: PlayerProfile,
  desiredRole: SlotRole,
  message: string
): Promise<void> {
  if (player.teamId !== '') {
    throw new Error('Вы уже состоите в команде. Покиньте текущий состав перед подачей новой заявки.');
  }
  if (team.memberCount >= VALIDATION_LIMITS.maxRosterSize) {
    throw new Error('В выбранной команде уже нет свободных мест.');
  }

  const requestId = makeId('req');
  const now = serverTimestamp();
  const safeMessage = sanitizeText(message, VALIDATION_LIMITS.requestMessageMax);

  const batch = writeBatch(db);
  batch.set(doc(db, 'team_requests', requestId), {
    id: requestId,
    type: 'application',
    teamId: team.id,
    teamName: team.name,
    teamTag: team.tag,
    captainId: team.captainId,
    playerId: player.uid,
    playerNickname: player.nickname,
    playerRole: player.primaryRole,
    playerRank: player.rankTier,
    playerMmr: player.mmr,
    desiredRole,
    message: safeMessage,
    status: 'pending',
    createdAt: now,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `team_requests/${requestId}`);
  }
}

export async function respondToTeamRequest(
  reqItem: TeamRequest,
  nextStatus: 'accepted' | 'declined' | 'cancelled'
): Promise<void> {
  const now = serverTimestamp();
  const reqRef = doc(db, 'team_requests', reqItem.id);

  if (nextStatus !== 'accepted') {
    try {
      await updateDoc(reqRef, {
        status: nextStatus,
        updatedAt: now,
      });
      return;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `team_requests/${reqItem.id}`);
    }
  }

  // Accepted: fetch latest team and player states to guarantee capacity & eligibility
  const [teamSnap, playerSnap] = await Promise.all([
    getDoc(doc(db, 'teams', reqItem.teamId)),
    getDoc(doc(db, 'players', reqItem.playerId)),
  ]);

  if (!teamSnap.exists()) {
    throw new Error('Команда больше не существует.');
  }
  if (!playerSnap.exists()) {
    throw new Error('Профиль игрока не найден.');
  }

  const team = normalizeTeam(teamSnap.data() as Team);
  const player = normalizePlayer(playerSnap.data() as PlayerProfile);

  if (team.memberCount >= VALIDATION_LIMITS.maxRosterSize) {
    throw new Error('В команде уже достигнут лимит состава (7 игроков).');
  }
  if (player.teamId !== '') {
    throw new Error('Игрок уже состоит в другой команде.');
  }

  const batch = writeBatch(db);

  batch.update(reqRef, {
    status: 'accepted',
    updatedAt: now,
  });

  batch.set(doc(db, 'teams', team.id, 'roster', player.uid), {
    memberId: player.uid,
    uid: player.uid,
    isManual: false,
    nickname: player.nickname,
    gameTag: player.gameTag,
    primaryRole: normalizePrimaryRole(player.primaryRole),
    rosterSlotRole: normalizeSlotRole(reqItem.desiredRole),
    rankTier: normalizeRankTier(player.rankTier),
    mmr: player.mmr,
    roleInTeam: 'member',
    sourceRequestId: reqItem.id,
    joinedAt: now,
    updatedAt: now,
  });

  batch.update(doc(db, 'teams', team.id), {
    memberCount: team.memberCount + 1,
    updatedAt: now,
  });

  batch.update(doc(db, 'players', player.uid), {
    teamId: team.id,
    teamName: team.name,
    teamRole: 'member',
    isFreeAgent: false,
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `team_requests/${reqItem.id}`);
  }
}

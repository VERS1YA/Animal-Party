export const PRIMARY_ROLES = ['Барон', 'Лес', 'Мид', 'Адк', 'Саппорт'] as const;
export type PrimaryRole = (typeof PRIMARY_ROLES)[number];

export const SECONDARY_ROLES = [
  'Барон',
  'Лес',
  'Мид',
  'Адк',
  'Саппорт',
  'Универсал',
] as const;
export type SecondaryRole = (typeof SECONDARY_ROLES)[number];

export const SLOT_ROLES = [
  'Барон',
  'Лес',
  'Мид',
  'Адк',
  'Саппорт',
  'Запасной',
] as const;
export type SlotRole = (typeof SLOT_ROLES)[number];

export const RANK_TIERS = [
  'Мастер',
  'Грандмастер',
  'Претендент',
  'Суверен',
] as const;
export type RankTier = (typeof RANK_TIERS)[number];

export const REGIONS = ['RU', 'CIS', 'EUW', 'TR'] as const;
export type RegionCode = (typeof REGIONS)[number];

export const ROLE_ICON_URLS: Record<PrimaryRole, string> = {
  Барон: '/assets/roles/baron.png',
  Лес: '/assets/roles/jungle.png',
  Мид: '/assets/roles/mid.png',
  Адк: '/assets/roles/adc.png',
  Саппорт: '/assets/roles/support.png',
};

export const RANK_ICON_URLS: Record<RankTier, string> = {
  Мастер: '/assets/ranks/master.png',
  Грандмастер: '/assets/ranks/grandmaster.png',
  Претендент: '/assets/ranks/challenger.png',
  Суверен: '/assets/ranks/sovereign.png',
};

export function normalizePrimaryRole(value: string): PrimaryRole {
  if (value === 'Топ') return 'Барон';
  if (value === 'Стрелок') return 'Адк';
  return (PRIMARY_ROLES as readonly string[]).includes(value)
    ? (value as PrimaryRole)
    : 'Мид';
}

export function normalizeSecondaryRole(value: string): SecondaryRole {
  if (value === 'Топ') return 'Барон';
  if (value === 'Стрелок') return 'Адк';
  return (SECONDARY_ROLES as readonly string[]).includes(value)
    ? (value as SecondaryRole)
    : 'Универсал';
}

export function normalizeSlotRole(value: string): SlotRole {
  if (value === 'Топ') return 'Барон';
  if (value === 'Стрелок') return 'Адк';
  return (SLOT_ROLES as readonly string[]).includes(value)
    ? (value as SlotRole)
    : 'Запасной';
}

export function normalizeRankTier(value: string): RankTier {
  return (RANK_TIERS as readonly string[]).includes(value)
    ? (value as RankTier)
    : 'Мастер';
}

export const SOCIAL_LINKS = [
  {
    id: 'twitch',
    label: 'Twitch',
    handle: 'twitch.tv/faceless_key_',
    href: 'https://www.twitch.tv/faceless_key_',
  },
  {
    id: 'lolka_channel',
    label: 'Канал Lolka',
    handle: 'lolka.gg/WI6TuZMx0',
    href: 'https://lolka.gg/WI6TuZMx0',
  },
  {
    id: 'telegram',
    label: 'Telegram',
    handle: '@SM111TH',
    href: 'https://t.me/SM111TH',
  },
  {
    id: 'lolka_org',
    label: 'Lolka орг',
    handle: '@facelesslolwr',
    href: 'https://lolka.me/facelesslolwr',
  },
] as const;

export const TOURNAMENT_SCHEDULE = [
  { stage: 'Закрытие заявок', dates: '13 января 2027, 23:59 МСК' },
  { stage: 'Групповой этап (2 группы × 5)', dates: '15–24 января 2027 · BO3' },
  { stage: 'Перерыв между этапами', dates: '25–27 января 2027' },
  { stage: 'Четвертьфиналы', dates: '28–29 января 2027 · BO3' },
  { stage: 'Полуфиналы', dates: '30 января 2027 · BO3' },
  { stage: 'Матч за 3-е место и Финал', dates: '31 января 2027 · BO3 / BO5' },
] as const;

export const LOL_SPLASH_ARTS = {
  heroPoster: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Ahri_0.jpg',
  teamsBanner: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Sett_0.jpg',
  prizesBanner: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Azir_0.jpg',
  rulesPoster: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Akali_0.jpg',
} as const;

export const AVATAR_PRESETS = [
  { id: 'amber', label: 'Золото', bg: 'bg-[#422d1c]', text: 'text-[#f1d581]', border: 'border-[#d8ad48]/50' },
  { id: 'crimson', label: 'Багрянец', bg: 'bg-[#5c1c18]', text: 'text-[#fecaca]', border: 'border-[#dc2626]/45' },
  { id: 'emerald', label: 'Изумруд', bg: 'bg-[#12382b]', text: 'text-[#a7f3d0]', border: 'border-[#10b981]/45' },
  { id: 'cobalt', label: 'Лазурь', bg: 'bg-[#1c2f4d]', text: 'text-[#bfdbfe]', border: 'border-[#3b82f6]/45' },
  { id: 'steel', label: 'Бронза', bg: 'bg-[#2c241b]', text: 'text-[#e7dcc4]', border: 'border-[#8d7147]/50' },
  { id: 'slate', label: 'Обсидиан', bg: 'bg-[#1b1815]', text: 'text-[#f3ecdd]', border: 'border-[#59452b]' },
] as const;
export type AvatarId = (typeof AVATAR_PRESETS)[number]['id'];

export const EMBLEM_PRESETS = [
  { id: 'blood_fox', label: 'Blood Fox', logoUrl: '/assets/teams/blood_fox.png' },
  { id: 'blue_stallion', label: 'Blue Stallion', logoUrl: '/assets/teams/blue_stallion.png' },
  { id: 'crimson_raven', label: 'Crimson Raven', logoUrl: '/assets/teams/crimson_raven.png' },
  { id: 'dire_wolf', label: 'Dire Wolf', logoUrl: '/assets/teams/dire_wolf.png' },
  { id: 'shadow_panther', label: 'Shadow Panther', logoUrl: '/assets/teams/shadow_panther.png' },
  { id: 'frost_shark', label: 'Frost Shark', logoUrl: '/assets/teams/frost_shark.png' },
  { id: 'grave_lynx', label: 'Grave Lynx', logoUrl: '/assets/teams/grave_lynx.png' },
  { id: 'ironclad_rhino', label: 'Ironclad Rhino', logoUrl: '/assets/teams/ironclad_rhino.png' },
  { id: 'iron_bear', label: 'Iron Bear', logoUrl: '/assets/teams/iron_bear.png' },
  { id: 'raging_gorilla', label: 'Raging Gorilla', logoUrl: '/assets/teams/raging_gorilla.png' },
  { id: 'lion_king', label: 'Lion King', logoUrl: '/assets/teams/lion_king.png' },
  { id: 'night_owl', label: 'Night Owl', logoUrl: '/assets/teams/night_owl.png' },
  { id: 'iron_mantis', label: 'Iron Mantis', logoUrl: '/assets/teams/iron_mantis.png' },
  { id: 'feral_crocodile', label: 'Feral Crocodile', logoUrl: '/assets/teams/feral_crocodile.png' },
  { id: 'steel_scorpion', label: 'Steel Scorpion', logoUrl: '/assets/teams/steel_scorpion.png' },
] as const;
export type EmblemId = (typeof EMBLEM_PRESETS)[number]['id'];

export interface PresetTournamentTeam {
  id: string;
  name: string;
  tag: string;
  isReserve: boolean;
  reserveLabel?: string;
  emblemId: EmblemId;
  logoUrl: string;
  splashUrl: string;
  championName: string;
}

export const PRESET_TOURNAMENT_TEAMS: PresetTournamentTeam[] = [
  {
    id: 'blood_fox',
    name: 'Blood Fox',
    tag: 'FOX',
    isReserve: false,
    emblemId: 'blood_fox',
    logoUrl: '/assets/teams/blood_fox.png',
    splashUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Ahri_0.jpg',
    championName: 'Ahri',
  },
  {
    id: 'blue_stallion',
    name: 'Blue Stallion',
    tag: 'STL',
    isReserve: false,
    emblemId: 'blue_stallion',
    logoUrl: '/assets/teams/blue_stallion.png',
    splashUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Hecarim_0.jpg',
    championName: 'Hecarim',
  },
  {
    id: 'crimson_raven',
    name: 'Crimson Raven',
    tag: 'RVN',
    isReserve: false,
    emblemId: 'crimson_raven',
    logoUrl: '/assets/teams/crimson_raven.png',
    splashUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Swain_0.jpg',
    championName: 'Swain',
  },
  {
    id: 'dire_wolf',
    name: 'Dire Wolf',
    tag: 'WLF',
    isReserve: false,
    emblemId: 'dire_wolf',
    logoUrl: '/assets/teams/dire_wolf.png',
    splashUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Warwick_0.jpg',
    championName: 'Warwick',
  },
  {
    id: 'shadow_panther',
    name: 'Shadow Panther',
    tag: 'PNT',
    isReserve: false,
    emblemId: 'shadow_panther',
    logoUrl: '/assets/teams/shadow_panther.png',
    splashUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Nidalee_0.jpg',
    championName: 'Nidalee',
  },
  {
    id: 'frost_shark',
    name: 'Frost Shark',
    tag: 'SHK',
    isReserve: false,
    emblemId: 'frost_shark',
    logoUrl: '/assets/teams/frost_shark.png',
    splashUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Fizz_0.jpg',
    championName: 'Fizz',
  },
  {
    id: 'grave_lynx',
    name: 'Grave Lynx',
    tag: 'LYX',
    isReserve: false,
    emblemId: 'grave_lynx',
    logoUrl: '/assets/teams/grave_lynx.png',
    splashUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Rengar_0.jpg',
    championName: 'Rengar',
  },
  {
    id: 'ironclad_rhino',
    name: 'Ironclad Rhino',
    tag: 'RHN',
    isReserve: false,
    emblemId: 'ironclad_rhino',
    logoUrl: '/assets/teams/ironclad_rhino.png',
    splashUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Alistar_0.jpg',
    championName: 'Alistar',
  },
  {
    id: 'iron_bear',
    name: 'Iron Bear',
    tag: 'BER',
    isReserve: false,
    emblemId: 'iron_bear',
    logoUrl: '/assets/teams/iron_bear.png',
    splashUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Volibear_0.jpg',
    championName: 'Volibear',
  },
  {
    id: 'raging_gorilla',
    name: 'Raging Gorilla',
    tag: 'GOR',
    isReserve: false,
    emblemId: 'raging_gorilla',
    logoUrl: '/assets/teams/raging_gorilla.png',
    splashUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/MonkeyKing_0.jpg',
    championName: 'Wukong',
  },
  {
    id: 'reserve_team_1',
    name: 'Lion King',
    tag: 'LION',
    isReserve: true,
    reserveLabel: 'Резерв 1',
    emblemId: 'lion_king',
    logoUrl: '/assets/teams/lion_king.png',
    splashUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Sett_0.jpg',
    championName: 'Sett',
  },
  {
    id: 'reserve_team_2',
    name: 'Night Owl',
    tag: 'OWL',
    isReserve: true,
    reserveLabel: 'Резерв 2',
    emblemId: 'night_owl',
    logoUrl: '/assets/teams/night_owl.png',
    splashUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Xayah_0.jpg',
    championName: 'Xayah',
  },
  {
    id: 'reserve_team_3',
    name: 'Iron Mantis',
    tag: 'MNT',
    isReserve: true,
    reserveLabel: 'Резерв 3',
    emblemId: 'iron_mantis',
    logoUrl: '/assets/teams/iron_mantis.png',
    splashUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Khazix_0.jpg',
    championName: "Kha'Zix",
  },
  {
    id: 'reserve_team_4',
    name: 'Feral Crocodile',
    tag: 'CROC',
    isReserve: true,
    reserveLabel: 'Резерв 4',
    emblemId: 'feral_crocodile',
    logoUrl: '/assets/teams/feral_crocodile.png',
    splashUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Renekton_0.jpg',
    championName: 'Renekton',
  },
  {
    id: 'reserve_team_5',
    name: 'Steel Scorpion',
    tag: 'SCR',
    isReserve: true,
    reserveLabel: 'Резерв 5',
    emblemId: 'steel_scorpion',
    logoUrl: '/assets/teams/steel_scorpion.png',
    splashUrl: 'https://ddragon.leagueoflegends.com/cdn/img/champion/splash/Skarner_0.jpg',
    championName: 'Skarner',
  },
];

export type TeamRole = 'none' | 'member' | 'captain';
export type TeamStatus = 'forming' | 'ready' | 'registered';
export type RequestType = 'invite' | 'application';
export type RequestStatus = 'pending' | 'accepted' | 'declined' | 'cancelled';

export const TEAM_STATUS_LABELS: Record<TeamStatus, string> = {
  forming: 'Формирование состава',
  ready: 'Состав укомплектован',
  registered: 'Заявлена на турнир',
};

export const VALIDATION_LIMITS = {
  nicknameMin: 2,
  nicknameMax: 24,
  nicknamePattern: /^[a-zA-Zа-яА-ЯёЁ0-9_.\- ]+$/,
  gameTagMin: 2,
  gameTagMax: 32,
  bioMax: 280,
  contactHandleMax: 64,
  mmrMin: 0,
  mmrMax: 10000,
  teamNameMin: 2,
  teamNameMax: 36,
  teamTagMin: 2,
  teamTagMax: 5,
  teamTagPattern: /^[A-Z0-9]+$/,
  teamDescriptionMax: 320,
  maxRosterSize: 7,
  requestMessageMax: 300,
} as const;

export interface UserPrivate {
  uid: string;
  email: string;
  contactHandle: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PlayerProfile {
  uid: string;
  nickname: string;
  gameTag: string;
  primaryRole: PrimaryRole;
  secondaryRole: SecondaryRole;
  rankTier: RankTier;
  mmr: number;
  bio: string;
  avatarId: AvatarId;
  isFreeAgent: boolean;
  teamId: string;
  teamName: string;
  teamRole: TeamRole;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Team {
  id: string;
  name: string;
  tag: string;
  captainId: string;
  captainNickname: string;
  emblemId: EmblemId;
  description: string;
  region: RegionCode;
  neededRoles: SlotRole[];
  isRecruiting: boolean;
  isPublic: boolean;
  memberCount: number;
  status: TeamStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RosterMember {
  memberId: string;
  uid: string;
  isManual: boolean;
  nickname: string;
  gameTag: string;
  primaryRole: PrimaryRole;
  rosterSlotRole: SlotRole;
  rankTier: RankTier;
  mmr: number;
  roleInTeam: 'captain' | 'member';
  sourceRequestId: string;
  joinedAt?: unknown;
  updatedAt?: unknown;
}

export interface TeamRequest {
  id: string;
  type: RequestType;
  teamId: string;
  teamName: string;
  teamTag: string;
  captainId: string;
  playerId: string;
  playerNickname: string;
  playerRole: PrimaryRole;
  playerRank: RankTier;
  playerMmr: number;
  desiredRole: SlotRole;
  message: string;
  status: RequestStatus;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type AppSection = 'overview' | 'teams' | 'agents' | 'player' | 'captain';

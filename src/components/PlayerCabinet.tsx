import { useEffect, useState } from 'react';
import { Check, LogOut, Shield, UserCheck, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  fetchTeamById,
  fetchTeamRoster,
  leaveTeamAsMember,
  respondToTeamRequest,
  savePlayerAccount,
} from '../services/tournamentService';
import {
  AVATAR_PRESETS,
  PRIMARY_ROLES,
  RANK_TIERS,
  SECONDARY_ROLES,
  TEAM_STATUS_LABELS,
  VALIDATION_LIMITS,
  type AppSection,
  type AvatarId,
  type PlayerProfile,
  type PrimaryRole,
  type RankTier,
  type RosterMember,
  type SecondaryRole,
  type Team,
  type TeamRequest,
  type UserPrivate,
} from '../types/tournament';
import { EmblemGraphic } from './EmblemGraphic';
import { RankIcon, RoleIcon } from './GameIcons';

interface PlayerCabinetProps {
  user: User | null;
  player: PlayerProfile | null;
  userPrivate: UserPrivate | null;
  requests: TeamRequest[];
  onSignIn: () => void;
  onNavigate: (section: AppSection) => void;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

const REQUEST_STATUS_LABELS: Record<TeamRequest['status'], string> = {
  pending: 'Ожидает ответа',
  accepted: 'Принята',
  declined: 'Отклонена',
  cancelled: 'Отозвана',
};

function parseRiotIdInput(raw: string): { nickname: string; gameTag: string } | null {
  const trimmed = raw.trim();
  const hashIndex = trimmed.indexOf('#');
  if (hashIndex < 2 || hashIndex >= trimmed.length - 1) {
    return null;
  }
  const nickname = trimmed.slice(0, hashIndex).trim().slice(0, VALIDATION_LIMITS.nicknameMax);
  const tagPart = trimmed.slice(hashIndex + 1).trim();
  if (nickname.length < VALIDATION_LIMITS.nicknameMin || tagPart.length < 1) {
    return null;
  }
  const gameTag = `${nickname}#${tagPart}`.slice(0, VALIDATION_LIMITS.gameTagMax);
  return { nickname, gameTag };
}

export function PlayerCabinet({
  user,
  player,
  userPrivate,
  requests,
  onSignIn,
  onNavigate,
  onRefresh,
  onNotify,
}: PlayerCabinetProps) {
  const [riotId, setRiotId] = useState('');
  const [primaryRole, setPrimaryRole] = useState<PrimaryRole>('Мид');
  const [secondaryRole, setSecondaryRole] = useState<SecondaryRole>('Универсал');
  const [rankTier, setRankTier] = useState<RankTier>('Мастер');
  const [mmr, setMmr] = useState<number>(20);
  const [bio, setBio] = useState('');
  const [avatarId, setAvatarId] = useState<AvatarId>('amber');
  const [isFreeAgent, setIsFreeAgent] = useState(true);
  const [contactHandle, setContactHandle] = useState('');
  const [saving, setSaving] = useState(false);

  const [myTeam, setMyTeam] = useState<Team | null>(null);
  const [myRoster, setMyRoster] = useState<RosterMember[]>([]);
  const [loadingTeam, setLoadingTeam] = useState(false);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [leavingTeam, setLeavingTeam] = useState(false);

  useEffect(() => {
    if (player) {
      setRiotId(
        player.gameTag.includes('#') ? player.gameTag : `${player.nickname}#${player.gameTag}`
      );
      setPrimaryRole(player.primaryRole);
      setSecondaryRole(player.secondaryRole);
      setRankTier(player.rankTier);
      setMmr(player.mmr);
      setBio(player.bio);
      setAvatarId(player.avatarId);
      setIsFreeAgent(player.isFreeAgent);
    } else if (user?.displayName) {
      const cleanName = user.displayName
        .replace(/[^a-zA-Zа-яА-ЯёЁ0-9_.\- ]/g, '')
        .trim()
        .slice(0, 18);
      if (cleanName.length >= 2) {
        setRiotId(`${cleanName}#EUW`);
      }
    }
    if (userPrivate) {
      setContactHandle(userPrivate.contactHandle || '');
    }
  }, [player, userPrivate, user]);

  useEffect(() => {
    let active = true;
    async function loadCurrentTeam() {
      if (!player?.teamId) {
        setMyTeam(null);
        setMyRoster([]);
        return;
      }
      setLoadingTeam(true);
      try {
        const [teamData, rosterData] = await Promise.all([
          fetchTeamById(player.teamId),
          fetchTeamRoster(player.teamId),
        ]);
        if (active) {
          setMyTeam(teamData);
          setMyRoster(rosterData);
        }
      } catch (err) {
        if (active) {
          onNotify(
            'error',
            err instanceof Error ? err.message : 'Ошибка загрузки текущей команды.'
          );
        }
      } finally {
        if (active) setLoadingTeam(false);
      }
    }
    loadCurrentTeam();
    return () => {
      active = false;
    };
  }, [player?.teamId]);

  if (!user) {
    return (
      <div className="bg-[#17130f] border border-[#745b36] rounded-xl p-6 sm:p-10 text-center max-w-xl mx-auto space-y-5">
        <UserCheck className="w-10 h-10 text-[#d8ad48] mx-auto" />
        <div className="space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f3ecdd]">
            Кабинет игрока · ANIMAL PARTY
          </h1>
          <p className="text-sm text-[#c9bdab] leading-relaxed">
            Войдите через Google-аккаунт, чтобы создать карточку игрока по Riot ID (Никнейм#тег),
            попасть в пул свободных агентов или вступить в турнирный состав.
          </p>
        </div>
        <button
          type="button"
          onClick={onSignIn}
          className="inline-flex items-center justify-center min-h-[44px] w-full sm:w-auto px-6 py-3 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] text-[#211810] text-sm font-bold transition-colors"
        >
          Войти через Google
        </button>
      </div>
    );
  }

  const incomingInvites = requests.filter(
    (r) => r.type === 'invite' && r.playerId === user.uid
  );
  const outgoingApplications = requests.filter(
    (r) => r.type === 'application' && r.playerId === user.uid
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseRiotIdInput(riotId);
    if (!parsed) {
      onNotify(
        'error',
        'Укажите Riot ID в формате Никнейм#тег (например, Kaelen#EUW).'
      );
      return;
    }
    if (!VALIDATION_LIMITS.nicknamePattern.test(parsed.nickname)) {
      onNotify(
        'error',
        'Никнейм до # должен содержать от 2 до 24 букв, цифр или символов _ . -'
      );
      return;
    }

    setSaving(true);
    try {
      await savePlayerAccount(
        user.uid,
        user.email || '',
        {
          nickname: parsed.nickname,
          gameTag: parsed.gameTag,
          primaryRole,
          secondaryRole,
          rankTier,
          mmr,
          bio,
          avatarId,
          isFreeAgent: player?.teamId ? false : isFreeAgent,
          contactHandle,
        },
        player,
        userPrivate
      );
      onNotify(
        'success',
        player ? 'Профиль игрока обновлён.' : 'Аккаунт игрока успешно создан.'
      );
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Ошибка сохранения профиля.');
    } finally {
      setSaving(false);
    }
  };

  const handleRespondInvite = async (
    reqItem: TeamRequest,
    status: 'accepted' | 'declined'
  ) => {
    setActionBusyId(reqItem.id);
    try {
      await respondToTeamRequest(reqItem, status);
      onNotify(
        'success',
        status === 'accepted'
          ? `Вы вступили в команду «${reqItem.teamName}».`
          : 'Приглашение отклонено.'
      );
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Не удалось обработать приглашение.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleCancelApplication = async (reqItem: TeamRequest) => {
    setActionBusyId(reqItem.id);
    try {
      await respondToTeamRequest(reqItem, 'cancelled');
      onNotify('success', 'Заявка отозвана.');
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Не удалось отозвать заявку.');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleLeaveTeam = async () => {
    if (!myTeam || !player || player.teamRole !== 'member') return;
    setLeavingTeam(true);
    try {
      await leaveTeamAsMember(myTeam, player);
      onNotify('success', `Вы покинули команду «${myTeam.name}».`);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Не удалось покинуть команду.');
    } finally {
      setLeavingTeam(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#59452b] pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#f3ecdd] tracking-tight">
            Кабинет игрока
          </h1>
          <p className="text-sm text-[#bdae92]">
            Регистрация по Riot ID (Никнейм#тег), роль, максимальный ранг Wild Rift и приглашения
          </p>
        </div>

        {player && (
          <div className="text-xs text-[#c9bdab] flex flex-wrap items-center gap-2">
            <span>Статус:</span>
            <span className="font-semibold text-[#f1d581]">
              {player.teamId
                ? `В команде «${player.teamName}»`
                : player.isFreeAgent
                  ? 'В пуле свободных игроков'
                  : 'Скрыт из пула'}
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Left: Player Account Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 bg-[#17130f] border border-[#59452b] rounded-xl p-5 sm:p-8 space-y-6"
        >
          <div className="border-b border-[#4d3c27] pb-4">
            <h2 className="text-lg font-semibold text-[#f3ecdd]">
              {player ? 'Редактирование профиля игрока' : 'Регистрация профиля игрока'}
            </h2>
            <p className="text-xs text-[#a8987c] mt-1">
              Введите Riot ID в формате Никнейм#тег — по нему капитаны находят игроков в Wild Rift
            </p>
          </div>

          {/* Single Riot ID field + MMR/Marks */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="pl-riot-id" className="block text-xs font-medium text-[#d8c9a9]">
                Никнейм#тег (Riot ID) *
              </label>
              <input
                id="pl-riot-id"
                type="text"
                required
                minLength={4}
                maxLength={VALIDATION_LIMITS.gameTagMax}
                value={riotId}
                onChange={(e) => setRiotId(e.target.value)}
                placeholder="Например: Kaelen#EUW"
                className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm font-mono text-[#f3ecdd] placeholder:text-[#a8987c] focus:outline-none focus:border-[#d8ad48]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pl-mmr" className="block text-xs font-medium text-[#d8c9a9]">
                Метки / LP
              </label>
              <input
                id="pl-mmr"
                type="number"
                min={VALIDATION_LIMITS.mmrMin}
                max={VALIDATION_LIMITS.mmrMax}
                value={mmr}
                onChange={(e) => setMmr(Number(e.target.value))}
                className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm font-mono tabular-nums text-[#f3ecdd] focus:outline-none focus:border-[#d8ad48]"
              />
            </div>
          </div>

          {/* Primary Role with PC LoL Icons */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#d8c9a9]">
              Роль (основная линия) *
            </span>
            <div className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-5 gap-2">
              {PRIMARY_ROLES.map((role) => {
                const selected = primaryRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setPrimaryRole(role)}
                    className={`min-h-[46px] px-3 py-2 rounded-lg border flex items-center justify-center sm:justify-start gap-2 text-xs font-semibold transition-colors ${
                      selected
                        ? 'bg-[#d8ad48]/20 border-[#d8ad48] text-[#f1d581]'
                        : 'bg-[#100f0c] border-[#59452b] text-[#c9bdab] hover:text-white'
                    }`}
                  >
                    <RoleIcon role={role} className="w-5 h-5" />
                    <span>{role}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Secondary Role with PC LoL Icons */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#d8c9a9]">
              Запасная роль
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {SECONDARY_ROLES.map((role) => {
                const selected = secondaryRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setSecondaryRole(role)}
                    className={`min-h-[44px] px-3 py-2 rounded-lg border flex items-center gap-2 text-xs font-medium transition-colors ${
                      selected
                        ? 'bg-[#d8ad48]/20 border-[#d8ad48] text-[#f1d581]'
                        : 'bg-[#100f0c] border-[#59452b] text-[#c9bdab] hover:text-white'
                    }`}
                  >
                    <RoleIcon role={role} className="w-4 h-4" />
                    <span>{role}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Max Rank Wild Rift Selector with Official Rank Icons */}
          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#d8c9a9]">
              Макс. ранг (Wild Rift) *
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {RANK_TIERS.map((rank) => {
                const selected = rankTier === rank;
                return (
                  <button
                    key={rank}
                    type="button"
                    onClick={() => setRankTier(rank)}
                    className={`min-h-[60px] p-2.5 rounded-lg border flex flex-col items-center justify-center gap-1.5 text-xs font-semibold transition-colors ${
                      selected
                        ? 'bg-[#d8ad48]/20 border-[#d8ad48] text-[#f1d581]'
                        : 'bg-[#100f0c] border-[#59452b] text-[#c9bdab] hover:text-white'
                    }`}
                  >
                    <RankIcon rank={rank} className="w-7 h-7" />
                    <span className="truncate max-w-full">{rank}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pl-contact" className="block text-xs font-medium text-[#d8c9a9]">
              Контакт для связи (Telegram / Lolka) — скрыт от других игроков
            </label>
            <input
              id="pl-contact"
              type="text"
              maxLength={VALIDATION_LIMITS.contactHandleMax}
              value={contactHandle}
              onChange={(e) => setContactHandle(e.target.value)}
              placeholder="@telegram или @lolka"
              className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm text-[#f3ecdd] placeholder:text-[#a8987c] focus:outline-none focus:border-[#d8ad48]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="pl-bio" className="block text-xs font-medium text-[#d8c9a9]">
              О себе, пул чемпионов для Fearless Draft, прайм-тайм
            </label>
            <textarea
              id="pl-bio"
              rows={3}
              maxLength={VALIDATION_LIMITS.bioMax}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Основные чемпионы, опыт турниров, удобное время игр..."
              className="w-full p-3.5 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm text-[#f3ecdd] placeholder:text-[#a8987c] focus:outline-none focus:border-[#d8ad48]"
            />
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#d8c9a9]">
              Цвет карточки
            </span>
            <div className="flex flex-wrap gap-2">
              {AVATAR_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setAvatarId(preset.id)}
                  className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    avatarId === preset.id
                      ? 'bg-[#d8ad48]/20 border-[#d8ad48] text-[#f1d581]'
                      : 'bg-[#100f0c] border-[#59452b] text-[#c9bdab] hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#4d3c27] flex items-start justify-between gap-4">
            <div className="space-y-0.5">
              <label htmlFor="pl-free-agent" className="text-sm font-medium text-[#f3ecdd]">
                Разместить анкету в пуле свободных игроков
              </label>
              <p className="text-xs text-[#a8987c]">
                {player?.teamId
                  ? 'Недоступно, пока вы состоите в команде.'
                  : 'Капитаны команд смогут находить вас и отправлять приглашения.'}
              </p>
            </div>
            <input
              id="pl-free-agent"
              type="checkbox"
              disabled={Boolean(player?.teamId)}
              checked={player?.teamId ? false : isFreeAgent}
              onChange={(e) => setIsFreeAgent(e.target.checked)}
              className="mt-1 h-5 w-5 rounded border-[#59452b] bg-[#100f0c] accent-[#d8ad48] cursor-pointer disabled:opacity-40 shrink-0"
            />
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] disabled:opacity-60 text-sm font-bold text-[#211810] transition-colors"
            >
              {saving
                ? 'Сохранение...'
                : player
                  ? 'Сохранить изменения'
                  : 'Создать профиль игрока'}
            </button>
          </div>
        </form>

        {/* Right: Current Team + Invites & Applications */}
        <div className="lg:col-span-5 space-y-6">
          <section className="bg-[#17130f] border border-[#59452b] rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#f3ecdd]">Текущая команда</h2>

            {!player ? (
              <p className="text-sm text-[#a8987c]">
                Сначала заполните и сохраните анкету игрока.
              </p>
            ) : !player.teamId ? (
              <div className="space-y-4">
                <p className="text-sm text-[#c9bdab] leading-relaxed">
                  Вы пока не входите ни в один состав. Выберите команду из реестра
                  или займите слот в качестве капитана.
                </p>
                <div className="flex flex-col sm:flex-row flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('teams')}
                    className="min-h-[42px] px-4 py-2 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] text-xs font-bold text-[#211810] transition-colors"
                  >
                    Выбрать команду
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('captain')}
                    className="min-h-[42px] px-4 py-2 rounded-lg border border-[#745b36] bg-[#211a12] hover:bg-[#2c2217] text-xs font-medium text-[#f3ecdd] transition-colors"
                  >
                    Кабинет капитана
                  </button>
                </div>
              </div>
            ) : loadingTeam ? (
              <div className="text-xs text-[#a8987c] py-2">Загрузка данных состава...</div>
            ) : myTeam ? (
              <div className="space-y-4">
                <div className="flex items-center gap-3.5">
                  <EmblemGraphic
                    emblemId={myTeam.emblemId}
                    teamId={myTeam.id}
                    teamTag={myTeam.tag}
                    sizeClass="w-12 h-12"
                  />
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-semibold text-[#f3ecdd] truncate">
                        {myTeam.name}
                      </span>
                      <span className="font-mono text-xs text-[#f1d581]">
                        [{myTeam.tag}]
                      </span>
                    </div>
                    <div className="text-xs text-[#c9bdab]">
                      {TEAM_STATUS_LABELS[myTeam.status]} · {myTeam.memberCount}/7 игроков
                    </div>
                  </div>
                </div>

                {myRoster.length > 0 && (
                  <div className="border-t border-[#4d3c27] pt-3 space-y-2">
                    <div className="text-xs font-medium text-[#a8987c]">
                      Участники состава
                    </div>
                    <ul className="divide-y divide-[#4d3c27]/50 text-xs">
                      {myRoster.map((m) => (
                        <li
                          key={m.memberId}
                          className="py-2 flex items-center justify-between gap-2"
                        >
                          <span className="text-[#f3ecdd] font-medium truncate">
                            {m.nickname}
                            {m.roleInTeam === 'captain' && (
                              <span className="text-[#f1d581] ml-1.5">Капитан</span>
                            )}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-[#c9bdab] shrink-0">
                            <RoleIcon role={m.rosterSlotRole} className="w-3.5 h-3.5" />
                            <span>{m.rosterSlotRole}</span>
                            <RankIcon rank={m.rankTier} className="w-4 h-4 ml-1" />
                            <span>{m.rankTier}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap gap-3">
                  {player.teamRole === 'captain' ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('captain')}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] text-xs font-bold text-[#211810] transition-colors"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      Открыть кабинет капитана
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleLeaveTeam}
                      disabled={leavingTeam}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg border border-red-500/35 bg-red-500/10 hover:bg-red-500/20 text-xs font-medium text-red-300 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      {leavingTeam ? 'Выход...' : 'Покинуть команду'}
                    </button>
                  )}
                </div>
              </div>
            ) : null}
          </section>

          {/* Incoming Invites */}
          <section className="bg-[#17130f] border border-[#59452b] rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#f3ecdd]">
              Входящие приглашения ({incomingInvites.length})
            </h2>

            {incomingInvites.length === 0 ? (
              <p className="text-xs text-[#a8987c]">
                Приглашения от капитанов появятся здесь, когда ваша анкета открыта в пуле.
              </p>
            ) : (
              <div className="divide-y divide-[#4d3c27]">
                {incomingInvites.map((inv) => (
                  <div key={inv.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-[#f3ecdd]">
                          {inv.teamName}{' '}
                          <span className="font-mono text-xs text-[#f1d581]">
                            [{inv.teamTag}]
                          </span>
                        </div>
                        <div className="text-xs text-[#c9bdab] flex items-center gap-1.5 mt-0.5">
                          <RoleIcon role={inv.desiredRole} className="w-3.5 h-3.5" />
                          <span>Роль: {inv.desiredRole} ·</span>
                          <span
                            className={
                              inv.status === 'accepted'
                                ? 'text-emerald-400'
                                : inv.status === 'declined' || inv.status === 'cancelled'
                                  ? 'text-[#a8987c]'
                                  : 'text-[#f1d581]'
                            }
                          >
                            {REQUEST_STATUS_LABELS[inv.status]}
                          </span>
                        </div>
                      </div>
                    </div>

                    {inv.message && (
                      <p className="text-xs text-[#d8c9a9] leading-relaxed">
                        {inv.message}
                      </p>
                    )}

                    {inv.status === 'pending' && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={actionBusyId === inv.id || Boolean(player?.teamId)}
                          onClick={() => handleRespondInvite(inv, 'accepted')}
                          className="inline-flex items-center justify-center gap-1 min-h-[40px] px-3.5 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-xs font-semibold text-white transition-colors"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Принять
                        </button>
                        <button
                          type="button"
                          disabled={actionBusyId === inv.id}
                          onClick={() => handleRespondInvite(inv, 'declined')}
                          className="inline-flex items-center justify-center gap-1 min-h-[40px] px-3.5 py-1.5 rounded-md border border-[#59452b] hover:bg-white/5 text-xs font-medium text-[#c9bdab] transition-colors"
                        >
                          <X className="w-3.5 h-3.5" />
                          Отклонить
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Outgoing Applications */}
          <section className="bg-[#17130f] border border-[#59452b] rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#f3ecdd]">
              Мои заявки в команды ({outgoingApplications.length})
            </h2>

            {outgoingApplications.length === 0 ? (
              <p className="text-xs text-[#a8987c]">
                Вы ещё не отправляли заявки на вступление в команды.
              </p>
            ) : (
              <div className="divide-y divide-[#4d3c27]">
                {outgoingApplications.map((app) => (
                  <div
                    key={app.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#f3ecdd] truncate">
                        {app.teamName} [{app.teamTag}]
                      </div>
                      <div className="text-xs text-[#c9bdab] flex items-center gap-1.5 mt-0.5">
                        <RoleIcon role={app.desiredRole} className="w-3.5 h-3.5" />
                        <span>
                          {app.desiredRole} · {REQUEST_STATUS_LABELS[app.status]}
                        </span>
                      </div>
                    </div>
                    {app.status === 'pending' && (
                      <button
                        type="button"
                        disabled={actionBusyId === app.id}
                        onClick={() => handleCancelApplication(app)}
                        className="min-h-[40px] px-3 py-1.5 rounded-md border border-[#59452b] text-xs text-[#c9bdab] hover:text-white shrink-0"
                      >
                        Отозвать
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

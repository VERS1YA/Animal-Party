import { useEffect, useState } from 'react';
import { Check, Plus, Shield, Trash2, UserPlus, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  addManualRosterMember,
  createTeamAsCaptain,
  disbandTeamAsCaptain,
  fetchTeamById,
  fetchTeamRoster,
  removeRosterMember,
  respondToTeamRequest,
  updateRosterSlotRole,
  updateTeamDetails,
} from '../services/tournamentService';
import {
  EMBLEM_PRESETS,
  PRESET_TOURNAMENT_TEAMS,
  PRIMARY_ROLES,
  RANK_TIERS,
  REGIONS,
  SLOT_ROLES,
  TEAM_STATUS_LABELS,
  VALIDATION_LIMITS,
  type AppSection,
  type EmblemId,
  type PlayerProfile,
  type PrimaryRole,
  type RankTier,
  type RegionCode,
  type RosterMember,
  type SlotRole,
  type Team,
  type TeamRequest,
  type TeamStatus,
} from '../types/tournament';
import { EmblemGraphic } from './EmblemGraphic';
import { RankIcon, RoleIcon } from './GameIcons';

interface CaptainCabinetProps {
  user: User | null;
  player: PlayerProfile | null;
  teams: Team[];
  selectedPresetTeamId: string | null;
  onSelectPresetTeamId: (id: string | null) => void;
  requests: TeamRequest[];
  onSignIn: () => void;
  onNavigate: (section: AppSection) => void;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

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

export function CaptainCabinet({
  user,
  player,
  teams,
  selectedPresetTeamId,
  onSelectPresetTeamId,
  requests,
  onSignIn,
  onNavigate,
  onRefresh,
  onNotify,
}: CaptainCabinetProps) {
  const [teamName, setTeamName] = useState('');
  const [teamTag, setTeamTag] = useState('');
  const [emblemId, setEmblemId] = useState<EmblemId>('blood_fox');
  const [region, setRegion] = useState<RegionCode>('RU');
  const [description, setDescription] = useState('');
  const [neededRoles, setNeededRoles] = useState<SlotRole[]>(['Лес', 'Саппорт']);
  const [isRecruiting, setIsRecruiting] = useState(true);
  const [teamStatus, setTeamStatus] = useState<TeamStatus>('forming');
  const [captainSlotRole, setCaptainSlotRole] = useState<SlotRole>('Мид');

  const [team, setTeam] = useState<Team | null>(null);
  const [roster, setRoster] = useState<RosterMember[]>([]);
  const [loadingTeam, setLoadingTeam] = useState(false);
  const [savingTeam, setSavingTeam] = useState(false);

  const [manualRiotId, setManualRiotId] = useState('');
  const [manualPrimaryRole, setManualPrimaryRole] = useState<PrimaryRole>('Адк');
  const [manualSlotRole, setManualSlotRole] = useState<SlotRole>('Адк');
  const [manualRank, setManualRank] = useState<RankTier>('Мастер');
  const [manualMmr, setManualMmr] = useState<number>(20);
  const [addingManual, setAddingManual] = useState(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDisband, setConfirmDisband] = useState(false);

  const claimedIds = new Set(teams.map((t) => t.id));
  const availablePresets = PRESET_TOURNAMENT_TEAMS.filter((p) => !claimedIds.has(p.id));

  // Pre-fill when user picks a preset team slot
  useEffect(() => {
    if (player?.teamRole === 'captain' && player.teamId) return;
    if (!selectedPresetTeamId) return;
    const preset = PRESET_TOURNAMENT_TEAMS.find((p) => p.id === selectedPresetTeamId);
    if (preset) {
      setTeamName(preset.name);
      setTeamTag(preset.tag);
      setEmblemId(preset.emblemId);
    }
  }, [selectedPresetTeamId, player?.teamId, player?.teamRole]);

  const loadCaptainTeam = async (teamId: string) => {
    setLoadingTeam(true);
    try {
      const [teamData, rosterData] = await Promise.all([
        fetchTeamById(teamId),
        fetchTeamRoster(teamId),
      ]);
      setTeam(teamData);
      setRoster(rosterData);
      if (teamData) {
        setTeamName(teamData.name);
        setTeamTag(teamData.tag);
        setEmblemId(teamData.emblemId);
        setRegion(teamData.region);
        setDescription(teamData.description);
        setNeededRoles(teamData.neededRoles);
        setIsRecruiting(teamData.isRecruiting);
        setTeamStatus(teamData.status);
      }
    } catch (err) {
      onNotify(
        'error',
        err instanceof Error ? err.message : 'Ошибка загрузки данных команды.'
      );
    } finally {
      setLoadingTeam(false);
    }
  };

  useEffect(() => {
    if (player?.teamRole === 'captain' && player.teamId) {
      loadCaptainTeam(player.teamId);
    } else {
      setTeam(null);
      setRoster([]);
      if (player) {
        setCaptainSlotRole(player.primaryRole);
      }
    }
  }, [player?.teamId, player?.teamRole]);

  if (!user) {
    return (
      <div className="bg-[#17130f] border border-[#745b36] rounded-xl p-6 sm:p-10 text-center max-w-xl mx-auto space-y-5">
        <Shield className="w-10 h-10 text-[#d8ad48] mx-auto" />
        <div className="space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f3ecdd]">
            Кабинет капитана · ANIMAL PARTY
          </h1>
          <p className="text-sm text-[#c9bdab] leading-relaxed">
            Войдите через Google-аккаунт, чтобы занять готовую команду турнира или создать свой состав и приглашать свободных игроков.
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

  if (!player) {
    return (
      <div className="bg-[#17130f] border border-[#745b36] rounded-xl p-6 sm:p-10 text-center max-w-xl mx-auto space-y-5">
        <Shield className="w-10 h-10 text-[#d8ad48] mx-auto" />
        <div className="space-y-2">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#f3ecdd]">
            Сначала создайте профиль игрока
          </h1>
          <p className="text-sm text-[#c9bdab] leading-relaxed">
            Чтобы занять команду или стать капитаном, необходимо указать Никнейм#тег (Riot ID), роль и максимальный ранг Wild Rift в кабинете игрока.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('player')}
          className="inline-flex items-center justify-center min-h-[44px] w-full sm:w-auto px-6 py-3 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] text-[#211810] text-sm font-bold transition-colors"
        >
          Перейти в кабинет игрока
        </button>
      </div>
    );
  }

  if (player.teamRole === 'member') {
    return (
      <div className="bg-[#17130f] border border-[#745b36] rounded-xl p-6 sm:p-10 text-center max-w-xl mx-auto space-y-5">
        <Shield className="w-10 h-10 text-[#f1d581] mx-auto" />
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold text-[#f3ecdd]">
            Вы уже состоите в команде «{player.teamName}»
          </h1>
          <p className="text-sm text-[#c9bdab] leading-relaxed">
            Сейчас вы числитесь участником другого состава. Чтобы занять команду и открыть кабинет капитана, сначала выйдите из текущей команды в кабинете игрока.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('player')}
          className="inline-flex items-center justify-center min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] text-[#211810] text-sm font-bold transition-colors"
        >
          Открыть кабинет игрока
        </button>
      </div>
    );
  }

  const toggleNeededRole = (role: SlotRole) => {
    setNeededRoles((prev) => {
      if (prev.includes(role)) return prev.filter((r) => r !== role);
      if (prev.length >= 5) return prev;
      return [...prev, role];
    });
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTeam(true);
    try {
      await createTeamAsCaptain(player, {
        presetTeamId: selectedPresetTeamId || undefined,
        name: teamName,
        tag: teamTag,
        emblemId,
        description,
        region,
        neededRoles,
        isRecruiting,
        captainSlotRole,
      });
      onSelectPresetTeamId(null);
      onNotify('success', `Команда «${teamName}» занята! Вы назначены капитаном.`);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Ошибка создания команды.');
    } finally {
      setSavingTeam(false);
    }
  };

  if (player.teamRole === 'none' || !player.teamId) {
    return (
      <div className="space-y-8">
        <div className="border-b border-[#59452b] pb-6 space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#f3ecdd] tracking-tight">
            Выбор команды Animal Party
          </h1>
          <p className="text-sm text-[#bdae92]">
            Выберите свободный слот из 15 готовых команд турнира или создайте собственный состав
          </p>
        </div>

        {/* Preset Slot Picker */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#f3ecdd]">
              Свободные команды сетки ({availablePresets.length} из 15)
            </h2>
            {selectedPresetTeamId && (
              <button
                type="button"
                onClick={() => {
                  onSelectPresetTeamId(null);
                  setTeamName('');
                  setTeamTag('');
                }}
                className="min-h-[36px] px-2 text-xs text-[#f1d581] hover:text-white"
              >
                Создать своё название вместо готового слота
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 sm:gap-3">
            {availablePresets.map((preset) => {
              const isSelected = selectedPresetTeamId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectPresetTeamId(preset.id)}
                  className={`text-left rounded-lg border p-2.5 min-h-[58px] flex items-center gap-2.5 transition-colors ${
                    isSelected
                      ? 'bg-[#d8ad48]/20 border-[#d8ad48] text-[#f1d581]'
                      : 'bg-[#17130f] border-[#59452b] text-[#f3ecdd] hover:border-[#d8ad48]/60'
                  }`}
                >
                  <EmblemGraphic
                    emblemId={preset.emblemId}
                    teamId={preset.id}
                    teamTag={preset.tag}
                    sizeClass="w-10 h-10"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{preset.name}</div>
                    <div className="text-[11px] font-mono text-[#c9bdab]">
                      [{preset.tag}] {preset.isReserve ? '· Резерв' : ''}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <form
          onSubmit={handleCreateTeam}
          className="max-w-3xl bg-[#17130f] border border-[#59452b] rounded-xl p-5 sm:p-8 space-y-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label htmlFor="tm-name" className="block text-xs font-medium text-[#d8c9a9]">
                Название команды *
              </label>
              <input
                id="tm-name"
                type="text"
                required
                minLength={VALIDATION_LIMITS.teamNameMin}
                maxLength={VALIDATION_LIMITS.teamNameMax}
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Например: Blood Fox"
                className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm text-[#f3ecdd] placeholder:text-[#a8987c] focus:outline-none focus:border-[#d8ad48]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tm-tag" className="block text-xs font-medium text-[#d8c9a9]">
                Тег (2–5 A-Z) *
              </label>
              <input
                id="tm-tag"
                type="text"
                required
                minLength={VALIDATION_LIMITS.teamTagMin}
                maxLength={VALIDATION_LIMITS.teamTagMax}
                value={teamTag}
                onChange={(e) => setTeamTag(e.target.value.toUpperCase())}
                placeholder="FOX"
                className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm font-mono uppercase text-[#f3ecdd] placeholder:text-[#a8987c] focus:outline-none focus:border-[#d8ad48]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="tm-region" className="block text-xs font-medium text-[#d8c9a9]">
                Сервер / регион
              </label>
              <select
                id="tm-region"
                value={region}
                onChange={(e) => setRegion(e.target.value as RegionCode)}
                className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm text-[#f3ecdd] focus:outline-none focus:border-[#d8ad48]"
              >
                {REGIONS.map((reg) => (
                  <option key={reg} value={reg}>
                    {reg}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tm-cap-role" className="block text-xs font-medium text-[#d8c9a9]">
                Ваша линия в составе
              </label>
              <select
                id="tm-cap-role"
                value={captainSlotRole}
                onChange={(e) => setCaptainSlotRole(e.target.value as SlotRole)}
                className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm text-[#f3ecdd] focus:outline-none focus:border-[#d8ad48]"
              >
                {SLOT_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#d8c9a9]">
              Логотип команды (если не выбран готовый слот)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {EMBLEM_PRESETS.map((preset) => {
                const selected = emblemId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setEmblemId(preset.id)}
                    className={`min-h-[48px] p-2 rounded-lg border flex items-center gap-2.5 transition-colors ${
                      selected
                        ? 'bg-[#d8ad48]/20 border-[#d8ad48] text-[#f1d581]'
                        : 'bg-[#100f0c] border-[#59452b] text-[#c9bdab] hover:text-white'
                    }`}
                  >
                    <EmblemGraphic
                      emblemId={preset.id}
                      teamTag={teamTag || 'AP'}
                      sizeClass="w-8 h-8"
                    />
                    <span className="text-xs truncate">{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-[#d8c9a9]">
              Кого ищете в состав (до 5 позиций)
            </span>
            <div className="flex flex-wrap gap-2">
              {SLOT_ROLES.map((role) => {
                const active = neededRoles.includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => toggleNeededRole(role)}
                    className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors ${
                      active
                        ? 'bg-[#d8ad48] border-[#d8ad48] text-[#211810]'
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

          <div className="space-y-1.5">
            <label htmlFor="tm-desc" className="block text-xs font-medium text-[#d8c9a9]">
              Описание команды и требования к игрокам
            </label>
            <textarea
              id="tm-desc"
              rows={3}
              maxLength={VALIDATION_LIMITS.teamDescriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="График тренировок, цели на турнир, требования по пулу чемпионов..."
              className="w-full p-3.5 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm text-[#f3ecdd] placeholder:text-[#a8987c] focus:outline-none focus:border-[#d8ad48]"
            />
          </div>

          <div className="pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#4d3c27]">
            <label className="flex items-center gap-2.5 text-sm text-[#f3ecdd] cursor-pointer">
              <input
                type="checkbox"
                checked={isRecruiting}
                onChange={(e) => setIsRecruiting(e.target.checked)}
                className="h-5 w-5 rounded accent-[#d8ad48] shrink-0"
              />
              <span>Открыть приём заявок сразу после регистрации</span>
            </label>

            <button
              type="submit"
              disabled={savingTeam}
              className="min-h-[44px] w-full sm:w-auto px-6 py-2.5 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] disabled:opacity-60 text-sm font-bold text-[#211810] transition-colors whitespace-nowrap"
            >
              {savingTeam
                ? 'Сохранение...'
                : selectedPresetTeamId
                  ? 'Занять выбранный слот'
                  : 'Создать команду'}
            </button>
          </div>
        </form>
      </div>
    );
  }

  const incomingApps = requests.filter(
    (r) => r.type === 'application' && r.teamId === player.teamId
  );
  const sentInvites = requests.filter(
    (r) => r.type === 'invite' && r.teamId === player.teamId
  );

  const handleUpdateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team) return;
    if (teamStatus === 'registered' && team.memberCount < 5) {
      onNotify(
        'error',
        'Для подтверждения участия в турнире в ростере должно быть минимум 5 игроков.'
      );
      return;
    }
    setSavingTeam(true);
    try {
      await updateTeamDetails(team.id, {
        name: teamName,
        tag: teamTag,
        emblemId,
        description,
        region,
        neededRoles,
        isRecruiting,
        status: teamStatus,
      });
      onNotify('success', 'Настройки команды обновлены.');
      await Promise.all([loadCaptainTeam(team.id), onRefresh()]);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Ошибка обновления команды.');
    } finally {
      setSavingTeam(false);
    }
  };

  const handleAddManualPlayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!team) return;
    const parsed = parseRiotIdInput(manualRiotId);
    if (!parsed) {
      onNotify(
        'error',
        'Укажите Riot ID игрока в формате Никнейм#тег (например: Player#EUW).'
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

    setAddingManual(true);
    try {
      await addManualRosterMember(team, {
        nickname: parsed.nickname,
        gameTag: parsed.gameTag,
        primaryRole: manualPrimaryRole,
        rosterSlotRole: manualSlotRole,
        rankTier: manualRank,
        mmr: manualMmr,
      });
      onNotify('success', `Игрок ${parsed.nickname} введён в состав команды.`);
      setManualRiotId('');
      await Promise.all([loadCaptainTeam(team.id), onRefresh()]);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Ошибка добавления игрока.');
    } finally {
      setAddingManual(false);
    }
  };

  const handleRoleChange = async (memberId: string, nextRole: SlotRole) => {
    if (!team) return;
    setBusyId(memberId);
    try {
      await updateRosterSlotRole(team.id, memberId, nextRole);
      setRoster((prev) =>
        prev.map((m) => (m.memberId === memberId ? { ...m, rosterSlotRole: nextRole } : m))
      );
      onNotify('success', 'Позиция игрока обновлена.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Не удалось изменить позицию.');
    } finally {
      setBusyId(null);
    }
  };

  const handleKickMember = async (member: RosterMember) => {
    if (!team) return;
    setBusyId(member.memberId);
    try {
      await removeRosterMember(team, member);
      onNotify('success', `Игрок ${member.nickname} исключён из состава.`);
      await Promise.all([loadCaptainTeam(team.id), onRefresh()]);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Ошибка исключения игрока.');
    } finally {
      setBusyId(null);
    }
  };

  const handleProcessRequest = async (
    reqItem: TeamRequest,
    nextStatus: 'accepted' | 'declined' | 'cancelled'
  ) => {
    if (!team) return;
    setBusyId(reqItem.id);
    try {
      await respondToTeamRequest(reqItem, nextStatus);
      onNotify(
        'success',
        nextStatus === 'accepted'
          ? `Игрок ${reqItem.playerNickname} принят в состав!`
          : nextStatus === 'declined'
            ? 'Заявка отклонена.'
            : 'Приглашение отменено.'
      );
      await Promise.all([loadCaptainTeam(team.id), onRefresh()]);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Не удалось обработать запрос.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDisband = async () => {
    if (!team || !player) return;
    setBusyId('disband');
    try {
      await disbandTeamAsCaptain(team, player);
      setConfirmDisband(false);
      onNotify('success', `Команда «${team.name}» освобождена.`);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Ошибка расформирования.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#59452b] pb-6">
        <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
          {team && (
            <EmblemGraphic
              emblemId={team.emblemId}
              teamId={team.id}
              teamTag={team.tag}
              sizeClass="w-14 h-14 sm:w-16 sm:h-16"
            />
          )}
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-baseline gap-2">
              <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#f3ecdd] tracking-tight truncate">
                {team?.name || player.teamName}
              </h1>
              {team && (
                <span className="font-mono text-sm font-semibold text-[#f1d581] shrink-0">
                  [{team.tag}]
                </span>
              )}
            </div>
            <p className="text-xs text-[#c9bdab]">
              Кабинет капитана · {team ? `${team.memberCount}/7 участников` : 'Загрузка...'} ·{' '}
              {team ? TEAM_STATUS_LABELS[team.status] : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('agents')}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] w-full sm:w-auto px-4 py-2.5 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] text-[#211810] text-xs font-bold transition-colors whitespace-nowrap"
        >
          <UserPlus className="w-4 h-4" />
          Найти свободных игроков
        </button>
      </div>

      {loadingTeam || !team ? (
        <div className="h-48 rounded-xl bg-[#17130f] border border-[#59452b] animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left 7 cols */}
          <div className="lg:col-span-7 space-y-6">
            <section className="bg-[#17130f] border border-[#59452b] rounded-xl p-5 sm:p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold text-[#f3ecdd]">
                  Текущий состав ({roster.length}/7)
                </h2>
                <p className="text-xs text-[#a8987c] mt-0.5">
                  Назначайте линии и управляйте слотами основы и запаса
                </p>
              </div>

              {/* Mobile Roster Cards */}
              <div className="md:hidden divide-y divide-[#4d3c27]">
                {roster.map((m) => (
                  <div key={m.memberId} className="py-3.5 first:pt-0 last:pb-0 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-[#f3ecdd] flex flex-wrap items-center gap-2">
                          <span className="truncate">{m.nickname}</span>
                          {m.roleInTeam === 'captain' && (
                            <span className="text-[11px] text-[#f1d581] font-medium">
                              Капитан
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-[11px] text-[#c9bdab] truncate">
                          {m.gameTag} {m.isManual ? '· Внесён вручную' : ''}
                        </div>
                      </div>

                      <div className="inline-flex items-center gap-1.5 text-xs text-[#d8c9a9] shrink-0">
                        <RankIcon rank={m.rankTier} className="w-4 h-4" />
                        <span>{m.rankTier}</span>
                        <span className="font-mono text-[#f1d581] ml-1">{m.mmr}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 flex-1 min-w-[160px]">
                        <RoleIcon role={m.rosterSlotRole} className="w-4 h-4 shrink-0" />
                        <select
                          aria-label={`Позиция для ${m.nickname}`}
                          value={m.rosterSlotRole}
                          disabled={busyId === m.memberId}
                          onChange={(e) =>
                            handleRoleChange(m.memberId, e.target.value as SlotRole)
                          }
                          className="w-full min-h-[40px] px-2.5 rounded-lg bg-[#100f0c] border border-[#59452b] text-xs text-[#f3ecdd] focus:outline-none focus:border-[#d8ad48]"
                        >
                          {SLOT_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {r}
                            </option>
                          ))}
                        </select>
                      </div>

                      {m.roleInTeam === 'member' && (
                        <button
                          type="button"
                          disabled={busyId === m.memberId}
                          onClick={() => handleKickMember(m)}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 rounded-lg border border-red-500/35 text-xs text-red-300 hover:bg-red-500/15 transition-colors shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Исключить
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Roster Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#4d3c27] text-[11px] text-[#a8987c] font-medium">
                      <th className="py-2 pr-3">Игрок</th>
                      <th className="py-2 px-3">Линия в составе</th>
                      <th className="py-2 px-3">Ранг</th>
                      <th className="py-2 px-3 text-right">Метки</th>
                      <th className="py-2 pl-3 text-right">Действие</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#4d3c27]/50 text-sm">
                    {roster.map((m) => (
                      <tr key={m.memberId}>
                        <td className="py-3 pr-3">
                          <div className="font-medium text-[#f3ecdd]">
                            {m.nickname}
                            {m.roleInTeam === 'captain' && (
                              <span className="ml-2 text-xs text-[#f1d581] font-normal">
                                Капитан
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-[#c9bdab]">
                            {m.gameTag} {m.isManual ? '· Внесён вручную' : ''}
                          </div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="inline-flex items-center gap-2">
                            <RoleIcon role={m.rosterSlotRole} className="w-4 h-4 shrink-0" />
                            <select
                              aria-label={`Позиция для ${m.nickname}`}
                              value={m.rosterSlotRole}
                              disabled={busyId === m.memberId}
                              onChange={(e) =>
                                handleRoleChange(m.memberId, e.target.value as SlotRole)
                              }
                              className="h-9 px-2.5 rounded-md bg-[#100f0c] border border-[#59452b] text-xs text-[#f3ecdd] focus:outline-none focus:border-[#d8ad48]"
                            >
                              {SLOT_ROLES.map((r) => (
                                <option key={r} value={r}>
                                  {r}
                                </option>
                              ))}
                            </select>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-[#d8c9a9] whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5">
                            <RankIcon rank={m.rankTier} className="w-4 h-4" />
                            <span>{m.rankTier}</span>
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs text-[#f1d581] tabular-nums whitespace-nowrap">
                          {m.mmr}
                        </td>
                        <td className="py-3 pl-3 text-right whitespace-nowrap">
                          {m.roleInTeam === 'member' ? (
                            <button
                              type="button"
                              disabled={busyId === m.memberId}
                              onClick={() => handleKickMember(m)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-red-500/30 text-xs text-red-300 hover:bg-red-500/15 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Исключить
                            </button>
                          ) : (
                            <span className="text-xs text-[#a8987c]">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Manual Player Entry */}
            <section className="bg-[#17130f] border border-[#59452b] rounded-xl p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="text-base font-semibold text-[#f3ecdd]">
                  Ввести игрока в команду вручную
                </h2>
                <p className="text-xs text-[#a8987c]">
                  Добавьте тиммейта напрямую по Riot ID (Никнейм#тег), если у него ещё нет аккаунта на сайте
                </p>
              </div>

              {team.memberCount >= VALIDATION_LIMITS.maxRosterSize ? (
                <p className="text-xs text-[#f1d581]">
                  В составе заняты все 7 слотов. Освободите место, чтобы добавить нового игрока.
                </p>
              ) : (
                <form onSubmit={handleAddManualPlayer} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="manual-riot-id"
                      className="block text-xs font-medium text-[#d8c9a9]"
                    >
                      Никнейм#тег (Riot ID) *
                    </label>
                    <input
                      id="manual-riot-id"
                      type="text"
                      required
                      minLength={4}
                      maxLength={VALIDATION_LIMITS.gameTagMax}
                      value={manualRiotId}
                      onChange={(e) => setManualRiotId(e.target.value)}
                      placeholder="Например: Player#EUW"
                      className="w-full min-h-[44px] px-3.5 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm font-mono text-[#f3ecdd] placeholder:text-[#a8987c] focus:outline-none focus:border-[#d8ad48]"
                    />
                  </div>

                  <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="space-y-1">
                      <label
                        htmlFor="manual-primary-role"
                        className="block text-[11px] text-[#a8987c]"
                      >
                        Основная роль
                      </label>
                      <select
                        id="manual-primary-role"
                        value={manualPrimaryRole}
                        onChange={(e) => setManualPrimaryRole(e.target.value as PrimaryRole)}
                        className="w-full min-h-[44px] px-2.5 rounded-lg bg-[#100f0c] border border-[#59452b] text-xs text-[#f3ecdd]"
                      >
                        {PRIMARY_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="manual-slot-role"
                        className="block text-[11px] text-[#a8987c]"
                      >
                        Слот в команде
                      </label>
                      <select
                        id="manual-slot-role"
                        value={manualSlotRole}
                        onChange={(e) => setManualSlotRole(e.target.value as SlotRole)}
                        className="w-full min-h-[44px] px-2.5 rounded-lg bg-[#100f0c] border border-[#59452b] text-xs text-[#f3ecdd]"
                      >
                        {SLOT_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="manual-rank"
                        className="block text-[11px] text-[#a8987c]"
                      >
                        Макс. ранг
                      </label>
                      <select
                        id="manual-rank"
                        value={manualRank}
                        onChange={(e) => setManualRank(e.target.value as RankTier)}
                        className="w-full min-h-[44px] px-2.5 rounded-lg bg-[#100f0c] border border-[#59452b] text-xs text-[#f3ecdd]"
                      >
                        {RANK_TIERS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="manual-mmr"
                        className="block text-[11px] text-[#a8987c]"
                      >
                        Метки / LP
                      </label>
                      <input
                        id="manual-mmr"
                        type="number"
                        min={VALIDATION_LIMITS.mmrMin}
                        max={VALIDATION_LIMITS.mmrMax}
                        value={manualMmr}
                        onChange={(e) => setManualMmr(Number(e.target.value))}
                        className="w-full min-h-[44px] px-3 rounded-lg bg-[#100f0c] border border-[#59452b] text-xs font-mono tabular-nums text-[#f3ecdd]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={addingManual}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] w-full sm:w-auto px-5 py-2 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] disabled:opacity-60 text-xs font-bold text-[#211810] transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      {addingManual ? 'Добавление...' : 'Добавить в состав'}
                    </button>
                  </div>
                </form>
              )}
            </section>

            {/* Incoming Applications & Sent Invites */}
            <section className="bg-[#17130f] border border-[#59452b] rounded-xl p-5 sm:p-6 space-y-5">
              <div className="space-y-3">
                <h2 className="text-base font-semibold text-[#f3ecdd]">
                  Заявки от игроков ({incomingApps.length})
                </h2>

                {incomingApps.length === 0 ? (
                  <p className="text-xs text-[#a8987c]">
                    Новых заявок на вступление в команду пока нет.
                  </p>
                ) : (
                  <div className="divide-y divide-[#4d3c27]">
                    {incomingApps.map((app) => (
                      <div key={app.id} className="py-3.5 first:pt-0 last:pb-0 space-y-2.5">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-[#f3ecdd] truncate">
                              {app.playerNickname}
                            </div>
                            <div className="text-xs text-[#c9bdab] flex flex-wrap items-center gap-x-2 gap-y-1 mt-0.5">
                              <span className="inline-flex items-center gap-1">
                                Запрашивает: <RoleIcon role={app.desiredRole} className="w-3.5 h-3.5" />
                                {app.desiredRole}
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                Осн: <RoleIcon role={app.playerRole} className="w-3.5 h-3.5" />
                                {app.playerRole}
                              </span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <RankIcon rank={app.playerRank} className="w-3.5 h-3.5" />
                                {app.playerRank} ({app.playerMmr})
                              </span>
                            </div>
                          </div>

                          {app.status === 'pending' ? (
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={
                                  busyId === app.id ||
                                  team.memberCount >= VALIDATION_LIMITS.maxRosterSize
                                }
                                onClick={() => handleProcessRequest(app, 'accepted')}
                                className="inline-flex items-center justify-center gap-1 min-h-[40px] px-3.5 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-xs font-semibold text-white"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Принять
                              </button>
                              <button
                                type="button"
                                disabled={busyId === app.id}
                                onClick={() => handleProcessRequest(app, 'declined')}
                                className="inline-flex items-center justify-center gap-1 min-h-[40px] px-3.5 py-1.5 rounded-md border border-[#59452b] text-xs text-[#c9bdab] hover:text-white"
                              >
                                <X className="w-3.5 h-3.5" />
                                Отклонить
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-[#a8987c]">
                              {app.status === 'accepted'
                                ? 'Принята'
                                : app.status === 'declined'
                                  ? 'Отклонена'
                                  : 'Отозвана'}
                            </span>
                          )}
                        </div>
                        {app.message && (
                          <p className="text-xs text-[#d8c9a9] leading-relaxed">{app.message}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {sentInvites.length > 0 && (
                <div className="border-t border-[#4d3c27] pt-4 space-y-3">
                  <h3 className="text-sm font-semibold text-[#f3ecdd]">
                    Отправленные приглашения ({sentInvites.length})
                  </h3>
                  <div className="divide-y divide-[#4d3c27]/50">
                    {sentInvites.map((inv) => (
                      <div
                        key={inv.id}
                        className="py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="text-[#f3ecdd] font-medium">
                            {inv.playerNickname}
                          </span>
                          <span className="text-[#c9bdab] ml-2 inline-flex items-center gap-1">
                            <RoleIcon role={inv.desiredRole} className="w-3.5 h-3.5" />
                            <span>
                              {inv.desiredRole} ·{' '}
                              {inv.status === 'pending'
                                ? 'Ожидает ответа'
                                : inv.status === 'accepted'
                                  ? 'Принято'
                                  : inv.status === 'declined'
                                    ? 'Отклонено'
                                    : 'Отменено'}
                            </span>
                          </span>
                        </div>
                        {inv.status === 'pending' && (
                          <button
                            type="button"
                            disabled={busyId === inv.id}
                            onClick={() => handleProcessRequest(inv, 'cancelled')}
                            className="min-h-[38px] px-3 py-1 rounded border border-[#59452b] text-[#c9bdab] hover:text-white shrink-0"
                          >
                            Отменить
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* Right 5 cols: Team Settings & Disband */}
          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleUpdateTeam}
              className="bg-[#17130f] border border-[#59452b] rounded-xl p-5 sm:p-6 space-y-5"
            >
              <h2 className="text-base font-semibold text-[#f3ecdd] border-b border-[#4d3c27] pb-3">
                Настройки и заявка на турнир
              </h2>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2 space-y-1">
                  <label htmlFor="edit-tm-name" className="text-xs text-[#d8c9a9]">
                    Название
                  </label>
                  <input
                    id="edit-tm-name"
                    type="text"
                    required
                    minLength={VALIDATION_LIMITS.teamNameMin}
                    maxLength={VALIDATION_LIMITS.teamNameMax}
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm text-[#f3ecdd]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="edit-tm-tag" className="text-xs text-[#d8c9a9]">
                    Тег
                  </label>
                  <input
                    id="edit-tm-tag"
                    type="text"
                    required
                    minLength={VALIDATION_LIMITS.teamTagMin}
                    maxLength={VALIDATION_LIMITS.teamTagMax}
                    value={teamTag}
                    onChange={(e) => setTeamTag(e.target.value.toUpperCase())}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm font-mono uppercase text-[#f3ecdd]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="edit-tm-reg" className="text-xs text-[#d8c9a9]">
                    Регион
                  </label>
                  <select
                    id="edit-tm-reg"
                    value={region}
                    onChange={(e) => setRegion(e.target.value as RegionCode)}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm text-[#f3ecdd]"
                  >
                    {REGIONS.map((reg) => (
                      <option key={reg} value={reg}>
                        {reg}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="edit-tm-status" className="text-xs text-[#d8c9a9]">
                    Статус турнира
                  </label>
                  <select
                    id="edit-tm-status"
                    value={teamStatus}
                    onChange={(e) => setTeamStatus(e.target.value as TeamStatus)}
                    className="w-full min-h-[42px] px-3 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm text-[#f3ecdd]"
                  >
                    <option value="forming">Формирование состава</option>
                    <option value="ready">Состав укомплектован</option>
                    <option value="registered">Заявлена на турнир</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs text-[#d8c9a9]">Логотип команды</span>
                <div className="grid grid-cols-2 gap-2">
                  {EMBLEM_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setEmblemId(preset.id)}
                      className={`min-h-[42px] p-2 rounded-lg border flex items-center gap-2 text-xs transition-colors ${
                        emblemId === preset.id
                          ? 'bg-[#d8ad48]/20 border-[#d8ad48] text-[#f1d581]'
                          : 'bg-[#100f0c] border-[#59452b] text-[#c9bdab] hover:text-white'
                      }`}
                    >
                      <EmblemGraphic
                        emblemId={preset.id}
                        teamTag={teamTag}
                        sizeClass="w-7 h-7"
                      />
                      <span className="truncate">{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-xs text-[#d8c9a9]">Ищем линии</span>
                <div className="flex flex-wrap gap-1.5">
                  {SLOT_ROLES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => toggleNeededRole(r)}
                      className={`min-h-[38px] px-2.5 py-1 rounded text-xs border inline-flex items-center gap-1.5 transition-colors ${
                        neededRoles.includes(r)
                          ? 'bg-[#d8ad48] border-[#d8ad48] text-[#211810] font-semibold'
                          : 'bg-[#100f0c] border-[#59452b] text-[#c9bdab] hover:text-white'
                      }`}
                    >
                      <RoleIcon role={r} className="w-3.5 h-3.5" />
                      <span>{r}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="edit-tm-desc" className="text-xs text-[#d8c9a9]">
                  Описание
                </label>
                <textarea
                  id="edit-tm-desc"
                  rows={3}
                  maxLength={320}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm text-[#f3ecdd]"
                />
              </div>

              <label className="flex items-center gap-2.5 text-xs text-[#f3ecdd] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRecruiting}
                  onChange={(e) => setIsRecruiting(e.target.checked)}
                  className="h-5 w-5 rounded accent-[#d8ad48] shrink-0"
                />
                <span>Открытый набор (кнопка «Подать заявку» видна в реестре)</span>
              </label>

              <button
                type="submit"
                disabled={savingTeam}
                className="w-full min-h-[44px] py-2.5 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] disabled:opacity-60 text-sm font-bold text-[#211810] transition-colors"
              >
                {savingTeam ? 'Сохранение...' : 'Сохранить настройки команды'}
              </button>
            </form>

            {/* Disband Panel */}
            <section className="bg-[#17130f] border border-[#59452b] rounded-xl p-5 sm:p-6 space-y-3">
              <h3 className="text-sm font-semibold text-[#f3ecdd]">Освободить слот команды</h3>
              {team.memberCount > 1 ? (
                <p className="text-xs text-[#a8987c] leading-relaxed">
                  Чтобы освободить команду, сначала исключите остальных участников из
                  списка состава (остаться должен только капитан).
                </p>
              ) : !confirmDisband ? (
                <button
                  type="button"
                  onClick={() => setConfirmDisband(true)}
                  className="min-h-[42px] w-full sm:w-auto px-4 py-2 rounded-lg border border-red-500/35 bg-red-500/10 hover:bg-red-500/20 text-xs font-medium text-red-300 transition-colors"
                >
                  Освободить / расформировать команду
                </button>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-red-300">
                    Подтвердить удаление команды «{team.name}»? Это действие необратимо.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyId === 'disband'}
                      onClick={handleDisband}
                      className="min-h-[40px] px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white"
                    >
                      {busyId === 'disband' ? 'Удаление...' : 'Да, освободить'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDisband(false)}
                      className="min-h-[40px] px-4 py-2 rounded-lg border border-[#59452b] text-xs text-[#c9bdab]"
                    >
                      Отмена
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

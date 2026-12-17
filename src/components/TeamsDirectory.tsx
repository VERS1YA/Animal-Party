import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Crown, Search, Send, Users, X } from 'lucide-react';
import { fetchTeamRoster, sendTeamApplication } from '../services/tournamentService';
import {
  PRESET_TOURNAMENT_TEAMS,
  SLOT_ROLES,
  TEAM_STATUS_LABELS,
  type AppSection,
  type PlayerProfile,
  type PresetTournamentTeam,
  type RosterMember,
  type SlotRole,
  type Team,
} from '../types/tournament';
import { EmblemGraphic } from './EmblemGraphic';
import { RankIcon, RoleIcon } from './GameIcons';

interface TeamsDirectoryProps {
  teams: Team[];
  loading: boolean;
  player: PlayerProfile | null;
  onNavigate: (section: AppSection) => void;
  onClaimPresetTeam: (presetId: string) => void;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

type TeamFilter = 'all' | 'available' | 'recruiting' | 'registered';

interface UnifiedTeamSlot {
  id: string;
  preset: PresetTournamentTeam | null;
  liveTeam: Team | null;
  name: string;
  tag: string;
  isReserve: boolean;
  reserveLabel?: string;
}

export function TeamsDirectory({
  teams,
  loading,
  player,
  onNavigate,
  onClaimPresetTeam,
  onRefresh,
  onNotify,
}: TeamsDirectoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<TeamFilter>('all');

  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);
  const [rostersMap, setRostersMap] = useState<Record<string, RosterMember[]>>({});
  const [loadingRosterId, setLoadingRosterId] = useState<string | null>(null);

  const [applyingTeam, setApplyingTeam] = useState<Team | null>(null);
  const [desiredRole, setDesiredRole] = useState<SlotRole>('Мид');
  const [appMessage, setAppMessage] = useState('');
  const [submittingApp, setSubmittingApp] = useState(false);

  const unifiedSlots = useMemo<UnifiedTeamSlot[]>(() => {
    const liveById = new Map(teams.map((t) => [t.id, t]));
    const presetIds = new Set(PRESET_TOURNAMENT_TEAMS.map((p) => p.id));

    const presetRows: UnifiedTeamSlot[] = PRESET_TOURNAMENT_TEAMS.map((preset) => {
      const live = liveById.get(preset.id) || null;
      return {
        id: preset.id,
        preset,
        liveTeam: live,
        name: live ? live.name : preset.name,
        tag: live ? live.tag : preset.tag,
        isReserve: preset.isReserve,
        reserveLabel: preset.reserveLabel,
      };
    });

    const customRows: UnifiedTeamSlot[] = teams
      .filter((t) => !presetIds.has(t.id))
      .map((live) => ({
        id: live.id,
        preset: null,
        liveTeam: live,
        name: live.name,
        tag: live.tag,
        isReserve: false,
      }));

    return [...presetRows, ...customRows];
  }, [teams]);

  const filteredSlots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unifiedSlots.filter((slot) => {
      if (filter === 'available' && slot.liveTeam !== null) return false;
      if (
        filter === 'recruiting' &&
        (!slot.liveTeam || !slot.liveTeam.isRecruiting || slot.liveTeam.memberCount >= 7)
      ) {
        return false;
      }
      if (filter === 'registered' && slot.liveTeam?.status !== 'registered') return false;
      if (!q) return true;
      return (
        slot.name.toLowerCase().includes(q) ||
        slot.tag.toLowerCase().includes(q) ||
        (slot.liveTeam?.captainNickname.toLowerCase().includes(q) ?? false)
      );
    });
  }, [unifiedSlots, filter, searchQuery]);

  const handleToggleRoster = async (teamId: string) => {
    if (expandedTeamId === teamId) {
      setExpandedTeamId(null);
      return;
    }
    setExpandedTeamId(teamId);
    if (!rostersMap[teamId]) {
      setLoadingRosterId(teamId);
      try {
        const list = await fetchTeamRoster(teamId);
        setRostersMap((prev) => ({ ...prev, [teamId]: list }));
      } catch (err) {
        onNotify(
          'error',
          err instanceof Error ? err.message : 'Не удалось загрузить состав команды.'
        );
      } finally {
        setLoadingRosterId(null);
      }
    }
  };

  const openApplyModal = (team: Team) => {
    if (!player) {
      onNotify('error', 'Сначала создайте профиль игрока в кабинете.');
      onNavigate('player');
      return;
    }
    if (player.teamId !== '') {
      onNotify('error', `Вы уже состоите в команде «${player.teamName}».`);
      return;
    }
    setApplyingTeam(team);
    setDesiredRole(player.primaryRole);
    setAppMessage('');
  };

  const handleSendApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyingTeam || !player) return;
    setSubmittingApp(true);
    try {
      await sendTeamApplication(applyingTeam, player, desiredRole, appMessage);
      onNotify('success', `Заявка в команду «${applyingTeam.name}» отправлена капитану.`);
      setApplyingTeam(null);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Ошибка отправки заявки.');
    } finally {
      setSubmittingApp(false);
    }
  };

  const freeSlotsCount = unifiedSlots.filter((s) => !s.liveTeam).length;

  return (
    <div className="space-y-7 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#59452b] pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#f3ecdd] tracking-tight">
            Команды Animal Party (10 + 5 резерв)
          </h1>
          <p className="text-sm text-[#bdae92]">
            Готовые слоты команд турнира — свободных слотов: {freeSlotsCount}. Капитаны занимают команду, а игроки подают заявки в состав.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('captain')}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] text-[#211810] text-sm font-bold transition-colors whitespace-nowrap shrink-0"
        >
          {player?.teamRole === 'captain' ? 'Мой состав' : 'Кабинет капитана'}
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="grid grid-cols-2 sm:inline-flex sm:flex-wrap items-center gap-1 p-1 bg-[#17130f] border border-[#59452b] rounded-lg">
          {(
            [
              { id: 'all', label: `Все (${unifiedSlots.length})` },
              { id: 'available', label: `Свободные (${freeSlotsCount})` },
              { id: 'recruiting', label: 'Идёт набор' },
              { id: 'registered', label: 'Заявлены' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[40px] px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-[#d8ad48] text-[#211810]'
                  : 'text-[#c9bdab] hover:text-[#f3ecdd]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[#a8987c] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Найти команду или тег..."
            className="w-full min-h-[44px] pl-9 pr-3 rounded-lg bg-[#17130f] border border-[#59452b] text-sm text-[#f3ecdd] placeholder:text-[#a8987c] focus:outline-none focus:border-[#d8ad48]"
          />
        </div>
      </div>

      {/* Loading / List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-28 rounded-xl bg-[#17130f] border border-[#59452b] animate-pulse"
            />
          ))}
        </div>
      ) : filteredSlots.length === 0 ? (
        <div className="bg-[#17130f] border border-[#59452b] rounded-xl p-8 sm:p-10 text-center space-y-3">
          <Users className="w-10 h-10 text-[#a8987c] mx-auto" />
          <h2 className="text-lg font-semibold text-[#f3ecdd]">Команды не найдены</h2>
          <p className="text-sm text-[#bdae92]">
            Измените параметры поиска или переключите вкладку фильтра.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSlots.map((slot) => {
            const team = slot.liveTeam;
            const isExpanded = team ? expandedTeamId === team.id : false;
            const roster = team ? rostersMap[team.id] ?? [] : [];
            const canApply =
              Boolean(team) &&
              team!.isRecruiting &&
              team!.memberCount < 7 &&
              (!player || player.teamId === '');
            const canClaim = !team && (!player || player.teamId === '');

            return (
              <article
                key={slot.id}
                className="bg-gradient-to-br from-[#211a12] to-[#17130f] border border-[#59452b] hover:border-[#d8ad48]/70 rounded-xl overflow-hidden transition-colors"
              >
                <div className="p-4 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5">
                  <div className="flex items-start gap-3.5 sm:gap-4 min-w-0">
                    <EmblemGraphic
                      emblemId={team ? team.emblemId : slot.preset?.emblemId || 'blood_fox'}
                      teamId={slot.id}
                      teamTag={slot.tag}
                      sizeClass="w-14 h-14 sm:w-16 sm:h-16"
                    />
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h2 className="text-base sm:text-lg font-semibold text-[#f3ecdd] truncate">
                          {slot.name}
                        </h2>
                        <span className="font-mono text-xs font-semibold text-[#f1d581]">
                          [{slot.tag}]
                        </span>
                        {slot.isReserve && (
                          <span className="text-xs text-[#a8987c]">
                            · {slot.reserveLabel || 'Резерв'}
                          </span>
                        )}
                      </div>

                      {team ? (
                        <>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#c9bdab]">
                            <span>Регион {team.region}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums text-[#f3ecdd]">
                              {team.memberCount}/7 игроков
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>Капитан {team.captainNickname}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                team.status === 'registered'
                                  ? 'text-emerald-400 font-medium'
                                  : 'text-[#d8c9a9]'
                              }
                            >
                              {TEAM_STATUS_LABELS[team.status]}
                            </span>
                          </div>

                          {team.description && (
                            <p className="text-sm text-[#d8c9a9] line-clamp-2 pt-0.5">
                              {team.description}
                            </p>
                          )}

                          {team.isRecruiting && team.neededRoles.length > 0 && (
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[#bdae92] pt-0.5">
                              <span>Нужны роли:</span>
                              {team.neededRoles.map((role) => (
                                <span
                                  key={role}
                                  className="inline-flex items-center gap-1 text-[#f1d581] font-medium"
                                >
                                  <RoleIcon role={role} className="w-3.5 h-3.5" />
                                  {role}
                                </span>
                              ))}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#c9bdab]">
                            <span className="text-emerald-400 font-medium">
                              Свободный слот команды
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>5 основных + 2 запасных</span>
                          </div>
                          <p className="text-xs text-[#a8987c]">
                            Команда ещё не занята капитаном. Нажмите кнопку, чтобы занять этот слот и собрать ростер.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
                    {team ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleToggleRoster(team.id)}
                          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg border border-[#745b36] bg-[#17130f] hover:bg-[#2a2117] text-xs font-medium text-[#f3ecdd] transition-colors whitespace-nowrap"
                        >
                          Состав ({team.memberCount})
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>

                        {canApply && (
                          <button
                            type="button"
                            onClick={() => openApplyModal(team)}
                            className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] text-xs font-bold text-[#211810] transition-colors whitespace-nowrap"
                          >
                            <Send className="w-3.5 h-3.5" />
                            Подать заявку
                          </button>
                        )}
                      </>
                    ) : canClaim ? (
                      <button
                        type="button"
                        onClick={() => onClaimPresetTeam(slot.id)}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2.5 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] text-xs font-bold text-[#211810] transition-colors whitespace-nowrap"
                      >
                        <Crown className="w-3.5 h-3.5" />
                        Занять слот капитаном
                      </button>
                    ) : (
                      <span className="text-xs text-[#a8987c]">
                        Доступно игрокам без команды
                      </span>
                    )}
                  </div>
                </div>

                {/* Expanded Roster: Cards on Mobile, Table on Desktop */}
                {isExpanded && team && (
                  <div className="border-t border-[#59452b] bg-[#100f0c]/70 px-4 sm:px-6 py-4">
                    {loadingRosterId === team.id ? (
                      <div className="text-xs text-[#bdae92] py-3">Загрузка состава...</div>
                    ) : roster.length === 0 ? (
                      <div className="text-xs text-[#bdae92] py-3">
                        Информация о составе пока недоступна.
                      </div>
                    ) : (
                      <>
                        {/* Mobile cards */}
                        <div className="sm:hidden space-y-2.5">
                          {roster.map((m) => (
                            <div
                              key={m.memberId}
                              className="p-3 rounded-lg bg-[#17130f] border border-[#4d3c27] flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="text-sm font-medium text-[#f3ecdd] truncate">
                                  {m.nickname}
                                  {m.roleInTeam === 'captain' && (
                                    <span className="ml-1.5 text-xs text-[#f1d581]">Капитан</span>
                                  )}
                                </div>
                                <div className="font-mono text-[11px] text-[#c9bdab] truncate">
                                  {m.gameTag}
                                </div>
                              </div>
                              <div className="text-right shrink-0 space-y-0.5">
                                <div className="inline-flex items-center gap-1 text-xs text-[#f3ecdd]">
                                  <RoleIcon role={m.rosterSlotRole} className="w-3.5 h-3.5" />
                                  {m.rosterSlotRole}
                                </div>
                                <div className="flex items-center justify-end gap-1 text-[11px] text-[#f1d581] font-mono tabular-nums">
                                  <RankIcon rank={m.rankTier} className="w-4 h-4" />
                                  {m.rankTier} · {m.mmr}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Desktop table */}
                        <div className="hidden sm:block overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="border-b border-[#4d3c27] text-[11px] text-[#a8987c] font-medium">
                                <th className="py-2 pr-4">Игрок</th>
                                <th className="py-2 px-4">Riot ID</th>
                                <th className="py-2 px-4">Роль</th>
                                <th className="py-2 px-4">Макс. ранг</th>
                                <th className="py-2 pl-4 text-right">LP</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#4d3c27]/40 text-sm">
                              {roster.map((m) => (
                                <tr key={m.memberId} className="hover:bg-white/[0.02]">
                                  <td className="py-2.5 pr-4 font-medium text-[#f3ecdd] whitespace-nowrap">
                                    {m.nickname}
                                    {m.roleInTeam === 'captain' && (
                                      <span className="ml-2 text-xs text-[#f1d581] font-normal">
                                        Капитан
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-4 font-mono text-xs text-[#c9bdab] whitespace-nowrap">
                                    {m.gameTag}
                                  </td>
                                  <td className="py-2.5 px-4 text-[#d8c9a9] whitespace-nowrap">
                                    <span className="inline-flex items-center gap-1.5">
                                      <RoleIcon role={m.rosterSlotRole} className="w-4 h-4" />
                                      {m.rosterSlotRole}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-4 text-[#d8c9a9] whitespace-nowrap">
                                    <span className="inline-flex items-center gap-1.5">
                                      <RankIcon rank={m.rankTier} className="w-4 h-4" />
                                      {m.rankTier}
                                    </span>
                                  </td>
                                  <td className="py-2.5 pl-4 text-right font-mono text-xs text-[#f1d581] tabular-nums whitespace-nowrap">
                                    {m.mmr}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Application Modal */}
      {applyingTeam && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-modal-title"
        >
          <div className="w-full max-w-md bg-[#17130f] border border-[#745b36] rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 id="apply-modal-title" className="text-lg font-semibold text-[#f3ecdd] truncate">
                  Заявка в команду «{applyingTeam.name}»
                </h2>
                <p className="text-xs text-[#c9bdab] mt-1">
                  Капитан: {applyingTeam.captainNickname} · [{applyingTeam.tag}]
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApplyingTeam(null)}
                aria-label="Закрыть окно"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#c9bdab] hover:text-white hover:bg-white/5 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendApplication} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="apply-role"
                  className="block text-xs font-medium text-[#d8c9a9]"
                >
                  Желаемая позиция в составе
                </label>
                <select
                  id="apply-role"
                  value={desiredRole}
                  onChange={(e) => setDesiredRole(e.target.value as SlotRole)}
                  className="w-full min-h-[44px] px-3 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm text-[#f3ecdd] focus:outline-none focus:border-[#d8ad48]"
                >
                  {SLOT_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="apply-msg"
                  className="block text-xs font-medium text-[#d8c9a9]"
                >
                  Сопроводительное сообщение (прайм-тайм, пул чемпионов, контакт)
                </label>
                <textarea
                  id="apply-msg"
                  rows={3}
                  maxLength={300}
                  value={appMessage}
                  onChange={(e) => setAppMessage(e.target.value)}
                  placeholder="Например: играю с 19:00 МСК, Telegram @username..."
                  className="w-full p-3 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm text-[#f3ecdd] placeholder:text-[#a8987c] focus:outline-none focus:border-[#d8ad48]"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setApplyingTeam(null)}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-[#59452b] text-xs font-medium text-[#c9bdab] hover:text-white"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={submittingApp}
                  className="min-h-[42px] px-5 py-2 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] disabled:opacity-60 text-xs font-bold text-[#211810] transition-colors"
                >
                  {submittingApp ? 'Отправка...' : 'Отправить заявку'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

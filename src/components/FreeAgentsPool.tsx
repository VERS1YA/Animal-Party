import { useMemo, useState } from 'react';
import { Search, UserPlus, Users, X } from 'lucide-react';
import { sendTeamInvite } from '../services/tournamentService';
import {
  AVATAR_PRESETS,
  PRIMARY_ROLES,
  RANK_TIERS,
  SLOT_ROLES,
  type AppSection,
  type PlayerProfile,
  type SlotRole,
  type Team,
} from '../types/tournament';
import { RankIcon, RoleIcon } from './GameIcons';

interface FreeAgentsPoolProps {
  freeAgents: PlayerProfile[];
  loading: boolean;
  currentPlayer: PlayerProfile | null;
  captainTeam: Team | null;
  onNavigate: (section: AppSection) => void;
  onRefresh: () => Promise<void>;
  onNotify: (type: 'success' | 'error', text: string) => void;
}

export function FreeAgentsPool({
  freeAgents,
  loading,
  currentPlayer,
  captainTeam,
  onNavigate,
  onRefresh,
  onNotify,
}: FreeAgentsPoolProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [rankFilter, setRankFilter] = useState<string>('ALL');

  const [invitingAgent, setInvitingAgent] = useState<PlayerProfile | null>(null);
  const [inviteSlotRole, setInviteSlotRole] = useState<SlotRole>('Мид');
  const [inviteMsg, setInviteMsg] = useState('');
  const [submittingInvite, setSubmittingInvite] = useState(false);

  const filteredAgents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return freeAgents
      .filter((agent) => {
        if (roleFilter !== 'ALL' && agent.primaryRole !== roleFilter) return false;
        if (rankFilter !== 'ALL' && agent.rankTier !== rankFilter) return false;
        if (!q) return true;
        return (
          agent.nickname.toLowerCase().includes(q) ||
          agent.gameTag.toLowerCase().includes(q) ||
          agent.bio.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.mmr - a.mmr);
  }, [freeAgents, roleFilter, rankFilter, searchQuery]);

  const isCaptainWithSpace =
    Boolean(captainTeam) && (captainTeam?.memberCount ?? 7) < 7;

  const openInviteModal = (agent: PlayerProfile) => {
    if (!captainTeam) {
      onNotify('error', 'Приглашать игроков может только капитан созданной команды.');
      onNavigate('captain');
      return;
    }
    if (captainTeam.memberCount >= 7) {
      onNotify('error', 'В вашем составе уже максимальное количество игроков (7).');
      return;
    }
    setInvitingAgent(agent);
    setInviteSlotRole(agent.primaryRole);
    setInviteMsg('');
  };

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!captainTeam || !invitingAgent) return;
    setSubmittingInvite(true);
    try {
      await sendTeamInvite(captainTeam, invitingAgent, inviteSlotRole, inviteMsg);
      onNotify(
        'success',
        `Приглашение игроку ${invitingAgent.nickname} отправлено.`
      );
      setInvitingAgent(null);
      await onRefresh();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Не удалось отправить приглашение.');
    } finally {
      setSubmittingInvite(false);
    }
  };

  return (
    <div className="space-y-7 sm:space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#59452b] pb-6">
        <div className="space-y-1.5">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#f3ecdd] tracking-tight">
            Пул свободных игроков
          </h1>
          <p className="text-sm text-[#bdae92]">
            Кандидаты в поиске команды на Animal Party. Капитаны могут отправлять прямые приглашения в ростер.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('player')}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] w-full sm:w-auto px-4 py-2.5 rounded-lg border border-[#745b36] bg-[#211a12] hover:bg-[#2c2217] text-[#f1d581] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          {currentPlayer?.isFreeAgent ? 'Моя анкета в пуле' : 'Разместить свою анкету'}
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#17130f] border border-[#59452b] rounded-lg">
            <button
              type="button"
              onClick={() => setRoleFilter('ALL')}
              className={`min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                roleFilter === 'ALL'
                  ? 'bg-[#d8ad48] text-[#211810]'
                  : 'text-[#c9bdab] hover:text-[#f3ecdd]'
              }`}
            >
              Все роли
            </button>
            {PRIMARY_ROLES.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setRoleFilter(role)}
                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  roleFilter === role
                    ? 'bg-[#d8ad48] text-[#211810]'
                    : 'text-[#c9bdab] hover:text-[#f3ecdd]'
                }`}
              >
                <RoleIcon role={role} className="w-3.5 h-3.5" />
                {role}
              </button>
            ))}
          </div>

          <select
            value={rankFilter}
            onChange={(e) => setRankFilter(e.target.value)}
            aria-label="Фильтр по рангу"
            className="min-h-[42px] px-3 rounded-lg bg-[#17130f] border border-[#59452b] text-xs font-medium text-[#f3ecdd] focus:outline-none focus:border-[#d8ad48]"
          >
            <option value="ALL">Любой ранг</option>
            {RANK_TIERS.map((rank) => (
              <option key={rank} value={rank}>
                {rank}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[#a8987c] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Никнейм#тег, чемпионы..."
            className="w-full min-h-[44px] pl-9 pr-3 rounded-lg bg-[#17130f] border border-[#59452b] text-sm text-[#f3ecdd] placeholder:text-[#a8987c] focus:outline-none focus:border-[#d8ad48]"
          />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-36 rounded-xl bg-[#17130f] border border-[#59452b] animate-pulse"
            />
          ))}
        </div>
      ) : filteredAgents.length === 0 ? (
        <div className="bg-[#17130f] border border-[#59452b] rounded-xl p-8 sm:p-10 text-center space-y-4">
          <Users className="w-10 h-10 text-[#a8987c] mx-auto" />
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-[#f3ecdd]">
              Свободные игроки не найдены
            </h2>
            <p className="text-sm text-[#bdae92]">
              {freeAgents.length === 0
                ? 'Сейчас в пуле нет активных анкет. Вы можете первым открыть свой профиль для команд.'
                : 'Попробуйте выбрать другую роль или сбросить фильтр по рангу.'}
            </p>
          </div>
          {freeAgents.length === 0 && (
            <button
              type="button"
              onClick={() => onNavigate('player')}
              className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] text-[#211810] text-sm font-bold transition-colors"
            >
              Перейти в кабинет игрока
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredAgents.map((agent) => {
            const avatar =
              AVATAR_PRESETS.find((a) => a.id === agent.avatarId) || AVATAR_PRESETS[0];
            const isSelf = currentPlayer?.uid === agent.uid;

            return (
              <article
                key={agent.uid}
                className="bg-gradient-to-br from-[#211a12] to-[#17130f] border border-[#59452b] hover:border-[#d8ad48]/70 rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-lg ${avatar.bg} ${avatar.text} border ${avatar.border} flex items-center justify-center font-display text-lg font-bold shrink-0`}
                    >
                      {agent.nickname.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <h2 className="text-base font-semibold text-[#f3ecdd] truncate">
                          {agent.nickname}
                        </h2>
                        <span className="font-mono text-xs text-[#c9bdab] truncate">
                          {agent.gameTag}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#c9bdab]">
                        <span className="inline-flex items-center gap-1 text-[#f3ecdd] font-medium">
                          <RoleIcon role={agent.primaryRole} className="w-3.5 h-3.5" />
                          {agent.primaryRole}
                        </span>
                        <span aria-hidden="true">/</span>
                        <span>{agent.secondaryRole}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <RankIcon rank={agent.rankTier} className="w-4 h-4" />
                          {agent.rankTier}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-[#f1d581]">
                          {agent.mmr} LP
                        </span>
                      </div>
                    </div>
                  </div>

                  {isSelf && (
                    <span className="text-xs font-medium text-emerald-400 shrink-0">
                      Ваш профиль
                    </span>
                  )}
                </div>

                {agent.bio ? (
                  <p className="text-sm text-[#d8c9a9] leading-relaxed line-clamp-2">
                    {agent.bio}
                  </p>
                ) : (
                  <p className="text-xs text-[#a8987c]">
                    Описание не заполнено
                  </p>
                )}

                <div className="pt-3 border-t border-[#4d3c27]/60 flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#bdae92]">Готов к вступлению в состав</span>
                  {isCaptainWithSpace && !isSelf ? (
                    <button
                      type="button"
                      onClick={() => openInviteModal(agent)}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[40px] w-full sm:w-auto px-3.5 py-2 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] text-xs font-bold text-[#211810] transition-colors whitespace-nowrap"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Пригласить в команду
                    </button>
                  ) : !isSelf && !captainTeam ? (
                    <button
                      type="button"
                      onClick={() => onNavigate('captain')}
                      className="text-xs font-medium text-[#f1d581] hover:text-white transition-colors whitespace-nowrap"
                    >
                      Создайте команду для приглашения →
                    </button>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Invite Modal */}
      {invitingAgent && captainTeam && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="invite-modal-title"
        >
          <div className="w-full max-w-md bg-[#17130f] border border-[#745b36] rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 id="invite-modal-title" className="text-lg font-semibold text-[#f3ecdd] truncate">
                  Пригласить игрока {invitingAgent.nickname}
                </h2>
                <p className="text-xs text-[#c9bdab] mt-1">
                  В команду «{captainTeam.name}» [{captainTeam.tag}]
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInvitingAgent(null)}
                aria-label="Закрыть окно"
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-[#c9bdab] hover:text-white hover:bg-white/5 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendInvite} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="invite-role"
                  className="block text-xs font-medium text-[#d8c9a9]"
                >
                  Предлагаемая позиция в ростере
                </label>
                <select
                  id="invite-role"
                  value={inviteSlotRole}
                  onChange={(e) => setInviteSlotRole(e.target.value as SlotRole)}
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
                  htmlFor="invite-msg"
                  className="block text-xs font-medium text-[#d8c9a9]"
                >
                  Сообщение кандидату
                </label>
                <textarea
                  id="invite-msg"
                  rows={3}
                  maxLength={300}
                  value={inviteMsg}
                  onChange={(e) => setInviteMsg(e.target.value)}
                  placeholder="Расскажите о расписании тренировок или оставьте контакт..."
                  className="w-full p-3 rounded-lg bg-[#100f0c] border border-[#59452b] text-sm text-[#f3ecdd] placeholder:text-[#a8987c] focus:outline-none focus:border-[#d8ad48]"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setInvitingAgent(null)}
                  className="min-h-[42px] px-4 py-2 rounded-lg border border-[#59452b] text-xs font-medium text-[#c9bdab] hover:text-white"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={submittingInvite}
                  className="min-h-[42px] px-5 py-2 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] disabled:opacity-60 text-xs font-bold text-[#211810] transition-colors"
                >
                  {submittingInvite ? 'Отправка...' : 'Отправить приглашение'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

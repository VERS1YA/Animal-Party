import { useState } from 'react';
import { ArrowRight, BookOpen, Calendar, ExternalLink, Trophy } from 'lucide-react';
import {
  LOL_SPLASH_ARTS,
  PRESET_TOURNAMENT_TEAMS,
  SOCIAL_LINKS,
  TOURNAMENT_SCHEDULE,
  type AppSection,
  type PlayerProfile,
  type Team,
} from '../types/tournament';
import { EmblemGraphic } from './EmblemGraphic';

interface OverviewSectionProps {
  teams: Team[];
  freeAgents: PlayerProfile[];
  player: PlayerProfile | null;
  onNavigate: (section: AppSection) => void;
  onOpenRules: () => void;
  onClaimPresetTeam: (presetId: string) => void;
}

export function OverviewSection({
  teams,
  freeAgents,
  player,
  onNavigate,
  onOpenRules,
  onClaimPresetTeam,
}: OverviewSectionProps) {
  const [posterFailed, setPosterFailed] = useState(false);
  const [teamsArtFailed, setTeamsArtFailed] = useState(false);
  const [prizesArtFailed, setPrizesArtFailed] = useState(false);

  const claimedById = new Map(teams.map((t) => [t.id, t]));
  const openSlotsCount = PRESET_TOURNAMENT_TEAMS.filter((p) => !claimedById.has(p.id)).length;

  return (
    <div className="space-y-12 sm:space-y-14">
      {/* Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch bg-[#17130f] border border-[#40301d] rounded-xl p-5 sm:p-8 lg:p-10 shadow-[0_16px_42px_rgba(5,4,3,0.45)]">
        <div className="lg:col-span-7 flex flex-col justify-between gap-7">
          <div className="space-y-4">
            <p className="text-xs font-semibold text-[#f1d581] tracking-wide">
              Wild Rift · Турнир 5×5 · Открыта регистрация (все регионы)
            </p>
            <div>
              <h1 className="font-display text-4xl sm:text-6xl font-bold text-[#f3ecdd] leading-[0.98] tracking-tight uppercase [text-wrap:balance]">
                ANIMAL <span className="text-[#d8ad48]">PARTY</span>
              </h1>
              <p className="font-display text-base sm:text-xl font-semibold text-[#d8ad48] tracking-wider uppercase mt-2">
                Звериная вечеринка · 2027
              </p>
            </div>
            <p className="text-sm sm:text-base text-[#c9bdab] leading-relaxed max-w-xl">
              Собери свою сторону. Выбери готовую команду Animal Party или вступи в
              существующий состав — создай профиль игрока по Riot ID и встречайся
              на Fearless Draft 5×5.
            </p>
            <div className="text-xs text-[#bdb19d] leading-relaxed">
              10 основных команд + 5 резервных слотов · Любые серверы · Старт игр в 19:00 МСК (UTC+3)
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('teams')}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-3 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] text-[#211810] text-sm font-bold transition-colors whitespace-nowrap shrink-0 shadow-[3px_4px_0_#785a28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f1d581]"
            >
              Выбрать команду ({openSlotsCount} свободно)
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenRules}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-3 rounded-lg border border-[#745b36] bg-[#211a12] hover:bg-[#2a2117] text-[#f1d581] text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4" />
              Полный регламент
            </button>

            <button
              type="button"
              onClick={() => onNavigate(player ? 'player' : 'agents')}
              className="inline-flex items-center justify-center sm:justify-start min-h-[44px] text-sm font-medium text-[#d9ceb8] hover:text-[#f1d581] px-2 py-2 transition-colors whitespace-nowrap"
            >
              {player ? 'Кабинет игрока →' : 'Свободные игроки →'}
            </button>
          </div>
        </div>

        {/* Clean Hero Artwork Banner (without caption overlay) */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="flex-1 bg-[#201a13] border border-[#745b36] rounded-lg p-2 shadow-xl">
            <div className="h-56 sm:h-72 lg:h-full min-h-[240px] rounded overflow-hidden bg-[#100f0c]">
              {!posterFailed ? (
                <img
                  src={LOL_SPLASH_ARTS.heroPoster}
                  alt="Афиша турнира Animal Party 2027"
                  referrerPolicy="no-referrer"
                  onError={() => setPosterFailed(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-[#211a12] to-[#100f0c]">
                  <Trophy className="w-12 h-12 text-[#d8ad48] mb-3" />
                  <p className="font-display text-2xl text-[#f3ecdd]">ANIMAL PARTY</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column KPI Strip */}
      <section
        aria-label="Ключевые параметры турнира"
        className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#4d3c27] border border-[#59452b] rounded-xl overflow-hidden"
      >
        <div className="p-4 sm:p-6 bg-[#17130f] space-y-1">
          <div className="text-xs text-[#a8987c]">Даты проведения</div>
          <div className="font-mono text-base sm:text-xl font-semibold text-[#f3ecdd] tabular-nums">
            15–31 января 2027
          </div>
          <div className="text-xs text-[#c9bdab]">Заявки до 13 января</div>
        </div>

        <div className="p-4 sm:p-6 bg-[#17130f] space-y-1">
          <div className="text-xs text-[#a8987c]">Призовой фонд</div>
          <div className="font-mono text-lg sm:text-2xl font-semibold text-[#f1d581] tabular-nums">
            100 000 ₽
          </div>
          <div className="text-xs text-[#c9bdab]">Fearless Draft · 5×5</div>
        </div>

        <div className="p-4 sm:p-6 bg-[#17130f] space-y-1">
          <div className="text-xs text-[#a8987c]">Слоты команд</div>
          <div className="font-mono text-lg sm:text-2xl font-semibold text-[#f3ecdd] tabular-nums">
            10 + 5
          </div>
          <div className="text-xs text-[#c9bdab]">Занято капитанами: {teams.length}</div>
        </div>

        <div className="p-4 sm:p-6 bg-[#17130f] space-y-1">
          <div className="text-xs text-[#a8987c]">Свободные игроки</div>
          <div className="font-mono text-lg sm:text-2xl font-semibold text-[#f3ecdd] tabular-nums">
            {freeAgents.length}
          </div>
          <div className="text-xs text-[#c9bdab]">Открыты для приглашений</div>
        </div>
      </section>

      {/* Featured Preset Teams Strip with Original Team Logos */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#59452b] pb-4">
          <div>
            <span className="text-xs font-semibold text-[#d8ad48]">
              Готовые слоты турнира
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f3ecdd] tracking-tight mt-0.5">
              Разбери команду или подай заявку
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('teams')}
            className="min-h-[40px] text-xs font-semibold text-[#f1d581] hover:text-white transition-colors"
          >
            Все 15 команд ({openSlotsCount} свободных) →
          </button>
        </div>

        <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4">
          {PRESET_TOURNAMENT_TEAMS.slice(0, 5).map((preset) => {
            const liveTeam = claimedById.get(preset.id);
            return (
              <article
                key={preset.id}
                className="bg-[#17130f] border border-[#59452b] hover:border-[#d8ad48] rounded-xl p-4 flex flex-col justify-between gap-4 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <EmblemGraphic
                    emblemId={liveTeam ? liveTeam.emblemId : preset.emblemId}
                    teamId={preset.id}
                    teamTag={liveTeam ? liveTeam.tag : preset.tag}
                    sizeClass="w-14 h-14"
                  />
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm text-[#f3ecdd] truncate">
                      {liveTeam ? liveTeam.name : preset.name}
                    </h3>
                    <div className="text-[11px] text-[#c9bdab] font-mono tabular-nums mt-0.5 truncate">
                      {liveTeam
                        ? `${liveTeam.memberCount}/7 · ${liveTeam.captainNickname}`
                        : `Свободный · [${preset.tag}]`}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    liveTeam ? onNavigate('teams') : onClaimPresetTeam(preset.id)
                  }
                  className={`w-full min-h-[40px] py-2 rounded-lg text-xs font-semibold transition-colors ${
                    liveTeam
                      ? 'border border-[#745b36] bg-[#211a12] text-[#f3ecdd] hover:border-[#d8ad48]'
                      : 'bg-[#d8ad48] hover:bg-[#f1d581] text-[#211810]'
                  }`}
                >
                  {liveTeam ? 'Смотреть состав' : 'Занять слот'}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      {/* Registration Flow + Clean Banner */}
      <section className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center border-b border-[#59452b] pb-6">
          <div className="lg:col-span-6 space-y-2">
            <span className="text-xs font-semibold text-[#d8ad48]">
              Порядок участия
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f3ecdd] tracking-tight">
              От профиля игрока к готовому составу
            </h2>
            <p className="text-sm text-[#bdae92] leading-relaxed">
              Создай профиль игрока по Riot ID (Никнейм#тег), открой анкету в пуле
              свободных игроков или займи одну из готовых команд Animal Party как капитан.
            </p>
          </div>
          <div className="lg:col-span-6">
            <div className="rounded-xl overflow-hidden border border-[#745b36] bg-[#201a13] p-1.5">
              {!teamsArtFailed ? (
                <img
                  src={LOL_SPLASH_ARTS.teamsBanner}
                  alt="Иллюстрация линии сборки состава"
                  referrerPolicy="no-referrer"
                  onError={() => setTeamsArtFailed(true)}
                  className="w-full h-44 sm:h-56 object-cover object-top rounded"
                />
              ) : (
                <div className="w-full h-44 bg-[#17130f] rounded flex items-center justify-center text-sm text-[#c9bdab]">
                  Состав 5×5 Fearless Draft
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          <article className="bg-[#17130f] border border-[#59452b] rounded-xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-2">
              <h3 className="text-base font-semibold text-[#f3ecdd]">
                Аккаунт игрока
              </h3>
              <p className="text-sm text-[#c9bdab] leading-relaxed">
                Укажи Riot ID в формате Никнейм#тег, основную и запасную роли,
                максимальный ранг Wild Rift и контакт для связи.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('player')}
              className="text-left min-h-[36px] text-xs font-semibold text-[#f1d581] hover:text-white transition-colors"
            >
              Перейти в кабинет игрока →
            </button>
          </article>

          <article className="bg-[#17130f] border border-[#59452b] rounded-xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-2">
              <h3 className="text-base font-semibold text-[#f3ecdd]">
                Пул свободных игроков
              </h3>
              <p className="text-sm text-[#c9bdab] leading-relaxed">
                Свободные агенты размещают анкеты с ролью и рейтингом, а
                капитаны отправляют прямые приглашения в состав.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('agents')}
              className="text-left min-h-[36px] text-xs font-semibold text-[#f1d581] hover:text-white transition-colors"
            >
              Открыть пул игроков →
            </button>
          </article>

          <article className="bg-[#17130f] border border-[#59452b] rounded-xl p-5 sm:p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-2">
              <h3 className="text-base font-semibold text-[#f3ecdd]">
                Кабинет капитана
              </h3>
              <p className="text-sm text-[#c9bdab] leading-relaxed">
                Займи свободную команду из сетки Animal Party, принимай заявки,
                приглашай из пула или вводи тиммейтов вручную.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('captain')}
              className="text-left min-h-[36px] text-xs font-semibold text-[#f1d581] hover:text-white transition-colors"
            >
              Открыть кабинет капитана →
            </button>
          </article>
        </div>
      </section>

      {/* Tournament Dates & Official Social Links */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#17130f] border border-[#59452b] rounded-xl p-5 sm:p-7 space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-[#4d3c27] pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#d8ad48]" />
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f3ecdd]">
                Календарь проведения
              </h2>
            </div>
            <span className="text-xs font-mono text-[#f1d581]">19:00 МСК</span>
          </div>

          <div className="divide-y divide-[#4d3c27]/70">
            {TOURNAMENT_SCHEDULE.map((item) => (
              <div
                key={item.stage}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-sm"
              >
                <span className="text-[#d8c9a9]">{item.stage}</span>
                <span className="font-mono text-xs sm:text-sm font-medium text-[#f3ecdd] tabular-nums">
                  {item.dates}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#17130f] border border-[#59452b] rounded-xl p-5 sm:p-7 flex flex-col justify-between space-y-5">
          <div className="space-y-2">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f3ecdd]">
              Официальные каналы и соцсети
            </h2>
            <p className="text-xs sm:text-sm text-[#bdae92] leading-relaxed">
              Эфиры матчей, анонсы check-in, апелляции и прямая связь с
              организаторами турнира Animal Party.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
            {SOCIAL_LINKS.map((link) => (
              <a
                key={link.id}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2.5 rounded-lg border border-[#59452b] bg-[#211a12] hover:border-[#d8ad48] flex items-center justify-between gap-3 transition-colors group"
              >
                <div className="min-w-0">
                  <div className="text-[11px] text-[#a8987c]">{link.label}</div>
                  <div className="text-xs sm:text-sm font-mono text-[#f1d581] group-hover:text-white truncate">
                    {link.handle}
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-[#a8987c] group-hover:text-[#f1d581] shrink-0" />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Prize Pool Section (Clean Banner without Overlay Text) */}
      <section className="bg-[#17130f] border border-[#59452b] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-5 min-h-[200px] sm:min-h-[240px] bg-[#100f0c]">
          {!prizesArtFailed ? (
            <img
              src={LOL_SPLASH_ARTS.prizesBanner}
              alt="Призовой фонд турнира Animal Party"
              referrerPolicy="no-referrer"
              onError={() => setPrizesArtFailed(true)}
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-8">
              <Trophy className="w-14 h-14 text-[#d8ad48]" />
            </div>
          )}
        </div>

        <div className="lg:col-span-7 p-5 sm:p-8 flex flex-col justify-between space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-semibold text-[#d8ad48]">
              Призовой фонд турнира
            </span>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#f3ecdd]">
              100 000 ₽ на три призовых места
            </h2>
            <p className="text-sm text-[#c9bdab] leading-relaxed">
              Способ выплаты и организационные детали объявляются в первый день турнира — 15 января 2027 года.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div className="p-4 rounded-lg bg-[#211a12] border border-[#745b36]">
              <div className="text-xs text-[#a8987c]">1 место</div>
              <div className="font-mono text-xl sm:text-2xl font-bold text-[#f1d581] tabular-nums mt-1">
                60 000 ₽
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[#211a12] border border-[#59452b]">
              <div className="text-xs text-[#a8987c]">2 место</div>
              <div className="font-mono text-xl sm:text-2xl font-bold text-[#f3ecdd] tabular-nums mt-1">
                25 000 ₽
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[#211a12] border border-[#59452b]">
              <div className="text-xs text-[#a8987c]">3 место</div>
              <div className="font-mono text-xl sm:text-2xl font-bold text-[#f3ecdd] tabular-nums mt-1">
                15 000 ₽
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

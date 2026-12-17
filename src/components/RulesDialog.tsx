import { ExternalLink, X } from 'lucide-react';
import { LOL_SPLASH_ARTS, SOCIAL_LINKS, TOURNAMENT_SCHEDULE } from '../types/tournament';

interface RulesDialogProps {
  open: boolean;
  onClose: () => void;
  onOpenRegistration: () => void;
}

const FULL_RULES_SECTIONS = [
  {
    title: '1. Заявки и составы',
    items: [
      'В основном турнире участвуют 10 команд; дополнительно открыты 5 слотов «РЕЗЕРВ» для листа ожидания (они не увеличивают основную сетку).',
      'Стартовая пятёрка — пять разных ролей (Барон, Лес, Мид, Адк, Саппорт); дополнительно можно заявить до 2 запасных. Капитан входит в состав.',
      'Один игрок может выступать только за одну команду за весь турнир. После 13 января 2027, 23:59 МСК добавлять новых игроков в заявку нельзя.',
      'Свободный игрок отдельно подтверждает публикацию анкеты; показ личного контакта включается по желанию.',
    ],
  },
  {
    title: '2. Формат и календарь',
    items: [
      '10 команд делятся на 2 группы по 5 участников; в группе каждая команда играет с каждой один раз (BO3).',
      'В четвертьфиналы выходят по 4 лучшие команды из каждой группы — всего 8 команд в сетке плей-офф на выбывание.',
      'Четвертьфиналы и полуфиналы — BO3; матч за 3-е место — BO3; Гранд-финал — BO5.',
      'Игровые дни начинаются в 19:00 МСК (UTC+3). Если в день запланировано несколько серий, они идут последовательно.',
    ],
  },
  {
    title: '3. Общий Fearless Draft',
    items: [
      'Действует общий Fearless Draft: чемпион, выбранный любой командой в предыдущей карте серии, недоступен обеим командам в следующих картах этой серии.',
      'Ограничение действует строго внутри одной серии BO3/BO5 и сбрасывается к следующей серии.',
      'Баны не считаются сыгранными пиками и могут повторяться на следующих картах.',
      'Судья ведёт учёт выбранных чемпионов и контролирует корректность драфта перед стартом каждой карты.',
    ],
  },
  {
    title: '4. Подготовка и проведение матча',
    items: [
      'Ограничений по региону проживания, текущему рангу или игровому серверу нет — играть можно на любом сервере Wild Rift.',
      'Check-in проводится за 20 минут до первой серии дня; капитан подтверждает готовность команды в официальном канале Lolka.',
      'Свапы ролей между игроками своей заявленной пятёрки разрешены на серию; капитан сообщает распределение судье до начала.',
      'На каждой карте у команды должны быть ровно одна «Кара» (Smite) и один саппорт-предмет. Старт карты — только по команде судьи.',
      'При вылете или техническом сбое сразу сообщают судье; пауза или переигровка назначаются только его решением. После серии капитан победителей отправляет скриншот финального экрана.',
    ],
  },
  {
    title: '5. Таблица и тай-брейки',
    items: [
      'Основной показатель в группе — количество выигранных серий.',
      'При равенстве двух команд учитывается личная встреча; при равенстве трёх и более — мини-таблица встреч между ними.',
      'Далее учитываются разница карт, затем общее количество выигранных карт.',
      'Если проход в плей-офф всё ещё не определён, судья назначает дополнительный матч BO3.',
    ],
  },
  {
    title: '6. Опоздания и переносы',
    items: [
      'Лимит ожидания опоздавшей команды составляет 15 минут от официального времени старта.',
      'По истечении лимита судья вправе присудить техническое поражение 0:2 в BO3 (или соответствующий счёт в BO5).',
      'Перенос серии возможен только заранее, по взаимному согласию обеих команд и с разрешения организатора без срыва эфирного расписания.',
    ],
  },
  {
    title: '7. Честная игра',
    items: [
      'Строго запрещены читы, скрипты, макросы, стороннее ПО, эксплуатация багов и передача аккаунта (account sharing).',
      'Запрещены договорные матчи, сговор, умышленный слив карты/серии и манипуляция результатом.',
      'Запрещены участие незаявленных игроков, затягивание матчей, оскорбления, угрозы и stream sniping.',
      'Наказания выносятся соразмерно нарушению: предупреждение, техническое снятие карты/серии или дисквалификация.',
    ],
  },
  {
    title: '8. Споры и апелляции',
    items: [
      'Апелляцию подаёт только капитан команды через приватный канал или тикет в Lolka, указав номер серии, карту, суть эпизода и скриншоты.',
      'Обращение необходимо направить не позднее 15 минут после завершения карты или серии.',
      'На время рассмотрения эпизода команда следует указаниям судьи и воздерживается от публичных споров.',
      'Решение главного судьи по игровому эпизоду является окончательным.',
    ],
  },
  {
    title: '9. Призовой фонд (100 000 ₽)',
    items: [
      'Общий призовой фонд: 60 000 ₽ (1 место), 25 000 ₽ (2 место), 15 000 ₽ (3 место).',
      'Внутреннее распределение призовых между игроками команда согласует самостоятельно.',
      'Способ выплаты и дополнительные организационные детали объявляются в первый день турнира — 15 января 2027 года. Выплата производится после завершения турнира.',
    ],
  },
  {
    title: '10. Официальные каналы и решения',
    items: [
      'Все матчи последовательно транслируются на канале Twitch: twitch.tv/faceless_key_.',
      'Официальный канал турнира: lolka.gg/WI6TuZMx0. Связь с организаторами: Telegram @SM111TH и Lolka @facelesslolwr.',
      'После старта турнира нельзя задним числом менять правила, влияющие на формат, составы, результаты или призы.',
      'В нестандартных ситуациях решение принимает главный судья совместно с организатором и фиксирует его в официальном канале.',
    ],
  },
] as const;

export function RulesDialog({ open, onClose, onOpenRegistration }: RulesDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-0 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-dialog-title"
    >
      <div className="w-full max-w-4xl h-full sm:h-auto sm:max-h-[90vh] bg-[#17130f] border border-[#745b36] sm:rounded-xl flex flex-col overflow-hidden shadow-2xl">
        {/* Top bar */}
        <div className="px-4 sm:px-6 py-4 border-b border-[#59452b] bg-[#100f0c] flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <h2
              id="rules-dialog-title"
              className="font-display text-lg sm:text-xl font-bold text-[#f3ecdd] tracking-wide uppercase truncate"
            >
              Регламент · ANIMAL PARTY 2027
            </h2>
            <p className="text-xs text-[#c9bdab] truncate">
              Wild Rift · Fearless Draft 5×5 · 15–31 января 2027 · 100 000 ₽
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть регламент"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg border border-[#59452b] bg-[#211a12] text-[#f3ecdd] hover:border-[#d8ad48] hover:text-[#f1d581] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="p-4 sm:p-7 overflow-y-auto space-y-6 text-sm text-[#d8c9a9]">
          {/* Clean Banner */}
          <div className="rounded-xl overflow-hidden border border-[#745b36] bg-[#100f0c] h-40 sm:h-52">
            <img
              src={LOL_SPLASH_ARTS.rulesPoster}
              alt="Регламент турнира Animal Party"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </div>

          {/* Dates & Core Summary */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 bg-[#211a12] border border-[#59452b] rounded-lg">
              <div className="font-display text-base sm:text-lg font-bold text-[#f1d581] tabular-nums">
                13 января 2027
              </div>
              <div className="text-[11px] text-[#a8987c] mt-0.5">Заявки до 23:59 МСК</div>
            </div>
            <div className="p-3.5 bg-[#211a12] border border-[#59452b] rounded-lg">
              <div className="font-display text-base sm:text-lg font-bold text-[#f1d581] tabular-nums">
                15–31 января
              </div>
              <div className="text-[11px] text-[#a8987c] mt-0.5">Даты игр · 19:00 МСК</div>
            </div>
            <div className="p-3.5 bg-[#211a12] border border-[#59452b] rounded-lg">
              <div className="font-display text-lg sm:text-xl font-bold text-[#f1d581] tabular-nums">
                10 + 5
              </div>
              <div className="text-[11px] text-[#a8987c] mt-0.5">Основа + резерв (5+2)</div>
            </div>
            <div className="p-3.5 bg-[#211a12] border border-[#59452b] rounded-lg">
              <div className="font-display text-lg sm:text-xl font-bold text-[#f1d581] tabular-nums">
                100 000 ₽
              </div>
              <div className="text-[11px] text-[#a8987c] mt-0.5">60k / 25k / 15k</div>
            </div>
          </div>

          {/* Detailed Schedule */}
          <div className="p-4 sm:p-5 bg-[#211a12] border border-[#59452b] rounded-lg space-y-3">
            <h3 className="font-display text-base font-bold text-[#f3ecdd] uppercase">
              Точный календарь турнира
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs">
              {TOURNAMENT_SCHEDULE.map((row) => (
                <div
                  key={row.stage}
                  className="flex items-center justify-between gap-2 py-1.5 border-b border-[#4d3c27]/60"
                >
                  <span className="text-[#c9bdab]">{row.stage}</span>
                  <span className="font-mono text-[#f1d581] tabular-nums text-right">
                    {row.dates}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 10 Full Rule Sections */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FULL_RULES_SECTIONS.map((sec) => (
              <article
                key={sec.title}
                className="p-4 sm:p-5 bg-[#211a12] border border-[#59452b] rounded-lg space-y-2.5"
              >
                <h3 className="font-display text-base font-bold text-[#f3ecdd] uppercase">
                  {sec.title}
                </h3>
                <ul className="space-y-1.5 text-xs text-[#c9bdab] list-disc pl-4 leading-relaxed">
                  {sec.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          {/* Official Socials */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
            {SOCIAL_LINKS.map((link) => (
              <a
                key={link.id}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3.5 py-2.5 rounded-lg bg-[#100f0c] border border-[#59452b] hover:border-[#d8ad48] flex items-center justify-between gap-2 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-[10px] text-[#a8987c]">{link.label}</div>
                  <div className="text-xs font-mono text-[#f1d581] truncate">{link.handle}</div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-[#a8987c] shrink-0" />
              </a>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-4 border-t border-[#59452b] bg-[#100f0c] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-[#a8987c]">
            В первый день турнира (15 января) оргкоманда объявляет способ выплаты призовых.
          </span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenRegistration();
            }}
            className="min-h-[44px] px-5 py-2 rounded-lg bg-[#d8ad48] hover:bg-[#f1d581] text-[#211810] text-xs font-bold transition-colors whitespace-nowrap"
          >
            Перейти к регистрации →
          </button>
        </div>
      </div>
    </div>
  );
}

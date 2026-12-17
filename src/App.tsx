import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { CheckCircle2, X, XCircle } from 'lucide-react';
import { CaptainCabinet } from './components/CaptainCabinet';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FreeAgentsPool } from './components/FreeAgentsPool';
import { Header } from './components/Header';
import { OverviewSection } from './components/OverviewSection';
import { PlayerCabinet } from './components/PlayerCabinet';
import { RulesDialog } from './components/RulesDialog';
import { TeamsDirectory } from './components/TeamsDirectory';
import {
  auth,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  fetchFreeAgents,
  fetchMyRequests,
  fetchPlayerProfile,
  fetchPublicTeams,
  fetchUserPrivate,
} from './services/tournamentService';
import {
  SOCIAL_LINKS,
  type AppSection,
  type PlayerProfile,
  type Team,
  type TeamRequest,
  type UserPrivate,
} from './types/tournament';

interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  text: string;
}

function formatErrorText(message: string, fallback: string): string {
  let clean = message;
  if (clean.startsWith('{')) {
    try {
      const parsed = JSON.parse(clean) as { error?: string };
      if (parsed.error) clean = parsed.error;
    } catch {
      // Keep original message if JSON parsing fails
    }
  }
  const lower = clean.toLowerCase();
  if (lower.includes('client is offline') || lower.includes('unavailable')) {
    return 'Нет связи с сервером базы данных. Проверьте интернет-соединение и обновите страницу.';
  }
  if (lower.includes('missing or insufficient permissions')) {
    return 'Недостаточно прав доступа для выполнения этого действия.';
  }
  if (lower.includes('quota exceeded')) {
    return 'Превышен суточный лимит запросов базы данных. Попробуйте позже.';
  }
  return clean || fallback;
}

function formatUiError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  return formatErrorText(err.message, fallback);
}

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('overview');
  const [rulesOpen, setRulesOpen] = useState(false);
  const [selectedPresetTeamId, setSelectedPresetTeamId] = useState<string | null>(null);

  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [teams, setTeams] = useState<Team[]>([]);
  const [freeAgents, setFreeAgents] = useState<PlayerProfile[]>([]);
  const [loadingDirectory, setLoadingDirectory] = useState(true);

  const [player, setPlayer] = useState<PlayerProfile | null>(null);
  const [userPrivate, setUserPrivate] = useState<UserPrivate | null>(null);
  const [requests, setRequests] = useState<TeamRequest[]>([]);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback((type: 'success' | 'error', text: string) => {
    const normalized =
      type === 'error' ? formatErrorText(text, 'Произошла ошибка.') : text;
    setToast({ id: Date.now(), type, text: normalized });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    testConnection();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadDirectoryData = useCallback(async () => {
    setLoadingDirectory(true);
    try {
      const [teamsList, agentsList] = await Promise.all([
        fetchPublicTeams(50),
        fetchFreeAgents(50),
      ]);
      setTeams(teamsList);
      setFreeAgents(agentsList);
    } catch (err) {
      notify('error', formatUiError(err, 'Ошибка загрузки реестра.'));
    } finally {
      setLoadingDirectory(false);
    }
  }, [notify]);

  const loadUserData = useCallback(
    async (uid: string) => {
      try {
        const [playerDoc, privateDoc, reqList] = await Promise.all([
          fetchPlayerProfile(uid),
          fetchUserPrivate(uid),
          fetchMyRequests(uid),
        ]);
        setPlayer(playerDoc);
        setUserPrivate(privateDoc);
        setRequests(reqList);
      } catch (err) {
        notify('error', formatUiError(err, 'Ошибка загрузки профиля пользователя.'));
      }
    },
    [notify]
  );

  const refreshAll = useCallback(async () => {
    const tasks: Promise<void>[] = [loadDirectoryData()];
    if (user?.uid) {
      tasks.push(loadUserData(user.uid));
    }
    await Promise.all(tasks);
  }, [loadDirectoryData, loadUserData, user?.uid]);

  useEffect(() => {
    if (!authReady) return;
    loadDirectoryData();
  }, [authReady, loadDirectoryData]);

  useEffect(() => {
    if (!authReady) return;
    if (user?.uid) {
      loadUserData(user.uid);
    } else {
      setPlayer(null);
      setUserPrivate(null);
      setRequests([]);
    }
  }, [authReady, user?.uid, loadUserData]);

  const handleSignIn = async () => {
    setAuthLoading(true);
    try {
      await signInWithGoogle();
      notify('success', 'Вы успешно вошли в аккаунт.');
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Не удалось выполнить вход.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setAuthLoading(true);
    try {
      await signOutUser();
      notify('success', 'Вы вышли из аккаунта.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Ошибка выхода.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleClaimPresetTeam = (presetId: string) => {
    setSelectedPresetTeamId(presetId);
    setActiveSection('captain');
  };

  const captainTeam =
    player?.teamRole === 'captain' && player.teamId
      ? teams.find((t) => t.id === player.teamId) || null
      : null;

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col text-[#f3ecdd] overflow-x-hidden">
        <Header
          activeSection={activeSection}
          onNavigate={setActiveSection}
          user={user}
          player={player}
          onSignIn={handleSignIn}
          onSignOut={handleSignOut}
          authLoading={authLoading}
        />

        <RulesDialog
          open={rulesOpen}
          onClose={() => setRulesOpen(false)}
          onOpenRegistration={() => setActiveSection('player')}
        />

        {/* Toast Notification */}
        {toast && (
          <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-sm z-50">
            <div
              role="status"
              className={`flex items-start gap-3 p-4 rounded-xl border shadow-xl ${
                toast.type === 'success'
                  ? 'bg-[#132119] border-emerald-500/45 text-emerald-100'
                  : 'bg-[#251313] border-red-500/45 text-red-100'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              )}
              <p className="text-xs leading-relaxed flex-1">{toast.text}</p>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Скрыть уведомление"
                className="text-[#c9bdab] hover:text-white shrink-0 p-1 -m-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
          {!authReady ? (
            <div className="space-y-6">
              <div className="h-72 rounded-xl bg-[#17130f] border border-[#59452b] animate-pulse" />
              <div className="h-28 rounded-xl bg-[#17130f] border border-[#59452b] animate-pulse" />
            </div>
          ) : (
            <>
              {activeSection === 'overview' && (
                <OverviewSection
                  teams={teams}
                  freeAgents={freeAgents}
                  player={player}
                  onNavigate={setActiveSection}
                  onOpenRules={() => setRulesOpen(true)}
                  onClaimPresetTeam={handleClaimPresetTeam}
                />
              )}

              {activeSection === 'teams' && (
                <TeamsDirectory
                  teams={teams}
                  loading={loadingDirectory}
                  player={player}
                  onNavigate={setActiveSection}
                  onClaimPresetTeam={handleClaimPresetTeam}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}

              {activeSection === 'agents' && (
                <FreeAgentsPool
                  freeAgents={freeAgents}
                  loading={loadingDirectory}
                  currentPlayer={player}
                  captainTeam={captainTeam}
                  onNavigate={setActiveSection}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}

              {activeSection === 'player' && (
                <PlayerCabinet
                  user={user}
                  player={player}
                  userPrivate={userPrivate}
                  requests={requests}
                  onSignIn={handleSignIn}
                  onNavigate={setActiveSection}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}

              {activeSection === 'captain' && (
                <CaptainCabinet
                  user={user}
                  player={player}
                  teams={teams}
                  selectedPresetTeamId={selectedPresetTeamId}
                  onSelectPresetTeamId={setSelectedPresetTeamId}
                  requests={requests}
                  onSignIn={handleSignIn}
                  onNavigate={setActiveSection}
                  onRefresh={refreshAll}
                  onNotify={notify}
                />
              )}
            </>
          )}
        </main>

        <footer className="border-t border-[#55412b] bg-[#100f0c]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-[#a8987c]">
              <span>© 2027 ANIMAL PARTY · Wild Rift Fearless Draft 5×5 · 15–31 января 2027</span>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <button
                  type="button"
                  onClick={() => setRulesOpen(true)}
                  className="hover:text-[#f1d581] transition-colors"
                >
                  Регламент
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('teams')}
                  className="hover:text-[#f1d581] transition-colors"
                >
                  Команды
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('agents')}
                  className="hover:text-[#f1d581] transition-colors"
                >
                  Пул игроков
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('player')}
                  className="hover:text-[#f1d581] transition-colors"
                >
                  Кабинет игрока
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSection('captain')}
                  className="hover:text-[#f1d581] transition-colors"
                >
                  Кабинет капитана
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-[#3b2d1d] flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-[#8d7d64]">Официальные каналы и организаторы:</span>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {SOCIAL_LINKS.map((link) => (
                  <a
                    key={link.id}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#d8c9a9] hover:text-[#f1d581] transition-colors"
                  >
                    {link.label}: <span className="font-mono text-[#f1d581]">{link.handle}</span> ↗
                  </a>
                ))}
              </div>
            </div>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}

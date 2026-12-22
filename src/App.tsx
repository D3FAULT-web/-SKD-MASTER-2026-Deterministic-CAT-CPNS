import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Cloud, CloudOff, Home, Layers, LogOut, Users } from 'lucide-react';
import {
  FORMATION_CONFIGS,
  type AnswerRecord,
  type AppScreen,
  type AuthMode,
  type BankStats,
  type Curriculum,
  type ExamMode,
  type ExamScoreReport,
  type FormationPathId,
  type MentorStyleId,
  type QuestionCategory,
  type QuestionItem,
  type RemediationItem,
  type UserProfile,
} from './types/skd';
import { sanitizeQuestionForExam } from './engines/deterministic';
import {
  generateBalancedExam,
  generateSubtopicFocusQuestions,
} from './engines/importerEngine';
import { buildRemediationItems, evaluateExam } from './engines/scoringEngine';
import { extractSafeOAuthErrorFromUrl } from './lib/authValidation';
import {
  fetchBalancedExamFromSupabase,
  fetchBankStats,
  fetchUserProfile,
  getSupabaseClient,
  loadAttemptsHistory,
  loadRemediationDeck,
  mergeRemediationDeck,
  saveExamAttempt,
  signOutAndClearUserCache,
} from './lib/supabaseClient';
import { AuthView } from './components/AuthView';
import { LobbyView } from './components/LobbyView';
import { ExamView } from './components/ExamView';
import { ScoreReportView } from './components/ScoreReportView';
import { ReviewView } from './components/ReviewView';
import { SeederStudioView } from './components/SeederStudioView';
import { MentorHubView } from './components/MentorHubView';
import { FlashcardView } from './components/FlashcardView';
import { SupabaseSettingsModal } from './components/SupabaseSettingsModal';
import { PWAInstallButton } from './components/PWAInstallButton';

const EMPTY_STATS: BankStats = {
  total: 0,
  twk: 0,
  tiu: 0,
  tkp: 0,
  skd2026: 0,
  skd2024: 0,
  source: 'local',
};

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('AUTH');
  const [authMode, setAuthMode] = useState<AuthMode>('unauthenticated');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authInitializing, setAuthInitializing] = useState(true);
  const [oauthUrlError, setOauthUrlError] = useState<string | null>(null);
  const [settingsTick, setSettingsTick] = useState(0);

  const [curriculum, setCurriculum] = useState<Curriculum>('SKD_2026');
  const [formationId, setFormationId] = useState<FormationPathId>('UMUM');
  const [mentorStyle, setMentorStyle] = useState<MentorStyleId>(() => {
    try {
      const saved = localStorage.getItem('skd_master_mentor');
      if (
        saved === 'PRIVATE_AL_FAIZ' ||
        saved === 'SANG_TUTOR' ||
        saved === 'VIRACUN' ||
        saved === 'DHEDI_GHAZALI'
      ) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'PRIVATE_AL_FAIZ';
  });

  // Active exam state (master questions kept in memory, sanitized copy passed into ExamView DOM)
  const [examQuestions, setExamQuestions] = useState<QuestionItem[]>([]);
  const [examMode, setExamMode] = useState<ExamMode>('FULL_TRYOUT');
  const [examSubtopicLabel, setExamSubtopicLabel] = useState<string | undefined>(undefined);
  const [examDurationSeconds, setExamDurationSeconds] = useState<number>(100 * 60);
  const [isLoadingExam, setIsLoadingExam] = useState(false);

  // Mandatory SCORE_REPORT gate before REVIEW
  const [currentReport, setCurrentReport] = useState<ExamScoreReport | null>(null);
  const [reviewUnlockedForAttemptId, setReviewUnlockedForAttemptId] = useState<string | null>(null);

  // Persistent state
  const [bankStats, setBankStats] = useState<BankStats>(EMPTY_STATS);
  const [remediationItems, setRemediationItems] = useState<RemediationItem[]>([]);
  const [attemptHistory, setAttemptHistory] = useState<ExamScoreReport[]>([]);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Authoritative server-side role gate: NEVER derived from localStorage!
  const isCloudAuthenticated = authMode === 'cloud' && Boolean(userProfile);
  const isAdmin = isCloudAuthenticated && userProfile?.role === 'admin';

  const refreshStats = useCallback(async () => {
    const stats = await fetchBankStats(isCloudAuthenticated);
    setBankStats(stats);
  }, [isCloudAuthenticated]);

  const hydrateUserSession = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) {
      setAuthInitializing(false);
      return;
    }
    try {
      const { data } = await client.auth.getSession();
      const user = data.session?.user;
      if (user) {
        const profile = await fetchUserProfile(user);
        setUserProfile(profile);
        setAuthMode('cloud');
        setAttemptHistory(loadAttemptsHistory());
        setRemediationItems(loadRemediationDeck());
        setScreen((prev) => (prev === 'AUTH' ? 'LOBBY' : prev));
      }
    } catch {
      // Fail closed to AUTH screen
    } finally {
      setAuthInitializing(false);
    }
  }, []);

  // Capture OAuth URL errors safely & subscribe to real-time Supabase Auth changes
  useEffect(() => {
    const safeErr = extractSafeOAuthErrorFromUrl(window.location.search, window.location.hash);
    if (safeErr) {
      setOauthUrlError(safeErr);
      try {
        window.history.replaceState({}, document.title, window.location.pathname);
      } catch {
        // ignore
      }
    }

    let unsubscribe: (() => void) | undefined;
    const client = getSupabaseClient();

    if (client) {
      hydrateUserSession();
      const { data } = client.auth.onAuthStateChange(async (event, session) => {
        if (event === 'SIGNED_OUT' || !session?.user) {
          if (event === 'SIGNED_OUT') {
            setUserProfile(null);
            setAuthMode('unauthenticated');
            setScreen('AUTH');
          }
          return;
        }
        if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
          const profile = await fetchUserProfile(session.user);
          setUserProfile(profile);
          setAuthMode('cloud');
          setAttemptHistory(loadAttemptsHistory());
          setRemediationItems(loadRemediationDeck());
          setScreen((prev) => (prev === 'AUTH' ? 'LOBBY' : prev));
          // Clean PKCE code parameter from URL after exchange
          if (window.location.search.includes('code=')) {
            try {
              window.history.replaceState({}, document.title, window.location.pathname);
            } catch {
              // ignore
            }
          }
        }
      });
      unsubscribe = () => data.subscription.unsubscribe();
    } else {
      setAuthInitializing(false);
    }

    return () => {
      unsubscribe?.();
    };
  }, [hydrateUserSession, settingsTick]);

  useEffect(() => {
    if (authMode !== 'unauthenticated') {
      refreshStats();
    }
  }, [authMode, refreshStats]);

  useEffect(() => {
    const onOnlineChange = () => {
      if (authMode !== 'unauthenticated') {
        refreshStats();
      }
    };
    window.addEventListener('online', onOnlineChange);
    window.addEventListener('offline', onOnlineChange);
    return () => {
      window.removeEventListener('online', onOnlineChange);
      window.removeEventListener('offline', onOnlineChange);
    };
  }, [authMode, refreshStats]);

  const handleEnterGuestOffline = () => {
    setUserProfile(null);
    setAuthMode('guest_offline');
    setAttemptHistory(loadAttemptsHistory());
    setRemediationItems(loadRemediationDeck());
    setBankStats(EMPTY_STATS);
    setScreen('LOBBY');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleSignOut = async () => {
    await signOutAndClearUserCache();
    // Reset ALL in-memory React state cleanly
    setUserProfile(null);
    setAuthMode('unauthenticated');
    setExamQuestions([]);
    setCurrentReport(null);
    setReviewUnlockedForAttemptId(null);
    setAttemptHistory([]);
    setRemediationItems([]);
    setBankStats(EMPTY_STATS);
    setMentorStyle('PRIVATE_AL_FAIZ');
    setScreen('AUTH');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleMentorChange = (id: MentorStyleId) => {
    setMentorStyle(id);
    try {
      localStorage.setItem('skd_master_mentor', id);
    } catch {
      // ignore
    }
  };

  const handleNavigate = (target: AppScreen) => {
    if (target === 'SEEDER_STUDIO' && !isAdmin) {
      setScreen('LOBBY');
      return;
    }
    setScreen(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  // Strictly sanitized payload for EXAM screen (zero answer keys / weights / formulas)
  const sanitizedQuestions = useMemo(
    () => examQuestions.map(sanitizeQuestionForExam),
    [examQuestions]
  );

  const startExam = useCallback(
    async (
      mode: ExamMode,
      subtopic?: { category: QuestionCategory; label: string; count: number }
    ) => {
      setIsLoadingExam(true);
      setExamMode(mode);
      setExamSubtopicLabel(subtopic?.label);
      setReviewUnlockedForAttemptId(null);

      try {
        let items: QuestionItem[] = [];
        const cfg = FORMATION_CONFIGS[formationId];

        if (mode === 'FULL_TRYOUT') {
          if (isCloudAuthenticated) {
            const remote = await fetchBalancedExamFromSupabase(curriculum, true, 30, 35, 45);
            if (remote && remote.length >= 110) {
              items = remote.slice(0, 110);
            }
          }
          if (items.length < 110) {
            items = generateBalancedExam(curriculum, Date.now());
          }
          setExamDurationSeconds(cfg.durationMinutes * 60);
        } else if (mode === 'SUBTOPIC_FOCUS' && subtopic) {
          items = generateSubtopicFocusQuestions(
            subtopic.category,
            subtopic.label,
            subtopic.count,
            curriculum,
            Date.now()
          );
          setExamDurationSeconds(Math.max(15, subtopic.count) * 60);
        } else if (mode === 'REMEDIATION_DECK') {
          items = remediationItems.map((r) => r.question).slice(0, 30);
          setExamDurationSeconds(Math.max(10, items.length) * 60);
        }

        if (items.length > 0) {
          setExamQuestions(items);
          setScreen('EXAM');
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      } finally {
        setIsLoadingExam(false);
      }
    },
    [curriculum, formationId, isCloudAuthenticated, remediationItems]
  );

  const handleFinishExam = async (
    answers: Record<string, AnswerRecord>,
    timeUsedSeconds: number
  ) => {
    const report = evaluateExam({
      questions: examQuestions,
      answers,
      formationId,
      curriculum,
      examMode,
      subtopicLabel: examSubtopicLabel,
      totalDurationSeconds: examDurationSeconds,
      timeUsedSeconds,
    });

    setCurrentReport(report);
    // Strict state machine: ALWAYS transition to SCORE_REPORT first (REVIEW locked until CTA clicked)
    setReviewUnlockedForAttemptId(null);
    setScreen('SCORE_REPORT');
    window.scrollTo({ top: 0, behavior: 'auto' });

    await saveExamAttempt(report, isCloudAuthenticated);
    setAttemptHistory(loadAttemptsHistory());

    const remItems = buildRemediationItems(report);
    if (remItems.length > 0) {
      const merged = await mergeRemediationDeck(remItems, isCloudAuthenticated);
      setRemediationItems(merged);
    }
  };

  const handleUnlockReview = () => {
    if (!currentReport) return;
    setReviewUnlockedForAttemptId(currentReport.attemptId);
    setScreen('REVIEW');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenPastReport = (report: ExamScoreReport) => {
    setCurrentReport(report);
    setReviewUnlockedForAttemptId(null);
    setScreen('SCORE_REPORT');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  // Seeder Studio nav item strictly hidden unless verified server-side role === 'admin'
  const navItems: Array<{ id: AppScreen; label: string; icon: React.ReactNode }> = [
    { id: 'LOBBY', label: 'Beranda', icon: <Home className="h-4 w-4" aria-hidden="true" /> },
    ...(isAdmin
      ? [
          {
            id: 'SEEDER_STUDIO' as AppScreen,
            label: 'Seeder Studio',
            icon: <Layers className="h-4 w-4" aria-hidden="true" />,
          },
        ]
      : []),
    { id: 'MENTOR_HUB', label: 'Mentor Hub', icon: <Users className="h-4 w-4" aria-hidden="true" /> },
    { id: 'FLASHCARD', label: 'Flashcard', icon: <BookOpen className="h-4 w-4" aria-hidden="true" /> },
  ];

  useEffect(() => {
    document.body.dataset.state = screen;
  }, [screen]);

  const isExamActive = screen === 'EXAM';
  const showAuthScreen = screen === 'AUTH' || authMode === 'unauthenticated';

  if (authInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F6F9] px-4">
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-5 text-center">
          <p className="font-display text-base font-bold text-[#0F2942]">SKD MASTER 2026</p>
          <p className="mt-1 text-xs text-slate-500">Memverifikasi sesi autentikasi PKCE...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6F9] text-[#0F172A]">
      {showAuthScreen ? (
        <AuthView
          oauthUrlError={oauthUrlError}
          onDismissOAuthError={() => setOauthUrlError(null)}
          onEnterGuestOffline={handleEnterGuestOffline}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onEmailAuthSuccess={hydrateUserSession}
        />
      ) : (
        <>
          {/* Global 3-Zone Top Bar (Hidden during active CAT EXAM for strict focus) */}
          {!isExamActive && (
            <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
              <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:gap-6 sm:px-6">
                {/* Zone 1: Brand wordmark */}
                <button
                  type="button"
                  onClick={() => handleNavigate('LOBBY')}
                  className="cursor-pointer font-display text-base font-extrabold tracking-tight text-[#0F2942] sm:text-lg whitespace-nowrap shrink-0"
                >
                  SKD Master 2026
                </button>

                {/* Zone 2: Clean single-line navigation links */}
                <nav
                  className="hidden items-center gap-6 md:flex"
                  aria-label="Navigasi utama"
                >
                  {navItems.map((item) => {
                    const active = screen === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleNavigate(item.id)}
                        className={`cursor-pointer border-b-2 py-1 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'border-[#0F2942] text-[#0F2942]'
                            : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-[#0F2942]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </nav>

                {/* Zone 3: Cloud status + Sign out */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsSettingsOpen(true)}
                    className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 sm:px-3 ${
                      isCloudAuthenticated && bankStats.source === 'supabase'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                    aria-label="Buka Pengaturan Koneksi Supabase"
                  >
                    {isCloudAuthenticated && bankStats.source === 'supabase' ? (
                      <Cloud className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">
                      {isCloudAuthenticated && bankStats.source === 'supabase'
                        ? `Cloud: ${bankStats.total.toLocaleString('id-ID')} Soal`
                        : isCloudAuthenticated
                        ? userProfile?.role === 'admin'
                          ? 'Admin · Lokal'
                          : 'Siswa · Cloud'
                        : 'Tamu Offline'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 whitespace-nowrap shrink-0"
                    aria-label={isCloudAuthenticated ? 'Keluar dari akun' : 'Kembali ke layar masuk'}
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">
                      {isCloudAuthenticated ? 'Keluar' : 'Masuk'}
                    </span>
                  </button>
                </div>
              </div>
            </header>
          )}

          {/* Main Content */}
          <div className={!isExamActive ? 'pb-20 md:pb-8' : ''}>
            {screen === 'LOBBY' && (
              <LobbyView
                curriculum={curriculum}
                onCurriculumChange={setCurriculum}
                formationId={formationId}
                onFormationChange={setFormationId}
                mentorStyle={mentorStyle}
                onMentorStyleChange={handleMentorChange}
                bankStats={bankStats}
                remediationItems={remediationItems}
                attemptHistory={attemptHistory}
                isLoadingExam={isLoadingExam}
                isAdmin={isAdmin}
                onStartExam={startExam}
                onOpenPastReport={handleOpenPastReport}
                onNavigate={handleNavigate}
              />
            )}

            {screen === 'EXAM' && (
              <ExamView
                questions={sanitizedQuestions}
                curriculum={curriculum}
                formationId={formationId}
                durationSeconds={examDurationSeconds}
                onFinishExam={handleFinishExam}
                onCancelExam={() => {
                  setScreen('LOBBY');
                  setExamQuestions([]);
                }}
              />
            )}

            {screen === 'SCORE_REPORT' && currentReport && (
              <ScoreReportView
                report={currentReport}
                onOpenReview={handleUnlockReview}
                onBackToLobby={() => handleNavigate('LOBBY')}
              />
            )}

            {screen === 'REVIEW' &&
              currentReport &&
              reviewUnlockedForAttemptId === currentReport.attemptId && (
                <ReviewView
                  report={currentReport}
                  mentorStyle={mentorStyle}
                  onMentorStyleChange={handleMentorChange}
                  onBackToReport={() => setScreen('SCORE_REPORT')}
                  onBackToLobby={() => handleNavigate('LOBBY')}
                />
              )}

            {screen === 'SEEDER_STUDIO' && isAdmin && (
              <SeederStudioView
                curriculum={curriculum}
                bankStats={bankStats}
                onRefreshStats={refreshStats}
                onOpenSettings={() => setIsSettingsOpen(true)}
              />
            )}

            {screen === 'MENTOR_HUB' && (
              <MentorHubView
                selectedMentor={mentorStyle}
                onSelectMentor={handleMentorChange}
              />
            )}

            {screen === 'FLASHCARD' && <FlashcardView />}
          </div>

          {/* Quiet Footer (Desktop & non-exam only) */}
          {!isExamActive && (
            <footer className="hidden border-t border-slate-200 bg-white md:block">
              <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4 text-xs text-slate-500">
                <p>
                  SKD MASTER 2026 — Secure Cloud Edition · 100% Non-LLM · PKCE OAuth &amp; PWA Ready
                </p>
                <div className="flex items-center gap-3">
                  <PWAInstallButton compact />
                  <button
                    type="button"
                    onClick={() => setIsSettingsOpen(true)}
                    className="cursor-pointer font-medium text-[#0F2942] hover:underline"
                  >
                    Pengaturan Koneksi Supabase
                  </button>
                </div>
              </div>
            </footer>
          )}

          {/* Mobile Fixed Bottom Navigation Bar */}
          {!isExamActive && (
            <nav
              className="fixed right-0 bottom-0 left-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe md:hidden"
              aria-label="Navigasi seluler"
            >
              <div
                className={`grid h-14 items-center ${
                  navItems.length === 4 ? 'grid-cols-4' : 'grid-cols-3'
                }`}
              >
                {navItems.map((item) => {
                  const active = screen === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNavigate(item.id)}
                      className={`flex h-full cursor-pointer flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                        active ? 'text-[#0F2942]' : 'text-slate-500'
                      }`}
                    >
                      {item.icon}
                      <span className="truncate">{item.label.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </nav>
          )}
        </>
      )}

      <SupabaseSettingsModal
        open={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        stats={bankStats}
        userProfile={userProfile}
        onSettingsUpdated={async () => {
          setSettingsTick((t) => t + 1);
          if (authMode !== 'unauthenticated') {
            await refreshStats();
          }
        }}
      />
    </div>
  );
}

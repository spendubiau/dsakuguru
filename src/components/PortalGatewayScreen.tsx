import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  Check,
  Copy,
  Download,
  ExternalLink,
  GraduationCap,
  KeyRound,
  Loader2,
  Menu,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  DEFAULT_DSAKU_DRIVE_URL,
  parseGoogleDriveDownloadLinks,
} from '../lib/dsakuDownload';
import {
  isValidStudentAccessCodeFormat,
  normalizeAccessCode,
} from '../lib/studentCodeUtils';
import type { StudentPortalSnapshot } from '../data/studentPortal';
import type { TeacherVoiceProfile } from '../lib/voicePrint';
import { useAppThemeMode } from '../lib/themeMode';
import {
  PortalRobotGreetingStage,
  type GreetingTurn,
} from './PortalRobotGreetingStage';

const AdminVoiceGate = React.lazy(() =>
  import('./AdminVoiceGate').then((m) => ({ default: m.AdminVoiceGate }))
);

interface PortalGatewayScreenProps {
  schoolName: string;
  teacherName: string;
  subjectName?: string;
  academicYear: string;
  activeSemester: 'Ganjil' | 'Genap';
  pendingExamId?: string | null;
  voiceProfile: TeacherVoiceProfile | null;
  isVerifiedGoogleAdmin: boolean;
  isTeacherSessionUnlocked: boolean;
  onSaveVoiceProfile: (profile: TeacherVoiceProfile) => void;
  onEnterTeacherPortal: () => void;
  onOpenTeacherRemote?: () => void;
  onEnterStudentPortal: (snapshot: StudentPortalSnapshot) => void;
  onOpenPublicInspiration: () => void;
}

const EDITORIAL_BG_DAY = '#F7F3EB';
const EDITORIAL_BG_NIGHT = '#12100E';

export const PortalGatewayScreen: React.FC<PortalGatewayScreenProps> = ({
  schoolName,
  teacherName,
  subjectName = 'Pendidikan Pancasila',
  academicYear,
  activeSemester,
  pendingExamId,
  voiceProfile,
  isVerifiedGoogleAdmin,
  onSaveVoiceProfile,
  onEnterTeacherPortal,
  onOpenTeacherRemote,
  onEnterStudentPortal,
  onOpenPublicInspiration,
}) => {
  const { isDay, setThemeMode } = useAppThemeMode();
  const [codeInput, setCodeInput] = useState('');
  const [isLoadingStudent, setIsLoadingStudent] = useState(false);
  const [studentError, setStudentError] = useState<string | null>(null);
  const [showStudentModal, setShowStudentModal] = useState(Boolean(pendingExamId));
  const [showVoiceGateModal, setShowVoiceGateModal] = useState(false);
  const [showDSakuModal, setShowDSakuModal] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const [dSakuCopied, setDSakuCopied] = useState<boolean>(false);
  const [greetSignal, setGreetSignal] = useState(0);
  const [robotAudioState, setRobotAudioState] = useState({
    isSpeaking: false,
    isFetching: false,
  });

  useEffect(() => {
    if (pendingExamId) {
      setShowStudentModal(true);
    }
  }, [pendingExamId]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const handlePointerDown = (ev: MouseEvent | TouchEvent) => {
      const target = ev.target as Node | null;
      if (menuContainerRef.current && target && !menuContainerRef.current.contains(target)) {
        setIsMenuOpen(false);
      }
    };
    const handleKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setIsMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const parsedDSakuLinks = useMemo(
    () => parseGoogleDriveDownloadLinks(DEFAULT_DSAKU_DRIVE_URL),
    []
  );

  const handleCopyDSakuLink = async () => {
    if (!parsedDSakuLinks.viewUrl || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(parsedDSakuLinks.viewUrl);
      setDSakuCopied(true);
      window.setTimeout(() => setDSakuCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const portalGreetingTurns = useMemo<GreetingTurn[]>(
    () => [
      {
        speaker: 'joe',
        text: 'Halo, selamat datang! Aku Joe.',
      },
      {
        speaker: 'jora',
        text: 'Hai, aku Jora! Salam Pancasila!',
      },
    ],
    []
  );

  const portalSingleClickTurns = useMemo(
    () => ({
      joe: 'Halo, aku Joe!',
      jora: 'Hai, aku Jora!',
    }),
    []
  );

  const handleStudentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setStudentError(null);
    const normalized = normalizeAccessCode(codeInput);
    if (!isValidStudentAccessCodeFormat(normalized)) {
      setStudentError(
        'Format kode tidak valid. Gunakan 6 karakter kode dari Kartu 3D JOE & JORA (contoh: B2U-7K9M2P).'
      );
      return;
    }

    setIsLoadingStudent(true);
    try {
      const { fetchStudentPortalByCode } = await import('../lib/studentPortalCloud');
      const snap = await fetchStudentPortalByCode(normalized);
      if (!snap) {
        setStudentError(
          `Kode "${normalized}" belum terdaftar. Pastikan kode sesuai Kartu 3D JOE & JORA, atau minta ${teacherName} membuka Ruang Guru agar data tersinkron ke Cloud.`
        );
        return;
      }
      setShowStudentModal(false);
      onEnterStudentPortal(snap);
    } catch {
      setStudentError('Koneksi sedang terganggu. Periksa jaringan internet lalu coba lagi.');
    } finally {
      setIsLoadingStudent(false);
    }
  };

  const handleSelectTeacherRoom = () => {
    setShowVoiceGateModal(true);
  };

  const anyModalOpen = showStudentModal || showVoiceGateModal || showDSakuModal;

  const pageBg = isDay ? EDITORIAL_BG_DAY : EDITORIAL_BG_NIGHT;

  return (
    <div
      className={`min-h-dvh w-full flex flex-col overflow-x-hidden transition-colors duration-300 ${
        isDay ? 'text-[#1B1917]' : 'text-[#F5EFE6]'
      }`}
      style={{ backgroundColor: pageBg }}
    >
      {/* Editorial Top Navigation Bar — matching reference layout */}
      <header
        className={`w-full border-b transition-colors duration-300 ${
          isDay
            ? 'bg-[#FDFBF7] border-[#E7DFD2]'
            : 'bg-[#171412] border-[#2C2520]'
        }`}
      >
        <div className="w-full max-w-[1280px] mx-auto px-3.5 sm:px-6 lg:px-10">
          {/* Clean Single-Row Header on ALL Screen Sizes */}
          <div className="h-16 sm:h-[72px] flex items-center justify-between gap-2 sm:gap-6">
            {/* Left: Minimal Architectural Emblem + Serif Wordmark */}
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="flex items-center gap-2 sm:gap-2.5 shrink-0 cursor-pointer text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7B3B13] rounded"
            >
              <svg
                viewBox="0 0 28 28"
                className={`w-6 h-6 shrink-0 ${isDay ? 'text-[#7B3B13]' : 'text-[#D99B66]'}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 13L14 5l10 8" />
                <path d="M7 12v10h14V12" />
                <path d="M14 13l3 3-3 3-3-3z" />
              </svg>
              <span
                className={`text-[17px] sm:text-[21px] font-semibold tracking-tight whitespace-nowrap ${
                  isDay ? 'text-[#1B1917]' : 'text-[#F6F0E6]'
                }`}
                style={{ fontFamily: 'var(--font-editorial)' }}
              >
                JOE &amp; JORA
              </span>
            </button>

            {/* Right: Day/Night Icon + Icon-Only Menu Button */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setThemeMode(isDay ? 'night' : 'day')}
                title={isDay ? 'Ubah ke Mode Malam' : 'Ubah ke Mode Siang'}
                aria-label={isDay ? 'Ubah ke Mode Malam' : 'Ubah ke Mode Siang'}
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                  isDay
                    ? 'bg-[#FDFBF7] hover:bg-[#F3ECE1] border-[#E0D6C6] text-[#3A3530]'
                    : 'bg-[#241E19] hover:bg-[#2F2720] border-[#44382E] text-[#E3AE7E]'
                }`}
              >
                {isDay ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </button>

              <div ref={menuContainerRef} className="relative">
                <button
                  type="button"
                  data-suppress-portal-greet="true"
                  onClick={() => setIsMenuOpen((prev) => !prev)}
                  aria-expanded={isMenuOpen}
                  aria-haspopup="menu"
                  aria-label="Buka daftar menu portal"
                  title="Menu Portal"
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-lg border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                    isMenuOpen
                      ? isDay
                        ? 'bg-[#7B3B13] border-[#7B3B13] text-[#FDFBF7]'
                        : 'bg-[#9A5020] border-[#9A5020] text-[#FDFBF7]'
                      : isDay
                      ? 'bg-[#FDFBF7] hover:bg-[#F3ECE1] border-[#D4C7B4] text-[#4A250C]'
                      : 'bg-[#241E19] hover:bg-[#2F2720] border-[#44382E] text-[#F2E6D6]'
                  }`}
                >
                  {isMenuOpen ? (
                    <X className="w-4.5 h-4.5 shrink-0" />
                  ) : (
                    <Menu className="w-4.5 h-4.5 shrink-0" />
                  )}
                </button>

                {isMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Daftar Menu Portal"
                    className={`absolute right-0 mt-2 w-64 rounded-xl border shadow-xl py-1.5 z-50 ${
                      isDay
                        ? 'bg-[#FDFBF7] border-[#E0D6C6] text-[#1B1917]'
                        : 'bg-[#1A1613] border-[#382F27] text-[#F5EFE6]'
                    }`}
                  >
                    <button
                      type="button"
                      role="menuitem"
                      data-suppress-portal-greet="true"
                      onClick={() => {
                        setIsMenuOpen(false);
                        handleSelectTeacherRoom();
                      }}
                      className={`w-full px-3.5 py-2.5 flex items-center gap-3 text-left cursor-pointer transition-colors ${
                        isDay ? 'hover:bg-[#F3ECE1]' : 'hover:bg-[#28211B]'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
                          isDay
                            ? 'bg-[#F7F3EB] border-[#DDD2C1] text-[#7B3B13]'
                            : 'bg-[#241E19] border-[#44382E] text-[#D99B66]'
                        }`}
                      >
                        <ShieldCheck className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold leading-tight">
                          Ruang Guru
                        </span>
                        <span
                          className={`block text-[11px] truncate ${
                            isDay ? 'text-[#6B6258]' : 'text-[#A89B8D]'
                          }`}
                        >
                          Kelola kelas &amp; verifikasi sandi
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      data-suppress-portal-greet="true"
                      onClick={() => {
                        setIsMenuOpen(false);
                        setStudentError(null);
                        setShowStudentModal(true);
                      }}
                      className={`w-full px-3.5 py-2.5 flex items-center gap-3 text-left cursor-pointer transition-colors ${
                        isDay ? 'hover:bg-[#F3ECE1]' : 'hover:bg-[#28211B]'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
                          isDay
                            ? 'bg-[#F7F3EB] border-[#DDD2C1] text-[#7B3B13]'
                            : 'bg-[#241E19] border-[#44382E] text-[#D99B66]'
                        }`}
                      >
                        <GraduationCap className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold leading-tight">
                          Ruang Murid
                        </span>
                        <span
                          className={`block text-[11px] truncate ${
                            isDay ? 'text-[#6B6258]' : 'text-[#A89B8D]'
                          }`}
                        >
                          Kode kartu 3D, ujian QR &amp; tugas
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      data-suppress-portal-greet="true"
                      onClick={() => {
                        setIsMenuOpen(false);
                        onOpenPublicInspiration();
                      }}
                      className={`w-full px-3.5 py-2.5 flex items-center gap-3 text-left cursor-pointer transition-colors ${
                        isDay ? 'hover:bg-[#F3ECE1]' : 'hover:bg-[#28211B]'
                      }`}
                    >
                      <span
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${
                          isDay
                            ? 'bg-[#F7F3EB] border-[#DDD2C1] text-[#7B3B13]'
                            : 'bg-[#241E19] border-[#44382E] text-[#D99B66]'
                        }`}
                      >
                        <Sparkles className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold leading-tight">
                          Ruang Inspirasi
                        </span>
                        <span
                          className={`block text-[11px] truncate ${
                            isDay ? 'text-[#6B6258]' : 'text-[#A89B8D]'
                          }`}
                        >
                          Galeri karya &amp; refleksi murid
                        </span>
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Editorial Hero Landing Section */}
      <main className="flex-1 w-full">
        <section className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-6 sm:py-10 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
            {/* Editorial Typography Block (Below robots on mobile, Left on desktop) */}
            <div className="order-2 lg:order-1 lg:col-span-6 space-y-4 sm:space-y-6 lg:pr-6 text-center lg:text-left">
              <p
                className={`text-[11px] sm:text-xs font-semibold tracking-[0.14em] uppercase ${
                  isDay ? 'text-[#8C4618]' : 'text-[#D99B66]'
                }`}
              >
                {subjectName} · Pembelajaran 3D Interaktif
              </p>

              <h1
                className={`font-medium leading-[1.1] tracking-[-0.015em] text-balance ${
                  isDay ? 'text-[#1B1917]' : 'text-[#F8F2E8]'
                }`}
                style={{
                  fontFamily: 'var(--font-editorial)',
                  fontSize: 'clamp(1.95rem, 4.4vw, 3.85rem)',
                }}
              >
                Jelajahi Nilai dan Semangat Pancasila Bersama JOE &amp; JORA
              </h1>

              <p
                className={`max-w-[46ch] mx-auto lg:mx-0 text-sm sm:text-base leading-[1.68] ${
                  isDay ? 'text-[#4A443D]' : 'text-[#C8BCAE]'
                }`}
              >
                Temukan pengalaman belajar Pendidikan Pancasila yang interaktif melalui dialog
                suara real-time, slide materi otomatis, dan permainan tradisional bersama robot
                virtual 3D JOE dan JORA.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-2.5 sm:gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setGreetSignal((s) => s + 1)}
                  className={`w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors shadow-xs ${
                    isDay
                      ? 'bg-[#7B3B13] hover:bg-[#642F0E] text-[#FDFBF7]'
                      : 'bg-[#9A5020] hover:bg-[#B25E28] text-[#FDFBF7]'
                  }`}
                >
                  {robotAudioState.isFetching ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : robotAudioState.isSpeaking ? (
                    <VolumeX className="w-4 h-4 shrink-0" />
                  ) : (
                    <Volume2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {robotAudioState.isSpeaking ? 'Hentikan Sapaan' : 'Sapa JOE & JORA'}
                  </span>
                </button>

                <button
                  type="button"
                  data-suppress-portal-greet="true"
                  onClick={() => setShowDSakuModal(true)}
                  className={`w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors shadow-xs ${
                    isDay
                      ? 'bg-[#7B3B13] hover:bg-[#642F0E] text-[#FDFBF7]'
                      : 'bg-[#2A221C] hover:bg-[#362C24] border border-[#544437] text-[#F2E6D6]'
                  }`}
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>Unduh D&apos;Saku Guru</span>
                </button>
              </div>
            </div>

            {/* Frameless Live 3D JOE & JORA Robots (Top on mobile, Right on desktop) */}
            <div className="order-1 lg:order-2 lg:col-span-6 flex flex-col items-center">
              <div className="w-full max-w-[380px] sm:max-w-[460px] lg:max-w-[540px]">
                <PortalRobotGreetingStage
                  turns={portalGreetingTurns}
                  singleClickTurns={portalSingleClickTurns}
                  stageHeightClass="h-[250px] sm:h-[340px] lg:h-[430px]"
                  autoGreetOnMount={true}
                  paused={anyModalOpen}
                  variant="editorial"
                  solidBackgroundColor={pageBg}
                  externalGreetSignal={greetSignal}
                  onSpeakingStateChange={setRobotAudioState}
                />
              </div>

              <div className="text-center mt-1.5 sm:mt-2 space-y-1 px-2">
                <p
                  className={`text-[11px] sm:text-xs font-semibold tracking-[0.14em] uppercase ${
                    isDay ? 'text-[#8C4618]' : 'text-[#D99B66]'
                  }`}
                >
                  JOE DAN JORA
                </p>
                <p
                  className={`text-xs sm:text-[15px] italic ${
                    isDay ? 'text-[#3A3530]' : 'text-[#D8CCC0]'
                  }`}
                  style={{ fontFamily: 'var(--font-editorial)' }}
                >
                  &ldquo;Merawat Nilai, Menghidupkan Cerita, Melestarikan Budaya.&rdquo;
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Subtle Editorial Overview Band below Hero Hairline */}
        <section
          className={`w-full border-t transition-colors duration-300 ${
            isDay
              ? 'border-[#E6DDD0] bg-[#FAF6EF]'
              : 'border-[#25201B] bg-[#161310]'
          }`}
        >
          <div className="w-full max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-12">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
              <div className="space-y-2">
                <p
                  className={`text-xs font-semibold tabular-nums tracking-[0.08em] ${
                    isDay ? 'text-[#8C4618]' : 'text-[#D99B66]'
                  }`}
                >
                  01. Pembelajaran Interaktif
                </p>
                <h2
                  className={`text-xl font-medium ${
                    isDay ? 'text-[#1B1917]' : 'text-[#F5EFE6]'
                  }`}
                  style={{ fontFamily: 'var(--font-editorial)' }}
                >
                  Dialog &amp; Slide Otomatis
                </h2>
                <p
                  className={`text-sm leading-relaxed ${
                    isDay ? 'text-[#554E46]' : 'text-[#B9AC9D]'
                  }`}
                >
                  Belajar bersama robot 3D JOE dan JORA dengan percakapan suara dua arah serta
                  penyajian materi Pendidikan Pancasila yang terstruktur.
                </p>
              </div>

              <div className="space-y-2">
                <p
                  className={`text-xs font-semibold tabular-nums tracking-[0.08em] ${
                    isDay ? 'text-[#8C4618]' : 'text-[#D99B66]'
                  }`}
                >
                  02. Evaluasi Bermakna
                </p>
                <h2
                  className={`text-xl font-medium ${
                    isDay ? 'text-[#1B1917]' : 'text-[#F5EFE6]'
                  }`}
                  style={{ fontFamily: 'var(--font-editorial)' }}
                >
                  Permainan Tradisional 3D
                </h2>
                <p
                  className={`text-sm leading-relaxed ${
                    isDay ? 'text-[#554E46]' : 'text-[#B9AC9D]'
                  }`}
                >
                  Sepuluh arena lomba Nusantara dengan musik dan efek suara meriah untuk evaluasi
                  formatif kelas yang aktif dan menyenangkan.
                </p>
              </div>

              <div className="space-y-2">
                <p
                  className={`text-xs font-semibold tabular-nums tracking-[0.08em] ${
                    isDay ? 'text-[#8C4618]' : 'text-[#D99B66]'
                  }`}
                >
                  03. Arsip &amp; Apresiasi
                </p>
                <h2
                  className={`text-xl font-medium ${
                    isDay ? 'text-[#1B1917]' : 'text-[#F5EFE6]'
                  }`}
                  style={{ fontFamily: 'var(--font-editorial)' }}
                >
                  Capaian &amp; Karya Murid
                </h2>
                <p
                  className={`text-sm leading-relaxed ${
                    isDay ? 'text-[#554E46]' : 'text-[#B9AC9D]'
                  }`}
                >
                  Akses catatan belajar, ujian sumatif berkode QR, dan galeri karya inspirasi
                  murid melalui menu di bagian atas.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer
        className={`w-full border-t py-5 px-4 sm:px-6 lg:px-10 text-center text-xs transition-colors duration-300 ${
          isDay
            ? 'border-[#E6DDD0] bg-[#FDFBF7] text-[#6B6258]'
            : 'border-[#25201B] bg-[#12100E] text-[#8E8276]'
        }`}
      >
        JOE &amp; JORA · {subjectName} · TA {academicYear} ({activeSemester})
      </footer>

      {/* Modal: Ruang Murid (Secret Code Access Form) */}
      {showStudentModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Masuk Ruang Murid"
          className={`fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm p-3 ${
            isDay ? 'bg-[#1B1917]/45' : 'bg-black/75'
          }`}
        >
          <div
            className={`w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[90dvh] ${
              isDay
                ? 'bg-[#FDFBF7] border-[#E0D6C6] text-[#1B1917]'
                : 'bg-[#1A1613] border-[#382F27] text-[#F5EFE6]'
            }`}
          >
            <div
              className={`px-5 py-4 border-b flex items-center justify-between gap-3 ${
                isDay
                  ? 'border-[#E7DFD2] bg-[#F7F3EB]'
                  : 'border-[#2E2721] bg-[#14110E]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                    isDay
                      ? 'bg-[#F3ECE1] border-[#D4C7B4] text-[#7B3B13]'
                      : 'bg-[#2A221C] border-[#4F3F32] text-[#D99B66]'
                  }`}
                >
                  <GraduationCap className="w-4.5 h-4.5" />
                </div>
                <div className="min-w-0">
                  <h2
                    className="text-lg font-semibold leading-tight truncate"
                    style={{ fontFamily: 'var(--font-editorial)' }}
                  >
                    Ruang Murid
                  </h2>
                  <p
                    className={`text-xs truncate ${
                      isDay ? 'text-[#5C544B]' : 'text-[#A89B8D]'
                    }`}
                  >
                    Capaian Belajar · Ujian QR · Upload Tugas
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowStudentModal(false)}
                aria-label="Tutup Ruang Murid"
                className={`p-1.5 rounded-lg cursor-pointer shrink-0 transition-colors ${
                  isDay
                    ? 'hover:bg-[#EAE0D1] text-[#5C544B]'
                    : 'hover:bg-[#2A221C] text-[#C8BCAE]'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              {pendingExamId && (
                <div
                  className={`rounded-xl border px-3.5 py-2.5 flex items-center gap-2.5 ${
                    isDay
                      ? 'bg-[#F3ECE1] border-[#D4C7B4] text-[#4A250C]'
                      : 'bg-[#241E19] border-[#523F2F] text-[#E6D6C1]'
                  }`}
                >
                  <BookOpenCheck className="w-4 h-4 shrink-0" />
                  <div className="min-w-0 text-xs leading-snug">
                    <strong>Ujian Sumatif Terdeteksi ({pendingExamId}).</strong> Masukkan kode
                    rahasia murid untuk langsung memulai ujian.
                  </div>
                </div>
              )}

              <form onSubmit={(e) => void handleStudentLogin(e)} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="student-access-code"
                    className={`block text-xs font-semibold mb-1.5 ${
                      isDay ? 'text-[#5C2B0E]' : 'text-[#D99B66]'
                    }`}
                  >
                    Kode Rahasia Kartu 3D JOE &amp; JORA
                  </label>
                  <div className="relative">
                    <KeyRound
                      className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none ${
                        isDay ? 'text-[#8C7F70]' : 'text-[#8E8276]'
                      }`}
                    />
                    <input
                      id="student-access-code"
                      type="text"
                      value={codeInput}
                      autoFocus
                      onChange={(e) => {
                        setCodeInput(e.target.value.toUpperCase());
                        if (studentError) setStudentError(null);
                      }}
                      placeholder="Contoh: B2U-7K9M2P"
                      maxLength={24}
                      autoComplete="off"
                      className={`w-full pl-9 pr-3 py-2.5 rounded-lg border font-mono text-sm font-bold tracking-widest focus:outline-none focus:ring-2 ${
                        isDay
                          ? 'bg-white border-[#D4C7B4] text-[#5C2B0E] placeholder:text-[#9E9284] focus:ring-[#7B3B13]/30 focus:border-[#7B3B13]'
                          : 'bg-[#12100E] border-[#423830] text-[#E6B88A] placeholder:text-[#6E6358] focus:ring-[#D99B66]/30 focus:border-[#D99B66]'
                      }`}
                    />
                  </div>
                </div>

                {studentError && (
                  <div
                    className={`rounded-lg border px-3 py-2 text-xs leading-snug ${
                      isDay
                        ? 'bg-rose-50 border-rose-300 text-rose-800'
                        : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                    }`}
                  >
                    {studentError}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoadingStudent || !codeInput.trim()}
                  className={`w-full py-2.5 px-4 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50 ${
                    isDay
                      ? 'bg-[#7B3B13] hover:bg-[#642F0E] text-[#FDFBF7]'
                      : 'bg-[#9A5020] hover:bg-[#B25E28] text-[#FDFBF7]'
                  }`}
                >
                  {isLoadingStudent ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Membuka Ruang Murid...</span>
                    </>
                  ) : (
                    <>
                      <span>Masuk Ruang Murid</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Password Verification Gate Modal for Ruang Guru */}
      {showVoiceGateModal && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm p-3 ${
            isDay ? 'bg-[#1B1917]/45' : 'bg-black/80'
          }`}
        >
          <div
            className={`w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden flex flex-col max-h-[92vh] ${
              isDay
                ? 'bg-[#FDFBF7] border-[#E0D6C6]'
                : 'bg-[#1A1613] border-[#382F27]'
            }`}
          >
            <div
              className={`px-4 py-3 border-b flex items-center justify-between ${
                isDay
                  ? 'border-[#E7DFD2] bg-[#F7F3EB]'
                  : 'border-[#2E2721] bg-[#14110E]'
              }`}
            >
              <div
                className={`flex items-center gap-2 text-sm font-bold ${
                  isDay ? 'text-[#5C2B0E]' : 'text-[#E3AE7E]'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Verifikasi Sandi Ruang Guru</span>
              </div>
              <button
                type="button"
                onClick={() => setShowVoiceGateModal(false)}
                className={`p-1.5 rounded-lg cursor-pointer ${
                  isDay
                    ? 'hover:bg-[#EAE0D1] text-[#5C544B]'
                    : 'hover:bg-[#2A221C] text-[#C8BCAE]'
                }`}
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <Suspense
              fallback={
                <div className="p-8 flex items-center justify-center gap-2 text-sm text-[#8E8276]">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menyiapkan verifikasi...</span>
                </div>
              }
            >
              <AdminVoiceGate
                voiceProfile={voiceProfile}
                isVerifiedGoogleAdmin={isVerifiedGoogleAdmin}
                targetLabel="Ruang Guru"
                allowSkipEnrollment={false}
                onSaveVoiceProfile={onSaveVoiceProfile}
                onUnlocked={() => {
                  setShowVoiceGateModal(false);
                  onEnterTeacherPortal();
                }}
              />
            </Suspense>
          </div>
        </div>
      )}

      {/* Download Modal: Aplikasi D'Saku Guru (Google Drive) */}
      {showDSakuModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Unduh Aplikasi D'Saku Guru"
          className={`fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm p-3 ${
            isDay ? 'bg-[#1B1917]/45' : 'bg-black/80'
          }`}
        >
          <div
            className={`w-full max-w-md max-h-[90dvh] rounded-2xl border shadow-2xl overflow-y-auto flex flex-col ${
              isDay
                ? 'bg-[#FDFBF7] border-[#E0D6C6] text-[#1B1917]'
                : 'bg-[#1A1613] border-[#382F27] text-[#F5EFE6]'
            }`}
          >
            <div
              className={`px-4 py-3.5 border-b flex items-center justify-between gap-2 ${
                isDay
                  ? 'border-[#E7DFD2] bg-[#F7F3EB]'
                  : 'border-[#2E2721] bg-[#14110E]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    isDay
                      ? 'bg-[#7B3B13] text-[#FDFBF7]'
                      : 'bg-[#2A221C] text-[#D99B66] border border-[#4F3F32]'
                  }`}
                >
                  <Download className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm font-bold truncate">Unduh Aplikasi D&apos;Saku Guru</h2>
                  <p
                    className={`text-[11px] truncate ${
                      isDay ? 'text-[#5C544B]' : 'text-[#A89B8D]'
                    }`}
                  >
                    Tersimpan di Google Drive · Unduh langsung ke perangkat
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDSakuModal(false)}
                aria-label="Tutup jendela unduh"
                className={`p-1.5 rounded-lg cursor-pointer shrink-0 ${
                  isDay
                    ? 'hover:bg-[#EAE0D1] text-[#5C544B]'
                    : 'hover:bg-[#2A221C] text-[#C8BCAE]'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              <div
                className={`rounded-xl border p-3.5 text-xs leading-relaxed space-y-1.5 ${
                  isDay
                    ? 'bg-[#F3ECE1] border-[#DDD2C1] text-[#3A3530]'
                    : 'bg-[#231D18] border-[#3E332A] text-[#D8CCC0]'
                }`}
              >
                <p>
                  File <strong>Aplikasi D&apos;Saku Guru (.apk)</strong> siap diunduh langsung
                  dari Google Drive tanpa layar pratinjau.
                </p>
                <p className="opacity-90">
                  Jika HP Android meminta izin saat instalasi, pilih{' '}
                  <strong>Tetap unduh</strong> lalu aktifkan{' '}
                  <strong>Izinkan dari sumber ini</strong>.
                </p>
              </div>

              <div className="space-y-2">
                <a
                  href={parsedDSakuLinks.directDownloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`w-full py-3 px-4 rounded-lg text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors ${
                    isDay
                      ? 'bg-[#7B3B13] hover:bg-[#642F0E] text-[#FDFBF7]'
                      : 'bg-[#9A5020] hover:bg-[#B25E28] text-[#FDFBF7]'
                  }`}
                >
                  <Download className="w-4 h-4 shrink-0" />
                  <span>
                    {parsedDSakuLinks.isFolder
                      ? "Buka Folder Google Drive D'Saku Guru"
                      : "Unduh Langsung APK D'Saku Guru"}
                  </span>
                </a>

                {!parsedDSakuLinks.isFolder && (
                  <a
                    href={parsedDSakuLinks.viewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full py-2.5 px-4 rounded-lg border font-semibold text-xs flex items-center justify-center gap-2 transition-colors ${
                      isDay
                        ? 'bg-[#FDFBF7] hover:bg-[#F3ECE1] border-[#D4C7B4] text-[#4A250C]'
                        : 'bg-[#241E19] hover:bg-[#2F2720] border-[#44382E] text-[#E6D6C1]'
                    }`}
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    <span>Buka Link Alternatif (Google Drive)</span>
                  </a>
                )}
              </div>

              <div
                className={`flex items-center justify-start pt-2 border-t ${
                  isDay ? 'border-[#E7DFD2]' : 'border-[#2E2721]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => void handleCopyDSakuLink()}
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                    isDay
                      ? 'text-[#5C544B] hover:text-[#1B1917]'
                      : 'text-[#C8BCAE] hover:text-white'
                  }`}
                >
                  {dSakuCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-600">Tautan Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Tautan</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

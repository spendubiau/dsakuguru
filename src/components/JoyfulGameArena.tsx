import React, { useState } from 'react';
import {
  ArrowUpDown,
  CircleDot,
  Cookie,
  Flag,
  Footprints,
  Gamepad2,
  Layers,
  Ship,
  Target,
  Trophy,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import type { ChapterData } from '../data/curriculum';
import type { ClassRoster } from '../data/classroomData';
import type { FormativeAssessmentRecord } from '../data/teacherGradebook';
import {
  TugOfWarFormativeGame,
  type Formative3DGameMode,
} from './TugOfWarFormativeGame';
import type { RobotCostumeMode } from './RobotStage3D';

interface JoyfulGameArenaProps {
  chapter: ChapterData;
  isFullscreen?: boolean;
  rosters?: ClassRoster[];
  formativeRecords?: FormativeAssessmentRecord[];
  costumeMode?: RobotCostumeMode;
  onSaveFormativeRecords?: (records: FormativeAssessmentRecord[]) => void;
  onOpenGradebook?: (initialTab?: 'formatif' | 'sumatif') => void;
}

const GAME_CARDS: Array<{
  mode: Formative3DGameMode;
  num: string;
  title: string;
  desc: string;
  activeClass: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    mode: 'tarik_tambang',
    num: '1',
    title: 'Tarik Tambang 3D',
    desc: 'Duel tarik tali JOE vs JORA',
    activeClass: 'bg-blue-600 border-blue-400 text-white shadow-sm',
    icon: Flag,
  },
  {
    mode: 'panjat_pinang',
    num: '2',
    title: 'Panjat Pinang 3D',
    desc: 'Peluk tiang & panjat ke puncak',
    activeClass: 'bg-amber-600 border-amber-400 text-white shadow-sm',
    icon: Trophy,
  },
  {
    mode: 'makan_kerupuk',
    num: '3',
    title: 'Makan Kerupuk 3D',
    desc: 'Lompat & gigit kerupuk gantung',
    activeClass: 'bg-orange-600 border-orange-400 text-white shadow-sm',
    icon: Cookie,
  },
  {
    mode: 'balap_karung',
    num: '4',
    title: 'Balap Karung 3D',
    desc: 'Lompat karung goni ke Finish',
    activeClass: 'bg-emerald-600 border-emerald-400 text-white shadow-sm',
    icon: Footprints,
  },
  {
    mode: 'gebuk_bantal',
    num: '5',
    title: 'Gebuk Bantal 3D',
    desc: 'Di atas bambu · kalah jatuh ke air!',
    activeClass: 'bg-sky-600 border-sky-400 text-white shadow-sm',
    icon: Waves,
  },
  {
    mode: 'dayung_perahu',
    num: '6',
    title: 'Dayung Perahu 3D',
    desc: 'Balap perahu katir Teluk Buol',
    activeClass: 'bg-cyan-600 border-cyan-400 text-white shadow-sm',
    icon: Ship,
  },
  {
    mode: 'balap_egrang',
    num: '7',
    title: 'Balap Egrang 3D',
    desc: 'Langkah tinggi egrang bambu',
    activeClass: 'bg-lime-600 border-lime-400 text-white shadow-sm',
    icon: ArrowUpDown,
  },
  {
    mode: 'kelereng_sendok',
    num: '8',
    title: 'Kelereng Sendok 3D',
    desc: 'Jaga kelereng stabil di sendok',
    activeClass: 'bg-indigo-600 border-indigo-400 text-white shadow-sm',
    icon: CircleDot,
  },
  {
    mode: 'paku_botol',
    num: '9',
    title: 'Paku ke Botol 3D',
    desc: 'Arahkan paku tali tepat ke botol',
    activeClass: 'bg-teal-600 border-teal-400 text-white shadow-sm',
    icon: Target,
  },
  {
    mode: 'balap_bakiak',
    num: '10',
    title: 'Balap Bakiak 3D',
    desc: 'Langkah kompak bakiak Nusantara',
    activeClass: 'bg-rose-600 border-rose-400 text-white shadow-sm',
    icon: Layers,
  },
];

export const JoyfulGameArena: React.FC<JoyfulGameArenaProps> = ({
  chapter,
  isFullscreen = false,
  rosters = [],
  formativeRecords = [],
  costumeMode = 'adat_buol',
  onSaveFormativeRecords,
  onOpenGradebook,
}) => {
  const [activeGameMode, setActiveGameMode] = useState<Formative3DGameMode>('tarik_tambang');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  return (
    <div className="space-y-4">
      {/* Compact Header + 10-Game 3D Switcher */}
      <div className="rounded-2xl bg-slate-900 text-white p-4 sm:p-5 border border-slate-800 space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center shrink-0">
              <Gamepad2 className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
                Arena 10 Lomba Formatif 3D JOE &amp; JORA · SMPN 2 BIAU
              </h3>
              <p className="text-xs sm:text-sm text-slate-300">
                Bab {chapter.chapterNumber}: {chapter.title} · 10 soal acak adil · Min. 6/10 benar (60%) = Tuntas · Musik Lomba &amp; Peringkat Tertinggi
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer self-start sm:self-auto"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Audio Aktif</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                <span>Audio Mati</span>
              </>
            )}
          </button>
        </div>

        {/* Clean 10-Game 3D Selector Grid (2 Rows x 5 Columns on Desktop) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 pt-2 border-t border-slate-800">
          {GAME_CARDS.map((card) => {
            const Icon = card.icon;
            const isActive = activeGameMode === card.mode;
            return (
              <button
                key={card.mode}
                type="button"
                onClick={() => setActiveGameMode(card.mode)}
                className={`flex flex-col justify-between gap-1.5 px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  isActive
                    ? card.activeClass
                    : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="inline-flex items-center gap-1.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0 text-amber-200" />
                    <span className="text-xs font-extrabold truncate">
                      {card.num}. {card.title}
                    </span>
                  </div>
                  {isActive && (
                    <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-white/20 text-white shrink-0">
                      Aktif
                    </span>
                  )}
                </div>
                <div className="text-[11px] opacity-85 truncate">{card.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active 3D Formative Game (All 10 3D Competition Games with Exact 3D JOE & JORA) */}
      <TugOfWarFormativeGame
        chapter={chapter}
        rosters={rosters}
        formativeRecords={formativeRecords}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((v) => !v)}
        gameMode={activeGameMode}
        onChangeGameMode={setActiveGameMode}
        isFullscreen={isFullscreen}
        costumeMode={costumeMode}
        onSaveFormativeRecords={(recs) => onSaveFormativeRecords?.(recs)}
        onOpenGradebook={onOpenGradebook}
      />
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Check,
  Medal,
  Plus,
  Search,
  Trash2,
  Trophy,
  Volume2,
  X,
} from 'lucide-react';
import type { ClassRoster } from '../data/classroomData';
import {
  PANCASILA_CHARACTER_BADGES,
  buildCharacterLeaderboard,
  getCharacterBadgeMeta,
  type CharacterBadgeId,
  type StudentPointEvent,
} from '../data/characterPoints';
import { formatWitaDateKeyShort } from '../lib/witaTime';

interface CharacterPointsModalProps {
  isOpen: boolean;
  rosters: ClassRoster[];
  activeClassId: string;
  events: StudentPointEvent[];
  onAwardPoints: (payload: {
    classId: string;
    studentId: string;
    studentName: string;
    points: number;
    badgeId: CharacterBadgeId;
    reason: string;
    awardedBy: 'joe' | 'jora' | 'guru';
    announceWithRobot?: boolean;
  }) => void;
  onDeleteEvent: (eventId: string) => void;
  onClose: () => void;
}

const POINT_PRESETS = [5, 10, 15, 20];

export const CharacterPointsModal: React.FC<CharacterPointsModalProps> = ({
  isOpen,
  rosters,
  activeClassId,
  events,
  onAwardPoints,
  onDeleteEvent,
  onClose,
}) => {
  const [selectedClassId, setSelectedClassId] = useState<string>(
    activeClassId || rosters[0]?.id || ''
  );
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [studentSearch, setStudentSearch] = useState<string>('');
  const [selectedBadgeId, setSelectedBadgeId] = useState<CharacterBadgeId>('bernalar_kritis');
  const [points, setPoints] = useState<number>(10);
  const [reason, setReason] = useState<string>('Aktif menjawab pertanyaan di depan kelas');
  const [announceWithRobot, setAnnounceWithRobot] = useState<boolean>(true);
  const [activeView, setActiveView] = useState<'award' | 'leaderboard' | 'history'>('award');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && activeClassId) {
      setSelectedClassId(activeClassId);
    }
  }, [isOpen, activeClassId]);

  const currentRoster = useMemo(
    () => rosters.find((r) => r.id === selectedClassId) ?? rosters[0],
    [rosters, selectedClassId]
  );

  useEffect(() => {
    if (currentRoster && currentRoster.students.length > 0) {
      const stillExists = currentRoster.students.some((s) => s.id === selectedStudentId);
      if (!stillExists) {
        setSelectedStudentId(currentRoster.students[0].id);
      }
    }
  }, [currentRoster, selectedStudentId]);

  const filteredStudents = useMemo(() => {
    if (!currentRoster) return [];
    const q = studentSearch.trim().toLowerCase();
    if (!q) return currentRoster.students;
    return currentRoster.students.filter(
      (s) => s.name.toLowerCase().includes(q) || String(s.number).includes(q)
    );
  }, [currentRoster, studentSearch]);

  const leaderboard = useMemo(
    () => buildCharacterLeaderboard(rosters, events, selectedClassId || 'ALL'),
    [rosters, events, selectedClassId]
  );

  const classEvents = useMemo(
    () => events.filter((e) => !selectedClassId || e.classId === selectedClassId).slice(0, 40),
    [events, selectedClassId]
  );

  const totalClassPoints = useMemo(
    () => classEvents.reduce((sum, ev) => sum + ev.points, 0),
    [classEvents]
  );

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentRoster) return;
    const student = currentRoster.students.find((s) => s.id === selectedStudentId);
    if (!student) return;

    const badge = getCharacterBadgeMeta(selectedBadgeId);
    onAwardPoints({
      classId: currentRoster.id,
      studentId: student.id,
      studentName: student.name,
      points,
      badgeId: selectedBadgeId,
      reason: reason.trim() || `Lencana ${badge.label}`,
      awardedBy: 'guru',
      announceWithRobot,
    });
    setSavedFeedback(`+${points} poin (${badge.shortLabel}) diberikan kepada ${student.name}`);
    window.setTimeout(() => setSavedFeedback(null), 3200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[92vh] bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-800 bg-slate-950/70">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400 shrink-0" />
              <span className="truncate">Poin Keaktifan &amp; Lencana Karakter Pancasila</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Catat keaktifan dan nilai sikap Profil Pelajar Pancasila secara langsung atau lewat perintah suara JOE/JORA.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel poin karakter"
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Class Filter & View Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b border-slate-800 bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <label htmlFor="char-class-select" className="text-xs font-semibold text-slate-400">
              Kelas
            </label>
            <select
              id="char-class-select"
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-sky-500"
            >
              {rosters.map((r) => (
                <option key={r.id} value={r.id}>
                  Kelas {r.className} ({r.students.length} siswa)
                </option>
              ))}
            </select>
            <span className="text-xs text-slate-400 hidden sm:inline">
              · Total kelas <strong className="text-amber-300 tabular-nums">{totalClassPoints}</strong> poin
            </span>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800">
            {[
              { id: 'award' as const, label: 'Beri Poin' },
              { id: 'leaderboard' as const, label: 'Peringkat Kelas' },
              { id: 'history' as const, label: `Riwayat (${classEvents.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveView(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  activeView === tab.id
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {savedFeedback && (
            <div className="mb-4 px-4 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 text-xs font-semibold flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{savedFeedback}</span>
            </div>
          )}

          {activeView === 'award' && (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Student Picker */}
              <div className="lg:col-span-5 flex flex-col gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Cari nama atau nomor urut siswa..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                  />
                </div>

                <div className="rounded-xl bg-slate-950 border border-slate-800 max-h-72 overflow-y-auto divide-y divide-slate-800/70">
                  {filteredStudents.map((student) => {
                    const isSelected = student.id === selectedStudentId;
                    const stat = leaderboard.find((l) => l.studentId === student.id);
                    return (
                      <button
                        key={student.id}
                        type="button"
                        onClick={() => setSelectedStudentId(student.id)}
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-sky-600/25 text-white'
                            : 'text-slate-200 hover:bg-slate-900'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="text-[11px] font-mono tabular-nums text-slate-400 w-5 text-right shrink-0">
                            {student.number}
                          </span>
                          <span className="text-xs font-semibold truncate">{student.name}</span>
                        </div>
                        <span className="text-[11px] font-mono tabular-nums text-amber-300 shrink-0">
                          {stat?.totalPoints ?? 0} pt
                        </span>
                      </button>
                    );
                  })}
                  {filteredStudents.length === 0 && (
                    <div className="p-4 text-center text-xs text-slate-400">
                      Siswa tidak ditemukan.
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Badge & Points Selector */}
              <div className="lg:col-span-7 space-y-4">
                <div>
                  <div className="text-xs font-semibold text-slate-300 mb-2">
                    Pilih Lencana Karakter Profil Pelajar Pancasila
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PANCASILA_CHARACTER_BADGES.map((badge) => {
                      const active = selectedBadgeId === badge.id;
                      return (
                        <button
                          key={badge.id}
                          type="button"
                          onClick={() => setSelectedBadgeId(badge.id)}
                          className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                            active
                              ? `${badge.accentBg} ${badge.accentBorder} text-white`
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className={`text-xs font-bold ${active ? badge.accentText : 'text-slate-100'}`}>
                              {badge.label}
                            </span>
                            <span className="text-[10px] text-slate-400">{badge.silaRef}</span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1 line-clamp-2">
                            {badge.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-300 mb-1.5">
                      Jumlah Poin Keaktifan
                    </div>
                    <div className="flex items-center gap-1.5">
                      {POINT_PRESETS.map((val) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => setPoints(val)}
                          className={`flex-1 py-2 rounded-lg text-xs font-bold tabular-nums border transition-colors cursor-pointer ${
                            points === val
                              ? 'bg-amber-500 text-slate-950 border-amber-400'
                              : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-500'
                          }`}
                        >
                          +{val}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="char-reason-input"
                      className="block text-xs font-semibold text-slate-300 mb-1.5"
                    >
                      Catatan / Alasan Apresiasi
                    </label>
                    <input
                      id="char-reason-input"
                      type="text"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      maxLength={200}
                      placeholder="Mis. Menjawab studi kasus dengan tepat"
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={announceWithRobot}
                      onChange={(e) => setAnnounceWithRobot(e.target.checked)}
                      className="w-4 h-4 accent-sky-500"
                    />
                    <Volume2 className="w-3.5 h-3.5 text-sky-400" />
                    <span>Umumkan apresiasi dengan suara JOE / JORA</span>
                  </label>

                  <button
                    type="submit"
                    disabled={!selectedStudentId}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Berikan +{points} Poin &amp; Lencana</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {activeView === 'leaderboard' && (
            <div className="space-y-4">
              {/* Top 3 Highlight */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {leaderboard.slice(0, 3).map((item, idx) => {
                  const badge = item.topBadgeId ? getCharacterBadgeMeta(item.topBadgeId) : null;
                  return (
                    <div
                      key={item.studentId}
                      className="rounded-xl bg-slate-950 border border-slate-800 p-4 flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                          <Trophy className="w-4 h-4" />
                          Peringkat #{idx + 1}
                        </span>
                        <span className="text-lg font-extrabold text-white tabular-nums">
                          {item.totalPoints} pt
                        </span>
                      </div>
                      <div className="text-sm font-bold text-white truncate">{item.studentName}</div>
                      <div className="text-[11px] text-slate-400">
                        Kelas {item.className} · {item.eventCount} apresiasi
                        {badge ? ` · ${badge.shortLabel}` : ''}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Full Table */}
              <div className="rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-900 border-b border-slate-800 text-slate-400">
                      <th className="py-2.5 px-3 font-semibold w-12">Rank</th>
                      <th className="py-2.5 px-3 font-semibold">Nama Siswa</th>
                      <th className="py-2.5 px-3 font-semibold">Lencana Dominan</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Apresiasi</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Total Poin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {leaderboard.map((row, idx) => {
                      const badge = row.topBadgeId ? getCharacterBadgeMeta(row.topBadgeId) : null;
                      return (
                        <tr key={row.studentId} className="hover:bg-slate-900/50">
                          <td className="py-2 px-3 font-mono tabular-nums text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="py-2 px-3 font-semibold text-slate-100">
                            {row.studentName}
                          </td>
                          <td className="py-2 px-3 text-slate-300">
                            {badge ? (
                              <span className={`font-semibold ${badge.accentText}`}>
                                {badge.label}
                              </span>
                            ) : (
                              <span className="text-slate-500">Belum ada lencana</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-300">
                            {row.eventCount}×
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-amber-300">
                            {row.totalPoints}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeView === 'history' && (
            <div className="space-y-2.5">
              {classEvents.length === 0 ? (
                <div className="rounded-xl bg-slate-950 border border-slate-800 p-8 text-center text-xs text-slate-400">
                  Belum ada riwayat poin keaktifan untuk kelas ini. Coba berikan poin atau ucapkan:
                  &ldquo;Jora, beri 10 poin keaktifan untuk ...&rdquo;
                </div>
              ) : (
                classEvents.map((ev) => {
                  const badge = getCharacterBadgeMeta(ev.badgeId);
                  return (
                    <div
                      key={ev.id}
                      className="rounded-xl bg-slate-950 border border-slate-800 px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Medal className={`w-4 h-4 shrink-0 ${badge.accentText}`} />
                          <span className="text-xs font-bold text-white">{ev.studentName}</span>
                          <span className="text-xs font-bold text-amber-300 tabular-nums">
                            +{ev.points} poin
                          </span>
                          <span className={`text-[11px] font-semibold ${badge.accentText}`}>
                            · {badge.label}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {ev.reason} · {formatWitaDateKeyShort(ev.dateKey)} · Oleh{' '}
                          {ev.awardedBy === 'joe'
                            ? 'Robot JOE'
                            : ev.awardedBy === 'jora'
                            ? 'Robot JORA'
                            : 'Pak Guru Asari'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteEvent(ev.id)}
                        aria-label="Hapus catatan poin"
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

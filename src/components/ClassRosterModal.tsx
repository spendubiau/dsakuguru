import React, { useMemo, useState } from 'react';
import {
  ClipboardList,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  normalizeClassName,
  type ClassRoster,
  type StudentEntry,
} from '../data/classroomData';

interface ClassRosterModalProps {
  isOpen: boolean;
  rosters: ClassRoster[];
  onClose: () => void;
  onUpdateRosters: (next: ClassRoster[]) => void;
  onOpenAttendanceForClass: (classId: string) => void;
}

export const ClassRosterModal: React.FC<ClassRosterModalProps> = ({
  isOpen,
  rosters,
  onClose,
  onUpdateRosters,
  onOpenAttendanceForClass,
}) => {
  const [selectedClassId, setSelectedClassId] = useState<string>(rosters[0]?.id ?? '');
  const [newClassName, setNewClassName] = useState('');
  const [newClassGrade, setNewClassGrade] = useState<7 | 8 | 9>(7);
  const [singleStudentName, setSingleStudentName] = useState('');
  const [bulkText, setBulkText] = useState('');
  const [showBulkBox, setShowBulkBox] = useState(false);

  const activeRoster = useMemo(
    () => rosters.find((r) => r.id === selectedClassId) ?? rosters[0] ?? null,
    [rosters, selectedClassId]
  );

  if (!isOpen) return null;

  const reindexStudents = (list: StudentEntry[]): StudentEntry[] =>
    list.map((s, idx) => ({ ...s, number: idx + 1 }));

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeClassName(newClassName);
    if (!cleaned) return;
    if (rosters.some((r) => normalizeClassName(r.className) === cleaned)) {
      const existing = rosters.find((r) => normalizeClassName(r.className) === cleaned);
      if (existing) setSelectedClassId(existing.id);
      setNewClassName('');
      return;
    }

    const inferredGrade: 7 | 8 | 9 = cleaned.startsWith('8')
      ? 8
      : cleaned.startsWith('9')
      ? 9
      : newClassGrade;

    const created: ClassRoster = {
      id: `kelas-${cleaned.toLowerCase()}-${Date.now().toString(36)}`,
      className: cleaned,
      grade: inferredGrade,
      students: [],
    };
    const next = [...rosters, created];
    onUpdateRosters(next);
    setSelectedClassId(created.id);
    setNewClassName('');
  };

  const handleDeleteClass = (classId: string) => {
    if (rosters.length <= 1) return;
    const next = rosters.filter((r) => r.id !== classId);
    onUpdateRosters(next);
    if (selectedClassId === classId && next[0]) {
      setSelectedClassId(next[0].id);
    }
  };

  const handleAddSingleStudent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoster) return;
    const trimmed = singleStudentName.trim();
    if (!trimmed) return;

    const newEntry: StudentEntry = {
      id: `${activeRoster.id}-s-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      number: activeRoster.students.length + 1,
      name: trimmed,
    };

    const next = rosters.map((r) =>
      r.id === activeRoster.id
        ? { ...r, students: reindexStudents([...r.students, newEntry]) }
        : r
    );
    onUpdateRosters(next);
    setSingleStudentName('');
  };

  const handleBulkImport = (replaceExisting: boolean) => {
    if (!activeRoster) return;
    const lines = bulkText
      .split(/\r?\n/)
      .map((line) => line.replace(/^\s*\d+[.)\-\s]+/, '').trim())
      .filter((line) => line.length >= 2);

    if (lines.length === 0) return;

    const imported: StudentEntry[] = lines.map((name, i) => ({
      id: `${activeRoster.id}-b-${Date.now()}-${i}`,
      number: i + 1,
      name,
    }));

    const next = rosters.map((r) =>
      r.id === activeRoster.id
        ? {
            ...r,
            students: reindexStudents(
              replaceExisting ? imported : [...r.students, ...imported]
            ),
          }
        : r
    );
    onUpdateRosters(next);
    setBulkText('');
    setShowBulkBox(false);
  };

  const handleDeleteStudent = (studentId: string) => {
    if (!activeRoster) return;
    const next = rosters.map((r) =>
      r.id === activeRoster.id
        ? {
            ...r,
            students: reindexStudents(r.students.filter((s) => s.id !== studentId)),
          }
        : r
    );
    onUpdateRosters(next);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[88vh] rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-sky-400" />
              <h2 className="text-base font-extrabold text-white">
                Data Kelas &amp; Daftar Siswa · JOE &amp; JORA
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Kelola kelas dan nama siswa agar Robot JOE &amp; JORA bisa mengabsen dan mengacak siswa sesuai data asli Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Data Kelas"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* Left: Create Class + Class List */}
          <div className="w-full md:w-64 border-b md:border-b-0 md:border-r border-slate-800 bg-slate-950/50 p-4 flex flex-col gap-3 shrink-0 overflow-y-auto">
            {/* Add New Class Form (Always visible at top) */}
            <form onSubmit={handleAddClass} className="pb-3 border-b border-slate-800 space-y-2">
              <div className="text-xs font-bold text-slate-200">Tambah Kelas Baru</div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newClassName}
                  onChange={(e) => {
                    const val = e.target.value;
                    setNewClassName(val);
                    const norm = normalizeClassName(val);
                    if (norm.startsWith('7')) setNewClassGrade(7);
                    else if (norm.startsWith('8')) setNewClassGrade(8);
                    else if (norm.startsWith('9')) setNewClassGrade(9);
                  }}
                  placeholder="Mis. 7C / 8B"
                  className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
                <select
                  value={newClassGrade}
                  onChange={(e) => setNewClassGrade(Number(e.target.value) as 7 | 8 | 9)}
                  className="px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200"
                >
                  <option value={7}>Kls 7</option>
                  <option value={8}>Kls 8</option>
                  <option value={9}>Kls 9</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Kelas</span>
              </button>
            </form>

            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Daftar Kelas ({rosters.length})
            </div>

            <div className="space-y-1.5">
              {rosters.map((r) => {
                const active = r.id === activeRoster?.id;
                return (
                  <div
                    key={r.id}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 border transition-colors ${
                      active
                        ? 'bg-sky-600/20 border-sky-500 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800/80'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedClassId(r.id)}
                      className="flex-1 text-left cursor-pointer"
                    >
                      <div className="text-sm font-bold">Kelas {r.className}</div>
                      <div className="text-[11px] text-slate-400">
                        {r.students.length} siswa
                      </div>
                    </button>
                    {rosters.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleDeleteClass(r.id)}
                        title={`Hapus Kelas ${r.className}`}
                        className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Active Class Student Roster */}
          {activeRoster && (
            <div className="flex-1 min-h-0 flex flex-col p-4 gap-3 overflow-hidden">
              <div className="flex items-center justify-between gap-2 flex-wrap shrink-0">
                <div>
                  <h3 className="text-sm font-extrabold text-white">
                    Siswa Kelas {activeRoster.className} ({activeRoster.students.length} orang)
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Contoh perintah suara: <span className="text-sky-300">"Hai Joe, bantu saya absen murid kelas {activeRoster.className}"</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowBulkBox((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-amber-300 cursor-pointer"
                  >
                    <ClipboardList className="w-3.5 h-3.5" />
                    <span>{showBulkBox ? 'Tutup Paste Massal' : 'Paste Daftar Nama'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAttendanceForClass(activeRoster.id);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                  >
                    <span>Buka Papan Absen</span>
                  </button>
                </div>
              </div>

              {/* Bulk Paste Box */}
              {showBulkBox && (
                <div className="rounded-xl bg-slate-950 border border-amber-500/40 p-3 space-y-2 shrink-0">
                  <p className="text-xs text-slate-300">
                    Tempel (paste) daftar nama siswa (1 nama per baris, nomor urut otomatis dibersihkan):
                  </p>
                  <textarea
                    rows={5}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder={'1. Ahmad Fauzan\n2. Aisyah Putri\n3. Budi Santoso'}
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 p-2.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                  />
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => handleBulkImport(false)}
                      className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Tambahkan ke Daftar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBulkImport(true)}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Ganti Seluruh Daftar
                    </button>
                  </div>
                </div>
              )}

              {/* Add Single Student */}
              <form onSubmit={handleAddSingleStudent} className="flex gap-2 shrink-0">
                <input
                  type="text"
                  value={singleStudentName}
                  onChange={(e) => setSingleStudentName(e.target.value)}
                  placeholder={`Tambah nama siswa ke Kelas ${activeRoster.className}...`}
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Tambah</span>
                </button>
              </form>

              {/* Student List */}
              <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
                {activeRoster.students.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    Daftar siswa masih kosong. Tambahkan satu per satu atau gunakan tombol{' '}
                    <strong className="text-amber-300">Paste Daftar Nama</strong>.
                  </div>
                ) : (
                  activeRoster.students.map((student) => (
                    <div
                      key={student.id}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-950/75 border border-slate-800 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 text-right font-mono font-bold text-sky-400 shrink-0">
                          {student.number}.
                        </span>
                        <span className="font-semibold text-slate-100 truncate">
                          {student.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteStudent(student.id)}
                        title="Hapus siswa"
                        className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

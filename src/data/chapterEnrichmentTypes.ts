export type CaseStudyContext =
  | 'Sekolah'
  | 'Keluarga'
  | 'Masyarakat'
  | 'Ruang Digital'
  | 'Berbangsa & Bernegara';

export interface CaseStudyQuestion {
  nomor: number;
  judulKasus: string;
  konteks: CaseStudyContext;
  skenario: string;
  pertanyaan: string;
  panduanJawaban: string;
}

export interface MaterialDeepeningPoint {
  uraianTambahan: string;
  poinKunci: string[];
  dasarNilaiAtauHukum: string;
}

export interface ChapterSummaryNote {
  judulRangkuman: string;
  catatanInti: {
    judul: string;
    isi: string;
  }[];
  istilahKunci: {
    istilah: string;
    arti: string;
  }[];
  contohPenerapanSingkat: string[];
  pesanKunci: string;
}

export interface ChapterEnrichment {
  chapterId: string;
  pendalamanPoin: [MaterialDeepeningPoint, MaterialDeepeningPoint, MaterialDeepeningPoint];
  materiTambahanSlide2: {
    label: string;
    title: string;
    content: string;
  };
  materiTambahanSlide3: {
    label: string;
    title: string;
    content: string;
  };
  rangkuman: ChapterSummaryNote;
  soalStudiKasus: CaseStudyQuestion[];
}

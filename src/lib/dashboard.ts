import { hitungHasil, quizAktif } from "@/lib/quiz";
import type { HasilQuiz, Kegiatan, NilaiManualQuiz, SoalQuiz } from "@/lib/types";

export const AMBANG_PRETEST = 70; // nilai
export const AMBANG_POSTTEST = 70; 


// hasil dan nilaiManual sudah difilter per pegawai; null bila quiz belum dikerjakan
export function ambilNilaiQuiz(
  hasil: HasilQuiz[],
  quizId: string,
  soal: SoalQuiz[],
  nilaiManual: NilaiManualQuiz[] = [],
) {
  const h = hasil.find((x) => x.quizId === quizId);
  if (h) return hitungHasil(soal, h.jawaban).nilai;
  return nilaiManual.find((x) => x.quizId === quizId)?.nilai ?? null;
}

// N-Gain = (post - pre) / (100 - pre).
// null = belum mengerjakan (tampil "-"). Pre 100 dihitung 0 (tidak ada ruang untuk naik).
export function hitungNGain(pre: number | null, post: number | null) {
  if (pre === null || post === null) return null;
  if (pre >= 100) return 0;
  return (post - pre) / (100 - pre);
}

// N-Gain hanya dihitung bila Pre-Test dan Post-Test sama-sama aktif di kegiatan
export function nGainTersedia(kegiatan: Kegiatan) {
  return quizAktif(kegiatan, "pretest") && quizAktif(kegiatan, "posttest");
}

// Syarat kelulusan satu pegawai, dipakai Dashboard OPD (nanti juga Dashboard admin).
// Syarat quiz yang dimatikan di kegiatan bernilai null dan gugur (tidak menghalangi lulus).
export function tentukanKelulusan(masukan: {
  persenKehadiran: number;
  ambangKehadiran: number | null; // null = tidak ada kegiatan aktif
  preAktif: boolean;
  postAktif: boolean;
  nilaiPre: number | null;
  nilaiPost: number | null;
}) {
  const syarat = {
    presensi:
      masukan.ambangKehadiran !== null && masukan.persenKehadiran >= masukan.ambangKehadiran,
    preTest: masukan.preAktif
      ? masukan.nilaiPre !== null && masukan.nilaiPre >= AMBANG_PRETEST
      : null,
    postTest: masukan.postAktif
      ? masukan.nilaiPost !== null && masukan.nilaiPost >= AMBANG_POSTTEST
      : null,
  };
  const lulus = syarat.presensi && syarat.preTest !== false && syarat.postTest !== false;
  return { syarat, lulus };
}

export function formatNGain(n: number) {
  return (Math.round(n * 100) / 100 + 0).toFixed(2).replace(".", ",");
}

// hanya URL https yang lolos
export function linkHttps(url?: string | null) {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}
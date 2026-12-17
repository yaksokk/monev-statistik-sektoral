import { ambilNilaiQuiz, hitungNGain, nGainTersedia, tentukanKelulusan } from "@/lib/dashboard";
import { hitungKehadiranPegawai, sesiKegiatan } from "@/lib/presensi";
import { quizAktif, soalQuiz } from "@/lib/quiz";
import type {
  AspekMonev,
  Dokumen,
  HasilQuiz,
  ItemDokumen,
  Jangka,
  JenisQuiz,
  Kegiatan,
  Milestone,
  NilaiManualQuiz,
  Opd,
  PengaturanQuiz,
  Pengguna,
  Presensi,
  SesiPembinaan,
  SoalQuiz,
  StatusDokumen,
} from "@/lib/types";

// Evaluasi Pendalaman tidak dipakai (keputusan pimpinan), jadi tidak masuk dashboard
type JenisDashboard = Extract<JenisQuiz, "pretest" | "posttest">;
// Semua data dibaca server di page.tsx dan dikirim ke sini, supaya fungsi di bawah murni
export interface DataDashboardAdmin {
  opdList: Opd[];
  penggunaList: Pengguna[]; // semua pengguna; hanya operator yang dipakai
  sesiList: SesiPembinaan[];
  presensiList: Presensi[];
  soalList: SoalQuiz[];
  pengaturanList: PengaturanQuiz[];
  hasilList: HasilQuiz[];
  nilaiManualList: NilaiManualQuiz[];
  itemList: ItemDokumen[];
  dokumenList: Dokumen[]; // dokumen semua pegawai pada kegiatan terpilih
}

// Status satu item dokumen milik satu pegawai
export interface DokumenItemPegawai {
  id: string;
  nama: string;
  aktif: boolean;
  sudah: boolean; // file sudah diunggah
  dokumenId: string | null; // id baris dokumen untuk tombol lihat, null = belum unggah
}

// Satu baris per pegawai
export interface BarisPegawai {
  pegawai: Pengguna;
  opd: Opd;
  kehadiran: { hadir: number; total: number; persen: number; lulus: boolean };
  preTest: number | null; // null = belum mengerjakan atau quiz dimatikan
  postTest: number | null;
  nGain: number | null;
  dokumen: {
    status: Record<StatusDokumen, number>;
    total: number;
    kelengkapan: number;
    perItem: DokumenItemPegawai[]; // satu entri per item dokumen kegiatan
  };
  // preTest/postTest null = quiz dimatikan, syarat gugur (sama seperti PanelKelulusan sisi OPD)
  syarat: { kehadiran: boolean; preTest: boolean | null; postTest: boolean | null };
  lulus: boolean;
}

// Satu item dokumen di tingkat OPD: berapa pegawai yang sudah unggah
export interface DokumenItemOpd {
  id: string;
  nama: string;
  sudah: number;
  total: number; // jumlah pegawai OPD
}

// Satu baris per OPD (hanya OPD yang punya pegawai). Nilai = rata-rata pegawai,
// pegawai yang belum mengerjakan dihitung 0 dan tetap ikut dirata-ratakan.
export interface BarisRekapOpd {
  opd: Opd;
  pegawai: BarisPegawai[];
  lulus: number; // jumlah pegawai yang lulus
  preTest: number | null; // null = Pre-Test dimatikan
  postTest: number | null;
  nGain: number | null; // null = N-Gain tidak tersedia
  dokumenItem: DokumenItemOpd[];
}

// rata = null bila tidak ada pegawai; jumlah = pegawai yang punya nilai
export interface RataNilai {
  rata: number | null;
  jumlah: number;
  total: number;
}

export interface RingkasanKegiatan {
  totalOpd: number; // OPD yang punya pegawai
  totalPegawai: number;
  lulus: number; // pegawai lulus
  rataKehadiran: number; // 0-100, semua pegawai dihitung (tidak hadir = 0)
  aktif: Record<JenisDashboard, boolean>;
  nGainTersedia: boolean;
  preTest: RataNilai;
  postTest: RataNilai;
  nGain: RataNilai;
  dokumen: { rataKelengkapan: number; totalDokumen: number };
}

// Nilai kosong (belum mengerjakan) dihitung 0
function rataDenganNol(nilai: (number | null)[]) {
  return nilai.length === 0 ? 0 : nilai.reduce<number>((s, n) => s + (n ?? 0), 0) / nilai.length;
}

function rataNilai(nilai: (number | null)[]): RataNilai {
  return {
    rata: nilai.length === 0 ? null : rataDenganNol(nilai),
    jumlah: nilai.filter((n) => n !== null).length,
    total: nilai.length,
  };
}

// Satu baris per pegawai untuk kegiatan terpilih. OPD tanpa pegawai tidak muncul.
export function susunRekapPegawai(kegiatan: Kegiatan, data: DataDashboardAdmin): BarisPegawai[] {
  const sesi = sesiKegiatan(data.sesiList, kegiatan.id);
  const aktif: Record<JenisDashboard, boolean> = {
    pretest: quizAktif(kegiatan, "pretest"),
    posttest: quizAktif(kegiatan, "posttest"),
  };
  const soalPre = soalQuiz(data.soalList, kegiatan.id, "pretest");
  const soalPost = soalQuiz(data.soalList, kegiatan.id, "posttest");
  const hasilKegiatan = data.hasilList.filter((h) => h.kegiatanId === kegiatan.id);
  const manualKegiatan = data.nilaiManualList.filter((n) => n.kegiatanId === kegiatan.id);
  const tampilNGain = nGainTersedia(kegiatan);
  // OPD uji tidak masuk peta, jadi pegawainya ikut tersaring
  const opdPerId = new Map(data.opdList.filter((o) => !o.uji).map((o) => [o.id, o]));

  // dokumen dikelompokkan per pegawai sekali saja
  const itemKegiatan = data.itemList.filter((i) => i.kegiatanId === kegiatan.id);
  const idItemAktif = new Set(itemKegiatan.filter((i) => i.aktif).map((i) => i.id));
  const totalItem = idItemAktif.size;
  const dokumenPerPegawai = new Map<string, Dokumen[]>();
  for (const d of data.dokumenList) {
    if (d.kegiatanId !== kegiatan.id || !d.penggunaId) continue;
    const daftar = dokumenPerPegawai.get(d.penggunaId) ?? [];
    daftar.push(d);
    dokumenPerPegawai.set(d.penggunaId, daftar);
  }

  // akun uji dan PIC tidak dihitung di dashboard admin
  return data.penggunaList
    .filter(
      (p) =>
        p.peran === "operator" &&
        !p.uji &&
        p.jabatan !== "pic" &&
        p.opdId &&
        opdPerId.has(p.opdId),
    )
    .map((pegawai) => {
      const opd = opdPerId.get(pegawai.opdId!)!;
      const hasilPegawai = hasilKegiatan.filter((h) => h.penggunaId === pegawai.id);
      const manualPegawai = manualKegiatan.filter((n) => n.penggunaId === pegawai.id);

      const hadir = hitungKehadiranPegawai(pegawai.id, sesi, data.presensiList);

      const preTest = aktif.pretest
        ? ambilNilaiQuiz(hasilPegawai, "pretest", soalPre, manualPegawai)
        : null;
      const postTest = aktif.posttest
        ? ambilNilaiQuiz(hasilPegawai, "posttest", soalPost, manualPegawai)
        : null;
      const nGain = tampilNGain ? hitungNGain(preTest, postTest) : null;

      // aturan yang sama dengan Dashboard OPD
      const { syarat: s, lulus } = tentukanKelulusan({
        persenKehadiran: hadir.persen,
        ambangKehadiran: kegiatan.ambangKehadiran,
        preAktif: aktif.pretest,
        postAktif: aktif.posttest,
        nilaiPre: preTest,
        nilaiPost: postTest,
      });

      const daftarDokumen = dokumenPerPegawai.get(pegawai.id) ?? [];
      const status: Record<StatusDokumen, number> = { belum: 0, disetujui: 0 };
      // dokumen item nonaktif (Dokumentasi) tidak masuk hitungan progres
      for (const d of daftarDokumen) if (idItemAktif.has(d.itemId)) status[d.status] += 1;
      const totalDokumen = status.belum + status.disetujui;

      const perItem: DokumenItemPegawai[] = itemKegiatan.map((item) => {
        const d = daftarDokumen.find((x) => x.itemId === item.id && x.namaFile);
        return { id: item.id, nama: item.nama, aktif: item.aktif, sudah: !!d, dokumenId: d?.id ?? null };
      });

      return {
        pegawai,
        opd,
        kehadiran: { ...hadir, lulus: s.presensi },
        preTest,
        postTest,
        nGain,
        dokumen: {
          status,
          total: totalDokumen,
          kelengkapan: totalItem === 0 ? 0 : Math.round((status.disetujui / totalItem) * 100),
          perItem,
        },
        syarat: { kehadiran: s.presensi, preTest: s.preTest, postTest: s.postTest },
        lulus,
      };
    });
}

// Satu baris per OPD: nilai rata-rata pegawainya. Pegawai yang belum mengerjakan dihitung 0.
export function susunRekapOpd(
  kegiatan: Kegiatan,
  pegawai: BarisPegawai[],
  opdList: Opd[],
): BarisRekapOpd[] {
  const aktifPre = quizAktif(kegiatan, "pretest");
  const aktifPost = quizAktif(kegiatan, "posttest");
  const tampilNGain = nGainTersedia(kegiatan);

  return opdList.flatMap<BarisRekapOpd>((opd) => {
    const milik = pegawai.filter((b) => b.opd.id === opd.id);
    if (milik.length === 0) return [];
    return [
      {
        opd,
        pegawai: milik,
        lulus: milik.filter((b) => b.lulus).length,
        preTest: aktifPre ? rataDenganNol(milik.map((b) => b.preTest)) : null,
        postTest: aktifPost ? rataDenganNol(milik.map((b) => b.postTest)) : null,
        nGain: tampilNGain ? rataDenganNol(milik.map((b) => b.nGain)) : null,
        // semua pegawai punya daftar item yang sama, jadi ambil dari pegawai pertama
        dokumenItem: milik[0].dokumen.perItem
          .filter((item) => item.aktif)
          .map((item) => ({
            id: item.id,
            nama: item.nama,
            sudah: milik.filter((b) => b.dokumen.perItem.find((x) => x.id === item.id)?.sudah).length,
            total: milik.length,
          })),
      },
    ];
  });
}

// Angka untuk kartu ringkasan, dihitung dari semua pegawai. Belum mengerjakan dihitung 0.
export function susunRingkasan(kegiatan: Kegiatan, baris: BarisPegawai[]): RingkasanKegiatan {
  const total = baris.length;
  const aktif: Record<JenisDashboard, boolean> = {
    pretest: quizAktif(kegiatan, "pretest"),
    posttest: quizAktif(kegiatan, "posttest"),
  };
  const bagi = (n: number) => (total === 0 ? 0 : n / total);

  return {
    totalOpd: new Set(baris.map((b) => b.opd.id)).size,
    totalPegawai: total,
    lulus: baris.filter((b) => b.lulus).length,
    rataKehadiran: bagi(baris.reduce((s, b) => s + b.kehadiran.persen, 0)),
    aktif,
    nGainTersedia: nGainTersedia(kegiatan),
    preTest: rataNilai(baris.map((b) => b.preTest)),
    postTest: rataNilai(baris.map((b) => b.postTest)),
    nGain: rataNilai(baris.map((b) => b.nGain)),
    dokumen: {
      rataKelengkapan: bagi(baris.reduce((s, b) => s + b.dokumen.kelengkapan, 0)),
      totalDokumen: baris.reduce((s, b) => s + b.dokumen.total, 0),
    },
  };
}

// Progres link dokumen Monev: satu link untuk satu indikator atau satu output
export interface ProgresButir {
  berlink: number;
  total: number;
  persen: number; // 0-100, dibulatkan
}

export type ProgresPerJangka = Record<Jangka, ProgresButir>;

export interface ProgresMonev {
  indikator: ProgresPerJangka;
  output: ProgresPerJangka;
}

// Link kosong atau hanya spasi dianggap belum ada
function hitungButir(butir: { linkDokumen?: string | null }[]): ProgresButir {
  const total = butir.length;
  const berlink = butir.filter((b) => (b.linkDokumen ?? "").trim() !== "").length;
  return { berlink, total, persen: total === 0 ? 0 : Math.round((berlink / total) * 100) };
}

// Butir tanpa jangka (null) tidak masuk hitungan
function hitungPerJangka(
  butir: { jangka: Jangka | null; linkDokumen?: string | null }[],
): ProgresPerJangka {
  const per = (j: Jangka) => hitungButir(butir.filter((b) => b.jangka === j));
  return { pendek: per("pendek"), menengah: per("menengah"), panjang: per("panjang") };
}

export function hitungProgresMonev(aspek: AspekMonev[], milestone: Milestone[]): ProgresMonev {
  return {
    indikator: hitungPerJangka(aspek.flatMap((a) => a.indikator)),
    output: hitungPerJangka(
      milestone.flatMap((m) => m.output.map((o) => ({ ...o, jangka: m.jangka }))),
    ),
  };
}
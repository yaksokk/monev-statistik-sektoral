"use client";

import { Fragment, useState, type FormEvent } from "react";
import { Pencil, RotateCcw, Search, Trash2 } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { formatNGain, hitungNGain, nGainTersedia } from "@/lib/dashboard";
import {
  JENIS_QUIZ,
  LABEL_QUIZ,
  cariPengaturan,
  formatNilai,
  hitungHasil,
  hurufOpsi,
  quizAktif,
  soalQuiz,
  statusWaktuQuiz,
} from "@/lib/quiz";
import type {
  HasilQuiz,
  IzinKerjaUlang,
  JenisQuiz,
  Kegiatan,
  NilaiManualQuiz,
  Opd,
  PengaturanQuiz,
  Pengguna,
  SoalQuiz,
} from "@/lib/types";
import {
  LENCANA,
  LEBAR_DIALOG,
  Lencana,
  kartu,
  kolomInput,
  teksWaktu,
  tombolBahaya,
  tombolSekunder,
  tombolUtama,
} from "./ui";

export type TargetIzin = { penggunaId: string; jenis: JenisQuiz };
export type TargetNilai = TargetIzin;

type FilterStatus = "semua" | "lengkap" | "belum";
type Arah = "tinggi" | "rendah" | "belum";
type Urutan = "default" | `${Arah}:${"ngain" | JenisQuiz}`;

const kunciSel = (t: TargetIzin) => `${t.penggunaId}:${t.jenis}`;

const POLA_NILAI = /^\d{1,3}([.,]\d)?$/;

// "82,5" atau "82.5" menjadi 82.5; null bila bukan angka 0-100 dengan maksimal 1 angka desimal
function bacaNilai(teks: string): number | null {
  const t = teks.trim();
  if (!POLA_NILAI.test(t)) return null;
  const n = Number(t.replace(",", "."));
  return n >= 0 && n <= 100 ? n : null;
}

type Props = {
  kegiatan: Kegiatan;
  arsip: boolean;
  opdList: Opd[];
  penggunaList: Pengguna[]; // pegawai OPD (operator)
  soalList: SoalQuiz[]; // soal kegiatan ini
  pengaturanList: PengaturanQuiz[]; // pengaturan kegiatan ini
  hasil: HasilQuiz[]; // hasil kegiatan ini
  nilaiManual: NilaiManualQuiz[]; // nilai manual kegiatan ini
  izin: IzinKerjaUlang[]; // izin kegiatan ini
  sekarang: string | null;
  onIzin: (target: TargetIzin[]) => Promise<string | null>; // teks galat, atau null bila berhasil
  onSimpanNilai: (target: TargetNilai, nilai: number) => Promise<string | null>;
  onHapusNilai: (target: TargetNilai) => Promise<string | null>;
};

export default function TabRekap({
  kegiatan,
  arsip,
  opdList,
  penggunaList,
  soalList,
  pengaturanList,
  hasil,
  nilaiManual,
  izin,
  sekarang,
  onIzin,
  onSimpanNilai,
  onHapusNilai,
}: Props) {
  const [cari, setCari] = useState("");
  const [filterOpd, setFilterOpd] = useState("");
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("semua");
  const [urut, setUrut] = useState<Urutan>("default");
  const [pilihan, setPilihan] = useState<string[]>([]);
  const [detail, setDetail] = useState<TargetIzin | null>(null);
  const [konfirmasi, setKonfirmasi] = useState<TargetIzin[] | null>(null);
  const [prosesIzin, setProsesIzin] = useState(false);
  const [galatIzin, setGalatIzin] = useState<string | null>(null);
  const [formNilai, setFormNilai] = useState<{ target: TargetNilai; teks: string; ada: boolean } | null>(
    null,
  );
  const [hapusNilai, setHapusNilai] = useState<TargetNilai | null>(null);
  const [prosesNilai, setProsesNilai] = useState(false);
  const [galatNilai, setGalatNilai] = useState<string | null>(null);

  const dataJenis = JENIS_QUIZ.map((jenis) => ({
    jenis,
    aktif: quizAktif(kegiatan, jenis),
    soal: soalQuiz(soalList, kegiatan.id, jenis),
    pengaturan: cariPengaturan(pengaturanList, kegiatan.id, jenis),
  }));
  const dataDari = (jenis: JenisQuiz) => dataJenis.find((d) => d.jenis === jenis)!;
  const jenisAktif = dataJenis.filter((d) => d.aktif).map((d) => d.jenis);
  const namaOpd = (id: string | undefined) => opdList.find((o) => o.id === id)?.nama ?? "–";
  const namaPegawai = (id: string) => penggunaList.find((p) => p.id === id)?.nama ?? id;
  const hasilDari = (penggunaId: string, jenis: JenisQuiz) =>
    hasil.find((h) => h.penggunaId === penggunaId && h.quizId === jenis);
  const manualDari = (penggunaId: string, jenis: JenisQuiz) =>
    nilaiManual.find((n) => n.penggunaId === penggunaId && n.quizId === jenis);

  // Nilai dari hasil web, atau nilai manual bila tidak ada hasil web; null bila belum ada
  function nilaiPegawai(penggunaId: string, jenis: JenisQuiz) {
    const h = hasilDari(penggunaId, jenis);
    if (h) return hitungHasil(dataDari(jenis).soal, h.jawaban).nilai;
    return manualDari(penggunaId, jenis)?.nilai ?? null;
  }

  // Lengkap = semua quiz yang dipakai pada kegiatan ini sudah punya nilai (dari web atau manual)
  const sudahLengkap = (penggunaId: string) =>
    jenisAktif.every((j) => nilaiPegawai(penggunaId, j) !== null);

  // OPD sebagai judul kelompok, pegawai sebagai baris; pencarian cocok ke OPD atau nama pegawai
  const kata = cari.trim().toLowerCase();
  const filterAktif = filterOpd !== "" || filterStatus !== "semua" || urut !== "default";

  // Nilai acuan pengurutan; null = pegawai belum punya nilai untuk acuan itu
  function nilaiAcuan(penggunaId: string): number | null {
    const acuan = urut.split(":")[1];
    if (acuan === "ngain") {
      return nGainTersedia(kegiatan)
        ? hitungNGain(nilaiPegawai(penggunaId, "pretest"), nilaiPegawai(penggunaId, "posttest"))
        : null;
    }
    return nilaiPegawai(penggunaId, acuan as JenisQuiz);
  }

  // tinggi/rendah: yang belum punya nilai selalu di bawah. belum: yang belum punya nilai di atas.
  // Nilai yang sama diurutkan menurut nama
  function bandingkan(a: Pengguna, b: Pengguna): number {
    const arah = urut.split(":")[0] as Arah;
    const na = nilaiAcuan(a.id);
    const nb = nilaiAcuan(b.id);
    const menurutNama = a.nama.localeCompare(b.nama);
    if (arah === "belum") {
      if ((na === null) !== (nb === null)) return na === null ? -1 : 1;
      return menurutNama;
    }
    if (na === null || nb === null) {
      if (na === nb) return menurutNama;
      return na === null ? 1 : -1;
    }
    if (na === nb) return menurutNama;
    return arah === "rendah" ? na - nb : nb - na;
  }

  const kelompok = opdList
    .filter((opd) => filterOpd === "" || opd.id === filterOpd)
    .map((opd) => {
      const semua = penggunaList.filter((p) => p.opdId === opd.id);
      const cocokOpd = `${opd.nama} ${opd.singkatan}`.toLowerCase().includes(kata);
      const hasilCari = cocokOpd ? semua : semua.filter((p) => p.nama.toLowerCase().includes(kata));
      const tampil =
        filterStatus === "semua"
          ? hasilCari
          : hasilCari.filter((p) =>
              filterStatus === "lengkap" ? sudahLengkap(p.id) : !sudahLengkap(p.id),
            );
      const diurut =
        urut === "default"
          ? tampil
          : [...tampil].sort(bandingkan);
      return { opd, semua, tampil: diurut, cocokOpd };
    })
    .filter(
      (k) =>
        k.tampil.length > 0 || (filterStatus === "semua" && k.cocokOpd && k.semua.length === 0),
    );

  // Bila filter aktif: satu daftar pegawai tanpa judul OPD, urutan nilai berlaku untuk semua pegawai
  const pegawaiFilter = kelompok.flatMap((k) => k.tampil);
  if (urut !== "default") {
    pegawaiFilter.sort(bandingkan);
  }

  const hasilDetail = detail ? hasilDari(detail.penggunaId, detail.jenis) : undefined;
  const soalDetail = detail ? dataDari(detail.jenis).soal : [];
  const barisDetail = hasilDetail
    ? hasilDetail.urutanSoal
        .map((id) => soalDetail.find((s) => s.id === id))
        .filter((s): s is SoalQuiz => !!s)
    : [];
  const ringkasDetail = hasilDetail ? hitungHasil(soalDetail, hasilDetail.jawaban) : null;

  function pilih(t: TargetIzin, nilai: boolean) {
    const k = kunciSel(t);
    setPilihan((prev) => (nilai ? [...prev.filter((x) => x !== k), k] : prev.filter((x) => x !== k)));
  }

  function targetDariPilihan(): TargetIzin[] {
    return pilihan.map((k) => {
      const [penggunaId, jenis] = k.split(":") as [string, JenisQuiz];
      return { penggunaId, jenis };
    });
  }

  function bukaKonfirmasi(target: TargetIzin[]) {
    setGalatIzin(null);
    setKonfirmasi(target);
  }

  function tutupKonfirmasi() {
    setKonfirmasi(null);
    setGalatIzin(null);
  }

  // Hasil lama dihapus dan izin dicatat di server dalam satu transaksi; bila gagal, dialog tetap terbuka
  async function terapkan() {
    if (!konfirmasi || prosesIzin) return;
    setProsesIzin(true);
    setGalatIzin(null);
    const galat = await onIzin(konfirmasi);
    setProsesIzin(false);
    if (galat) {
      setGalatIzin(galat);
      return;
    }
    setKonfirmasi(null);
    setDetail(null);
    setPilihan([]);
  }

  /* ---------------------------- nilai manual ---------------------------- */

  function bukaFormNilai(target: TargetNilai) {
    const m = manualDari(target.penggunaId, target.jenis);
    setGalatNilai(null);
    setFormNilai({ target, teks: m ? String(m.nilai).replace(".", ",") : "", ada: !!m });
  }

  function bukaHapusNilai(target: TargetNilai) {
    setGalatNilai(null);
    setHapusNilai(target);
  }

  function tutupNilai() {
    setFormNilai(null);
    setHapusNilai(null);
    setGalatNilai(null);
  }

  const nilaiIsian = formNilai ? bacaNilai(formNilai.teks) : null;
  const galatIsian =
    formNilai && formNilai.teks.trim() !== "" && nilaiIsian === null
      ? "Isi nilai 0 sampai 100, maksimal 1 angka di belakang koma."
      : null;
  const nilaiDihapus = hapusNilai ? manualDari(hapusNilai.penggunaId, hapusNilai.jenis) : undefined;

  // Galat dari server (mis. pegawai sudah punya hasil web) tampil di dalam dialog
  async function simpanNilai(e: FormEvent) {
    e.preventDefault();
    if (!formNilai || nilaiIsian === null || prosesNilai) return;
    setProsesNilai(true);
    setGalatNilai(null);
    const galat = await onSimpanNilai(formNilai.target, nilaiIsian);
    setProsesNilai(false);
    if (galat) {
      setGalatNilai(galat);
      return;
    }
    tutupNilai();
  }

  async function terapkanHapusNilai() {
    if (!hapusNilai || prosesNilai) return;
    setProsesNilai(true);
    setGalatNilai(null);
    const galat = await onHapusNilai(hapusNilai);
    setProsesNilai(false);
    if (galat) {
      setGalatNilai(galat);
      return;
    }
    tutupNilai();
  }

  // jenis yang batas akhirnya sudah lewat, izinnya baru berlaku setelah batas akhir baru diatur
  const jenisDitutup = konfirmasi
    ? [...new Set(konfirmasi.map((t) => t.jenis))].filter(
        (j) => sekarang && statusWaktuQuiz(dataDari(j).pengaturan, sekarang) === "ditutup",
      )
    : [];
  const pegawaiNGainKosong = konfirmasi
    ? konfirmasi
        .filter(
          (t) =>
            t.jenis === "pretest" &&
            dataDari("posttest").aktif &&
            nilaiPegawai(t.penggunaId, "posttest") !== null,
        )
        .map((t) => namaPegawai(t.penggunaId))
    : [];

  const nGainBerlaku = nGainTersedia(kegiatan);

  // N-Gain kosong ("–") bila salah satu quiz belum dikerjakan atau dimatikan
  function teksNGain(penggunaId: string) {
    if (!nGainBerlaku) return "–";
    const n = hitungNGain(nilaiPegawai(penggunaId, "pretest"), nilaiPegawai(penggunaId, "posttest"));
    return n === null ? "–" : formatNGain(n);
  }

  function sel(penggunaId: string, jenis: JenisQuiz) {
    const d = dataDari(jenis);
    if (!d.aktif) return <span className="text-ink-muted">–</span>;
    const t = { penggunaId, jenis };
    const h = hasilDari(penggunaId, jenis);
    if (h) {
      const r = hitungHasil(d.soal, h.jawaban);
      return (
        <div className="flex items-center gap-2">
          {!arsip && (
            <input
              type="checkbox"
              checked={pilihan.includes(kunciSel(t))}
              onChange={(e) => pilih(t, e.target.checked)}
              aria-label={`Pilih ${namaPegawai(penggunaId)} untuk ${LABEL_QUIZ[jenis]}`}
              className="size-4 shrink-0 accent-(--color-primary)"
            />
          )}
          <button
            type="button"
            onClick={() => setDetail(t)}
            title="Lihat detail"
            className="rounded text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className="tabular font-semibold text-ink">{formatNilai(r.nilai)}</span>
            <span className="tabular block text-xs text-ink-muted">
              {r.benar} benar, {r.salah} salah
            </span>
          </button>
        </div>
      );
    }

    const m = manualDari(penggunaId, jenis);
    if (m) {
      return (
        <div className="flex items-center gap-2">
          <span className="tabular font-semibold text-ink">{formatNilai(m.nilai)}</span>
          {!arsip && (
            <>
              <button
                type="button"
                onClick={() => bukaFormNilai(t)}
                aria-label={`Ubah nilai ${namaPegawai(penggunaId)} untuk ${LABEL_QUIZ[jenis]}`}
                className={tombolSekunder}
              >
                <Pencil className="size-4" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => bukaHapusNilai(t)}
                aria-label={`Hapus nilai ${namaPegawai(penggunaId)} untuk ${LABEL_QUIZ[jenis]}`}
                className={tombolSekunder}
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </>
          )}
        </div>
      );
    }

    const diizinkan = izin.some((i) => i.penggunaId === penggunaId && i.quizId === jenis);
    return (
      <div className="flex flex-wrap items-center gap-2">
        {diizinkan ? (
          <Lencana kelas={LENCANA.kuning}>Diizinkan mengerjakan ulang</Lencana>
        ) : (
          <Lencana kelas={LENCANA.netral}>Belum mengerjakan</Lencana>
        )}
        {!arsip && (
          <button type="button" onClick={() => bukaFormNilai(t)} className={tombolSekunder}>
            Input nilai
          </button>
        )}
      </div>
    );
  }

  function barisPegawai(p: Pengguna) {
    return (
      <tr key={p.id}>
        <td className="px-3 py-3 font-medium text-ink">{p.nama}</td>
        {JENIS_QUIZ.map((j) => (
          <td key={j} className="px-3 py-3">
            {sel(p.id, j)}
          </td>
        ))}
        <td className="tabular px-3 py-3 text-ink">{teksNGain(p.id)}</td>
      </tr>
    );
  }

  return (
    <section aria-labelledby="judul-rekap-quiz" className={kartu}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="judul-rekap-quiz" className="font-semibold text-ink">
          Rekap hasil pegawai
        </h2>
        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
            aria-hidden
          />
          <input
            type="search"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            placeholder="Cari pegawai atau OPD…"
            aria-label="Cari pegawai atau OPD"
            className={`${kolomInput} pl-9`}
          />
        </div>
      </div>

      {/* filter rekap hasil */}
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <label htmlFor="filter-opd-quiz" className="text-xs font-medium text-ink-muted">
            OPD
          </label>
          <select
            id="filter-opd-quiz"
            value={filterOpd}
            onChange={(e) => setFilterOpd(e.target.value)}
            className={`${kolomInput} sm:w-72`}
          >
            <option value="">Semua OPD</option>
            {opdList.map((o) => (
              <option key={o.id} value={o.id}>
                {o.nama}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="filter-status-quiz" className="text-xs font-medium text-ink-muted">
            Status pengerjaan
          </label>
          <select
            id="filter-status-quiz"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}
            className={`${kolomInput} sm:w-52`}
          >
            <option value="semua">Semua</option>
            <option value="lengkap">Sudah lengkap</option>
            <option value="belum">Belum lengkap</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="urut-quiz" className="text-xs font-medium text-ink-muted">
            Urutkan
          </label>
          <select
            id="urut-quiz"
            value={urut}
            onChange={(e) => setUrut(e.target.value as Urutan)}
            className={`${kolomInput} sm:w-72`}
          >
            <option value="default">Nama pegawai (A-Z)</option>
            {dataJenis
              .filter((d) => d.aktif)
              .map((d) => (
                <Fragment key={d.jenis}>
                  <option value={`tinggi:${d.jenis}`}>Nilai {LABEL_QUIZ[d.jenis]} tertinggi</option>
                  <option value={`rendah:${d.jenis}`}>Nilai {LABEL_QUIZ[d.jenis]} terendah</option>
                  <option value={`belum:${d.jenis}`}>Belum mengerjakan {LABEL_QUIZ[d.jenis]} dulu</option>
                </Fragment>
              ))}
            {nGainBerlaku && (
              <>
                <option value="tinggi:ngain">N-Gain tertinggi</option>
                <option value="rendah:ngain">N-Gain terendah</option>
              </>
            )}
          </select>
        </div>
        {filterAktif && (
          <button
            type="button"
            onClick={() => {
              setFilterOpd("");
              setFilterStatus("semua");
              setUrut("default");
            }}
            className={tombolSekunder}
          >
            Reset filter
          </button>
        )}
      </div>

      {pilihan.length > 0 && (
        <div
          role="region"
          aria-label="Aksi untuk pengerjaan terpilih"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface-muted px-4 py-3 text-sm"
        >
          <span className="tabular text-ink">{pilihan.length} pengerjaan dipilih</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => setPilihan([])} className={tombolSekunder}>
              Batal pilih
            </button>
            <button type="button" onClick={() => bukaKonfirmasi(targetDariPilihan())} className={tombolUtama}>
              <RotateCcw className="size-4" aria-hidden />
              Izinkan kerjakan ulang
            </button>
          </div>
        </div>
      )}

      {(filterAktif ? pegawaiFilter.length === 0 : kelompok.length === 0) ? (
        <p className="py-8 text-center text-sm text-ink-muted">Tidak ada OPD atau pegawai yang cocok.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-208 text-left text-sm">
            <thead>
              <tr className="bg-surface-muted text-xs uppercase text-ink-muted">
                <th scope="col" className="rounded-l-lg px-3 py-2.5 font-semibold">Pegawai</th>
                {JENIS_QUIZ.map((j) => (
                  <th key={j} scope="col" className="px-3 py-2.5 font-semibold">
                    {LABEL_QUIZ[j]}
                    {!dataDari(j).aktif && (
                      <span className="block text-xs font-normal normal-case">Tidak dipakai</span>
                    )}
                  </th>
                ))}
                <th scope="col" className="rounded-r-lg px-3 py-2.5 font-semibold">
                  N-Gain
                  {!nGainBerlaku && (
                    <span className="block text-xs font-normal normal-case">Tidak dihitung</span>
                  )}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filterAktif
                ? pegawaiFilter.map(barisPegawai)
                : kelompok.map(({ opd, tampil }) => (
                <Fragment key={opd.id}>
                  <tr className="bg-surface-muted/60">
                    <th
                      scope="colgroup"
                      colSpan={JENIS_QUIZ.length + 2}
                      className="px-3 py-2 text-left text-sm font-semibold text-ink"
                    >
                      {opd.nama}
                    </th>
                  </tr>
                  {tampil.length === 0 ? (
                    <tr>
                      <td colSpan={JENIS_QUIZ.length + 2} className="px-3 py-3 text-ink-muted">
                        Belum ada pegawai terdaftar.
                      </td>
                    </tr>
                  ) : (
                    tampil.map(barisPegawai)
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-xs text-ink-muted">
        Klik nilai untuk melihat jawaban pegawai. Izin kerjakan ulang menghapus hasil lama pegawai itu; setelah batas
        akhir pertama lewat, hanya pegawai yang diizinkan yang bisa mengerjakan lagi. Pegawai yang mengerjakan di
        luar web bisa diberi nilai lewat tombol Input nilai. Status lengkap berarti semua quiz yang dipakai pada
        kegiatan ini sudah punya nilai.
      </p>

      <Dialog buka={!!hasilDetail} onTutup={() => setDetail(null)} judul="Detail pengerjaan" lebar={LEBAR_DIALOG}>
        {detail && hasilDetail && ringkasDetail && (
          <>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-ink-muted">Pegawai</dt>
                <dd className="font-medium text-ink">{namaPegawai(detail.penggunaId)}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">OPD</dt>
                <dd className="font-medium text-ink">
                  {namaOpd(penggunaList.find((p) => p.id === detail.penggunaId)?.opdId)}
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">Quiz</dt>
                <dd className="font-medium text-ink">{LABEL_QUIZ[detail.jenis]}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Nilai</dt>
                <dd className="tabular font-medium text-ink">
                  {formatNilai(ringkasDetail.nilai)} ({ringkasDetail.benar} benar, {ringkasDetail.salah} salah)
                </dd>
              </div>
              <div>
                <dt className="text-ink-muted">Pengiriman</dt>
                <dd className="text-ink">{hasilDetail.otomatis ? "Otomatis, waktu habis" : "Dikirim OPD"}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Mulai</dt>
                <dd className="tabular text-ink">{teksWaktu(hasilDetail.mulai, "–")}</dd>
              </div>
              <div>
                <dt className="text-ink-muted">Selesai</dt>
                <dd className="tabular text-ink">{teksWaktu(hasilDetail.selesai, "–")}</dd>
              </div>
            </dl>

            <ol className="space-y-3">
              {barisDetail.map((s, i) => {
                const jawab = hasilDetail.jawaban[s.id];
                const benar = s.aktif && jawab === s.kunci;
                return (
                  <li key={s.id} className="space-y-1 rounded-lg border border-line p-3 text-sm">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-medium text-ink">
                        <span className="tabular text-ink-muted">{i + 1}. </span>
                        {s.pertanyaan}
                      </p>
                      {!s.aktif ? (
                        <Lencana kelas={LENCANA.netral}>Tidak dihitung</Lencana>
                      ) : benar ? (
                        <Lencana kelas={LENCANA.hijau}>Benar</Lencana>
                      ) : (
                        <Lencana kelas={LENCANA.merah}>Salah</Lencana>
                      )}
                    </div>
                    <p className="text-ink-muted">
                      Jawaban pegawai:{" "}
                      {jawab === undefined ? "Tidak dijawab" : `${hurufOpsi(jawab)}. ${s.opsi[jawab] ?? ""}`}
                    </p>
                    <p className="text-ink-muted">
                      Kunci: {hurufOpsi(s.kunci)}. {s.opsi[s.kunci]}
                    </p>
                  </li>
                );
              })}
            </ol>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setDetail(null)} className={tombolSekunder}>
                Tutup
              </button>
              {!arsip && (
                <button type="button" onClick={() => bukaKonfirmasi([detail])} className={tombolUtama}>
                  <RotateCcw className="size-4" aria-hidden />
                  Izinkan kerjakan ulang
                </button>
              )}
            </div>
          </>
        )}
      </Dialog>

      <Dialog buka={!!konfirmasi} onTutup={tutupKonfirmasi} judul="Izinkan kerjakan ulang?">
        {konfirmasi && (
          <>
            <p className="text-sm text-ink-muted">
              Hasil dan jawaban lama pada {konfirmasi.length} pengerjaan berikut akan dihapus dan tidak bisa
              dikembalikan.
            </p>
            <ul className="max-h-48 list-disc space-y-1 overflow-y-auto pl-5 text-sm text-ink">
              {konfirmasi.map((t) => (
                <li key={kunciSel(t)}>
                  {namaPegawai(t.penggunaId)}, {LABEL_QUIZ[t.jenis]}
                </li>
              ))}
            </ul>
            {jenisDitutup.length > 0 ? (
              <p role="note" className="text-sm text-status-menunggu-fg">
                Batas akhir {jenisDitutup.map((j) => LABEL_QUIZ[j]).join(" dan ")} sudah lewat. Izin baru
                berlaku setelah Anda mengatur batas akhir baru di tab quiz itu, dan hanya pegawai yang diizinkan
                yang bisa mengerjakan.
              </p>
            ) : (
              <p className="text-sm text-ink-muted">
                Pegawai bisa mengerjakan lagi selama quiz masih terbuka.
              </p>
            )}
            {pegawaiNGainKosong.length > 0 && (
              <p role="note" className="text-sm text-status-menunggu-fg">
                N-Gain {pegawaiNGainKosong.join(", ")} kosong sampai Pre-Test dikerjakan lagi.
              </p>
            )}
            {galatIzin && (
              <p role="alert" className="text-sm text-status-revisi-fg">
                {galatIzin}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={tutupKonfirmasi} disabled={prosesIzin} className={tombolSekunder}>
                Batal
              </button>
              <button type="button" onClick={terapkan} disabled={prosesIzin} className={tombolBahaya}>
                Hapus hasil dan izinkan
              </button>
            </div>
          </>
        )}
      </Dialog>

      <Dialog
        buka={!!formNilai}
        onTutup={tutupNilai}
        judul={formNilai?.ada ? "Ubah nilai" : "Input nilai"}
      >
        {formNilai && (
          <form onSubmit={simpanNilai} className="space-y-4">
            <p className="text-sm text-ink-muted">
              {namaPegawai(formNilai.target.penggunaId)}, {LABEL_QUIZ[formNilai.target.jenis]}. Untuk pegawai yang
              mengerjakan di luar web.
            </p>
            <div className="space-y-1.5">
              <label htmlFor="input-nilai" className="text-sm font-medium text-ink">
                Nilai (0 sampai 100)
              </label>
              <input
                id="input-nilai"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={formNilai.teks}
                onChange={(e) => setFormNilai({ ...formNilai, teks: e.target.value })}
                aria-invalid={!!galatIsian}
                aria-describedby={galatIsian ? "galat-input-nilai" : undefined}
                className={kolomInput}
              />
              {galatIsian && (
                <p id="galat-input-nilai" role="alert" className="text-xs text-status-revisi-fg">
                  {galatIsian}
                </p>
              )}
            </div>
            <p className="text-xs text-ink-muted">
              Setelah nilai disimpan, pegawai tidak bisa mengerjakan quiz ini di web. Untuk mengerjakan di web,
              hapus nilainya dulu.
            </p>
            {galatNilai && (
              <p role="alert" className="text-sm text-status-revisi-fg">
                {galatNilai}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={tutupNilai} disabled={prosesNilai} className={tombolSekunder}>
                Batal
              </button>
              <button type="submit" disabled={nilaiIsian === null || prosesNilai} className={tombolUtama}>
                Simpan nilai
              </button>
            </div>
          </form>
        )}
      </Dialog>

      <Dialog buka={!!hapusNilai} onTutup={tutupNilai} judul="Hapus nilai?">
        {hapusNilai && nilaiDihapus && (
          <>
            <p className="text-sm text-ink-muted">
              Nilai <span className="tabular font-medium text-ink">{formatNilai(nilaiDihapus.nilai)}</span> untuk{" "}
              {namaPegawai(hapusNilai.penggunaId)} pada {LABEL_QUIZ[hapusNilai.jenis]} akan dihapus. Setelah itu
              pegawai belum punya nilai untuk quiz ini, dan nilainya bisa diinput lagi.
            </p>
            {galatNilai && (
              <p role="alert" className="text-sm text-status-revisi-fg">
                {galatNilai}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={tutupNilai} disabled={prosesNilai} className={tombolSekunder}>
                Batal
              </button>
              <button type="button" onClick={terapkanHapusNilai} disabled={prosesNilai} className={tombolBahaya}>
                Hapus nilai
              </button>
            </div>
          </>
        )}
      </Dialog>
    </section>
  );
}
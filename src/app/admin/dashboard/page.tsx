import { ambilDokumenKegiatan } from "@/lib/data/dokumen";
import { ambilItemKegiatan, ambilKegiatanAktif } from "@/lib/data/kegiatan";
import { ambilAspekMonev, ambilMilestone } from "@/lib/data/monev";
import { ambilPresensiKegiatan } from "@/lib/data/presensi";
import { ambilDataQuizAdmin } from "@/lib/data/quiz";
import { ambilSesiKegiatan } from "@/lib/data/sesi";
import { ambilAdmin } from "@/lib/pengguna";
import {
  hitungProgresMonev,
  susunRekapOpd,
  susunRekapPegawai,
  susunRingkasan,
  type DataDashboardAdmin,
} from "@/lib/ringkasan-admin";
import KartuProgresMonev from "./KartuProgresMonev";
import RekapDashboardClient from "./RekapDashboardClient";

// Gagal membaca monev tidak boleh merusak dashboard: kartu monev cukup tidak tampil
async function ambilProgresMonev() {
  try {
    const [aspek, milestone] = await Promise.all([ambilAspekMonev(), ambilMilestone()]);
    return hitungProgresMonev(aspek, milestone);
  } catch {
    return null;
  }
}

export default async function DashboardAdmin() {
  await ambilAdmin();

  const kegiatan = await ambilKegiatanAktif();

  let isi: React.ReactNode = null;
  if (kegiatan) {
    const sesiList = await ambilSesiKegiatan(kegiatan.id);
    // ambilDataQuizAdmin juga menjadikan sesi quiz yang waktunya lewat sebagai hasil
    const [quiz, presensiList, dokumenList, itemList, progresMonev] = await Promise.all([
      ambilDataQuizAdmin(kegiatan.id),
      ambilPresensiKegiatan(sesiList.map((s) => s.id)),
      ambilDokumenKegiatan(kegiatan.id),
      ambilItemKegiatan(kegiatan.id),
      ambilProgresMonev(),
    ]);

    const data: DataDashboardAdmin = {
      opdList: quiz.opdList,
      penggunaList: quiz.penggunaList,
      sesiList,
      presensiList,
      soalList: quiz.soalList,
      pengaturanList: quiz.pengaturanList,
      hasilList: quiz.hasilList,
      nilaiManualList: quiz.nilaiManualList,
      itemList,
      dokumenList,
    };

    const pegawai = susunRekapPegawai(kegiatan, data);
    const baris = susunRekapOpd(kegiatan, pegawai, data.opdList);
    const ringkasan = susunRingkasan(kegiatan, pegawai);
    isi = (
      <RekapDashboardClient
        kegiatan={kegiatan}
        ringkasan={ringkasan}
        baris={baris}
        monev={progresMonev ? <KartuProgresMonev progres={progresMonev} /> : null}
      />
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-primary">Dashboard</h1>
      <p className="mt-1 text-ink-muted">Ringkasan pembinaan dan kelengkapan dokumen seluruh pegawai OPD.</p>
      {isi}
    </div>
  );
}
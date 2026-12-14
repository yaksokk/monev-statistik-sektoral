import "server-only";
import { buatKlienServer } from "@/lib/supabase/server";
import type { Jabatan, Opd, Pengguna, Peran } from "@/lib/types";

type BarisOpd = { id: string; nama: string; singkatan: string; uji?: boolean };

type BarisPegawai = {
  id: string;
  nama: string;
  email: string;
  peran: Peran;
  opd_id: string | null;
  link_sertifikat: string | null;
  wajib_ganti_sandi: boolean;
  uji?: boolean;
  jabatan?: Jabatan | null;
};

// snake_case database -> camelCase types.ts
export function petakanOpd(b: BarisOpd): Opd {
  return { id: b.id, nama: b.nama, singkatan: b.singkatan, uji: b.uji ?? false };
}

export function petakanPegawai(b: BarisPegawai): Pengguna {
  return {
    id: b.id,
    nama: b.nama,
    email: b.email,
    peran: b.peran,
    opdId: b.opd_id ?? undefined,
    linkSertifikat: b.link_sertifikat ?? undefined,
    wajibGantiSandi: b.wajib_ganti_sandi,
    jabatan: b.jabatan ?? undefined,
    uji: b.uji ?? false,
  };
}

// Sesi admin: RLS mengizinkan admin membaca semua baris
export async function ambilDaftarOpd(): Promise<Opd[]> {
  const supabase = await buatKlienServer();
  const { data, error } = await supabase
    .from("opd")
    .select("id, nama, singkatan, uji")
    .order("nama");
  if (error) throw new Error(`Gagal membaca OPD: ${error.message}`);
  return (data as BarisOpd[]).map(petakanOpd);
}

export async function ambilPegawaiOpd(): Promise<Pengguna[]> {
  const supabase = await buatKlienServer();
  const { data, error } = await supabase
    .from("profil")
    .select("id, nama, email, peran, opd_id, link_sertifikat, wajib_ganti_sandi, uji, jabatan")
    .eq("peran", "operator")
    .not("opd_id", "is", null)
    .order("nama");
  if (error) throw new Error(`Gagal membaca pegawai: ${error.message}`);
  return (data as BarisPegawai[]).map(petakanPegawai);
}
"use server";

import { revalidatePath } from "next/cache";
import { ambilOperator } from "@/lib/operator";
import { buatKlienServer } from "@/lib/supabase/server";

export type StateProfil = {
  status: "diam" | "gagal" | "berhasil";
  pesan: string | null;
};

const MAKS_PANJANG = 100;
const gagal = (pesan: string): StateProfil => ({ status: "gagal", pesan });

export async function ubahProfil(_: StateProfil, data: FormData): Promise<StateProfil> {
  await ambilOperator();

  const nama = String(data.get("nama") ?? "").trim().replace(/\s+/g, " ");
  if (!nama) return gagal("Nama wajib diisi.");
  if (nama.length > MAKS_PANJANG) return gagal(`Nama maksimal ${MAKS_PANJANG} karakter.`);

  const supabase = await buatKlienServer();
  const { error } = await supabase.rpc("ubah_nama_saya", { p_nama: nama });
  if (error) return gagal("Gagal menyimpan profil. Coba lagi.");

  // Topbar ada di layout, jadi nama di pojok kanan atas ikut diperbarui
  revalidatePath("/", "layout");
  return { status: "berhasil", pesan: "Profil berhasil disimpan." };
}
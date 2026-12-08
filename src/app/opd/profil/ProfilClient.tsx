"use client";

import { useActionState } from "react";
import { ubahProfil, type StateProfil } from "./actions";

const AWAL: StateProfil = { status: "diam", pesan: null };

interface ProfilClientProps {
  nama: string;
  namaOpd?: string;
}

export function ProfilClient({ nama, namaOpd }: ProfilClientProps) {
  const [state, aksi, sedangKirim] = useActionState(ubahProfil, AWAL);

  return (
    <form action={aksi} className="space-y-4 rounded-lg border border-line bg-surface p-5 sm:p-6">
      <div>
        <label htmlFor="nama" className="mb-1.5 block text-sm font-medium text-ink">
          Nama
        </label>
        <input
          id="nama"
          name="nama"
          type="text"
          defaultValue={nama}
          maxLength={100}
          required
          autoComplete="name"
          className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-navy-700"
        />
      </div>

      {namaOpd && (
        <div>
          <p className="mb-1.5 text-sm font-medium text-ink">OPD</p>
          <p className="rounded-md border border-line bg-surface-muted px-3 py-2 text-sm text-ink-muted">{namaOpd}</p>
        </div>
      )}

      {state.pesan && (
        <p
          role={state.status === "gagal" ? "alert" : "status"}
          className={`rounded-md px-3 py-2 text-sm ${
            state.status === "gagal" ? "bg-red-50 text-red-700" : "bg-green-50 text-green-700"
          }`}
        >
          {state.pesan}
        </p>
      )}

      <button
        type="submit"
        disabled={sedangKirim}
        className="rounded-md bg-navy-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-700 disabled:opacity-60"
      >
        {sedangKirim ? "Menyimpan..." : "Simpan profil"}
      </button>
    </form>
  );
}
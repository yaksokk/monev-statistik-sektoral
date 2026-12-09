import Link from "next/link";
import { Flag, Target, type LucideIcon } from "lucide-react";
import type { ProgresButir, ProgresMonev } from "@/lib/ringkasan-admin";

interface PropsKartu {
  href: string;
  ikon: LucideIcon;
  label: string;
  satuan: string; // "indikator" atau "output"
  progres: ProgresButir;
}

function KartuProgres({ href, ikon: Ikon, label, satuan, progres }: PropsKartu) {
  const sisa = progres.total - progres.berlink;
  const keterangan =
    progres.total === 0
      ? `Belum ada ${satuan}`
      : sisa === 0
        ? `Semua ${satuan} sudah ada link dokumen`
        : `${sisa} ${satuan} belum ada link dokumen`;

  return (
    <Link
      href={href}
      className="block rounded-card border border-navy-100 bg-primary-soft p-4 shadow-card transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <div className="flex items-center gap-4">
        <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
          <Ikon className="size-6" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-ink-muted">{label}</p>
          <p className="tabular text-2xl font-bold text-primary">{progres.persen}%</p>
          <p className="tabular text-xs font-medium text-ink-muted">
            {progres.berlink}/{progres.total}
          </p>
          <p className="text-xs text-ink-muted">{keterangan}</p>
        </div>
      </div>
      <div
        role="progressbar"
        aria-label={`${label}: ${progres.persen}% sudah ada link dokumen`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progres.persen}
        className="mt-3 h-2 overflow-hidden rounded-full bg-surface"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${progres.persen}%` }} />
      </div>
    </Link>
  );
}

// Progres link dokumen Monev (tidak masuk penilaian), dibaca dari Supabase di page.tsx
export default function KartuProgresMonev({ progres }: { progres: ProgresMonev }) {
  return (
    <section aria-labelledby="judul-monev" className="mt-6">
      <h2 id="judul-monev" className="text-base font-semibold text-ink">
        Monev dokumen
      </h2>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KartuProgres
          href="/admin/monev-indikator"
          ikon={Target}
          label="Monev Indikator"
          satuan="indikator"
          progres={progres.indikator}
        />
        <KartuProgres
          href="/admin/monev-milestone"
          ikon={Flag}
          label="Monev Milestone"
          satuan="output"
          progres={progres.output}
        />
      </div>
    </section>
  );
}
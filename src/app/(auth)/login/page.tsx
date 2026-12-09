import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";
import Image from "next/image";

export const metadata: Metadata = { title: "Masuk | MITRA SUKSES - MITRA DATA" };

export default function HalamanLogin() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-navy-800 p-12 text-white lg:flex">
        <div className="flex items-center gap-3">
          <Image
            src="/logo_bps.png"
            alt="Logo BPS"
            width={48}
            height={48}
            className="h-12 w-auto"
            priority
          />
          <div>
          <h1 className="text-2xl font-semibold leading-tight">
            MITRA DATA
          </h1>
            <p className="text-sm font-medium tracking-wide text-white/70">
              Badan Pusat Statistik
            </p>
            <p className="text-sm font-medium tracking-wide text-white/70">
              Kabupaten Minahasa Tenggara
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Image
            src="/logo_mitra_sukse.png"
            alt="Logo MITRA SUKSES"
            width={1448}
            height={1086}
            className="h-18 w-auto"
          />
          <div>
            <h1 className="text-3xl font-semibold leading-tight">MITRA SUKSES</h1>
            <p className="mt-2 max-w-sm text-white/70">
              Minahasa Tenggara
              <br />
              Sukses Statistik Sektoral
            </p>
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center bg-surface-muted p-6">
        <div className="w-full max-w-sm">
          <h2 className="text-2xl font-semibold text-ink">Masuk</h2>
          <p className="mt-1 mb-6 text-sm text-ink-muted">
            Gunakan akun yang diberikan oleh admin BPS.
          </p>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
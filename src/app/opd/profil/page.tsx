import { ambilOperator } from "@/lib/operator";
import { ProfilClient } from "./ProfilClient";

export default async function ProfilPage() {
  const { pengguna } = await ambilOperator();

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-ink">Edit profil</h1>
        <p className="mt-1 text-sm text-ink-muted">Perbarui nama yang tampil di akun Anda.</p>
      </div>
      <ProfilClient nama={pengguna.nama} />
    </div>
  );
}
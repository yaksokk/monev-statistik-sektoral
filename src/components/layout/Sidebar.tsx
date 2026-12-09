"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MENU } from "./menu";
import type { Peran } from "@/lib/types";
import Image from "next/image";

const TAUTAN =
  "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-white";

export function Sidebar({ peran, onNavigate }: { peran: Peran; onNavigate?: () => void }) {
  const pathname = usePathname();

  return (
    <div className="flex h-full flex-col bg-navy-800 text-navy-100">
      <div className="flex items-center gap-3 border-b border-navy-700 px-5 py-5">
          <Image
            src="/logo_bps.png"
            alt="Logo BPS"
            width={40}
            height={40}
            className="size-10 shrink-0 object-contain"
            priority
          />
          <div className="min-w-0">
            <p className="text-base font-semibold text-white text-[13px]">MITRA DATA</p>
            <p className="mt-0.5 text-sm text-navy-300 text-[11px]">Badan Pusat Statistik</p>
            <p className="mt-0.5 text-sm text-navy-300 text-[11px]">Kabupaten Minahasa Tenggara</p>
          </div>
        </div>
      <nav aria-label="Menu utama" className="flex-1 overflow-y-auto p-3 ">
        {MENU[peran].map(({ label, href, ikon: Ikon }) => {
          const aktif = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={aktif ? "page" : undefined}
              className={`${TAUTAN} ${aktif ? "bg-navy-700 text-white" : "hover:bg-navy-700/60 hover:text-white"}`}
            >
              <Ikon className="size-4 shrink-0" aria-hidden="true" />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="flex items-center gap-3 border-t border-navy-700 px-5 py-4">
        <Image
          src="/logo_mitra_sukse.png"
          alt="Logo MITRA SUKSES"
          width={1448}
          height={1086}
          className="h-10 w-auto shrink-0 object-contain"
        />
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-white">MITRA SUKSES</p>
          <p className="mt-0.5 text-[11px] text-navy-300">Minahasa Tenggara</p>
          <p className="mt-0.5 text-[11px] text-navy-300">Sukses Statistik Sektoral</p>
        </div>
      </div>
    </div>
  );
}

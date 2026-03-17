"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/ui";

const items = [
  { href: "/", label: "Dashboard" },
  { href: "/participants", label: "Participantes" },
  { href: "/checkins", label: "Check-ins" },
  { href: "/admin", label: "Admin" },
];

export function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);

    try {
      await fetch("/api/auth/logout", {
        method: "POST",
      });
    } finally {
      router.push("/login");
      router.refresh();
      setLoggingOut(false);
    }
  }

  return (
    <aside className="flex w-full flex-col border-b border-slate-200 bg-white/95 p-4 shadow-sm backdrop-blur lg:sticky lg:top-0 lg:h-screen lg:max-w-64 lg:border-r lg:border-b-0 lg:p-5">
      <div className="rounded-2xl bg-gradient-to-br from-cyan-500 via-teal-500 to-emerald-500 p-4 text-white shadow-lg lg:p-5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/80">Challenge Hub</p>
        <h1 className="mt-2 text-xl font-bold leading-tight">Desafio Fitness</h1>
        <p className="mt-2 text-sm text-white/85">Acompanhamento diário da equipe</p>
      </div>

      <nav className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:mt-6 lg:block lg:space-y-2">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "block rounded-xl px-4 py-3 text-center text-sm font-semibold transition lg:text-left",
                active
                  ? "bg-slate-900 text-white shadow"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-4 lg:mt-auto lg:pt-6">
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loggingOut ? "Saindo..." : "Sair"}
        </button>
      </div>
    </aside>
  );
}

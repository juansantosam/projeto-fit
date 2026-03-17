"use client";

import { useMemo } from "react";
import { usePathname } from "next/navigation";

const titleMap: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "Dashboard do desafio",
    subtitle: "Acompanhe pontuação, evolução e ranking do grupo.",
  },
  "/participants": {
    title: "Participantes",
    subtitle: "Gerencie o elenco e o status de atividade de cada pessoa.",
  },
  "/checkins": {
    title: "Check-ins",
    subtitle: "Registre refeições, treinos e ajustes administrativos.",
  },
  "/admin": {
    title: "Admin e configurações",
    subtitle: "Controle regras de pontuação e reinício semanal do ranking.",
  },
};

export function Header() {
  const pathname = usePathname();

  const content = useMemo(() => {
    if (pathname.startsWith("/participants/") && pathname !== "/participants") {
      return {
        title: "Detalhes do participante",
        subtitle: "Visão individual com sequência, histórico e desempenho diário.",
      };
    }

    return titleMap[pathname] ?? titleMap["/"];
  }, [pathname]);

  return (
    <header className="rounded-2xl border border-slate-200 bg-white/90 px-5 py-4 shadow-sm backdrop-blur">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Painel fitness</p>
      <h2 className="mt-1 text-2xl font-bold text-slate-900">{content.title}</h2>
      <p className="mt-1 text-sm text-slate-600">{content.subtitle}</p>
    </header>
  );
}

"use client";

import { usePathname } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const isLoginRoute = pathname === "/login";

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[radial-gradient(circle_at_top,_#ecfeff_0%,_#f8fafc_45%,_#f1f5f9_100%)]">
      {isLoginRoute ? (
        children
      ) : (
        <div className="mx-auto w-full max-w-[1600px] lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
          <Sidebar />
          <div className="min-h-screen min-w-0 p-4 lg:p-6">
            <Header />
            <main className="mt-4 min-w-0 overflow-x-hidden pb-10">{children}</main>
          </div>
        </div>
      )}
    </div>
  );
}

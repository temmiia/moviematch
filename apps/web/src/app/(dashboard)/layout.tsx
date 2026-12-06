import type { ReactNode } from 'react';
import { AuthGuard } from '@/components/auth/auth-guard';
import {
  Sidebar,
  MobileNavigation,
} from '@/components/layout/sidebar';
import { Logo } from '@/components/shared/logo';

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <AuthGuard>
      <div className="min-h-screen bg-zinc-950 text-white">
        <Sidebar />

        <header className="flex h-16 items-center border-b border-white/5 px-5 lg:hidden">
          <Logo />
        </header>

        <main className="min-h-screen pb-24 lg:ml-64 lg:pb-10">
          {children}
        </main>

        <MobileNavigation />
      </div>
    </AuthGuard>
  );
}
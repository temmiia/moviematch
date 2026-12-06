import { TmdbAttribution } from '@/components/shared/tmdb-attribution';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { AuthGuard } from '@/components/auth/auth-guard';
import {
  Sidebar,
  MobileNavigation,
} from '@/components/layout/sidebar';
import { Logo } from '@/components/shared/logo';

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
};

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

        <main className="dashboard-content min-h-screen lg:ml-64">
                    {children}

          <footer className="mx-5 mt-10 border-t border-white/5 px-2 py-6 sm:mx-8">
            <TmdbAttribution />
          </footer>
        </main>

        <MobileNavigation />
      </div>
    </AuthGuard>
  );
}
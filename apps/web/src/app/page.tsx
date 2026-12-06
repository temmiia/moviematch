'use client';

import { useQuery } from '@tanstack/react-query';
import { Film } from 'lucide-react';

import { api } from '@/lib/api-client';
import { useAuthStore } from '@/stores/auth-store';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface HealthResponse {
  status: string;
  service: string;
  database: string;
}

export default function Home() {
  const initialized = useAuthStore(
    (state) => state.initialized,
  );

  const user = useAuthStore(
    (state) => state.user,
  );

  const health = useQuery({
    queryKey: ['health'],
    queryFn: () =>
      api<HealthResponse>('/health', { auth: false }),
  });

  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-950 p-6 text-white">
      <Card className="w-full max-w-lg border-zinc-800 bg-zinc-900 text-white">
        <CardHeader>
          <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-violet-600">
            <Film className="size-7 text-white" />
          </div>

          <CardTitle className="text-3xl font-bold">
            MovieMatch
          </CardTitle>

          <p className="text-sm text-zinc-400">
            Find your next movie. Together.
          </p>
        </CardHeader>

        <CardContent className="space-y-5">
          <div className="flex items-center justify-between">
            <span>Frontend</span>
            <Badge>Ready</Badge>
          </div>

          <div className="flex items-center justify-between">
            <span>Backend API</span>
            <Badge variant={health.isError ? 'destructive' : 'secondary'}>
              {health.isPending
                ? 'Connecting...'
                : health.isError
                  ? 'Offline'
                  : 'Connected'}
            </Badge>
          </div>

          <div className="flex items-center justify-between">
            <span>PostgreSQL</span>
            <Badge variant="secondary">
              {health.data?.database ?? 'Unknown'}
            </Badge>
          </div>

          <div className="flex items-center justify-between">
            <span>Authentication</span>
            <Badge variant="outline">
              {!initialized
                ? 'Loading...'
                : user
                  ? user.username
                  : 'Guest'}
            </Badge>
          </div>

          <Button
            className="w-full bg-violet-600 text-white hover:bg-violet-700"
            onClick={() => void health.refetch()}
            disabled={health.isFetching}
          >
            {health.isFetching
              ? 'Checking...'
              : 'Check connection'}
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'motion/react';
import { toast } from 'sonner';

import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
} from 'lucide-react';

import { authApi } from '@/lib/auth-api';
import { Logo } from '@/components/shared/logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuthStore } from '@/stores/auth-store';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  username: z.string(),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password is too long'),
});

type FormValues = z.infer<typeof schema>;

export function AuthForm({
  mode,
}: {
  mode: 'login' | 'register';
}) {
  const router = useRouter();
  const initialized = useAuthStore((state) => state.initialized);
  const [showPassword, setShowPassword] = useState(false);

  const isRegister = mode === 'register';

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: '',
      username: '',
      password: '',
    },
  });

  async function onSubmit(values: FormValues) {
    if (
      isRegister &&
      !/^[a-zA-Z0-9_]{3,30}$/.test(values.username)
    ) {
      setError('username', {
        message: 'Use 3-30 letters, numbers or underscores',
      });

      return;
    }

    try {
      const session = isRegister
        ? await authApi.register({
            email: values.email,
            username: values.username,
            password: values.password,
          })
        : await authApi.login({
            email: values.email,
            password: values.password,
          });

      toast.success(
        isRegister
          ? 'Your account is ready!'
          : `Welcome back, ${session.user.username}!`,
      );

      router.replace('/discover');
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : 'Something went wrong';

      setError('root', { message });
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-zinc-950 px-5 py-12 text-white">
      <div className="pointer-events-none absolute left-1/2 top-1/4 size-[500px] -translate-x-1/2 rounded-full bg-violet-700/15 blur-[130px]" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative w-full max-w-md"
      >
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        <div className="rounded-3xl border border-white/10 bg-zinc-900/80 p-7 shadow-2xl backdrop-blur-xl sm:p-9">
          <h1 className="text-3xl font-bold tracking-tight">
            {isRegister ? 'Create your account' : 'Welcome back'}
          </h1>

          <p className="mb-8 mt-3 text-sm text-zinc-400">
            {isRegister
              ? 'Your next movie night starts here.'
              : 'Sign in to continue your movie journey.'}
          </p>

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5"
          >
            {isRegister && (
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  placeholder="movie_lover"
                  autoComplete="username"
                  className="h-12 bg-zinc-950/50"
                  {...register('username')}
                />
                {errors.username && (
                  <p className="text-xs text-rose-400">
                    {errors.username.message}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Email address</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                autoComplete="email"
                className="h-12 bg-zinc-950/50"
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-rose-400">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>

              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={
                    isRegister ? 'new-password' : 'current-password'
                  }
                  placeholder="At least 8 characters"
                  className="h-12 bg-zinc-950/50 pr-12"
                  {...register('password')}
                />

                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center px-4 text-zinc-500 hover:text-white"
                >
                  {showPassword
                    ? <EyeOff className="size-4" />
                    : <Eye className="size-4" />}
                </button>
              </div>

              {errors.password && (
                <p className="text-xs text-rose-400">
                  {errors.password.message}
                </p>
              )}
            </div>

            {errors.root && (
              <div role="alert" className="rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-300">
                {errors.root.message}
              </div>
            )}

            <Button
              type="submit"
              disabled={isSubmitting || !initialized}
              className="mt-2 h-12 w-full rounded-xl bg-violet-600 font-semibold text-white hover:bg-violet-500"
            >
              {isSubmitting ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <>
                  {isRegister ? 'Create account' : 'Sign in'}
                  <ArrowRight className="size-4" />
                </>
              )}
            </Button>
          </form>

          <p className="mt-7 text-center text-sm text-zinc-400">
            {isRegister
              ? 'Already have an account?'
              : "Don't have an account?"}{' '}

            <Link
              href={isRegister ? '/login' : '/register'}
              className="font-semibold text-violet-400 hover:text-violet-300"
            >
              {isRegister ? 'Sign in' : 'Create account'}
            </Link>
          </p>
        </div>

        <div className="mt-7 text-center">
          <Link
            href="/"
            className="text-sm text-zinc-500 hover:text-white"
          >
            Back to home
          </Link>
        </div>
      </motion.div>
    </main>
  );
}
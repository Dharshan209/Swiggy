import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { LoginForm } from "@/components/landing/LoginForm";
import { safeNext } from "../auth/safe-next";

export const metadata: Metadata = { title: "Sign in or sign up — Swiggy FlatMeals" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-5 py-10">
      <Link href="/" className="mb-8 flex items-center gap-2 self-start">
        <span className="inline-flex size-9 items-center justify-center rounded-xl bg-brand text-lg font-extrabold text-white">F</span>
        <span className="font-extrabold">FlatMeals</span>
      </Link>
      <Image src="/mascot/teacup.webp" alt="" width={96} height={96} className="mb-4" />
      <h1 className="text-2xl font-extrabold tracking-tight">Welcome to FlatMeals</h1>
      <p className="mt-2 text-ink-2">Sign in, or create an account with your email and a password. It takes a few seconds.</p>
      <LoginForm next={safeNext(sp.next)} initialError={sp.error} />
      <p className="mt-8 text-xs text-muted">Prototype for Swiggy Food for Thought 2.0 — payments are simulated.</p>
    </main>
  );
}

import Image from "next/image";
import { LinkButton } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
      <Image src="/mascot/donut.webp" alt="" width={140} height={140} priority />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight">Oops — this page is missing</h1>
      <p className="mt-2 text-ink-2">Looks like it was eaten. The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <LinkButton href="/home" size="lg" className="mt-6">Back to home</LinkButton>
    </main>
  );
}

import Image from "next/image";
import Link from "next/link";
import { LinkButton } from "@/components/ui";
import { Hero, Struggle, TwoWays, HowCredits, Modes, Faq, FinalCta } from "@/components/landing/sections";

export default function LandingPage() {
  return (
    <div className="bg-white">
      <header className="sticky top-0 z-30 border-b border-line/60 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
          <Link href="/" className="flex items-center gap-2">
            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-brand text-lg font-extrabold text-white">F</span>
            <span className="font-extrabold">FlatMeals</span>
          </Link>
          <LinkButton href="/login" size="sm">Sign in</LinkButton>
        </div>
      </header>
      <main>
        <Hero />
        <Struggle />
        <TwoWays />
        <HowCredits />
        <Modes />
        <Faq />
        <FinalCta />
      </main>
      <footer className="border-t border-line bg-canvas px-5 py-8 text-center text-sm text-muted">
        <Image src="/mascot/cupcakes.webp" alt="" width={56} height={56} className="mx-auto mb-3" />
        <p>Prototype for Swiggy Food for Thought 2.0 — payments are simulated.</p>
        <p className="mt-1">An independent student concept; not an official Swiggy product.</p>
      </footer>
    </div>
  );
}

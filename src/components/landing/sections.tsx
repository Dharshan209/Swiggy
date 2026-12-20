import Image from "next/image";
import { CalendarX2, Clock, Leaf, Drumstick, Wallet, Utensils, ChefHat, Check } from "lucide-react";
import { LinkButton, VegMark } from "@/components/ui";
import { SLOT_INFO, CANCEL_WINDOW_HOURS, CREDIT_EXPIRY_DAYS } from "@/lib/format";

const wrap = "mx-auto max-w-5xl px-5";
const h2 = "text-2xl font-extrabold tracking-tight md:text-3xl";

export function Hero() {
  return (
    <section className="bg-brand-soft">
      <div className={`${wrap} grid items-center gap-8 py-12 md:grid-cols-2 md:py-20`}>
        <div>
          <p className="mb-3 inline-block rounded-full bg-white px-3 py-1 text-xs font-bold text-brand">For students living in flats</p>
          <h1 className="text-4xl font-extrabold leading-[1.1] tracking-tight md:text-5xl">Home-style lunch &amp; dinner, sorted for the month.</h1>
          <p className="mt-4 text-lg text-ink-2">
            Stop deciding what to eat every single day. Subscribe once, get lunch and dinner at your flat, and skip any meal you won&apos;t eat — you get the money back as credit.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <LinkButton href="/login" size="lg">Get started</LinkButton>
            <LinkButton href="#plans" size="lg" variant="secondary">See the plans</LinkButton>
          </div>
        </div>
        <div className="relative mx-auto grid w-64 place-items-center md:w-80">
          <Image src="/mascot/chef.webp" alt="" width={320} height={320} priority className="w-full" />
          <Image src="/mascot/ramen.webp" alt="" width={96} height={96} className="absolute -bottom-2 -left-4 w-20 -rotate-12 md:w-24" />
          <Image src="/mascot/burger.webp" alt="" width={96} height={96} className="absolute -right-3 top-2 w-16 rotate-12 md:w-20" />
        </div>
      </div>
    </section>
  );
}

export function Struggle() {
  const items = [
    { icon: Clock, title: "Lectures, labs, deadlines", body: "By evening you have zero energy to plan, cook or even decide." },
    { icon: Utensils, title: "Maggi on repeat", body: "Cooking for one is a hassle, so meals get skipped or repeated." },
    { icon: Wallet, title: "Delivery adds up", body: "Ordering a la carte twice a day quietly burns your monthly budget." },
  ];
  return (
    <section className={`${wrap} py-12 md:py-16`}>
      <h2 className={h2}>Daily food shouldn&apos;t be a daily struggle</h2>
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {items.map(({ icon: Icon, title, body }) => (
          <div key={title} className="rounded-card border border-line bg-white p-5 shadow-card">
            <span className="mb-3 inline-flex size-10 items-center justify-center rounded-xl bg-brand-soft text-brand"><Icon className="size-5" aria-hidden /></span>
            <h3 className="font-bold">{title}</h3>
            <p className="mt-1 text-ink-2">{body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function TwoWays() {
  return (
    <section id="plans" className="scroll-mt-20 bg-canvas py-12 md:py-16">
      <div className={wrap}>
        <h2 className={h2}>Two ways to eat</h2>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <article className="relative overflow-hidden rounded-card border-2 border-brand bg-white p-6 shadow-card">
            <Image src="/mascot/waffles.webp" alt="" width={72} height={72} className="absolute right-4 top-4 w-16" />
            <p className="text-sm font-bold text-brand">Monthly subscription</p>
            <h3 className="mt-1 text-xl font-extrabold">Lunch + dinner, every day</h3>
            <div className="mt-4 flex flex-wrap gap-3">
              <div className="rounded-xl bg-veg-soft px-4 py-2"><p className="flex items-center gap-1.5 text-xs font-semibold text-veg"><VegMark veg /> Veg</p><p className="text-xl font-extrabold">₹7,500<span className="text-sm font-medium text-ink-2"> / month</span></p></div>
              <div className="rounded-xl bg-nonveg-soft px-4 py-2"><p className="flex items-center gap-1.5 text-xs font-semibold text-nonveg"><VegMark veg={false} /> Non-veg</p><p className="text-xl font-extrabold">₹8,500<span className="text-sm font-medium text-ink-2"> / month</span></p></div>
            </div>
            <ul className="mt-5 space-y-2.5 text-ink-2">
              {[
                `60 meals a month, delivered at fixed times: lunch ${SLOT_INFO.lunch.time}, dinner ${SLOT_INFO.dinner.time}`,
                `Skip any single meal up to ${CANCEL_WINDOW_HOURS} hours before delivery`,
                "Skipped meals come back as credit on next month's plan",
                "The dish for each meal is planned by the kitchen",
              ].map((t) => <li key={t} className="flex gap-2"><Check className="mt-0.5 size-5 shrink-0 text-veg" aria-hidden />{t}</li>)}
            </ul>
          </article>
          <article className="relative overflow-hidden rounded-card border border-line bg-white p-6 shadow-card">
            <Image src="/mascot/pizza.webp" alt="" width={72} height={72} className="absolute right-4 top-4 w-16" />
            <p className="text-sm font-bold text-brand">Custom plan</p>
            <h3 className="mt-1 text-xl font-extrabold">Pick your own dishes</h3>
            <p className="mt-4 text-ink-2">Choose dishes from Swiggy restaurants for each meal — for just one day, or up to a week. You pay only for what you pick.</p>
            <ul className="mt-5 space-y-2.5 text-ink-2">
              {[
                "One day or a full week (up to 7 days)",
                "Lunch and dinner slots, same delivery times",
                "Pay per meal — the price is the sum of your dishes",
                "No weekly discount, no commitment",
              ].map((t) => <li key={t} className="flex gap-2"><Check className="mt-0.5 size-5 shrink-0 text-veg" aria-hidden />{t}</li>)}
            </ul>
          </article>
        </div>
      </div>
    </section>
  );
}

export function HowCredits() {
  const steps = [
    { icon: CalendarX2, title: "Skip a meal", body: `Won't be home for lunch? Cancel it up to ${CANCEL_WINDOW_HOURS} hours before — by ${SLOT_INFO.lunch.cutoff} for lunch, ${SLOT_INFO.dinner.cutoff} for dinner. Changed your mind? Undo before the same cutoff.` },
    { icon: Wallet, title: "We tally it up", body: "When your month ends, every skipped meal is converted into credit at your per-meal price." },
    { icon: ChefHat, title: "Credit off next month", body: `It's taken off your next subscription automatically. Use it within ${CREDIT_EXPIRY_DAYS} days of the month ending, or it expires.` },
  ];
  return (
    <section className={`${wrap} py-12 md:py-16`}>
      <h2 className={h2}>Skip a meal, keep the money</h2>
      <ol className="mt-6 grid gap-4 md:grid-cols-3">
        {steps.map(({ icon: Icon, title, body }, i) => (
          <li key={title} className="rounded-card border border-line bg-white p-5 shadow-card">
            <div className="mb-3 flex items-center gap-3">
              <span className="inline-flex size-8 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">{i + 1}</span>
              <Icon className="size-5 text-brand" aria-hidden />
            </div>
            <h3 className="font-bold">{title}</h3>
            <p className="mt-1 text-ink-2">{body}</p>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm text-muted">The subscription can&apos;t be paused — skipping meals is how you stay flexible.</p>
    </section>
  );
}

export function Modes() {
  return (
    <section className="bg-canvas py-12 md:py-16">
      <div className={wrap}>
        <h2 className={h2}>Veg or non-veg — your call</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div className="flex items-start gap-4 rounded-card border border-line bg-white p-5 shadow-card">
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-veg-soft text-veg"><Leaf className="size-6" aria-hidden /></span>
            <div><h3 className="font-bold">Veg mode</h3><p className="mt-1 text-ink-2">Every dish is vegetarian. A veg plan can never include a non-veg dish.</p></div>
          </div>
          <div className="flex items-start gap-4 rounded-card border border-line bg-white p-5 shadow-card">
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-nonveg-soft text-nonveg"><Drumstick className="size-6" aria-hidden /></span>
            <div><h3 className="font-bold">Non-veg mode</h3><p className="mt-1 text-ink-2">Chicken, egg and fish dishes join the menu, along with all the veg options.</p></div>
          </div>
        </div>
      </div>
    </section>
  );
}

const FAQS = [
  { q: "What time are meals delivered?", a: `Always at fixed times: lunch at ${SLOT_INFO.lunch.time} and dinner at ${SLOT_INFO.dinner.time} (IST).` },
  { q: "How late can I skip a meal?", a: `Up to ${CANCEL_WINDOW_HOURS} hours before delivery — ${SLOT_INFO.lunch.cutoff} for lunch and ${SLOT_INFO.dinner.cutoff} for dinner. You can undo a skip until the same time.` },
  { q: "What happens to the money for skipped meals?", a: `It becomes credit when your month ends and is deducted from your next subscription. Credit expires ${CREDIT_EXPIRY_DAYS} days after the month ends.` },
  { q: "Can I pause my subscription?", a: "No. You can skip individual meals instead, and the value comes back as credit." },
  { q: "Is there a discount for weekly custom plans?", a: "No. Custom plans cost exactly the sum of the dishes you pick." },
  { q: "Can I use both a subscription and custom meals?", a: "Yes. Add a custom day or week any time, for example when you have guests." },
  { q: "Is this real? Will I be charged?", a: "This is a student prototype. Sign-in is real, but payments are simulated — no money is ever charged." },
];

export function Faq() {
  return (
    <section className={`${wrap} py-12 md:py-16`}>
      <h2 className={h2}>Questions, answered</h2>
      <div className="mt-6 divide-y divide-line rounded-card border border-line bg-white shadow-card">
        {FAQS.map(({ q, a }) => (
          <details key={q} className="group px-5 py-1">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 font-semibold marker:hidden [&::-webkit-details-marker]:hidden">
              {q}
              <span className="text-xl text-brand transition group-open:rotate-45" aria-hidden>+</span>
            </summary>
            <p className="pb-4 text-ink-2">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function FinalCta() {
  return (
    <section className="bg-brand">
      <div className={`${wrap} flex flex-col items-center py-12 text-center text-white`}>
        <Image src="/mascot/donut.webp" alt="" width={80} height={80} />
        <h2 className="mt-3 text-2xl font-extrabold md:text-3xl">Your next meal is one tap away</h2>
        <p className="mt-2 max-w-md text-white/90">Create your account in seconds with your email and a password.</p>
        <LinkButton href="/login" size="lg" variant="secondary" className="mt-5">Get started</LinkButton>
      </div>
    </section>
  );
}

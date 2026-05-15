// client/src/app/page.tsx

import { Button } from "@/components/ui/button";
import { Hash, MessageCircle, Mic, ShieldCheck, Sparkles, Video } from "lucide-react";
import Link from "next/link";
import { Poppins } from "next/font/google";

import { cn } from "@/lib/utils";
import { SignedIn, SignedOut } from "@clerk/nextjs";

// Sử dụng một font chữ khác cho Landing Page để tạo điểm nhấn
const headingFont = Poppins({
  subsets: ["latin"],
  weight: ["400", "600"],
});

const LandingPage = () => {
  return (
    <div className="min-h-full overflow-hidden bg-[#202225] text-white">
      <div className="mx-auto grid min-h-screen w-full max-w-7xl items-center gap-10 px-6 py-12 lg:grid-cols-[0.9fr_1.1fr] lg:px-10">
        <section className="max-w-2xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold uppercase tracking-wide text-indigo-200">
            <Sparkles className="h-4 w-4" />
            Realtime chat, voice and screen sharing
          </div>

          <div className={headingFont.className}>
            <h1 className="text-4xl font-semibold tracking-tight text-white md:text-6xl">
              Build your community in one focused workspace.
            </h1>
          </div>

          <p className="mt-5 max-w-xl text-base leading-7 text-zinc-300 md:text-lg">
            Nexus brings channels, direct messages, voice rooms, video and moderation together in a dark-first collaboration app.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <SignedOut>
              <Link href="/sign-up">
                <Button size="lg" className="w-full bg-indigo-600 text-white hover:bg-indigo-500 sm:w-auto">
                  Get Nexus for free
                </Button>
              </Link>
            </SignedOut>

            <SignedIn>
              <Link href="/servers/me">
                <Button size="lg" className="w-full bg-indigo-600 text-white hover:bg-indigo-500 sm:w-auto">
                  Open Nexus
                </Button>
              </Link>
            </SignedIn>

            <Link href="/sign-in">
              <Button size="lg" variant="ghost" className="w-full text-zinc-200 hover:bg-white/10 hover:text-white sm:w-auto">
                Sign in
              </Button>
            </Link>
          </div>

          <div className="mt-8 grid gap-3 text-sm text-zinc-300 sm:grid-cols-3">
            <div className="flex items-center gap-2"><Hash className="h-4 w-4 text-indigo-300" /> Channels</div>
            <div className="flex items-center gap-2"><Mic className="h-4 w-4 text-emerald-300" /> Voice rooms</div>
            <div className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-rose-300" /> Moderation</div>
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-[#111214] p-3 shadow-2xl">
          <div className="flex h-[520px] overflow-hidden rounded-2xl border border-white/10 bg-[var(--nexus-main)]">
            <div className="hidden w-[72px] shrink-0 bg-[var(--nexus-rail)] p-3 md:block">
              <div className="mb-3 h-12 w-12 rounded-2xl bg-indigo-500" />
              <div className="space-y-3">
                <div className="h-12 w-12 rounded-full bg-white/10" />
                <div className="h-12 w-12 rounded-full bg-white/10" />
                <div className="h-12 w-12 rounded-full bg-white/10" />
              </div>
            </div>
            <div className="hidden w-56 shrink-0 border-r border-white/10 bg-[var(--nexus-sidebar)] p-3 md:block">
              <div className="mb-5 h-5 w-32 rounded bg-white/10" />
              {["general", "design", "voice-lounge", "standup"].map((item, index) => (
                <div key={item} className={cn("mb-2 flex items-center gap-2 rounded-lg px-2 py-2", index === 0 ? "bg-white/10" : "")}>
                  {index === 2 ? <Mic className="h-4 w-4 text-zinc-400" /> : <Hash className="h-4 w-4 text-zinc-400" />}
                  <span className="text-sm text-zinc-300">{item}</span>
                </div>
              ))}
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex h-12 items-center border-b border-white/10 px-4">
                <Hash className="mr-2 h-4 w-4 text-zinc-400" />
                <span className="text-sm font-semibold">general</span>
              </div>
              <div className="flex-1 space-y-5 p-5">
                {[0, 1, 2].map((item) => (
                  <div key={item} className="flex gap-3">
                    <div className="h-10 w-10 rounded-full bg-white/10" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-32 rounded bg-white/10" />
                      <div className="h-4 w-full max-w-md rounded bg-white/[0.07]" />
                      <div className="h-4 w-2/3 rounded bg-white/[0.07]" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-4">
                <div className="flex h-12 items-center gap-2 rounded-xl bg-[var(--nexus-surface)] px-3">
                  <MessageCircle className="h-5 w-5 text-zinc-400" />
                  <div className="h-4 flex-1 rounded bg-white/10" />
                  <Video className="h-5 w-5 text-indigo-300" />
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default LandingPage;

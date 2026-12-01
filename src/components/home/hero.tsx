import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarGroup, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { exams, sessionPricing } from "@/config/site";
import { RANK_YEARS } from "@/lib/rank-predictor/data";
import { estimateForYear, formatRank } from "@/lib/rank-predictor/predict";
import { PaletteFigure, RankCurveFigure, SignalFigure, VernierRule } from "./hero-figures";
import { ArrowRight, ArrowUpRight, ShieldCheck, Sparkles } from "lucide-react";

// The score the rank-predictor panel plots. Mid-table on purpose: it lands on
// a rank every year, and the spread between years is the whole point.
const SAMPLE_MARKS = 45;

export type HeroMentor = { name: string | null; image: string | null };
export type HeroPaper = { exam: string; year: number | null };

/**
 * Three products, one priority. Mentor sessions are the product and get the
 * headline, the glowing CTA and the widest panel; the mock tests and the rank
 * predictor are free, and are pitched as the way to find out what to bring to
 * that call.
 */
export function Hero({ mentors, papers }: { mentors: HeroMentor[]; papers: HeroPaper[] }) {
  const [latest, ...rest] = RANK_YEARS;
  const oldest = rest.at(-1) ?? latest;
  const latestRank = estimateForYear(latest, SAMPLE_MARKS).rank;
  const oldestRank = estimateForYear(oldest, SAMPLE_MARKS).rank;

  const years = [...new Set(papers.flatMap((p) => (p.year ? [p.year] : [])))].sort((a, b) => b - a);
  const paperLine =
    papers.length === 0
      ? "Full papers in the real exam interface."
      : years.length > 0
        ? `${papers.length} full ${papers.length === 1 ? "paper" : "papers"} — ${papers[0].exam} ${years.join(", ")} — in the real exam interface.`
        : `${papers.length} full ${papers.length === 1 ? "paper" : "papers"} in the real exam interface.`;

  return (
    <section className="relative overflow-hidden border-b">
      <div className="graph-paper pointer-events-none absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_80%_70%_at_50%_30%,black,transparent)]" />

      <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-14 pb-12 sm:pt-20 lg:grid-cols-12 lg:gap-12 lg:pt-24 lg:pb-16">
        <div className="flex flex-col items-start gap-6 lg:col-span-5 lg:pt-6">
          <Badge variant="secondary" className="gap-1.5 px-3 py-1">
            <Sparkles className="size-3.5" /> Free forever. No ads. No spam.
          </Badge>

          <h1 className="text-balance font-heading text-4xl font-bold tracking-tight sm:text-5xl lg:text-[3.4rem] lg:leading-[1.05]">
            Talk to someone who has{" "}
            <span className="relative whitespace-nowrap text-primary">
              already cleared it
              {/* A hand-ruled underline, the way you'd mark a result in a notebook. */}
              <svg
                viewBox="0 0 200 8"
                preserveAspectRatio="none"
                className="absolute -bottom-1.5 left-0 h-2 w-full text-highlight"
                aria-hidden
              >
                <path d="M2 5.5 C 50 2, 120 2, 198 4.5" stroke="currentColor" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              </svg>
            </span>
            .
          </h1>

          <p className="max-w-xl text-pretty text-lg text-muted-foreground">
            A {sessionPricing.durationMinutes}-minute 1:1 call with a verified{" "}
            {exams.map((e) => e.label).join(", ").replace(/, (?=[^,]*$)/, " or ")} ranker, for ₹
            {sessionPricing.studentPays}. Before you book, sit a real past paper and see what your score would
            have ranked — both free.
          </p>

          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            {/* The one glowing button on the page: it's the product. */}
            <Button asChild size="hero" emphasis="glow" className="w-full sm:w-auto">
              <Link href="/mentors">
                Book a mentor session <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="hero" variant="outline" className="w-full bg-background/70 sm:w-auto">
              <Link href="/mock-tests">Take a free mock</Link>
            </Button>
          </div>

          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <ShieldCheck className="size-3.5 shrink-0 text-primary" />
            Rank proof checked by a human. Mentor doesn&apos;t show? Full refund.
          </p>
        </div>

        {/* The three products, as figures in a lab notebook. */}
        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
          <Panel
            href="/mentors"
            fig={1}
            label="Mentor sessions"
            className="sm:col-span-2"
            title="Turn a pile of doubts into a plan"
            body={`Pick a ranker, pick a slot, get on video. ₹${sessionPricing.studentPays} for ${sessionPricing.durationMinutes} min, no subscription.`}
            aside={
              mentors.length > 0 && (
                <AvatarGroup className="-mt-1">
                  {mentors.map((m, i) => (
                    <Avatar key={i} className="size-8">
                      <AvatarImage src={m.image ?? undefined} alt="" />
                      <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">
                        {m.name?.trim()[0]?.toUpperCase() ?? "M"}
                      </AvatarFallback>
                    </Avatar>
                  ))}
                </AvatarGroup>
              )
            }
            figure={<SignalFigure />}
            caption="signal after one call"
            primary
          />

          <Panel
            href="/mock-tests"
            fig={2}
            label="Free mock tests"
            title="Sit the actual paper"
            body={`${paperLine} Same marking, same clock.`}
            figure={
              <div className="flex flex-col gap-3">
                <PaletteFigure className="max-w-56" />
                <p className="font-mono text-[10px] tracking-tight text-muted-foreground">
                  wrong MCQ −1/3 or −2/3 · MSQ, NAT never negative
                </p>
              </div>
            }
            caption="question palette, mid-sitting"
          />

          <Panel
            href={`/rank-predictor?marks=${SAMPLE_MARKS}`}
            fig={3}
            label="Rank predictor"
            title="Know what a score is worth"
            body={
              latestRank && oldestRank
                ? `${SAMPLE_MARKS} marks was AIR ~${formatRank(latestRank)} in ${latest.year} and ~${formatRank(oldestRank)} in ${oldest.year}.`
                : `See what your marks earned in each of the last ${RANK_YEARS.length} years.`
            }
            figure={<RankCurveFigure marks={SAMPLE_MARKS} />}
            caption={`marks vs AIR (log), ${oldest.year}–${latest.year}`}
          />
        </div>
      </div>

      <VernierRule className="text-foreground/25" />
    </section>
  );
}

function Panel({
  href,
  fig,
  label,
  title,
  body,
  figure,
  caption,
  aside,
  primary,
  className,
}: {
  href: string;
  fig: number;
  label: string;
  title: string;
  body: string;
  figure: React.ReactNode;
  caption: string;
  aside?: React.ReactNode;
  primary?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "group relative flex flex-col gap-4 rounded-xl border bg-card/90 p-5 shadow-sm backdrop-blur-[2px] transition-[box-shadow,translate] hover:-translate-y-0.5 hover:shadow-md",
        primary && "border-primary/30 ring-1 ring-primary/10",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[11px] tracking-wide text-muted-foreground uppercase">
            <span className={cn(primary ? "text-primary" : "text-foreground/70")}>{String(fig).padStart(2, "0")}</span>{" "}
            · {label}
            {!primary && <span className="ml-1.5 rounded-sm bg-success/12 px-1 py-px text-success normal-case">free</span>}
          </p>
          <p className="mt-1.5 font-heading text-lg leading-snug font-semibold">
            <Link href={href} className="after:absolute after:inset-0 after:rounded-xl">
              {title}
            </Link>
          </p>
          <p className="mt-1 text-pretty text-sm leading-relaxed text-muted-foreground">{body}</p>
        </div>
        <ArrowUpRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
      </div>
      {aside}
      <figure className="mt-auto flex flex-col gap-2">
        {figure}
        <figcaption className="font-mono text-[10px] text-muted-foreground/80">
          fig. {fig} — {caption}
        </figcaption>
      </figure>
    </div>
  );
}

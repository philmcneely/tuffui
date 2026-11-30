// TUFFUI (https://tuffui.com) · MIT License · Copyright (c) 2026 TUFFUI contributors
// Free to use. If it helps you, you can support it: https://ko-fi.com/yurigokoryan
"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useRef } from "react";
import { EASE_OUT } from "@/lib/motion-tokens";
import { cn } from "@/lib/utils";

/** Fades and lifts its children in once, the first time they scroll into view. */
export function Reveal({
  delay = 0,
  className,
  children,
}: {
  delay?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={{ opacity: 0, y: reduce ? 0 : 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{
        duration: reduce ? 0 : 0.5,
        delay: reduce ? 0 : delay,
        ease: EASE_OUT,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Mounts its children the first time it nears the viewport, so a live preview
 * starts playing when someone can actually see it. The box keeps its size
 * before that, so nothing below jumps.
 */
export function LiveMount({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  return (
    <div ref={ref} className={className}>
      {seen && children}
    </div>
  );
}

/** Mono section label plus a tight headline and an optional lede. */
export function SectionHeader({
  index,
  label,
  title,
  lede,
  align = "start",
  className,
}: {
  index: string;
  label: string;
  title: React.ReactNode;
  lede?: React.ReactNode;
  align?: "start" | "center";
  className?: string;
}) {
  return (
    <Reveal
      className={cn(
        "flex max-w-2xl flex-col gap-4",
        align === "center" && "mx-auto items-center text-center",
        className,
      )}
    >
      <p className="font-mono text-xs text-muted-foreground">
        <span className="text-brand">{index}</span>
        <span className="mx-2 opacity-40">/</span>
        {label}
      </p>
      <h2 className="text-[2rem] leading-[1.05] font-semibold tracking-[-0.03em] text-balance @3xl:text-[2.75rem]">
        {title}
      </h2>
      {lede && (
        <p className="max-w-xl text-[0.9375rem] leading-relaxed text-pretty text-muted-foreground">
          {lede}
        </p>
      )}
    </Reveal>
  );
}

/** Kiln's mark: a square glyph and the lowercase mono name. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span
        aria-hidden="true"
        className="grid size-6 grid-cols-2 gap-0.5 rounded-md bg-foreground p-1"
      >
        <span className="rounded-[2px] bg-background" />
        <span className="rounded-[2px] bg-background/40" />
        <span className="rounded-[2px] bg-background/40" />
        <span className="rounded-[2px] bg-brand" />
      </span>
      <span className="font-mono text-[0.9375rem] font-semibold tracking-tight">
        kiln
      </span>
    </span>
  );
}

/** A letter monogram standing in for a customer logo. */
export function Monogram({ name, className }: { name: string; className?: string }) {
  const letters = name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 text-muted-foreground transition-colors duration-150 hover:text-foreground",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="flex size-7 items-center justify-center rounded-lg bg-foreground/[0.07] font-mono text-[0.6875rem] font-semibold tracking-tight text-foreground"
      >
        {letters}
      </span>
      <span className="text-[0.9375rem] font-medium tracking-tight whitespace-nowrap">
        {name}
      </span>
    </span>
  );
}

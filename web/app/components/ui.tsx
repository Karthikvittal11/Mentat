"use client";
import Link from "next/link";
import { useState, type ComponentProps, type ReactNode } from "react";
import { Slot } from "@radix-ui/react-slot";
import * as Dialog from "@radix-ui/react-dialog";
import { cva, type VariantProps } from "class-variance-authority";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { useTheme } from "next-themes";
import { Moon, Sun, X, Monitor, Check } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

// Adapted from shadcn/ui Button. See web/SHADCN-LICENSE.md.
const buttonVariants = cva(
  "button inline-flex shrink-0 items-center justify-center gap-2 font-medium whitespace-nowrap transition",
  {
    variants: {
      variant: {
        default: "primary",
        outline: "outline-btn",
        ink: "ink-btn",
        ghost: "ghost",
      },
      size: {
        default: "h-10 px-4",
        large: "h-12 px-6",
        icon: "size-10",
        small: "h-9 px-3",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);
export function Button({
  variant,
  size,
  asChild = false,
  className,
  ...props
}: ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      className={twMerge(clsx(buttonVariants({ variant, size }), className))}
      {...props}
    />
  );
}
export function Logo() {
  return (
    <Link className="brand" aria-label="Mentat home" href="/">
      <i aria-hidden />
      Mentat
    </Link>
  );
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(o) => {
        if (!o) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content aria-describedby={undefined} className="modal">
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Close className="dismiss" aria-label="Close">
            <X size={19} />
          </Dialog.Close>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export function ThemePicker() {
  const [open, setOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  return (
    <>
      <Button
        aria-label="Change theme"
        variant="ghost"
        size="icon"
        onClick={() => setOpen(true)}
      >
        <Moon className="night" size={18} />
        <Sun className="day" size={19} />
      </Button>
      {open && (
        <Modal title="Appearance" close={() => setOpen(false)}>
          {[
            ["light", Sun],
            ["dark", Moon],
            ["system", Monitor],
          ].map(([id, Icon]) => (
            <button
              className="option"
              key={String(id)}
              onClick={() => {
                setTheme(String(id));
                setOpen(false);
              }}
            >
              <Icon size={18} />
              <span className="capitalize">{String(id)}</span>
              {id === theme && <Check className="ml-auto" size={18} />}
            </button>
          ))}
        </Modal>
      )}
    </>
  );
}

// Adapted from Magic UI's Blur Fade and Animated Circular Progress Bar,
// listed on 21st.dev by Dillion Verma. See web/MAGIC-UI-LICENSE.md.
export function BlurFade({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 6, filter: "blur(4px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: reduced ? 0 : 0.3, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  );
}
export function ProgressRing({ done, total }: { done: number; total: number }) {
  const percent = total ? Math.round((done / total) * 100) : 0;
  const circumference = 2 * Math.PI * 45;
  return (
    <div
      className="progress-ring"
      role="progressbar"
      aria-label="Tasks completed"
      aria-valuenow={percent}
    >
      <svg fill="none" viewBox="0 0 100 100" strokeWidth={9} aria-hidden>
        <circle cx="50" cy="50" r="45" stroke="var(--track)" />
        <circle
          cx="50"
          cy="50"
          r="45"
          stroke="var(--violet)"
          strokeLinecap={percent ? "round" : "butt"}
          transform="rotate(-90 50 50)"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - percent / 100)}
        />
      </svg>
      <strong>{percent}%</strong>
    </div>
  );
}

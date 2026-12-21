"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { useSound } from "./ambience";
export function Seal({ small = false }: { small?: boolean }) {
  return (
    <span className={`seal ${small ? "small" : ""}`} aria-hidden="true">
      <span>怪</span>
      <span>談</span>
    </span>
  );
}
export function Typewriter({
  text,
  onComplete,
  speed = 24,
}: {
  text: string;
  onComplete?: () => void;
  speed?: number;
}) {
  const { reduced } = useSound();
  const [count, setCount] = useState(0);
  const done = useRef(onComplete);
  done.current = onComplete;
  useEffect(() => {
    setCount(reduced ? text.length : 0);
    if (reduced) {
      done.current?.();
      return;
    }
    const timer = setInterval(() => {
      setCount((c) => {
        const next = Math.min(text.length, c + 2);
        if (next === text.length) clearInterval(timer);
        return next;
      });
    }, speed);
    return () => clearInterval(timer);
  }, [text, reduced, speed]);
  useEffect(() => {
    if (count >= text.length) done.current?.();
  }, [count, text.length]);
  return (
    <div className="typewriter-wrap">
      <p className="typewriter" aria-label={text}>
        <span aria-hidden="true">
          {text.slice(0, count)}
          {count < text.length && <span className="typing-cursor">▏</span>}
        </span>
      </p>
      {count < text.length && (
        <button
          className="text-button skip"
          onClick={() => setCount(text.length)}
        >
          显示全部文字
        </button>
      )}
    </div>
  );
}
export function Modal({
  title,
  onClose,
  children,
  className = "",
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
      if (e.key === "Tab") {
        const list = ref.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]),a[href],input,select,summary,[tabindex="0"]',
        );
        if (!list?.length) return;
        const first = list[0],
          last = list[list.length - 1];
        if (
          e.shiftKey &&
          (document.activeElement === first ||
            document.activeElement === ref.current)
        ) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", key);
      previous?.focus({preventScroll:true});
    };
  }, []);
  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal ${className}`}
        ref={ref}
        tabIndex={-1}
      >
        <div className="modal-heading">
          <h2>{title}</h2>
          <button
            className="icon-button"
            aria-label="关闭面板"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function Portrait({
  index = 0,
  dead = false,
  name = "",
  large = false,
}: {
  index?: number;
  dead?: boolean;
  name?: string;
  large?: boolean;
}) {
  const hair = [
    "M17 34Q9 4 29 8Q48 4 44 35L38 20L31 17L23 21Z",
    "M17 25Q14 7 31 8Q48 9 44 25L39 20L33 17L24 22Z",
    "M16 47L14 22Q16 4 32 8Q51 10 46 50L39 40L40 22L24 22L23 43Z",
    "M18 29Q10 10 31 7L43 14L45 30L37 23L34 14L24 23Z",
    "M15 28Q13 10 29 8Q49 8 46 30L40 20L22 20Z",
  ];
  return (
    <div
      className={`portrait ${large ? "large" : ""} ${dead ? "dead" : ""}`}
      aria-label={name}
    >
      <svg viewBox="0 0 64 80" role="img" aria-hidden="true">
        <rect width="64" height="80" fill="#202725" />
        <path d="M0 80L8 57L25 49L39 49L56 57L64 80Z" fill="#9ba49a" />
        <path d="M25 46L25 55L32 62L39 55L39 45" fill="#91998c" />
        <path
          d="M20 23Q32 13 43 23L42 40Q39 51 32 52Q23 49 20 39Z"
          fill="#c1c6b7"
        />
        <path d={hair[index % 5]} fill="#111815" />
        <path
          d="M24 32L28 32M35 32L39 32M29 43L35 43"
          stroke="#545e53"
          strokeWidth="1.5"
        />
        <path
          d="M9 59L25 53L32 63L39 53L55 60M32 63V80"
          stroke="#343e37"
          strokeWidth="3"
          fill="none"
        />
        <path
          d="M0 0V80M12 0V80M24 0V80M36 0V80M48 0V80M60 0V80"
          stroke="#111"
          opacity=".07"
        />
        {dead && (
          <path d="M8 8L56 72M56 8L8 72" stroke="#bd655d" strokeWidth="1.5" />
        )}
      </svg>
    </div>
  );
}
export function SafeImage({
  src,
  fallback = "/art/campus.webp",
  alt = "",
  className = "",
}: {
  src?: string;
  fallback?: string;
  alt?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return (
    <img
      src={failed || !src ? fallback : src}
      alt={alt}
      className={className}
      onError={(e) => {
        if (!failed) {
          setFailed(true);
        } else {
          e.currentTarget.style.visibility = "hidden";
        }
      }}
    />
  );
}

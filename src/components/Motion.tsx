'use client';
/**
 * 全ページで使う動きの部品。動きを減らす設定（OS・表示の設定）では、最後の状態をすぐ見せる。
 * 表示はつねに文字でも読めるようにし、動きだけに意味を持たせない。
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useSettings } from '@/stores/settings';

export function useReducedMotion() {
  const reduce = useSettings((s) => s.reduceMotion);
  const [prefers, setPrefers] = useState(false);
  useEffect(() => {
    setPrefers(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
  }, []);
  return reduce || prefers;
}

/**
 * 画面に入ったときに一度だけ true になる。
 * すでに画面より上にある（スクロール済み・印刷・全体のスクリーンショット）ときに空白にならないよう、
 * 画面の下端より上にある要素は最初から表示し、印刷の前にもすべて表示する。
 */
export function useInView<T extends Element>() {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined' || el.getBoundingClientRect().top < window.innerHeight * 0.9) {
      setInView(true);
      return;
    }
    const show = () => setInView(true);
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -5% 0px' },
    );
    io.observe(el);
    window.addEventListener('beforeprint', show);
    return () => {
      io.disconnect();
      window.removeEventListener('beforeprint', show);
    };
  }, []);
  return [ref, inView] as const;
}

/** 画面に入ったら、下からふわっと出す。 */
export function Reveal({ children, delay = 0, className = '', as = 'div' }: { children: ReactNode; delay?: number; className?: string; as?: 'div' | 'li' }) {
  const [ref, inView] = useInView<HTMLDivElement & HTMLLIElement>();
  const Tag = as;
  return (
    <Tag ref={ref} className={`reveal ${inView ? 'in' : ''} ${className}`} style={{ transitionDelay: `${delay}s` }}>
      {children}
    </Tag>
  );
}

/** 0 から数え上げる数字（画面に入ったときに始まる）。 */
export function CountFromZero({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const [ref, inView] = useInView<HTMLSpanElement>();
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!inView) return;
    if (reduce || value === 0) {
      setShown(value);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 900);
      setShown(Math.round(value * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, reduce]);
  return (
    <span ref={ref} aria-hidden="true">
      {(inView ? shown : 0).toLocaleString("ja-JP")}
    </span>
  );
}

/** 値が変わったとき、枠を一瞬光らせる（「ここが変わった」を目で追えるように）。 */
export function useFlash(key: string) {
  const prev = useRef(key);
  const [n, setN] = useState(0);
  useEffect(() => {
    if (prev.current !== key) {
      prev.current = key;
      setN((x) => x + 1);
    }
  }, [key]);
  return n;
}

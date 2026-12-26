import React, { useEffect, useRef, useState } from 'react';

export function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || element.getBoundingClientRect().top < window.innerHeight) return;
    element.classList.add('reveal-hidden');
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      element.classList.remove('reveal-hidden');
      observer.disconnect();
    }, { threshold: 0.12 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}

export function useScrollProgress<T extends HTMLElement>(from = 0.9, to = 0.3) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      element.style.setProperty('--p', '1');
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const height = window.innerHeight;
      const travelled = (height * from - element.getBoundingClientRect().top) / (height * (from - to));
      element.style.setProperty('--p', String(Math.min(1, Math.max(0, travelled))));
    };
    const schedule = () => {
      frame ||= requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [from, to]);

  return ref;
}

export interface Step {
  title: string;
  text: string;
  visual: React.ReactNode;
  tone: string;
}

export function StickySteps({ steps }: { steps: Step[] }) {
  const [active, setActive] = useState(0);
  const items = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.step));
        }
      },
      { rootMargin: '-49% 0px -49% 0px' },
    );
    items.current.forEach((item) => item && observer.observe(item));
    return () => observer.disconnect();
  }, []);

  const panel = 'flex w-full items-center justify-center rounded-[2rem] p-6 sm:p-10';

  return (
    <div className="grid gap-12 lg:grid-cols-2">
      <div className="hidden lg:block">
        <div className="sticky top-[max(6rem,calc(50vh-17rem))]">
          <div className={`relative aspect-square ${panel} ${steps[active].tone} transition-colors duration-700`}>
            {steps.map((step, index) => (
              <div
                key={step.title}
                aria-hidden={active !== index}
                className={`absolute inset-10 flex items-center justify-center transition-all duration-500 ${
                  active === index ? 'opacity-100' : 'pointer-events-none translate-y-8 scale-95 opacity-0'
                }`}
              >
                {step.visual}
              </div>
            ))}
          </div>
        </div>
      </div>
      <ol>
        {steps.map((step, index) => (
          <li
            key={step.title}
            data-step={index}
            ref={(element) => { items.current[index] = element; }}
            className="flex flex-col justify-center py-10 lg:min-h-[75vh] lg:py-0"
          >
            <div className={`${panel} ${step.tone} mb-6 lg:hidden`}>{step.visual}</div>
            <div className={`transition-opacity duration-500 ${active === index ? '' : 'lg:opacity-30'}`}>
              <span className="font-['Instrument_Serif'] text-6xl italic">{index + 1}</span>
              <h3 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{step.title}</h3>
              <p className="mt-3 max-w-md text-lg leading-relaxed opacity-80">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

import React, { useRef } from 'react';

interface DimensionalCardProps {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
  reticles?: boolean;
  as?: 'section' | 'div' | 'article';
  ariaLabel?: string;
}

/**
 * Primary Plane-2 architectural surface with subtle overhead tonal lighting,
 * optional corner datum reticles, and zero-rerender pointer specular sheen.
 */
export const DimensionalCard: React.FC<DimensionalCardProps> = ({
  children,
  className = '',
  interactive = false,
  reticles = false,
  as = 'section',
  ariaLabel,
}) => {
  const ref = useRef<HTMLElement | null>(null);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!interactive || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    ref.current.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    ref.current.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const Component = as as React.ElementType;

  return (
    <Component
      ref={ref}
      aria-label={ariaLabel}
      onPointerMove={interactive ? handlePointerMove : undefined}
      className={`kme-plane rounded-xl ${
        interactive ? 'kme-interactive kme-lift' : ''
      } ${className}`}
    >
      {interactive && <span className="kme-sheen" aria-hidden="true" />}

      {reticles && (
        <>
          <span
            className="pointer-events-none absolute top-2 left-2 h-2.5 w-2.5 border-t border-l border-slate-400/50 dark:border-blue-400/40"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute top-2 right-2 h-2.5 w-2.5 border-t border-r border-slate-400/50 dark:border-blue-400/40"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute bottom-2 left-2 h-2.5 w-2.5 border-b border-l border-slate-400/50 dark:border-blue-400/40"
            aria-hidden="true"
          />
          <span
            className="pointer-events-none absolute bottom-2 right-2 h-2.5 w-2.5 border-b border-r border-slate-400/50 dark:border-blue-400/40"
            aria-hidden="true"
          />
        </>
      )}

      <div className="relative z-10 h-full flex flex-col">{children}</div>
    </Component>
  );
};

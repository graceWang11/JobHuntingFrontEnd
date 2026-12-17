import type { CSSProperties, HTMLAttributes, ReactNode } from 'react';

interface ParallaxLayerProps extends HTMLAttributes<HTMLDivElement> {
  depth?: number;
  rotate?: number;
  children?: ReactNode;
  style?: CSSProperties;
}

/** Keep the legacy placement props for callers; cards now stay still. */
export function ParallaxLayer(props: ParallaxLayerProps) {
  const dom = { ...props };
  delete dom.depth;
  delete dom.rotate;
  return <div {...dom} />;
}

interface TiltCardProps extends HTMLAttributes<HTMLDivElement> {
  max?: number;
  children?: ReactNode;
}

/** Static card wrapper: pointer position does not move or tilt content. */
export function TiltCard(props: TiltCardProps) {
  const dom = { ...props };
  delete dom.max;
  return <div {...dom} />;
}

/**
 * Static ambient background.
 */
export function ParallaxAurora() {
  return (
    <div className="jr-static-aurora pointer-events-none absolute inset-0 overflow-hidden -z-10" aria-hidden="true">
      <div
        className="absolute -top-32 -left-32 h-[520px] w-[520px] rounded-full opacity-70"
        style={{
          background: 'radial-gradient(circle, rgba(124,92,255,0.55), transparent 60%)',
          filter: 'blur(60px)',
        }}
      />
      <div
        className="absolute -top-20 right-[-10%] h-[460px] w-[460px] rounded-full opacity-70"
        style={{
          background: 'radial-gradient(circle, rgba(255,110,199,0.5), transparent 60%)',
          filter: 'blur(70px)',
        }}
      />
      <div
        className="absolute bottom-[-12%] right-[-10%] h-[520px] w-[520px] rounded-full opacity-70"
        style={{
          background: 'radial-gradient(circle, rgba(92,200,255,0.5), transparent 60%)',
          filter: 'blur(70px)',
        }}
      />
      <div
        className="absolute bottom-[-14%] left-[-8%] h-[420px] w-[420px] rounded-full opacity-60"
        style={{
          background: 'radial-gradient(circle, rgba(255,184,108,0.45), transparent 60%)',
          filter: 'blur(60px)',
        }}
      />
    </div>
  );
}

import React, { useRef, useState } from 'react';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  tilt?: boolean;
  maxTilt?: number;
  glowColor?: 'cyan' | 'blue' | 'violet' | 'emerald' | 'amber' | 'crimson' | 'none';
}

const glowBorderMap: Record<NonNullable<GlassCardProps['glowColor']>, string> = {
  cyan: 'hover:border-[#00D4FF]/35',
  blue: 'hover:border-[#4263EB]/40',
  violet: 'hover:border-[#9B5CFF]/35',
  emerald: 'hover:border-[#20D6A2]/35',
  amber: 'hover:border-[#FFB84D]/35',
  crimson: 'hover:border-[#F05252]/40',
  none: '',
};

export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className = '',
  tilt = false,
  maxTilt = 4.5,
  glowColor = 'none',
  style,
  ...rest
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState<string>('');
  const [spotlight, setSpotlight] = useState<{ x: number; y: number; visible: boolean }>({
    x: 50,
    y: 50,
    visible: false,
  });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!tilt || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * maxTilt * 2;
    const ry = (px - 0.5) * maxTilt * 2;
    setTransform(`perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`);
    setSpotlight({ x: px * 100, y: py * 100, visible: true });
  };

  const handleLeave = () => {
    if (!tilt) return;
    setTransform('');
    setSpotlight((s) => ({ ...s, visible: false }));
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        ...style,
        transform: transform || undefined,
        transition: transform
          ? 'transform 90ms ease-out, border-color 180ms ease'
          : 'transform 260ms cubic-bezier(0.22,1,0.36,1), border-color 180ms ease',
      }}
      className={`nexus-panel relative overflow-hidden rounded-xl transition-colors ${glowBorderMap[glowColor]} ${className}`}
      {...rest}
    >
      {tilt && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          style={{
            opacity: spotlight.visible ? 1 : 0,
            background: `radial-gradient(280px circle at ${spotlight.x}% ${spotlight.y}%, rgba(0, 212, 255, 0.085), transparent 65%)`,
          }}
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
};

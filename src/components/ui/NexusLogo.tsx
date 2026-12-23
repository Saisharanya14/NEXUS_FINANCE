import React from 'react';

interface NexusLogoProps {
  size?: number;
  className?: string;
}

export const NexusLogo: React.FC<NexusLogoProps> = ({ size = 32, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect
      x="1.5"
      y="1.5"
      width="33"
      height="33"
      rx="9"
      fill="url(#nexus_bg)"
      stroke="rgba(0, 212, 255, 0.35)"
      strokeWidth="1.2"
    />
    <path
      d="M11 25V11L25 25V11"
      stroke="#F1F5F9"
      strokeWidth="2.4"
      strokeLinecap="square"
      strokeLinejoin="miter"
    />
    <path
      d="M18 11L22.5 18L18 25L13.5 18L18 11Z"
      stroke="#00D4FF"
      strokeWidth="1.5"
      strokeOpacity="0.9"
    />
    <defs>
      <linearGradient id="nexus_bg" x1="2" y1="2" x2="34" y2="34" gradientUnits="userSpaceOnUse">
        <stop stopColor="#0F1A33" />
        <stop offset="1" stopColor="#070B18" />
      </linearGradient>
    </defs>
  </svg>
);

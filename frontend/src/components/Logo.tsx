export function Logo({ size = 36, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <path
        d="M32 4 8 12v18c0 15 10 25 24 30 14-5 24-15 24-30V12L32 4Z"
        fill="currentColor"
        fillOpacity="0.1"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {/* Upper primary oyster mushroom cap */}
      <path
        d="M24 31c-1.5-9.5 6.5-15.5 17-14.5 5.5.5 8.5 4.5 7.5 9.5-1 4-6 6-14 6-4.5 0-8.5-.2-10.5-1Z"
        fill="currentColor"
        fillOpacity="0.22"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Lower secondary oyster mushroom cap */}
      <path
        d="M30 35.5c-.8-5.5-6.5-9.2-13.5-8.2-3.8.5-5.8 3.6-4.8 7.2 1 3.5 5.5 4.6 11.5 4.5 3.2 0 5.8-1 6.8-3.5Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {/* Shared lateral oyster stem */}
      <path
        d="M29.5 34c-1 5.2-.8 10 .7 14.5.4 1.2 2.2 1.4 3 .2 1.2-3.8 1.3-9 .5-14.2"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      {/* Radial gill accents */}
      <path
        d="M31.5 30.2c1.8-3.2 5-5.8 9.2-7M28 29.5c.5-3.2 2.4-6.2 5.5-8.2M25.5 34.5c-2-1.6-4.6-2.5-7.5-2.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
    </svg>
  );
}

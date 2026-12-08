import React from 'react';

export default function WorldEmblem({ gameSystem = 'coc', className = 'w-6 h-6' }) {
  if (gameSystem === 'cyberpunk') {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <polygon
          points="16,2 28,9 28,23 16,30 4,23 4,9"
          stroke="var(--accent-secondary)"
          strokeWidth="1.5"
        />
        <polygon
          points="16,7 23.5,11.5 23.5,20.5 16,25 8.5,20.5 8.5,11.5"
          stroke="var(--accent)"
          strokeWidth="1.5"
        />
        <circle cx="16" cy="16" r="2.5" fill="var(--accent)" />
        <path d="M16 2V7M16 25V30M4 9L8.5 11.5M23.5 20.5L28 23" stroke="var(--accent-secondary)" strokeWidth="1.2" />
      </svg>
    );
  }

  if (gameSystem === 'pf2e') {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M16 2L19.5 12.5L30 16L19.5 19.5L16 30L12.5 19.5L2 16L12.5 12.5L16 2Z"
          stroke="var(--accent)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="16" r="4" stroke="var(--accent)" strokeWidth="1.3" />
        <circle cx="16" cy="16" r="1.5" fill="var(--accent)" />
        <path d="M9 9L12 12M23 9L20 12M9 23L12 20M23 23L20 20" stroke="var(--accent-secondary)" strokeWidth="1.3" />
      </svg>
    );
  }

  // Default: Call of Cthulhu — Arkham brass compass & eldritch seal
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="13" stroke="var(--accent-secondary)" strokeWidth="1.4" />
      <circle cx="16" cy="16" r="9.5" stroke="var(--border-strong)" strokeWidth="1" strokeDasharray="2 2" />
      <path
        d="M16 4L18.2 13.8L28 16L18.2 18.2L16 28L13.8 18.2L4 16L13.8 13.8L16 4Z"
        stroke="var(--accent)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="16" r="2.2" fill="var(--accent)" />
    </svg>
  );
}

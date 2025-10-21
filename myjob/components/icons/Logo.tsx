import React from 'react';

export const Logo: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 100 100"
    fill="currentColor"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
  >
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M26.965 90L53.465 28.8L46.6853 28.8L20.1853 90H26.965ZM78.0125 61.35L52.1317 22H60.6317L93.4114 61.8L100 56.4L67.2203 16.6H45.352L71.2328 54L45.352 54L45.352 64.6H74.7922L48.9114 90H59.2114L85.0922 64.6L78.0125 61.35Z"
    />
  </svg>
);
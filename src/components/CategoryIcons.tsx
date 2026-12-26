import React from 'react';

interface IconProps {
  className?: string;
}

/** Combined Phone + Laptop + Tablet/Gadget icon for Old Phones, Laptops & Gadgets Deals */
export const PhoneLaptopBikeIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {/* Phone on left */}
    <rect x="2" y="4.5" width="5.5" height="9.5" rx="1" />
    <line x1="4.75" y1="12" x2="4.75" y2="12.01" />
    {/* Laptop on right */}
    <rect x="11.5" y="4" width="10.5" height="6.8" rx="1" />
    <path d="M10.2 10.8h13l-1 2.2H11.2z" />
    {/* Smartwatch / Audio Gadget centered below */}
    <rect x="8.5" y="15.5" width="7" height="5" rx="1.2" />
    <circle cx="12" cy="18" r="1" />
  </svg>
);

/** Ashoka Stambh / State Emblem Lion Pillar icon for Business, GST and Rent */
export const AshokaStambhIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {/* Lion capital crown */}
    <path d="M8.5 8.5c0-2.6 1.5-4.8 3.5-4.8s3.5 2.2 3.5 4.8" />
    <path d="M6.8 9.2c-.3-1.8.6-3.4 2-3.8" />
    <path d="M17.2 9.2c.3-1.8-.6-3.4-2-3.8" />
    {/* Abacus / Dharma Chakra band */}
    <rect x="6.5" y="10.2" width="11" height="3.1" rx="0.8" />
    <circle cx="12" cy="11.75" r="0.9" />
    {/* Bell lotus / Pillar pedestal */}
    <path d="M8 13.3c.4 1.6 1.2 2.7 4 2.7s3.6-1.1 4-2.7" />
    <path d="M9.5 16v3.5M14.5 16v3.5" />
    <line x1="6" y1="20" x2="18" y2="20" />
  </svg>
);

/** Industrial Crane icon for Vendor and Machinery / Miscellaneous Vehicle */
export const CraneMachineryIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {/* Base & Mast */}
    <line x1="3" y1="20.5" x2="13" y2="20.5" />
    <path d="M6 20.5V4.5h2.5v16" />
    {/* Boom arm */}
    <path d="M4 7h16.5l-12-2.5" />
    {/* Hook cable & load */}
    <line x1="17.5" y1="7" x2="17.5" y2="12.5" />
    <path d="M16.2 12.5h2.6a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-2.6a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1z" />
  </svg>
);

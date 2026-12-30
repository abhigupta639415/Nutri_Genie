import React from 'react';

const Logo = ({ size = 32 }) => (
  <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
    <circle cx="16" cy="16" r="16" fill="#F5BE2E" />
    <circle cx="16" cy="16" r="12.5" fill="none" stroke="#10241B" strokeWidth="1.5" />
    <circle cx="11.5" cy="12" r="3.6" fill="#14593B" />
    <circle cx="20" cy="13.5" r="4.6" fill="#A81E57" />
    <circle cx="14" cy="21" r="4" fill="#10241B" />
  </svg>
);

export default Logo;

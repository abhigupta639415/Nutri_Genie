// Shared timing, so every movement in the app feels like it belongs to the same place.
export const easeOut = [0.22, 1, 0.36, 1];

export const duration = { quick: 0.18, base: 0.28, slow: 0.7 };

// Something being put down: fast, with a small settle.
export const settle = { type: 'spring', stiffness: 420, damping: 26 };

// Something sliding between two places: no bounce.
export const slide = { type: 'spring', stiffness: 420, damping: 38 };

// The condensed heading style used across the app.
export const displayType = { fontStretch: '82%', letterSpacing: '-0.02em' };

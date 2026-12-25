import React from 'react';

// A steel thali seen from above. Each katori (bowl) holds one meal and is a button.
// A meal in `eaten` is drawn as an empty bowl.

const BOWLS = {
  breakfast: { x: 126, y: 122, r: 64 },
  lunch: { x: 272, y: 150, r: 78 },
  snacks: { x: 112, y: 262, r: 52 },
  dinner: { x: 240, y: 298, r: 66 },
};

// The kind whose word comes first in the dish name wins, so
// "Besan Chilla with Paneer" is a chilla and "Palak Paneer" is a green curry.
// When two kinds match at the same word, the one listed first wins.
const KINDS = [
  ['grain', /((chicken|egg|mutton|vegetable|soya) )?biryani|rice|poha|upma|pulao|dalia|quinoa|oats|millet/i],
  ['drink', /(masala )?(buttermilk|chaas)|shake|smoothie|lassi|milk\b|porridge|pudding|yogurt|infusion/i],
  ['dal', /((chana|moong|toor|masoor|palak|methi) )?dal\b|khichdi|sambar|kadhi|rasam|soup|shorba/i],
  ['greens', /palak|saag|methi|spinach|broccoli|salad|poriyal|sundal|lettuce/i],
  ['curry', /curry|masala|rajma|keema|tikka|chicken|fish|mutton|jhol|bhurji|bharta|moilee|soya|kebab|prawn|chettinad/i],
  ['seeds', /chana|makhana|almond|walnut|seeds|nuts|chaat|chikki|soybean|edamame|sprout|trail/i],
  ['bread', /chilla|cheela|paratha|roti|thepla|dosa|toast|phulka|idli|dhokla|uttapam|appam|khakhra|sandwich|wrap/i],
  ['egg', /egg|omelette/i],
  ['cubes', /paneer|tofu/i],
];

export const dishKind = (name = '') => {
  let best = 'dal';
  let bestIndex = Infinity;
  KINDS.forEach(([kind, pattern]) => {
    const index = name.search(pattern);
    if (index !== -1 && index < bestIndex) {
      best = kind;
      bestIndex = index;
    }
  });
  return best;
};

const LOOKS = {
  greens: { base: '#3F6B2F', edge: '#2F5322' },
  dal: { base: '#E3A521', edge: '#C4860F' },
  curry: { base: '#B4431C', edge: '#8E3012' },
  seeds: { base: '#8A5A32', edge: '#6A4222' },
  drink: { base: '#F3EFE2', edge: '#DDD6C2' },
  grain: { base: '#EBCB6A', edge: '#D0A93F' },
  bread: { base: '#D79B45', edge: '#B67B2C' },
  egg: { base: '#C9762B', edge: '#A65A1A' },
  cubes: { base: '#C2571F', edge: '#9A4014' },
};

// Evenly scattered points inside a circle (sunflower pattern), the same on every render.
const scatter = (count, radius, turn = 0) =>
  Array.from({ length: count }, (_, i) => {
    const angle = i * 2.39996 + turn;
    const distance = radius * Math.sqrt((i + 0.5) / count);
    return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, angle: (angle * 180) / Math.PI };
  });

const leaves = (count, radius, turn, fill = '#4E8B3A') =>
  scatter(count, radius, turn).map((p, i) => (
    <ellipse key={`leaf-${i}`} cx={p.x} cy={p.y} rx="4.5" ry="2" fill={fill} transform={`rotate(${p.angle} ${p.x} ${p.y})`} />
  ));

const blocks = (count, radius, size, fill, stroke) =>
  scatter(count, radius, 0.6).map((p, i) => (
    <rect
      key={`block-${i}`}
      x={p.x - size / 2}
      y={p.y - size / 2}
      width={size}
      height={size}
      rx={size * 0.22}
      fill={fill}
      stroke={stroke}
      transform={`rotate(${p.angle / 2} ${p.x} ${p.y})`}
    />
  ));

const Garnish = ({ kind, r }) => {
  switch (kind) {
    case 'greens':
      return <>{blocks(7, r * 0.72, r * 0.24, '#FBF6E6', '#DDD3B4')}{leaves(6, r * 0.8, 2, '#7DAA55')}</>;
    case 'curry':
      return <>{blocks(6, r * 0.66, r * 0.32, '#D8763A', '#8E3012')}{leaves(9, r * 0.82, 1)}</>;
    case 'cubes':
      return <>{blocks(8, r * 0.72, r * 0.28, '#FBF1D8', '#E0B873')}{leaves(7, r * 0.8, 2)}</>;
    case 'seeds':
      return scatter(30, r * 0.86).map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={r * 0.115} fill={i % 3 ? '#B07B47' : '#C99561'} stroke="#6A4222" strokeWidth="0.8" />
      ));
    case 'drink':
      return <><circle r={r * 0.55} fill="none" stroke="#FFFFFF" strokeWidth="3" opacity="0.8" />{leaves(10, r * 0.7, 1, '#7A5B33')}</>;
    case 'grain':
      return <>
        {scatter(70, r * 0.86).map((p, i) => (
          <ellipse key={i} cx={p.x} cy={p.y} rx="4.4" ry="1.6" fill={i % 4 ? '#FFF1BC' : '#F7DC8B'} transform={`rotate(${p.angle * 1.7} ${p.x} ${p.y})`} />
        ))}
        {leaves(7, r * 0.75, 2)}
      </>;
    case 'bread':
      return <>
        <circle cx={r * 0.12} cy={r * 0.1} r={r * 0.7} fill="#C98A36" />
        <circle cx={-r * 0.1} cy={-r * 0.08} r={r * 0.7} fill="#EDBE6C" stroke="#C98A36" />
        {scatter(11, r * 0.55).map((p, i) => (
          <circle key={i} cx={p.x - r * 0.1} cy={p.y - r * 0.08} r={2 + (i % 3)} fill="#B9772A" opacity="0.7" />
        ))}
      </>;
    case 'egg':
      return scatter(3, r * 0.62, 0.4).map((p, i) => (
        <g key={i}>
          <ellipse cx={p.x} cy={p.y} rx={r * 0.32} ry={r * 0.26} fill="#FFFDF5" stroke="#E6DCC0" />
          <circle cx={p.x} cy={p.y} r={r * 0.13} fill="#F3B22C" />
        </g>
      ));
    default:
      return <>
        <path d={`M ${-r * 0.55} ${r * 0.1} Q 0 ${-r * 0.55} ${r * 0.5} ${r * 0.05}`} fill="none" stroke="#F6CF62" strokeWidth={r * 0.13} strokeLinecap="round" />
        {scatter(9, r * 0.75, 3).map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="1.8" fill="#5A3411" />
        ))}
        {leaves(6, r * 0.7, 1)}
      </>;
  }
};

const Thali = ({ meals, selected, onSelect, eaten, className = '' }) => (
  <div className={`relative aspect-square ${className}`}>
    <svg viewBox="0 0 400 400" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id="thali-rim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="0.45" stopColor="#B9C4C0" />
          <stop offset="0.6" stopColor="#E6ECEA" />
          <stop offset="1" stopColor="#8E9B96" />
        </linearGradient>
        <linearGradient id="thali-plate" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#D3DBD8" />
          <stop offset="0.5" stopColor="#F2F5F4" />
          <stop offset="1" stopColor="#C2CCC8" />
        </linearGradient>
      </defs>
      <circle cx="200" cy="204" r="194" fill="#10241B" opacity="0.18" />
      <circle cx="200" cy="198" r="194" fill="url(#thali-rim)" />
      <circle cx="200" cy="198" r="180" fill="url(#thali-plate)" stroke="#9FACA7" />

      {meals.map(({ slot, name }) => {
        const { x, y, r } = BOWLS[slot];
        const kind = dishKind(name);
        const isEaten = eaten?.has(slot);
        return (
          <g key={slot} transform={`translate(${x} ${y})`}>
            <circle cy="4" r={r + 1} fill="#10241B" opacity="0.2" />
            <circle r={r} fill="url(#thali-rim)" stroke="#84918C" />
            {isEaten ? (
              <circle r={r - 7} fill="url(#thali-plate)" stroke="#9FACA7" />
            ) : (
              <>
                <circle r={r - 7} fill={LOOKS[kind].base} stroke={LOOKS[kind].edge} strokeWidth="3" />
                <Garnish kind={kind} r={r - 9} />
              </>
            )}
            {selected === slot && <circle r={r + 5} fill="none" stroke="#10241B" strokeWidth="4" />}
          </g>
        );
      })}
    </svg>

    {meals.map(({ slot, label, name, calories }) => {
      const { x, y, r } = BOWLS[slot];
      return (
        <button
          key={slot}
          type="button"
          aria-pressed={selected === slot}
          aria-label={`${label}: ${name}, ${calories} kcal${eaten?.has(slot) ? ', eaten' : ''}`}
          onClick={() => onSelect(slot)}
          className="absolute rounded-full focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#10241B]"
          style={{
            left: `${((x - r) / 400) * 100}%`,
            top: `${((y - r) / 400) * 100}%`,
            width: `${((2 * r) / 400) * 100}%`,
            height: `${((2 * r) / 400) * 100}%`,
          }}
        />
      );
    })}
  </div>
);

export default Thali;

import React from 'react';
import { displayType } from './motion';

const columns = { 4: 'lg:grid-cols-4', 6: 'sm:grid-cols-3 xl:grid-cols-6' };

// Related numbers in one panel, split by hairlines.
const StatStrip = ({ items }) => (
  <dl className={`grid grid-cols-2 ${columns[items.length] || ''} gap-px rounded-2xl overflow-hidden border border-line bg-line`}>
    {items.map(({ label, value, note }) => (
      <div key={label} className="bg-card p-5 sm:p-6 flex flex-col">
        <dt className="text-base text-ink-soft">{label}</dt>
        <dd className="mt-1">
          <span className="block text-3xl font-extrabold leading-none tabular-nums text-ink" style={displayType}>
            {value}
          </span>
          {note && <div className="mt-2 text-sm text-ink-soft">{note}</div>}
        </dd>
      </div>
    ))}
  </dl>
);

export default StatStrip;

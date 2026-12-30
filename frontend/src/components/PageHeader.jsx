import React from 'react';
import { displayType } from './motion';

// The top of every signed-in page: what this page is, one line about it, and its main actions.
const PageHeader = ({ title, children, actions }) => (
  <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
    <div>
      <h1 className="text-4xl lg:text-5xl font-extrabold leading-none text-ink" style={displayType}>
        {title}
      </h1>
      {children && <p className="mt-2 text-lg text-ink-soft leading-snug text-pretty max-w-[44rem]">{children}</p>}
    </div>
    {actions && <div className="relative flex flex-wrap items-center gap-3">{actions}</div>}
  </header>
);

export default PageHeader;

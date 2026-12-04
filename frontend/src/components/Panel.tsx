import type { ReactNode } from 'react';

// Obyčejný box s šedým záhlavím
export default function Panel({ title, aside, children, className = '', id }: { title: string; aside?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} className={`bg-white border border-panel-border ${className}`}>
      <div className="flex justify-between items-center gap-3 px-3 py-2 bg-[#e9ecef] border-b border-panel-border">
        <h2 className="font-bold text-base">{title}</h2>
        {aside && <span className="text-sm text-ink-muted">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

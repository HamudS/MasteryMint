import React, { useMemo, useState } from 'react';
import { dayKey } from '../lib/localDb';
import { useMedia } from '../hooks/useMedia';
import { Segmented } from './ui';
import { cx } from '../lib/cx';

export interface MapData {
  center: string;
  branches: Array<{ title: string; idea: string; children: string[] }>;
}

/** Splits a label into lines of at most `width` characters. */
const wrap = (text: string, width: number, maxLines = 3): string[] => {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (line && (line + ' ' + word).length > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1].replace(/[,.;:]?$/, '')}…`;
    return kept;
  }
  return lines;
};

const CX = 500;
const CY = 320;

/** Branches around the topic, with the terms each one mentions. */
export const RadialMap: React.FC<{ data: MapData; selected: number; onSelect?: (index: number) => void }> = ({ data, selected, onSelect }) => {
  const count = Math.max(data.branches.length, 1);
  const offset = count % 2 === 0 ? Math.PI / count : 0;
  const layout = data.branches.map((branch, index) => {
    const angle = -Math.PI / 2 + offset + (index * 2 * Math.PI) / count;
    const bx = CX + Math.cos(angle) * 255;
    const by = CY + Math.sin(angle) * 175;
    const spread = Math.min(0.34, (Math.PI / count) * 0.75);
    const children = branch.children.map((term, child) => {
      const a = angle + (child - (branch.children.length - 1) / 2) * spread;
      return { term, x: CX + Math.cos(a) * 410, y: CY + Math.sin(a) * 268, a };
    });
    return { branch, angle, bx, by, children };
  });
  const center = wrap(data.center, 18, 2);

  // Fit the picture to everything drawn, so no label is cut off
  let minX = CX - 140;
  let maxX = CX + 140;
  let minY = CY - 60;
  let maxY = CY + 60;
  layout.forEach(({ branch, bx, by, children }) => {
    const half = (Math.max(...wrap(branch.title, 20, 2).map((line) => line.length)) * 9.4 + 34) / 2;
    minX = Math.min(minX, bx - half);
    maxX = Math.max(maxX, bx + half);
    minY = Math.min(minY, by - 32);
    maxY = Math.max(maxY, by + 32);
    children.forEach(({ term, x, y }) => {
      const width = Math.max(...wrap(term, 18, 2).map((line) => line.length)) * 8.2 + 14;
      minX = Math.min(minX, x >= CX ? x : x - width);
      maxX = Math.max(maxX, x >= CX ? x + width : x);
      minY = Math.min(minY, y - 22);
      maxY = Math.max(maxY, y + 26);
    });
  });
  const pad = 16;

  return (
    <svg viewBox={`${minX - pad} ${minY - pad} ${maxX - minX + pad * 2} ${maxY - minY + pad * 2}`} className="h-auto w-full" role="img" aria-label={`Mind map of ${data.center}`}>
      {layout.map(({ bx, by, children }, index) => (
        <g key={`edges-${index}`} fill="none" strokeLinecap="round">
          <path
            d={`M ${CX} ${CY} Q ${(CX + bx) / 2} ${by} ${bx} ${by}`}
            stroke={index === selected ? 'rgb(var(--mint-ink))' : 'rgb(var(--ink) / 0.35)'}
            strokeWidth={index === selected ? 3 : 2}
          />
          {children.map(({ x, y }, child) => (
            <path key={child} d={`M ${bx} ${by} Q ${(bx + x) / 2} ${(by + y) / 2 + 8} ${x} ${y}`} stroke="rgb(var(--ink) / 0.2)" strokeWidth={1.5} strokeDasharray="3 5" />
          ))}
        </g>
      ))}

      {layout.map(({ children }, index) =>
        children.map(({ term, x, y }, child) => {
          const right = x >= CX;
          return (
            <g key={`${index}-${child}`} className="font-sans" fill="rgb(var(--ink-2))">
              <circle cx={x} cy={y} r={4} fill="rgb(var(--ink) / 0.35)" />
              {wrap(term, 18, 2).map((line, n) => (
                <text key={n} x={x + (right ? 10 : -10)} y={y + 5 + n * 18 - (wrap(term, 18, 2).length - 1) * 9} textAnchor={right ? 'start' : 'end'} fontSize={15}>
                  {line}
                </text>
              ))}
            </g>
          );
        })
      )}

      {layout.map(({ branch, bx, by }, index) => {
        const lines = wrap(branch.title, 20, 2);
        const width = Math.max(...lines.map((line) => line.length)) * 9.4 + 34;
        const height = lines.length * 21 + 20;
        const active = index === selected;
        return (
          <g
            key={`branch-${index}`}
            role={onSelect ? 'button' : undefined}
            tabIndex={onSelect ? 0 : undefined}
            aria-pressed={active}
            aria-label={branch.title}
            onClick={() => onSelect?.(index)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelect?.(index);
              }
            }}
            className="cursor-pointer outline-none [&:focus-visible>rect]:stroke-[rgb(var(--mint-ink))] [&:focus-visible>rect]:[stroke-width:3]"
          >
            <rect
              x={bx - width / 2}
              y={by - height / 2}
              width={width}
              height={height}
              rx={height / 2 > 22 ? 14 : height / 2}
              fill={active ? 'rgb(var(--mark))' : 'rgb(var(--paper))'}
              stroke={active ? 'rgb(var(--mint-ink))' : 'rgb(var(--ink) / 0.5)'}
              strokeWidth={active ? 2 : 1.5}
            />
            {lines.map((line, n) => (
              <text key={n} x={bx} y={by + 6 + n * 21 - (lines.length - 1) * 10.5} textAnchor="middle" fontSize={17} fontWeight={700} fill="rgb(var(--ink))" className="font-sans">
                {line}
              </text>
            ))}
          </g>
        );
      })}

      <g>
        <rect x={CX - 130} y={CY - 46} width={260} height={92} rx={6} fill="rgb(var(--paper))" stroke="rgb(var(--ink))" strokeWidth={2.5} />
        <line x1={CX - 130} x2={CX + 130} y1={CY - 30} y2={CY - 30} stroke="rgb(var(--margin))" strokeWidth={2} />
        {center.map((line, n) => (
          <text key={n} x={CX} y={CY + 16 + n * 27 - (center.length - 1) * 13.5} textAnchor="middle" fontSize={25} fontWeight={650} fill="rgb(var(--ink))" className="font-display">
            {line}
          </text>
        ))}
      </g>
    </svg>
  );
};

/** The same map as a tree, for narrow screens and for reading in order. */
export const TreeMap: React.FC<{ data: MapData; selected: number; onSelect: (index: number) => void }> = ({ data, selected, onSelect }) => (
  <div className="flex flex-col">
    <div className="ruled self-start rounded-card px-5 pb-8 shadow-card">
      <span className="flex h-11 items-center font-display text-h3 font-semibold">{data.center}</span>
    </div>
    <ol className="ml-5 border-l-2 border-ink/25">
      {data.branches.map((branch, index) => {
        const active = index === selected;
        return (
          <li key={branch.title} className="relative pl-6 pt-4">
            <span className="absolute left-0 top-[2.05rem] h-0.5 w-5 bg-ink/25" aria-hidden />
            <button
              type="button"
              aria-expanded={active}
              onClick={() => onSelect(index)}
              className={cx(
                'w-full rounded-control border px-4 py-3 text-left font-bold transition-colors',
                active ? 'border-mint-ink/50 bg-mark/45' : 'border-line bg-paper hover:border-ink/40'
              )}
            >
              {branch.title}
            </button>
            {active && (
              <div className="pop flex flex-col gap-3 px-1 pb-1 pt-3">
                <p>{branch.idea}</p>
                {branch.children.length > 0 && (
                  <ul className="flex flex-wrap gap-2" aria-label="Related terms">
                    {branch.children.map((term) => (
                      <li key={term} className="rounded-full border border-line bg-paper px-3 py-1 text-small text-ink-2">
                        {term}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  </div>
);

export const MindMap: React.FC<{ data: MapData }> = ({ data }) => {
  const wide = useMedia('(min-width: 860px)');
  const [view, setView] = useState<'map' | 'outline'>('map');
  const [selected, setSelected] = useState(0);
  const branch = data.branches[selected];

  if (data.branches.length === 0) {
    return <p className="text-ink-2">This source didn’t have enough separate ideas to map.</p>;
  }

  if (!wide || view === 'outline') {
    return (
      <div className="flex flex-col gap-5">
        {wide && <Segmented label="View" value={view} onChange={setView} options={[{ value: 'map', label: 'Map' }, { value: 'outline', label: 'Outline' }]} />}
        <TreeMap data={data} selected={selected} onSelect={(index) => setSelected(index === selected ? -1 : index)} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="View" value={view} onChange={setView} options={[{ value: 'map', label: 'Map' }, { value: 'outline', label: 'Outline' }]} />
        <p className="text-small text-ink-2">Select a branch to read its main idea.</p>
      </div>
      <div className="panel overflow-hidden px-2 py-4">
        <RadialMap data={data} selected={selected} onSelect={setSelected} />
      </div>
      {branch && (
        <div key={selected} className="pop border-l-[3px] border-mint-ink pl-5" aria-live="polite">
          <h3 className="text-h3 font-semibold">{branch.title}</h3>
          <p className="mt-1 max-w-read">{branch.idea}</p>
        </div>
      )}
    </div>
  );
};

/** Study days over recent weeks, one square per day. */
export const Heatmap: React.FC<{ counts: Record<string, number>; weeks?: number }> = ({ counts, weeks = 26 }) => {
  const days = useMemo(() => {
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const start = new Date(today);
    // Weeks run Monday to Sunday, and the last column holds today
    start.setDate(start.getDate() - (weeks - 1) * 7 - ((today.getDay() + 6) % 7));
    const list: Array<{ key: string; date: Date; count: number; future: boolean }> = [];
    for (let i = 0; i < weeks * 7; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      const key = dayKey(date);
      list.push({ key, date, count: counts[key] ?? 0, future: date > today });
    }
    return list;
  }, [counts, weeks]);
  const level = (count: number) => (count === 0 ? 0 : count < 5 ? 1 : count < 15 ? 2 : 3);
  const fills = ['rgb(var(--ink) / 0.07)', 'rgb(var(--mark) / 0.55)', 'rgb(var(--mark))', 'rgb(var(--mint-ink))'];
  const size = 16;
  const gap = 4;
  const months: Array<{ x: number; label: string }> = [];
  days.forEach((day, index) => {
    if (day.date.getDate() <= 7 && index % 7 === 0) months.push({ x: Math.floor(index / 7) * (size + gap), label: day.date.toLocaleDateString(undefined, { month: 'short' }) });
  });
  const studied = days.filter((day) => day.count > 0).length;

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto scrollbar-none">
        <svg width={weeks * (size + gap)} height={7 * (size + gap) + 20} role="img" aria-label={`Studied on ${studied} of the last ${weeks * 7} days`}>
          {months.map((month) => (
            <text key={month.x} x={month.x} y={11} fontSize={11} fill="rgb(var(--ink-2))" className="font-sans">
              {month.label}
            </text>
          ))}
          {days.map((day, index) =>
            day.future ? null : (
              <rect key={day.key} x={Math.floor(index / 7) * (size + gap)} y={20 + (index % 7) * (size + gap)} width={size} height={size} rx={3} fill={fills[level(day.count)]}>
                <title>{`${day.date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}: ${day.count} ${day.count === 1 ? 'answer' : 'answers'}`}</title>
              </rect>
            )
          )}
        </svg>
      </div>
      <div className="flex items-center gap-2 text-caption text-ink-2">
        Less
        {fills.map((fill) => (
          <span key={fill} className="inline-block size-3 rounded-[3px]" style={{ background: fill }} />
        ))}
        More
      </div>
    </div>
  );
};

/** Average mastery over time. */
export const MasteryChart: React.FC<{ points: Array<{ Date: string; Mastery: number }> }> = ({ points }) => {
  if (points.length < 2) {
    return <p className="text-ink-2">Your mastery line appears here once you have quiz results from two different days.</p>;
  }
  const w = 640;
  const h = 220;
  const left = 34;
  const bottom = 26;
  const x = (index: number) => left + (index / (points.length - 1)) * (w - left - 12);
  const y = (value: number) => 10 + (1 - value / 100) * (h - bottom - 10);
  const line = points.map((point, index) => `${index ? 'L' : 'M'} ${x(index)} ${y(point.Mastery)}`).join(' ');
  const last = points[points.length - 1];
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full" role="img" aria-label={`Average mastery went from ${points[0].Mastery}% on ${points[0].Date} to ${last.Mastery}% on ${last.Date}`}>
      {[0, 50, 100].map((value) => (
        <g key={value}>
          <line x1={left} x2={w - 12} y1={y(value)} y2={y(value)} stroke="rgb(var(--ink) / 0.1)" />
          <text x={left - 8} y={y(value) + 4} textAnchor="end" fontSize={12} fill="rgb(var(--ink-2))" className="font-sans">
            {value}
          </text>
        </g>
      ))}
      <path d={`${line} L ${x(points.length - 1)} ${y(0)} L ${x(0)} ${y(0)} Z`} fill="rgb(var(--mark) / 0.3)" />
      <path d={line} fill="none" stroke="rgb(var(--mint-ink))" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(points.length - 1)} cy={y(last.Mastery)} r={5} fill="rgb(var(--mint-ink))" />
      {[0, points.length - 1].map((index) => (
        <text key={index} x={x(index)} y={h - 6} textAnchor={index ? 'end' : 'start'} fontSize={12} fill="rgb(var(--ink-2))" className="font-sans">
          {points[index].Date}
        </text>
      ))}
    </svg>
  );
};

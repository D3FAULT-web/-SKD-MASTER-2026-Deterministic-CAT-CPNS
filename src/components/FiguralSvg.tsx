import React from 'react';
import { OPTION_LETTERS, type FiguralCellSpec, type OptionLetter, type SvgShapePrimitive, type SvgSpec } from '../types/skd';

function renderShape(shape: SvgShapePrimitive, idx: number, patternId: string) {
  const { kind, x, y, size, rotation = 0, fill = 'none', sides = 5, count = 1, flipX } = shape;
  const strokeColor = '#0F2942';
  const fillVal =
    fill === 'solid'
      ? '#0F2942'
      : fill === 'accent'
      ? '#0369A1'
      : fill === 'striped'
      ? `url(#${patternId})`
      : 'none';

  const transform = `translate(${x}, ${y}) rotate(${rotation})${flipX ? ' scale(-1, 1)' : ''}`;

  switch (kind) {
    case 'circle':
      return (
        <circle
          key={idx}
          cx={0}
          cy={0}
          r={size}
          fill={fillVal}
          stroke={strokeColor}
          strokeWidth={2.5}
          transform={transform}
        />
      );
    case 'ring':
      return (
        <g key={idx} transform={transform}>
          <circle cx={0} cy={0} r={size} fill="none" stroke={strokeColor} strokeWidth={2.5} />
          <circle cx={0} cy={0} r={size * 0.45} fill={fillVal} stroke={strokeColor} strokeWidth={2} />
        </g>
      );
    case 'rect':
      return (
        <rect
          key={idx}
          x={-size * 0.85}
          y={-size * 0.85}
          width={size * 1.7}
          height={size * 1.7}
          rx={3}
          fill={fillVal}
          stroke={strokeColor}
          strokeWidth={2.5}
          transform={transform}
        />
      );
    case 'triangle': {
      const pts = `0,${-size} ${size * 0.9},${size * 0.78} ${-size * 0.9},${size * 0.78}`;
      return (
        <polygon
          key={idx}
          points={pts}
          fill={fillVal}
          stroke={strokeColor}
          strokeWidth={2.5}
          strokeLinejoin="round"
          transform={transform}
        />
      );
    }
    case 'diamond': {
      const pts = `0,${-size} ${size * 0.8},0 0,${size} ${-size * 0.8},0`;
      return (
        <polygon
          key={idx}
          points={pts}
          fill={fillVal}
          stroke={strokeColor}
          strokeWidth={2.5}
          strokeLinejoin="round"
          transform={transform}
        />
      );
    }
    case 'cross': {
      const t = size * 0.34;
      const d = `M ${-t} ${-size} H ${t} V ${-t} H ${size} V ${t} H ${t} V ${size} H ${-t} V ${t} H ${-size} V ${-t} H ${-t} Z`;
      return (
        <path
          key={idx}
          d={d}
          fill={fillVal}
          stroke={strokeColor}
          strokeWidth={2.2}
          strokeLinejoin="round"
          transform={transform}
        />
      );
    }
    case 'arrow': {
      const d = `M 0 ${-size} L ${size * 0.72} ${-size * 0.08} H ${size * 0.28} V ${size} H ${-size * 0.28} V ${-size * 0.08} H ${-size * 0.72} Z`;
      return (
        <path
          key={idx}
          d={d}
          fill={fillVal}
          stroke={strokeColor}
          strokeWidth={2.2}
          strokeLinejoin="round"
          transform={transform}
        />
      );
    }
    case 'star': {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const ang = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? size : size * 0.45;
        pts.push(`${Math.cos(ang) * r},${Math.sin(ang) * r}`);
      }
      return (
        <polygon
          key={idx}
          points={pts.join(' ')}
          fill={fillVal}
          stroke={strokeColor}
          strokeWidth={2.2}
          strokeLinejoin="round"
          transform={transform}
        />
      );
    }
    case 'polygon': {
      const n = Math.max(3, Math.min(8, sides));
      const pts: string[] = [];
      for (let i = 0; i < n; i++) {
        const ang = (i * 2 * Math.PI) / n - Math.PI / 2;
        pts.push(`${Math.cos(ang) * size},${Math.sin(ang) * size}`);
      }
      return (
        <polygon
          key={idx}
          points={pts.join(' ')}
          fill={fillVal}
          stroke={strokeColor}
          strokeWidth={2.4}
          strokeLinejoin="round"
          transform={transform}
        />
      );
    }
    case 'dot_cluster': {
      const spacing = 14;
      const startX = -((count - 1) * spacing) / 2;
      return (
        <g key={idx} transform={transform}>
          {Array.from({ length: count }).map((_, di) => (
            <circle
              key={di}
              cx={startX + di * spacing}
              cy={0}
              r={size}
              fill="#0F2942"
            />
          ))}
        </g>
      );
    }
    default:
      return null;
  }
}

export const FiguralCell: React.FC<{
  cell: FiguralCellSpec;
  sizeClass?: string;
  uniqueId: string;
}> = ({ cell, sizeClass = 'w-24 h-24 sm:w-28 sm:h-28', uniqueId }) => {
  const patternId = `stripe-${uniqueId}`;
  return (
    <div
      className={`${sizeClass} relative flex items-center justify-center rounded-lg border ${
        cell.isQuestionMark
          ? 'border-dashed border-sky-600 bg-sky-50/70'
          : 'border-slate-200 bg-white'
      }`}
    >
      {cell.isQuestionMark ? (
        <span className="font-display text-3xl font-bold text-sky-700" aria-label="Tanda tanya">
          ?
        </span>
      ) : (
        <svg viewBox="0 0 120 120" className="h-full w-full" role="img" aria-label="Pola figural">
          <defs>
            <pattern
              id={patternId}
              width="8"
              height="8"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line x1="0" y1="0" x2="0" y2="8" stroke="#0F2942" strokeWidth="3.2" />
            </pattern>
          </defs>
          {cell.shapes.map((s, i) => renderShape(s, i, patternId))}
        </svg>
      )}
    </div>
  );
};

interface FiguralQuestionDisplayProps {
  spec: SvgSpec;
  idPrefix: string;
  selectedLetter: OptionLetter | null;
  onSelect?: (letter: OptionLetter) => void;
  correctLetter?: OptionLetter; // Only provided in REVIEW mode! Never in EXAM!
}

export const FiguralQuestionDisplay: React.FC<FiguralQuestionDisplayProps> = ({
  spec,
  idPrefix,
  selectedLetter,
  onSelect,
  correctLetter,
}) => {
  return (
    <div className="space-y-4">
      {/* Prompt Figure Grid */}
      {spec.promptCells.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
          <p className="mb-2.5 text-xs font-medium text-slate-500">
            {spec.type === 'MATRIX_3X3'
              ? 'Matriks Penalaran 3×3'
              : spec.type === 'ANALOGY'
              ? 'Analogi Pasangan Gambar (1) → (2) :: (3) → (?)'
              : 'Urutan Pola Serial Gambar'}
          </p>

          {spec.type === 'MATRIX_3X3' ? (
            <div className="mx-auto grid max-w-[248px] grid-cols-3 gap-2 sm:max-w-[264px]">
              {spec.promptCells.map((cell, idx) => (
                <FiguralCell
                  key={idx}
                  cell={cell}
                  sizeClass="aspect-square w-full"
                  uniqueId={`${idPrefix}-m-${idx}`}
                />
              ))}
            </div>
          ) : spec.type === 'ANALOGY' ? (
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              <FiguralCell cell={spec.promptCells[0]} sizeClass="w-20 h-20 sm:w-24 sm:h-24" uniqueId={`${idPrefix}-a0`} />
              <span className="font-mono text-lg font-semibold text-slate-400">→</span>
              <FiguralCell cell={spec.promptCells[1]} sizeClass="w-20 h-20 sm:w-24 sm:h-24" uniqueId={`${idPrefix}-a1`} />
              <span className="mx-1 font-mono text-lg font-semibold text-slate-400">::</span>
              <FiguralCell cell={spec.promptCells[2]} sizeClass="w-20 h-20 sm:w-24 sm:h-24" uniqueId={`${idPrefix}-a2`} />
              <span className="font-mono text-lg font-semibold text-slate-400">→</span>
              <FiguralCell cell={spec.promptCells[3]} sizeClass="w-20 h-20 sm:w-24 sm:h-24" uniqueId={`${idPrefix}-a3`} />
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
              {spec.promptCells.map((cell, idx) => (
                <React.Fragment key={idx}>
                  <FiguralCell
                    cell={cell}
                    sizeClass="w-16 h-16 sm:w-22 sm:h-22"
                    uniqueId={`${idPrefix}-s-${idx}`}
                  />
                  {idx < spec.promptCells.length - 1 && (
                    <span className="font-mono text-sm text-slate-400">→</span>
                  )}
                </React.Fragment>
              ))}
              <span className="font-mono text-sm text-slate-400">→</span>
              <FiguralCell
                cell={{ shapes: [], isQuestionMark: true, signature: 'Q' }}
                sizeClass="w-16 h-16 sm:w-22 sm:h-22"
                uniqueId={`${idPrefix}-sq`}
              />
            </div>
          )}
        </div>
      )}

      {/* 5 Unique Option Cells A-E */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {OPTION_LETTERS.map((letter) => {
          const cell = spec.options[letter];
          const isSelected = selectedLetter === letter;
          const isReviewMode = Boolean(correctLetter);
          const isCorrect = isReviewMode && correctLetter === letter;
          const isWrongChoice = isReviewMode && isSelected && correctLetter !== letter;

          let cardStyle = 'border-slate-200 bg-white hover:border-[#0F2942]/50';
          if (isCorrect) {
            cardStyle = 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600';
          } else if (isWrongChoice) {
            cardStyle = 'border-red-600 bg-red-50 ring-1 ring-red-600';
          } else if (isSelected) {
            cardStyle = 'border-[#0F2942] bg-slate-50 ring-2 ring-[#0F2942]/20';
          }

          return (
            <button
              key={letter}
              type="button"
              onClick={() => onSelect?.(letter)}
              disabled={!onSelect}
              className={`flex min-h-[104px] flex-col items-center justify-between gap-1.5 rounded-xl border p-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2942] ${cardStyle} ${
                onSelect ? 'cursor-pointer' : 'cursor-default'
              }`}
              aria-label={`Opsi gambar ${letter}`}
            >
              <FiguralCell
                cell={cell}
                sizeClass="w-16 h-16 sm:w-20 sm:h-20"
                uniqueId={`${idPrefix}-opt-${letter}`}
              />
              <span className="font-display text-sm font-bold text-[#0F2942]">
                {letter}
                {isCorrect ? ' (Benar)' : isWrongChoice ? ' (Pilihan Anda)' : ''}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

import React from 'react';

interface MathTextProps {
  text?: string | null;
  className?: string;
}

/**
 * Checks whether a plain numeric match `num/den` (or `whole num/den`) is a valid
 * mathematical fraction rather than a regulation number (674/2026), year (2025/2026),
 * date (17/08/1945), URL, score ratio, or text slash (TWK/TIU, dan/atau).
 */
export function isPlainMathFraction(
  fullText: string,
  matchStart: number,
  matchEnd: number,
  numStr: string,
  denStr: string,
  hasWhole: boolean
): boolean {
  const num = Number(numStr);
  const den = Number(denStr);
  if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 1) return false;

  // Reject year/regulation numbers (4+ digit denominator or numerator, e.g., 674/2026, 321/2024)
  if (denStr.length >= 4 || numStr.length >= 4) return false;
  // Reject implausible denominator > 100 for plain inline text (e.g. 100/110 scores or codes)
  if (den > 100 || num > 999) return false;
  // Reject common non-fraction scores/ratios like 65/80 or 166/550 unless preceded by mixed whole
  if (!hasWhole && denStr.length === 2 && den >= 40 && num >= 20) return false;

  // Inspect surrounding context
  const beforeChar = matchStart > 0 ? fullText[matchStart - 1] : '';
  const afterChar = matchEnd < fullText.length ? fullText[matchEnd] : '';
  const beforeSlice = fullText.slice(Math.max(0, matchStart - 28), matchStart);
  const afterSlice = fullText.slice(matchEnd, Math.min(fullText.length, matchEnd + 16));

  // Reject URLs or paths
  if (/https?:\/\/\S*$/i.test(fullText.slice(Math.max(0, matchStart - 60), matchStart))) {
    return false;
  }
  if (afterChar === '/' || beforeChar === '/') return false;
  // Reject adjacent alphanumeric/word slashes (e.g., A1/2, km/100)
  if (/[A-Za-z_]/.test(beforeChar) || /[A-Za-z_]/.test(afterChar)) return false;
  // Reject dates like 17/08/1945 or 01/06
  if (/^\s*\/\s*\d+/.test(afterSlice)) return false;
  if (/\d+\s*\/\s*$/.test(beforeSlice)) return false;

  // Reject regulation / legal / score prefixes (allow "nilai 3/4" math stems!)
  if (
    /(?:no\.?|nomor|kepmenpanrb|permenpanrb|uu|pp|perpres|pasal|ayat|bab|tahun|thn\.?|sk|kode|skor|tgl\.?|tanggal|lampiran|surat)\s*$/i.test(
      beforeSlice
    )
  ) {
    return false;
  }
  // Reject dates with leading zero month/day like 01/06, 17/08
  if (!hasWhole && /^0\d$/.test(denStr) && numStr.length <= 2) return false;
  // Reject right before a 4-digit year (e.g. 20/05 1908)
  if (/^\s+\d{4}\b/.test(afterSlice)) return false;

  return true;
}

/**
 * Pure React stacked vertical fraction component (textbook style).
 */
const StackedFraction: React.FC<{
  numerator: React.ReactNode;
  denominator: React.ReactNode;
  keyId: string;
}> = ({ numerator, denominator, keyId }) => (
  <span
    key={keyId}
    data-math-fraction="true"
    className="mx-1 inline-flex flex-col items-center align-middle leading-tight"
  >
    <span className="border-b border-current px-1 pb-[1px] text-[0.86em] font-semibold leading-none tabular-nums">
      {numerator}
    </span>
    <span className="px-1 pt-[2px] text-[0.86em] font-semibold leading-none tabular-nums">
      {denominator}
    </span>
  </span>
);

/**
 * Pure React radical (square root) with overline bar.
 */
const RadicalSpan: React.FC<{ body: React.ReactNode; keyId: string }> = ({ body, keyId }) => (
  <span key={keyId} data-math-sqrt="true" className="mx-0.5 inline-flex items-baseline align-middle">
    <span aria-hidden="true" className="mr-[1px] text-[1.05em] font-medium leading-none">
      √
    </span>
    <span className="border-t border-current px-0.5 pt-[1px] leading-tight tabular-nums">
      {body}
    </span>
  </span>
);

/**
 * Reads a balanced `{...}` group starting at `openBraceIdx`.
 */
function readBraceGroup(
  src: string,
  openBraceIdx: number
): { content: string; nextIndex: number } | null {
  if (src[openBraceIdx] !== '{') return null;
  let depth = 0;
  for (let i = openBraceIdx; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') {
      depth--;
      if (depth === 0) {
        return { content: src.slice(openBraceIdx + 1, i), nextIndex: i + 1 };
      }
    }
  }
  return null;
}

/**
 * Replaces LaTeX symbol commands (`\times`, `\div`, etc.) with clean Unicode glyphs.
 */
function replaceSymbolCommands(segment: string): string {
  return segment
    .replace(/\\times\b/g, '×')
    .replace(/\\div\b/g, '÷')
    .replace(/\\cdot\b/g, '·')
    .replace(/\\pm\b/g, '±')
    .replace(/\\leq\b/g, '≤')
    .replace(/\\geq\b/g, '≥')
    .replace(/\\neq\b/g, '≠')
    .replace(/\\approx\b/g, '≈')
    .replace(/\\equiv\b/g, '≡')
    .replace(/\\Rightarrow\b/g, '⇒')
    .replace(/\\rightarrow\b/g, '→')
    .replace(/\\to\b/g, '→');
}

/**
 * Converts eligible plain-text fractions (`2 1/2`, `3/4`) inside a non-command text chunk
 * into stacked `<StackedFraction />` JSX nodes while keeping regulation numbers & words intact.
 */
function renderPlainTextWithFractions(text: string, prefixKey: string): React.ReactNode[] {
  const cleaned = replaceSymbolCommands(text);
  const pattern = /(?:(\b\d{1,3})\s+)?(\b\d{1,4})\s*\/\s*(\d{1,4}\b)/g;
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let partIdx = 0;

  while ((match = pattern.exec(cleaned)) !== null) {
    const [fullMatch, wholeStr, numStr, denStr] = match;
    const start = match.index;
    const end = start + fullMatch.length;
    const hasWhole = Boolean(wholeStr);

    if (!isPlainMathFraction(cleaned, start, end, numStr, denStr, hasWhole)) {
      continue;
    }

    if (start > lastIndex) {
      nodes.push(cleaned.slice(lastIndex, start));
    }

    const key = `${prefixKey}-pf-${partIdx++}`;
    if (hasWhole && wholeStr) {
      nodes.push(
        <span key={key} className="inline-flex items-center align-middle whitespace-nowrap">
          <span className="tabular-nums font-semibold">{wholeStr}</span>
          <StackedFraction
            keyId={`${key}-f`}
            numerator={numStr}
            denominator={denStr}
          />
        </span>
      );
    } else {
      nodes.push(
        <StackedFraction
          key={key}
          keyId={key}
          numerator={numStr}
          denominator={denStr}
        />
      );
    }
    lastIndex = end;
  }

  if (lastIndex < cleaned.length) {
    nodes.push(cleaned.slice(lastIndex));
  }
  return nodes;
}

/**
 * Recursive pure-JSX math parser supporting:
 * `\mix{w}{n}{d}`, `\frac{n}{d}`, `\sqrt{x}`, `^{exp}`, `_{sub}`, `\times`, `\div`, and guarded plain fractions.
 */
function parseMathNodes(src: string, prefixKey: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let textBuffer = '';
  let i = 0;
  let tok = 0;

  const flushText = () => {
    if (textBuffer.length > 0) {
      nodes.push(...renderPlainTextWithFractions(textBuffer, `${prefixKey}-t${tok++}`));
      textBuffer = '';
    }
  };

  while (i < src.length) {
    if (src.startsWith('\\mix{', i)) {
      const gWhole = readBraceGroup(src, i + 4);
      const gNum = gWhole ? readBraceGroup(src, gWhole.nextIndex) : null;
      const gDen = gNum ? readBraceGroup(src, gNum.nextIndex) : null;
      if (gWhole && gNum && gDen) {
        flushText();
        const k = `${prefixKey}-mix-${tok++}`;
        nodes.push(
          <span key={k} className="inline-flex items-center align-middle whitespace-nowrap">
            <span className="tabular-nums font-semibold">
              {parseMathNodes(gWhole.content, `${k}-w`)}
            </span>
            <StackedFraction
              keyId={`${k}-f`}
              numerator={parseMathNodes(gNum.content, `${k}-n`)}
              denominator={parseMathNodes(gDen.content, `${k}-d`)}
            />
          </span>
        );
        i = gDen.nextIndex;
        continue;
      }
    }

    if (src.startsWith('\\frac{', i)) {
      const gNum = readBraceGroup(src, i + 5);
      const gDen = gNum ? readBraceGroup(src, gNum.nextIndex) : null;
      if (gNum && gDen) {
        flushText();
        const k = `${prefixKey}-fr-${tok++}`;
        const hasPercent = src[gDen.nextIndex] === '%';
        const fracNode = (
          <StackedFraction
            key={k}
            keyId={k}
            numerator={parseMathNodes(gNum.content, `${k}-n`)}
            denominator={parseMathNodes(gDen.content, `${k}-d`)}
          />
        );
        if (hasPercent) {
          nodes.push(
            <span key={`${k}-pct`} className="inline-flex items-center align-middle whitespace-nowrap">
              {fracNode}
              <span>%</span>
            </span>
          );
          i = gDen.nextIndex + 1;
        } else {
          nodes.push(fracNode);
          i = gDen.nextIndex;
        }
        continue;
      }
    }

    if (src.startsWith('\\sqrt{', i)) {
      const gBody = readBraceGroup(src, i + 5);
      if (gBody) {
        flushText();
        const k = `${prefixKey}-sq-${tok++}`;
        nodes.push(
          <RadicalSpan key={k} keyId={k} body={parseMathNodes(gBody.content, `${k}-b`)} />
        );
        i = gBody.nextIndex;
        continue;
      }
    }

    if (src.startsWith('^{', i)) {
      const gExp = readBraceGroup(src, i + 1);
      if (gExp) {
        flushText();
        const k = `${prefixKey}-sup-${tok++}`;
        nodes.push(
          <sup key={k} className="ml-[1px] text-[0.72em] font-semibold leading-none tabular-nums">
            {parseMathNodes(gExp.content, `${k}-e`)}
          </sup>
        );
        i = gExp.nextIndex;
        continue;
      }
    }

    if (src.startsWith('_{', i)) {
      const gSub = readBraceGroup(src, i + 1);
      if (gSub) {
        flushText();
        const k = `${prefixKey}-sub-${tok++}`;
        nodes.push(
          <sub key={k} className="ml-[1px] text-[0.72em] font-semibold leading-none tabular-nums">
            {parseMathNodes(gSub.content, `${k}-s`)}
          </sub>
        );
        i = gSub.nextIndex;
        continue;
      }
    }

    // Handle inline $...$ delimiters cleanly by unwrapping them as math spans
    if (src[i] === '$') {
      const closeIdx = src.indexOf('$', i + 1);
      if (closeIdx > i + 1) {
        const inner = src.slice(i + 1, closeIdx);
        if (/\\(frac|mix|sqrt|times|div|cdot|pm|leq|geq|neq)|\^\{|_\{/.test(inner)) {
          flushText();
          const k = `${prefixKey}-dl-${tok++}`;
          nodes.push(<React.Fragment key={k}>{parseMathNodes(inner, k)}</React.Fragment>);
          i = closeIdx + 1;
          continue;
        }
      }
    }

    textBuffer += src[i];
    i++;
  }

  flushText();
  return nodes;
}

/**
 * Pure React textbook math renderer (zero `dangerouslySetInnerHTML`).
 * Safely renders stacked vertical fractions, mixed numbers, roots, exponents,
 * and standard arithmetic symbols while preserving Indonesian dates, regulation
 * numbers (e.g. 674/2026, 321/2024), URLs, and word slashes (TWK/TIU).
 */
export const MathText: React.FC<MathTextProps> = ({ text, className }) => {
  if (!text) return null;
  const rendered = parseMathNodes(text, 'm');
  if (className) {
    return <span className={className}>{rendered}</span>;
  }
  return <>{rendered}</>;
};

/**
 * Mapa de posiciones entre el Markdown original y el texto preprocesado.
 * Los rangos de origen siempre se refieren al Markdown original.
 */

export interface SourceMapSegment {
  processedStart: number;
  processedEnd: number;
  originalStart: number;
  originalEnd: number;
  transformed: boolean;
}

export interface SourceMap {
  original: string;
  processed: string;
  segments: SourceMapSegment[];
}

export interface MappedReplacement {
  inputStart: number;
  inputEnd: number;
  outputStart: number;
  outputEnd: number;
}

export interface ReplaceMappedResult {
  text: string;
  replacements: MappedReplacement[];
}

export function createIdentitySourceMap(content: string): SourceMap {
  return {
    original: content,
    processed: content,
    segments: content.length === 0
      ? []
      : [{
          processedStart: 0,
          processedEnd: content.length,
          originalStart: 0,
          originalEnd: content.length,
          transformed: false,
        }],
  };
}

export function replaceAllMapped(
  input: string,
  regex: RegExp,
  replacer: (match: RegExpExecArray) => string
): ReplaceMappedResult {
  const flags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`;
  const re = new RegExp(regex.source, flags);
  const replacements: MappedReplacement[] = [];
  let text = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = re.exec(input)) !== null) {
    text += input.slice(lastIndex, match.index);
    const outputStart = text.length;
    const replacement = replacer(match);
    text += replacement;
    replacements.push({
      inputStart: match.index,
      inputEnd: match.index + match[0].length,
      outputStart,
      outputEnd: text.length,
    });
    lastIndex = match.index + match[0].length;
    if (match[0].length === 0) {
      re.lastIndex += 1;
    }
  }

  text += input.slice(lastIndex);
  return { text, replacements };
}

function findSegment(map: SourceMap, processedOffset: number): SourceMapSegment | null {
  if (map.segments.length === 0) return null;
  if (processedOffset <= 0) return map.segments[0];
  if (processedOffset >= map.processed.length) {
    return map.segments[map.segments.length - 1];
  }

  for (const segment of map.segments) {
    if (processedOffset >= segment.processedStart && processedOffset < segment.processedEnd) {
      return segment;
    }
  }

  return map.segments[map.segments.length - 1];
}

export function mapProcessedOffsetToOriginal(
  map: SourceMap,
  processedOffset: number,
  edge: 'start' | 'end' = 'start'
): number {
  if (map.original.length === 0) return 0;
  const clamped = Math.max(0, Math.min(processedOffset, map.processed.length));

  if (clamped === map.processed.length) {
    return map.original.length;
  }

  const segment = findSegment(map, clamped);
  if (!segment) return 0;

  if (!segment.transformed) {
    return segment.originalStart + (clamped - segment.processedStart);
  }

  return edge === 'end' ? segment.originalEnd : segment.originalStart;
}

export function mapProcessedRangeToOriginal(
  map: SourceMap,
  processedStart: number,
  processedEnd: number
): { start: number; end: number } {
  const start = mapProcessedOffsetToOriginal(map, processedStart, 'start');
  const end = mapProcessedOffsetToOriginal(map, processedEnd, 'end');
  return {
    start: Math.min(start, end),
    end: Math.max(start, end),
  };
}

export function mapOriginalRangeToProcessed(
  map: SourceMap,
  originalStart: number,
  originalEnd: number
): { start: number; end: number } {
  if (map.segments.length === 0) {
    return { start: 0, end: 0 };
  }

  let processedStart: number | null = null;
  let processedEnd: number | null = null;

  for (const segment of map.segments) {
    const overlaps = originalStart < segment.originalEnd && originalEnd > segment.originalStart;
    const touchesStart = originalStart === segment.originalStart && originalStart === originalEnd;
    if (!overlaps && !touchesStart) continue;

    let segmentProcessedStart = segment.processedStart;
    let segmentProcessedEnd = segment.processedEnd;

    if (!segment.transformed) {
      const localStart = Math.max(originalStart, segment.originalStart) - segment.originalStart;
      const localEnd = Math.min(originalEnd, segment.originalEnd) - segment.originalStart;
      segmentProcessedStart = segment.processedStart + localStart;
      segmentProcessedEnd = segment.processedStart + localEnd;
    }

    processedStart = processedStart === null ? segmentProcessedStart : Math.min(processedStart, segmentProcessedStart);
    processedEnd = processedEnd === null ? segmentProcessedEnd : Math.max(processedEnd, segmentProcessedEnd);
  }

  return {
    start: processedStart ?? 0,
    end: processedEnd ?? map.processed.length,
  };
}

function clipSegment(
  segment: SourceMapSegment,
  inputStart: number,
  inputEnd: number
): { processedStart: number; processedEnd: number; originalStart: number; originalEnd: number; transformed: boolean } | null {
  const processedStart = Math.max(segment.processedStart, inputStart);
  const processedEnd = Math.min(segment.processedEnd, inputEnd);
  if (processedEnd <= processedStart) return null;

  if (!segment.transformed) {
    return {
      processedStart,
      processedEnd,
      originalStart: segment.originalStart + (processedStart - segment.processedStart),
      originalEnd: segment.originalStart + (processedEnd - segment.processedStart),
      transformed: false,
    };
  }

  return {
    processedStart,
    processedEnd,
    originalStart: segment.originalStart,
    originalEnd: segment.originalEnd,
    transformed: true,
  };
}

export function applyStepToSourceMap(
  previous: SourceMap,
  nextProcessed: string,
  replacements: MappedReplacement[]
): SourceMap {
  if (replacements.length === 0) {
    return {
      original: previous.original,
      processed: nextProcessed,
      segments: previous.segments.map((segment) => ({ ...segment })),
    };
  }

  const segments: SourceMapSegment[] = [];
  let processedCursor = 0;
  let inputCursor = 0;

  const pushUnchanged = (inputStart: number, inputEnd: number) => {
    if (inputEnd <= inputStart) return;

    for (const segment of previous.segments) {
      const clipped = clipSegment(segment, inputStart, inputEnd);
      if (!clipped) continue;
      const length = clipped.processedEnd - clipped.processedStart;
      segments.push({
        processedStart: processedCursor,
        processedEnd: processedCursor + length,
        originalStart: clipped.originalStart,
        originalEnd: clipped.originalEnd,
        transformed: clipped.transformed,
      });
      processedCursor += length;
    }
  };

  for (const replacement of replacements) {
    pushUnchanged(inputCursor, replacement.inputStart);
    const original = mapProcessedRangeToOriginal(
      previous,
      replacement.inputStart,
      replacement.inputEnd
    );
    const replacementLength = replacement.outputEnd - replacement.outputStart;
    segments.push({
      processedStart: processedCursor,
      processedEnd: processedCursor + replacementLength,
      originalStart: original.start,
      originalEnd: original.end,
      transformed: true,
    });
    processedCursor += replacementLength;
    inputCursor = replacement.inputEnd;
  }

  pushUnchanged(inputCursor, previous.processed.length);

  return {
    original: previous.original,
    processed: nextProcessed,
    segments: mergeAdjacentSegments(segments),
  };
}

function mergeAdjacentSegments(segments: SourceMapSegment[]): SourceMapSegment[] {
  if (segments.length === 0) return segments;
  const merged: SourceMapSegment[] = [{ ...segments[0] }];

  for (let i = 1; i < segments.length; i += 1) {
    const current = segments[i];
    const last = merged[merged.length - 1];
    const contiguousProcessed = last.processedEnd === current.processedStart;
    const contiguousOriginal = last.originalEnd === current.originalStart;
    if (!last.transformed && !current.transformed && contiguousProcessed && contiguousOriginal) {
      last.processedEnd = current.processedEnd;
      last.originalEnd = current.originalEnd;
    } else {
      merged.push({ ...current });
    }
  }

  return merged;
}

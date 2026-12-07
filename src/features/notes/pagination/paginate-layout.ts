export interface PageGeometry {
  pageHeight: number;
  pageGap: number;
  topInset: number;
  bottomInset: number;
}

export interface BlockMeasurement {
  top: number;
  height: number;
  isPageBreak?: boolean;
}

export interface PaginationStep {
  pageIndex: number;
  pushPx: number;
}

/**
 * Computes vertical page boundaries for a given 0-based page index.
 */
export function getPageBounds(pageIndex: number, geom: PageGeometry): {
  contentTop: number;
  contentBottom: number;
  usableHeight: number;
} {
  const stride = geom.pageHeight + geom.pageGap;
  const sheetTop = pageIndex * stride;
  const contentTop = sheetTop + geom.topInset;
  const contentBottom = sheetTop + geom.pageHeight - geom.bottomInset;
  return {
    contentTop,
    contentBottom,
    usableHeight: Math.max(120, contentBottom - contentTop),
  };
}

/**
 * Pure calculation for where a single block should sit on pages given its
 * current unscaled top offset and height.
 */
export function computeBlockPagination(
  currentPage: number,
  block: BlockMeasurement,
  geom: PageGeometry
): { nextPage: number; pushPx: number; breakAfterPushPx: number } {
  if (block.isPageBreak) {
    const nextPage = currentPage + 1;
    const nextBounds = getPageBounds(nextPage, geom);
    const blockBottom = block.top + block.height;
    return {
      nextPage,
      pushPx: 0,
      breakAfterPushPx: Math.max(0, nextBounds.contentTop - blockBottom),
    };
  }

  let page = currentPage;
  let bounds = getPageBounds(page, geom);
  let pushPx = 0;

  const blockBottom = block.top + block.height;
  const startsPastPage = block.top > bounds.contentBottom;
  const overflowsCurrentPage =
    blockBottom > bounds.contentBottom &&
    block.top > bounds.contentTop + 1 &&
    block.height <= bounds.usableHeight;

  if (startsPastPage || overflowsCurrentPage) {
    page += 1;
    bounds = getPageBounds(page, geom);
    pushPx = Math.max(0, bounds.contentTop - block.top);
  }

  // If a single block is taller than a whole page, advance currentPage to where it ends.
  const effectiveBottom = block.top + pushPx + block.height;
  while (effectiveBottom > getPageBounds(page, geom).contentBottom + 1) {
    page += 1;
  }

  return { nextPage: page, pushPx, breakAfterPushPx: 0 };
}

const PAGINATED_ATTR = 'data-paginated-margin';
const NATURAL_MT_ATTR = 'data-natural-mt';
const NATURAL_PB_ATTR = 'data-natural-pb';

/**
 * Clears any temporary pagination margins previously applied in Page Mode.
 */
export function clearPaginationMargins(root: HTMLElement): void {
  const adjusted = root.querySelectorAll<HTMLElement>(`[${PAGINATED_ATTR}]`);
  for (const el of adjusted) {
    if (el.hasAttribute(NATURAL_MT_ATTR)) {
      el.style.marginTop = el.getAttribute(NATURAL_MT_ATTR) ?? '';
      el.removeAttribute(NATURAL_MT_ATTR);
    }
    if (el.hasAttribute(NATURAL_PB_ATTR)) {
      el.style.paddingBottom = el.getAttribute(NATURAL_PB_ATTR) ?? '';
      el.removeAttribute(NATURAL_PB_ATTR);
    }
    el.removeAttribute(PAGINATED_ATTR);
  }
}

function applyExactPushTop(
  el: HTMLElement,
  extraPx: number,
  targetTop: number,
  measureTop: (node: HTMLElement) => number
): void {
  if (extraPx <= 0.5) return;
  if (!el.hasAttribute(NATURAL_MT_ATTR)) {
    el.setAttribute(NATURAL_MT_ATTR, el.style.marginTop || '');
    el.setAttribute(PAGINATED_ATTR, '1');
  }
  const computedMt = parseFloat(window.getComputedStyle(el).marginTop) || 0;
  let nextMt = Math.round(computedMt + extraPx);
  el.style.marginTop = `${nextMt}px`;

  // Compensate for CSS vertical margin collapse with the preceding sibling's marginBottom.
  const actualTop = measureTop(el);
  const drift = targetTop - actualTop;
  if (Math.abs(drift) > 0.5) {
    nextMt = Math.max(0, Math.round(nextMt + drift));
    el.style.marginTop = `${nextMt}px`;
  }
}

function applyExactBreakSpacer(el: HTMLElement, extraPx: number): void {
  if (extraPx <= 0.5) return;
  if (!el.hasAttribute(NATURAL_PB_ATTR)) {
    el.setAttribute(NATURAL_PB_ATTR, el.style.paddingBottom || '');
    el.setAttribute(PAGINATED_ATTR, '1');
  }
  const computedPb = parseFloat(window.getComputedStyle(el).paddingBottom) || 0;
  el.style.paddingBottom = `${Math.round(computedPb + extraPx)}px`;
}

/**
 * Walks top-level ProseMirror blocks (and list items when a list spans pages)
 * and inserts visual margin spacers so text never overlaps page gaps, headers,
 * or footers. Returns the exact number of pages required.
 */
export function paginateProseMirrorDom(
  contentContainer: HTMLElement,
  geom: PageGeometry,
  zoom: number
): number {
  const prose = contentContainer.querySelector<HTMLElement>('.ProseMirror');
  if (!prose) return 1;

  clearPaginationMargins(prose);

  const safeZoom = zoom > 0 ? zoom : 1;
  const containerTop = contentContainer.getBoundingClientRect().top;
  const measureEl = (el: HTMLElement): { top: number; height: number } => {
    const rect = el.getBoundingClientRect();
    return {
      top: (rect.top - containerTop) / safeZoom,
      height: rect.height / safeZoom,
    };
  };
  const measureTop = (el: HTMLElement): number =>
    (el.getBoundingClientRect().top - containerTop) / safeZoom;

  let currentPage = 0;
  const topBlocks = Array.from(prose.children) as HTMLElement[];

  for (const block of topBlocks) {
    const isPageBreak = block.getAttribute('data-page-break') === 'true';
    const box = measureEl(block);
    const bounds = getPageBounds(currentPage, geom);

    if (isPageBreak) {
      const nextPage = currentPage + 1;
      const nextBounds = getPageBounds(nextPage, geom);
      const breakBottom = box.top + box.height;
      const gap = Math.max(0, nextBounds.contentTop - breakBottom);
      applyExactBreakSpacer(block, gap);
      currentPage = nextPage;
      continue;
    }

    // Paginate individual list items when a list spans across a page boundary.
    const isList = block.tagName === 'UL' || block.tagName === 'OL';
    if (isList && box.top + box.height > bounds.contentBottom && box.height > bounds.usableHeight * 0.4) {
      const items = Array.from(block.children) as HTMLElement[];
      for (const item of items) {
        const itemBox = measureEl(item);
        const step = computeBlockPagination(
          currentPage,
          { top: itemBox.top, height: itemBox.height },
          geom
        );
        if (step.pushPx > 0) {
          applyExactPushTop(
            item,
            step.pushPx,
            getPageBounds(step.nextPage, geom).contentTop,
            measureTop
          );
        }
        currentPage = step.nextPage;
      }
      continue;
    }

    const step = computeBlockPagination(
      currentPage,
      { top: box.top, height: box.height },
      geom
    );
    if (step.pushPx > 0) {
      applyExactPushTop(
        block,
        step.pushPx,
        getPageBounds(step.nextPage, geom).contentTop,
        measureTop
      );
    }
    currentPage = step.nextPage;
  }

  return Math.max(1, currentPage + 1);
}

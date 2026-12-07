import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeBlockPagination,
  getPageBounds,
  type PageGeometry,
} from '../../src/features/notes/pagination/paginate-layout';

const A4_GEOM: PageGeometry = {
  pageHeight: 1123,
  pageGap: 24,
  topInset: 100,
  bottomInset: 100,
};

test('getPageBounds computes content top, bottom, and usable height across pages', () => {
  const p0 = getPageBounds(0, A4_GEOM);
  assert.equal(p0.contentTop, 100);
  assert.equal(p0.contentBottom, 1023);
  assert.equal(p0.usableHeight, 923);

  const p1 = getPageBounds(1, A4_GEOM);
  assert.equal(p1.contentTop, 1123 + 24 + 100);
  assert.equal(p1.contentBottom, 1123 + 24 + 1123 - 100);
});

test('computeBlockPagination pushes overflowing blocks cleanly onto the next page', () => {
  const fits = computeBlockPagination(0, { top: 200, height: 80 }, A4_GEOM);
  assert.equal(fits.nextPage, 0);
  assert.equal(fits.pushPx, 0);

  // Block starts at 960 and ends at 1060 (> 1023 bottomInset boundary) -> pushed to page 1 contentTop (1247)
  const overflow = computeBlockPagination(0, { top: 960, height: 100 }, A4_GEOM);
  assert.equal(overflow.nextPage, 1);
  assert.equal(overflow.pushPx, 1247 - 960);

  // Manual page break advances to next page and computes spacer to next page contentTop
  const manualBreak = computeBlockPagination(
    0,
    { top: 400, height: 30, isPageBreak: true },
    A4_GEOM
  );
  assert.equal(manualBreak.nextPage, 1);
  assert.equal(manualBreak.breakAfterPushPx, 1247 - 430);
});

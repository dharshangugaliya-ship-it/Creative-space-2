import assert from 'node:assert/strict';
import test from 'node:test';
import { useAppStore } from '../../src/stores/useAppStore';

test('Split screen store actions manage layout, ratio clamping, pane swapping, and maximizing', () => {
  useAppStore.setState({
    route: 'dashboard',
    activeBoardId: 'board_1',
    activeNoteId: 'note_1',
    boards: [
      {
        id: 'board_1',
        name: 'Board One',
        description: '',
        documentVersion: 1,
        objectCount: 0,
        revision: 1,
        createdAt: 1,
        updatedAt: 1,
      },
      {
        id: 'board_2',
        name: 'Board Two',
        description: '',
        documentVersion: 1,
        objectCount: 0,
        revision: 1,
        createdAt: 2,
        updatedAt: 2,
      },
    ],
    notes: [
      {
        id: 'note_1',
        title: 'Note One',
        notebookId: null,
        layoutMode: 'continuous',
        wordCount: 10,
        revision: 1,
        createdAt: 1,
        updatedAt: 1,
      },
      {
        id: 'note_2',
        title: 'Note Two',
        notebookId: null,
        layoutMode: 'page',
        wordCount: 20,
        revision: 1,
        createdAt: 2,
        updatedAt: 2,
      },
    ],
  });

  const store = useAppStore.getState();
  store.openSplitView({
    primary: { kind: 'whiteboard', docId: 'board_1' },
    secondary: { kind: 'notes', docId: 'note_1' },
    focusedPane: 'primary',
  });

  let state = useAppStore.getState();
  assert.equal(state.route, 'split');
  assert.equal(state.split.primary.kind, 'whiteboard');
  assert.equal(state.split.primary.docId, 'board_1');
  assert.equal(state.split.secondary.kind, 'notes');
  assert.equal(state.split.secondary.docId, 'note_1');

  // Ratio clamping [0.2, 0.8]
  store.setSplitRatio(0.05);
  assert.equal(useAppStore.getState().split.ratio, 0.2);
  store.setSplitRatio(0.95);
  assert.equal(useAppStore.getState().split.ratio, 0.8);
  store.setSplitRatio(0.65);
  assert.equal(useAppStore.getState().split.ratio, 0.65);

  // Orientation toggle
  store.setSplitOrientation('vertical');
  assert.equal(useAppStore.getState().split.orientation, 'vertical');

  // Swap panes preserves focus on the swapped side
  store.setFocusedPane('primary');
  store.swapSplitPanes();
  state = useAppStore.getState();
  assert.equal(state.split.focusedPane, 'secondary');
  assert.equal(state.split.primary.kind, 'notes');
  assert.equal(state.split.primary.docId, 'note_1');
  assert.equal(state.split.secondary.kind, 'whiteboard');
  assert.equal(state.split.secondary.docId, 'board_1');

  // Switch primary pane to another note
  store.setSplitPaneConfig('primary', { docId: 'note_2' });
  state = useAppStore.getState();
  assert.equal(state.split.primary.docId, 'note_2');
  assert.equal(state.split.focusedPane, 'primary');

  // Maximize primary pane exits split mode to Notes with note_2 active
  store.maximizeSplitPane('primary');
  state = useAppStore.getState();
  assert.equal(state.route, 'notes');
  assert.equal(state.activeNoteId, 'note_2');
});

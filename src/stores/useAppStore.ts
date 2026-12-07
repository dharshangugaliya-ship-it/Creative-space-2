import { create } from 'zustand';
import type {
  AppSettings,
  BoardSummary,
  NotebookRecord,
  NoteSummary,
  RecoveryCheckpoint,
  ThemeMode,
  WhiteboardObject,
} from '../shared/types';
import { workspaceApi } from '../services/api';
import { getThemeBarColor } from '../utils/pwa';

export type ActiveRoute = 'dashboard' | 'whiteboard' | 'notes' | 'settings' | 'split';
export type SplitOrientation = 'horizontal' | 'vertical';
export type SplitPaneId = 'primary' | 'secondary';
export type SplitPaneKind = 'whiteboard' | 'notes';

export interface SplitPaneConfig {
  kind: SplitPaneKind;
  docId: string | null;
}

export interface SplitViewState {
  orientation: SplitOrientation;
  ratio: number;
  focusedPane: SplitPaneId;
  primary: SplitPaneConfig;
  secondary: SplitPaneConfig;
}

export interface PendingDrawingTransfer {
  targetNoteId: string;
  background: string;
  objects: WhiteboardObject[];
  width: number;
  height: number;
  nonce: number;
}

const SPLIT_PREFS_STORAGE_KEY = 'creative-space:split-prefs';

function clampSplitRatio(ratio: number): number {
  if (!Number.isFinite(ratio)) return 0.5;
  return Math.min(0.8, Math.max(0.2, ratio));
}

function loadSplitPrefs(): { orientation: SplitOrientation; ratio: number } {
  try {
    if (typeof window === 'undefined') return { orientation: 'horizontal', ratio: 0.5 };
    const raw = window.localStorage.getItem(SPLIT_PREFS_STORAGE_KEY);
    if (!raw) return { orientation: 'horizontal', ratio: 0.5 };
    const parsed = JSON.parse(raw) as { orientation?: unknown; ratio?: unknown };
    const orientation: SplitOrientation =
      parsed.orientation === 'vertical' ? 'vertical' : 'horizontal';
    const ratio = typeof parsed.ratio === 'number' ? clampSplitRatio(parsed.ratio) : 0.5;
    return { orientation, ratio };
  } catch {
    return { orientation: 'horizontal', ratio: 0.5 };
  }
}

function saveSplitPrefs(orientation: SplitOrientation, ratio: number): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(
      SPLIT_PREFS_STORAGE_KEY,
      JSON.stringify({ orientation, ratio: clampSplitRatio(ratio) })
    );
  } catch {
    // ignore storage errors
  }
}

interface AppState {
  route: ActiveRoute;
  activeBoardId: string | null;
  activeNoteId: string | null;
  split: SplitViewState;
  pendingDrawingTransfer: PendingDrawingTransfer | null;
  boards: BoardSummary[];
  notes: NoteSummary[];
  notebooks: NotebookRecord[];
  checkpoints: RecoveryCheckpoint[];
  settings: AppSettings;
  loading: boolean;
  error: string | null;
  toast: { message: string; type: 'info' | 'success' | 'error' } | null;

  initialize: () => Promise<void>;
  refreshLists: () => Promise<void>;
  navigate: (route: ActiveRoute, id?: string) => void;
  openSplitView: (options?: {
    orientation?: SplitOrientation;
    primary?: Partial<SplitPaneConfig>;
    secondary?: Partial<SplitPaneConfig>;
    focusedPane?: SplitPaneId;
  }) => void;
  setSplitOrientation: (orientation: SplitOrientation) => void;
  setSplitRatio: (ratio: number) => void;
  setFocusedPane: (pane: SplitPaneId) => void;
  setSplitPaneConfig: (pane: SplitPaneId, config: Partial<SplitPaneConfig>) => void;
  swapSplitPanes: () => void;
  maximizeSplitPane: (pane: SplitPaneId) => void;
  createBoardForPane: (pane: SplitPaneId, name?: string) => Promise<string>;
  createNoteForPane: (
    pane: SplitPaneId,
    title?: string,
    notebookId?: string | null
  ) => Promise<string>;
  sendWhiteboardToNote: (payload: Omit<PendingDrawingTransfer, 'nonce'>) => void;
  clearPendingDrawingTransfer: () => void;
  setTheme: (theme: ThemeMode) => Promise<void>;
  updateSettings: (next: AppSettings) => Promise<void>;
  openBoard: (id: string) => void;
  createAndOpenBoard: (name?: string) => Promise<string>;
  deleteBoard: (id: string) => Promise<void>;
  openNote: (id: string) => void;
  createAndOpenNote: (title?: string, notebookId?: string | null) => Promise<string>;
  deleteNote: (id: string) => Promise<void>;
  createNotebook: (name: string) => Promise<void>;
  restoreCheckpoint: (id: string) => Promise<void>;
  discardCheckpoint: (id: string) => Promise<void>;
  showToast: (message: string, type?: 'info' | 'success' | 'error') => void;
  clearToast: () => void;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  autosaveDebounceMs: 650,
  autosaveMaxIntervalMs: 3000,
  defaultGridType: 'dots',
  defaultNoteLayout: 'continuous',
  defaultPageSize: 'A4',
  defaultLineSpacing: 1.6,
  backupRetentionCount: 15,
};

export function applyThemeToDom(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isAmethyst = theme === 'amethyst';
  const isTiramisu = theme === 'tiramisu';
  const isAurora = theme === 'aurora';
  const isBlush = theme === 'blush';
  const isLinen = theme === 'linen';
  const isLavender = theme === 'lavender';
  const isVelvet = theme === 'velvet';
  const isBotanical = theme === 'botanical';
  const shouldBeDark =
    !isAmethyst &&
    !isTiramisu &&
    !isAurora &&
    !isBlush &&
    !isLinen &&
    !isLavender &&
    !isVelvet &&
    !isBotanical &&
    (theme === 'dark' || (theme === 'system' && prefersDark));
  root.classList.toggle('dark', shouldBeDark);
  root.classList.toggle('amethyst', isAmethyst);
  root.classList.toggle('tiramisu', isTiramisu);
  root.classList.toggle('aurora', isAurora);
  root.classList.toggle('blush', isBlush);
  root.classList.toggle('linen', isLinen);
  root.classList.toggle('lavender', isLavender);
  root.classList.toggle('velvet', isVelvet);
  root.classList.toggle('botanical', isBotanical);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', getThemeBarColor(theme, prefersDark));
  }
}

export const useAppStore = create<AppState>((set, get) => {
  const initialSplitPrefs = loadSplitPrefs();
  return {
  route: 'dashboard',
  activeBoardId: null,
  activeNoteId: null,
  split: {
    orientation: initialSplitPrefs.orientation,
    ratio: initialSplitPrefs.ratio,
    focusedPane: 'primary',
    primary: { kind: 'whiteboard', docId: null },
    secondary: { kind: 'notes', docId: null },
  },
  pendingDrawingTransfer: null,
  boards: [],
  notes: [],
  notebooks: [],
  checkpoints: [],
  settings: DEFAULT_SETTINGS,
  loading: true,
  error: null,
  toast: null,

  initialize: async () => {
    set({ loading: true, error: null });
    try {
      const [settings, boards, notes, notebooks, checkpoints] = await Promise.all([
        workspaceApi.getSettings(),
        workspaceApi.listBoards(),
        workspaceApi.listNotes(),
        workspaceApi.listNotebooks(),
        workspaceApi.listCheckpoints(),
      ]);
      applyThemeToDom(settings.theme);

      // Support ?autostart=whiteboard or ?autostart=notes or ?autostart=split for quick navigation
      const params =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
      const autostart = params?.get('autostart');
      let initialRoute: ActiveRoute = 'dashboard';
      let activeBoardId = boards[0]?.id ?? null;
      let activeNoteId = notes[0]?.id ?? null;
      if (autostart === 'whiteboard' && activeBoardId) initialRoute = 'whiteboard';
      if (autostart === 'notes' && activeNoteId) initialRoute = 'notes';
      if (autostart === 'split') initialRoute = 'split';

      const prevSplit = get().split;
      set({
        settings,
        boards,
        notes,
        notebooks,
        checkpoints,
        activeBoardId,
        activeNoteId,
        split: {
          ...prevSplit,
          primary: {
            ...prevSplit.primary,
            docId:
              prevSplit.primary.docId ??
              (prevSplit.primary.kind === 'whiteboard' ? activeBoardId : activeNoteId),
          },
          secondary: {
            ...prevSplit.secondary,
            docId:
              prevSplit.secondary.docId ??
              (prevSplit.secondary.kind === 'notes' ? activeNoteId : activeBoardId),
          },
        },
        route: initialRoute,
        loading: false,
      });
    } catch (err) {
      set({ loading: false, error: (err as Error).message });
    }
  },

  refreshLists: async () => {
    try {
      const [boards, notes, notebooks, checkpoints] = await Promise.all([
        workspaceApi.listBoards(),
        workspaceApi.listNotes(),
        workspaceApi.listNotebooks(),
        workspaceApi.listCheckpoints(),
      ]);
      set({ boards, notes, notebooks, checkpoints });
    } catch {
      // ignore transient refresh failure
    }
  },

  navigate: (route, id) => {
    if (route === 'whiteboard') {
      const boardId = id || get().activeBoardId || get().boards[0]?.id || null;
      set({ route, activeBoardId: boardId });
      return;
    }
    if (route === 'notes') {
      const noteId = id || get().activeNoteId || get().notes[0]?.id || null;
      set({ route, activeNoteId: noteId });
      return;
    }
    if (route === 'split') {
      get().openSplitView();
      return;
    }
    set({ route });
  },

  openSplitView: (options) => {
    const state = get();
    const resolveDoc = (kind: SplitPaneKind, requested?: string | null, fallback?: string | null) => {
      if (requested !== undefined) return requested;
      if (fallback) return fallback;
      return kind === 'whiteboard'
        ? state.activeBoardId || state.boards[0]?.id || null
        : state.activeNoteId || state.notes[0]?.id || null;
    };

    const nextPrimaryKind = options?.primary?.kind ?? state.split.primary.kind;
    const nextSecondaryKind = options?.secondary?.kind ?? state.split.secondary.kind;

    const nextPrimary: SplitPaneConfig = {
      kind: nextPrimaryKind,
      docId: resolveDoc(
        nextPrimaryKind,
        options?.primary?.docId,
        nextPrimaryKind === state.split.primary.kind ? state.split.primary.docId : null
      ),
    };
    const nextSecondary: SplitPaneConfig = {
      kind: nextSecondaryKind,
      docId: resolveDoc(
        nextSecondaryKind,
        options?.secondary?.docId,
        nextSecondaryKind === state.split.secondary.kind ? state.split.secondary.docId : null
      ),
    };
    const orientation = options?.orientation ?? state.split.orientation;
    saveSplitPrefs(orientation, state.split.ratio);

    set({
      route: 'split',
      split: {
        ...state.split,
        orientation,
        focusedPane: options?.focusedPane ?? state.split.focusedPane,
        primary: nextPrimary,
        secondary: nextSecondary,
      },
    });
  },

  setSplitOrientation: (orientation) => {
    const prev = get().split;
    saveSplitPrefs(orientation, prev.ratio);
    set({ split: { ...prev, orientation } });
  },

  setSplitRatio: (ratio) => {
    const clamped = clampSplitRatio(ratio);
    const prev = get().split;
    saveSplitPrefs(prev.orientation, clamped);
    set({ split: { ...prev, ratio: clamped } });
  },

  setFocusedPane: (pane) => {
    const prev = get().split;
    if (prev.focusedPane === pane) return;
    set({ split: { ...prev, focusedPane: pane } });
  },

  setSplitPaneConfig: (pane, config) => {
    const state = get();
    const current = state.split[pane];
    const nextKind = config.kind ?? current.kind;
    let nextDocId = config.docId !== undefined ? config.docId : current.docId;
    if (config.kind && config.kind !== current.kind && config.docId === undefined) {
      nextDocId =
        nextKind === 'whiteboard'
          ? state.activeBoardId || state.boards[0]?.id || null
          : state.activeNoteId || state.notes[0]?.id || null;
    }

    set({
      activeBoardId: nextKind === 'whiteboard' && nextDocId ? nextDocId : state.activeBoardId,
      activeNoteId: nextKind === 'notes' && nextDocId ? nextDocId : state.activeNoteId,
      split: {
        ...state.split,
        focusedPane: pane,
        [pane]: { kind: nextKind, docId: nextDocId },
      },
    });
  },

  swapSplitPanes: () => {
    const prev = get().split;
    set({
      split: {
        ...prev,
        focusedPane: prev.focusedPane === 'primary' ? 'secondary' : 'primary',
        primary: prev.secondary,
        secondary: prev.primary,
      },
    });
  },

  maximizeSplitPane: (pane) => {
    const state = get();
    const target = state.split[pane];
    if (target.kind === 'whiteboard') {
      set({
        route: 'whiteboard',
        activeBoardId: target.docId || state.activeBoardId || state.boards[0]?.id || null,
      });
    } else {
      set({
        route: 'notes',
        activeNoteId: target.docId || state.activeNoteId || state.notes[0]?.id || null,
      });
    }
  },

  createBoardForPane: async (pane, name) => {
    const created = await workspaceApi.createBoard(name || 'Untitled Board');
    await get().refreshLists();
    const prev = get().split;
    set({
      activeBoardId: created.id,
      split: {
        ...prev,
        focusedPane: pane,
        [pane]: { kind: 'whiteboard', docId: created.id },
      },
    });
    return created.id;
  },

  createNoteForPane: async (pane, title, notebookId = null) => {
    const created = await workspaceApi.createNote(title || 'Untitled Note', notebookId);
    await get().refreshLists();
    const prev = get().split;
    set({
      activeNoteId: created.id,
      split: {
        ...prev,
        focusedPane: pane,
        [pane]: { kind: 'notes', docId: created.id },
      },
    });
    return created.id;
  },

  sendWhiteboardToNote: (payload) => {
    set({
      pendingDrawingTransfer: {
        ...payload,
        nonce: Date.now() + Math.random(),
      },
    });
  },

  clearPendingDrawingTransfer: () => set({ pendingDrawingTransfer: null }),

  setTheme: async (theme) => {
    const next = { ...get().settings, theme };
    applyThemeToDom(theme);
    set({ settings: next });
    try {
      await workspaceApi.saveSettings(next);
    } catch (err) {
      get().showToast(`Could not save theme preference: ${(err as Error).message}`, 'error');
    }
  },

  updateSettings: async (next) => {
    applyThemeToDom(next.theme);
    set({ settings: next });
    const saved = await workspaceApi.saveSettings(next);
    set({ settings: saved });
    get().showToast('Settings saved', 'success');
  },

  openBoard: (id) => {
    set({ route: 'whiteboard', activeBoardId: id });
  },

  createAndOpenBoard: async (name) => {
    const created = await workspaceApi.createBoard(name || 'Untitled Board');
    await get().refreshLists();
    set({ route: 'whiteboard', activeBoardId: created.id });
    return created.id;
  },

  deleteBoard: async (id) => {
    await workspaceApi.deleteBoard(id);
    const boards = await workspaceApi.listBoards();
    const fallbackBoardId = boards[0]?.id ?? null;
    const activeBoardId = get().activeBoardId === id ? fallbackBoardId : get().activeBoardId;
    const prevSplit = get().split;
    set({
      boards,
      activeBoardId,
      split: {
        ...prevSplit,
        primary:
          prevSplit.primary.kind === 'whiteboard' && prevSplit.primary.docId === id
            ? { ...prevSplit.primary, docId: fallbackBoardId }
            : prevSplit.primary,
        secondary:
          prevSplit.secondary.kind === 'whiteboard' && prevSplit.secondary.docId === id
            ? { ...prevSplit.secondary, docId: fallbackBoardId }
            : prevSplit.secondary,
      },
    });
    get().showToast('Board deleted', 'info');
  },

  openNote: (id) => {
    set({ route: 'notes', activeNoteId: id });
  },

  createAndOpenNote: async (title, notebookId = null) => {
    const created = await workspaceApi.createNote(title || 'Untitled Note', notebookId);
    await get().refreshLists();
    set({ route: 'notes', activeNoteId: created.id });
    return created.id;
  },

  deleteNote: async (id) => {
    await workspaceApi.deleteNote(id);
    const notes = await workspaceApi.listNotes();
    const fallbackNoteId = notes[0]?.id ?? null;
    const activeNoteId = get().activeNoteId === id ? fallbackNoteId : get().activeNoteId;
    const prevSplit = get().split;
    set({
      notes,
      activeNoteId,
      split: {
        ...prevSplit,
        primary:
          prevSplit.primary.kind === 'notes' && prevSplit.primary.docId === id
            ? { ...prevSplit.primary, docId: fallbackNoteId }
            : prevSplit.primary,
        secondary:
          prevSplit.secondary.kind === 'notes' && prevSplit.secondary.docId === id
            ? { ...prevSplit.secondary, docId: fallbackNoteId }
            : prevSplit.secondary,
      },
    });
    get().showToast('Note deleted', 'info');
  },

  createNotebook: async (name) => {
    await workspaceApi.createNotebook(name);
    const notebooks = await workspaceApi.listNotebooks();
    set({ notebooks });
    get().showToast(`Created notebook "${name}"`, 'success');
  },

  restoreCheckpoint: async (id) => {
    await workspaceApi.restoreCheckpoint(id);
    await get().refreshLists();
    get().showToast('Document restored from recovery checkpoint', 'success');
  },

  discardCheckpoint: async (id) => {
    await workspaceApi.discardCheckpoint(id);
    await get().refreshLists();
  },

  showToast: (message, type = 'info') => {
    set({ toast: { message, type } });
    setTimeout(() => {
      if (get().toast?.message === message) {
        set({ toast: null });
      }
    }, 3400);
  },

  clearToast: () => set({ toast: null }),
  };
});

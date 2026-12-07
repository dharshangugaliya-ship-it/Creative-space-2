import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Columns2,
  FileText,
  Maximize2,
  PenTool,
  Plus,
  Rows2,
  X,
} from 'lucide-react';
import {
  useAppStore,
  type SplitPaneConfig,
  type SplitPaneId,
  type SplitPaneKind,
} from '../../stores/useAppStore';
import { NotesWorkspace } from '../notes/NotesWorkspace';
import { WhiteboardWorkspace } from '../whiteboard/WhiteboardWorkspace';

const RATIO_PRESETS: Array<{ label: string; value: number }> = [
  { label: '35 / 65', value: 0.35 },
  { label: '50 / 50', value: 0.5 },
  { label: '65 / 35', value: 0.65 },
];

interface SplitPaneHeaderProps {
  paneId: SplitPaneId;
  config: SplitPaneConfig;
  otherConfig: SplitPaneConfig;
  isFocused: boolean;
  onFocus: () => void;
  onChangeKind: (kind: SplitPaneKind) => void;
  onChangeDocId: (id: string) => void;
  onCreateDoc: () => void;
  onMaximize: () => void;
  onClosePane: () => void;
}

const SplitPaneHeader: React.FC<SplitPaneHeaderProps> = ({
  paneId,
  config,
  otherConfig,
  isFocused,
  onFocus,
  onChangeKind,
  onChangeDocId,
  onCreateDoc,
  onMaximize,
  onClosePane,
}) => {
  const { boards, notes } = useAppStore();
  const isDuplicateDoc =
    Boolean(config.docId) &&
    config.kind === otherConfig.kind &&
    config.docId === otherConfig.docId;

  const docs = config.kind === 'whiteboard' ? boards : notes;

  return (
    <div
      onMouseDown={onFocus}
      className={`h-10 px-2.5 border-b flex items-center justify-between gap-2 shrink-0 transition-colors ${
        isFocused
          ? 'border-blue-500/40 bg-slate-50 dark:bg-slate-900 amethyst:border-amethyst-bright/45 amethyst:bg-amethyst-raised/70 tiramisu:border-tiramisu-coffee/35 tiramisu:bg-tiramisu-mascarpone/70 aurora:border-aurora-glow/40 aurora:bg-aurora-pine/70 blush:border-blush-accent/40 blush:bg-blush-soft/70 linen:border-linen-ink/35 linen:bg-linen-sand/70 lavender:border-lavender-plum/40 lavender:bg-lavender-soft/70 velvet:border-velvet-copper/45 velvet:bg-velvet-raised/70 botanical:border-botanical-forest/40 botanical:bg-botanical-seafoam/65'
          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 amethyst:border-amethyst-soft/20 amethyst:bg-amethyst-surface tiramisu:border-tiramisu-border tiramisu:bg-tiramisu-cream aurora:border-aurora-teal aurora:bg-aurora-fjord blush:border-blush-rose blush:bg-white linen:border-linen-taupe/55 linen:bg-linen-cream lavender:border-lavender-petal lavender:bg-lavender-surface velvet:border-velvet-raised velvet:bg-velvet-forest botanical:border-botanical-sage botanical:bg-white'
      }`}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        <span
          title={isFocused ? 'Active pane (keyboard shortcuts active)' : 'Click pane to focus'}
          className={`w-2 h-2 rounded-full shrink-0 transition-colors ${
            isFocused
              ? 'bg-blue-600 dark:bg-blue-400 amethyst:bg-amethyst-bright tiramisu:bg-tiramisu-coffee aurora:bg-aurora-glow blush:bg-blush-accent linen:bg-linen-ink lavender:bg-lavender-plum velvet:bg-velvet-copper botanical:bg-botanical-forest'
              : 'bg-slate-300 dark:bg-slate-700'
          }`}
        />

        {/* Kind switcher */}
        <div
          role="group"
          aria-label={`${paneId} pane workspace type`}
          className="flex items-center p-0.5 rounded-md border border-slate-200 dark:border-slate-700 amethyst:border-amethyst-soft/25 tiramisu:border-tiramisu-border aurora:border-aurora-jade/45 blush:border-blush-rose linen:border-linen-taupe/60 lavender:border-lavender-petal velvet:border-velvet-mustard/40 botanical:border-botanical-sage bg-white dark:bg-slate-900 amethyst:bg-amethyst-void tiramisu:bg-tiramisu-cream aurora:bg-aurora-abyss blush:bg-white linen:bg-linen-cream lavender:bg-lavender-mist velvet:bg-velvet-deep botanical:bg-botanical-mist shrink-0"
        >
          <button
            type="button"
            onClick={() => onChangeKind('whiteboard')}
            aria-pressed={config.kind === 'whiteboard'}
            title="Show Whiteboard in this pane"
            className={`flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer transition-colors ${
              config.kind === 'whiteboard'
                ? 'bg-blue-600 text-white amethyst:bg-amethyst-bright tiramisu:bg-tiramisu-coffee tiramisu:text-tiramisu-cream aurora:bg-aurora-glow aurora:text-aurora-abyss blush:bg-blush-accent linen:bg-linen-ink linen:text-linen-cream lavender:bg-lavender-plum velvet:bg-velvet-copper velvet:text-velvet-deep botanical:bg-botanical-forest'
                : 'text-slate-600 dark:text-slate-400 amethyst:text-amethyst-muted tiramisu:text-tiramisu-muted aurora:text-aurora-muted blush:text-blush-muted linen:text-linen-slate lavender:text-lavender-muted velvet:text-velvet-mustard botanical:text-botanical-muted hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <PenTool className="w-3 h-3" />
            <span className="hidden sm:inline">Board</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeKind('notes')}
            aria-pressed={config.kind === 'notes'}
            title="Show Notes in this pane"
            className={`flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer transition-colors ${
              config.kind === 'notes'
                ? 'bg-teal-600 text-white amethyst:bg-amethyst-bright tiramisu:bg-tiramisu-coffee tiramisu:text-tiramisu-cream aurora:bg-aurora-glow aurora:text-aurora-abyss blush:bg-blush-accent linen:bg-linen-ink linen:text-linen-cream lavender:bg-lavender-plum velvet:bg-velvet-copper velvet:text-velvet-deep botanical:bg-botanical-forest'
                : 'text-slate-600 dark:text-slate-400 amethyst:text-amethyst-muted tiramisu:text-tiramisu-muted aurora:text-aurora-muted blush:text-blush-muted linen:text-linen-slate lavender:text-lavender-muted velvet:text-velvet-mustard botanical:text-botanical-muted hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <FileText className="w-3 h-3" />
            <span className="hidden sm:inline">Notes</span>
          </button>
        </div>

        {/* Document picker */}
        <select
          aria-label={`Select ${config.kind} for ${paneId} pane`}
          value={config.docId ?? ''}
          onChange={(e) => onChangeDocId(e.target.value)}
          className="px-2 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 amethyst:border-amethyst-soft/25 tiramisu:border-tiramisu-border aurora:border-aurora-jade/45 blush:border-blush-rose linen:border-linen-taupe/60 lavender:border-lavender-petal velvet:border-velvet-mustard/40 botanical:border-botanical-sage bg-white dark:bg-slate-800 amethyst:bg-amethyst-void tiramisu:bg-tiramisu-mascarpone/60 aurora:bg-aurora-abyss blush:bg-blush-mist linen:bg-linen-sand/50 lavender:bg-lavender-mist/70 velvet:bg-velvet-deep botanical:bg-botanical-mist/60 text-slate-800 dark:text-slate-100 amethyst:text-amethyst-ink tiramisu:text-tiramisu-cocoa aurora:text-aurora-ink blush:text-blush-ink linen:text-linen-ink lavender:text-lavender-ink velvet:text-velvet-eggnog botanical:text-botanical-evergreen min-w-0 max-w-44 truncate"
        >
          {docs.length === 0 ? (
            <option value="">
              {config.kind === 'whiteboard' ? 'No boards' : 'No notes'}
            </option>
          ) : (
            docs.map((item) => {
              const label = 'name' in item ? item.name : item.title;
              return (
                <option key={item.id} value={item.id}>
                  {label}
                </option>
              );
            })
          )}
        </select>

        <button
          type="button"
          onClick={onCreateDoc}
          title={config.kind === 'whiteboard' ? 'New Board in this pane' : 'New Note in this pane'}
          aria-label={config.kind === 'whiteboard' ? 'New board in pane' : 'New note in pane'}
          className="p-1 rounded-md text-slate-600 dark:text-slate-300 amethyst:text-amethyst-muted tiramisu:text-tiramisu-muted aurora:text-aurora-muted blush:text-blush-muted linen:text-linen-slate lavender:text-lavender-muted velvet:text-velvet-mustard botanical:text-botanical-muted hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>

        {isDuplicateDoc && (
          <span
            title="This same document is open in both panes — choose a different document to avoid overwriting edits."
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-[10px] font-medium shrink-0"
          >
            <AlertTriangle className="w-3 h-3" />
            <span className="hidden lg:inline">Same doc</span>
          </span>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onMaximize}
          title="Expand this pane to full screen"
          aria-label={`Maximize ${paneId} pane`}
          className="p-1 rounded-md text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onClosePane}
          title="Close this pane"
          aria-label={`Close ${paneId} pane`}
          className="p-1 rounded-md text-slate-500 dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const SplitWorkspace: React.FC = () => {
  const {
    split,
    boards,
    notes,
    setSplitOrientation,
    setSplitRatio,
    setFocusedPane,
    setSplitPaneConfig,
    swapSplitPanes,
    maximizeSplitPane,
    createBoardForPane,
    createNoteForPane,
  } = useAppStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const isHorizontal = split.orientation === 'horizontal';

  const updateRatioFromClientPos = useCallback(
    (clientX: number, clientY: number) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (isHorizontal) {
        if (rect.width <= 0) return;
        setSplitRatio((clientX - rect.left) / rect.width);
      } else {
        if (rect.height <= 0) return;
        setSplitRatio((clientY - rect.top) / rect.height);
      }
    },
    [isHorizontal, setSplitRatio]
  );

  const handleDividerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    updateRatioFromClientPos(e.clientX, e.clientY);
  };

  const handleDividerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    updateRatioFromClientPos(e.clientX, e.clientY);
  };

  const handleDividerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if already released
    }
  };

  const handleDividerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 0.05 : 0.02;
    if (isHorizontal) {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSplitRatio(split.ratio - step);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSplitRatio(split.ratio + step);
      }
    } else {
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSplitRatio(split.ratio - step);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSplitRatio(split.ratio + step);
      }
    }
    if (e.key === 'Enter' || e.key === 'Home') {
      e.preventDefault();
      setSplitRatio(0.5);
    }
  };

  useEffect(() => {
    if (!isDragging) return;
    const onCancel = () => setIsDragging(false);
    window.addEventListener('blur', onCancel);
    return () => window.removeEventListener('blur', onCancel);
  }, [isDragging]);

  const primaryPercent = Math.round(split.ratio * 100);
  const secondaryPercent = 100 - primaryPercent;

  const renderPaneBody = (paneId: SplitPaneId, config: SplitPaneConfig, otherConfig: SplitPaneConfig) => {
    const isFocused = split.focusedPane === paneId;
    if (config.kind === 'whiteboard') {
      const targetNoteIdForSend =
        otherConfig.kind === 'notes' ? otherConfig.docId : null;
      return (
        <WhiteboardWorkspace
          boardId={config.docId}
          embeddedInSplit
          isFocused={isFocused}
          targetNoteIdForSend={targetNoteIdForSend}
          onSelectBoardId={(id) => setSplitPaneConfig(paneId, { docId: id })}
          onCreateBoard={(name) =>
            createBoardForPane(paneId, name || `Board ${boards.length + 1}`)
          }
        />
      );
    }

    return (
      <NotesWorkspace
        noteId={config.docId}
        embeddedInSplit
        isFocused={isFocused}
        onSelectNoteId={(id) => setSplitPaneConfig(paneId, { docId: id })}
        onCreateNote={(title, notebookId) =>
          createNoteForPane(paneId, title || `Note ${notes.length + 1}`, notebookId)
        }
      />
    );
  };

  return (
    <div
      data-testid="split-workspace"
      className="flex-1 flex flex-col overflow-hidden bg-slate-100 dark:bg-slate-950 amethyst:bg-amethyst-void tiramisu:bg-tiramisu-mascarpone aurora:bg-aurora-abyss blush:bg-blush-mist linen:bg-linen-canvas lavender:bg-lavender-mist velvet:bg-velvet-deep botanical:bg-botanical-mist"
    >
      {/* Split Control Strip */}
      <div className="h-9 px-3 border-b border-slate-200 dark:border-slate-800 amethyst:border-amethyst-soft/20 tiramisu:border-tiramisu-border aurora:border-aurora-teal blush:border-blush-rose linen:border-linen-taupe/55 lavender:border-lavender-petal velvet:border-velvet-raised botanical:border-botanical-sage bg-slate-50 dark:bg-slate-900/90 amethyst:bg-amethyst-surface tiramisu:bg-tiramisu-cream aurora:bg-aurora-fjord blush:bg-blush-mist linen:bg-linen-cream lavender:bg-lavender-surface velvet:bg-velvet-surface botanical:bg-botanical-mist flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 amethyst:text-amethyst-muted tiramisu:text-tiramisu-muted aurora:text-aurora-muted blush:text-blush-muted linen:text-linen-slate lavender:text-lavender-muted velvet:text-velvet-mustard botanical:text-botanical-muted">
          <span className="font-semibold text-slate-800 dark:text-slate-100 amethyst:text-amethyst-ink tiramisu:text-tiramisu-cocoa aurora:text-aurora-ink blush:text-blush-ink linen:text-linen-ink lavender:text-lavender-ink velvet:text-velvet-eggnog botanical:text-botanical-evergreen">
            Split Workspace
          </span>
          <span className="hidden sm:inline opacity-60">·</span>
          <span className="hidden sm:inline font-mono text-[11px] tabular-nums">
            {primaryPercent}% / {secondaryPercent}%
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Orientation toggle */}
          <div
            role="group"
            aria-label="Split orientation"
            className="flex items-center p-0.5 rounded-md border border-slate-200 dark:border-slate-700 amethyst:border-amethyst-soft/25 tiramisu:border-tiramisu-border aurora:border-aurora-jade/45 blush:border-blush-rose linen:border-linen-taupe/60 lavender:border-lavender-petal velvet:border-velvet-mustard/40 botanical:border-botanical-sage bg-white dark:bg-slate-950 amethyst:bg-amethyst-void tiramisu:bg-tiramisu-mascarpone/60 aurora:bg-aurora-abyss blush:bg-white linen:bg-linen-sand/40 lavender:bg-lavender-mist velvet:bg-velvet-deep botanical:bg-white"
          >
            <button
              type="button"
              onClick={() => setSplitOrientation('horizontal')}
              aria-pressed={isHorizontal}
              title="Side by side (columns)"
              className={`flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer ${
                isHorizontal
                  ? 'bg-slate-900 text-white dark:bg-blue-600 amethyst:bg-amethyst-bright tiramisu:bg-tiramisu-coffee tiramisu:text-tiramisu-cream aurora:bg-aurora-glow aurora:text-aurora-abyss blush:bg-blush-accent linen:bg-linen-ink linen:text-linen-cream lavender:bg-lavender-royal velvet:bg-velvet-copper velvet:text-velvet-deep botanical:bg-botanical-forest'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Columns2 className="w-3 h-3" />
              <span className="hidden md:inline">Side by Side</span>
            </button>
            <button
              type="button"
              onClick={() => setSplitOrientation('vertical')}
              aria-pressed={!isHorizontal}
              title="Top and bottom (rows)"
              className={`flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded cursor-pointer ${
                !isHorizontal
                  ? 'bg-slate-900 text-white dark:bg-blue-600 amethyst:bg-amethyst-bright tiramisu:bg-tiramisu-coffee tiramisu:text-tiramisu-cream aurora:bg-aurora-glow aurora:text-aurora-abyss blush:bg-blush-accent linen:bg-linen-ink linen:text-linen-cream lavender:bg-lavender-royal velvet:bg-velvet-copper velvet:text-velvet-deep botanical:bg-botanical-forest'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Rows2 className="w-3 h-3" />
              <span className="hidden md:inline">Top / Bottom</span>
            </button>
          </div>

          {/* Ratio presets */}
          <div className="hidden md:flex items-center gap-0.5 p-0.5 rounded-md border border-slate-200 dark:border-slate-700 amethyst:border-amethyst-soft/25 tiramisu:border-tiramisu-border aurora:border-aurora-jade/45 blush:border-blush-rose linen:border-linen-taupe/60 lavender:border-lavender-petal velvet:border-velvet-mustard/40 botanical:border-botanical-sage bg-white dark:bg-slate-950 amethyst:bg-amethyst-void tiramisu:bg-tiramisu-mascarpone/60 aurora:bg-aurora-abyss blush:bg-white linen:bg-linen-sand/40 lavender:bg-lavender-mist velvet:bg-velvet-deep botanical:bg-white">
            {RATIO_PRESETS.map((preset) => {
              const active = Math.abs(split.ratio - preset.value) < 0.02;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setSplitRatio(preset.value)}
                  className={`px-1.5 py-0.5 text-[10px] font-mono tabular-nums rounded cursor-pointer ${
                    active
                      ? 'bg-slate-200 dark:bg-slate-800 text-slate-900 dark:text-white amethyst:bg-amethyst-plum amethyst:text-amethyst-ink tiramisu:bg-tiramisu-gold/40 tiramisu:text-tiramisu-cocoa aurora:bg-aurora-pine aurora:text-aurora-ink blush:bg-blush-soft blush:text-blush-ink linen:bg-linen-sand linen:text-linen-ink lavender:bg-lavender-soft lavender:text-lavender-ink velvet:bg-velvet-raised velvet:text-velvet-eggnog botanical:bg-botanical-seafoam botanical:text-botanical-evergreen font-semibold'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={swapSplitPanes}
            title="Swap panes"
            aria-label="Swap split panes"
            className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 amethyst:border-amethyst-soft/25 tiramisu:border-tiramisu-border aurora:border-aurora-jade/45 blush:border-blush-rose linen:border-linen-taupe/60 lavender:border-lavender-petal velvet:border-velvet-mustard/40 botanical:border-botanical-sage bg-white dark:bg-slate-950 amethyst:bg-amethyst-void tiramisu:bg-tiramisu-mascarpone/60 aurora:bg-aurora-abyss blush:bg-white linen:bg-linen-sand/40 lavender:bg-lavender-mist velvet:bg-velvet-deep botanical:bg-white text-slate-700 dark:text-slate-200 amethyst:text-amethyst-ink tiramisu:text-tiramisu-cocoa aurora:text-aurora-ink blush:text-blush-ink linen:text-linen-ink lavender:text-lavender-ink velvet:text-velvet-eggnog botanical:text-botanical-evergreen hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeftRight className="w-3 h-3" />
            <span className="hidden sm:inline">Swap</span>
          </button>

          <button
            type="button"
            onClick={() => maximizeSplitPane(split.focusedPane)}
            title="Exit Split View to focused pane"
            className="px-2 py-1 text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 amethyst:border-amethyst-soft/25 tiramisu:border-tiramisu-border aurora:border-aurora-jade/45 blush:border-blush-rose linen:border-linen-taupe/60 lavender:border-lavender-petal velvet:border-velvet-mustard/40 botanical:border-botanical-sage bg-white dark:bg-slate-950 amethyst:bg-amethyst-void tiramisu:bg-tiramisu-mascarpone/60 aurora:bg-aurora-abyss blush:bg-white linen:bg-linen-sand/40 lavender:bg-lavender-mist velvet:bg-velvet-deep botanical:bg-white text-slate-700 dark:text-slate-200 amethyst:text-amethyst-ink tiramisu:text-tiramisu-cocoa aurora:text-aurora-ink blush:text-blush-ink linen:text-linen-ink lavender:text-lavender-ink velvet:text-velvet-eggnog botanical:text-botanical-evergreen hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Single View
          </button>
        </div>
      </div>

      {/* Resizable Split Container */}
      <div
        ref={containerRef}
        className={`flex-1 flex overflow-hidden relative ${
          isHorizontal ? 'flex-row' : 'flex-col'
        }`}
      >
        {/* Primary Pane */}
        <section
          aria-label="Primary split pane"
          onPointerDownCapture={() => setFocusedPane('primary')}
          style={{
            flexBasis: `${split.ratio * 100}%`,
            flexGrow: 0,
            flexShrink: 0,
          }}
          className="flex flex-col min-w-0 min-h-0 overflow-hidden"
        >
          <SplitPaneHeader
            paneId="primary"
            config={split.primary}
            otherConfig={split.secondary}
            isFocused={split.focusedPane === 'primary'}
            onFocus={() => setFocusedPane('primary')}
            onChangeKind={(kind) => setSplitPaneConfig('primary', { kind })}
            onChangeDocId={(docId) => setSplitPaneConfig('primary', { docId })}
            onCreateDoc={() =>
              split.primary.kind === 'whiteboard'
                ? void createBoardForPane('primary', `Board ${boards.length + 1}`)
                : void createNoteForPane('primary', `Note ${notes.length + 1}`)
            }
            onMaximize={() => maximizeSplitPane('primary')}
            onClosePane={() => maximizeSplitPane('secondary')}
          />
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {renderPaneBody('primary', split.primary, split.secondary)}
          </div>
        </section>

        {/* Draggable Split Divider */}
        <div
          role="separator"
          tabIndex={0}
          aria-label="Resize split panes"
          aria-orientation={isHorizontal ? 'vertical' : 'horizontal'}
          aria-valuemin={20}
          aria-valuemax={80}
          aria-valuenow={primaryPercent}
          onPointerDown={handleDividerPointerDown}
          onPointerMove={handleDividerPointerMove}
          onPointerUp={handleDividerPointerUp}
          onPointerCancel={handleDividerPointerUp}
          onDoubleClick={() => setSplitRatio(0.5)}
          onKeyDown={handleDividerKeyDown}
          title="Drag to resize · Double-click to reset 50/50"
          className={`group relative z-20 flex items-center justify-center shrink-0 select-none touch-none transition-colors focus:outline-none ${
            isHorizontal
              ? 'w-2 cursor-col-resize border-x'
              : 'h-2 cursor-row-resize border-y'
          } ${
            isDragging
              ? 'bg-blue-500/25 border-blue-500 amethyst:bg-amethyst-bright/30 amethyst:border-amethyst-bright tiramisu:bg-tiramisu-coffee/25 tiramisu:border-tiramisu-coffee aurora:bg-aurora-glow/25 aurora:border-aurora-glow blush:bg-blush-accent/25 blush:border-blush-accent linen:bg-linen-ink/20 linen:border-linen-ink lavender:bg-lavender-plum/25 lavender:border-lavender-plum velvet:bg-velvet-copper/30 velvet:border-velvet-copper botanical:bg-botanical-forest/25 botanical:border-botanical-forest'
              : 'bg-slate-200/70 dark:bg-slate-800/80 border-slate-200 dark:border-slate-800 hover:bg-blue-500/20 hover:border-blue-500/50 amethyst:bg-amethyst-raised amethyst:border-amethyst-soft/20 amethyst:hover:bg-amethyst-bright/25 tiramisu:bg-tiramisu-border/50 tiramisu:border-tiramisu-border aurora:bg-aurora-teal/60 aurora:border-aurora-teal blush:bg-blush-warm blush:border-blush-rose linen:bg-linen-sand linen:border-linen-taupe/55 lavender:bg-lavender-soft lavender:border-lavender-petal velvet:bg-velvet-raised velvet:border-velvet-mustard/25 botanical:bg-botanical-sage/45 botanical:border-botanical-sage'
          }`}
        >
          <span
            className={`rounded-full bg-slate-400/80 dark:bg-slate-500 group-hover:bg-blue-600 dark:group-hover:bg-blue-400 transition-colors ${
              isHorizontal ? 'w-0.5 h-8' : 'h-0.5 w-8'
            }`}
          />
        </div>

        {/* Secondary Pane */}
        <section
          aria-label="Secondary split pane"
          onPointerDownCapture={() => setFocusedPane('secondary')}
          className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden"
        >
          <SplitPaneHeader
            paneId="secondary"
            config={split.secondary}
            otherConfig={split.primary}
            isFocused={split.focusedPane === 'secondary'}
            onFocus={() => setFocusedPane('secondary')}
            onChangeKind={(kind) => setSplitPaneConfig('secondary', { kind })}
            onChangeDocId={(docId) => setSplitPaneConfig('secondary', { docId })}
            onCreateDoc={() =>
              split.secondary.kind === 'whiteboard'
                ? void createBoardForPane('secondary', `Board ${boards.length + 1}`)
                : void createNoteForPane('secondary', `Note ${notes.length + 1}`)
            }
            onMaximize={() => maximizeSplitPane('secondary')}
            onClosePane={() => maximizeSplitPane('primary')}
          />
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {renderPaneBody('secondary', split.secondary, split.primary)}
          </div>
        </section>

        {/* Transparent drag shield so canvas/editor events don't hijack divider dragging */}
        {isDragging && (
          <div
            aria-hidden="true"
            className={`absolute inset-0 z-30 ${
              isHorizontal ? 'cursor-col-resize' : 'cursor-row-resize'
            }`}
          />
        )}
      </div>
    </div>
  );
};

import { useEffect, type CSSProperties, type ReactNode } from "react";
import { useUiStore, type Screen } from "../stores/uiStore";
import { CloseIcon } from "./icons";

interface ScreenOverlayProps {
  screen: Exclude<Screen, "timeline">;
  title: ReactNode;

  headerActions?: ReactNode;

  style?: CSSProperties;
  children: ReactNode;
}

export function ScreenOverlay({ screen, title, headerActions, style, children }: ScreenOverlayProps) {
  const activeScreen = useUiStore((s) => s.activeScreen);
  const goHome = useUiStore((s) => s.goHome);
  const isActive = activeScreen === screen;

  useEffect(() => {
    if (!isActive) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape" || e.defaultPrevented || e.isComposing) return;
      goHome();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isActive, goHome]);

  return (
    <div
      style={style}
      className={`screen-overlay panel-bg absolute inset-0 z-10 flex flex-col transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
        isActive ? "translate-x-0 opacity-100" : "translate-x-3 opacity-0 pointer-events-none"
      }`}
      inert={!isActive}
    >
      <div className="screen-overlay-header flex min-h-8 shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b border-black/10 px-2 py-1 text-sm font-medium dark:border-white/10">
        <span className="min-w-0 flex-1 truncate">{title}</span>
        <div className="flex flex-wrap items-center justify-end gap-1">
          {headerActions}

          <button
            type="button"
            onClick={goHome}
            className="screen-close-button flex items-center gap-1 rounded border border-red-500/40 bg-red-500/10 px-2 py-0.5 text-xs text-red-600 transition-colors duration-150 hover:bg-red-500 hover:text-white active:bg-red-600 dark:border-red-400/40 dark:text-red-400 dark:hover:text-white"
            aria-label="閉じる"
          >
            <CloseIcon className="screen-close-icon h-3 w-3" />
            <span className="screen-close-label">閉じる</span>
          </button>
        </div>
      </div>
      {children}
    </div>
  );
}

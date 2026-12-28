import { useCallback, useEffect } from "react";
import { formatPublished } from "../lib/text";
import { useTrashStore } from "../stores/trashStore";
import { useUiStore } from "../stores/uiStore";
import { useAppearanceStore } from "../stores/appearanceStore";
import { useSmoothWheelScroll } from "../hooks/useSmoothWheelScroll";
import { useScrollTargetRef } from "../hooks/useScrollTargetRef";
import { ScreenOverlay } from "./ScreenOverlay";
import { StatePanel } from "./StatePanel";
import { TrashIcon } from "./icons";

export function TrashOverlay() {
  const isActive = useUiStore((s) => s.activeScreen === "trash");
  const { entries, loading, error, refresh, restore } = useTrashStore();
  const smoothScroll = useAppearanceStore((s) => s.smoothScroll);
  const wheelRef = useSmoothWheelScroll<HTMLDivElement>(smoothScroll);
  const targetRef = useScrollTargetRef<HTMLDivElement>();
  const scrollRef = useCallback(
    (el: HTMLDivElement | null) => {
      wheelRef(el);
      targetRef(el);
    },
    [wheelRef, targetRef],
  );

  useEffect(() => {
    if (isActive) refresh();
  }, [isActive, refresh]);

  return (
    <ScreenOverlay screen="trash" title="ゴミ箱">
      <div className="shrink-0 border-b border-black/10 px-2 py-1 text-xs opacity-60 dark:border-white/10">
        削除したブックマークは30日間ここに残ります。その後は自動的に完全削除されます
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto p-2 text-sm [scrollbar-gutter:stable]">
        {error && (
          <div className="mb-2 flex items-center justify-between gap-2 rounded bg-red-500/10 px-2 py-1.5 text-xs text-red-600 dark:text-red-400">
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{error}</span>
            <button
              type="button"
              onClick={() => void refresh()}
              className="shrink-0 rounded bg-red-500/15 px-2 py-0.5 font-medium transition-colors duration-150 hover:bg-red-500/25"
            >
              再試行
            </button>
          </div>
        )}
        {loading && entries.length === 0 ? (
          <p className="p-1 text-xs opacity-60" role="status">読み込み中...</p>
        ) : entries.length === 0 ? (
          <StatePanel
            icon={<TrashIcon className="h-7 w-7" />}
            title="ゴミ箱は空です"
            detail="ブックマークを削除すると、30日間ここに保管されます"
          />
        ) : (
          <ul className="flex flex-col gap-1">
            {entries.map((entry) => (
              <li
                key={entry.id}
                className="flex items-center gap-2 rounded px-2 py-1.5 transition-colors duration-150 hover:bg-black/5 dark:hover:bg-white/5"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm">{entry.title ?? entry.link ?? "(無題)"}</div>
                  <div className="truncate text-xs opacity-60">
                    削除日時: {formatPublished(entry.deleted_at)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => restore(entry.id)}
                  className="shrink-0 rounded px-1.5 py-1 text-xs opacity-70 transition-colors duration-150 hover:opacity-100 active:bg-black/10 dark:active:bg-white/10"
                >
                  元に戻す
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </ScreenOverlay>
  );
}

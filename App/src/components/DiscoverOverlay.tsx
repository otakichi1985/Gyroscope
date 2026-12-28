import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import { useFeedsStore } from "../stores/feedsStore";
import { useUiStore } from "../stores/uiStore";
import {
  useAppearanceStore,
} from "../stores/appearanceStore";
import { sanitizeArticleHtml } from "../lib/sanitize";
import { getSkin } from "../lib/skins";
import { formatPublished } from "../lib/text";
import {
  arrangeSources,
  hostOf,
  MIN_BOOKMARK_OPTIONS,
  type ResultAvailability,
  type ResultKind,
  type ResultSort,
} from "../lib/discoverRanking";
import { useSmoothWheelScroll } from "../hooks/useSmoothWheelScroll";
import { useScrollTargetRef } from "../hooks/useScrollTargetRef";
import { readerStyleVariables } from "../lib/readerTheme";
import type { ScoredSource, SearchCategory } from "../lib/types";
import { MarqueeTitle } from "./MarqueeTitle";
import { ScreenOverlay } from "./ScreenOverlay";
import { ClearableInput } from "./ClearableInput";
import { AuthorFeedPanel } from "./AuthorFeedPanel";
import { ChevronDownIcon, ExternalLinkIcon, ImageOffIcon, RssIcon, StarIcon, UserIcon } from "./icons";

const HTTP_LINK_RE = /^https?:\/\//i;

type ResultSize = "compact" | "standard" | "large";

const SORTS: [ResultSort, string][] = [
  ["relevance", "関連度"],
  ["recommended", "おすすめ"],
  ["bookmarks", "ブックマーク数"],
  ["newest", "新着"],
  ["oldest", "古い"],
];

const SIZES: [ResultSize, string][] = [
  ["compact", "小"],
  ["standard", "標準"],
  ["large", "大"],
];

const KINDS: [ResultKind, string][] = [
  ["all", "すべて"],
  ["personal", "個人ブログ基盤"],
  ["technical", "技術記事"],
  ["academic", "学術・論文"],
  ["qa", "技術Q&A"],
  ["developer", "開発者一次情報"],
];

const AVAILABILITIES: [ResultAvailability, string][] = [
  ["all", "すべて"],
  ["feed", "RSS登録可"],
  ["noFeed", "RSSなし"],
];

const NOISE_REASON = /users以上ブックマーク$/;

export function DiscoverOverlay() {
  const { addFeed, feeds } = useFeedsStore();
  const blockImages = useAppearanceStore((s) => s.blockImages);
  const readerFontSize = useAppearanceStore((s) => s.readerFontSize);
  const readerLineHeight = useAppearanceStore((s) => s.readerLineHeight);
  const readerColumnWidth = useAppearanceStore((s) => s.readerColumnWidth);
  const readerKeepOpacity = useAppearanceStore((s) => s.readerKeepOpacity);
  const readerFontFamily = useAppearanceStore((s) => s.readerFontFamily);
  const readerCodeFont = useAppearanceStore((s) => s.readerCodeFont);
  const readerColors = useAppearanceStore((s) => s.readerColors);
  const skinId = useAppearanceStore((s) => s.skinId);
  const smoothScroll = useAppearanceStore((s) => s.smoothScroll);
  const resultsWheel = useSmoothWheelScroll<HTMLDivElement>(smoothScroll);
  const readerWheel = useSmoothWheelScroll<HTMLDivElement>(smoothScroll);
  const resultsTarget = useScrollTargetRef<HTMLDivElement>();
  const readerTarget = useScrollTargetRef<HTMLDivElement>();
  const resultsScrollRef = useCallback(
    (el: HTMLDivElement | null) => {
      resultsWheel(el);
      resultsTarget(el);
    },
    [resultsWheel, resultsTarget],
  );
  const readerScrollRef = useCallback(
    (el: HTMLDivElement | null) => {
      readerWheel(el);
      readerTarget(el);
    },
    [readerWheel, readerTarget],
  );

  const [query, setQuery] = useState("");
  const [categories, setCategories] = useState<SearchCategory[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const [results, setResults] = useState<ScoredSource[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedUrl, setExpandedUrl] = useState<string | null>(null);
  const [registering, setRegistering] = useState<string | null>(null);
  const [registeredHosts, setRegisteredHosts] = useState<Set<string>>(new Set());
  const [savedUrls, setSavedUrls] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<number | null>(null);
  const executedQuery = useRef<string | null>(null);
  const [resultSort, setResultSort] = useState<ResultSort>("newest");
  const [hideRegistered, setHideRegistered] = useState(true);
  const [resultSize, setResultSize] = useState<ResultSize>("standard");
  const [resultKind, setResultKind] = useState<ResultKind>("all");
  const [resultAvailability, setResultAvailability] = useState<ResultAvailability>("all");
  const [minBookmarks, setMinBookmarks] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [reader, setReader] = useState<{
    source: ScoredSource;
    url: string;
    title: string;
    snippet: string;
    domain: string;
    publishedAt: string | null;
  } | null>(null);
  const [readerHtml, setReaderHtml] = useState<string | null>(null);
  const [readerFetching, setReaderFetching] = useState(false);
  const [readerError, setReaderError] = useState<string | null>(null);
  const [authorFeedOpen, setAuthorFeedOpen] = useState(false);
  const fullTextFetchRef = useRef<string | null>(null);
  const lastSearchRunRef = useRef<(() => Promise<ScoredSource[]>) | null>(null);

  const existingHosts = new Set(
    feeds.flatMap((f) => [f.url, f.site_url ?? ""]).map(hostOf).filter(Boolean),
  );

  const isRegistered = (source: ScoredSource) => {
    const host = hostOf(source.url);
    return existingHosts.has(host) || registeredHosts.has(host);
  };

  const visibleResults = useMemo(() => {
    if (!results) return null;
    const q = query.trim();
    const executed = executedQuery.current;
    const liveFiltering = executed === null || q.toLocaleLowerCase() !== executed.toLocaleLowerCase();
    return arrangeSources(results, {
      sort: resultSort,
      query,
      liveFilter: liveFiltering ? q : "",
      minBookmarks,
      hideRegistered,
      isRegistered,
      kind: resultKind,
      availability: resultAvailability,
    });
  }, [results, query, resultSort, minBookmarks, hideRegistered, resultKind, resultAvailability, feeds, registeredHosts]);

  useEffect(() => {
    if (categories.length > 0) return;
    invoke<SearchCategory[]>("list_search_categories")
      .then(setCategories)
      .catch(() => {
      });
  }, [categories.length]);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim() || loading) return;
    setActiveCategory(null);
    executedQuery.current = query.trim();
    setResultSort("relevance");
    await runSearch(() => invoke<ScoredSource[]>("search_sources", { query: query.trim() }));
  }

  async function handleBrowseCategory(slug: string) {
    if (loading) return;
    setActiveCategory(slug);
    executedQuery.current = null;
    setResultSort("newest");
    await runSearch(() => invoke<ScoredSource[]>("browse_category", { category: slug }));
  }

  function handleReset() {
    setActiveCategory(null);
    executedQuery.current = null;
    setQuery("");
    setResults(null);
    setExpandedUrl(null);
    setError(null);
  }

  function handleResetFilters() {
    setHideRegistered(false);
    setMinBookmarks(0);
    setResultKind("all");
    setResultAvailability("all");
  }

  async function handleOpenArticle(source: ScoredSource) {
    await openUrl(source.url);
    try {
      await invoke("record_external_read", {
        url: source.url,
        title: source.title,
        feedTitle: source.domain,
      });
    } catch {
    }
  }

  async function runSearch(run: () => Promise<ScoredSource[]>) {
    lastSearchRunRef.current = run;
    setLoading(true);
    setError(null);
    setResults(null);
    setExpandedUrl(null);
    try {
      setResults(await run());
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(source: ScoredSource) {
    if (!source.feed_available) return;
    setRegistering(source.url);
    setError(null);
    try {
      await addFeed(source.feed_url ?? source.url);
      setRegisteredHosts((prev) => new Set(prev).add(hostOf(source.url)));
      setNotice(`「${source.title}」をフィードに追加しました`);
      if (noticeTimer.current) window.clearTimeout(noticeTimer.current);
      noticeTimer.current = window.setTimeout(() => setNotice(null), 3000);
    } catch (err) {
      setError(String(err));
    } finally {
      setRegistering(null);
    }
  }

  async function loadSavedUrls() {
    try {
      const urls = await invoke<string[]>("list_saved_article_urls");
      setSavedUrls(new Set(urls));
    } catch {
    }
  }

  const activeScreen = useUiStore((s) => s.activeScreen);
  useEffect(() => {
    if (activeScreen === "discover") {
      loadSavedUrls();
    }
  }, [activeScreen]);

  useEffect(() => {
    if (activeScreen !== "discover") return;
    function onAuxClick(e: MouseEvent) {
      if (e.button === 3 && reader) {
        e.preventDefault();
        e.stopImmediatePropagation();
        fullTextFetchRef.current = null;
        setReader(null);
      }
    }
    window.addEventListener("auxclick", onAuxClick, true);
    return () => window.removeEventListener("auxclick", onAuxClick, true);
  }, [activeScreen, reader]);

  useEffect(() => {
    if (activeScreen !== "discover" || !reader || authorFeedOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape" || e.defaultPrevented || e.isComposing) return;
      e.preventDefault();
      fullTextFetchRef.current = null;
      setReader(null);
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [activeScreen, reader, authorFeedOpen]);

  const legacyMigrated = useRef(false);
  useEffect(() => {
    if (legacyMigrated.current) return;
    legacyMigrated.current = true;
    const legacy: { url: string; title: string; domain: string }[] = [];
    for (const key of ["gyroscope:discovered-bookmarks", "gyroscope:discovered-stars"]) {
      try {
        const raw = JSON.parse(localStorage.getItem(key) ?? "[]");
        if (!Array.isArray(raw)) continue;
        for (const item of raw) {
          const url = typeof item === "string" ? item : item?.url;
          if (!url || legacy.some((l) => l.url === url)) continue;
          legacy.push({
            url,
            title: typeof item === "object" && item ? item.title ?? "" : "",
            domain: typeof item === "object" && item ? item.domain ?? "" : "",
          });
        }
      } catch {
      }
      localStorage.removeItem(key);
    }
    (async () => {
      for (const save of legacy) {
        try {
          await invoke("save_article", {
            url: save.url,
            title: save.title,
            domain: save.domain,
            snippet: "",
            thumbnailUrl: null,
          });
        } catch {
        }
      }
      if (legacy.length > 0) await loadSavedUrls();
    })();
  }, []);

  async function handleSaveArticle(source: ScoredSource) {
    const isSaved = savedUrls.has(source.url);
    const next = new Set(savedUrls);
    if (isSaved) next.delete(source.url);
    else next.add(source.url);
    setSavedUrls(next);
    try {
      if (isSaved) {
        await invoke("unsave_article", { url: source.url });
      } else {
        await invoke("save_article", {
          url: source.url,
          title: source.title,
          domain: source.domain,
          snippet: source.snippet ?? "",
          thumbnailUrl: source.thumbnail_url ?? null,
        });
      }
    } catch (err) {
      setSavedUrls(savedUrls);
      setError(String(err));
    }
  }

  async function handleReadFullText(source: ScoredSource) {
    setReader({
      source,
      url: source.url,
      title: source.title,
      snippet: source.snippet ?? "",
      domain: source.domain,
      publishedAt: source.published_at,
    });
    setReaderHtml(null);
    setReaderError(null);
    setReaderFetching(true);
    fullTextFetchRef.current = source.url;
    try {
      const result = await invoke<{ html: string }>("fetch_article_full_text", { url: source.url });
      if (fullTextFetchRef.current !== source.url) return;
      setReaderHtml(result.html);
    } catch (err) {
      if (fullTextFetchRef.current !== source.url) return;
      setReaderError(String(err));
    } finally {
      if (fullTextFetchRef.current === source.url) setReaderFetching(false);
    }
  }

  function handleReaderClick(e: React.MouseEvent<HTMLDivElement>) {
    const anchor = (e.target as HTMLElement).closest("a");
    if (!anchor) return;
    e.preventDefault();
    const href = anchor.getAttribute("href");
    if (href && HTTP_LINK_RE.test(href)) void openUrl(href);
  }

  const readerVars = readerStyleVariables({
    fontSize: readerFontSize,
    lineHeight: readerLineHeight,
    columnWidth: readerColumnWidth,
    fontFamily: readerFontFamily,
    codeFont: readerCodeFont,
    colors: readerColors,
  }) as React.CSSProperties;
  const keepOpacityStyle =
    reader && getSkin(skinId).floating && readerKeepOpacity ? ({ "--float-alpha": "1" } as React.CSSProperties) : undefined;

  return (
    <ScreenOverlay screen="discover" title="サイトを探す">
      <div ref={resultsScrollRef} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3 text-sm [scrollbar-gutter:stable]">

        <section className="flex flex-col gap-1.5">
          <form onSubmit={handleSearch} className="flex min-w-0 gap-1">
            <ClearableInput
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="キーワードで検索"
              aria-label="キーワードで検索"
              clearLabel="検索をクリア"
              onClear={() => setQuery("")}
              wrapperClassName="min-w-0 flex-1"
              className="w-full rounded border border-black/10 bg-black/5 px-2 py-1.5 text-xs outline-none placeholder:opacity-50 dark:border-white/10 dark:bg-white/5"
            />
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="accent-bg rounded px-3 py-1.5 text-xs font-medium text-white transition-opacity duration-150 hover:opacity-90 active:opacity-80 disabled:opacity-50"
            >
              {loading ? "検索中..." : "検索"}
            </button>
          </form>
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={handleReset}
              disabled={loading}
              className={`rounded-full px-2.5 py-1 text-xs transition-colors duration-150 disabled:opacity-50 ${
                activeCategory === null
                  ? "accent-bg-soft accent-text font-medium"
                  : "bg-black/5 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10"
              }`}
            >
              全文検索
            </button>
            {categories.map((c) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => handleBrowseCategory(c.slug)}
                disabled={loading}
                className={`rounded-full px-2.5 py-1 text-xs transition-colors duration-150 disabled:opacity-50 ${
                  activeCategory === c.slug
                    ? "accent-bg-soft accent-text font-medium"
                    : "bg-black/5 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </section>

        {/* 結果ツールバー */}
        {results !== null && !loading && (
          <section className="flex flex-col gap-1.5 rounded bg-black/[0.025] p-2 dark:bg-white/[0.025]">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-xs opacity-60">並び順</span>
              <div className="segmented flex gap-0.5 rounded bg-black/5 p-0.5 dark:bg-white/5">
                {SORTS.map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setResultSort(value)}
                    aria-pressed={resultSort === value}
                    className={`rounded px-1.5 py-0.5 text-xs transition-colors duration-150 ${
                      resultSort === value ? "accent-bg-soft accent-text font-medium" : "opacity-60 hover:opacity-100"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="text-xs opacity-60">サイズ</span>
              <div className="segmented flex gap-0.5 rounded bg-black/5 p-0.5 dark:bg-white/5">
                {SIZES.map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setResultSize(value)}
                    aria-pressed={resultSize === value}
                    className={`rounded px-1.5 py-0.5 text-xs transition-colors duration-150 ${
                      resultSize === value ? "accent-bg-soft accent-text font-medium" : "opacity-60 hover:opacity-100"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {(() => {
                const activeFilterCount =
                  (hideRegistered ? 1 : 0) +
                  (minBookmarks > 0 ? 1 : 0) +
                  (resultKind !== "all" ? 1 : 0) +
                  (resultAvailability !== "all" ? 1 : 0);
                return (
                  <button
                    type="button"
                    onClick={() => setFiltersOpen((v) => !v)}
                    aria-expanded={filtersOpen}
                    className={`flex items-center gap-1 rounded px-2 py-0.5 text-xs transition-colors duration-150 ${
                      filtersOpen || activeFilterCount > 0
                        ? "accent-bg-soft accent-text font-medium"
                        : "bg-black/5 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10"
                    }`}
                  >
                    絞り込み
                    {activeFilterCount > 0 && <span className="text-xs tabular-nums opacity-80">({activeFilterCount})</span>}
                    <ChevronDownIcon className={`h-3 w-3 transition-transform duration-150 ${filtersOpen ? "rotate-180" : ""}`} />
                  </button>
                );
              })()}
              <span className="ml-auto shrink-0 text-xs tabular-nums opacity-60" role="status" aria-live="polite">
                {visibleResults?.length ?? 0}件 / 全{results.length}件
              </span>
            </div>

            {filtersOpen && (
              <div className="flex flex-col gap-1.5 border-t border-black/5 pt-1.5 dark:border-white/5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <label className="flex shrink-0 items-center gap-1 text-xs opacity-80">
                    <input
                      type="checkbox"
                      checked={hideRegistered}
                      onChange={(e) => setHideRegistered(e.target.checked)}
                      className="checkbox-input h-3.5 w-3.5"
                    />
                    登録済みを隠す
                  </label>
                  <label className="flex shrink-0 items-center gap-1 text-xs opacity-80">
                    ブックマーク下限
                    <select
                      value={minBookmarks}
                      onChange={(e) => setMinBookmarks(Number(e.target.value))}
                      aria-label="ブックマーク数の下限"
                      className="rounded border border-black/10 bg-black/5 px-1.5 py-0.5 text-xs text-neutral-900 dark:border-white/10 dark:bg-white/5 dark:text-neutral-100"
                    >
                      {MIN_BOOKMARK_OPTIONS.map((value) => (
                        <option
                          key={value}
                          value={value}
                          className="bg-white text-neutral-900 dark:bg-neutral-900 dark:text-neutral-100"
                        >
                          {value === 0 ? "下限なし" : `${value}以上`}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-xs opacity-60">記事の種類</span>
                  {KINDS.map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setResultKind(value)}
                      aria-pressed={resultKind === value}
                      className={`rounded-full px-2 py-0.5 text-xs transition-colors ${
                        resultKind === value
                          ? "accent-bg-soft accent-text font-medium"
                          : "bg-black/5 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-xs opacity-60">候補の状態</span>
                  {AVAILABILITIES.map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setResultAvailability(value)}
                      aria-pressed={resultAvailability === value}
                      className={`rounded-full px-2 py-0.5 text-xs transition-colors ${
                        resultAvailability === value
                          ? "accent-bg-soft accent-text font-medium"
                          : "bg-black/5 hover:bg-black/10 dark:bg-white/5 dark:hover:bg-white/10"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {error && (
          <div className="flex items-center justify-between gap-2 rounded bg-red-500/10 px-2.5 py-2 text-xs text-red-600 dark:text-red-400">
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{error}</span>
            {lastSearchRunRef.current && (
              <button
                type="button"
                onClick={() => lastSearchRunRef.current && void runSearch(lastSearchRunRef.current)}
                className="shrink-0 rounded bg-red-500/15 px-2 py-0.5 font-medium transition-colors duration-150 hover:bg-red-500/25"
              >
                再試行
              </button>
            )}
          </div>
        )}
        {notice && (
          <p
            className="rounded bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-800 dark:text-emerald-300"
            role="status"
          >
            {notice}
          </p>
        )}
        {loading && <p className="text-xs opacity-60" role="status">読み込み中...</p>}

        {results === null && !loading && (
          <p className="rounded border border-dashed border-black/15 px-3 py-8 text-center text-xs opacity-50 dark:border-white/15">
            キーワードを入力するか、ジャンルを選ぶとサイトを探せます
          </p>
        )}

        {results !== null &&
          !loading &&
          ((visibleResults?.length ?? 0) === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded border border-dashed border-black/15 px-3 py-6 text-center text-xs opacity-70 dark:border-white/15">
              <p>
                {results.length === 0
                  ? "フィードを持つサイトが見つかりませんでした"
                  : "条件に合うサイトがありません。絞り込み条件を変えてください"}
              </p>
              {results.length > 0 && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="accent-bg-soft accent-text rounded px-2.5 py-1 text-xs font-medium transition-opacity duration-150 hover:opacity-80"
                >
                  絞り込みをリセット
                </button>
              )}
            </div>
          ) : (
            <ul className="flex flex-col gap-1">
              {visibleResults?.map((source) => {
                const already = isRegistered(source);
                const expanded = expandedUrl === source.url;
                const thumbSize =
                  resultSize === "compact" ? "h-8 w-8" : resultSize === "large" ? "h-14 w-14" : "h-10 w-10";

                return (
                  <li
                    key={source.url}
                    className="entry-card flex flex-col overflow-hidden rounded-lg border border-black/5 bg-black/[0.03] transition duration-150 hover:bg-black/[0.06] active:scale-[0.98] active:bg-black/10 dark:border-white/10 dark:bg-white/[0.03] dark:hover:bg-white/[0.07] dark:active:bg-white/10"
                  >

                    <div className="flex w-full items-start gap-2">
                      <button
                        type="button"
                        aria-expanded={expanded}
                        onClick={() => setExpandedUrl(expanded ? null : source.url)}
                        className={`flex min-w-0 flex-1 cursor-pointer items-start gap-2 rounded px-2 text-left ${
                          resultSize === "compact" ? "py-1" : resultSize === "large" ? "py-2.5" : "py-1.5"
                        }`}
                      >
                      {source.thumbnail_url ? (
                        <img
                          src={source.thumbnail_url}
                          alt=""
                          className={`${thumbSize} shrink-0 rounded object-cover`}
                        />
                      ) : (
                        <div className={`${thumbSize} flex shrink-0 items-center justify-center rounded bg-black/5 dark:bg-white/5`}>
                          <ImageOffIcon className="h-1/2 w-1/2 opacity-40" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <MarqueeTitle
                          text={source.title}
                          textClassName={`font-medium leading-snug ${
                            resultSize === "compact" ? "text-xs" : resultSize === "large" ? "text-base" : "text-sm"
                          }`}
                        />

                        <div className="accent-text mt-0.5 truncate text-xs">{source.domain}</div>
                        <div className="mt-1 flex flex-wrap items-center gap-1">
                          <span
                            className={`rounded-full px-1.5 py-0.5 text-xs font-medium leading-none ${
                              source.feed_available
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : "bg-neutral-500/15 text-neutral-600 dark:text-neutral-300"
                            }`}
                          >
                            {source.feed_available ? "RSS登録可" : "RSSなし"}
                          </span>
                          <span className="text-xs tabular-nums opacity-60">{source.bookmark_count} users</span>
                          {already && <span className="text-xs opacity-50">登録済み</span>}
                        </div>
                        {source.reasons.filter((reason) => !NOISE_REASON.test(reason)).length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {source.reasons
                              .filter((reason) => !NOISE_REASON.test(reason))
                              .map((reason) => (
                                <span
                                  key={reason}
                                  className="accent-bg-soft accent-text rounded-full px-1.5 py-0.5 text-xs font-medium leading-none opacity-80"
                                >
                                  {reason}
                                </span>
                              ))}
                          </div>
                        )}
                      </div>
                      </button>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          handleSaveArticle(source);
                        }}
                        className={`shrink-0 rounded-full p-1.5 transition-colors duration-150 active:bg-black/10 dark:active:bg-white/10 ${
                          savedUrls.has(source.url)
                            ? "accent-text"
                            : "opacity-50 hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/5"
                        }`}
                        aria-label={savedUrls.has(source.url) ? "ブックマークを外す" : "ブックマークする"}
                        aria-pressed={savedUrls.has(source.url)}
                      >
                        <StarIcon filled={savedUrls.has(source.url)} className="h-4 w-4" />
                      </button>
                    </div>

                    {expanded && (
                      <div className="flex flex-col gap-2 border-t border-black/10 px-2 py-2 dark:border-white/10">
                        {source.thumbnail_url && (
                          <img
                            src={source.thumbnail_url}
                            alt=""
                            className="max-h-40 w-full rounded object-cover"
                          />
                        )}
                        {source.snippet && <p className="text-xs opacity-80">{source.snippet}</p>}

                        <button
                          type="button"
                          onClick={() => handleReadFullText(source)}
                          className="accent-bg w-full rounded px-2 py-1 text-xs font-medium text-white transition-opacity duration-150 hover:opacity-90 active:opacity-80"
                        >
                          この記事の全文を読む
                        </button>
                        <div className="flex gap-1">
<button
            type="button"
            onClick={() => handleOpenArticle(source)}
            title="既定のブラウザで開く"
            className="flex flex-1 items-center justify-center gap-1 rounded bg-black/10 px-2 py-1 text-xs transition-colors duration-150 hover:bg-black/20 active:bg-black/30 dark:bg-white/10 dark:hover:bg-white/20 dark:active:bg-white/30"
          >
            <ExternalLinkIcon className="h-3.5 w-3.5" />
            ブラウザで開く
          </button>
                          <button
                            type="button"
                            onClick={() => handleRegister(source)}
                            disabled={!source.feed_available || already || registering === source.url}
                            className="flex-1 rounded bg-black/10 px-2 py-1 text-xs transition-colors duration-150 hover:bg-black/20 active:bg-black/30 disabled:opacity-50 dark:bg-white/10 dark:hover:bg-white/20 dark:active:bg-white/30"
                          >
                            {!source.feed_available
                              ? "RSSなし"
                              : already
                                ? "登録済み"
                                : registering === source.url
                                  ? "..."
                                  : "フィード登録"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveArticle(source)}
                            className="accent-bg-soft accent-text flex-1 rounded px-2 py-1 text-xs transition-opacity duration-150 hover:opacity-80 active:opacity-60"
                          >
                            {savedUrls.has(source.url) ? "保存を解除" : "記事を保存"}
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          ))}

        <p className="text-center text-xs opacity-50">
          検索結果は「はてなブックマーク」のデータを使用しています
        </p>
      </div>


      {reader && (
        <div style={keepOpacityStyle} className="panel-bg absolute inset-0 z-20 flex flex-col p-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                fullTextFetchRef.current = null;
                setAuthorFeedOpen(false);
                setReader(null);
              }}
              aria-label="全文表示を閉じる"
              className="shrink-0 rounded bg-black/10 px-2 py-1 text-xs transition-colors duration-150 hover:bg-black/20 active:bg-black/30 dark:bg-white/10 dark:hover:bg-white/20 dark:active:bg-white/30"
            >
              ← 結果に戻る
            </button>
            <div className="min-w-0 flex-1">
              <MarqueeTitle text={reader.title} textClassName="text-sm font-semibold" />
              <div className="accent-text mt-0.5 truncate text-xs">{reader.domain}</div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setAuthorFeedOpen(true)}
              aria-label="著者の記事一覧を開く"
              title="この著者・サイトの他の記事を読む"
              className="flex shrink-0 items-center gap-1 rounded bg-black/10 px-2 py-1 text-xs transition-colors duration-150 hover:bg-black/20 active:bg-black/30 dark:bg-white/10 dark:hover:bg-white/20 dark:active:bg-white/30"
            >
              <UserIcon className="h-3.5 w-3.5" />
              <span className="hidden min-[480px]:inline">著者の記事</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSaveArticle(reader.source)}
              aria-pressed={savedUrls.has(reader.url)}
              aria-label={savedUrls.has(reader.url) ? "ブックマークを外す" : "ブックマークする"}
              title={savedUrls.has(reader.url) ? "ブックマークを外す" : "ブックマークする"}
              className={`flex shrink-0 items-center gap-1 rounded px-2 py-1 text-xs transition-colors duration-150 ${
                savedUrls.has(reader.url)
                  ? "accent-bg-soft accent-text font-medium"
                  : "bg-black/10 hover:bg-black/20 active:bg-black/30 dark:bg-white/10 dark:hover:bg-white/20 dark:active:bg-white/30"
              }`}
            >
              <StarIcon filled={savedUrls.has(reader.url)} className="h-3.5 w-3.5" />
              <span className="hidden min-[480px]:inline">{savedUrls.has(reader.url) ? "ブクマ済み" : "ブクマ"}</span>
            </button>
            {reader.source.feed_available && (
              <button
                type="button"
                onClick={() => void handleRegister(reader.source)}
                disabled={isRegistered(reader.source) || registering === reader.url}
                aria-label="RSS登録"
                title="このサイトのRSSを登録"
                className="flex shrink-0 items-center gap-1 rounded bg-black/10 px-2 py-1 text-xs transition-colors duration-150 hover:bg-black/20 active:bg-black/30 disabled:opacity-50 dark:bg-white/10 dark:hover:bg-white/20 dark:active:bg-white/30"
              >
                <RssIcon className="h-3.5 w-3.5" />
                <span className="hidden min-[480px]:inline">
                  {isRegistered(reader.source) ? "登録済み" : registering === reader.url ? "登録中..." : "RSS登録"}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void openUrl(reader.url)}
              aria-label="ブラウザで開く"
              title="既定のブラウザで開く"
              className="flex shrink-0 items-center gap-1 rounded bg-black/10 px-2 py-1 text-xs transition-colors duration-150 hover:bg-black/20 active:bg-black/30 dark:bg-white/10 dark:hover:bg-white/20 dark:active:bg-white/30"
            >
              <ExternalLinkIcon className="h-3.5 w-3.5" />
              <span className="hidden min-[480px]:inline">ブラウザで開く</span>
            </button>
            </div>
          </div>
          <div ref={readerScrollRef} style={readerVars} className="mt-3 min-h-0 flex-1 overflow-y-auto [scrollbar-gutter:stable]">
            {readerFetching && (
              <p className="mb-2 text-xs opacity-60" role="status">
                全文を取得中...
              </p>
            )}
            {readerError && (
              <div className="flex flex-col gap-2">
                <p className="text-xs text-red-500 [overflow-wrap:anywhere]">{readerError}</p>
                <button
                  type="button"
                  onClick={() => void openUrl(reader.url)}
                  title="既定のブラウザで開く"
                  className="flex w-fit items-center gap-1 rounded bg-black/10 px-3 py-1.5 text-xs transition-colors duration-150 hover:bg-black/20 active:bg-black/30 dark:bg-white/10 dark:hover:bg-white/20 dark:active:bg-white/30"
                >
                  <ExternalLinkIcon className="h-3.5 w-3.5" />
                  ブラウザで開く
                </button>
              </div>
            )}
            {readerHtml ? (
              <div className="reader-column">
                <h1 className="text-base font-semibold">{reader.title}</h1>
                <p className="mt-1 text-xs opacity-60">{formatPublished(reader.publishedAt)}</p>
                <div
                  className="reader-content mt-3 max-w-none text-sm"
                  onClick={handleReaderClick}
                  dangerouslySetInnerHTML={{ __html: sanitizeArticleHtml(readerHtml, blockImages) }}
                />
              </div>
            ) : (
              !readerError &&
              reader.snippet && (
                <div className="reader-column">
                  <h1 className="text-base font-semibold">{reader.title}</h1>
                  <p className="mt-1 text-xs opacity-60">{formatPublished(reader.publishedAt)}</p>
                  <div className="reader-content mt-3 max-w-none text-sm">
                    <p className="whitespace-pre-wrap">{reader.snippet}</p>
                  </div>
                </div>
              )
            )}
          </div>
          {authorFeedOpen && (
            <AuthorFeedPanel
              articleUrl={reader.url}
              currentUrl={reader.url}
              onClose={() => setAuthorFeedOpen(false)}
              onSelectArticle={(article, feedTitle) => {
                setAuthorFeedOpen(false);
                void handleReadFullText({
                  ...reader.source,
                  title: article.title,
                  url: article.url,
                  snippet: article.summary,
                  published_at: article.published_at,
                  thumbnail_url: article.thumbnail_url,
                  domain: hostOf(article.url) || feedTitle,
                });
              }}
            />
          )}
        </div>
      )}
    </ScreenOverlay>
  );
}

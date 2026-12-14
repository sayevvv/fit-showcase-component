'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export interface LookbookArticle {
  /** Unique identifier for the lookbook item */
  id: string;
  /** Short single-line article label displayed left below the figure (e.g. "article 001") */
  code: string;
  /** Full editorial title displayed inside the detail modal */
  title: string;
  /** Formatted price displayed right below the figure and inside the detail modal */
  price: string;
  /** Accessible description for the figure button and image alt text */
  alt: string;
  /** Transparent-background standing full-body PNG/WebP image URL */
  image: string;
  /** Portrait (9:16) or square outfit-check video URL */
  video: string;
  /** Detailed editorial description shown inside the detail modal */
  description: string;
  /** List of individual garments/accessories worn in the look */
  pieces: string[];
  /** Material & textile summary */
  material: string;
  /** Silhouette & sizing note */
  fit: string;
  /** Available sizes rendered in the detail modal */
  sizes?: string[];
  /** CSS object-position used for the 1:1 hover crop (defaults to "center 10%") */
  cropPosition?: string;
  /** Playback start offset in seconds so intro frames are skipped (defaults to 2) */
  startTime?: number;
}

export interface FashionLookbookProps {
  /** Array of lookbook articles to display on the pure white editorial grid */
  articles: LookbookArticle[];
  /** Default start offset in seconds when an article omits `startTime` */
  defaultStartTime?: number;
  /** Optional callback fired when a user opens an article's detail modal */
  onArticleOpen?: (article: LookbookArticle) => void;
  /** Optional callback fired when a user picks a size inside the detail modal */
  onSizeSelect?: (article: LookbookArticle, size: string) => void;
  /** Optional className for the outer main container */
  className?: string;
}

const CURSOR_OFFSET = 24;
const VIEWPORT_MARGIN = 16;
const MODAL_GAP = 24;
const MODAL_MARGIN = 20;
const FALLBACK_PREVIEW_SIZE = 280;
const DEFAULT_SIZES = ['S', 'M', 'L', 'XL'];

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getSafeStartTime(
  article: LookbookArticle | undefined,
  video: HTMLVideoElement,
  fallbackStartTime: number
): number {
  const start = article?.startTime ?? fallbackStartTime;
  if (Number.isFinite(video.duration) && video.duration > 0) {
    return video.duration > start + 0.25 ? start : 0;
  }
  return start;
}

function computeHoverPreviewPosition(
  clientX: number,
  clientY: number,
  size: number,
  vw: number,
  vh: number
) {
  let x = clientX + CURSOR_OFFSET;
  if (x + size + VIEWPORT_MARGIN > vw) {
    x = clientX - size - CURSOR_OFFSET;
  }
  x = Math.max(VIEWPORT_MARGIN, Math.min(x, vw - size - VIEWPORT_MARGIN));

  let y = clientY - size * 0.45;
  y = Math.max(VIEWPORT_MARGIN, Math.min(y, vh - size - VIEWPORT_MARGIN));

  return { x, y };
}

function computeFocusPreviewPosition(rect: DOMRect, size: number, vw: number, vh: number) {
  let x = rect.right + CURSOR_OFFSET;
  if (x + size + VIEWPORT_MARGIN > vw) {
    x = rect.left - size - CURSOR_OFFSET;
  }
  x = Math.max(VIEWPORT_MARGIN, Math.min(x, vw - size - VIEWPORT_MARGIN));

  let y = rect.top + rect.height * 0.32 - size * 0.5;
  y = Math.max(VIEWPORT_MARGIN, Math.min(y, vh - size - VIEWPORT_MARGIN));

  return { x, y };
}

function computeModalPosition(
  itemRect: DOMRect | null,
  modalW: number,
  modalH: number,
  vw: number,
  vh: number
) {
  if (vw <= 720 || !itemRect) {
    return {
      left: (vw - modalW) / 2,
      top: (vh - modalH) / 2,
    };
  }

  const isLeftHalf = itemRect.left + itemRect.width / 2 < vw / 2;
  let left = isLeftHalf ? itemRect.right + MODAL_GAP : itemRect.left - modalW - MODAL_GAP;
  left = Math.max(MODAL_MARGIN, Math.min(left, vw - modalW - MODAL_MARGIN));

  let top = itemRect.top + (itemRect.height - modalH) / 2;
  top = Math.max(MODAL_MARGIN, Math.min(top, vh - modalH - MODAL_MARGIN));

  return { left, top };
}

/**
 * Single-page white-studio fashion lookbook with isolated hover blur,
 * cursor-following 1:1 urban video preview, and a FLIP click-to-detail modal.
 */
export function FashionLookbook({
  articles,
  defaultStartTime = 2,
  onArticleOpen,
  onSizeSelect,
  className,
}: FashionLookbookProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [isDocking, setIsDocking] = useState(false);
  const [selectedSizes, setSelectedSizes] = useState<Record<string, string>>({});

  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const videoRefs = useRef<Map<string, HTMLVideoElement>>(new Map());
  const previewStageRef = useRef<HTMLDivElement | null>(null);
  const detailModalRef = useRef<HTMLElement | null>(null);
  const detailVideoSlotRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const targetPosRef = useRef({ x: 0, y: 0 });
  const currentPosRef = useRef({ x: 0, y: 0 });
  const rafIdRef = useRef<number | null>(null);
  const prevActiveIdRef = useRef<string | null>(null);
  const detailIdRef = useRef<string | null>(null);
  const hoveredIdRef = useRef<string | null>(null);

  detailIdRef.current = detailId;
  hoveredIdRef.current = hoveredId;

  const activeArticleId = detailId ?? hoveredId;
  const activeDetailArticle = detailId ? articles.find((a) => a.id === detailId) ?? null : null;

  const getArticle = useCallback(
    (id: string) => articles.find((a) => a.id === id),
    [articles]
  );

  const seekVideoToStart = useCallback(
    (id: string, video: HTMLVideoElement) => {
      const start = getSafeStartTime(getArticle(id), video, defaultStartTime);
      try {
        video.currentTime = start;
      } catch {
        // Ignore if metadata has not loaded yet
      }
    },
    [defaultStartTime, getArticle]
  );

  const stopTrackingLoop = useCallback(() => {
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const applyStageTransform = useCallback((x: number, y: number) => {
    const stage = previewStageRef.current;
    if (!stage) return;
    stage.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
  }, []);

  const tickPosition = useCallback(() => {
    if (detailIdRef.current !== null || hoveredIdRef.current === null) {
      rafIdRef.current = null;
      return;
    }

    const factor = prefersReducedMotion() ? 1 : 0.16;
    const dx = targetPosRef.current.x - currentPosRef.current.x;
    const dy = targetPosRef.current.y - currentPosRef.current.y;

    if (Math.abs(dx) < 0.25 && Math.abs(dy) < 0.25) {
      currentPosRef.current = { ...targetPosRef.current };
      applyStageTransform(currentPosRef.current.x, currentPosRef.current.y);
      rafIdRef.current = null;
      return;
    }

    currentPosRef.current = {
      x: currentPosRef.current.x + dx * factor,
      y: currentPosRef.current.y + dy * factor,
    };
    applyStageTransform(currentPosRef.current.x, currentPosRef.current.y);
    rafIdRef.current = requestAnimationFrame(tickPosition);
  }, [applyStageTransform]);

  const startTrackingLoop = useCallback(() => {
    if (rafIdRef.current === null && detailIdRef.current === null) {
      rafIdRef.current = requestAnimationFrame(tickPosition);
    }
  }, [tickPosition]);

  const positionModalForArticle = useCallback((buttonEl: HTMLButtonElement | null) => {
    const modal = detailModalRef.current;
    if (!modal) return;
    const { left, top } = computeModalPosition(
      buttonEl ? buttonEl.getBoundingClientRect() : null,
      modal.offsetWidth || 640,
      modal.offsetHeight || 440,
      window.innerWidth,
      window.innerHeight
    );
    modal.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
  }, []);

  // Sync video playback whenever activeArticleId changes without restarting on hover->detail dock
  useEffect(() => {
    const prevId = prevActiveIdRef.current;
    prevActiveIdRef.current = activeArticleId;

    for (const [videoId, video] of videoRefs.current.entries()) {
      if (videoId === activeArticleId) {
        const start = getSafeStartTime(getArticle(videoId), video, defaultStartTime);
        const switchedOrFresh = prevId !== videoId;
        if (switchedOrFresh || video.currentTime < start) {
          seekVideoToStart(videoId, video);
        }
        video.play().catch(() => {});
      } else {
        video.pause();
        seekVideoToStart(videoId, video);
      }
    }
  }, [activeArticleId, defaultStartTime, getArticle, seekVideoToStart]);

  const closeDetail = useCallback(() => {
    const closedId = detailIdRef.current;
    if (closedId === null) return;

    const modal = detailModalRef.current;
    const shouldRestoreFocus =
      modal && document.activeElement && modal.contains(document.activeElement);

    setIsDocking(false);
    setDetailId(null);
    setHoveredId(null);
    stopTrackingLoop();

    const stage = previewStageRef.current;
    if (stage) {
      stage.style.width = '';
      stage.style.height = '';
    }

    if (shouldRestoreFocus) {
      itemRefs.current.get(closedId)?.focus({ preventScroll: true });
    }
  }, [stopTrackingLoop]);

  const openDetail = useCallback(
    (article: LookbookArticle, buttonEl: HTMLButtonElement) => {
      stopTrackingLoop();

      const stage = previewStageRef.current;
      const slot = detailVideoSlotRef.current;
      if (!stage || !slot) return;

      const wasHoveringThis = hoveredIdRef.current === article.id;
      let fromRect: { left: number; top: number; width: number; height: number };

      if (wasHoveringThis) {
        fromRect = stage.getBoundingClientRect();
      } else {
        const btnRect = buttonEl.getBoundingClientRect();
        const fallbackSize = Math.min(260, window.innerWidth * 0.65);
        fromRect = {
          left: btnRect.left + (btnRect.width - fallbackSize) / 2,
          top: btnRect.top + (btnRect.height - fallbackSize) / 2,
          width: fallbackSize,
          height: fallbackSize,
        };
      }

      positionModalForArticle(buttonEl);
      const slotRect = slot.getBoundingClientRect();

      setIsDocking(false);
      setDetailId(article.id);
      setHoveredId(article.id);

      // Lock stage onto starting hover bounds before triggering FLIP transition to modal slot
      stage.style.width = `${fromRect.width}px`;
      stage.style.height = `${fromRect.height}px`;
      applyStageTransform(fromRect.left, fromRect.top);
      void stage.offsetWidth;

      if (!prefersReducedMotion()) {
        setIsDocking(true);
      }
      stage.style.width = `${slotRect.width}px`;
      stage.style.height = `${slotRect.height}px`;
      applyStageTransform(slotRect.left, slotRect.top);

      onArticleOpen?.(article);
      requestAnimationFrame(() => {
        closeButtonRef.current?.focus({ preventScroll: true });
      });
    },
    [applyStageTransform, onArticleOpen, positionModalForArticle, stopTrackingLoop]
  );

  // Global keyboard, resize, and blur lifecycle cleanup
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (detailIdRef.current !== null) {
        closeDetail();
      } else if (hoveredIdRef.current !== null) {
        stopTrackingLoop();
        setHoveredId(null);
      }
    };

    const handleResize = () => {
      if (detailIdRef.current === null) return;
      const buttonEl = itemRefs.current.get(detailIdRef.current) ?? null;
      positionModalForArticle(buttonEl);
      const slot = detailVideoSlotRef.current;
      const stage = previewStageRef.current;
      if (!slot || !stage) return;
      const slotRect = slot.getBoundingClientRect();
      setIsDocking(false);
      stage.style.width = `${slotRect.width}px`;
      stage.style.height = `${slotRect.height}px`;
      applyStageTransform(slotRect.left, slotRect.top);
    };

    const handleWindowBlur = () => {
      if (detailIdRef.current === null && hoveredIdRef.current !== null) {
        stopTrackingLoop();
        setHoveredId(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      stopTrackingLoop();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [applyStageTransform, closeDetail, positionModalForArticle, stopTrackingLoop]);

  const handlePointerHover = (
    articleId: string,
    clientX: number,
    clientY: number,
    pointerType: string
  ) => {
    if (detailIdRef.current !== null || pointerType === 'touch') return;

    const size = previewStageRef.current?.getBoundingClientRect().width || FALLBACK_PREVIEW_SIZE;
    const pos = computeHoverPreviewPosition(
      clientX,
      clientY,
      size,
      window.innerWidth,
      window.innerHeight
    );

    const wasHidden = hoveredIdRef.current === null;
    targetPosRef.current = pos;

    if (wasHidden) {
      currentPosRef.current = pos;
      applyStageTransform(pos.x, pos.y);
    } else {
      startTrackingLoop();
    }

    if (hoveredIdRef.current !== articleId) {
      setHoveredId(articleId);
    }
  };

  const handleItemFocus = (articleId: string, buttonEl: HTMLButtonElement) => {
    if (detailIdRef.current !== null || !buttonEl.matches(':focus-visible')) return;

    const size = previewStageRef.current?.getBoundingClientRect().width || FALLBACK_PREVIEW_SIZE;
    const pos = computeFocusPreviewPosition(
      buttonEl.getBoundingClientRect(),
      size,
      window.innerWidth,
      window.innerHeight
    );

    const wasHidden = hoveredIdRef.current === null;
    targetPosRef.current = pos;

    if (wasHidden) {
      currentPosRef.current = pos;
      applyStageTransform(pos.x, pos.y);
    } else {
      startTrackingLoop();
    }

    setHoveredId(articleId);
  };

  const detailSizes = activeDetailArticle?.sizes ?? DEFAULT_SIZES;
  const activeSelectedSize = activeDetailArticle
    ? selectedSizes[activeDetailArticle.id] ??
      (detailSizes.includes('M') ? 'M' : detailSizes[0])
    : 'M';

  const isPreviewVisible = activeArticleId !== null;
  const isDocked = detailId !== null;

  return (
    <main
      aria-label="Fashion Lookbook"
      className={cn(
        'grid min-h-[100dvh] w-full place-items-center bg-white px-[clamp(20px,5vw,72px)] py-[clamp(28px,4.5vw,64px)] dark:bg-[#0a0a0a]',
        className
      )}
    >
      <div
        className="grid w-full max-w-[660px] grid-cols-2 items-end gap-[clamp(16px,4vw,32px)] min-[900px]:max-w-[1240px] min-[900px]:grid-cols-4 min-[900px]:gap-[clamp(20px,3vw,56px)]"
      >
        {articles.map((article) => {
          const isActive = hoveredId === article.id;
          const showOverlay = isActive && detailId === null;

          return (
            <button
              key={article.id}
              ref={(el) => {
                if (el) itemRefs.current.set(article.id, el);
                else itemRefs.current.delete(article.id);
              }}
              type="button"
              data-look-id={article.id}
              aria-label={article.alt}
              onPointerEnter={(e) =>
                handlePointerHover(article.id, e.clientX, e.clientY, e.pointerType)
              }
              onPointerMove={(e) =>
                handlePointerHover(article.id, e.clientX, e.clientY, e.pointerType)
              }
              onPointerLeave={(e) => {
                if (detailIdRef.current !== null || e.pointerType === 'touch') return;
                if (hoveredIdRef.current === article.id) {
                  stopTrackingLoop();
                  setHoveredId(null);
                }
              }}
              onClick={(e) => {
                e.preventDefault();
                if (detailIdRef.current === article.id) {
                  closeDetail();
                  return;
                }
                openDetail(article, e.currentTarget);
              }}
              onFocus={(e) => handleItemFocus(article.id, e.currentTarget)}
              onBlur={() => {
                if (detailIdRef.current !== null) return;
                if (hoveredIdRef.current === article.id) {
                  stopTrackingLoop();
                  setHoveredId(null);
                }
              }}
              className="block w-full cursor-pointer appearance-none border-0 bg-transparent p-0 text-left [-webkit-tap-highlight-color:transparent] focus-visible:outline-[1.5px] focus-visible:outline-[#111111] focus-visible:outline-offset-8 dark:focus-visible:outline-white"
            >
              <span className="relative block w-full">
                <img
                  src={article.image}
                  alt={article.alt}
                  decoding="async"
                  loading="eager"
                  draggable={false}
                  className={cn(
                    'pointer-events-none block aspect-[2/3] w-full select-none object-contain object-bottom transition-[filter,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] will-change-[filter,opacity] [-webkit-user-drag:none] motion-reduce:transition-none',
                    isActive && 'opacity-72 blur-[5px]'
                  )}
                />

                <span
                  aria-hidden="true"
                  className={cn(
                    'pointer-events-none absolute inset-0 grid place-items-center transition-opacity duration-[220ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
                    showOverlay ? 'opacity-100' : 'opacity-0'
                  )}
                >
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 whitespace-nowrap text-[12px] leading-[1.2] font-normal tracking-[0.02em] text-[#111111] [text-shadow:0_1px_10px_rgba(255,255,255,0.9)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] dark:text-white dark:[text-shadow:0_1px_10px_rgba(0,0,0,0.85)] motion-reduce:transform-none motion-reduce:transition-none',
                      showOverlay ? 'translate-y-0' : 'translate-y-1'
                    )}
                  >
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 16 16"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="block flex-none drop-shadow-[0_1px_6px_rgba(255,255,255,0.9)] dark:drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]"
                    >
                      <path
                        d="M2.5 1.8L13.2 8.2L8.4 9.5L6.6 14.1L2.5 1.8Z"
                        fill="currentColor"
                      />
                    </svg>
                    <span>see more</span>
                  </span>
                </span>
              </span>

              <span className="pointer-events-none mt-3 flex select-none items-baseline justify-between gap-3 px-0.5 text-[12px] leading-[1.2] font-normal tracking-[0.01em] whitespace-nowrap">
                <span className="text-[#111111] dark:text-[#f5f5f5]">{article.code}</span>
                <span className="text-[#666666] tabular-nums dark:text-[#a1a1a1]">
                  {article.price}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Backdrop for active detail modal */}
      <div
        aria-hidden={!isDocked}
        onClick={closeDetail}
        className={cn(
          'fixed inset-0 z-[45] bg-white/35 transition-opacity duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] dark:bg-black/55 motion-reduce:transition-none',
          isDocked ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        )}
      />

      {/* Editorial detail modal (left 30% receives the docked transition video, right 70% displays specs) */}
      <section
        ref={detailModalRef}
        role="dialog"
        aria-modal="true"
        aria-hidden={!isDocked}
        aria-labelledby="lookbook-detail-title"
        className={cn(
          'fixed top-0 left-0 z-[55] grid h-[clamp(410px,50vh,460px)] w-[clamp(580px,47vw,680px)] grid-cols-[30%_70%] overflow-hidden border border-[#111111]/10 bg-white shadow-[0_32px_80px_rgba(0,0,0,0.14),0_4px_16px_rgba(0,0,0,0.05)] transition-opacity duration-[260ms] ease-[cubic-bezier(0.22,1,0.36,1)] dark:border-white/15 dark:bg-[#111111] dark:shadow-[0_32px_80px_rgba(0,0,0,0.65)] max-[720px]:h-[min(86dvh,640px)] max-[720px]:w-[min(92vw,420px)] max-[720px]:grid-cols-1 max-[720px]:grid-rows-[260px_1fr] motion-reduce:transition-none',
          isDocked ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0'
        )}
      >
        <div
          ref={detailVideoSlotRef}
          aria-hidden="true"
          className="h-full w-full bg-[#f7f7f7] dark:bg-[#1a1a1a]"
        />

        <div
          className={cn(
            'flex flex-col justify-between gap-3.5 overflow-y-auto p-[clamp(22px,2.4vw,34px)] transition-[opacity,transform] delay-[120ms] duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:translate-x-0 motion-reduce:transition-none',
            isDocked ? 'translate-x-0 opacity-100' : 'translate-x-2.5 opacity-0'
          )}
        >
          <header className="flex items-center justify-between">
            <span className="text-[11px] tracking-[0.04em] text-[#767676] dark:text-[#8e8e8e]">
              {activeDetailArticle?.code ?? ''}
            </span>
            <button
              ref={closeButtonRef}
              type="button"
              aria-label="Close detail"
              onClick={closeDetail}
              className="-m-1.5 inline-flex cursor-pointer appearance-none items-center justify-center border-0 bg-transparent p-1.5 text-[#111111] opacity-65 transition-opacity duration-150 hover:opacity-100 focus-visible:outline-[1.5px] focus-visible:outline-[#111111] focus-visible:outline-offset-2 dark:text-[#f5f5f5] dark:focus-visible:outline-white"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 14 14"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M2 2L12 12M12 2L2 12"
                  stroke="currentColor"
                  strokeWidth="1.25"
                  strokeLinecap="square"
                />
              </svg>
            </button>
          </header>

          <div className="flex items-baseline justify-between gap-4">
            <h2
              id="lookbook-detail-title"
              className="m-0 text-[19px] font-normal tracking-[-0.015em] text-[#111111] dark:text-[#f5f5f5]"
            >
              {activeDetailArticle?.title ?? ''}
            </h2>
            <span className="whitespace-nowrap text-[15px] text-[#111111] tabular-nums dark:text-[#f5f5f5]">
              {activeDetailArticle?.price ?? ''}
            </span>
          </div>

          <p className="m-0 max-w-[48ch] text-[12.5px] leading-[1.55] text-[#4a4a4a] dark:text-[#b5b5b5]">
            {activeDetailArticle?.description ?? ''}
          </p>

          <div className="flex flex-col border-t border-[#111111]/10 dark:border-white/10">
            <div className="grid grid-cols-[72px_1fr] gap-3 border-b border-[#111111]/10 py-[9px] text-[11.5px] leading-[1.45] dark:border-white/10">
              <span className="text-[#767676] dark:text-[#8e8e8e]">pieces</span>
              <ul className="m-0 flex list-none flex-col gap-0.5 p-0 text-[#111111] dark:text-[#f5f5f5]">
                {(activeDetailArticle?.pieces ?? []).map((piece) => (
                  <li key={piece}>{piece}</li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-[72px_1fr] gap-3 border-b border-[#111111]/10 py-[9px] text-[11.5px] leading-[1.45] dark:border-white/10">
              <span className="text-[#767676] dark:text-[#8e8e8e]">material</span>
              <span className="text-[#111111] dark:text-[#f5f5f5]">
                {activeDetailArticle?.material ?? ''}
              </span>
            </div>

            <div className="grid grid-cols-[72px_1fr] gap-3 border-b border-[#111111]/10 py-[9px] text-[11.5px] leading-[1.45] dark:border-white/10">
              <span className="text-[#767676] dark:text-[#8e8e8e]">fit</span>
              <span className="text-[#111111] dark:text-[#f5f5f5]">
                {activeDetailArticle?.fit ?? ''}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div role="radiogroup" aria-label="Select size" className="flex items-center gap-3.5">
              {detailSizes.map((size) => {
                const isSelected = size === activeSelectedSize;
                return (
                  <button
                    key={size}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => {
                      if (!activeDetailArticle) return;
                      setSelectedSizes((prev) => ({
                        ...prev,
                        [activeDetailArticle.id]: size,
                      }));
                      onSizeSelect?.(activeDetailArticle, size);
                    }}
                    className={cn(
                      'cursor-pointer appearance-none border-0 border-b px-px py-[3px] text-[11.5px] transition-colors duration-150',
                      isSelected
                        ? 'border-b-[#111111] text-[#111111] dark:border-b-white dark:text-white'
                        : 'border-b-transparent text-[#767676] hover:text-[#111111] dark:text-[#8e8e8e] dark:hover:text-white'
                    )}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Shared video stage: glides beside cursor on hover, FLIP-docks into modal slot on click */}
      <div
        ref={previewStageRef}
        aria-hidden={!isPreviewVisible}
        className={cn(
          'pointer-events-none fixed top-0 left-0',
          isDocked
            ? 'z-[60] aspect-auto will-change-[transform,width,height]'
            : 'z-50 aspect-square w-[clamp(230px,21vw,300px)] will-change-transform',
          isDocking &&
            'transition-[transform,width,height] duration-[460ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none'
        )}
      >
        <div
          className={cn(
            'relative h-full w-full overflow-hidden bg-white transition-[opacity,transform] duration-[210ms] ease-[cubic-bezier(0.22,1,0.36,1)] dark:bg-[#111111] motion-reduce:transform-none motion-reduce:transition-none',
            isDocked
              ? 'scale-100 opacity-100 shadow-none'
              : isPreviewVisible
                ? 'scale-100 opacity-100 shadow-[0_24px_60px_rgba(0,0,0,0.14),0_2px_10px_rgba(0,0,0,0.05)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.6)]'
                : 'scale-[0.93] opacity-0 shadow-[0_24px_60px_rgba(0,0,0,0.14),0_2px_10px_rgba(0,0,0,0.05)] dark:shadow-[0_24px_60px_rgba(0,0,0,0.6)]'
          )}
        >
          {articles.map((article) => {
            const isVideoActive = activeArticleId === article.id;

            return (
              <video
                key={article.id}
                ref={(el) => {
                  if (el) videoRefs.current.set(article.id, el);
                  else videoRefs.current.delete(article.id);
                }}
                src={article.video}
                muted
                playsInline
                preload="auto"
                aria-hidden="true"
                style={{
                  objectPosition: isDocked
                    ? 'center center'
                    : article.cropPosition || 'center 10%',
                }}
                onLoadedMetadata={(e) => {
                  seekVideoToStart(article.id, e.currentTarget);
                }}
                onTimeUpdate={(e) => {
                  const video = e.currentTarget;
                  const start = getSafeStartTime(article, video, defaultStartTime);
                  if (video.currentTime < start - 0.15) {
                    seekVideoToStart(article.id, video);
                    return;
                  }
                  if (
                    Number.isFinite(video.duration) &&
                    video.duration > start + 0.5 &&
                    video.currentTime >= video.duration - 0.15
                  ) {
                    seekVideoToStart(article.id, video);
                  }
                }}
                onEnded={(e) => {
                  const video = e.currentTarget;
                  seekVideoToStart(article.id, video);
                  if (activeArticleId === article.id) {
                    video.play().catch(() => {});
                  }
                }}
                className={cn(
                  'pointer-events-none absolute inset-0 h-full w-full object-cover transition-[opacity,object-position] duration-[140ms] ease-out motion-reduce:transition-none',
                  isDocked && 'duration-[460ms] ease-[cubic-bezier(0.22,1,0.36,1)]',
                  isVideoActive ? 'opacity-100' : 'opacity-0'
                )}
              />
            );
          })}
        </div>
      </div>
    </main>
  );
}

export default FashionLookbook;

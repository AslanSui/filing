import { ChevronLeft, ChevronRight, Lightbulb, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { CATEGORY_LABELS } from "@contracts/types";
import type { ArchiveFragment } from "@/types/archive";

type Props = {
  fragments: ArchiveFragment[];
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onOpen: (id: number) => void;
  onCapture: () => void;
  onDelete: (id: number) => Promise<void>;
  captureOpen: boolean;
  isLoading: boolean;
};

function normalizeAngle(angle: number) {
  return ((angle + 180) % 360 + 360) % 360 - 180;
}

function pageDate(date: Date) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "2-digit" }).format(date).toUpperCase();
}

export default function BookLamp({
  fragments,
  activeIndex,
  onActiveIndexChange,
  onOpen,
  onCapture,
  onDelete,
  captureOpen,
  isLoading,
}: Props) {
  const [dragAngle, setDragAngle] = useState(0);
  const [turns, setTurns] = useState(activeIndex);
  const lastIndex = useRef(activeIndex);
  const lastCount = useRef(fragments.length);
  const [isDragging, setIsDragging] = useState(false);
  const [pressed, setPressed] = useState(false);
  const startX = useRef(0);
  const startY = useRef(0);
  const canDelete = useRef(false);
  const gesture = useRef<"pending" | "horizontal" | "vertical">("pending");
  const trashRef = useRef<HTMLDivElement>(null);
  const [dragY, setDragY] = useState(0);
  const [showTrash, setShowTrash] = useState(false);
  const [overTrash, setOverTrash] = useState(false);
  const dragging = useRef(false);
  const suppressClick = useRef(false);
  const pageStep = fragments.length > 0 ? 360 / fragments.length : 360;
  const rotation = -turns * pageStep + dragAngle;
  const sheetsPerPage = fragments.length > 1 ? Math.max(1, Math.ceil(16 / fragments.length)) : 1;

  useEffect(() => {
    const count = fragments.length;
    if (count !== lastCount.current) {
      lastCount.current = count;
      lastIndex.current = activeIndex;
      setTurns(activeIndex);
      return;
    }
    if (!count || lastIndex.current === activeIndex) return;
    let delta = activeIndex - lastIndex.current;
    if (delta > count / 2) delta -= count;
    if (delta < -count / 2) delta += count;
    lastIndex.current = activeIndex;
    setTurns((value) => value + delta);
  }, [activeIndex, fragments.length]);

  function turnBy(delta: number) {
    const count = fragments.length;
    if (count < 2) return;
    const next = ((activeIndex + delta) % count + count) % count;
    lastIndex.current = next;
    setTurns((value) => value + delta);
    onActiveIndexChange(next);
  }

  function pointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || fragments.length === 0) return;
    startX.current = event.clientX;
    startY.current = event.clientY;
    canDelete.current = !!(event.target as Element).closest(".archive-page.is-active");
    gesture.current = "pending";
    dragging.current = true;
    setIsDragging(true);
  }

  function pointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!dragging.current) return;
    const dx = event.clientX - startX.current;
    const dy = event.clientY - startY.current;
    if (gesture.current === "pending" && Math.max(Math.abs(dx), Math.abs(dy)) > 8) {
      gesture.current = canDelete.current && dy < 0 && Math.abs(dy) > Math.abs(dx) ? "vertical" : "horizontal";
    }
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 8 && !event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (gesture.current === "vertical") {
      setShowTrash(true);
      setDragY(Math.min(0, dy));
      const rect = trashRef.current?.getBoundingClientRect();
      setOverTrash(!!rect && event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom);
    } else if (gesture.current === "horizontal") {
      setDragAngle(dx * 0.25);
    }
  }

  function pointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (!dragging.current) return;
    dragging.current = false;
    setIsDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    const moved = Math.max(Math.abs(event.clientX - startX.current), Math.abs(event.clientY - startY.current)) > 8;
    suppressClick.current = moved;
    const distance = event.clientX - startX.current;
    const rect = trashRef.current?.getBoundingClientRect();
    const droppedInTrash = !!rect && event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    setDragAngle(0);
    if (event.type !== "pointercancel" && gesture.current === "vertical" && droppedInTrash && fragments[activeIndex] && window.confirm("Delete this page and its conversation? This cannot be undone.")) {
      void onDelete(fragments[activeIndex].id).catch(() => window.alert("The page could not be deleted. Please try again."));
    } else if (event.type !== "pointercancel" && gesture.current === "horizontal" && Math.abs(distance) > 35) turnBy(distance < 0 ? 1 : -1);
    setDragY(0);
    setShowTrash(false);
    setOverTrash(false);
    window.setTimeout(() => { suppressClick.current = false; }, 0);
  }

  function selectPage(fragment: ArchiveFragment, index: number) {
    if (suppressClick.current) return;
    if (index === activeIndex) onOpen(fragment.id);
    else {
      let delta = index - activeIndex;
      if (delta > fragments.length / 2) delta -= fragments.length;
      if (delta < -fragments.length / 2) delta += fragments.length;
      turnBy(delta);
    }
  }

  const ringStyle = {
    "--ring-rotation": `${rotation}deg`,
  } as CSSProperties;

  return (
    <div className={`lamp-composition ${captureOpen || pressed ? "is-lit" : ""}`}>
      <div className="lamp-aura" aria-hidden="true" />
      <div
        className={`archive-stage ${isDragging ? "is-dragging" : ""}`}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onPointerCancel={pointerUp}
        aria-label="Swipe through your idea pages"
      >
        <div className="spindle" aria-hidden="true"><span /><i /><b /></div>
        <div ref={trashRef} className={`page-trash ${showTrash ? "is-visible" : ""} ${overTrash ? "is-over" : ""}`} aria-hidden="true"><Trash2 size={25} /><span>Drop to delete</span></div>
        <div className="carousel-viewport">
          <div className="carousel-ring" style={ringStyle}>
            {fragments.flatMap((fragment, index) =>
              Array.from({ length: sheetsPerPage - 1 }, (_, sheet) => (
                <span
                  className="translucent-sheet"
                  key={`${fragment.id}-sheet-${sheet}`}
                  style={{ "--page-angle": `${(index + (sheet + 1) / sheetsPerPage) * pageStep}deg` } as CSSProperties}
                  aria-hidden="true"
                />
              )),
            )}
            {fragments.map((fragment, index) => {
              const isActive = index === activeIndex;
              const facingAngle = normalizeAngle(index * pageStep + rotation);
              const style = {
                "--page-angle": `${index * pageStep}deg`,
                "--page-shade": Math.abs(facingAngle) / 180,
                "--drag-y": isActive ? `${dragY}px` : "0px",
              } as CSSProperties;
              return (
                <button
                  className={`archive-page category-${fragment.category} ${isActive ? "is-active" : ""}`}
                  style={style}
                  key={fragment.id}
                  onClick={() => selectPage(fragment, index)}
                  tabIndex={isActive ? 0 : -1}
                  aria-label={isActive ? `Open idea: ${fragment.content.slice(0, 40)}` : `Bring page ${index + 1} to front`}
                >
                  <span className="paper-grain" aria-hidden="true" />
                  <span className="page-binding" aria-hidden="true"><i /><i /><i /></span>
                  <span className="page-topline">
                    <span className="page-category"><i />{CATEGORY_LABELS[fragment.category]}</span>
                    <time>{pageDate(fragment.createdAt)}</time>
                  </span>
                  <span className="page-content">{fragment.content}</span>
                  <span className="page-context">
                    <small>THE MOMENT</small>
                    {fragment.triggerContext || "No context captured. That is okay."}
                  </span>
                  <span className="page-footer">
                    <span>{isActive ? "TAP TO OPEN" : "TAP TO FACE FRONT"}</span>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {isLoading && (
          <div className="archive-loading" role="status">
            <span className="loading-sheet" />
            <p>Opening your archive…</p>
          </div>
        )}
        {!isLoading && fragments.length === 0 && (
          <div className="archive-empty">
            <p>No pages yet.</p>
            <span>Light the bulb below to keep your first thought.</span>
          </div>
        )}

        <div className="book-base" aria-hidden="true">
          <div className="book-half book-left"><span /></div>
          <div className="book-half book-right"><span /></div>
          <i />
        </div>

        {fragments.length > 1 && (
          <>
            <button
              className="turn-button turn-prev"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => turnBy(-1)}
              aria-label="Previous idea page"
            ><ChevronLeft size={22} aria-hidden="true" /></button>
            <button
              className="turn-button turn-next"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => turnBy(1)}
              aria-label="Next idea page"
            ><ChevronRight size={22} aria-hidden="true" /></button>
          </>
        )}
      </div>

      <div className="capture-dock">
        <button
          className="bulb-button"
          onClick={onCapture}
          onPointerDown={() => setPressed(true)}
          onPointerUp={() => setPressed(false)}
          onPointerCancel={() => setPressed(false)}
          onPointerLeave={() => setPressed(false)}
          aria-label="Light the bulb and capture a new idea"
        >
          <span className="bulb-halo" aria-hidden="true" />
          <Lightbulb size={39} strokeWidth={1.35} aria-hidden="true" />
        </button>
        <button className="capture-label" onClick={onCapture}>
          <span>Catch a thought</span>
        </button>
      </div>
    </div>
  );
}

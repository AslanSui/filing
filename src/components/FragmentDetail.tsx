import { ArrowUp, GitBranch, Lightbulb, LoaderCircle, RotateCcw, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { CATEGORY_LABELS } from "@contracts/types";
import type { Convergence } from "@contracts/types";
import { trpc } from "@/providers/trpc";
import MindMapView from "./MindMapView";

type Props = {
  fragmentId: number;
  ownerKey: string;
  onClose: () => void;
  onDeleted: () => void;
  onOpenRelated: (id: number) => void;
};

export default function FragmentDetail({ fragmentId, ownerKey, onClose, onDeleted, onOpenRelated }: Props) {
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [view, setView] = useState<"diverge" | "converge">("diverge");
  const [result, setResult] = useState<Convergence | null>(null);
  const [resultDegraded, setResultDegraded] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const conversationEnd = useRef<HTMLDivElement>(null);
  const utils = trpc.useUtils();
  const detail = trpc.fragments.get.useQuery({ id: fragmentId, ownerKey });
  const related = trpc.fragments.related.useQuery({ id: fragmentId, ownerKey });
  const fragment = detail.data?.fragment;
  const turns = detail.data?.turns ?? [];

  useEffect(() => {
    setReason("");
    setMessage("");
    setNotice("");
    setView("diverge");
    setResult(null);
    setConfirmDelete(false);
  }, [fragmentId]);

  useEffect(() => {
    if (fragment?.categoryReason && !reason) setReason(fragment.categoryReason);
  }, [fragment?.categoryReason, reason]);

  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", keydown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", keydown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  useEffect(() => {
    if (!turns.length) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    conversationEnd.current?.scrollIntoView({ block: "nearest", behavior: reducedMotion ? "auto" : "smooth" });
  }, [turns.length]);

  const diverge = trpc.fragments.diverge.useMutation({
    onSuccess: async (response) => {
      setNotice(response.notice ?? "");
      setMessage("");
      await detail.refetch();
    },
    onError: (error) => setNotice(error.message || "The next question did not arrive. Please try again."),
  });

  const converge = trpc.fragments.converge.useMutation({
    onSuccess: async (response) => {
      setResult(response.result);
      setResultDegraded(response.degraded);
      setNotice(response.notice ?? "");
      setView("converge");
      await utils.fragments.list.invalidate({ ownerKey });
    },
    onError: (error) => setNotice(error.message || "The map could not be created. Please try again."),
  });

  const remove = trpc.fragments.delete.useMutation({
    onSuccess: async () => {
      await utils.fragments.list.invalidate({ ownerKey });
      onDeleted();
    },
    onError: (error) => setNotice(error.message || "The page was not deleted. Please try again."),
  });

  function startDivergence(event: FormEvent) {
    event.preventDefault();
    if (!reason.trim()) {
      setNotice("One sentence is enough. Your reason helps the next question meet the idea where you are.");
      return;
    }
    setNotice("");
    diverge.mutate({ id: fragmentId, ownerKey, categoryReason: reason });
  }

  function sendMessage(event: FormEvent) {
    event.preventDefault();
    if (!message.trim() || diverge.isPending) return;
    setNotice("");
    diverge.mutate({ id: fragmentId, ownerKey, message });
  }

  function openSavedConvergence() {
    if (!fragment?.summary || !fragment.mindMap || !fragment.nextSteps) return;
    setResult({ summary: fragment.summary, mindMap: fragment.mindMap, nextSteps: fragment.nextSteps });
    setResultDegraded(false);
    setNotice("");
    setView("converge");
  }

  function confirmRemove() {
    if (confirmDelete) remove.mutate({ id: fragmentId, ownerKey });
    else setConfirmDelete(true);
  }

  return (
    <div className="modal-backdrop detail-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="detail-dialog" role="dialog" aria-modal="true" aria-labelledby="detail-title">
        <header className="dialog-header detail-header">
          <div className="dialog-brand"><Lightbulb size={18} aria-hidden="true" /><span>ONE PAGE</span></div>
          <div className="detail-header-actions">
            <button className="icon-button" onClick={confirmRemove} disabled={remove.isPending} aria-label={confirmDelete ? "Confirm page deletion" : "Delete this page"}>
              <Trash2 size={18} />
            </button>
            <button className="icon-button" onClick={onClose} aria-label="Close idea"><X size={20} /></button>
          </div>
        </header>

        {confirmDelete && (
          <div className="delete-confirm" role="alert">
            <span>This page and its unfolding conversation will be deleted.</span>
            <button onClick={() => remove.mutate({ id: fragmentId, ownerKey })} disabled={remove.isPending}>Delete page</button>
            <button onClick={() => setConfirmDelete(false)}>Keep it</button>
          </div>
        )}

        {detail.isLoading && (
          <div className="detail-loading" role="status"><LoaderCircle className="spin" size={24} /><p>Opening this page…</p></div>
        )}
        {detail.isError && (
          <div className="detail-loading" role="alert">
            <p>This page could not be opened.</p>
            <button className="secondary-action" onClick={() => detail.refetch()}><RotateCcw size={17} />Try again</button>
          </div>
        )}

        {fragment && view === "converge" && result && (
          <MindMapView result={result} degraded={resultDegraded} notice={notice} onBack={() => setView("diverge")} />
        )}

        {fragment && view === "diverge" && (
          <div className="detail-content">
            <article className={`original-fragment category-${fragment.category}`}>
              <div className="original-meta">
                <span className="page-category"><i />{CATEGORY_LABELS[fragment.category]}</span>
                <time>{new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric" }).format(fragment.createdAt)}</time>
              </div>
              <h1 id="detail-title">{fragment.content}</h1>
              <div className="original-context-grid">
                <div><span>TRIGGER CONTEXT</span><p>{fragment.triggerContext || "Not captured"}</p></div>
                <div><span>WHY IT MATTERED</span><p>{fragment.significance || "Not captured"}</p></div>
              </div>
            </article>

            {!!related.data?.length && (
              <section className="related-ideas" aria-label="Possibly related ideas">
                <span className="micro-label">POSSIBLY RELATED</span>
                <p>These pages share words with this idea. Explore any connection that feels useful.</p>
                {related.data.map((idea) => (
                  <button key={idea.id} onClick={() => onOpenRelated(idea.id)}>{idea.content}</button>
                ))}
              </section>
            )}

            {turns.length === 0 ? (
              <form className="reason-form" onSubmit={startDivergence}>
                <span className="micro-label">BEFORE WE UNFOLD</span>
                <h2>What made this feel like “{CATEGORY_LABELS[fragment.category]}” to you?</h2>
                <p>There is no correct answer. Your reason guides the conversation and is saved as a clue for improving filing later.</p>
                <label>
                  <span className="sr-only">Why you chose this category</span>
                  <textarea
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    placeholder="For example: the subject is academic, but it began with a song and a feeling of recognition…"
                    rows={3}
                    maxLength={1200}
                  />
                </label>
                {notice && <p className="notice" role="status">{notice}</p>}
                <button className="primary-action" type="submit" disabled={diverge.isPending}>
                  {diverge.isPending ? "Finding the first question…" : "Begin unfolding"}
                  {!diverge.isPending && <GitBranch size={19} />}
                </button>
              </form>
            ) : (
              <section className="divergence-section" aria-label="Unfolding conversation">
                <div className="divergence-toolbar">
                  <div><span className="micro-label">DIVERGENCE</span><p>No conclusion yet. Let the thought grow a little.</p></div>
                  <button className="converge-button" onClick={() => converge.mutate({ id: fragmentId, ownerKey })} disabled={converge.isPending}>
                    <GitBranch size={17} />{converge.isPending ? "Gathering threads…" : "Gather into a map"}
                  </button>
                </div>
                {fragment.summary && fragment.mindMap && fragment.nextSteps && (
                  <button className="saved-convergence" onClick={openSavedConvergence}>View the saved map</button>
                )}
                <div className="conversation" aria-live="polite">
                  {turns.map((turn) => (
                    <div className={`conversation-turn ${turn.role}`} key={turn.id}>
                      <span>{turn.role === "assistant" ? "FILING ASKS" : "I WROTE"}</span>
                      <p>{turn.content}</p>
                    </div>
                  ))}
                  {diverge.isPending && <div className="thinking" role="status"><i /><i /><i /><span>Finding the next question</span></div>}
                  <div ref={conversationEnd} />
                </div>
                {notice && <p className="notice" role="status">{notice}</p>}
                <form className="reply-form" onSubmit={sendMessage}>
                  <label>
                    <span className="sr-only">Keep writing your thoughts</span>
                    <textarea
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      placeholder="Follow the question. Write whatever surfaces…"
                      rows={2}
                      maxLength={3000}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                          event.preventDefault();
                          sendMessage(event);
                        }
                      }}
                    />
                  </label>
                  <button type="submit" disabled={!message.trim() || diverge.isPending} aria-label="Send and keep unfolding"><ArrowUp size={21} /></button>
                </form>
                <small className="reply-hint">Ctrl / ⌘ + Enter to send</small>
              </section>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

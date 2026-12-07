import { ArrowLeft, ArrowRight, BookOpen, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { CATEGORIES, CATEGORY_LABELS } from "@contracts/types";
import type { Category } from "@contracts/types";
import { trpc } from "@/providers/trpc";

const categoryHints: Record<Category, string> = {
  life: "Daily moments, relationships & feelings",
  work: "Projects, collaboration & making",
  study: "Questions, reading & discovery",
  growth: "Habits, choices & self-understanding",
};

type Props = {
  open: boolean;
  ownerKey: string;
  onClose: () => void;
  onCreated: (id: number) => void;
};

export default function CaptureDialog({ open, ownerKey, onClose, onCreated }: Props) {
  const [step, setStep] = useState<1 | 2>(1);
  const [content, setContent] = useState("");
  const [triggerContext, setTriggerContext] = useState("");
  const [significance, setSignificance] = useState("");
  const [category, setCategory] = useState<Category | null>(null);
  const [error, setError] = useState("");
  const ideaRef = useRef<HTMLTextAreaElement>(null);
  const utils = trpc.useUtils();

  const create = trpc.fragments.create.useMutation({
    onSuccess: async (fragment) => {
      if (!fragment) return;
      await utils.fragments.list.invalidate({ ownerKey });
      onCreated(fragment.id);
      setStep(1);
      setContent("");
      setTriggerContext("");
      setSignificance("");
      setCategory(null);
      setError("");
    },
    onError: (mutationError) => setError(mutationError.message || "This page could not be saved. Please try again."),
  });

  useEffect(() => {
    if (!open) return;
    setError("");
    window.setTimeout(() => ideaRef.current?.focus(), 80);
    function keydown(event: KeyboardEvent) {
      if (event.key === "Escape" && !create.isPending) onClose();
    }
    document.addEventListener("keydown", keydown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", keydown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose, create.isPending]);

  if (!open) return null;

  function toFiling(event: FormEvent) {
    event.preventDefault();
    if (!content.trim()) {
      setError("Write the thought first. You can decide where it belongs later.");
      ideaRef.current?.focus();
      return;
    }
    setError("");
    setStep(2);
  }

  function fileFragment() {
    if (!category) {
      setError("Choose the closest place for now. Filing is not a final judgment.");
      return;
    }
    setError("");
    create.mutate({ ownerKey, content, triggerContext, significance, category });
  }

  return (
    <div className="modal-backdrop capture-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !create.isPending) onClose();
    }}>
      <section className="capture-dialog" role="dialog" aria-modal="true" aria-labelledby="capture-title">
        <header className="dialog-header">
          <div className="dialog-brand"><BookOpen size={18} aria-hidden="true" /><span>FILING</span></div>
          <button className="icon-button" onClick={onClose} disabled={create.isPending} aria-label="Close capture"><X size={20} /></button>
        </header>

        <div className="capture-progress" aria-label={`Capture flow, step ${step} of 2`}>
          <span className="is-current" /><span className={step === 2 ? "is-current" : ""} />
          <small>{step === 1 ? "CAPTURE FIRST" : "FILE SECOND"}</small>
        </div>

        {step === 1 ? (
          <form className="capture-form" onSubmit={toFiling}>
            <div className="capture-intro">
              <span className="micro-label">A THOUGHT JUST FLASHED</span>
              <h2 id="capture-title">Catch it first.<br />Shape it later.</h2>
              <p>It does not need to be complete or correct. Keep the details that disappear fastest.</p>
            </div>

            <label className="capture-field capture-field-main">
              <span>What is the idea?</span>
              <textarea
                ref={ideaRef}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="The thought that just flashed was…"
                rows={4}
                maxLength={4000}
                required
              />
            </label>
            <div className="capture-secondary-fields">
              <label className="capture-field">
                <span>What were you doing or seeing?</span>
                <textarea
                  value={triggerContext}
                  onChange={(event) => setTriggerContext(event.target.value)}
                  placeholder="An image, a sentence, the road you were on…"
                  rows={2}
                  maxLength={2000}
                />
              </label>
              <label className="capture-field">
                <span>Why did it matter in that moment?</span>
                <textarea
                  value={significance}
                  onChange={(event) => setSignificance(event.target.value)}
                  placeholder="Stay close to the feeling. No summary needed."
                  rows={2}
                  maxLength={2000}
                />
              </label>
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary-action" type="submit">
              Done writing <ArrowRight size={19} aria-hidden="true" />
            </button>
          </form>
        ) : (
          <div className="filing-step">
            <button className="text-button" onClick={() => { setStep(1); setError(""); }} disabled={create.isPending}>
              <ArrowLeft size={17} aria-hidden="true" /> Back to the thought
            </button>
            <div className="capture-intro">
              <span className="micro-label">FILE IT, WITHOUT JUDGMENT</span>
              <h2 id="capture-title">Where should this page live?</h2>
              <p>A category is a bookmark, not a conclusion. Pick what feels closest now.</p>
            </div>
            <blockquote className="capture-excerpt">{content}</blockquote>
            <div className="category-grid" role="radiogroup" aria-label="Idea category">
              {CATEGORIES.map((item) => (
                <button
                  type="button"
                  role="radio"
                  aria-checked={category === item}
                  className={`category-choice category-${item} ${category === item ? "is-selected" : ""}`}
                  key={item}
                  onClick={() => { setCategory(item); setError(""); }}
                >
                  <span><i />{CATEGORY_LABELS[item]}</span>
                  <small>{categoryHints[item]}</small>
                </button>
              ))}
            </div>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="primary-action" onClick={fileFragment} disabled={create.isPending}>
              {create.isPending ? "Adding to your book…" : "Add to the book"}
              {!create.isPending && <BookOpen size={19} aria-hidden="true" />}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

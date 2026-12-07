import { ArrowLeft, Check, Copy, Sparkles } from "lucide-react";
import { useState } from "react";
import type { Convergence } from "@contracts/types";

type Props = {
  result: Convergence;
  degraded: boolean;
  notice?: string;
  onBack: () => void;
};

export default function MindMapView({ result, degraded, notice, onBack }: Props) {
  const [copied, setCopied] = useState(false);

  async function copySummary() {
    const text = `${result.summary}\n\nYou might continue:\n${result.nextSteps.map((step) => `· ${step}`).join("\n")}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="convergence-view" aria-label="Gathered idea map">
      <button className="text-button convergence-back" onClick={onBack}>
        <ArrowLeft size={17} aria-hidden="true" />
        Keep unfolding
      </button>
      <div className="convergence-heading">
        <span className="micro-label"><Sparkles size={14} aria-hidden="true" /> CONVERGENCE</span>
        <h2>Gather the scattered threads, gently.</h2>
      </div>
      {notice && <p className="notice" role="status">{notice}</p>}
      {degraded && <p className="degraded-note">A basic outline is shown for now. You can gather again when AI is available.</p>}

      <div className="summary-sheet">
        <span className="micro-label">DETAILED SUMMARY</span>
        <p>{result.summary}</p>
        <button className="copy-button" onClick={copySummary} aria-label="Copy summary and next steps">
          {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
          {copied ? "Copied" : "Copy summary"}
        </button>
      </div>

      <div className="mind-map" aria-label={`Mind map: ${result.mindMap.center}`}>
        <div className="mind-map-center">{result.mindMap.center}</div>
        <div className="mind-map-branches">
          {result.mindMap.branches.map((branch, index) => (
            <div className="mind-branch" key={`${branch.title}-${index}`}>
              <span className="branch-line" aria-hidden="true" />
              <h3>{branch.title}</h3>
              <ul>
                {branch.leaves.map((leaf, leafIndex) => <li key={`${leaf}-${leafIndex}`}>{leaf}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="next-steps">
        <span className="micro-label">YOU MAY CONTINUE, OR STOP HERE</span>
        <ol>
          {result.nextSteps.map((step, index) => <li key={step}><span>0{index + 1}</span>{step}</li>)}
        </ol>
      </div>
    </section>
  );
}

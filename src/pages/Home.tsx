import { RotateCcw } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import BookLamp from "@/components/BookLamp";
import CaptureDialog from "@/components/CaptureDialog";
import FragmentDetail from "@/components/FragmentDetail";
import { getOwnerKey } from "@/lib/owner";
import { trpc } from "@/providers/trpc";
import "../App.css";

export default function Home() {
  const ownerKey = useMemo(getOwnerKey, []);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [captureOpen, setCaptureOpen] = useState(false);
  const archive = trpc.fragments.list.useQuery({ ownerKey });
  const utils = trpc.useUtils();
  const remove = trpc.fragments.delete.useMutation();
  const fragments = archive.data ?? [];
  const activeIndex = Math.max(0, fragments.findIndex((fragment) => fragment.id === activeId));

  const closeCapture = useCallback(() => setCaptureOpen(false), []);
  const closeDetail = useCallback(() => setSelectedId(null), []);

  function changePage(index: number) {
    const next = fragments[index];
    if (next) setActiveId(next.id);
  }

  function created(id: number) {
    setActiveId(id);
    setCaptureOpen(false);
  }

  return (
    <main className={`archive-app ${captureOpen ? "is-capturing" : ""}`}>
      <header className="archive-header">
        <div className="archive-count" aria-label={`${fragments.length} saved pages`}>
          <span>{String(fragments.length).padStart(2, "0")}</span>
          <small>SAVED PAGES</small>
        </div>
      </header>

      {archive.isError ? (
        <div className="archive-error" role="alert">
          <h1>The book light is out.</h1>
          <p>{archive.error.message || "The archive connection was interrupted. Please reopen it."}</p>
          <button className="secondary-action" onClick={() => archive.refetch()}><RotateCcw size={17} />Reconnect</button>
        </div>
      ) : (
        <BookLamp
          fragments={fragments}
          activeIndex={activeIndex}
          onActiveIndexChange={changePage}
          onOpen={setSelectedId}
          onCapture={() => setCaptureOpen(true)}
          onDelete={async (id) => {
            await remove.mutateAsync({ id, ownerKey });
            await utils.fragments.list.invalidate({ ownerKey });
          }}
          captureOpen={captureOpen}
          isLoading={archive.isLoading}
        />
      )}

      <p className="privacy-note">PRIVATE ARCHIVE · THIS BROWSER IDENTITY ONLY</p>

      <CaptureDialog open={captureOpen} ownerKey={ownerKey} onClose={closeCapture} onCreated={created} />
      {selectedId !== null && (
        <FragmentDetail fragmentId={selectedId} ownerKey={ownerKey} onClose={closeDetail} onDeleted={closeDetail} onOpenRelated={setSelectedId} />
      )}
    </main>
  );
}

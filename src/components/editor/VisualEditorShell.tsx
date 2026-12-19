'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';

const PANEL_STORAGE_KEY = 'mindraxia-editor-panel-open';

interface VisualEditorShellProps {
  header: ReactNode;
  documentPane: ReactNode;
  sidePanel: ReactNode;
  renderHeader?: (opts: { onOpenMobilePanel: () => void; mobilePanelOpen: boolean }) => ReactNode;
  mobilePanelOpen?: boolean;
  onMobilePanelOpen?: () => void;
  onMobilePanelClose?: () => void;
}

export default function VisualEditorShell({
  header,
  documentPane,
  sidePanel,
  renderHeader,
  mobilePanelOpen = false,
  onMobilePanelOpen,
  onMobilePanelClose,
}: VisualEditorShellProps) {
  const [panelOpen, setPanelOpen] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = localStorage.getItem(PANEL_STORAGE_KEY);
    if (saved === 'false') setPanelOpen(false);
  }, []);

  const toggleDesktopPanel = useCallback(() => {
    setPanelOpen((prev) => {
      const next = !prev;
      localStorage.setItem(PANEL_STORAGE_KEY, String(next));
      return next;
    });
  }, []);

  const headerNode = renderHeader
    ? renderHeader({ onOpenMobilePanel: () => onMobilePanelOpen?.(), mobilePanelOpen })
    : header;

  return (
    <div
      className="-mx-4 flex min-h-[calc(100vh-5.5rem)] flex-col sm:-mx-6 lg:-mx-8"
      style={{ backgroundColor: 'rgba(10, 10, 24, 0.6)' }}
    >
      {headerNode}

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="min-w-0 flex-1">{documentPane}</div>

        {panelOpen ? (
          <div className="hidden h-full shrink-0 lg:flex lg:flex-col">
            <div className="flex justify-end border-b px-2 py-1" style={{ borderColor: 'var(--border-glow)' }}>
              <button
                type="button"
                onClick={toggleDesktopPanel}
                className="text-xs text-text-muted hover:text-star-cyan"
              >
                Ocultar panel
              </button>
            </div>
            {sidePanel}
          </div>
        ) : (
          <button
            type="button"
            onClick={toggleDesktopPanel}
            className="hidden border-l px-2 text-xs text-text-muted hover:text-star-cyan lg:block"
            style={{ borderColor: 'var(--border-glow)' }}
          >
            Panel →
          </button>
        )}
      </div>

      {mobilePanelOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={() => onMobilePanelClose?.()}
            aria-hidden
          />
          <div className="fixed inset-y-0 right-0 z-50 flex w-[min(100%,22rem)] lg:hidden">{sidePanel}</div>
        </>
      )}
    </div>
  );
}
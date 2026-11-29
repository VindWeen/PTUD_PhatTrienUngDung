import React, { useEffect, useId, useRef, useState } from 'react';
import { HelpCircle, X } from 'lucide-react';
import InDialogTour from '../../tour/InDialogTour';

export default function VaultDialog({ open, onClose, title, subtitle, maxWidth, drawer, drawerTourSteps, children }) {
  const ref = useRef(null);
  const titleId = useId();
  const [tourOpen, setTourOpen] = useState(false);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  useEffect(() => {
    if (!open || !drawerTourSteps?.length) {
      setTourOpen(false);
    }
  }, [open, drawerTourSteps]);

  return (
    <dialog
      ref={ref}
      className={"vault-modal" + (drawer ? " achievement-drawer" : maxWidth ? " " + maxWidth : "")}
      aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); onClose(event); }}
      onClick={e => { if (e.target === e.currentTarget) onClose(e); }}
    >
      <div className="vault-modal-heading">
        <div><h2 id={titleId}>{title}</h2>{subtitle && <p className="vault-meta">{subtitle}</p>}</div>
        <div className="flex items-center gap-2 shrink-0">
          {drawerTourSteps?.length > 0 && (
            <button
              type="button"
              className="soft-btn-secondary !px-2.5"
              aria-label="Hướng dẫn trong khung này"
              aria-pressed={tourOpen}
              title="Hướng dẫn nhanh"
              onClick={() => setTourOpen(prev => !prev)}
            >
              <HelpCircle size={18} />
            </button>
          )}
          <button type="button" className="soft-btn-secondary" aria-label="Đóng" onClick={onClose}>
            <X size={20} />
          </button>
        </div>
      </div>
      <div className="vault-modal-body">
        {children}
        {drawerTourSteps?.length > 0 && (
          <InDialogTour
            dialogRef={ref}
            steps={drawerTourSteps}
            active={tourOpen && open}
            onClose={() => setTourOpen(false)}
          />
        )}
      </div>
    </dialog>
  );
}

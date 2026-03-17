import { useEffect, useRef, useState } from "react";
import styles from "../../styles/dashboard/Dashboard.module.css";

export default function BottomSheet({ open, title, ariaLabel, onClose, children, footer }) {
  const [closing, setClosing] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const timersRef = useRef(null);
  const dragRef = useRef({ active: false, startY: 0, startOffset: 0 });

  const close = () => {
    if (closing) return;
    setClosing(true);
    if (timersRef.current) clearTimeout(timersRef.current);
    timersRef.current = setTimeout(() => {
      setClosing(false);
      setDragY(0);
      onClose?.();
    }, 220);
  };

  useEffect(() => {
    return () => {
      if (timersRef.current) clearTimeout(timersRef.current);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setClosing(false);
      setDragY(0);
    }
  }, [open]);

  const onPointerDown = (e) => {
    dragRef.current.active = true;
    dragRef.current.startY = e.clientY;
    dragRef.current.startOffset = dragY;
    setDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const onPointerMove = (e) => {
    if (!dragRef.current.active) return;
    const delta = e.clientY - dragRef.current.startY;
    const next = Math.min(520, Math.max(0, dragRef.current.startOffset + delta));
    setDragY(next);
  };

  const onPointerUp = () => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    setDragging(false);
    if (dragY > 140) {
      close();
      return;
    }
    setDragY(0);
  };

  if (!open) return null;

  return (
    <div
      className={[
        styles.infoOverlay,
        closing ? styles.closing : styles.open,
      ].join(" ")}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel || title}
      onClick={close}
    >
      <div
        className={[
          styles.infoSheet,
          closing ? styles.sheetClosing : styles.sheetOpen,
          dragging ? styles.dragging : "",
        ].join(" ")}
        style={{ transform: `translateY(${dragY}px)` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className={styles.sheetHandle}
          aria-hidden="true"
          role="button"
          tabIndex={-1}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />

        <div className={styles.infoHead}>
          <div className={styles.infoTitle}>{title}</div>
        </div>

        {children}

        {footer ? <div className={styles.infoFoot}>{footer}</div> : null}
      </div>
    </div>
  );
}


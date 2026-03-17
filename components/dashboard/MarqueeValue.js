import { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../styles/dashboard/Dashboard.module.css";

export default function MarqueeValue({ text, className, ariaLabel }) {
  const containerRef = useRef(null);
  const measureRef = useRef(null);
  const [marquee, setMarquee] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    const measureEl = measureRef.current;
    if (!el || !measureEl) return;

    const check = () => {
      // Measure true text width in a hidden span (more reliable with flex + ellipsis).
      const needs = measureEl.scrollWidth > el.clientWidth + 4;
      setMarquee(needs);
    };

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(check) : null;
    if (ro) {
      ro.observe(el);
      ro.observe(measureEl);
    }

    // Defer once so fonts/layout settle (Safari/iOS)
    const t = setTimeout(check, 0);
    check();

    return () => {
      clearTimeout(t);
      if (ro) ro.disconnect();
    };
  }, [text]);

  const label = useMemo(() => ariaLabel || text, [ariaLabel, text]);

  return (
    <div
      ref={containerRef}
      className={[
        styles.metaValue,
        marquee ? styles.marquee : "",
        className || "",
      ].join(" ")}
    >
      <span ref={measureRef} className={styles.marqueeMeasure} aria-hidden="true">
        {text}
      </span>
      {marquee ? (
        <div className={styles.marqueeTrack} aria-label={label}>
          <span className={styles.marqueeText}>{text}</span>
          <span className={styles.marqueeText} aria-hidden="true">
            {text}
          </span>
        </div>
      ) : (
        <span className={styles.staticEllipsis}>{text}</span>
      )}
    </div>
  );
}


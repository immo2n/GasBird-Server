import Link from "next/link";
import { getGasColor } from "../../pages";
import styles from "../../styles/dashboard/Dashboard.module.css";

export default function Chart48hCard({ points, polyline, peakText, peakValue, hasPeak, historyHref }) {
  const formatHour = (ms) => {
    const d = new Date(ms);
    try {
      return new Intl.DateTimeFormat(undefined, { hour: "numeric", hour12: true }).format(d);
    } catch {
      return d.toLocaleTimeString();
    }
  };

  const ticks = (() => {
    if (!points?.length) return [];
    const minT = points[0].t;
    const maxT = points[points.length - 1].t;
    const span = Math.max(1, maxT - minT);
    const count = 6;
    const out = [];
    for (let i = 0; i < count; i++) {
      const ratio = count === 1 ? 0 : i / (count - 1);
      out.push(minT + ratio * span);
    }
    return out;
  })();

  const gasColor = getGasColor(peakValue);

  return (
    <section className={styles.glassCard}>
      <div className={styles.sectionTop}>
        <div className={styles.sectionTitle2}>
          <i className="bi bi-graph-up"></i>
          Last 48 hours
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div className={styles.sectionMeta}>{points?.length ? `${points.length} points (48h)` : "—"}</div>
          {historyHref && (
            <Link href={historyHref} style={{ color: "rgba(99,102,241,0.9)", fontSize: "12px", fontWeight: 700, textDecoration: "none", whiteSpace: "nowrap", letterSpacing: "0.1px" }}>
              View all <i className="bi bi-arrow-right" style={{ fontSize: "11px" }}></i>
            </Link>
          )}
        </div>
      </div>

      <div
        className={`${styles.spikeRow} ${hasPeak ? styles.spikeRowPeak : styles.spikeRowIdle}`}
        style={{ ["--gasColor"]: gasColor }}
      >
        <i className="bi bi-lightning-charge-fill" aria-hidden="true"></i>
        <span>{hasPeak ? peakText : "No spikes detected."}</span>
      </div>

      <div className={styles.chartCard} style={{ ["--gasColor"]: gasColor }}>
        {points?.length ? (
          <svg className={styles.chartSvg} viewBox="0 0 320 120" preserveAspectRatio="none" aria-label="Gas level chart">
            <defs>
              <linearGradient id="gbLine" x1="0" x2="1" y1="0" y2="0">
                <stop offset="0%" stopColor="rgba(34, 211, 238, 0.55)" />
                <stop offset="60%" stopColor="rgba(99, 102, 241, 0.75)" />
                <stop offset="100%" stopColor={gasColor} />
              </linearGradient>
              <filter id="gbGlow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="2.2" result="blur" />
                <feColorMatrix
                  in="blur"
                  type="matrix"
                  values="
                    1 0 0 0 0
                    0 1 0 0 0
                    0 0 1 0 0
                    0 0 0 0.65 0"
                  result="glow"
                />
                <feMerge>
                  <feMergeNode in="glow" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <g opacity="0.9">
              <line x1="6" y1="30" x2="314" y2="30" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              <line x1="6" y1="60" x2="314" y2="60" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
              <line x1="6" y1="90" x2="314" y2="90" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
              <line x1="6" y1="114" x2="314" y2="114" stroke="rgba(255,255,255,0.10)" strokeWidth="1" />
            </g>

            <polyline
              points={polyline}
              fill="none"
              stroke="url(#gbLine)"
              strokeWidth="3"
              strokeLinejoin="round"
              strokeLinecap="round"
              filter="url(#gbGlow)"
            />

            {ticks.length ? (
              <g opacity="0.78">
                {ticks.map((t, i) => {
                  const x = 6 + (i / (ticks.length - 1)) * (314 - 6);
                  const anchor = i === 0 ? "start" : i === ticks.length - 1 ? "end" : "middle";
                  return (
                    <text
                      key={`${t}-${i}`}
                      x={x}
                      y={119}
                      textAnchor={anchor}
                      className={styles.chartTick}
                    >
                      {formatHour(t)}
                    </text>
                  );
                })}
              </g>
            ) : null}
          </svg>
        ) : (
          <div className={styles.chartEmpty}>
            <i className="bi bi-activity"></i>
            <div>No readings yet</div>
          </div>
        )}
      </div>
    </section>
  );
}


import { useEffect, useMemo, useRef, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { isAuthenticated, getUserFromRequest } from "../lib/auth";
import styles from "../styles/dashboard/History.module.css";

const GAS_MAX = 2000;
const CHART_W = 460;
const CHART_H = 200;
const PAD_L = 38;
const PAD_R = 10;
const PAD_T = 10;
const PAD_B = 26;

const PRESETS = [
  { label: "1H",  hours: 1 },
  { label: "6H",  hours: 6 },
  { label: "24H", hours: 24 },
  { label: "7D",  hours: 24 * 7 },
  { label: "30D", hours: 24 * 30 },
  { label: "90D", hours: 24 * 90 },
];

const Y_TICKS = [0, 500, 1000, 1500, 2000];
const THRESHOLD_LINES = [
  { v: 20,   color: "rgba(234,179,8,0.35)",    label: "Caution" },
  { v: 200,  color: "rgba(249,115,22,0.35)",   label: "Warning" },
  { v: 600,  color: "rgba(239,68,68,0.4)",     label: "Critical" },
  { v: 1200, color: "rgba(239,68,68,0.55)",    label: "Danger" },
];
const THRESHOLD_ZONES = [
  { from: 1200, to: GAS_MAX, color: "rgba(239,68,68,0.07)" },
  { from: 600,  to: 1200,   color: "rgba(239,68,68,0.045)" },
  { from: 200,  to: 600,    color: "rgba(249,115,22,0.04)" },
  { from: 20,   to: 200,    color: "rgba(234,179,8,0.03)" },
];

function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }

function getGasColor(level) {
  const ratio = clamp((level - 20) / (GAS_MAX - 20), 0, 1);
  const hue = Math.round(120 * (1 - ratio));
  return `hsl(${hue} 90% 55%)`;
}

function formatXTick(ms, hours) {
  const d = new Date(ms);
  try {
    if (hours <= 6)   return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", hour12: true }).format(d);
    if (hours <= 48)  return new Intl.DateTimeFormat(undefined, { hour: "numeric", hour12: true }).format(d);
    if (hours <= 168) return new Intl.DateTimeFormat(undefined, { weekday: "short", hour: "numeric", hour12: true }).format(d);
    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(d);
  } catch { return d.toLocaleTimeString(); }
}

function formatTooltipTime(ms, hours) {
  const d = new Date(ms);
  try {
    if (hours <= 48)  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true }).format(d);
    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", hour12: true }).format(d);
  } catch { return d.toLocaleString(); }
}

function downsample(pts, max) {
  if (pts.length <= max) return pts;
  const step = Math.ceil(pts.length / max);
  const out = [];
  for (let i = 0; i < pts.length; i += step) out.push(pts[i]);
  if (out[out.length - 1] !== pts[pts.length - 1]) out.push(pts[pts.length - 1]);
  return out;
}

export default function HistoryPage() {
  const [deviceId, setDeviceId] = useState("");
  const [presetIdx, setPresetIdx] = useState(2);
  const [rawPoints, setRawPoints] = useState([]);
  const [loading, setLoading] = useState(false);
  const [hoverIdx, setHoverIdx] = useState(null);
  const svgRef = useRef(null);

  useEffect(() => {
    try { setDeviceId(localStorage.getItem("gasbird.deviceId") || ""); } catch {}
  }, []);

  useEffect(() => {
    if (!deviceId) return;
    let cancelled = false;
    setLoading(true);
    setHoverIdx(null);
    const hours = PRESETS[presetIdx].hours;
    fetch(`/api/dashboard/recent?deviceId=${encodeURIComponent(deviceId)}&hours=${hours}&limit=5000`)
      .then((r) => r.json())
      .then((j) => { if (!cancelled && j.success) setRawPoints(j.points || []); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [deviceId, presetIdx]);

  const points = useMemo(() => downsample(rawPoints, 900), [rawPoints]);

  const stats = useMemo(() => {
    if (!rawPoints.length) return null;
    let min = Infinity, max = -Infinity, sum = 0;
    for (const p of rawPoints) {
      if (p.v < min) min = p.v;
      if (p.v > max) max = p.v;
      sum += p.v;
    }
    let peakPt = rawPoints[0];
    for (const p of rawPoints) if (p.v > peakPt.v) peakPt = p;
    return { min, max, avg: Math.round(sum / rawPoints.length), count: rawPoints.length, peakPt };
  }, [rawPoints]);

  const { polyline, areaPolygon, xTicks, scaleX, scaleY } = useMemo(() => {
    if (!points.length) return { polyline: "", areaPolygon: "", xTicks: [], scaleX: null, scaleY: null };
    const minT = points[0].t;
    const maxT = points[points.length - 1].t;
    const spanT = Math.max(1, maxT - minT);
    const sX = (t) => PAD_L + ((t - minT) / spanT) * (CHART_W - PAD_L - PAD_R);
    const sY = (v) => PAD_T + (1 - v / GAS_MAX) * (CHART_H - PAD_T - PAD_B);
    const poly = points.map((p) => `${sX(p.t).toFixed(1)},${sY(clamp(p.v, 0, GAS_MAX)).toFixed(1)}`).join(" ");
    const bY = (CHART_H - PAD_B).toFixed(1);
    const area = `${sX(points[0].t).toFixed(1)},${bY} ${poly} ${sX(points[points.length - 1].t).toFixed(1)},${bY}`;
    const tickCount = 5;
    const tks = Array.from({ length: tickCount }, (_, i) => minT + (i / (tickCount - 1)) * spanT);
    return { polyline: poly, areaPolygon: area, xTicks: tks, scaleX: sX, scaleY: sY };
  }, [points]);

  const handleMouseMove = (e) => {
    if (!points.length || !scaleX || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * CHART_W;
    let best = 0, bestDist = Infinity;
    for (let i = 0; i < points.length; i++) {
      const d = Math.abs(scaleX(points[i].t) - relX);
      if (d < bestDist) { bestDist = d; best = i; }
    }
    setHoverIdx(best);
  };

  const hoverPt = hoverIdx !== null && points[hoverIdx] ? points[hoverIdx] : null;
  const hours = PRESETS[presetIdx].hours;

  return (
    <>
      <Head>
        <title>GasBird — History</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />
      </Head>

      <div className={styles.root}>
        <div className={styles.shell}>

          {/* ── Header ── */}
          <div className={styles.header}>
            <Link href="/" className={styles.backBtn} aria-label="Back to dashboard">
              <i className="bi bi-arrow-left"></i>
            </Link>
            <div className={styles.headerText}>
              <div className={styles.headerTitle}>History</div>
              <div className={styles.headerSub}>{deviceId || "—"}</div>
            </div>
          </div>

          {/* ── Time range selector ── */}
          <div className={styles.rangeRow}>
            {PRESETS.map((p, i) => (
              <button
                key={p.label}
                className={`${styles.rangeChip} ${i === presetIdx ? styles.rangeChipActive : ""}`}
                onClick={() => setPresetIdx(i)}
                disabled={loading}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* ── Stats ── */}
          <div className={styles.statsRow}>
            {[
              { label: "Min",      value: stats ? `${stats.min}` : "—",   sub: "ADC" },
              { label: "Max",      value: stats ? `${stats.max}` : "—",   sub: "ADC", color: stats ? getGasColor(stats.max) : undefined },
              { label: "Average",  value: stats ? `${stats.avg}` : "—",   sub: "ADC" },
              { label: "Readings", value: stats ? stats.count.toLocaleString() : "—", sub: "" },
            ].map(({ label, value, sub, color }) => (
              <div key={label} className={styles.statCard}>
                <div className={styles.statLabel}>{label}</div>
                <div className={styles.statValue} style={color ? { color } : undefined}>{value}</div>
                {sub ? <div className={styles.statSub}>{sub}</div> : null}
              </div>
            ))}
          </div>

          {/* ── Chart card ── */}
          <div className={styles.chartCard}>
            <div className={styles.chartCardTop}>
              <div className={styles.chartCardTitle}>
                <i className="bi bi-graph-up"></i>
                Gas level over time
              </div>
              {stats && !loading && (
                <div className={styles.chartCardMeta}>{rawPoints.length.toLocaleString()} pts · {PRESETS[presetIdx].label}</div>
              )}
            </div>

            <div className={styles.chartWrap}>
              {loading ? (
                <div className={styles.chartPlaceholder}>
                  <i className={`bi bi-arrow-clockwise ${styles.spin}`}></i>
                  <span>Loading…</span>
                </div>
              ) : !points.length ? (
                <div className={styles.chartPlaceholder}>
                  <i className="bi bi-activity"></i>
                  <span>No data for this period</span>
                </div>
              ) : (
                <svg
                  ref={svgRef}
                  viewBox={`0 0 ${CHART_W} ${CHART_H}`}
                  className={styles.chartSvg}
                  onMouseMove={handleMouseMove}
                  onMouseLeave={() => setHoverIdx(null)}
                >
                  <defs>
                    <linearGradient id="hLine" x1="0" x2="1" y1="0" y2="0">
                      <stop offset="0%" stopColor="rgba(34,211,238,0.65)" />
                      <stop offset="55%" stopColor="rgba(99,102,241,0.85)" />
                      <stop offset="100%" stopColor={stats ? getGasColor(stats.max) : "rgba(99,102,241,0.85)"} />
                    </linearGradient>
                    <linearGradient id="hFill" x1="0" x2="0" y1="0" y2="1">
                      <stop offset="0%" stopColor="rgba(99,102,241,0.22)" />
                      <stop offset="100%" stopColor="rgba(99,102,241,0)" />
                    </linearGradient>
                    <clipPath id="hClip">
                      <rect x={PAD_L} y={PAD_T - 2} width={CHART_W - PAD_L - PAD_R} height={CHART_H - PAD_T - PAD_B + 2} />
                    </clipPath>
                  </defs>

                  {/* Threshold zone fills */}
                  {THRESHOLD_ZONES.map(({ from, to, color }) => (
                    <rect
                      key={from}
                      x={PAD_L}
                      y={scaleY(to)}
                      width={CHART_W - PAD_L - PAD_R}
                      height={scaleY(from) - scaleY(to)}
                      fill={color}
                    />
                  ))}

                  {/* Y-axis grid + labels */}
                  {Y_TICKS.map((v) => {
                    const y = scaleY(v);
                    return (
                      <g key={v}>
                        <line x1={PAD_L} y1={y} x2={CHART_W - PAD_R} y2={y} stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
                        <text x={PAD_L - 4} y={y + 3.5} textAnchor="end" className={styles.axisLabel}>{v}</text>
                      </g>
                    );
                  })}

                  {/* Threshold dashed lines */}
                  {THRESHOLD_LINES.map(({ v, color }) => (
                    <line key={v} x1={PAD_L} y1={scaleY(v)} x2={CHART_W - PAD_R} y2={scaleY(v)}
                      stroke={color} strokeWidth="1" strokeDasharray="4 3" />
                  ))}

                  {/* Area fill */}
                  <polygon points={areaPolygon} fill="url(#hFill)" clipPath="url(#hClip)" />

                  {/* Line */}
                  <polyline points={polyline} fill="none" stroke="url(#hLine)"
                    strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" clipPath="url(#hClip)" />

                  {/* X-axis ticks */}
                  {xTicks.map((t, i) => {
                    const x = scaleX(t);
                    const anchor = i === 0 ? "start" : i === xTicks.length - 1 ? "end" : "middle";
                    return (
                      <text key={t} x={x} y={CHART_H - 3} textAnchor={anchor} className={styles.axisLabel}>
                        {formatXTick(t, hours)}
                      </text>
                    );
                  })}

                  {/* Hover crosshair + tooltip */}
                  {hoverPt && scaleX && scaleY && (() => {
                    const cx = scaleX(hoverPt.t);
                    const cy = scaleY(clamp(hoverPt.v, 0, GAS_MAX));
                    const tipW = 96;
                    const tipH = 38;
                    const tipX = clamp(cx - tipW / 2, PAD_L + 2, CHART_W - PAD_R - tipW - 2);
                    const tipY = cy - tipH - 10 < PAD_T ? cy + 10 : cy - tipH - 10;
                    return (
                      <g>
                        <line x1={cx} y1={PAD_T} x2={cx} y2={CHART_H - PAD_B}
                          stroke="rgba(255,255,255,0.22)" strokeWidth="1" strokeDasharray="3 3" />
                        <circle cx={cx} cy={cy} r="4.5"
                          fill={getGasColor(hoverPt.v)} stroke="rgba(255,255,255,0.88)" strokeWidth="1.5" />
                        <rect x={tipX} y={tipY} width={tipW} height={tipH} rx="6"
                          fill="rgba(10,14,24,0.92)" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
                        <text x={tipX + tipW / 2} y={tipY + 14} textAnchor="middle"
                          className={styles.tipVal} fill={getGasColor(hoverPt.v)}>
                          {hoverPt.v} ADC
                        </text>
                        <text x={tipX + tipW / 2} y={tipY + 28} textAnchor="middle" className={styles.tipTime}>
                          {formatTooltipTime(hoverPt.t, hours)}
                        </text>
                      </g>
                    );
                  })()}
                </svg>
              )}
            </div>

            {/* Legend */}
            <div className={styles.legend}>
              {THRESHOLD_LINES.map(({ v, color, label }) => (
                <div key={v} className={styles.legendItem}>
                  <span className={styles.legendDash} style={{ background: color }} />
                  <span className={styles.legendLabel}>{label} ({v}+)</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Peak highlight ── */}
          {stats?.peakPt && stats.max > 20 && (
            <div className={styles.peakCard} style={{ "--peakColor": getGasColor(stats.max) }}>
              <i className="bi bi-lightning-charge-fill"></i>
              <div className={styles.peakText}>
                Peak <strong>{stats.max} ADC</strong> · {formatTooltipTime(stats.peakPt.t, hours)}
              </div>
            </div>
          )}

        </div>
      </div>
    </>
  );
}

export async function getServerSideProps({ req, res }) {
  if (!isAuthenticated(req, res)) {
    return { redirect: { destination: "/login", permanent: false } };
  }
  return { props: { user: getUserFromRequest(req, res) } };
}

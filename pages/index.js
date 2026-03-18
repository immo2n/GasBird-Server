import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import { isAuthenticated, getUserFromRequest } from "../lib/auth";
import styles from "../styles/dashboard/Dashboard.module.css";

import BottomSheet from "../components/dashboard/BottomSheet";
import Chart48hCard from "../components/dashboard/Chart48hCard";
import DashboardHeader from "../components/dashboard/DashboardHeader";
import GasStatusCard from "../components/dashboard/GasStatusCard";
import MarqueeValue from "../components/dashboard/MarqueeValue";
import MetaTile from "../components/dashboard/MetaTile";

const STORAGE_KEYS = { deviceId: "gasbird.deviceId" };
const GAS_MAX = 2000;

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function format12h(date) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
  } catch {
    return date.toLocaleTimeString();
  }
}

function formatAgo(date, now = new Date()) {
  const deltaMs = now - date;
  const deltaMin = Math.floor(deltaMs / 60000);
  if (deltaMin < 1) return "just now";
  if (deltaMin === 1) return "1 minute ago";
  if (deltaMin < 60) return `${deltaMin} minutes ago`;
  const deltaHr = Math.floor(deltaMin / 60);
  if (deltaHr === 1) return "1 hour ago";
  if (deltaHr < 24) return `${deltaHr} hours ago`;
  const deltaDay = Math.floor(deltaHr / 24);
  if (deltaDay === 1) return "1 day ago";
  return `${deltaDay} days ago`;
}

export function getGasColor(gasLevel){
  const GAS_THRESHOLD = 20;
  const gasRatio = clamp((gasLevel - GAS_THRESHOLD) / (GAS_MAX - GAS_THRESHOLD), 0, 1);
  const gasHue = Math.round(120 * (1 - gasRatio)); // 120=green → 0=red
  return `hsl(${gasHue} 90% 55%)`;
}

export default function Dashboard({ user, isAuth }) {
  const router = useRouter();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [totalRecords, setTotalRecords] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [deviceId, setDeviceId] = useState("");
  const [infoOpen, setInfoOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [cleanupOpen, setCleanupOpen] = useState(false);
  const [series48h, setSeries48h] = useState([]);
  const [cleaning, setCleaning] = useState(false);
  const [cleanupError, setCleanupError] = useState("");
  const [ntfyMode, setNtfyMode] = useState(null);
  const [ntfyName, setNtfyName] = useState(null);
  const [ntfyLoading, setNtfyLoading] = useState(false);
  const [ntfyQrOpen, setNtfyQrOpen] = useState(false);
  const [ntfyCopied, setNtfyCopied] = useState(false);
  const [ntfyExpanded, setNtfyExpanded] = useState(false);
  const [ntfyNameEditing, setNtfyNameEditing] = useState(false);
  const [ntfyNameDraft, setNtfyNameDraft] = useState("");

  const loadLatestData = async (overrideDeviceId) => {
    try {
      const id = typeof overrideDeviceId === "string" ? overrideDeviceId : deviceId;
      const qs = id ? `?deviceId=${encodeURIComponent(id)}` : "";

      const [latestRes, recentRes] = await Promise.all([
        fetch(`/api/dashboard/latest${qs}`),
        fetch(`/api/dashboard/recent${qs}${qs ? "&" : "?"}hours=48`),
      ]);

      const result = await latestRes.json();
      const recent = await recentRes.json();

      if (result.success) {
        setData(result.data);
        setTotalRecords(result.totalRecords);
      }

      if (recent?.success && Array.isArray(recent.points)) {
        setSeries48h(recent.points);
      } else {
        setSeries48h([]);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (!isAuth) {
      router.push("/login");
      return;
    }

    let stored = "";
    try {
      stored = localStorage.getItem(STORAGE_KEYS.deviceId) || "";
    } catch {
      // ignore
    }

    setDeviceId(stored);
    loadLatestData(stored);

    if (stored) {
      fetch(`/api/dashboard/ntfy-settings?deviceId=${encodeURIComponent(stored)}`)
        .then((r) => r.json())
        .then((j) => { if (j.success) { setNtfyMode(j.ntfy_mode); setNtfyName(j.ntfy_name); } })
        .catch(() => {});
    }

    const interval = setInterval(() => loadLatestData(stored), 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuth, router]);

  const refreshData = () => {
    setRefreshing(true);
    loadLatestData();
  };

  const runCleanupOldRecords = async () => {
    if (!deviceId || cleaning) return;
    setCleaning(true);
    setCleanupError("");
    try {
      const res = await fetch("/api/dashboard/cleanup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "Cleanup failed");
      }
      await loadLatestData(deviceId);
      setCleanupOpen(false);
    } catch (e) {
      console.error(e);
      setCleanupError("Cleanup failed. Please try again.");
    } finally {
      setCleaning(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const handleNtfy = async (action) => {
    if (!deviceId || ntfyLoading) return;
    setNtfyLoading(true);
    try {
      const res = await fetch("/api/dashboard/ntfy-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId, action }),
      });
      const json = await res.json();
      if (json.success) {
        setNtfyMode(json.ntfy_mode);
        if (json.ntfy_name !== undefined) setNtfyName(json.ntfy_name);
        if (!json.ntfy_mode) setNtfyExpanded(false);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setNtfyLoading(false);
    }
  };

  const handleRename = async () => {
    if (!deviceId) return;
    try {
      const res = await fetch("/api/dashboard/ntfy-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceId, action: "rename", name: ntfyNameDraft.trim() || deviceId }),
      });
      const json = await res.json();
      if (json.success) setNtfyName(json.ntfy_name);
    } catch (e) {
      console.error(e);
    } finally {
      setNtfyNameEditing(false);
    }
  };

  const receivedAt = useMemo(() => {
    if (!data?.received_at) return null;
    const d = new Date(data.received_at);
    return Number.isNaN(d.getTime()) ? null : d;
  }, [data?.received_at]);

  const online = useMemo(() => {
    if (!receivedAt) return false;
    return Date.now() - receivedAt.getTime() <= 5 * 60 * 1000;
  }, [receivedAt]);

  const deviceData = data?.device_data || null;
  const sys = deviceData?.system || null;
  const sensors = deviceData?.sensors || null;

  const gasRaw = Number(sensors?.gasLevel ?? 0);
  const gasLevel = clamp(Number.isFinite(gasRaw) ? gasRaw : 0, 0, GAS_MAX);
  const gasText = String(Math.round(gasLevel)).padStart(4, "0");
  const gasColor = getGasColor(gasLevel);

  const battery = clamp(Number(sys?.batteryPercent ?? 0) || 0, 0, 100);
  const wifiConnected = Boolean(sys?.wifiConnected);
  const bluetoothOn = Boolean(sys?.bluetoothOn);
  const wifiRssi = typeof sys?.wifiRssi === "number" ? sys.wifiRssi : null;
  const wifiSsid = typeof sys?.wifiSsid === "string" ? sys.wifiSsid : "";
  const wifiLine = `${wifiConnected ? "Connected" : "Disconnected"}${wifiConnected && wifiSsid ? ` · ${wifiSsid}` : ""}${
    wifiConnected && typeof wifiRssi === "number" ? ` · ${wifiRssi} dBm` : ""
  }`;

  const peak48h = useMemo(() => {
    if (!series48h?.length) return null;
    let best = series48h[0];
    for (const p of series48h) {
      if (p.v > best.v) best = p;
    }
    if (!best || !Number.isFinite(best.v) || best.v <= 0) return null;
    return best;
  }, [series48h]);

  const chartPolyline = useMemo(() => {
    if (!series48h?.length) return "";
    const w = 320;
    const h = 120;
    const pad = 6;
    const minT = series48h[0].t;
    const maxT = series48h[series48h.length - 1].t;
    const spanT = Math.max(1, maxT - minT);
    const scaleX = (t) => pad + ((t - minT) / spanT) * (w - pad * 2);
    const scaleY = (v) => pad + (1 - v / GAS_MAX) * (h - pad * 2);

    const maxPts = 220;
    const step = Math.max(1, Math.floor(series48h.length / maxPts));
    const pts = [];
    for (let i = 0; i < series48h.length; i += step) pts.push(series48h[i]);
    if (pts[pts.length - 1] !== series48h[series48h.length - 1]) pts.push(series48h[series48h.length - 1]);

    return pts
      .map((p) => {
        const x = scaleX(p.t);
        const y = Math.min(h - pad - 1, Math.max(pad + 1, scaleY(clamp(p.v, 0, GAS_MAX))));
        return `${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(" ");
  }, [series48h]);

  return (
    <>
      <Head>
        <title>GasBird Server - Dashboard</title>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover"
        />
        <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet" />
        <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.0/font/bootstrap-icons.css" rel="stylesheet" />
      </Head>

      <div className={styles.dashRoot}>
        <div className={styles.dashShell}>
          <DashboardHeader
            onInfo={() => setInfoOpen(true)}
            onRefresh={refreshData}
            refreshing={refreshing}
            onLogout={() => setLogoutOpen(true)}
          />

          {/* ntfy.sh notifications card */}
          <div className={styles.ntfyCard}>
            {/* collapsed row — always visible */}
            <div className={styles.ntfyRow}>
              <div className={styles.ntfyLeft}>
                <div className={styles.ntfyIcon}>
                  <i className="bi bi-bell"></i>
                </div>
                {ntfyMode && !ntfyExpanded ? (
                  <>
                    <span className={styles.ntfyCodeInline}>{ntfyMode}</span>
                    <div className={styles.ntfyStoreLinks}>
                      <a href="https://play.google.com/store/apps/details?id=io.heckel.ntfy" target="_blank" rel="noopener noreferrer" className={styles.ntfyStoreBtn} aria-label="Get on Google Play">
                        <i className="bi bi-google-play"></i>
                      </a>
                      <a href="https://apps.apple.com/us/app/ntfy/id1625396347" target="_blank" rel="noopener noreferrer" className={styles.ntfyStoreBtn} aria-label="Get on App Store">
                        <i className="bi bi-apple"></i>
                      </a>
                    </div>
                  </>
                ) : (
                  <div className={styles.ntfyText}>
                    <div className={styles.ntfyTitle}>Push Notifications</div>
                    <div className={styles.ntfySubtitle}>
                      via ntfy.sh&nbsp;
                      <a href="https://play.google.com/store/apps/details?id=io.heckel.ntfy" target="_blank" rel="noopener noreferrer" className={styles.ntfySubtitleLink} aria-label="Get on Google Play">
                        <i className="bi bi-google-play"></i>
                      </a>
                      <a href="https://apps.apple.com/us/app/ntfy/id1625396347" target="_blank" rel="noopener noreferrer" className={styles.ntfySubtitleLink} aria-label="Get on App Store">
                        <i className="bi bi-apple"></i>
                      </a>
                    </div>
                  </div>
                )}
              </div>
              <div className={styles.ntfyRowRight}>
                {!ntfyMode ? (
                  /* OFF: show toggle inline, no expand */
                  <button
                    className={`${styles.ntfyToggle} ${ntfyLoading ? styles.ntfyToggleLoading : ""}`}
                    type="button"
                    onClick={() => handleNtfy("enable")}
                    disabled={ntfyLoading || !deviceId}
                    aria-label="Enable notifications"
                  >
                    {ntfyLoading
                      ? <i className={`bi bi-arrow-clockwise ${styles.ntfySpinner}`}></i>
                      : <span className={styles.ntfyThumb} />}
                  </button>
                ) : (
                  /* ON: QR + Copy when collapsed, chevron always */
                  <>
                    {!ntfyExpanded && (
                      <>
                        <button
                          className={styles.ntfyIconBtn}
                          type="button"
                          onClick={() => setNtfyQrOpen(true)}
                          aria-label="Show QR code"
                        >
                          <i className="bi bi-qr-code"></i>
                        </button>
                        <button
                          className={styles.ntfyIconBtn}
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(ntfyMode).then(() => {
                              setNtfyCopied(true);
                              setTimeout(() => setNtfyCopied(false), 2000);
                            });
                          }}
                          aria-label="Copy ID"
                        >
                          <i className={`bi ${ntfyCopied ? "bi-check2" : "bi-clipboard"}`}></i>
                        </button>
                      </>
                    )}
                    <button
                      className={styles.ntfyIconBtn}
                      type="button"
                      onClick={() => setNtfyExpanded((v) => !v)}
                      aria-label={ntfyExpanded ? "Collapse" : "Expand"}
                    >
                      <i className={`bi bi-chevron-${ntfyExpanded ? "up" : "down"}`}></i>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* expanded content */}
            <div className={`${styles.ntfyBody} ${ntfyExpanded ? styles.ntfyBodyOpen : ""}`}>
                <div className={styles.ntfyRow} style={{ marginTop: 12 }}>
                  <span className={styles.ntfyCodeLabel}>Notifications</span>
                  <button
                    className={`${styles.ntfyToggle} ${ntfyMode ? styles.ntfyToggleOn : ""} ${ntfyLoading ? styles.ntfyToggleLoading : ""}`}
                    type="button"
                    onClick={() => handleNtfy(ntfyMode ? "disable" : "enable")}
                    disabled={ntfyLoading || !deviceId}
                    aria-label={ntfyMode ? "Disable notifications" : "Enable notifications"}
                  >
                    {ntfyLoading
                      ? <i className={`bi bi-arrow-clockwise ${styles.ntfySpinner}`}></i>
                      : <span className={styles.ntfyThumb} />}
                  </button>
                </div>
                {ntfyMode && (
                  <>
                    <div className={styles.ntfyCodeWrap}>
                      <span className={styles.ntfyCodeLabel}>Name</span>
                      {ntfyNameEditing ? (
                        <div className={styles.ntfyNameEditRow}>
                          <input
                            className={styles.ntfyNameInput}
                            value={ntfyNameDraft}
                            onChange={(e) => setNtfyNameDraft(e.target.value)}
                            onKeyDown={(e) => { if (e.key === "Enter") handleRename(); if (e.key === "Escape") setNtfyNameEditing(false); }}
                            autoFocus
                            maxLength={40}
                          />
                          <button className={styles.ntfyIconBtn} type="button" onClick={handleRename} aria-label="Save">
                            <i className="bi bi-check2"></i>
                          </button>
                          <button className={styles.ntfyIconBtn} type="button" onClick={() => setNtfyNameEditing(false)} aria-label="Cancel">
                            <i className="bi bi-x"></i>
                          </button>
                        </div>
                      ) : (
                        <div className={styles.ntfyNameRow}>
                          <span className={styles.ntfyCode} style={{ fontSize: 14, letterSpacing: 1 }}>{ntfyName || deviceId}</span>
                          <button className={styles.ntfyIconBtn} type="button" onClick={() => { setNtfyNameDraft(ntfyName || deviceId); setNtfyNameEditing(true); }} aria-label="Edit name">
                            <i className="bi bi-pencil"></i>
                          </button>
                        </div>
                      )}
                    </div>
                    <div className={styles.ntfyCodeWrap}>
                      <span className={styles.ntfyCodeLabel}>Topic ID</span>
                      <span className={styles.ntfyCode}>{ntfyMode}</span>
                    </div>
                    <div className={styles.ntfyActions}>
                      <button
                        className={`btn ${styles.ntfySubscribeBtn}`}
                        type="button"
                        onClick={() => setNtfyQrOpen(true)}
                      >
                        <i className="bi bi-qr-code"></i> QR Code
                      </button>
                      <button
                        className={`btn ${styles.ntfyResetBtn}`}
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(ntfyMode).then(() => {
                            setNtfyCopied(true);
                            setTimeout(() => setNtfyCopied(false), 2000);
                          });
                        }}
                      >
                        <i className={`bi ${ntfyCopied ? "bi-check2" : "bi-clipboard"}`}></i>
                        {ntfyCopied ? " Copied!" : " Copy ID"}
                      </button>
                    </div>
                    <button
                      className={`btn ${styles.ntfyResetBtn} w-100 mt-2`}
                      type="button"
                      onClick={() => handleNtfy("reset")}
                      disabled={ntfyLoading}
                    >
                      <i className={`bi bi-arrow-clockwise ${ntfyLoading ? styles.spin : ""}`}></i>
                      {ntfyLoading ? " Resetting…" : " Reset ID"}
                    </button>
                  </>
                )}
              </div>
          </div>

          <GasStatusCard
            online={online}
            lastSeenText={receivedAt ? formatAgo(receivedAt) : "—"}
            gasText={gasText}
            gasColor={gasColor}
            loading={loading}
            metaGrid={
              <>
                <MetaTile iconClass={`bi ${wifiConnected ? "bi-wifi" : "bi-wifi-off"}`} title="Wi‑Fi">
                  <MarqueeValue text={wifiLine} />
                </MetaTile>

                <MetaTile iconClass="bi bi-bluetooth" title="Bluetooth">
                  <div className={styles.metaValue}>{bluetoothOn ? "On" : "Off"}</div>
                </MetaTile>

                <MetaTile iconClass="bi bi-battery-full" title="Battery">
                  <div className={styles.metaValue}>{Number.isFinite(battery) ? `${battery}%` : "—"}</div>
                </MetaTile>

                <MetaTile iconClass="bi bi-clock-history" title="Timestamp">
                  <MarqueeValue text={receivedAt ? format12h(receivedAt) : "—"} />
                </MetaTile>
              </>
            }
          />

          <Chart48hCard
            points={series48h}
            polyline={chartPolyline}
            hasPeak={Boolean(peak48h)}
            peakText={
              peak48h
                ? `Peak ${String(peak48h.v).padStart(4, "0")} · ${formatAgo(new Date(peak48h.t))} · ${format12h(
                    new Date(peak48h.t)
                  )}`
                : ""
            }
            peakValue={peak48h ? peak48h.v : 0}
          />

          <BottomSheet
            open={infoOpen}
            title="Device details"
            ariaLabel="Device information"
            onClose={() => setInfoOpen(false)}
            footer={
              <div className={styles.sheetFooterRow}>
                <button
                  className={`btn btn-outline-light w-100 ${styles.modernSecondary}`}
                  type="button"
                  onClick={() => setCleanupOpen(true)}
                  disabled={!deviceId}
                >
                  Clear old records
                </button>
              </div>
            }
          >
            <div className={styles.infoGrid}>
              <div className={styles.infoRow}>
                <div className={styles.infoKey}>Device ID</div>
                <div className={styles.infoVal}>{deviceId || "—"}</div>
              </div>
              <div className={styles.infoRow}>
                <div className={styles.infoKey}>All‑time</div>
                <div className={styles.infoVal}>{totalRecords.toLocaleString()}</div>
              </div>
              <div className={styles.infoRow}>
                <div className={styles.infoKey}>Last 48h</div>
                <div className={styles.infoVal}>{(series48h?.length || 0).toLocaleString()}</div>
              </div>
              <div className={styles.infoRow}>
                <div className={styles.infoKey}>Client IP</div>
                <div className={styles.infoVal}>{data?.client_ip || "—"}</div>
              </div>
              <div className={styles.infoRow}>
                <div className={styles.infoKey}>Username</div>
                <div className={styles.infoVal}>{user?.username || "—"}</div>
              </div>
            </div>
          </BottomSheet>

          <BottomSheet
            open={cleanupOpen}
            title="Clear old records?"
            ariaLabel="Clear records older than 6 months"
            onClose={() => {
              if (!cleaning) {
                setCleanupOpen(false);
                setCleanupError("");
              }
            }}
          >
            <div className={styles.confirmBody}>
              <div className={styles.confirmIcon} aria-hidden="true">
                <i className="bi bi-trash3"></i>
              </div>
              <div className={styles.confirmText}>
                This will permanently delete records <b>older than 6 months</b> for device <b>{deviceId || "—"}</b>.
              </div>
              {cleanupError ? <div className={styles.sheetError}>{cleanupError}</div> : null}
            </div>
            <div className={styles.confirmActions}>
              <button
                className={`btn btn-outline-light w-100 ${styles.modernSecondary}`}
                type="button"
                onClick={() => {
                  if (!cleaning) {
                    setCleanupOpen(false);
                    setCleanupError("");
                  }
                }}
                disabled={cleaning}
              >
                Cancel
              </button>
              <button
                className={`btn btn-primary w-100 ${styles.modernPrimary}`}
                type="button"
                onClick={runCleanupOldRecords}
                disabled={!deviceId || cleaning}
              >
                {cleaning ? "Clearing…" : "Clear"}
              </button>
            </div>
          </BottomSheet>

          <BottomSheet open={ntfyQrOpen} title="Scan to subscribe" ariaLabel="ntfy QR code" onClose={() => setNtfyQrOpen(false)}>
            <div className={styles.qrBody}>
              <div className={styles.qrWrap}>
                {ntfyMode && (
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=10&data=${encodeURIComponent(`https://ntfy.sh/${ntfyMode}`)}`}
                    alt="ntfy QR code"
                    width={220}
                    height={220}
                    className={styles.qrImg}
                  />
                )}
              </div>
              <div className={styles.qrHint}>
                Open the <b>ntfy</b> app and scan this code, or visit{" "}
                <span className={styles.qrUrl}>ntfy.sh/{ntfyMode}</span>
              </div>
            </div>
          </BottomSheet>

          <BottomSheet open={logoutOpen} title="Log out?" ariaLabel="Confirm logout" onClose={() => setLogoutOpen(false)}>
            <div className={styles.confirmBody}>
              <div className={styles.confirmIcon} aria-hidden="true">
                <i className="bi bi-shield-lock"></i>
              </div>
              <div className={styles.confirmText}>You’ll be signed out of this dashboard on this device.</div>
            </div>
            <div className={styles.confirmActions}>
              <button
                className={`btn btn-outline-light w-100 ${styles.modernSecondary}`}
                type="button"
                onClick={() => setLogoutOpen(false)}
              >
                Cancel
              </button>
              <button
                className={`btn btn-primary w-100 ${styles.modernPrimary}`}
                type="button"
                onClick={async () => {
                  setLogoutOpen(false);
                  await handleLogout();
                }}
              >
                Log out
              </button>
            </div>
          </BottomSheet>
        </div>
      </div>
    </>
  );
}

export async function getServerSideProps({ req, res }) {
  const isAuth = isAuthenticated(req, res);

  if (!isAuth) {
    return {
      redirect: {
        destination: "/login",
        permanent: false,
      },
    };
  }

  const user = getUserFromRequest(req, res);

  return {
    props: {
      user,
      isAuth,
    },
  };
}


import styles from "../../styles/dashboard/Dashboard.module.css";

export default function GasStatusCard({
  online,
  lastSeenText,
  gasText,
  gasColor,
  loading,
  metaGrid,
}) {
  return (
    <section className={styles.glassCard}>
      <div className={styles.topRow}>
        <div className={styles.statusPill} data-online={online ? "1" : "0"}>
          <span className={styles.statusDot} aria-hidden="true"></span>
          <span className={styles.statusText}>{online ? "Online" : "Offline"}</span>
          <span className={styles.statusMeta}>· last seen {lastSeenText}</span>
        </div>
      </div>

      <div className={styles.gasWrap} style={{ ["--gasColor"]: gasColor }}>
        <div className={styles.gasLabel}>Current gas level</div>
        <div className={styles.gasValue}>{loading ? "—" : gasText}</div>
        <div className={styles.gasScale}>0–2000 ADC</div>
      </div>

      <div className={styles.metaGrid}>{metaGrid}</div>
    </section>
  );
}


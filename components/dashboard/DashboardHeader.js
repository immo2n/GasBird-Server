import styles from "../../styles/dashboard/Dashboard.module.css";
import Image from "next/image";

export default function DashboardHeader({ onInfo, onRefresh, refreshing, onLogout }) {
  return (
    <header className={styles.dashHeader}>
      <div className={styles.brand}>
        <div className={styles.brandMark} aria-hidden="true">
          <Image src="/img/logo.png" alt="" width={26} height={26} className={styles.brandLogo} priority />
        </div>
        <div className={styles.brandText}>
          <div className={styles.brandName}>GasBird</div>
          <div className={styles.brandTag}>Smart gas sensing dashboard</div>
        </div>
      </div>

      <div className={styles.headerActions}>
        <button className={styles.iconBtn} type="button" onClick={onInfo} aria-label="Info" title="Info">
          <span className={styles.bang} aria-hidden="true">
            !
          </span>
        </button>
        <button
          className={styles.iconBtn}
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          aria-label="Refresh"
          title="Refresh"
        >
          <i className={`bi bi-arrow-clockwise ${refreshing ? styles.spin : ""}`}></i>
        </button>
        <button className={styles.iconBtn} type="button" onClick={onLogout} aria-label="Logout" title="Logout">
          <i className="bi bi-box-arrow-right"></i>
        </button>
      </div>
    </header>
  );
}


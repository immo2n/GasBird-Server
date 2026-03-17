import styles from "../../styles/dashboard/Dashboard.module.css";

export default function MetaTile({ iconClass, title, children }) {
  return (
    <div className={styles.metaItem}>
      <div className={styles.metaIcon} aria-hidden="true">
        <i className={iconClass}></i>
      </div>
      <div className={styles.metaText}>
        <div className={styles.metaTitle}>{title}</div>
        {children}
      </div>
    </div>
  );
}


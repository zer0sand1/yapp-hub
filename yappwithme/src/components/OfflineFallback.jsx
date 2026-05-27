import styles from './OfflineFallback.module.css';

function OfflineFallback() {
  return (
    <div
      className={styles.gradient}
      style={{
        background: 'linear-gradient(160deg, #d8cfc4 0%, #c4907a 50%, #a65d48 100%)',
      }}
    />
  );
}

export default OfflineFallback;

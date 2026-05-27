import styles from './OfflineFallback.module.css';

function OfflineFallback() {
  return (
    <div
      className={styles.gradient}
      style={{
        background: 'linear-gradient(135deg, #2c3e50 0%, #3498db 25%, #2c3e50 50%, #3498db 75%, #2c3e50 100%)',
      }}
    />
  );
}

export default OfflineFallback;

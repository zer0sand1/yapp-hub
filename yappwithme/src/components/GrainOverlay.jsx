import styles from './GrainOverlay.module.css';

function GrainOverlay() {
  return (
    <div
      className={styles.grain}
      aria-hidden="true"
    />
  );
}

export default GrainOverlay;

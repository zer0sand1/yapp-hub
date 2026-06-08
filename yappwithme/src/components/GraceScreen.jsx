import styles from './GraceScreen.module.css';

function GraceScreen({ onBack }) {
  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Play Online is still unfolding</h1>
      <p className={styles.message}>
        We are shaping the remote experience. For now, pass the phone and stay close.
      </p>
      <button className={styles.backBtn} onClick={onBack}>
        Back
      </button>
    </div>
  );
}

export default GraceScreen;

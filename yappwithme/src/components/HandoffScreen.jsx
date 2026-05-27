import styles from './HandoffScreen.module.css';

function HandoffScreen({ playerName, onContinue }) {
  return (
    <div className={styles.container} onClick={onContinue}>
      <p className={styles.label}>Pass the phone to</p>
      <h2 className={styles.name}>{playerName}</h2>
      <p className={styles.hint}>Tap anywhere when ready</p>
    </div>
  );
}

export default HandoffScreen;

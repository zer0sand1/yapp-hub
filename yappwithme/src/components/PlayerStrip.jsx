import styles from './PlayerStrip.module.css';

function passColor(remaining) {
  if (remaining === 3) return '#4ade80';
  if (remaining >= 1) return '#fbbf24';
  return '#ef4444';
}

function PlayerStrip({ players, currentAnswererId, showEndButton, onEndSession }) {
  return (
    <div className={styles.strip}>
      <div className={styles.players}>
        {players.map((p) => (
          <div
            key={p.id}
            className={`${styles.player} ${p.id === currentAnswererId ? styles.active : ''}`}
          >
            <span className={styles.passDot} style={{ background: passColor(p.passesRemaining) }} />
            <span className={styles.name}>{p.name}</span>
          </div>
        ))}
      </div>
      {showEndButton && (
        <button className={styles.endButton} onClick={onEndSession}>
          ■ End
        </button>
      )}
    </div>
  );
}

export default PlayerStrip;

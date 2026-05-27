import tierConfig from '../data/tierConfig.json';
import styles from './PlayerStrip.module.css';

function passColor(remaining) {
  if (remaining === 3) return 'var(--warm-gray)';
  if (remaining >= 1) return 'var(--sienna)';
  return '#c44536';
}

function PlayerStrip({ players, currentAnswererId, tier, showEndButton, onEndSession }) {
  const tierInfo = tierConfig[tier] || tierConfig[1];

  return (
    <div className={styles.strip}>
      <div className={styles.tierBadge}>
        {tierInfo.name}
      </div>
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
          End
        </button>
      )}
    </div>
  );
}

export default PlayerStrip;

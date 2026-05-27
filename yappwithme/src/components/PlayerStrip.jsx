import tierConfig from '../data/tierConfig.json';
import styles from './PlayerStrip.module.css';

function passColor(remaining) {
  if (remaining === 3) return '#4ade80';
  if (remaining >= 1) return '#fbbf24';
  return '#ef4444';
}

function PlayerStrip({ players, currentAnswererId, tier, showEndButton, onEndSession }) {
  const tierInfo = tierConfig[tier] || tierConfig[1];

  return (
    <div className={styles.strip}>
      <div className={styles.tierBadge} style={{ borderColor: tierInfo.accent, color: tierInfo.accent }}>
        T{tier}
      </div>
      <div className={styles.players}>
        {players.map((p) => (
          <div
            key={p.id}
            className={`${styles.player} ${p.id === currentAnswererId ? styles.active : ''}`}
            style={p.id === currentAnswererId && p.color ? {
              background: p.color.gradient,
              border: `1px solid ${p.color.accent}`,
            } : undefined}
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

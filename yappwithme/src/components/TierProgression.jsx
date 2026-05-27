import tierConfig from '../data/tierConfig.json';
import styles from './TierProgression.module.css';

function TierProgression({ currentTier, nextTier, players, onGoDeeper, onStay, onManualUnlock }) {
  const nextConfig = nextTier ? tierConfig[nextTier] : null;
  const currentConfig = tierConfig[currentTier];

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        <h2 className={styles.heading}>
          {nextTier ? 'Going Deeper?' : 'Keep Going!'}
        </h2>

        <p className={styles.summary}>
          {nextTier
            ? `Everyone has answered at least 2 questions in ${currentConfig.name}.`
            : `You've reached the deepest tier. Keep exploring ${currentConfig.name} questions.`
          }
        </p>

        <div className={styles.playerList}>
          {players.map((p) => (
            <div key={p.id} className={styles.playerRow}>
              <span className={styles.playerName}>{p.name}</span>
              <span className={styles.playerAnswers}>
                {[1, 2, 3].map((t) => (
                  <span key={t} className={styles.tierStat}>
                    T{t}: {p.answersPerTier[t]}
                  </span>
                ))}
              </span>
            </div>
          ))}
        </div>

        <div className={styles.buttons}>
          {nextTier && (
            <button
              className={styles.goDeeperButton}
              style={{
                background: `linear-gradient(135deg, ${nextConfig.primary}, ${nextConfig.secondary})`,
              }}
              onClick={onGoDeeper}
            >
              Go Deeper — {nextConfig.name}
            </button>
          )}
          <button className={styles.stayButton} onClick={onStay}>
            {nextTier ? 'Stay Here' : 'Keep Going'}
          </button>
        </div>

        <p className={styles.note}>
          {nextTier
            ? 'Anyone can vote to stay. Everyone must agree to go deeper.'
            : 'Keep asking questions in this tier.'
          }
        </p>

        {nextTier && onManualUnlock && (
          <button className={styles.manualUnlock} onClick={() => onManualUnlock(nextTier)}>
            ⚙️ Manually unlock {nextConfig.name}
          </button>
        )}
      </div>
    </div>
  );
}

export default TierProgression;

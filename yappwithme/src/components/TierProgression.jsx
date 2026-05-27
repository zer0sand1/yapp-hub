import tierConfig from '../data/tierConfig.json';
import styles from './TierProgression.module.css';

function TierProgression({ currentTier, nextTier, players, onGoDeeper, onStay, onManualUnlock }) {
  const nextConfig = nextTier ? tierConfig[nextTier] : null;

  return (
    <div className={styles.container}>
      <p className={styles.label}>The conversation deepens</p>
      <h2 className={styles.title}>{nextConfig ? nextConfig.name : 'Nightfall'}</h2>
      <p className={styles.desc}>
        {nextConfig
          ? nextConfig.description
          : 'You have reached the deepest place. Keep exploring.'}
      </p>

      <div className={styles.playerList}>
        {players.map((p) => (
          <div key={p.id} className={styles.playerRow}>
            <span className={styles.playerName}>{p.name}</span>
            <span className={styles.answers}>
              {p.answersPerTier[currentTier]} answered
            </span>
          </div>
        ))}
      </div>

      <div className={styles.actions}>
        {nextTier && (
          <button className={styles.primaryBtn} onClick={onGoDeeper}>
            Go Deeper
          </button>
        )}
        <button className={styles.secondaryBtn} onClick={onStay}>
          {nextTier ? 'Stay Here' : 'Keep Going'}
        </button>
      </div>

      {nextTier && onManualUnlock && (
        <button className={styles.manualBtn} onClick={() => onManualUnlock(nextTier)}>
          Skip ahead
        </button>
      )}
    </div>
  );
}

export default TierProgression;

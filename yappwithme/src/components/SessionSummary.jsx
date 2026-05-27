import styles from './SessionSummary.module.css';

function SessionSummary({ players, tiersReached, totalQuestions, onPlayAgain, onExit }) {
  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>Session Complete!</h1>

      <p className={styles.totalStat}>
        You answered <strong>{totalQuestions}</strong> question{totalQuestions !== 1 ? 's' : ''} together
      </p>

      <div className={styles.playerList}>
        {players.map((p) => {
          const total = p.questionsAnswered.length;
          const passesUsed = 3 - p.passesRemaining;
          return (
            <div key={p.id} className={styles.playerCard}>
              <h3 className={styles.playerName}>{p.name}</h3>
              <div className={styles.stats}>
                {[1, 2, 3].map((t) => (
                  <span key={t} className={styles.tierStat}>
                    Tier {t}: {p.answersPerTier[t]}
                  </span>
                ))}
                <span className={styles.totalAnswered}>Total: {total}</span>
                <span className={styles.passesStat}>
                  Passes used: {passesUsed > 0 ? passesUsed : 'none'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className={styles.tierBadge}>
        Highest tier reached: <strong>Tier {tiersReached}</strong>
      </div>

      <div className={styles.buttons}>
        <button className={styles.playAgainButton} onClick={onPlayAgain}>
          Play Again
        </button>
        <button className={styles.exitButton} onClick={onExit}>
          Exit
        </button>
      </div>
    </div>
  );
}

export default SessionSummary;

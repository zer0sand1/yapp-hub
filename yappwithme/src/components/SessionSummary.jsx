import styles from './SessionSummary.module.css';

function SessionSummary({ players, tiersReached, totalQuestions, tier, onPlayAgain, onExit }) {
  const isDark = tier >= 2;

  return (
    <div className={styles.container}>
      <h1 className={`${styles.heading} ${isDark ? styles.dark : ''}`}>The conversation ends here</h1>

      <p className={`${styles.totalStat} ${isDark ? styles.dark : ''}`}>
        You shared <strong>{totalQuestions}</strong> question{totalQuestions !== 1 ? 's' : ''} together.
      </p>

      <div className={styles.playerList}>
        {players.map((p) => {
          const total = p.questionsAnswered.length;
          const passesUsed = 3 - p.passesRemaining;
          return (
            <div key={p.id} className={styles.playerRow}>
              <span className={`${styles.playerName} ${isDark ? styles.dark : ''}`}>{p.name}</span>
              <span className={`${styles.stats} ${isDark ? styles.dark : ''}`}>
                {total} answered{passesUsed > 0 ? `, ${passesUsed} passed` : ''}
              </span>
            </div>
          );
        })}
      </div>

      <p className={`${styles.tierNote} ${isDark ? styles.dark : ''}`}>
        Deepest tier reached: <strong>{tiersReached === 1 ? 'Dawn' : tiersReached === 2 ? 'Twilight' : 'Nightfall'}</strong>
      </p>

      <div className={styles.actions}>
        <button className={`${styles.primaryBtn} ${isDark ? styles.darkBtn : ''}`} onClick={onPlayAgain}>
          Play Again
        </button>
        <button className={`${styles.secondaryBtn} ${isDark ? styles.darkSecondary : ''}`} onClick={onExit}>
          Close
        </button>
      </div>
    </div>
  );
}

export default SessionSummary;

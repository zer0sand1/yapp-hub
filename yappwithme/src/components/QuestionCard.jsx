import { useEffect, useState } from 'react';
import tierConfig from '../data/tierConfig.json';
import styles from './QuestionCard.module.css';

function QuestionCard({ question, playerName, tier, passesRemaining, onAnswered, onPass }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 50);
    return () => clearTimeout(t);
  }, [question?.id]);

  if (!question) {
    return (
      <div className={styles.container}>
        <p className={styles.waiting}>No question available</p>
      </div>
    );
  }

  const tierInfo = tierConfig[tier] || tierConfig[1];
  const isDark = tier === 3;

  return (
    <div className={`${styles.container} ${visible ? styles.visible : ''}`}>
      <p className={`${styles.meta} ${isDark ? styles.dark : ''}`}>
        {tierInfo.name} · Question
      </p>

      <p className={`${styles.questionText} ${isDark ? styles.dark : ''}`}>
        {question.text}
      </p>

      <div className={styles.divider} />

      <p className={`${styles.playerLabel} ${isDark ? styles.dark : ''}`}>
        {playerName} reads this aloud
      </p>

      <div className={styles.actions}>
        <button className={`${styles.answerBtn} ${isDark ? styles.darkBtn : ''}`} onClick={onAnswered}>
          Answer Given
        </button>
        <button
          className={`${styles.passBtn} ${isDark ? styles.darkPass : ''}`}
          onClick={onPass}
          disabled={passesRemaining === 0}
        >
          {passesRemaining > 0 ? `Pass (${passesRemaining} left)` : 'No passes left'}
        </button>
      </div>
    </div>
  );
}

export default QuestionCard;

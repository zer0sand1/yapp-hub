import { useEffect, useState } from 'react';
import moodConfig from '../data/moodConfig.json';
import styles from './QuestionCard.module.css';

function QuestionCard({ question, playerName, playerColor, passesRemaining, onAnswered, onPass }) {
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

  const moodColors = moodConfig.moods[question.mood] || moodConfig.moods.reflective;
  const accentColor = playerColor?.accent || 'rgba(255,255,255,0.15)';

  return (
    <div className={`${styles.container} ${visible ? styles.visible : ''}`}>
      <div className={styles.card} style={{ borderColor: accentColor }}>
        <p className={styles.playerName} style={{ color: accentColor }}>{playerName}&rsquo;s turn</p>

        <div className={styles.questionNumber}>
          <span className={styles.moodDot} style={{ background: moodColors.primary }} />
          Question #{question.tierNumber}
        </div>

        <p className={styles.questionText}>{question.text}</p>

        <div className={styles.buttons}>
          <button
            className={styles.answerButton}
            style={{ background: `linear-gradient(135deg, ${accentColor}, ${accentColor}dd)` }}
            onClick={onAnswered}
          >
            Answer Given
          </button>
          <button
            className={styles.passButton}
            onClick={onPass}
            disabled={passesRemaining === 0}
            style={{ borderColor: accentColor }}
          >
            {passesRemaining > 0 ? `Pass (${passesRemaining} left)` : 'No passes left'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default QuestionCard;

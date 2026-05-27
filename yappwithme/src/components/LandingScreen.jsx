import { useGameContext } from '../context/GameContext';
import styles from './LandingScreen.module.css';

function LandingScreen() {
  const { dispatch } = useGameContext();

  const handlePassAndPlay = () => {
    dispatch({ type: 'SET_MODE', payload: 'local' });
    dispatch({ type: 'SET_PHASE', payload: 'names' });
  };

  const handlePlayRemotely = () => {
    sessionStorage.removeItem('yappwithme_room');
    dispatch({ type: 'RESET_GAME' });
    dispatch({ type: 'SET_MODE', payload: 'remote' });
    dispatch({ type: 'SET_PHASE', payload: 'lobby' });
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>yappwithme</h1>
        <p className={styles.subtitle}>Questions that spark real conversations</p>
      </div>
      <div className={styles.buttons}>
        <button className={styles.card} onClick={handlePassAndPlay}>
          <span className={styles.icon}>📱</span>
          <span className={styles.cardTitle}>Pass &amp; Play</span>
          <span className={styles.cardDesc}>Same device, pass the phone</span>
        </button>
        <button className={styles.card} onClick={handlePlayRemotely}>
          <span className={styles.icon}>🌐</span>
          <span className={styles.cardTitle}>Play Remotely</span>
          <span className={styles.cardDesc}>Connect with friends online</span>
        </button>
      </div>
    </div>
  );
}

export default LandingScreen;

import { useGameContext } from '../context/GameContext';
import { isOnlineDisabledInProd } from '../config/featureFlags';
import styles from './LandingScreen.module.css';

function LandingScreen() {
  const { dispatch } = useGameContext();
  const onlineDisabled = isOnlineDisabledInProd();

  const handlePassAndPlay = () => {
    dispatch({ type: 'SET_MODE', payload: 'local' });
    dispatch({ type: 'SET_PHASE', payload: 'names' });
  };

  const handlePlayRemotely = () => {
    if (onlineDisabled) {
      dispatch({ type: 'SET_PHASE', payload: 'grace' });
      return;
    }
    sessionStorage.removeItem('yaproom_room');
    dispatch({ type: 'RESET_GAME' });
    dispatch({ type: 'SET_MODE', payload: 'remote' });
    dispatch({ type: 'SET_PHASE', payload: 'lobby' });
  };

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>
        yapp
        <br />
        <em>with me</em>
      </h1>
      <p className={styles.subtitle}>
        Questions worth passing the phone for. No small talk. Just words that open people up.
      </p>
      <div className={styles.actions}>
        <button className={styles.primaryBtn} onClick={handlePassAndPlay}>
          Pass &amp; Play
        </button>
        <button
          className={`${styles.secondaryBtn} ${onlineDisabled ? styles.secondaryBtnDisabled : ''}`}
          onClick={handlePlayRemotely}
          aria-disabled={onlineDisabled ? 'true' : 'false'}
        >
          Play Remotely
        </button>
      </div>
    </div>
  );
}

export default LandingScreen;

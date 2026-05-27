import styles from './BackgroundGradient.module.css';
import tierConfig from '../data/tierConfig.json';

function BackgroundGradient({ tier, playerColor }) {
  const config = tierConfig[tier] || tierConfig[1];
  const bg = playerColor?.gradient || `linear-gradient(135deg, ${config.primary} 0%, ${config.secondary} 100%)`;

  return (
    <div
      className={styles.gradient}
      style={{ background: bg }}
    />
  );
}

export default BackgroundGradient;

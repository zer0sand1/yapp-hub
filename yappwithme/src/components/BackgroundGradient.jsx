import styles from './BackgroundGradient.module.css';
import tierConfig from '../data/tierConfig.json';

function BackgroundGradient({ tier }) {
  const config = tierConfig[tier] || tierConfig[1];
  const bg = `linear-gradient(160deg, ${config.primary} 0%, ${config.secondary} 100%)`;

  return (
    <div
      className={styles.gradient}
      style={{ background: bg }}
    />
  );
}

export default BackgroundGradient;

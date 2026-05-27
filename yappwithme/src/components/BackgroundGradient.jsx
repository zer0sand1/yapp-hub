import styles from './BackgroundGradient.module.css';
import tierConfig from '../data/tierConfig.json';

function BackgroundGradient({ tier }) {
  const config = tierConfig[tier] || tierConfig[1];

  return (
    <div
      className={styles.gradient}
      style={{ background: `linear-gradient(135deg, ${config.primary} 0%, ${config.secondary} 100%)` }}
    />
  );
}

export default BackgroundGradient;

import { useState, useRef, useCallback, useEffect } from 'react';
import styles from './BottleSpin.module.css';

const ITEM_HEIGHT = 64;

function BottleSpin({ players, excludeId, onSelected, canSpin }) {
  const [spinning, setSpinning] = useState(false);
  const [done, setDone] = useState(false);
  const [winner, setWinner] = useState(null);
  const [offset, setOffset] = useState(0);
  const containerRef = useRef(null);
  const animFrameRef = useRef(null);
  const startTimeRef = useRef(null);

  const eligible = players.filter((p) => p.id !== excludeId);

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  useEffect(() => {
    if (eligible.length === 1 && !done) {
      const onlyPlayer = eligible[0];
      setWinner(onlyPlayer);
      setDone(true);
      const t = setTimeout(() => onSelected(onlyPlayer.id), 600);
      return () => clearTimeout(t);
    }
  }, [eligible, done, onSelected]);

  const spin = useCallback(() => {
    if (spinning || eligible.length <= 1) return;

    const targetIdx = Math.floor(Math.random() * eligible.length);
    const totalCycles = 4 + targetIdx;
    const endOffset = -(totalCycles * ITEM_HEIGHT);
    const duration = 1800;

    setSpinning(true);
    startTimeRef.current = null;

    const animate = (timestamp) => {
      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const elapsed = timestamp - startTimeRef.current;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setOffset(endOffset * eased);

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(animate);
      } else {
        const finalOffset = -(totalCycles * ITEM_HEIGHT) + (targetIdx * ITEM_HEIGHT);
        setOffset(finalOffset);
        setSpinning(false);
        setWinner(eligible[targetIdx]);
        setDone(true);
        setTimeout(() => onSelected(eligible[targetIdx].id), 1500);
      }
    };

    animFrameRef.current = requestAnimationFrame(animate);
  }, [spinning, eligible, onSelected]);

  if (players.length < 2) {
    return (
      <div className={styles.container}>
        <p className={styles.waiting}>Need at least 2 players to spin</p>
      </div>
    );
  }

  const remaining = eligible.length > 1
    ? eligible.filter((p) => p.id !== (winner?.id))
    : eligible;

  return (
    <div className={styles.container}>
      <h2 className={styles.heading}>Spin the bottle!</h2>
      <p className={styles.instruction}>
        {done ? '' : spinning ? 'Spinning...' : canSpin !== false ? 'Tap to spin' : 'Waiting for spin...'}
      </p>

      <div className={styles.wheelContainer} ref={containerRef}>
        <div className={styles.window}>
          <div className={styles.highlightBar} />
          <div
            className={styles.list}
            style={{ transform: `translateY(${offset}px)` }}
          >
            {eligible.map((p) => (
              <div
                key={p.id}
                className={`${styles.nameItem} ${winner && winner.id === p.id ? styles.winner : ''}`}
              >
                <span className={styles.nameDot} />
                {p.name}
              </div>
            ))}
          </div>
        </div>
      </div>

      {!spinning && !done && canSpin !== false && (
        <button className={styles.spinButton} onClick={spin}>
          Spin!
        </button>
      )}
      {!spinning && !done && eligible.length === 1 && (
        <p className={styles.autoSelectNote}>Automatically selecting the next player...</p>
      )}

      {done && winner && (
        <div className={styles.result}>
          <span>🎉</span>
          <span className={styles.winnerName}>{winner.name}!</span>
          <span>🎉</span>
        </div>
      )}
    </div>
  );
}

export default BottleSpin;

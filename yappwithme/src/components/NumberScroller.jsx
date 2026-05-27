import { useState, useRef, useCallback, useEffect } from 'react';
import tierConfig from '../data/tierConfig.json';
import styles from './NumberScroller.module.css';

const ITEM_HEIGHT = 52;
const VISIBLE_ITEMS = 5;
const SNAP_DURATION = 300;

function NumberScroller({ max, onSelect, tier }) {
  if (max === 0) {
    return (
      <div className={styles.container}>
        <p className={styles.heading}>No questions remaining</p>
        <p className={styles.range}>All questions in this tier have been answered</p>
      </div>
    );
  }
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [offset, setOffset] = useState(0);
  const [isSnapping, setIsSnapping] = useState(false);
  const dragRef = useRef(null);
  const containerRef = useRef(null);
  const animFrameRef = useRef(null);

  const listHeight = max * ITEM_HEIGHT;
  const maxOffset = 0;
  const minOffset = -(listHeight - ITEM_HEIGHT);

  const clamp = (val) => Math.max(minOffset, Math.min(maxOffset, val));

  const snapToIndex = useCallback((index) => {
    const targetOffset = -index * ITEM_HEIGHT;
    setOffset(targetOffset);
    setSelectedIndex(index);
    setIsSnapping(true);
    setTimeout(() => setIsSnapping(false), SNAP_DURATION);
  }, []);

  const handleStart = useCallback((clientY) => {
    setIsSnapping(false);
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    dragRef.current = {
      startY: clientY,
      startOffset: offset,
      isDragging: true,
      lastMoveY: clientY,
      lastMoveTime: Date.now(),
      velocities: [],
    };
  }, [offset]);

  const handleMove = useCallback((clientY) => {
    if (!dragRef.current?.isDragging) return;
    const delta = clientY - dragRef.current.startY;
    const newOffset = clamp(dragRef.current.startOffset + delta);
    setOffset(newOffset);

    const now = Date.now();
    const dt = now - dragRef.current.lastMoveTime;
    if (dt > 0) {
      const velocity = (clientY - dragRef.current.lastMoveY) / dt;
      dragRef.current.velocities.push(velocity);
      if (dragRef.current.velocities.length > 5) {
        dragRef.current.velocities.shift();
      }
    }
    dragRef.current.lastMoveY = clientY;
    dragRef.current.lastMoveTime = now;
  }, []);

  const handleEnd = useCallback(() => {
    if (!dragRef.current?.isDragging) return;
    dragRef.current.isDragging = false;

    const velocities = dragRef.current.velocities;
    const avgVelocity = velocities.length > 0
      ? velocities.reduce((a, b) => a + b, 0) / velocities.length
      : 0;

    let targetIndex;
    if (Math.abs(avgVelocity) > 0.3) {
      const momentumOffset = -avgVelocity * 200;
      const estimatedOffset = clamp(offset + momentumOffset);
      targetIndex = Math.round(-estimatedOffset / ITEM_HEIGHT);
    } else {
      targetIndex = Math.round(-offset / ITEM_HEIGHT);
    }

    targetIndex = Math.max(0, Math.min(max - 1, targetIndex));
    snapToIndex(targetIndex);
    dragRef.current = null;
  }, [offset, max, snapToIndex]);

  const handleWheel = useCallback((e) => {
    e.preventDefault();
    const currentIdx = Math.round(-offset / ITEM_HEIGHT);
    const direction = e.deltaY > 0 ? 1 : -1;
    const nextIdx = Math.max(0, Math.min(max - 1, currentIdx + direction));
    snapToIndex(nextIdx);
  }, [offset, max, snapToIndex]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onTouchStart = (e) => handleStart(e.touches[0].clientY);
    const onTouchMove = (e) => {
      e.preventDefault();
      handleMove(e.touches[0].clientY);
    };
    const onTouchEnd = handleEnd;

    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchmove', onTouchMove, { passive: false });
    el.addEventListener('touchend', onTouchEnd);
    el.addEventListener('wheel', handleWheel, { passive: false });

    return () => {
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchmove', onTouchMove);
      el.removeEventListener('touchend', onTouchEnd);
      el.removeEventListener('wheel', handleWheel);
    };
  }, [handleStart, handleMove, handleEnd, handleWheel]);

  const numbers = Array.from({ length: max }, (_, i) => i + 1);
  const accent = tierConfig[tier]?.accent || tierConfig[1].accent;

  return (
    <div className={styles.container}>
      <p className={styles.heading}>Pick a number...</p>
      <p className={styles.range}>1 – {max}</p>

      <div className={styles.wheelContainer} ref={containerRef}>
        <div className={styles.window}>
          <div
            className={styles.list}
            style={{
              transform: `translateY(${offset}px)`,
              transition: isSnapping ? `transform ${SNAP_DURATION}ms cubic-bezier(0.25, 0.1, 0.25, 1)` : 'none',
            }}
          >
            {numbers.map((num, i) => (
              <div
                key={num}
                className={`${styles.item} ${i === selectedIndex ? styles.selected : ''}`}
                style={i === selectedIndex ? { color: accent } : undefined}
              >
                {num}
              </div>
            ))}
          </div>
        </div>
      </div>

      <button
        className={styles.selectButton}
        style={{ background: accent, borderColor: accent }}
        onClick={() => onSelect(selectedIndex + 1)}
      >
        Select
      </button>
    </div>
  );
}

export default NumberScroller;

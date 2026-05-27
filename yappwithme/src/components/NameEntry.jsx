import { useState } from 'react';
import { useGameContext } from '../context/GameContext';
import styles from './NameEntry.module.css';

function NameEntry() {
  const { state, dispatch } = useGameContext();
  const [inputValue, setInputValue] = useState('');

  const addPlayer = () => {
    const name = inputValue.trim();
    if (!name) return;
    dispatch({ type: 'ADD_PLAYER', payload: { id: crypto.randomUUID(), name } });
    setInputValue('');
  };

  const removePlayer = (id) => {
    dispatch({ type: 'REMOVE_PLAYER', payload: id });
  };

  const startGame = () => {
    dispatch({ type: 'SET_PHASE', payload: 'question' });
  };

  const goBack = () => {
    dispatch({ type: 'SET_MODE', payload: null });
    dispatch({ type: 'SET_PHASE', payload: 'landing' });
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') addPlayer();
  };

  return (
    <div className={styles.container}>
      <button className={styles.backButton} onClick={goBack}>
        Back
      </button>

      <h2 className={styles.heading}>Who is here?</h2>
      <p className={styles.subheading}>Add everyone who will pass the phone.</p>

      <div className={styles.inputRow}>
        <input
          className={styles.input}
          type="text"
          placeholder="Enter a name"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={24}
        />
        <button className={styles.addButton} onClick={addPlayer} disabled={!inputValue.trim()}>
          Add
        </button>
      </div>

      <ul className={styles.playerList}>
        {state.players.map((p) => (
          <li key={p.id} className={styles.playerRow}>
            <span className={styles.playerName}>{p.name}</span>
            <button className={styles.removeButton} onClick={() => removePlayer(p.id)}>
              Remove
            </button>
          </li>
        ))}
      </ul>

      {state.players.length > 0 && (
        <p className={styles.count}>
          {state.players.length} player{state.players.length !== 1 ? 's' : ''}
        </p>
      )}

      <button
        className={styles.startButton}
        onClick={startGame}
        disabled={state.players.length < 2}
      >
        Begin
      </button>
    </div>
  );
}

export default NameEntry;

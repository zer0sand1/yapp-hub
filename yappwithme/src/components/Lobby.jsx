import { useState, useEffect, useMemo } from 'react';
import { useGameContext } from '../context/GameContext';
import styles from './Lobby.module.css';

function getShareUrl(code, hostName) {
  const base = window.location.origin + window.location.pathname;
  const params = hostName ? `?join=${code}&host=${encodeURIComponent(hostName)}` : `?join=${code}`;
  return base + params;
}

function Lobby({ send }) {
  const { state, dispatch } = useGameContext();
  const [view, setView] = useState('choose');
  const [hostName, setHostName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [joinName, setJoinName] = useState('');
  const [copied, setCopied] = useState(false);
  const [inviteHost, setInviteHost] = useState('');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const codeFromUrl = params.get('join');
    const hostFromUrl = params.get('host');
    if (codeFromUrl && codeFromUrl.length === 6) {
      setJoinCode(codeFromUrl.toUpperCase());
      if (hostFromUrl) setInviteHost(decodeURIComponent(hostFromUrl));
      setView('join');
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  const handleCreateRoom = () => {
    if (!hostName.trim()) return;
    sessionStorage.removeItem('yappwithme_room');
    send('create_room', { name: hostName.trim() });
  };

  const handleJoinRoom = () => {
    if (joinCode.trim().length < 6) return;
    sessionStorage.setItem('yappwithme_room', JSON.stringify({
      code: joinCode.toUpperCase(),
      name: joinName.trim(),
    }));
    send('join_room', { code: joinCode.toUpperCase(), name: joinName.trim() });
  };

  const handleStartGame = () => {
    send('start_game');
  };

  const handleShareLink = async () => {
    const hostPlayer = state.players[0];
    const url = getShareUrl(state.roomCode, hostPlayer?.name);
    if (navigator.share) {
      try {
        await navigator.share({ title: 'yappwithme', text: 'Join my game!', url });
        return;
      } catch {}
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const goBack = () => {
    sessionStorage.removeItem('yappwithme_room');
    dispatch({ type: 'RESET_GAME' });
  };

  if (!state.connected && !state.roomCode) {
    return (
      <div className={styles.container}>
        <button className={styles.backButton} onClick={goBack}>← Back</button>
        <h2 className={styles.heading}>Connecting...</h2>
        <p style={{ fontFamily: 'var(--font-family)', fontSize: '0.9rem', color: 'rgba(255,255,255,0.5)', textAlign: 'center' }}>
          Establishing connection to game server...
        </p>
      </div>
    );
  }

  if (state.roomCode && state.isHost) {
    return (
      <div className={styles.container}>
        <button className={styles.backButton} onClick={goBack}>← Back</button>
        <h2 className={styles.heading}>Your Room</h2>

        <div className={styles.codeBox}>
          <span className={styles.codeLabel}>Room Code</span>
          <span className={styles.code}>{state.roomCode}</span>
          <button className={styles.copyCodeButton} onClick={() => {
            navigator.clipboard.writeText(state.roomCode);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}>
            {copied ? '✓ Copied!' : 'Copy Code'}
          </button>
        </div>

        <button className={styles.shareButton} onClick={handleShareLink}>
          {copied ? '✓ Link Copied!' : '🔗 Share Link'}
        </button>

        <p className={styles.shareHint}>Share this link or code with your friends</p>

        <div className={styles.playerList}>
          <h3 className={styles.listHeading}>Players ({state.players.length})</h3>
          {state.players.map((p) => (
            <div key={p.id} className={styles.playerRow}>
              <span className={styles.playerDot} />
              <span className={styles.playerName}>{p.name}</span>
            </div>
          ))}
        </div>

        <button
          className={styles.startButton}
          onClick={handleStartGame}
          disabled={state.players.length < 2}
        >
          {state.players.length < 2 ? 'Waiting for players...' : 'Start Game'}
        </button>
      </div>
    );
  }

  if (state.connected && !state.isHost && state.players.length > 0) {
    return (
      <div className={styles.container}>
        <button className={styles.backButton} onClick={goBack}>← Leave</button>
        <h2 className={styles.heading}>Joined Room</h2>

        <div className={styles.playerList}>
          <h3 className={styles.listHeading}>Players ({state.players.length})</h3>
          {state.players.map((p) => (
            <div key={p.id} className={styles.playerRow}>
              <span className={styles.playerDot} />
              <span className={styles.playerName}>{p.name}</span>
            </div>
          ))}
        </div>

        <p className={styles.waitingText}>Waiting for host to start...</p>
      </div>
    );
  }

  if (view === 'create') {
    return (
      <div className={styles.container}>
        <button className={styles.backButton} onClick={() => setView('choose')}>← Back</button>
        <h2 className={styles.heading}>Create Room</h2>

        <div className={styles.inputGroup}>
          <label className={styles.inputLabel}>Your Name</label>
          <input
            className={styles.input}
            type="text"
            placeholder="Enter your name"
            value={hostName}
            onChange={(e) => setHostName(e.target.value)}
            maxLength={24}
            onKeyDown={(e) => e.key === 'Enter' && handleCreateRoom()}
          />
        </div>

        <button
          className={styles.actionButton}
          onClick={handleCreateRoom}
          disabled={!hostName.trim()}
        >
          Create Room
        </button>
      </div>
    );
  }

  if (view === 'join') {
    return (
      <div className={styles.container}>
        <button className={styles.backButton} onClick={() => {
          setInviteHost('');
          setView('choose');
        }}>← Back</button>
        <h2 className={styles.heading}>Join Room</h2>

        {inviteHost && (
          <p className={styles.inviteMessage}>
            <strong>{inviteHost}</strong> has invited you to join!
          </p>
        )}

        {!joinCode && (
          <div className={styles.inputGroup}>
            <label className={styles.inputLabel}>Room Code</label>
            <input
              className={styles.input}
              type="text"
              placeholder="ABC123"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 6))}
              maxLength={6}
            />
          </div>
        )}

        <div className={styles.inputGroup}>
          <label className={styles.inputLabel}>Your Name</label>
          <input
            className={styles.input}
            type="text"
            placeholder="Enter your name"
            value={joinName}
            onChange={(e) => setJoinName(e.target.value)}
            maxLength={24}
            onKeyDown={(e) => e.key === 'Enter' && handleJoinRoom()}
          />
        </div>

        <button
          className={styles.actionButton}
          onClick={handleJoinRoom}
          disabled={!joinCode.trim() || !joinName.trim()}
        >
          Join Game
        </button>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <button className={styles.backButton} onClick={goBack}>← Back</button>
      <h2 className={styles.heading}>Play Remotely</h2>

      <div className={styles.buttons}>
        <button className={styles.card} onClick={() => setView('create')}>
          <span className={styles.cardIcon}>🚀</span>
          <span className={styles.cardTitle}>Create Room</span>
          <span className={styles.cardDesc}>Host a new game session</span>
        </button>

        <button className={styles.card} onClick={() => setView('join')}>
          <span className={styles.cardIcon}>🔗</span>
          <span className={styles.cardTitle}>Join Room</span>
          <span className={styles.cardDesc}>Enter a code or open a shared link</span>
        </button>
      </div>
    </div>
  );
}

export default Lobby;

import { describe, it, beforeEach, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LandingScreen from '../components/LandingScreen';
import { isOnlineDisabledInProd } from '../config/featureFlags';

const dispatch = vi.fn();

vi.mock('../context/GameContext', () => ({
  useGameContext: () => ({ dispatch }),
}));

vi.mock('../config/featureFlags', () => ({
  isOnlineDisabledInProd: vi.fn(),
}));

describe('LandingScreen online gating', () => {
  beforeEach(() => {
    dispatch.mockClear();
    sessionStorage.clear();
  });

  it('shows grace screen when online is disabled in prod', async () => {
    vi.mocked(isOnlineDisabledInProd).mockReturnValue(true);
    const user = userEvent.setup();
    render(<LandingScreen />);

    const onlineButton = screen.getByRole('button', { name: /play remotely/i });
    expect(onlineButton).toHaveAttribute('aria-disabled', 'true');

    await user.click(onlineButton);
    expect(dispatch).toHaveBeenCalledWith({ type: 'SET_PHASE', payload: 'grace' });
  });

  it('starts remote flow when online is enabled', async () => {
    vi.mocked(isOnlineDisabledInProd).mockReturnValue(false);
    const user = userEvent.setup();
    render(<LandingScreen />);

    const onlineButton = screen.getByRole('button', { name: /play remotely/i });
    expect(onlineButton).toHaveAttribute('aria-disabled', 'false');

    await user.click(onlineButton);
    expect(dispatch).toHaveBeenCalledWith({ type: 'RESET_GAME' });
    expect(dispatch).toHaveBeenCalledWith({ type: 'SET_MODE', payload: 'remote' });
    expect(dispatch).toHaveBeenCalledWith({ type: 'SET_PHASE', payload: 'lobby' });
  });
});

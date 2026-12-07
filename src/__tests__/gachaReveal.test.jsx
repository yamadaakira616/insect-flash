import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import GachaScreen from '../screens/GachaScreen.jsx';
import { GACHA_COST } from '../utils/gameLogic.js';

vi.mock('../utils/sound.js', () => ({
  playGachaSlowTick: vi.fn(),
  playGachaReveal: vi.fn(),
}));

function setup(coins = GACHA_COST) {
  const onPull = vi.fn();
  render(<GachaScreen state={{ coins, stickerCounts: {} }} onBack={() => {}} onPull={onPull} />);
  return { onPull, pull: screen.getByRole('button', { name: /ガチャを引く/ }) };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('ガチャの開封', () => {
  it('shows the awarded sticker immediately on skip and never awards it twice', () => {
    vi.useFakeTimers();
    const { onPull, pull } = setup();
    fireEvent.click(pull);
    const [sticker] = onPull.mock.calls[0];
    fireEvent.click(screen.getByRole('button', { name: '演出をスキップ' }));
    act(() => vi.runAllTimers());
    expect(screen.getByRole('heading', { name: sticker.name })).toBeTruthy();
    expect(onPull).toHaveBeenCalledTimes(1);
  });

  it('presents the result immediately when reduced motion is requested', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { pull, onPull } = setup();
    fireEvent.click(pull);
    expect(screen.queryByRole('button', { name: '演出をスキップ' })).toBeNull();
    expect(screen.getByRole('heading', { name: onPull.mock.calls[0][0].name })).toBeTruthy();
  });

  it('does not start a draw without the required coins', () => {
    const { pull, onPull } = setup(GACHA_COST - 1);
    fireEvent.click(pull);
    expect(pull.disabled).toBe(true);
    expect(onPull).not.toHaveBeenCalled();
  });
});

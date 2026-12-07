import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import GachaScreen from '../screens/GachaScreen.jsx';
import { SERIES } from '../data/stickers.js';
import { playCapsuleCue } from '../utils/sound.js';
import { GACHA_COST } from '../utils/gameLogic.js';

vi.mock('../utils/sound.js', () => ({
  playCapsuleCue: vi.fn(),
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
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe('ガチャの開封', () => {
  it.each(SERIES)('keeps the $label capsule theme through every phase of its draw', ({ id, label, rate }) => {
    vi.useFakeTimers();
    const { pull, onPull } = setup();
    const shop = screen.getByRole('main');
    const earlier = SERIES.slice(0, SERIES.findIndex(series => series.id === id));
    const firstPercentile = earlier.reduce((sum, series) => sum + series.rate, 0);
    vi.spyOn(Math, 'random')
      .mockReturnValueOnce(0.5) // Request a regular draw.
      .mockReturnValueOnce((firstPercentile + rate / 2) / 100)
      .mockReturnValue(0);

    fireEvent.click(pull);
    expect(onPull.mock.calls[0][0].series).toBe(id);
    for (const phase of ['turning', 'arrival', 'charge', 'burst', 'result']) {
      expect(shop.dataset.phase).toBe(phase);
      expect(shop.dataset.series).toBe(id);
      if (phase !== 'result') act(() => vi.advanceTimersToNextTimer());
    }
    expect(shop.querySelector('.capsule-series').textContent).toContain(label);
  });

  it('shows the awarded sticker immediately on skip and never awards it twice', () => {
    vi.useFakeTimers();
    const { onPull, pull } = setup();
    fireEvent.click(pull);
    const [sticker] = onPull.mock.calls[0];
    fireEvent.click(screen.getByRole('button', { name: '演出をスキップ' }));
    act(() => vi.runAllTimers());
    expect(screen.getByRole('heading', { name: sticker.name })).toBeTruthy();
    const shop = screen.getByRole('main');
    expect(shop.dataset.series).toBe(sticker.series);
    fireEvent.click(screen.getByRole('button', { name: 'ガチャの入口へ' }));
    expect(shop.dataset.series).toBeUndefined();
    expect(onPull).toHaveBeenCalledTimes(1);
  });

  it('presents the result immediately when reduced motion is requested', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { pull, onPull } = setup();
    fireEvent.click(pull);
    expect(screen.queryByRole('button', { name: '演出をスキップ' })).toBeNull();
    expect(screen.getByRole('heading', { name: onPull.mock.calls[0][0].name })).toBeTruthy();
    expect(screen.getByRole('main').dataset.series).toBe(onPull.mock.calls[0][0].series);
  });

  it('finishes the full ultimate sequence, stopping each sound cue and charging once', () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const stopCue = vi.fn();
    playCapsuleCue.mockReturnValue(stopCue);
    const { pull, onPull } = setup();
    fireEvent.click(pull);
    for (const [phase, next, duration] of [
      ['turning', 'arrival', 1450], ['arrival', 'charge', 1350],
      ['charge', 'burst', 3250], ['burst', 'result', 1800],
    ]) {
      expect(playCapsuleCue).toHaveBeenLastCalledWith(phase, 'ultimate');
      act(() => vi.advanceTimersByTime(duration));
      expect(document.querySelector('.capsule-shop').dataset.phase).toBe(next);
    }
    expect(stopCue).toHaveBeenCalledTimes(4);
    expect(onPull).toHaveBeenCalledTimes(1);
  });

  it('does not start a draw without the required coins', () => {
    const { pull, onPull } = setup(GACHA_COST - 1);
    fireEvent.click(pull);
    expect(pull.disabled).toBe(true);
    expect(onPull).not.toHaveBeenCalled();
  });
});

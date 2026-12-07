import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import GachaScreen from '../screens/GachaScreen.jsx';
import { useGameState } from '../hooks/useGameState.js';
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
    for (const phase of ['turning', 'dispense', 'arrival', 'charge', 'unlock', 'burst', 'result']) {
      expect(shop.dataset.phase).toBe(phase);
      expect(shop.dataset.series).toBe(id);
      expect(Boolean(shop.querySelector('.jewel-theater__portrait img'))).toBe(phase === 'burst' || phase === 'result');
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
    expect(onPull).toHaveBeenCalledTimes(1);
  });

  it.each([false, true])('draws directly from the result and charges once per sticker (reduced motion: %s)', reducedMotion => {
    vi.useFakeTimers();
    vi.stubGlobal('matchMedia', () => ({ matches: reducedMotion }));
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const saveKey = 'sticker-book-v2';
    const balance = () => JSON.parse(localStorage.getItem(saveKey));
    const onBack = vi.fn();
    localStorage.setItem(saveKey, JSON.stringify({ coins: 2 * GACHA_COST + 50 }));
    function SavedGacha() {
      const { state, pullGacha } = useGameState();
      return <GachaScreen state={state} onPull={pullGacha} onBack={onBack} />;
    }

    render(<SavedGacha />);
    const shop = screen.getByRole('main');
    fireEvent.click(screen.getByRole('button', { name: /ガチャを引く/ }));
    if (!reducedMotion) fireEvent.click(screen.getByRole('button', { name: '演出をスキップ' }));
    const [stickerId] = Object.keys(balance().stickerCounts);
    expect(balance().coins).toBe(GACHA_COST + 50);

    const again = screen.getByRole('button', { name: /もう一度引く/ });
    expect(again.textContent).toContain(GACHA_COST + 'コイン');
    fireEvent.click(again);
    if (!reducedMotion) {
      expect(shop.dataset.phase).toBe('turning');
      act(() => vi.advanceTimersByTime(2400));
      act(() => vi.advanceTimersByTime(1500));
      expect(shop.querySelector('.jewel-theater').dataset.still).toBe('false');
      fireEvent.click(screen.getByRole('button', { name: '演出をスキップ' }));
    }
    expect(shop.dataset.phase).toBe('result');
    expect(screen.getByText(/これで2まい/)).toBeTruthy();
    const exhausted = screen.getByRole('button', { name: /もう一度引く/ });
    expect(exhausted.disabled).toBe(true);
    expect(screen.getByText(/あと50コイン/)).toBeTruthy();
    fireEvent.click(exhausted);
    expect(balance()).toMatchObject({ coins: 50, stickerCounts: { [stickerId]: 2 } });
    fireEvent.click(screen.getByRole('button', { name: 'ホームへ' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    localStorage.removeItem(saveKey);
  });

  it('presents the result immediately when reduced motion is requested', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const { pull, onPull } = setup();
    fireEvent.click(pull);
    expect(screen.queryByRole('button', { name: '演出をスキップ' })).toBeNull();
    expect(screen.getByRole('heading', { name: onPull.mock.calls[0][0].name })).toBeTruthy();
    expect(screen.getByRole('main').dataset.series).toBe(onPull.mock.calls[0][0].series);
  });

  it.each(['dispense', 'unlock'])('can skip the %s pause without restarting the reveal', target => {
    vi.useFakeTimers();
    const stopCue = vi.fn();
    playCapsuleCue.mockReturnValue(stopCue);
    const { pull, onPull } = setup();
    fireEvent.click(pull);
    for (const phase of ['turning', 'dispense', 'arrival', 'charge', 'unlock']) {
      if (phase === target) break;
      act(() => vi.advanceTimersToNextTimer());
    }
    const shop = screen.getByRole('main');
    expect(shop.dataset.phase).toBe(target);
    expect(shop.querySelector('.jewel-theater__portrait img')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '演出をスキップ' }));
    act(() => vi.runAllTimers());
    expect(shop.dataset.phase).toBe('result');
    expect(stopCue.mock.calls.length).toBe(playCapsuleCue.mock.calls.length);
    expect(onPull).toHaveBeenCalledTimes(1);
  });

  it('finishes the full ultimate sequence, stopping each sound cue and charging once', () => {
    vi.useFakeTimers();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const stopCue = vi.fn();
    playCapsuleCue.mockReturnValue(stopCue);
    const { pull, onPull } = setup();
    fireEvent.click(pull);
    for (const [phase, next, duration] of [
      ['turning', 'dispense', 2400], ['dispense', 'arrival', 1500], ['arrival', 'charge', 1450],
      ['charge', 'unlock', 3900], ['unlock', 'burst', 1850], ['burst', 'result', 2000],
    ]) {
      expect(playCapsuleCue).toHaveBeenLastCalledWith(phase, 'ultimate');
      act(() => vi.advanceTimersByTime(duration));
      expect(document.querySelector('.capsule-shop').dataset.phase).toBe(next);
    }
    expect(stopCue).toHaveBeenCalledTimes(6);
    expect(onPull).toHaveBeenCalledTimes(1);
  });

  it('does not start a draw without the required coins', () => {
    const { pull, onPull } = setup(GACHA_COST - 1);
    fireEvent.click(pull);
    expect(pull.disabled).toBe(true);
    expect(onPull).not.toHaveBeenCalled();
  });
});

import React from 'react';

export default function GachaHeader({ title, coins, onBack, backLabel = 'ホームにもどる' }) {
  return (
    <header className="capsule-nav">
      <button type="button" onClick={onBack} className="capsule-back" aria-label={backLabel}>
        <i aria-hidden="true" />
      </button>
      <h1>{title}</h1>
      <span className="capsule-balance">
        <i className="capsule-coin" aria-hidden="true" /> {coins.toLocaleString()}<small> コイン</small>
      </span>
    </header>
  );
}

import React from 'react';
import '../capsule-theater.css';

const sky = [
  [9, 22, 9], [20, 13, 5], [36, 9, 7], [63, 11, 4], [86, 17, 10],
  [13, 56, 5], [7, 76, 8], [25, 86, 6], [76, 84, 8], [91, 64, 5],
  [80, 37, 6], [23, 39, 7], [59, 88, 4], [96, 42, 6],
];

const cutins = { legend: 'LEGEND', ultimate: 'ULTIMATE' };

function CrystalCapsule({ unlocking }) {
  return (
    <div className="jewel-orb">
      <div className="jewel-orb__half jewel-orb__lid" />
      <div className="jewel-orb__half jewel-orb__cup" />
      {unlocking && <i className="jewel-orb__seam" />}
      <div className="jewel-orb__seal"><span>✦</span></div>
    </div>
  );
}

export default function CapsuleTheater({ phase, tier, sticker, skipMotion }) {
  const showingPrize = phase === 'burst' || phase === 'result';
  const cutin = phase === 'charge' && cutins[tier];
  return (
    <div className="jewel-theater" data-phase={phase} data-tier={tier} data-still={Boolean(skipMotion)} aria-hidden="true">
      <div className="jewel-theater__sky">
        {sky.map(([x, y, size]) => (
          <i key={x} style={{ left: x + '%', top: y + '%', width: size, height: size }} />
        ))}
      </div>
      <div className="jewel-theater__firmament" />
      {phase === 'charge' && (
        <div className="jewel-theater__infall">
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} style={{ '--angle': (i * 30 + 8) + 'deg', '--delay': (i % 4 * 160) + 'ms' }} />
          ))}
        </div>
      )}
      {phase === 'burst' && <div className="jewel-theater__corona" />}
      <div className="jewel-theater__dial">
        <span className="jewel-theater__orbit" />
        <span className="jewel-theater__orbit jewel-theater__orbit--inner" />
        <span className="jewel-theater__horizon" />
      </div>
      {phase !== 'result' && <CrystalCapsule unlocking={phase === 'unlock'} />}
      {phase === 'unlock' && (
        <div className="jewel-theater__locks"><i /><i /><i /></div>
      )}
      {showingPrize && (
        <div className="jewel-theater__portrait">
          <div className="jewel-theater__mount" />
          <img src={sticker.imagePath} alt="" />
        </div>
      )}
      {phase === 'burst' && (
        <div className="jewel-theater__firework">
          {Array.from({ length: 24 }, (_, i) => (
            <i key={i} style={{ '--angle': i * 15 + 'deg', '--reach': (6.2 + i % 4 * .75) + 'rem', '--delay': (i % 3) * 70 + 'ms' }} />
          ))}
        </div>
      )}
      {cutin && <span className="jewel-theater__ribbon">{cutin}</span>}
    </div>
  );
}

import { useState } from 'react';
import CollectionHeader from '../components/CollectionHeader.jsx';
import StickerBookPage from '../components/StickerBookPage.jsx';

const TOTAL_PAGES = 10;

export default function StickerBookScreen({ state, onBack, onUpdatePage }) {
  const [pageIndex, setPageIndex] = useState(0);
  const pageData = state.bookPages?.[pageIndex] ?? { placed: [], colorIndex: 0, decos: [] };
  const placed = Array.isArray(pageData) ? pageData : (pageData.placed ?? []);
  const colorIndex = Array.isArray(pageData) ? 0 : (pageData.colorIndex ?? 0);
  const decos = Array.isArray(pageData) ? [] : (pageData.decos ?? []);

  return (
    <main className="collection-page collection-book">
      <CollectionHeader title="シールブック" onBack={onBack}>
        <span className="collection-wallet">{pageIndex + 1} / {TOTAL_PAGES} ページ</span>
      </CollectionHeader>
      <div className="collection-body collection-book-body">
        <div className="collection-book-pages" role="group" aria-label="シール帳のページ">
          {Array.from({ length: TOTAL_PAGES }, (_, i) => (
            <button key={i} type="button" onClick={() => setPageIndex(i)} aria-pressed={i === pageIndex} aria-label={`${i + 1}ページ`}>
              {i + 1}
            </button>
          ))}
        </div>
        <div className="collection-book-editor">
          <StickerBookPage key={pageIndex}
            pageIndex={pageIndex}
            placed={placed}
            colorIndex={colorIndex}
            decos={decos}
            collection={state.collection}
            onUpdate={newPlaced => onUpdatePage(pageIndex, { placed: newPlaced })}
            onUpdateColor={ci => onUpdatePage(pageIndex, { colorIndex: ci })}
            onUpdateDecos={newDecos => onUpdatePage(pageIndex, { decos: newDecos })}
          />
        </div>
      </div>
    </main>
  );
}

import React from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';

// Thumbnails for report photos. With `onOpen`, a click opens the photo in the page's lightbox;
// without it, the full image opens in a new tab.
export default function PhotoGrid({ images = [], onOpen }) {
  const { t } = useLanguage();
  return (
    <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
      {images.map((image) => (
        <li key={image.id}>
          {onOpen ? (
            <button
              type="button"
              onClick={() => onOpen(image)}
              aria-label={t('viewImage', { name: image.name })}
              className="block w-full overflow-hidden rounded-xl border border-border transition hover:opacity-90"
            >
              <img src={image.url} alt="" className="h-24 w-full object-cover" />
            </button>
          ) : (
            <a
              href={image.url}
              target="_blank"
              rel="noreferrer"
              aria-label={t('viewImage', { name: image.name })}
              className="block overflow-hidden rounded-xl border border-border transition hover:opacity-90"
            >
              <img src={image.url} alt="" className="h-24 w-full object-cover" />
            </a>
          )}
        </li>
      ))}
    </ul>
  );
}

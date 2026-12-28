import L from 'leaflet';

const CHECK_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

const cache = new Map();

export function getPoiIcon(status, index) {
  const key = `${status}-${index}`;
  if (cache.has(key)) return cache.get(key);

  const icon = L.divIcon({
    className: 'bq-poi-wrapper',
    html: `
      <div class="bq-poi bq-poi--${status}">
        <div class="bq-poi__tag">
          ${status === 'available' ? '<span class="bq-poi__ring"></span>' : ''}
          ${index + 1}
          ${status === 'completed' ? `<span class="bq-poi__check">${CHECK_SVG}</span>` : ''}
        </div>
        <span class="bq-poi__stem"></span>
      </div>`,
    iconSize: [34, 42],
    iconAnchor: [17, 41],
    popupAnchor: [0, -40],
    tooltipAnchor: [0, -2],
  });
  cache.set(key, icon);
  return icon;
}

export function getPlayerIcon(mode, rawInitial = '') {
  // Sanitised: only one letter/digit is injected into the marker HTML.
  const initial = (rawInitial.match(/[\p{L}\p{N}]/u)?.[0] ?? '').toUpperCase();
  const key = `player-${mode}-${initial}`;
  if (cache.has(key)) return cache.get(key);
  const icon = L.divIcon({
    className: 'bq-player-wrapper',
    html: `
      <div class="bq-player bq-player--${mode}">
        <span class="bq-player__pulse"></span>
        <div class="bq-player__body">${initial ? `<span>${initial}</span>` : ''}</div>
      </div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -16],
  });
  cache.set(key, icon);
  return icon;
}

export const OFFLINE_TILE = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#ece2cc"/><path d="M0 0H256M0 64H256M0 128H256M0 192H256M0 0V256M64 0V256M128 0V256M192 0V256" stroke="#dccdab" stroke-width="1"/></svg>',
)}`;

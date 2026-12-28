import { useEffect, useRef } from 'react';
import { AttributionControl, Circle, MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Crosshair, Landmark, Minus, Navigation, Plus } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { getPlayerIcon, getPoiIcon, OFFLINE_TILE } from '../utils/mapIcons';
import { formatDistance } from '../utils/geo';
import { BARI_CENTER, MAP_ZOOM } from '../config';

const CIRCLE_STYLES = {
  locked: { color: '#15324a', fillColor: '#15324a', fillOpacity: 0.04, weight: 1.2, dashArray: '4 5', opacity: 0.6 },
  available: { color: '#1b7f8e', fillColor: '#1b7f8e', fillOpacity: 0.14, weight: 2 },
  completed: { color: '#48572f', fillColor: '#48572f', fillOpacity: 0.08, weight: 1.2 },
};

function ClickToMove() {
  const { locationMode, movePlayer } = useGame();
  useMapEvents({
    click(event) {
      if (locationMode === 'demo') movePlayer(event.latlng);
    },
  });
  return null;
}

function FocusController() {
  const { mapFocus } = useGame();
  const map = useMap();
  useEffect(() => {
    if (!mapFocus) return;
    map.flyTo([mapFocus.lat, mapFocus.lng], mapFocus.zoom ?? map.getZoom(), { duration: 0.9 });
  }, [mapFocus, map]);
  return null;
}

function MapControls() {
  const { playerPosition, focusOn } = useGame();
  const map = useMap();
  const ref = useRef(null);

  useEffect(() => {
    if (ref.current) {
      L.DomEvent.disableClickPropagation(ref.current);
      L.DomEvent.disableScrollPropagation(ref.current);
    }
  }, []);

  const btn =
    'grid size-9 place-items-center bg-limestone-50 text-ink hover:bg-limestone-200 disabled:text-ink/30';

  return (
    <div ref={ref} className="absolute top-3 right-3 z-[800] flex flex-col gap-2">
      <div className="flex flex-col divide-y divide-ink/30 border border-ink">
        <button type="button" className={btn} onClick={() => map.zoomIn()} aria-label="Zoom in">
          <Plus className="size-4.5" />
        </button>
        <button type="button" className={btn} onClick={() => map.zoomOut()} aria-label="Zoom out">
          <Minus className="size-4.5" />
        </button>
      </div>
      <button
        type="button"
        className={`${btn} border border-ink`}
        onClick={() => focusOn(playerPosition, Math.max(map.getZoom(), 17))}
        disabled={!playerPosition}
        aria-label="Center on player"
      >
        <Crosshair className="size-4.5" />
      </button>
      <button
        type="button"
        className={`${btn} border border-ink`}
        onClick={() => focusOn(BARI_CENTER, MAP_ZOOM.initial)}
        aria-label="Show all landmarks"
      >
        <Landmark className="size-4.5" />
      </button>
    </div>
  );
}

function PoiPopup({ state }) {
  const { openMission, teleportTo, locationMode } = useGame();
  const map = useMap();
  const { poi, status, distance, index } = state;
  const statusText = { locked: 'not visited', available: 'you are here', completed: 'visited' }[status];

  return (
    <div className="p-3.5 pr-8">
      <p className="label-caps text-ink-soft">
        No. {index + 1} · {poi.category}
      </p>
      <p className="mt-1 font-display text-lg leading-tight font-semibold text-ink">{poi.name}</p>
      <p className="mt-1 text-xs text-ink-soft">
        {formatDistance(distance)} away ·{' '}
        <span className={status === 'available' ? 'font-semibold text-accent-600' : status === 'completed' ? 'text-olive-600' : ''}>
          {statusText}
        </span>
      </p>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => {
            map.closePopup();
            openMission(poi.id);
          }}
          className={`flex-1 rounded-sm py-2 text-xs font-bold text-white ${status === 'available' ? 'bg-accent-500' : 'bg-ink'}`}
        >
          {status === 'available' ? 'Begin' : status === 'completed' ? 'Read again' : 'Read the story'}
        </button>
        {status !== 'available' && locationMode === 'demo' && (
          <button
            type="button"
            onClick={() => {
              map.closePopup();
              teleportTo(poi.id);
            }}
            className="inline-flex items-center gap-1 rounded-sm border border-ink px-3 py-2 text-xs font-bold text-ink"
          >
            <Navigation className="size-3.5" /> Go
          </button>
        )}
      </div>
    </div>
  );
}

export default function MapView() {
  const { poiStates, playerPosition, locationMode, gps, nearestOpen, profile } = useGame();

  return (
    <div className="absolute inset-0 isolate z-0">
      <MapContainer
        center={[BARI_CENTER.lat, BARI_CENTER.lng]}
        zoom={MAP_ZOOM.initial}
        minZoom={MAP_ZOOM.min}
        maxZoom={MAP_ZOOM.max}
        zoomControl={false}
        attributionControl={false}
        className="h-full w-full"
      >
        <AttributionControl position="topleft" prefix={false} />
        <TileLayer
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          maxZoom={MAP_ZOOM.max}
          errorTileUrl={OFFLINE_TILE}
          crossOrigin
        />

        <ClickToMove />
        <FocusController />
        <MapControls />

        {poiStates.map((s) => (
          <Circle
            key={`fence-${s.poi.id}-${s.status}`}
            center={[s.poi.lat, s.poi.lng]}
            radius={s.poi.radius}
            pathOptions={CIRCLE_STYLES[s.status]}
          />
        ))}

        {playerPosition && nearestOpen && !nearestOpen.inside && (
          <Polyline
            positions={[
              [playerPosition.lat, playerPosition.lng],
              [nearestOpen.poi.lat, nearestOpen.poi.lng],
            ]}
            pathOptions={{ color: '#1b7f8e', weight: 2, dashArray: '1 7', lineCap: 'round', opacity: 0.9 }}
            interactive={false}
          />
        )}

        {poiStates.map((s) => (
          <Marker key={s.poi.id} position={[s.poi.lat, s.poi.lng]} icon={getPoiIcon(s.status, s.index)}>
            <Tooltip permanent direction="bottom" offset={[0, 4]} className="bq-label">
              {s.poi.shortName}
            </Tooltip>
            <Popup closeButton>
              <PoiPopup state={s} />
            </Popup>
          </Marker>
        ))}

        {playerPosition && (
          <>
            {locationMode === 'gps' && gps.accuracy && (
              <Circle
                center={[playerPosition.lat, playerPosition.lng]}
                radius={gps.accuracy}
                pathOptions={{ color: '#336a88', fillColor: '#336a88', fillOpacity: 0.08, weight: 1 }}
                interactive={false}
              />
            )}
            <Marker
              position={[playerPosition.lat, playerPosition.lng]}
              icon={getPlayerIcon(locationMode, profile?.name ?? '')}
              zIndexOffset={1000}
              keyboard={false}
            >
              <Tooltip direction="top" offset={[0, -18]}>
                {locationMode === 'demo' ? 'You (demo position)' : 'You (GPS)'}
              </Tooltip>
            </Marker>
          </>
        )}
      </MapContainer>
    </div>
  );
}

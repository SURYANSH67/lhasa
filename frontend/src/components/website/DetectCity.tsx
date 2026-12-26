'use client';

import { useEffect, useRef, useState } from 'react';
import { LocateFixed } from 'lucide-react';

// Approximate service areas. Coordinates stay in this browser.
const areas: [string, number, number, number][] = [
  ['Delhi', 28.63, 77.22, 13],
  ['Delhi', 28.73, 77.12, 9],
  ['Delhi', 28.59, 77.046, 8],
  ['Delhi', 28.53, 77.21, 7],
  ['Noida', 28.57, 77.36, 8],
  ['Noida', 28.50, 77.40, 6],
  ['Greater Noida', 28.47, 77.51, 9],
  ['Greater Noida', 28.60, 77.45, 6],
  ['Gurugram', 28.46, 77.03, 11],
  ['Ghaziabad', 28.67, 77.44, 10],
  ['Ghaziabad', 28.65, 77.36, 5],
  ['Faridabad', 28.41, 77.31, 11],
];

function nearbyCity({ latitude, longitude, accuracy }: GeolocationCoordinates) {
  if (accuracy > 5000) return;
  const matches = areas.map(([city, lat, lon, radius]) => ({
    city, radius, distance: Math.hypot((latitude - lat) * 111, (longitude - lon) * 98),
  })).sort((a, b) => a.distance - b.distance);
  const nearest = matches[0];
  if (nearest.distance > nearest.radius ||
      matches.some(m => m.city !== nearest.city && m.distance - nearest.distance < Math.max(1, accuracy / 500))) return;
  return nearest.city;
}

export function DetectCity({ value, onCity, noidaLabel, disabled = false }: {
  value: string; onCity: (city: string) => void; noidaLabel?: string; disabled?: boolean;
}) {
  const [pending, setPending] = useState(false);
  const [note, setNote] = useState('');
  const generation = useRef(0);
  const latest = useRef(onCity);
  useEffect(() => { latest.current = onCity; }, [onCity]);
  useEffect(() => {
    setPending(false);
    setNote('');
    return () => { generation.current++; };
  }, [value, disabled]);

  function locate() {
    const request = ++generation.current;
    function fail(message: string) {
      if (generation.current !== request) return;
      setPending(false);
      setNote(message);
    }
    const unavailable = 'Couldn’t detect a nearby NCR city. Please set the city manually.';
    if (!window.isSecureContext) return fail('Location needs HTTPS or localhost. Please enter your city manually.');
    if (!navigator.geolocation) return fail(unavailable);
    setNote('');
    setPending(true);
    navigator.geolocation.getCurrentPosition(position => {
      if (generation.current !== request) return;
      const city = nearbyCity(position.coords);
      if (!city) return fail(position.coords.accuracy > 5000
        ? 'Your location is too approximate. Please choose your city manually.' : unavailable);
      setPending(false);
      const detected = noidaLabel && city.includes('Noida') ? noidaLabel : city;
      latest.current(detected);
      if (detected === value) setNote('Detected ' + city + '.');
    }, error => fail(error.code === 1 ? 'Allow location in your browser settings or enter your city manually.' : unavailable),
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
  }

  return (
    <div>
      <button type="button" onClick={locate} disabled={pending || disabled}
        className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-coffee-brown hover:underline disabled:opacity-60">
        <LocateFixed size={15} aria-hidden />{pending ? 'Locating…' : 'Use my location'}
      </button>
      <span role="status" className="block text-xs font-normal text-dark-walnut/80">{note}</span>
    </div>
  );
}

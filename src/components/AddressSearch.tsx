import { useEffect, useRef, useState } from 'react';
import { useMapsLibrary } from '@vis.gl/react-google-maps';
import type { Origin } from '../types';
import { SearchIcon } from './Icons';

/**
 * 地址／地標自動完成（Places API (New) 的 AutocompleteSuggestion）。
 * 必須放在 <APIProvider> 裡面；使用 session token，選定地點時才計一次費。
 */
export function AddressSearch({ onPick }: { onPick: (o: Origin) => void }) {
  const places = useMapsLibrary('places');
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [error, setError] = useState<string | null>(null);
  const tokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const reqId = useRef(0);

  useEffect(() => {
    if (!places || input.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    const id = ++reqId.current;
    const t = setTimeout(async () => {
      tokenRef.current ??= new places.AutocompleteSessionToken();
      try {
        const res = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input,
          sessionToken: tokenRef.current,
          includedRegionCodes: ['tw'],
          language: 'zh-TW',
          region: 'tw',
        });
        if (id === reqId.current) setSuggestions(res.suggestions.filter((s) => s.placePrediction));
        setError(null);
      } catch {
        if (id === reqId.current) setError('地址搜尋暫時無法使用，請改用定位或選縣市。');
      }
    }, 250);
    return () => clearTimeout(t);
  }, [input, places]);

  async function pick(s: google.maps.places.AutocompleteSuggestion) {
    const pred = s.placePrediction;
    if (!pred) return;
    try {
      const place = pred.toPlace();
      await place.fetchFields({ fields: ['location', 'displayName', 'formattedAddress'] });
      tokenRef.current = null;
      if (!place.location) throw new Error('no location');
      onPick({
        lat: place.location.lat(),
        lng: place.location.lng(),
        label: place.displayName || pred.mainText?.text || pred.text.text,
      });
    } catch {
      setError('取得這個地點的位置失敗，請換個關鍵字再試。');
    }
  }

  return (
    <div className="address-search">
      <label className="input-wrap">
        <SearchIcon />
        <input
          type="search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="輸入地址、交流道或地標，例如：楊梅交流道"
          aria-label="輸入地址或地標"
          enterKeyHint="search"
          autoComplete="off"
        />
      </label>
      {suggestions.length > 0 ? (
        <ul className="suggestions" role="listbox">
          {suggestions.map((s) => {
            const p = s.placePrediction!;
            return (
              <li key={p.placeId}>
                <button role="option" aria-selected="false" onClick={() => pick(s)}>
                  <strong>{p.mainText?.text ?? p.text.text}</strong>
                  {p.secondaryText ? <span className="muted">{p.secondaryText.text}</span> : null}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      {error ? <p className="error">{error}</p> : null}
    </div>
  );
}

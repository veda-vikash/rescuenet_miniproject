import { useState, useCallback } from 'react';

export const useGeolocation = () => {
  const [coords, setCoords] = useState({ lat: 13.0827, lng: 80.2707 });
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');

  const detectLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser. Please enter coordinates manually.');
      return;
    }
    setLocating(true);
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
        });
        setLocating(false);
      },
      (err) => {
        setGeoError(err.message || 'Unable to retrieve location. You can enter it manually.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }, []);

  return { coords, setCoords, locating, geoError, detectLocation };
};

/**
 * MapPickerModal.jsx — Interactive Leaflet + OpenStreetMap Pin Picker (Temporarily Disabled / Commented Out in CheckoutModal)
 *
 * Description:
 * - Provides a full-screen/modal interactive map powered by Leaflet (street + Esri satellite toggle).
 * - Supports place search (Nominatim + ArcGIS fallback + Chapainawabganj local presets),
 *   "আমার GPS" one-tap recentering, and click/drag pin placement with live reverse-geocoded address preview.
 * - Currently commented out in `CheckoutModal.jsx` in favor of direct 1-tap browser GPS auto-fill.
 *   To re-enable, uncomment the `MapPickerModal` import, `showMapPicker` state, `handleMapConfirm`, and JSX in `CheckoutModal.jsx`.
 */
import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Check, Layers, LocateFixed, MapPin, Search, X } from 'lucide-react';

const DEFAULT_CENTER = { lat: 24.5965, lng: 88.2775 }; // চাঁপাইনবাবগঞ্জ সদর

const BN_TO_EN_ALIASES = [
    { keywords: ['বাতেন', 'baten'], query: 'Baten Khan Mor, Chapainawabganj' },
    { keywords: ['নিউ মার্কেট', 'new market'], query: 'New Market, Chapainawabganj' },
    { keywords: ['কলেজ পাড়া', 'কলেজ পাড়া', 'college para'], query: 'College Para, Chapainawabganj' },
    { keywords: ['আরামবাগ', 'arambagh'], query: 'Arambagh, Chapainawabganj' },
    { keywords: ['শিবগঞ্জ', 'shibganj'], query: 'Shibganj, Chapainawabganj' },
    { keywords: ['গোমস্তাপুর', 'gomostapur'], query: 'Gomostapur, Chapainawabganj' },
    { keywords: ['রহনপুর', 'rohanpur'], query: 'Rohanpur, Chapainawabganj' },
    { keywords: ['নাচোল', 'nachole'], query: 'Nachole, Chapainawabganj' },
    { keywords: ['ভোলাহাট', 'bholahat'], query: 'Bholahat, Chapainawabganj' },
];

const LOCAL_AREA_PRESETS = [
    {
        keywords: ['শিবগঞ্জ', 'shibganj'],
        display_name: 'শিবগঞ্জ, চাঁপাইনবাবগঞ্জ',
        lat: 24.6833,
        lng: 88.15,
    },
    {
        keywords: ['গোমস্তাপুর', 'gomostapur', 'রহনপুর', 'rohanpur'],
        display_name: 'গোমস্তাপুর / রহনপুর, চাঁপাইনবাবগঞ্জ',
        lat: 24.8194,
        lng: 88.3208,
    },
    {
        keywords: ['নাচোল', 'nachole'],
        display_name: 'নাচোল, চাঁপাইনবাবগঞ্জ',
        lat: 24.7289,
        lng: 88.4161,
    },
    {
        keywords: ['ভোলাহাট', 'bholahat'],
        display_name: 'ভোলাহাট, চাঁপাইনবাবগঞ্জ',
        lat: 24.9489,
        lng: 88.1981,
    },
    {
        keywords: ['সদর', 'sadar', 'চাঁপাইনবাবগঞ্জ', 'chapai'],
        display_name: 'চাঁপাইনবাবগঞ্জ সদর',
        lat: 24.5965,
        lng: 88.2775,
    },
];

const PIN_ICON = L.divIcon({
    className: 'gas-lagbe-map-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px 9999px 9999px 0;background:#ea580c;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.35);transform:rotate(-45deg);"></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
});

export default function MapPickerModal({ initialLat, initialLng, onConfirm, onClose }) {
    const mapContainerRef = useRef(null);
    const mapRef = useRef(null);
    const markerRef = useRef(null);
    const tileLayerRef = useRef(null);
    const skipNextReverseRef = useRef(false);

    const startLat = initialLat ?? DEFAULT_CENTER.lat;
    const startLng = initialLng ?? DEFAULT_CENTER.lng;

    const [coords, setCoords] = useState({ lat: startLat, lng: startLng });
    const [addressPreview, setAddressPreview] = useState('');
    const [loadingAddress, setLoadingAddress] = useState(false);
    const [locating, setLocating] = useState(false);
    const [mapType, setMapType] = useState('street'); // 'street' | 'satellite'
    const [searchQuery, setSearchQuery] = useState('');
    const [searching, setSearching] = useState(false);
    const [searchResults, setSearchResults] = useState([]);
    const [searchError, setSearchError] = useState('');

    const fetchAddress = async (lat, lng, signal) => {
        setLoadingAddress(true);
        try {
            const res = await fetch(
                `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=bn,en`,
                { signal }
            );
            if (res.ok) {
                const data = await res.json();
                setAddressPreview(data?.display_name || '');
            }
        } catch (err) {
            if (err.name !== 'AbortError') {
                setAddressPreview('');
            }
        } finally {
            setLoadingAddress(false);
        }
    };

    useEffect(() => {
        if (!mapContainerRef.current || mapRef.current) return;

        const map = L.map(mapContainerRef.current, {
            center: [startLat, startLng],
            zoom: 15,
            zoomControl: true,
        });

        tileLayerRef.current = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap',
            maxZoom: 19,
        }).addTo(map);

        const marker = L.marker([startLat, startLng], {
            icon: PIN_ICON,
            draggable: true,
        }).addTo(map);

        const updatePosition = (lat, lng) => {
            const fixedLat = Number(lat.toFixed(7));
            const fixedLng = Number(lng.toFixed(7));
            setCoords({ lat: fixedLat, lng: fixedLng });
        };

        map.on('click', (e) => {
            marker.setLatLng(e.latlng);
            updatePosition(e.latlng.lat, e.latlng.lng);
        });

        marker.on('dragend', () => {
            const pos = marker.getLatLng();
            updatePosition(pos.lat, pos.lng);
        });

        mapRef.current = map;
        markerRef.current = marker;

        // If no initial coordinates were provided, try centering on user's current GPS once
        if (initialLat == null && initialLng == null && navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    const gLat = Number(pos.coords.latitude.toFixed(7));
                    const gLng = Number(pos.coords.longitude.toFixed(7));
                    map.setView([gLat, gLng], 16);
                    marker.setLatLng([gLat, gLng]);
                    setCoords({ lat: gLat, lng: gLng });
                },
                () => {
                    // Keep Chapainawabganj default center if denied
                },
                { enableHighAccuracy: true, timeout: 6000, maximumAge: 60000 }
            );
        }

        return () => {
            map.remove();
            mapRef.current = null;
            markerRef.current = null;
            tileLayerRef.current = null;
        };
    }, []);

    useEffect(() => {
        if (!mapRef.current || !tileLayerRef.current) return;
        mapRef.current.removeLayer(tileLayerRef.current);

        const nextLayer =
            mapType === 'satellite'
                ? L.tileLayer(
                      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
                      { attribution: '&copy; Esri', maxZoom: 19 }
                  )
                : L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                      attribution: '&copy; OpenStreetMap',
                      maxZoom: 19,
                  });

        tileLayerRef.current = nextLayer.addTo(mapRef.current);
    }, [mapType]);

    useEffect(() => {
        if (skipNextReverseRef.current) {
            skipNextReverseRef.current = false;
            return;
        }
        const controller = new AbortController();
        const timer = setTimeout(() => {
            fetchAddress(coords.lat, coords.lng, controller.signal);
        }, 250);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [coords.lat, coords.lng]);

    const handleSearch = async (e) => {
        e.preventDefault();
        const q = searchQuery.trim();
        if (!q) return;
        setSearching(true);
        setSearchError('');

        const lowerQ = q.toLowerCase();
        const localMatches = LOCAL_AREA_PRESETS.filter((item) =>
            item.keywords.some((kw) => lowerQ.includes(kw))
        ).map((item, idx) => ({
            place_id: `local-${idx}`,
            display_name: item.display_name,
            lat: item.lat,
            lon: item.lng,
        }));

        try {
            const aliasMatch = BN_TO_EN_ALIASES.find((a) =>
                a.keywords.some((kw) => lowerQ.includes(kw))
            );
            const queryWithCity = aliasMatch
                ? aliasMatch.query
                : q.includes('চাঁপাইনবাবগঞ্জ') || lowerQ.includes('chapai')
                    ? q
                    : `${q}, Chapainawabganj`;

            const res = await fetch(
                `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
                    queryWithCity
                )}&countrycodes=bd&limit=5&accept-language=bn,en`
            );
            const osmData = res.ok ? await res.json() : [];

            let arcgisData = [];
            if (!Array.isArray(osmData) || osmData.length === 0) {
                const arcRes = await fetch(
                    `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?SingleLine=${encodeURIComponent(
                        queryWithCity
                    )}&countryCode=BGD&outFields=Addr_type,Match_addr&maxLocations=5&f=json`
                );
                if (arcRes.ok) {
                    const arcJson = await arcRes.json();
                    arcgisData = (arcJson?.candidates || [])
                        // Reject generic city/district matches when user searched a specific street/mor
                        .filter((c) => {
                            const addrType = c.attributes?.Addr_type || '';
                            const isGenericCity = ['Locality', 'Subregion', 'Region', 'Country'].includes(addrType);
                            return !isGenericCity && c.location?.y != null && c.location?.x != null;
                        })
                        .map((c, idx) => ({
                            place_id: `arcgis-${idx}`,
                            display_name: c.address,
                            lat: c.location.y,
                            lon: c.location.x,
                        }));
                }
            }

            const combined = [
                ...(Array.isArray(osmData) ? osmData : []),
                ...arcgisData,
                ...localMatches,
            ];

            if (combined.length === 0) {
                setSearchResults([]);
                setSearchError('জায়গাটি পাওয়া যায়নি। ইংরেজিতে (যেমন: Baten Khan Mor) অথবা পাশের এলাকার নাম লিখে দেখুন।');
            } else {
                setSearchResults(combined.slice(0, 6));
            }
        } catch {
            if (localMatches.length > 0) {
                setSearchResults(localMatches);
            } else {
                setSearchError('লোকেশন খুঁজতে সমস্যা হয়েছে।');
            }
        } finally {
            setSearching(false);
        }
    };

    const handleSelectResult = (place) => {
        const pLat = Number(Number(place.lat).toFixed(7));
        const pLng = Number(Number(place.lon).toFixed(7));
        if (mapRef.current && markerRef.current) {
            mapRef.current.setView([pLat, pLng], 17);
            markerRef.current.setLatLng([pLat, pLng]);
        }
        if (place.display_name) {
            skipNextReverseRef.current = true;
            setAddressPreview(place.display_name);
        }
        setCoords({ lat: pLat, lng: pLng });
        setSearchResults([]);
        setSearchError('');
    };

    const handleUseMyGps = () => {
        if (!navigator.geolocation) return;
        setLocating(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const gLat = Number(pos.coords.latitude.toFixed(7));
                const gLng = Number(pos.coords.longitude.toFixed(7));
                if (mapRef.current && markerRef.current) {
                    mapRef.current.setView([gLat, gLng], 17);
                    markerRef.current.setLatLng([gLat, gLng]);
                }
                setCoords({ lat: gLat, lng: gLng });
                setLocating(false);
            },
            () => {
                setLocating(false);
            },
            { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
        );
    };

    return (
        <div
            className="fixed inset-0 z-[60] bg-slate-900/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={onClose}
        >
            <div
                className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[92vh]"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div>
                        <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-1.5">
                            <MapPin className="w-4 h-4 text-brand" />
                            <span>ম্যাপে আপনার লোকেশন পিন করুন</span>
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            ম্যাপে ট্যাপ করুন অথবা পিনটি ড্র্যাগ করে সঠিক জায়গায় বসান
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="বন্ধ করুন"
                        className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 relative">
                    <form onSubmit={handleSearch} className="flex items-center gap-2">
                        <div className="relative flex-1">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                                type="search"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="এলাকা বা রাস্তার নাম লিখুন (যেমন: নিউ মার্কেট, চাঁপাইনবাবগঞ্জ)..."
                                className="ui-input pl-8 py-2 text-xs"
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={searching || !searchQuery.trim()}
                            className="btn-dark text-xs py-2 px-3 shrink-0 disabled:opacity-50"
                        >
                            {searching ? 'খুঁজছে...' : 'খুঁজুন'}
                        </button>
                    </form>

                    {searchError && (
                        <p className="mt-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                            {searchError}
                        </p>
                    )}

                    {searchResults.length > 0 && (
                        <ul className="mt-2 max-h-40 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 shadow-lg">
                            {searchResults.map((place) => (
                                <li key={place.place_id}>
                                    <button
                                        type="button"
                                        onClick={() => handleSelectResult(place)}
                                        className="w-full text-left px-3 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-start gap-2 cursor-pointer"
                                    >
                                        <MapPin className="w-3.5 h-3.5 text-brand shrink-0 mt-0.5" />
                                        <span className="line-clamp-2">{place.display_name}</span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>

                <div className="relative w-full h-72 sm:h-80 bg-slate-100 dark:bg-slate-800">
                    <div ref={mapContainerRef} className="w-full h-full z-0" />
                    <button
                        type="button"
                        onClick={() => setMapType((prev) => (prev === 'street' ? 'satellite' : 'street'))}
                        className="absolute top-3 right-3 z-[400] bg-white dark:bg-slate-900 text-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 shadow-md rounded-xl px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                        <Layers className="w-3.5 h-3.5 text-brand" />
                        <span>{mapType === 'street' ? 'স্যাটেলাইট' : 'সাধারণ ম্যাপ'}</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleUseMyGps}
                        disabled={locating}
                        className="absolute bottom-3 right-3 z-[400] bg-white dark:bg-slate-900 text-slate-800 dark:text-white border border-slate-200 dark:border-slate-700 shadow-md rounded-xl px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-60"
                    >
                        <LocateFixed className={`w-3.5 h-3.5 text-brand ${locating ? 'animate-spin' : ''}`} />
                        <span>{locating ? 'খুঁজছে...' : 'আমার GPS'}</span>
                    </button>
                </div>

                <div className="p-4 space-y-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 p-3 text-xs space-y-1">
                        <p className="font-semibold text-slate-700 dark:text-slate-200">
                            নির্বাচিত লোকেশন:
                        </p>
                        <p className="text-slate-600 dark:text-slate-300 line-clamp-2">
                            {loadingAddress
                                ? 'ঠিকানা খোঁজা হচ্ছে...'
                                : addressPreview || `পিন কো-অর্ডিনেট (${coords.lat}, ${coords.lng})`}
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="btn-outline text-xs py-2.5 px-4 flex-1"
                        >
                            বাতিল
                        </button>
                        <button
                            type="button"
                            onClick={() =>
                                onConfirm({
                                    latitude: coords.lat,
                                    longitude: coords.lng,
                                    address: addressPreview,
                                })
                            }
                            className="btn-primary text-xs py-2.5 px-4 flex-1"
                        >
                            <Check className="w-4 h-4" />
                            <span>এই লোকেশন কনফার্ম করুন</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

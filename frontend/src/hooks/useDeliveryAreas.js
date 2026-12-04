import { useEffect, useState } from 'react';
import api from '../api/axios';

export const DEFAULT_DELIVERY_AREAS = [
    'বাতেন খাঁ মোড়',
    'আরামবাগ',
    'ফকিরপাড়া',
    'নিউমার্কেট',
    'বড় ইন্দারা মোড়',
    'শান্তি মোড়',
    'বিশ্বরোড মোড়',
    'গাবতলা',
    'ক্লাব সুপার মার্কেট এলাকা',
    'পুরাতন বাজার',
];

let cachedAreas = null;
let inflightRequest = null;

function normalizeAreas(raw) {
    if (!Array.isArray(raw) || raw.length === 0) return null;
    const names = raw
        .map((item) => (typeof item === 'string' ? item : item?.bnName || item?.name))
        .filter(Boolean);
    return names.length > 0 ? names : null;
}

export default function useDeliveryAreas() {
    const [areas, setAreas] = useState(() => cachedAreas || DEFAULT_DELIVERY_AREAS);

    useEffect(() => {
        if (cachedAreas) return;
        let active = true;

        if (!inflightRequest) {
            inflightRequest = api
                .get('/areas')
                .then((res) => {
                    const list = normalizeAreas(res.data?.data ?? res.data);
                    if (list) {
                        cachedAreas = list;
                    }
                    return cachedAreas;
                })
                .catch(() => null)
                .finally(() => {
                    inflightRequest = null;
                });
        }

        inflightRequest.then((list) => {
            if (active && list) {
                setAreas(list);
            }
        });

        return () => {
            active = false;
        };
    }, []);

    return areas;
}

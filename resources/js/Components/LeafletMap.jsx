import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = { lat: -2.5489, lng: 118.0149 };
const DEFAULT_ZOOM = 5;

function toFiniteNumber(value) {
    if (value === null || value === undefined || value === '') {
        return null;
    }
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
}

function hasValidCoords(point) {
    if (!point) return false;
    return toFiniteNumber(point.lat) !== null && toFiniteNumber(point.lng) !== null;
}

function roundCoord(value) {
    return Number(Number(value).toFixed(6));
}

function escapeHtml(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function safeUrl(url) {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (trimmed.startsWith('/') || trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
        return trimmed;
    }
    return '';
}

function createPinIcon(isActive) {
    const color = isActive ? '#D92332' : '#18181B';
    const width = isActive ? 34 : 28;
    const height = isActive ? 42 : 35;

    return L.divIcon({
        className: '',
        iconSize: [width, height],
        iconAnchor: [width / 2, height - 2],
        popupAnchor: [0, -(height - 6)],
        html: `
            <svg width="${width}" height="${height}" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg" style="display:block;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.28));">
                <path d="M14 1C6.82 1 1 6.82 1 14C1 23.25 14 35 14 35C14 35 27 23.25 27 14C27 6.82 21.18 1 14 1Z" fill="${color}" stroke="#FFFFFF" stroke-width="2"/>
                <circle cx="14" cy="14" r="4.5" fill="#FFFFFF"/>
            </svg>
        `,
    });
}

function createUserLocationIcon() {
    return L.divIcon({
        className: '',
        iconSize: [24, 24],
        iconAnchor: [12, 12],
        popupAnchor: [0, -12],
        html: `
            <span style="position:relative;display:flex;align-items:center;justify-content:center;width:24px;height:24px;">
                <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(37,99,235,0.24);"></span>
                <span style="position:relative;width:12px;height:12px;border-radius:9999px;background:#2563EB;border:2.5px solid #FFFFFF;box-shadow:0 1px 3px rgba(0,0,0,0.3);"></span>
            </span>
        `,
    });
}

function buildPopupHtml(marker, userCoords) {
    const name = escapeHtml(marker.shop_name || 'UMKM Lokal');
    const area = escapeHtml(marker.area || '');
    const category = escapeHtml(marker.category_label || '');
    const distance = toFiniteNumber(marker.distanceKm);
    const storefrontHref = safeUrl(marker.storefront_url);

    const originParam = hasValidCoords(userCoords)
        ? `&origin=${toFiniteNumber(userCoords.lat)},${toFiniteNumber(userCoords.lng)}`
        : '';
    const routeHref = `https://www.google.com/maps/dir/?api=1${originParam}&destination=${toFiniteNumber(marker.lat)},${toFiniteNumber(marker.lng)}`;

    return `
        <div style="min-width:170px;max-width:230px;font-family:inherit;line-height:1.35;">
            ${category ? `<div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:#D92332;margin-bottom:2px;">${category}</div>` : ''}
            <div style="font-size:13px;font-weight:700;color:#18181B;">${name}</div>
            ${area ? `<div style="font-size:11px;color:#52525B;margin-top:2px;">${area}</div>` : ''}
            ${distance !== null ? `<div style="font-size:11px;font-weight:600;color:#18181B;margin-top:3px;">${distance.toFixed(1)} km dari lokasimu</div>` : ''}
            <div style="display:flex;align-items:center;gap:10px;margin-top:8px;padding-top:6px;border-top:1px solid #E4E4E7;">
                ${storefrontHref ? `<a href="${escapeHtml(storefrontHref)}" style="font-size:11px;font-weight:700;color:#D92332;text-decoration:none;">Lihat etalase</a>` : ''}
                <a href="${escapeHtml(routeHref)}" target="_blank" rel="noopener noreferrer" style="font-size:11px;font-weight:600;color:#18181B;text-decoration:none;">Rute</a>
            </div>
        </div>
    `;
}

/**
 * Peta interaktif OpenStreetMap + Leaflet dengan pin SVG kustom (tanpa asset PNG default).
 */
export default function LeafletMap({
    markers = [],
    selectedSlug = null,
    onSelect,
    userCoords = null,
    center = null,
    zoom = null,
    selectable = false,
    onPick,
    aspectClassName = 'aspect-[16/10] md:aspect-[16/9]',
    className = '',
}) {
    const containerRef = useRef(null);
    const mapRef = useRef(null);
    const markersLayerRef = useRef(null);
    const markerMapRef = useRef(new Map());
    const userMarkerRef = useRef(null);
    const pickerMarkerRef = useRef(null);
    const onSelectRef = useRef(onSelect);
    const onPickRef = useRef(onPick);
    const selectableRef = useRef(selectable);

    onSelectRef.current = onSelect;
    onPickRef.current = onPick;
    selectableRef.current = selectable;

    // Inisialisasi instance peta Leaflet satu kali
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return undefined;

        const initialCenter = hasValidCoords(center)
            ? [toFiniteNumber(center.lat), toFiniteNumber(center.lng)]
            : hasValidCoords(userCoords)
              ? [toFiniteNumber(userCoords.lat), toFiniteNumber(userCoords.lng)]
              : [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng];

        const initialZoom = toFiniteNumber(zoom) ?? (hasValidCoords(center) ? 15 : DEFAULT_ZOOM);

        const map = L.map(el, {
            center: initialCenter,
            zoom: initialZoom,
            zoomControl: true,
            scrollWheelZoom: false,
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
            maxZoom: 19,
        }).addTo(map);

        const markersLayer = L.layerGroup().addTo(map);

        map.on('click', (event) => {
            if (!selectableRef.current) return;
            onPickRef.current?.({
                lat: roundCoord(event.latlng.lat),
                lng: roundCoord(event.latlng.lng),
            });
        });

        mapRef.current = map;
        markersLayerRef.current = markersLayer;

        const resizeObserver = typeof ResizeObserver !== 'undefined'
            ? new ResizeObserver(() => {
                  map.invalidateSize({ animate: false });
              })
            : null;
        resizeObserver?.observe(el);

        return () => {
            resizeObserver?.disconnect();
            markerMapRef.current.clear();
            userMarkerRef.current = null;
            pickerMarkerRef.current = null;
            markersLayerRef.current = null;
            map.remove();
            mapRef.current = null;
        };
    }, []);

    // Sinkronisasi marker toko & auto-fit bounds
    useEffect(() => {
        const map = mapRef.current;
        const layer = markersLayerRef.current;
        if (!map || !layer) return;

        layer.clearLayers();
        markerMapRef.current.clear();

        const validMarkers = (Array.isArray(markers) ? markers : []).filter(hasValidCoords);
        const boundsPoints = [];

        validMarkers.forEach((item) => {
            const lat = toFiniteNumber(item.lat);
            const lng = toFiniteNumber(item.lng);
            const isSelected = selectedSlug !== null && selectedSlug !== undefined && item.slug === selectedSlug;

            const leafletMarker = L.marker([lat, lng], {
                icon: createPinIcon(isSelected),
                zIndexOffset: isSelected ? 500 : 0,
            });

            leafletMarker.bindPopup(buildPopupHtml(item, userCoords), {
                closeButton: true,
                autoPan: true,
            });

            leafletMarker.on('click', () => {
                onSelectRef.current?.(item);
            });

            leafletMarker.addTo(layer);
            if (item.slug !== undefined && item.slug !== null) {
                markerMapRef.current.set(item.slug, { leafletMarker, item });
            }
            boundsPoints.push([lat, lng]);
        });

        if (hasValidCoords(userCoords)) {
            boundsPoints.push([toFiniteNumber(userCoords.lat), toFiniteNumber(userCoords.lng)]);
        }

        if (selectable) {
            return;
        }

        if (selectedSlug && markerMapRef.current.has(selectedSlug)) {
            const selected = markerMapRef.current.get(selectedSlug);
            const targetLatLng = [toFiniteNumber(selected.item.lat), toFiniteNumber(selected.item.lng)];
            const targetZoom = toFiniteNumber(zoom) ?? Math.max(map.getZoom(), 15);
            map.setView(targetLatLng, targetZoom, { animate: true });
            return;
        }

        if (boundsPoints.length > 1) {
            map.fitBounds(L.latLngBounds(boundsPoints), {
                padding: [36, 36],
                maxZoom: toFiniteNumber(zoom) ?? 15,
                animate: true,
            });
        } else if (boundsPoints.length === 1) {
            map.setView(boundsPoints[0], toFiniteNumber(zoom) ?? 15, { animate: true });
        } else if (hasValidCoords(center)) {
            map.setView(
                [toFiniteNumber(center.lat), toFiniteNumber(center.lng)],
                toFiniteNumber(zoom) ?? 15,
                { animate: true },
            );
        }
    }, [markers, selectedSlug, userCoords, center, zoom, selectable]);

    // Sinkronisasi marker posisi pengguna (GPS)
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        if (userMarkerRef.current) {
            userMarkerRef.current.remove();
            userMarkerRef.current = null;
        }

        if (!hasValidCoords(userCoords)) return;

        const uLat = toFiniteNumber(userCoords.lat);
        const uLng = toFiniteNumber(userCoords.lng);

        const userMarker = L.marker([uLat, uLng], {
            icon: createUserLocationIcon(),
            zIndexOffset: 400,
        })
            .bindPopup('<div style="font-size:12px;font-weight:600;color:#18181B;">Lokasimu sekarang</div>')
            .addTo(map);

        userMarkerRef.current = userMarker;
    }, [userCoords]);

    // Sinkronisasi marker picker yang bisa digeser saat mode selectable aktif
    useEffect(() => {
        const map = mapRef.current;
        if (!map) return;

        if (pickerMarkerRef.current) {
            pickerMarkerRef.current.remove();
            pickerMarkerRef.current = null;
        }

        if (!selectable) return;

        if (!hasValidCoords(center)) return;

        const lat = toFiniteNumber(center.lat);
        const lng = toFiniteNumber(center.lng);

        const picker = L.marker([lat, lng], {
            icon: createPinIcon(true),
            draggable: true,
            zIndexOffset: 600,
        }).addTo(map);

        picker.on('dragend', () => {
            const pos = picker.getLatLng();
            onPickRef.current?.({
                lat: roundCoord(pos.lat),
                lng: roundCoord(pos.lng),
            });
        });

        pickerMarkerRef.current = picker;
        map.setView([lat, lng], toFiniteNumber(zoom) ?? Math.max(map.getZoom(), 15), {
            animate: true,
        });
    }, [selectable, center, zoom]);

    return (
        <div
            className={`relative isolate z-0 w-full overflow-hidden bg-canvas ${aspectClassName} ${className}`}
        >
            <div ref={containerRef} className="h-full w-full" />
        </div>
    );
}

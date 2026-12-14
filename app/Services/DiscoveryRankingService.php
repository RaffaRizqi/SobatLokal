<?php

namespace App\Services;

use App\Models\UmkmProfile;
use Illuminate\Support\Collection;

class DiscoveryRankingService
{
    /**
     * Skor komposit: jarak 40%, promo 25%, rating 20%, boost UMKM baru 15%.
     * Jika lokasi pengunjung tidak tersedia, bobot dinormalisasi ulang
     * agar toko baru tetap punya peluang tampil.
     *
     * @param  Collection<int, UmkmProfile>  $shops
     * @return Collection<int, UmkmProfile>
     */
    public function rank(Collection $shops, ?float $lat = null, ?float $lng = null): Collection
    {
        return $shops
            ->map(function (UmkmProfile $shop) use ($lat, $lng) {
                $distance = null;

                if ($lat !== null && $lng !== null && $shop->lat && $shop->lng) {
                    $distance = $this->distanceKm($lat, $lng, $shop->lat, $shop->lng);
                }

                $promoScore = $shop->hasActivePromo() ? 1.0 : 0.0;
                $rating = $shop->averageRating();
                $ratingScore = $rating ? min(1, $rating / 5) : 0.6;
                $boost = $this->newShopBoost($shop);

                if ($distance === null) {
                    $score = (0.45 * $promoScore) + (0.30 * $ratingScore) + (0.25 * $boost);
                } else {
                    $distanceScore = max(0, 1 - min($distance, 50) / 50);
                    $score = (0.40 * $distanceScore) + (0.25 * $promoScore)
                        + (0.20 * $ratingScore) + (0.15 * $boost);
                }

                $shop->setAttribute('distance_km', $distance !== null ? round($distance, 1) : null);
                $shop->setAttribute('rank_score', $score);
                $shop->setAttribute('boost_score', $boost);

                return $shop;
            })
            ->sortByDesc('rank_score')
            ->values();
    }

    public function distanceKm(float $lat1, float $lng1, float $lat2, float $lng2): float
    {
        $earth = 6371;
        $dLat = deg2rad($lat2 - $lat1);
        $dLng = deg2rad($lng2 - $lng1);

        $a = sin($dLat / 2) ** 2
            + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLng / 2) ** 2;

        return $earth * (2 * atan2(sqrt($a), sqrt(1 - $a)));
    }

    /**
     * 1 untuk toko berumur < 1 hari, turun linear sampai 0 di hari ke-30.
     */
    private function newShopBoost(UmkmProfile $shop): float
    {
        if (! $shop->created_at) {
            return 0;
        }

        $days = $shop->created_at->diffInDays(now());

        return max(0, min(1, 1 - ($days / 30)));
    }
}

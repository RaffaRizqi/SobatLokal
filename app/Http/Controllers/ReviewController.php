<?php

namespace App\Http\Controllers;

use App\Models\Review;
use App\Models\UmkmProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReviewController extends Controller
{
    public function store(Request $request, UmkmProfile $umkm): RedirectResponse
    {
        $data = $request->validate([
            'reviewer_name' => ['required', 'string', 'max:60'],
            'rating' => ['required', 'integer', 'between:1,5'],
            'comment' => ['required', 'string', 'min:4', 'max:500'],
        ], [], [
            'reviewer_name' => 'nama',
            'rating' => 'penilaian',
            'comment' => 'ulasan',
        ]);

        $umkm->reviews()->create($data);

        $target = $request->routeIs('storefront.subdomain*')
            ? route('storefront.subdomain', $umkm)
            : route('storefront', $umkm);

        return redirect()
            ->to($target.'#ulasan')
            ->with('review_status', 'Terima kasih! Ulasanmu sudah tampil di etalase '.$umkm->shop_name.'.');
    }

    public function index(Request $request): Response
    {
        $profile = $request->user()->profile()->firstOrFail();

        $reviews = $profile->reviews()
            ->orderByRaw('seller_reply IS NULL DESC')
            ->latest()
            ->paginate(10)
            ->through(fn (Review $review) => [
                'id' => $review->id,
                'reviewer_name' => $review->reviewer_name,
                'rating' => (int) $review->rating,
                'comment' => $review->comment,
                'seller_reply' => $review->seller_reply,
                'created_at_label' => $review->created_at?->translatedFormat('j F Y'),
                'replied_at_label' => $review->replied_at?->translatedFormat('j M Y'),
            ]);

        $average = $profile->reviews()->avg('rating');

        return Inertia::render('Dashboard/Reviews', [
            'profile' => [
                'id' => $profile->id,
                'slug' => $profile->slug,
                'shop_name' => $profile->shop_name,
                'is_open' => (bool) $profile->is_open,
            ],
            'reviews' => $reviews,
            'average' => $average !== null ? (float) $average : null,
            'unanswered' => $profile->reviews()->whereNull('seller_reply')->count(),
        ]);
    }

    public function reply(Request $request, Review $review): RedirectResponse
    {
        $profile = $request->user()->profile()->firstOrFail();
        abort_if($review->umkm_id !== $profile->id, 403);

        $data = $request->validate([
            'seller_reply' => ['required', 'string', 'max:500'],
        ], [], [
            'seller_reply' => 'balasan',
        ]);

        $review->update([
            'seller_reply' => $data['seller_reply'],
            'replied_at' => now(),
        ]);

        return back()->with('status', 'Balasanmu sudah tampil di etalase.');
    }
}

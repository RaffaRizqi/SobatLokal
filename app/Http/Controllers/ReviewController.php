<?php

namespace App\Http\Controllers;

use App\Models\Review;
use App\Models\UmkmProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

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

        return redirect()
            ->to(route('storefront', $umkm).'#ulasan')
            ->with('review_status', 'Terima kasih! Ulasanmu sudah tampil di etalase '.$umkm->shop_name.'.');
    }

    public function index(Request $request): View
    {
        $profile = $request->user()->profile()->firstOrFail();

        $reviews = $profile->reviews()
            ->orderByRaw('seller_reply IS NULL DESC')
            ->latest()
            ->paginate(10);

        return view('dashboard.reviews', [
            'profile' => $profile,
            'reviews' => $reviews,
            'average' => $profile->reviews()->avg('rating'),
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

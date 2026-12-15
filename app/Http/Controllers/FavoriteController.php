<?php

namespace App\Http\Controllers;

use App\Models\UmkmProfile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FavoriteController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'slugs' => $request->user()->favorites()->pluck('slug')->values(),
        ]);
    }

    public function toggle(Request $request, UmkmProfile $umkm): JsonResponse
    {
        $user = $request->user();
        $result = $user->favorites()->toggle($umkm->id);
        $favorited = count($result['attached']) > 0;

        return response()->json([
            'favorited' => $favorited,
            'slugs' => $user->favorites()->pluck('slug')->values(),
        ]);
    }

    public function clear(Request $request): JsonResponse
    {
        $request->user()->favorites()->detach();

        return response()->json([
            'slugs' => [],
        ]);
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\PosterBlog;
use App\Services\AiPosterService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PosterStudioController extends Controller
{
    public function index(Request $request, AiPosterService $ai): Response
    {
        $profile = $request->user()->profile()->firstOrFail();

        $refs = collect(config('umkm.poster_refs'))
            ->map(fn (array $ref, string $key) => [
                'key' => $key,
                'label' => $ref['label'],
                'desc' => $ref['desc'],
                'image_url' => asset($ref['file']),
            ])
            ->values();

        return Inertia::render('Dashboard/PosterStudio', [
            'profile' => [
                'id' => $profile->id,
                'slug' => $profile->slug,
                'shop_name' => $profile->shop_name,
                'accent_color' => $profile->accent_color,
                'is_open' => (bool) $profile->is_open,
                'storefront_url' => storefront_url($profile),
            ],
            'refs' => $refs,
            'products' => $profile->products()->latest()->get()->map(fn ($product) => [
                'id' => $product->id,
                'name' => $product->name,
                'price_text' => rupiah($product->final_price),
            ])->values(),
            'posters' => $profile->posters()->latest()->take(4)->get()->map(fn (PosterBlog $poster) => [
                'id' => $poster->id,
                'title' => $poster->title,
                'image_url' => $poster->image_url,
                'created_at_label' => $poster->created_at?->translatedFormat('j M Y'),
            ])->values(),
            'aiReady' => $ai->isConfigured(),
            'today' => now()->translatedFormat('j F Y'),
        ]);
    }

    public function generate(Request $request, AiPosterService $ai): JsonResponse
    {
        $profile = $request->user()->profile()->firstOrFail();

        $validated = $request->validate([
            'preset' => ['required', 'string'],
            'reference_upload' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'product_photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'product_name' => ['required', 'string', 'max:80'],
            'price_text' => ['required', 'string', 'max:80'],
            'notes' => ['nullable', 'string', 'max:200'],
        ], [], [
            'reference_upload' => 'foto referensi',
            'product_photo' => 'foto produk',
            'product_name' => 'nama produk',
            'price_text' => 'harga atau promo',
        ]);

        $refs = config('umkm.poster_refs');
        if (! array_key_exists($validated['preset'], $refs)) {
            throw ValidationException::withMessages(['preset' => 'Pilih salah satu gaya poster yang tersedia.']);
        }

        $referencePath = $request->hasFile('reference_upload')
            ? $request->file('reference_upload')->store('posters/refs', 'public')
            : $refs[$validated['preset']]['file'];

        $productPath = $request->file('product_photo')->store('posters/src', 'public');

        $captionData = [
            'shop_name' => $profile->shop_name,
            'product_name' => $validated['product_name'],
            'price_text' => $validated['price_text'],
            'notes' => $validated['notes'] ?? '',
            'address' => $profile->address ?: 'Indonesia',
            'category' => $profile->category,
        ];

        $captions = $ai->generateCaptions($captionData);
        $aiBase = $ai->generateBasePoster($referencePath, $productPath, $captionData + [
            'shop_name' => $profile->shop_name,
        ]);

        return response()->json([
            'base_url' => media_url($aiBase ?: $referencePath),
            'product_url' => media_url($productPath),
            'ai_image' => (bool) $aiBase,
            'caption_source' => $captions['source'],
            'captions' => [
                'whatsapp' => $captions['whatsapp'],
                'instagram' => $captions['instagram'],
                'tiktok' => $captions['tiktok'],
            ],
            'shop_name' => $profile->shop_name,
            'product_name' => $validated['product_name'],
            'price_text' => $validated['price_text'],
            'area' => $this->area($profile->address),
            'accent' => $profile->accent_color,
        ]);
    }

    public function publish(Request $request): RedirectResponse
    {
        $profile = $request->user()->profile()->firstOrFail();

        $data = $request->validate([
            'title' => ['required', 'string', 'max:150'],
            'caption' => ['required', 'string', 'max:2000'],
            'poster_image' => ['required', 'string'],
            'captions_json' => ['nullable', 'string'],
        ], [], [
            'title' => 'judul poster',
            'caption' => 'caption',
            'poster_image' => 'gambar poster',
        ]);

        if (! preg_match('#^data:image/(png|jpeg);base64,#', $data['poster_image'], $match)) {
            throw ValidationException::withMessages(['poster_image' => 'Gambar poster tidak dikenali. Coba buat ulang posternya.']);
        }

        $binary = base64_decode(substr($data['poster_image'], strpos($data['poster_image'], ',') + 1), true);
        if (! $binary || strlen($binary) > 8 * 1024 * 1024) {
            throw ValidationException::withMessages(['poster_image' => 'Ukuran poster terlalu besar. Coba tanpa foto beresolusi tinggi.']);
        }

        $info = @getimagesizefromstring($binary);
        if ($info === false || ! in_array($info[2], [IMAGETYPE_PNG, IMAGETYPE_JPEG], true)) {
            throw ValidationException::withMessages(['poster_image' => 'File poster bukan gambar PNG atau JPEG yang valid.']);
        }

        $ext = $info[2] === IMAGETYPE_JPEG ? 'jpg' : 'png';
        $path = 'posters/'.Str::slug($profile->shop_name).'-'.time().'.'.$ext;
        Storage::disk('public')->put($path, $binary);

        $captions = json_decode((string) $data['captions_json'], true);

        $profile->posters()->create([
            'title' => $data['title'],
            'caption' => $data['caption'],
            'auto_captions_json' => is_array($captions) ? $captions : null,
            'poster_image_path' => $path,
            'is_published' => true,
        ]);

        return redirect()->route('poster.index')
            ->with('status', 'Poster sudah terbit di galeri etalase. Pembeli bisa melihatnya sekarang.');
    }

    public function destroy(Request $request, PosterBlog $poster): RedirectResponse
    {
        $profile = $request->user()->profile()->firstOrFail();
        abort_if($poster->umkm_id !== $profile->id, 403);

        if ($poster->poster_image_path && ! str_starts_with(ltrim($poster->poster_image_path, '/'), 'images/')) {
            Storage::disk('public')->delete($poster->poster_image_path);
        }

        $poster->delete();

        return back()->with('status', 'Poster sudah dihapus dari galeri.');
    }

    private function area(?string $address): string
    {
        return area_name($address);
    }
}

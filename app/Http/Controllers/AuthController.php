<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\UmkmProfile;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;

class AuthController extends Controller
{
    public function showLogin(): InertiaResponse
    {
        return Inertia::render('Auth/Login');
    }

    public function login(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ], [], [
            'email' => 'email',
            'password' => 'kata sandi',
        ]);

        if (! Auth::attempt($credentials, $request->boolean('remember'))) {
            throw ValidationException::withMessages([
                'email' => 'Email atau kata sandi belum cocok. Coba periksa lagi, ya.',
            ]);
        }

        $request->session()->regenerate();

        if ($request->user()?->isDeveloper()) {
            return redirect()->intended(route('developer.index'))
                ->with('status', 'Selamat datang kembali, Developer.');
        }

        if ($request->user()?->isKasir()) {
            return redirect()->intended(route('kasir.index'))
                ->with('status', 'Selamat datang kembali, Kasir. Siap melayani transaksi.');
        }

        if ($request->user()?->role === 'pembeli') {
            return redirect()->intended(route('favorites'))
                ->with('status', 'Selamat datang kembali. Favorit kamu siap dilihat.');
        }

        return redirect()->intended(route('dashboard'))
            ->with('status', 'Selamat datang kembali. Toko kamu siap dikelola.');
    }

    public function showRegister(): InertiaResponse
    {
        return Inertia::render('Auth/Register', [
            'categories' => config('umkm.categories'),
        ]);
    }

    public function register(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'shop_name' => ['required', 'string', 'max:100'],
            'category' => ['required', 'in:'.implode(',', array_keys(config('umkm.categories')))],
            'wa_number' => ['required', 'string', 'max:20'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ], [], [
            'name' => 'nama',
            'shop_name' => 'nama usaha',
            'wa_number' => 'nomor WhatsApp',
            'password' => 'kata sandi',
        ]);

        $wa = preg_replace('/\D+/', '', $data['wa_number']) ?? '';
        if (strlen($wa) < 9 || strlen($wa) > 15) {
            throw ValidationException::withMessages([
                'wa_number' => 'Nomor WhatsApp belum valid. Contoh: 081234567890.',
            ]);
        }

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'role' => 'umkm',
        ]);

        UmkmProfile::create([
            'user_id' => $user->id,
            'slug' => $this->uniqueSlug($data['shop_name']),
            'shop_name' => $data['shop_name'],
            'category' => $data['category'],
            'wa_number' => $data['wa_number'],
            'open_hours' => '08.00 – 20.00',
            'is_open' => true,
            'theme_preset' => 'minimalis',
            'accent_color' => '#D92332',
        ]);

        Auth::login($user);

        return redirect()->route('dashboard')
            ->with('status', 'Toko kamu sudah dibuat. Lanjutkan tiga langkah singkat berikut.');
    }

    public function showRegisterBuyer(): InertiaResponse
    {
        return Inertia::render('Auth/RegisterBuyer');
    }

    public function registerBuyer(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:150', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ], [], [
            'name' => 'nama lengkap',
            'email' => 'email',
            'password' => 'kata sandi',
        ]);

        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => $data['password'],
            'role' => 'pembeli',
        ]);

        Auth::login($user);

        return redirect()->route('favorites')
            ->with('status', 'Akun pelanggan berhasil dibuat. Selamat berbelanja!');
    }

    public function demo(): RedirectResponse
    {
        abort_unless(config('app.demo_enabled'), 404);

        $user = User::where('email', 'demo@sobatlokal.id')->firstOrFail();

        Auth::login($user);
        request()->session()->regenerate();

        return redirect()->route('dashboard')
            ->with('status', 'Kamu masuk sebagai Kopi Sudut Gang (akun demo UMKM).');
    }

    public function demoUser(): RedirectResponse
    {
        abort_unless(config('app.demo_enabled'), 404);

        $user = User::where('email', 'pembeli@sobatlokal.id')->firstOrFail();

        Auth::login($user);
        request()->session()->regenerate();

        return redirect()->route('favorites')
            ->with('status', 'Kamu masuk sebagai Sari Wulandari (akun demo pembeli).');
    }

    public function demoKasir(): RedirectResponse
    {
        abort_unless(config('app.demo_enabled'), 404);

        $user = User::where('email', 'kasir@sobatlokal.id')->firstOrFail();

        Auth::login($user);
        request()->session()->regenerate();

        return redirect()->route('kasir.index')
            ->with('status', 'Kamu masuk sebagai Kasir Kopi Sudut Gang (akun demo kasir).');
    }

    public function logout(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('home')->with('status', 'Kamu sudah keluar dari akun.');
    }

    private function uniqueSlug(string $name): string
    {
        $base = Str::slug($name) ?: 'toko';
        $slug = $base;
        $i = 2;

        while (UmkmProfile::where('slug', $slug)->exists()) {
            $slug = $base.'-'.$i++;
        }

        return $slug;
    }
}

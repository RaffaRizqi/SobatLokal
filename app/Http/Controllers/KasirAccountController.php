<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class KasirAccountController extends Controller
{
    public function store(Request $request): RedirectResponse
    {
        $profile = $request->user()->profile()->firstOrFail();

        $data = $request->validate([
            'name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'max:100'],
        ], [
            'name.required' => 'Nama kasir wajib diisi.',
            'email.required' => 'Email kasir wajib diisi.',
            'email.email' => 'Format email kasir tidak valid.',
            'email.unique' => 'Email ini sudah dipakai akun lain.',
            'password.required' => 'Kata sandi kasir wajib diisi.',
            'password.min' => 'Kata sandi kasir minimal 8 karakter.',
        ], [
            'name' => 'nama kasir',
            'email' => 'email kasir',
            'password' => 'kata sandi',
        ]);

        User::create([
            'name' => trim($data['name']),
            'email' => strtolower(trim($data['email'])),
            'password' => $data['password'],
            'role' => 'kasir',
            'umkm_id' => $profile->id,
        ]);

        return back()->with('status', 'Akun kasir berhasil ditambahkan.');
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        $profile = $request->user()->profile()->firstOrFail();

        abort_if($user->role !== 'kasir' || (int) $user->umkm_id !== (int) $profile->id, 403);

        $user->delete();

        return back()->with('status', 'Akun kasir berhasil dihapus.');
    }

    public function updatePassword(Request $request, User $user): RedirectResponse
    {
        $profile = $request->user()->profile()->firstOrFail();

        abort_if($user->role !== 'kasir' || (int) $user->umkm_id !== (int) $profile->id, 403);

        $data = $request->validate([
            'password' => ['required', 'string', 'min:8', 'max:100'],
        ], [
            'password.required' => 'Kata sandi baru wajib diisi.',
            'password.min' => 'Kata sandi baru minimal 8 karakter.',
        ], [
            'password' => 'kata sandi baru',
        ]);

        $user->update([
            'password' => $data['password'],
        ]);

        return back()->with('status', 'Kata sandi kasir berhasil diperbarui.');
    }
}

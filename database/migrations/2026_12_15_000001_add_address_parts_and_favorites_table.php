<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('umkm_profiles', function (Blueprint $table) {
            $table->string('street_address')->nullable()->after('address');
            $table->string('district', 80)->nullable()->after('street_address');
            $table->string('city', 80)->nullable()->after('district');
            $table->string('province', 80)->nullable()->after('city');
        });

        Schema::create('favorites', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('umkm_id')->constrained('umkm_profiles')->cascadeOnDelete();
            $table->timestamps();

            $table->unique(['user_id', 'umkm_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('favorites');

        Schema::table('umkm_profiles', function (Blueprint $table) {
            $table->dropColumn(['street_address', 'district', 'city', 'province']);
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('umkm_profiles', function (Blueprint $table) {
            $table->string('logo_path', 255)->nullable()->after('slug');
            $table->string('cover_path', 255)->nullable()->after('logo_path');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->string('avatar_path', 255)->nullable()->after('email');
        });
    }

    public function down(): void
    {
        Schema::table('umkm_profiles', function (Blueprint $table) {
            $table->dropColumn(['logo_path', 'cover_path']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('avatar_path');
        });
    }
};

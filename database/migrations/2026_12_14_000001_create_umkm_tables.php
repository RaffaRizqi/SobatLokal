<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('umkm_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('slug')->unique();
            $table->string('shop_name', 100);
            $table->string('category', 30)->index();
            $table->text('description')->nullable();
            $table->string('address')->nullable();
            $table->decimal('lat', 10, 7)->nullable();
            $table->decimal('lng', 10, 7)->nullable();
            $table->string('maps_embed_url', 500)->nullable();
            $table->string('wa_number', 20);
            $table->string('external_order_url')->nullable();
            $table->string('open_hours', 100)->nullable();
            $table->boolean('is_open')->default(true)->index();
            $table->string('theme_preset', 20)->default('minimalis');
            $table->string('accent_color', 7)->default('#C8452B');
            $table->unsignedInteger('views_count')->default(0);
            $table->unsignedInteger('wa_clicks')->default(0);
            $table->unsignedInteger('maps_clicks')->default(0);
            $table->timestamps();
        });

        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->foreignId('umkm_id')->constrained('umkm_profiles')->cascadeOnDelete();
            $table->string('name', 120);
            $table->unsignedInteger('price');
            $table->unsignedInteger('discount_price')->nullable();
            $table->text('description')->nullable();
            $table->string('image_path');
            $table->boolean('is_promo')->default(false)->index();
            $table->timestamps();
        });

        Schema::create('posters_blog', function (Blueprint $table) {
            $table->id();
            $table->foreignId('umkm_id')->constrained('umkm_profiles')->cascadeOnDelete();
            $table->string('title', 150);
            $table->text('caption');
            $table->json('auto_captions_json')->nullable();
            $table->string('poster_image_path');
            $table->boolean('is_published')->default(true)->index();
            $table->timestamps();
        });

        Schema::create('reviews', function (Blueprint $table) {
            $table->id();
            $table->foreignId('umkm_id')->constrained('umkm_profiles')->cascadeOnDelete();
            $table->string('reviewer_name', 60);
            $table->unsignedTinyInteger('rating');
            $table->text('comment');
            $table->text('seller_reply')->nullable();
            $table->timestamp('replied_at')->nullable();
            $table->timestamps();
            $table->index('umkm_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('reviews');
        Schema::dropIfExists('posters_blog');
        Schema::dropIfExists('products');
        Schema::dropIfExists('umkm_profiles');
    }
};

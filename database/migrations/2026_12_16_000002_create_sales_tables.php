<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('products', function (Blueprint $table) {
            $table->integer('stock')->nullable()->after('is_promo');
            $table->string('sku', 64)->nullable()->after('stock');
            $table->string('unit', 20)->nullable()->after('sku');
            $table->unique(['umkm_id', 'sku'], 'products_umkm_sku_unique');
        });

        Schema::table('umkm_profiles', function (Blueprint $table) {
            $table->string('qris_image_path', 255)->nullable()->after('cover_path');
        });

        Schema::create('sales', function (Blueprint $table) {
            $table->id();
            $table->foreignId('umkm_id')->constrained('umkm_profiles')->cascadeOnDelete();
            $table->foreignId('cashier_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('sale_code', 40);
            $table->string('customer_name', 100)->nullable();
            $table->string('payment_method', 20)->default('cash');
            $table->integer('subtotal');
            $table->integer('discount')->default(0);
            $table->integer('total');
            $table->integer('paid_amount')->default(0);
            $table->integer('change_amount')->default(0);
            $table->text('note')->nullable();
            $table->timestamp('sold_at');
            $table->timestamps();

            $table->unique(['umkm_id', 'sale_code']);
            $table->index(['umkm_id', 'sold_at']);
        });

        Schema::create('sale_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sale_id')->constrained('sales')->cascadeOnDelete();
            $table->foreignId('product_id')->nullable()->constrained('products')->nullOnDelete();
            $table->string('product_name', 120);
            $table->integer('unit_price');
            $table->integer('quantity');
            $table->integer('line_total');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sale_items');
        Schema::dropIfExists('sales');

        Schema::table('umkm_profiles', function (Blueprint $table) {
            $table->dropColumn('qris_image_path');
        });

        Schema::table('products', function (Blueprint $table) {
            $table->dropUnique('products_umkm_sku_unique');
            $table->dropColumn(['stock', 'sku', 'unit']);
        });
    }
};

<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('doctor_profiles', function (Blueprint $table) {
            $table->string('city')->nullable()->after('clinic_address');
            $table->string('area')->nullable()->after('city');
            $table->decimal('latitude', 10, 8)->nullable()->after('area');
            $table->decimal('longitude', 11, 8)->nullable()->after('latitude');
            $table->boolean('works_online')->default(false)->after('longitude');
            
            // Add index for city/area filtering
            $table->index('city');
            $table->index('area');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('doctor_profiles', function (Blueprint $table) {
            $table->dropIndex(['city']);
            $table->dropIndex(['area']);
            $table->dropColumn(['city', 'area', 'latitude', 'longitude', 'works_online']);
        });
    }
};

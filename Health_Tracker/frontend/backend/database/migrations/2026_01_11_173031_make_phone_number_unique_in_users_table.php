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
        Schema::table('users', function (Blueprint $table) {
            // First, remove any duplicate phone numbers (set to null)
            \DB::statement('UPDATE users SET phone_number = NULL WHERE phone_number IN (
                SELECT phone_number FROM (
                    SELECT phone_number FROM users 
                    WHERE phone_number IS NOT NULL 
                    GROUP BY phone_number HAVING COUNT(*) > 1
                ) AS duplicates
            )');
            
            // Then make it unique
            $table->string('phone_number')->nullable()->unique()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['phone_number']);
            $table->string('phone_number')->nullable()->change();
        });
    }
};

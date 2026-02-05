<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('doctor_profiles', function (Blueprint $table) {
            // Work schedule - JSON structure: { "monday": { "start": "09:00", "end": "17:00", "available": true }, ... }
            $table->json('work_schedule')->nullable()->after('office_hours');
            // Available time slots for booking (if clinic-based)
            $table->integer('slot_duration')->default(30)->after('work_schedule'); // minutes per slot
            $table->integer('advance_booking_days')->default(30)->after('slot_duration'); // how many days in advance patients can book
        });
    }

    public function down(): void
    {
        Schema::table('doctor_profiles', function (Blueprint $table) {
            $table->dropColumn(['work_schedule', 'slot_duration', 'advance_booking_days']);
        });
    }
};

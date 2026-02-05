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
        Schema::create('doctor_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained('users')->onDelete('cascade');
            $table->string('license_number')->unique();
            $table->json('specialization'); // Array of specializations
            $table->integer('years_of_experience')->nullable();
            $table->string('medical_school')->nullable();
            $table->json('board_certifications')->nullable(); // Array of certifications
            $table->string('clinic_name')->nullable();
            $table->text('clinic_address')->nullable();
            $table->string('clinic_phone')->nullable();
            $table->decimal('consultation_fee', 10, 2)->nullable();
            $table->json('languages')->nullable(); // Array of languages
            $table->text('bio')->nullable();
            $table->json('office_hours')->nullable(); // Weekly schedule structure
            $table->enum('verification_status', ['pending', 'verified', 'rejected'])->default('pending');
            $table->timestamp('verified_at')->nullable();
            $table->foreignId('verified_by')->nullable()->constrained('users')->onDelete('set null');
            $table->text('rejection_reason')->nullable();
            $table->timestamps();
            
            // Indexes
            $table->index('user_id');
            $table->index('license_number');
            $table->index('verification_status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('doctor_profiles');
    }
};

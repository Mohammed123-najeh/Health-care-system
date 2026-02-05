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
        Schema::create('doctor_patient_relationships', function (Blueprint $table) {
            $table->id();
            $table->foreignId('doctor_id')->constrained('users')->onDelete('cascade');
            $table->foreignId('patient_id')->constrained('users')->onDelete('cascade');
            $table->enum('status', ['pending', 'active', 'declined', 'revoked'])->default('pending');
            $table->enum('requested_by', ['doctor', 'patient']);
            $table->enum('permissions', ['full_access', 'limited_access', 'emergency_only'])->default('full_access');
            $table->text('connection_notes')->nullable();
            $table->timestamp('connected_at')->nullable();
            $table->timestamp('revoked_at')->nullable();
            $table->text('revoked_reason')->nullable();
            $table->timestamps();
            
            // Unique constraint: one relationship per doctor-patient pair
            $table->unique(['doctor_id', 'patient_id']);
            
            // Indexes
            $table->index('doctor_id');
            $table->index('patient_id');
            $table->index('status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('doctor_patient_relationships');
    }
};

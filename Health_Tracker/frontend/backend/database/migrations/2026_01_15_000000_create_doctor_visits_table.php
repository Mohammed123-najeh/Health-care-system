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
        Schema::create('doctor_visits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            
            // Audio and transcript
            $table->string('audio_url')->nullable(); // S3 URL of recorded audio
            $table->text('transcript')->nullable(); // Full conversation transcript
            $table->json('transcript_with_diarization')->nullable(); // Transcript with speaker labels
            
            // Analysis
            $table->json('analysis_result')->nullable(); // MedGemma analysis result
            $table->text('summary')->nullable(); // Simple summary
            $table->text('diagnosis')->nullable(); // Diagnosis section
            $table->text('treatment')->nullable(); // Treatment section
            $table->json('medications_mentioned')->nullable(); // Array of medications found
            $table->json('important_points')->nullable(); // Highlighted important points
            
            // Status and metadata
            $table->enum('status', ['recording', 'transcribing', 'transcribed', 'analyzing', 'completed', 'saved'])->default('recording');
            $table->date('visit_date')->nullable();
            $table->string('doctor_name')->nullable();
            $table->string('clinic_name')->nullable();
            
            // Timestamps
            $table->timestamp('recorded_at')->nullable();
            $table->timestamp('transcribed_at')->nullable();
            $table->timestamp('analyzed_at')->nullable();
            $table->timestamps();
            
            // Indexes
            $table->index(['user_id', 'status']);
            $table->index('visit_date');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('doctor_visits');
    }
};

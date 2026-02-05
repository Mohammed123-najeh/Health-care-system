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
        Schema::create('lab_reports', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            
            // File information
            $table->string('original_file_url');
            $table->string('file_type', 50); // pdf, jpg, png
            $table->integer('file_size'); // in bytes
            
            // Analysis results
            $table->json('analysis_result')->nullable();
            $table->text('simplified_summary')->nullable();
            $table->json('recommendations')->nullable();
            
            // Status tracking
            $table->enum('status', ['pending', 'analyzing', 'completed', 'failed'])->default('pending');
            $table->timestamp('analyzed_at')->nullable();
            
            $table->timestamps();
            
            // Indexes for better query performance
            $table->index(['user_id', 'status']);
            $table->index('created_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('lab_report');
    }
};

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
        Schema::create('medication_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('medication_id')->constrained()->onDelete('cascade');
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->date('scheduled_date');
            $table->time('scheduled_time');
            $table->timestamp('taken_at')->nullable();
            $table->enum('status', ['pending', 'taken', 'missed'])->default('pending');
            $table->timestamps();

            $table->index(['medication_id', 'scheduled_date']);
            $table->index(['user_id', 'scheduled_date', 'status']);
            $table->unique(['medication_id', 'scheduled_date', 'scheduled_time'], 'med_log_unique');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('medication_logs');
    }
};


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
        Schema::create('conversation_sessions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('session_id')->unique(); // Unique session identifier
            $table->string('title')->nullable(); // Auto-generated or user-provided title
            $table->string('ai_model')->default('medgemma'); // medgemma, gemini, chatgpt
            $table->json('messages'); // Full conversation messages
            $table->integer('message_count')->default(0);
            $table->timestamp('last_message_at')->nullable();
            $table->boolean('is_archived')->default(false);
            $table->timestamps();
            
            // Indexes
            $table->index(['user_id', 'is_archived']);
            $table->index('last_message_at');
            $table->index('session_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('conversation_sessions');
    }
};

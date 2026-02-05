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
        Schema::table('user_messages', function (Blueprint $table) {
            $table->enum('message_type', ['text', 'image', 'file', 'prescription', 'report'])->default('text')->after('message');
            $table->string('attachment_url')->nullable()->after('message_type');
            $table->boolean('is_urgent')->default(false)->after('attachment_url');
            $table->foreignId('parent_message_id')->nullable()->constrained('user_messages')->onDelete('cascade')->after('is_urgent');
            
            // Index for parent_message_id
            $table->index('parent_message_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('user_messages', function (Blueprint $table) {
            $table->dropForeign(['parent_message_id']);
            $table->dropIndex(['parent_message_id']);
            $table->dropColumn(['message_type', 'attachment_url', 'is_urgent', 'parent_message_id']);
        });
    }
};

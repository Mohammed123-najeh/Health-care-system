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
        Schema::table('lab_reports', function (Blueprint $table) {
            $table->json('structured_analysis')->nullable()->after('analysis_result');
            $table->date('report_date')->nullable()->after('structured_analysis');
            $table->string('document_type')->nullable()->after('report_date');
            $table->text('patient_friendly_summary')->nullable()->after('document_type');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('lab_reports', function (Blueprint $table) {
            $table->dropColumn([
                'structured_analysis',
                'report_date',
                'document_type',
                'patient_friendly_summary'
            ]);
        });
    }
};

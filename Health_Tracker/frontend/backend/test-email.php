<?php

require_once 'vendor/autoload.php';

use Illuminate\Mail\Mailer;
use Illuminate\Support\Facades\Mail;

// Load Laravel app
$app = require_once 'bootstrap/app.php';
$app->make('Illuminate\Contracts\Console\Kernel')->bootstrap();

try {
    Mail::raw('Test email from Health Tracker! Your OTP system is working!', function($message) {
        $message->to('mohammed.xxmoxx@gmail.com')
                ->subject('Health Tracker - Email Test');
    });
    
    echo "✅ Test email sent successfully to mohammed.xxmoxx@gmail.com!\n";
    echo "Check your email inbox (and spam folder) for the test message.\n";
    
} catch (Exception $e) {
    echo "❌ Error sending email: " . $e->getMessage() . "\n";
}

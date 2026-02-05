<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Mailgun, Postmark, AWS and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'token' => env('POSTMARK_TOKEN'),
    ],

    'resend' => [
        'key' => env('RESEND_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'openai' => [
        'api_key' => env('OPENAI_API_KEY'),
        'assistant_id' => env('OPENAI_ASSISTANT_ID', 'asst_kYORflnj6XREChs3RsuA61ZB'),
    ],

    'grok' => [
        'api_key' => env('GROK_API_KEY'),
        'base_uri' => env('GROK_BASE_URI', 'https://api.x.ai/v1/'),
        'vision_model' => env('GROK_VISION_MODEL', 'grok-2-vision-1212'), // Vision for image analysis
        'chat_model' => env('GROK_CHAT_MODEL', 'grok-3-mini'), // Text chat; grok-2-1212 can 404 for some accounts
    ],

    'gemini' => [
        'service_account_path' => env('GEMINI_SERVICE_ACCOUNT_PATH', 'C:\Users\AB\Downloads\health-tracker-474518-b43d241962e6.json'),
        'project_id' => env('GEMINI_PROJECT_ID', 'health-tracker-474518'),
        'api_key' => env('GEMINI_API_KEY'), // Fallback if service account not available
        'base_uri' => env('GEMINI_BASE_URI', 'https://generativelanguage.googleapis.com/v1beta/'),
        'model' => env('GEMINI_MODEL', 'gemini-1.5-flash'),
    ],

];

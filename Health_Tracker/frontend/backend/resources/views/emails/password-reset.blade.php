<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Password Reset - Health Tracker</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f4f4f4;
        }
        .container {
            background-color: #ffffff;
            padding: 30px;
            border-radius: 10px;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
        }
        .logo {
            font-size: 24px;
            font-weight: bold;
            color: #10b981;
            margin-bottom: 10px;
        }
        .otp-code {
            background-color: #ecfdf5;
            border: 2px solid #10b981;
            border-radius: 8px;
            padding: 20px;
            text-align: center;
            margin: 20px 0;
        }
        .otp-number {
            font-size: 32px;
            font-weight: bold;
            color: #047857;
            letter-spacing: 5px;
            margin: 10px 0;
        }
        .steps {
            background-color: #f9fafb;
            border-radius: 8px;
            padding: 20px;
            margin: 20px 0;
        }
        .footer {
            text-align: center;
            margin-top: 30px;
            padding-top: 20px;
            border-top: 1px solid #eee;
            color: #666;
            font-size: 12px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">🏥 Health Tracker</div>
            <h2>Password Reset Request</h2>
        </div>

        <p>Hello,</p>

        <p>We received a request to reset the password for your Health Tracker account associated with <strong>{{ $email }}</strong>.</p>

        <div class="otp-code">
            <p><strong>Your password reset code is:</strong></p>
            <div class="otp-number">{{ $otpCode }}</div>
            <p><small>This code will expire in 10 minutes.</small></p>
        </div>

        <div class="steps">
            <p><strong>To reset your password:</strong></p>
            <ol>
                <li>Open the Health Tracker app.</li>
                <li>Enter the code above when prompted.</li>
                <li>Choose a new password for your account.</li>
            </ol>
        </div>

        <p>If you did not request a password reset, you can safely ignore this email. Your current password will remain unchanged.</p>

        <div class="footer">
            <p>This email was sent to {{ $email }}</p>
            <p>&copy; {{ date('Y') }} Health Tracker. All rights reserved.</p>
        </div>
    </div>
</body>
</html>


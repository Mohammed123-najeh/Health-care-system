<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>OTP Verification - Health Tracker</title>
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
            color: #4285f4;
            margin-bottom: 10px;
        }
        .otp-code {
            background-color: #f8f9fa;
            border: 2px solid #4285f4;
            border-radius: 8px;
            padding: 20px;
            text-align: center;
            margin: 20px 0;
        }
        .otp-number {
            font-size: 32px;
            font-weight: bold;
            color: #4285f4;
            letter-spacing: 5px;
            margin: 10px 0;
        }
        .warning {
            background-color: #fff3cd;
            border: 1px solid #ffeaa7;
            border-radius: 5px;
            padding: 15px;
            margin: 20px 0;
            color: #856404;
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
            <h2>Email Verification</h2>
        </div>

        <p>Hello!</p>
        
        <p>Thank you for signing up for Health Tracker. To complete your account setup, please use the following verification code:</p>

        <div class="otp-code">
            <p><strong>Your verification code is:</strong></p>
            <div class="otp-number">{{ $otpCode }}</div>
            <p><small>This code expires in 10 minutes</small></p>
        </div>

        <p>Please enter this code in the app to verify your email address.</p>

        <div class="warning">
            <strong>⚠️ Security Notice:</strong>
            <ul>
                <li>Never share this code with anyone</li>
                <li>Health Tracker will never ask for this code via phone or email</li>
                <li>If you didn't request this code, please ignore this email</li>
            </ul>
        </div>

        <p>If you have any questions or need assistance, please contact our support team.</p>

        <div class="footer">
            <p>This email was sent to {{ $email }}</p>
            <p>&copy; {{ date('Y') }} Health Tracker. All rights reserved.</p>
        </div>
    </div>
</body>
</html>

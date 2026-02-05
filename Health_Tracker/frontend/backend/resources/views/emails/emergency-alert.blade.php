<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Emergency Alert</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f5f5f5;
        }
        .container {
            background-color: #ffffff;
            border-radius: 10px;
            padding: 30px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }
        .header {
            background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
            color: white;
            padding: 30px;
            border-radius: 8px;
            margin-bottom: 30px;
            text-align: center;
        }
        .header h1 {
            margin: 0;
            font-size: 28px;
            font-weight: bold;
        }
        .urgent-message {
            background-color: #fee2e2;
            border-left: 5px solid #dc2626;
            padding: 20px;
            margin-bottom: 30px;
            border-radius: 8px;
        }
        .urgent-message h2 {
            color: #dc2626;
            margin-top: 0;
            font-size: 22px;
        }
        .urgent-message p {
            color: #991b1b;
            font-size: 18px;
            font-weight: bold;
            margin: 10px 0;
        }
        .section {
            margin-bottom: 30px;
            padding: 20px;
            background-color: #f9fafb;
            border-radius: 8px;
            border-left: 4px solid #ef4444;
        }
        .section-title {
            font-size: 18px;
            font-weight: bold;
            color: #dc2626;
            margin-bottom: 15px;
            display: flex;
            align-items: center;
        }
        .info-row {
            display: flex;
            margin-bottom: 10px;
            padding: 8px 0;
            border-bottom: 1px solid #e5e7eb;
        }
        .info-label {
            font-weight: bold;
            color: #6b7280;
            width: 200px;
            flex-shrink: 0;
        }
        .info-value {
            color: #111827;
            flex: 1;
        }
        .medication-item {
            background-color: #ffffff;
            padding: 15px;
            margin-bottom: 15px;
            border-radius: 6px;
            border: 1px solid #e5e7eb;
        }
        .medication-name {
            font-size: 16px;
            font-weight: bold;
            color: #1e293b;
            margin-bottom: 8px;
        }
        .action-buttons {
            background-color: #fef3c7;
            border: 2px solid #f59e0b;
            padding: 20px;
            border-radius: 8px;
            margin-top: 30px;
            text-align: center;
        }
        .action-buttons h3 {
            color: #92400e;
            margin-top: 0;
        }
        .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 2px solid #e5e7eb;
            text-align: center;
            color: #6b7280;
            font-size: 12px;
        }
        .no-data {
            color: #9ca3af;
            font-style: italic;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🚨 URGENT EMERGENCY ALERT 🚨</h1>
            <p style="margin: 10px 0 0 0; opacity: 0.9; font-size: 18px;">Immediate Action Required</p>
        </div>

        <div class="urgent-message">
            <h2>⚠️ HELP NEEDED - PLEASE ACT IMMEDIATELY</h2>
            <p><strong>{{ $user['name'] }}</strong> is experiencing a health emergency and needs your help!</p>
            <p style="font-size: 20px; margin-top: 15px;">They are feeling tired and unwell. Please try to call them or someone who can help immediately.</p>
            @if($hospital)
            <p style="margin-top: 15px;"><strong>They are heading to or near: {{ $hospital }}</strong></p>
            @endif
        </div>

        <!-- Patient Information -->
        <div class="section">
            <div class="section-title">Patient Information</div>
            <div class="info-row">
                <div class="info-label">Full Name:</div>
                <div class="info-value"><strong>{{ $user['name'] }}</strong></div>
            </div>
            <div class="info-row">
                <div class="info-label">Email:</div>
                <div class="info-value">{{ $user['email'] }}</div>
            </div>
            @if($profile && $profile['phone_number'])
            <div class="info-row">
                <div class="info-label">Phone Number:</div>
                <div class="info-value" style="font-weight: bold; color: #dc2626; font-size: 16px;">{{ $profile['phone_number'] }}</div>
            </div>
            @endif
            @if($profile && $profile['date_of_birth'])
            <div class="info-row">
                <div class="info-label">Date of Birth:</div>
                <div class="info-value">{{ \Carbon\Carbon::parse($profile['date_of_birth'])->format('F d, Y') }} (Age: {{ \Carbon\Carbon::parse($profile['date_of_birth'])->age }} years)</div>
            </div>
            @endif
        </div>

        <!-- Critical Health Information -->
        @if($profile)
        <div class="section">
            <div class="section-title">Critical Health Information</div>
            @if($profile['blood_type'])
            <div class="info-row">
                <div class="info-label">Blood Type:</div>
                <div class="info-value" style="font-weight: bold; color: #dc2626; font-size: 18px;">{{ $profile['blood_type'] }}</div>
            </div>
            @endif
            @if($profile['allergies'])
            <div class="info-row" style="background-color: #fee2e2; padding: 10px; border-radius: 4px;">
                <div class="info-label">⚠️ Known Allergies:</div>
                <div class="info-value" style="color: #dc2626; font-weight: bold;">{{ $profile['allergies'] }}</div>
            </div>
            @endif
            @if($profile['medical_conditions'])
            <div class="info-row">
                <div class="info-label">Medical Conditions:</div>
                <div class="info-value">{{ $profile['medical_conditions'] }}</div>
            </div>
            @endif
        </div>
        @endif

        <!-- Current Medications -->
        @if(count($medications) > 0)
        <div class="section">
            <div class="section-title">Current Medications</div>
            @foreach($medications as $med)
            <div class="medication-item">
                <div class="medication-name">💊 {{ $med['name'] }}</div>
                @if($med['purpose'])
                <div class="info-row">
                    <div class="info-label">Purpose:</div>
                    <div class="info-value">{{ $med['purpose'] }}</div>
                </div>
                @endif
                <div class="info-row">
                    <div class="info-label">Dosage:</div>
                    <div class="info-value">
                        <strong>{{ $med['dose'] }} {{ $med['unit'] }}</strong>
                        @if(is_array($med['times_per_day']) && count($med['times_per_day']) > 0)
                            - {{ implode(', ', $med['times_per_day']) }} per day
                        @endif
                    </div>
                </div>
            </div>
            @endforeach
        </div>
        @endif

        <div class="action-buttons">
            <h3>📞 IMMEDIATE ACTIONS REQUIRED:</h3>
            <p style="color: #92400e; font-size: 16px; margin: 10px 0;">
                1. Try to call {{ $user['name'] }} immediately<br>
                2. If no answer, contact emergency services (911/999)<br>
                3. Share this information with medical professionals if needed
            </p>
        </div>

        <div class="footer">
            <p><strong>This is an automated emergency alert sent when {{ $user['name'] }} requested help.</strong></p>
            <p>Please take immediate action to ensure their safety.</p>
            <p style="margin-top: 15px; color: #9ca3af;">Sent on {{ now()->format('F d, Y \a\t g:i A') }}</p>
        </div>
    </div>
</body>
</html>








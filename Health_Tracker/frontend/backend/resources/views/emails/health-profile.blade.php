<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Emergency Health Profile</title>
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
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 30px;
            text-align: center;
        }
        .header h1 {
            margin: 0;
            font-size: 24px;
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
        .section-title::before {
            content: "⚠️";
            margin-right: 10px;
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
        .footer {
            margin-top: 30px;
            padding-top: 20px;
            border-top: 2px solid #e5e7eb;
            text-align: center;
            color: #6b7280;
            font-size: 12px;
        }
        .urgent {
            background-color: #fee2e2;
            border-left-color: #dc2626;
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
            <h1>🚨 Emergency Health Profile</h1>
            <p style="margin: 10px 0 0 0; opacity: 0.9;">Patient Information for Emergency Care</p>
        </div>

        <!-- Patient Information -->
        <div class="section urgent">
            <div class="section-title">Patient Information</div>
            <div class="info-row">
                <div class="info-label">Full Name:</div>
                <div class="info-value">{{ $user['name'] }}</div>
            </div>
            <div class="info-row">
                <div class="info-label">Email:</div>
                <div class="info-value">{{ $user['email'] }}</div>
            </div>
            @if($profile && $profile['date_of_birth'])
            <div class="info-row">
                <div class="info-label">Date of Birth:</div>
                <div class="info-value">{{ \Carbon\Carbon::parse($profile['date_of_birth'])->format('F d, Y') }} (Age: {{ \Carbon\Carbon::parse($profile['date_of_birth'])->age }} years)</div>
            </div>
            @endif
            @if($profile && $profile['phone_number'])
            <div class="info-row">
                <div class="info-label">Phone Number:</div>
                <div class="info-value">{{ $profile['phone_number'] }}</div>
            </div>
            @endif
        </div>

        <!-- Health Profile -->
        @if($profile)
        <div class="section">
            <div class="section-title">Health Profile</div>
            @if($profile['blood_type'])
            <div class="info-row">
                <div class="info-label">Blood Type:</div>
                <div class="info-value" style="font-weight: bold; color: #dc2626; font-size: 16px;">{{ $profile['blood_type'] }}</div>
            </div>
            @endif
            @if($profile['gender'])
            <div class="info-row">
                <div class="info-label">Gender:</div>
                <div class="info-value">{{ ucfirst($profile['gender']) }}</div>
            </div>
            @endif
            @if($profile['height'] || $profile['weight'])
            <div class="info-row">
                <div class="info-label">Height / Weight:</div>
                <div class="info-value">
                    @if($profile['height']) {{ $profile['height'] }} cm @endif
                    @if($profile['height'] && $profile['weight']) / @endif
                    @if($profile['weight']) {{ $profile['weight'] }} kg @endif
                </div>
            </div>
            @endif
            @if($profile['allergies'])
            <div class="info-row urgent">
                <div class="info-label">Known Allergies:</div>
                <div class="info-value" style="color: #dc2626; font-weight: bold;">{{ $profile['allergies'] }}</div>
            </div>
            @endif
            @if($profile['medical_conditions'])
            <div class="info-row">
                <div class="info-label">Medical Conditions:</div>
                <div class="info-value">{{ $profile['medical_conditions'] }}</div>
            </div>
            @endif
            @if($profile['family_history'])
            <div class="info-row">
                <div class="info-label">Family History:</div>
                <div class="info-value">{{ $profile['family_history'] }}</div>
            </div>
            @endif
        </div>
        @endif

        <!-- Current Medications -->
        @if(count($medications) > 0)
        <div class="section urgent">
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
                @if($med['notes'])
                <div class="info-row">
                    <div class="info-label">Notes:</div>
                    <div class="info-value">{{ $med['notes'] }}</div>
                </div>
                @endif
            </div>
            @endforeach
        </div>
        @else
        <div class="section">
            <div class="section-title">Current Medications</div>
            <div class="no-data">No active medications recorded.</div>
        </div>
        @endif

        <div class="footer">
            <p><strong>This is an automated emergency health profile notification.</strong></p>
            <p>This information was sent automatically when the patient requested directions to {{ $hospital['name'] }}.</p>
            <p>Please use this information for emergency medical care purposes only.</p>
            <p style="margin-top: 15px; color: #9ca3af;">Sent on {{ now()->format('F d, Y \a\t g:i A') }}</p>
        </div>
    </div>
</body>
</html>


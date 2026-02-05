<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Carbon\Carbon;

class EmailOtp extends Model
{
    protected $fillable = [
        'email',
        'otp_code',
        'expires_at',
        'is_used',
    ];

    protected $casts = [
        'expires_at' => 'datetime',
        'is_used' => 'boolean',
    ];

    /**
     * Generate a new OTP code
     */
    public static function generateOtp($email, $expiryMinutes = 10)
    {
        // Mark all previous OTPs for this email as used
        self::where('email', $email)->update(['is_used' => true]);

        // Generate 6-digit OTP
        $otpCode = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        return self::create([
            'email' => $email,
            'otp_code' => $otpCode,
            'expires_at' => Carbon::now()->addMinutes($expiryMinutes),
            'is_used' => false,
        ]);
    }

    /**
     * Verify OTP code
     */
    public static function verifyOtp($email, $otpCode)
    {
        $otp = self::where('email', $email)
            ->where('otp_code', $otpCode)
            ->where('is_used', false)
            ->where('expires_at', '>', Carbon::now())
            ->first();

        if ($otp) {
            $otp->update(['is_used' => true]);
            return true;
        }

        return false;
    }

    /**
     * Check if OTP exists and is valid (not expired, not used)
     */
    public static function isValidOtp($email, $otpCode)
    {
        return self::where('email', $email)
            ->where('otp_code', $otpCode)
            ->where('is_used', false)
            ->where('expires_at', '>', Carbon::now())
            ->exists();
    }
}

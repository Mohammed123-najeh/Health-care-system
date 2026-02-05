<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class EmergencyAlertMail extends Mailable
{
    use Queueable, SerializesModels;

    public $healthProfileData;
    public $hospitalName;

    /**
     * Create a new message instance.
     */
    public function __construct($healthProfileData, $hospitalName = null)
    {
        $this->healthProfileData = $healthProfileData;
        $this->hospitalName = $hospitalName;
    }

    /**
     * Build the message.
     */
    public function build()
    {
        return $this->subject('🚨 URGENT: ' . $this->healthProfileData['user']['name'] . ' Needs Help - Emergency Alert')
            ->view('emails.emergency-alert')
            ->with([
                'user' => $this->healthProfileData['user'],
                'profile' => $this->healthProfileData['profile'],
                'medications' => $this->healthProfileData['medications'],
                'hospital' => $this->hospitalName,
            ]);
    }
}








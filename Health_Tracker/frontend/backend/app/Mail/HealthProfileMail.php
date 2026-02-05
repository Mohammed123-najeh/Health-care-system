<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;

class HealthProfileMail extends Mailable
{
    use Queueable, SerializesModels;

    public $healthProfileData;

    /**
     * Create a new message instance.
     */
    public function __construct($healthProfileData)
    {
        $this->healthProfileData = $healthProfileData;
    }

    /**
     * Build the message.
     */
    public function build()
    {
        return $this->subject('Emergency Health Profile - ' . $this->healthProfileData['user']['name'])
            ->view('emails.health-profile')
            ->with([
                'user' => $this->healthProfileData['user'],
                'profile' => $this->healthProfileData['profile'],
                'medications' => $this->healthProfileData['medications'],
                'hospital' => $this->healthProfileData['hospital'],
            ]);
    }
}


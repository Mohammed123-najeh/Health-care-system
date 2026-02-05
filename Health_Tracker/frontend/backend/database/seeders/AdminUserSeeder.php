<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class AdminUserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $adminEmail = 'mohammed.xxmoxx@gmail.com';
        
        $user = \App\Models\User::where('email', $adminEmail)->first();
        
        if ($user) {
            // Update existing user to admin
            $user->update([
                'role' => 'admin',
                'is_active' => true,
            ]);
            echo "✅ Updated existing user {$adminEmail} to admin role\n";
        } else {
            // Create new admin user
            $user = \App\Models\User::create([
                'first_name' => 'Mohammed',
                'last_name' => 'Admin',
                'email' => $adminEmail,
                'password' => \Illuminate\Support\Facades\Hash::make('admin123456'), // Default password - should be changed
                'role' => 'admin',
                'is_active' => true,
                'email_verified_at' => now(),
            ]);
            echo "✅ Created new admin user {$adminEmail} with password: admin123456\n";
            echo "⚠️  Please change the password after first login!\n";
        }
    }
}

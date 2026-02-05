<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\LabReport;
use App\Models\Medication;
use App\Models\DoctorVisit;
use App\Models\ConversationSession;
use App\Models\UserProfile;
use Carbon\Carbon;

class AdminAnalyticsController extends Controller
{
    /**
     * Main dashboard overview
     */
    public function dashboard(): JsonResponse
    {
        try {
            $now = Carbon::now();
            $thirtyDaysAgo = $now->copy()->subDays(30);
            $today = $now->copy()->startOfDay();
            $thisWeek = $now->copy()->startOfWeek();
            $lastWeek = $thisWeek->copy()->subWeek();
            $thisMonth = $now->copy()->startOfMonth();
            $lastMonth = $thisMonth->copy()->subMonth();

            // User metrics
            $totalUsers = User::count();
            $activeUsers30d = User::where('last_login_at', '>=', $thirtyDaysAgo)->count();
            $newUsersToday = User::whereDate('created_at', $today)->count();
            $newUsersThisWeek = User::where('created_at', '>=', $thisWeek)->count();
            $newUsersThisMonth = User::where('created_at', '>=', $thisMonth)->count();
            $suspendedUsers = User::where('is_active', false)->orWhereNotNull('suspended_at')->count();

            // Feature usage
            $totalLabReports = LabReport::count();
            $totalMedications = Medication::count();
            $totalDoctorVisits = DoctorVisit::count();
            $totalConversations = ConversationSession::count();
            $reportsThisMonth = LabReport::where('created_at', '>=', $thisMonth)->count();
            $medicationsThisMonth = Medication::where('created_at', '>=', $thisMonth)->count();
            $visitsThisMonth = DoctorVisit::where('created_at', '>=', $thisMonth)->count();
            $conversationsThisMonth = ConversationSession::where('created_at', '>=', $thisMonth)->count();

            // Health insights
            $profiles = UserProfile::whereNotNull('medical_conditions')->get();
            $conditions = [];
            foreach ($profiles as $profile) {
                if ($profile->medical_conditions) {
                    $conditions[] = $profile->medical_conditions;
                }
            }
            $mostCommonConditions = $this->getMostCommon($conditions, 5);

            $medications = Medication::select('name', DB::raw('count(*) as count'))
                ->groupBy('name')
                ->orderBy('count', 'desc')
                ->limit(5)
                ->get()
                ->map(function ($item) {
                    return ['name' => $item->name, 'count' => $item->count];
                });

            $averageAge = UserProfile::whereNotNull('date_of_birth')
                ->get()
                ->map(function ($profile) {
                    return $profile->age;
                })
                ->filter()
                ->average();

            $genderDistribution = UserProfile::select('gender', DB::raw('count(*) as count'))
                ->whereNotNull('gender')
                ->groupBy('gender')
                ->get()
                ->pluck('count', 'gender')
                ->toArray();

            // System health (placeholder - can be enhanced with actual logging)
            $apiErrorsLast24h = 0; // Would need logging system
            $averageResponseTime = 0; // Would need logging system
            $storageUsedMb = 0; // Would need S3 or filesystem calculation

            return response()->json([
                'status' => 'success',
                'data' => [
                    'user_metrics' => [
                        'total_users' => $totalUsers,
                        'active_users_30d' => $activeUsers30d,
                        'new_users_today' => $newUsersToday,
                        'new_users_this_week' => $newUsersThisWeek,
                        'new_users_this_month' => $newUsersThisMonth,
                        'suspended_users' => $suspendedUsers,
                    ],
                    'feature_usage' => [
                        'total_lab_reports' => $totalLabReports,
                        'total_medications' => $totalMedications,
                        'total_doctor_visits' => $totalDoctorVisits,
                        'total_conversations' => $totalConversations,
                        'reports_this_month' => $reportsThisMonth,
                        'medications_this_month' => $medicationsThisMonth,
                        'visits_this_month' => $visitsThisMonth,
                        'conversations_this_month' => $conversationsThisMonth,
                    ],
                    'health_insights' => [
                        'most_common_conditions' => $mostCommonConditions,
                        'most_common_medications' => $medications,
                        'average_age' => round($averageAge, 1),
                        'gender_distribution' => $genderDistribution,
                    ],
                    'system_health' => [
                        'api_errors_last_24h' => $apiErrorsLast24h,
                        'average_response_time' => $averageResponseTime,
                        'storage_used_mb' => $storageUsedMb,
                    ]
                ]
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch dashboard data: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * User growth over time
     */
    public function userGrowth(Request $request): JsonResponse
    {
        try {
            $period = $request->get('period', '30d');
            $groupBy = $request->get('group_by', 'day');

            $now = Carbon::now();
            $startDate = match($period) {
                '7d' => $now->copy()->subDays(7),
                '30d' => $now->copy()->subDays(30),
                '90d' => $now->copy()->subDays(90),
                '1y' => $now->copy()->subYear(),
                default => $now->copy()->subDays(30),
            };

            $query = User::where('created_at', '>=', $startDate);

            $data = match($groupBy) {
                'day' => $this->groupByDay($query, 'created_at'),
                'week' => $this->groupByWeek($query, 'created_at'),
                'month' => $this->groupByMonth($query, 'created_at'),
                default => $this->groupByDay($query, 'created_at'),
            };

            return response()->json([
                'status' => 'success',
                'data' => $data
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch user growth: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Feature usage statistics
     */
    public function featureUsage(): JsonResponse
    {
        try {
            $now = Carbon::now();
            $thisWeek = $now->copy()->startOfWeek();
            $lastWeek = $thisWeek->copy()->subWeek();
            $thisMonth = $now->copy()->startOfMonth();
            $lastMonth = $thisMonth->copy()->subMonth();

            $labReportsThisWeek = LabReport::where('created_at', '>=', $thisWeek)->count();
            $labReportsLastWeek = LabReport::whereBetween('created_at', [$lastWeek, $thisWeek])->count();
            $labReportsThisMonth = LabReport::where('created_at', '>=', $thisMonth)->count();
            $labReportsLastMonth = LabReport::whereBetween('created_at', [$lastMonth, $thisMonth])->count();

            $medicationsThisWeek = Medication::where('created_at', '>=', $thisWeek)->count();
            $medicationsLastWeek = Medication::whereBetween('created_at', [$lastWeek, $thisWeek])->count();
            $medicationsThisMonth = Medication::where('created_at', '>=', $thisMonth)->count();
            $medicationsLastMonth = Medication::whereBetween('created_at', [$lastMonth, $thisMonth])->count();

            $visitsThisWeek = DoctorVisit::where('created_at', '>=', $thisWeek)->count();
            $visitsLastWeek = DoctorVisit::whereBetween('created_at', [$lastWeek, $thisWeek])->count();
            $visitsThisMonth = DoctorVisit::where('created_at', '>=', $thisMonth)->count();
            $visitsLastMonth = DoctorVisit::whereBetween('created_at', [$lastMonth, $thisMonth])->count();

            $conversationsThisWeek = ConversationSession::where('created_at', '>=', $thisWeek)->count();
            $conversationsLastWeek = ConversationSession::whereBetween('created_at', [$lastWeek, $thisWeek])->count();
            $conversationsThisMonth = ConversationSession::where('created_at', '>=', $thisMonth)->count();
            $conversationsLastMonth = ConversationSession::whereBetween('created_at', [$lastMonth, $thisMonth])->count();

            return response()->json([
                'status' => 'success',
                'data' => [
                    'lab_reports' => [
                        'this_week' => $labReportsThisWeek,
                        'last_week' => $labReportsLastWeek,
                        'this_month' => $labReportsThisMonth,
                        'last_month' => $labReportsLastMonth,
                        'week_change' => $this->calculateChange($labReportsThisWeek, $labReportsLastWeek),
                        'month_change' => $this->calculateChange($labReportsThisMonth, $labReportsLastMonth),
                    ],
                    'medications' => [
                        'this_week' => $medicationsThisWeek,
                        'last_week' => $medicationsLastWeek,
                        'this_month' => $medicationsThisMonth,
                        'last_month' => $medicationsLastMonth,
                        'week_change' => $this->calculateChange($medicationsThisWeek, $medicationsLastWeek),
                        'month_change' => $this->calculateChange($medicationsThisMonth, $medicationsLastMonth),
                    ],
                    'doctor_visits' => [
                        'this_week' => $visitsThisWeek,
                        'last_week' => $visitsLastWeek,
                        'this_month' => $visitsThisMonth,
                        'last_month' => $visitsLastMonth,
                        'week_change' => $this->calculateChange($visitsThisWeek, $visitsLastWeek),
                        'month_change' => $this->calculateChange($visitsThisMonth, $visitsLastMonth),
                    ],
                    'conversations' => [
                        'this_week' => $conversationsThisWeek,
                        'last_week' => $conversationsLastWeek,
                        'this_month' => $conversationsThisMonth,
                        'last_month' => $conversationsLastMonth,
                        'week_change' => $this->calculateChange($conversationsThisWeek, $conversationsLastWeek),
                        'month_change' => $this->calculateChange($conversationsThisMonth, $conversationsLastMonth),
                    ],
                ]
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch feature usage: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Health data insights
     */
    public function healthTrends(): JsonResponse
    {
        try {
            // Most common medical conditions
            $profiles = UserProfile::whereNotNull('medical_conditions')->get();
            $conditions = [];
            foreach ($profiles as $profile) {
                if ($profile->medical_conditions) {
                    $conditions[] = $profile->medical_conditions;
                }
            }
            $mostCommonConditions = $this->getMostCommon($conditions, 10);

            // Most common medications
            $mostCommonMedications = Medication::select('name', DB::raw('count(*) as count'))
                ->groupBy('name')
                ->orderBy('count', 'desc')
                ->limit(10)
                ->get()
                ->map(function ($item) {
                    return ['name' => $item->name, 'count' => $item->count];
                });

            // Age distribution
            $ages = UserProfile::whereNotNull('date_of_birth')
                ->get()
                ->map(function ($profile) {
                    return $profile->age;
                })
                ->filter()
                ->toArray();

            $ageDistribution = $this->getAgeDistribution($ages);

            // Gender distribution
            $genderDistribution = UserProfile::select('gender', DB::raw('count(*) as count'))
                ->whereNotNull('gender')
                ->groupBy('gender')
                ->get()
                ->pluck('count', 'gender')
                ->toArray();

            // Blood type distribution
            $bloodTypeDistribution = UserProfile::select('blood_type', DB::raw('count(*) as count'))
                ->whereNotNull('blood_type')
                ->groupBy('blood_type')
                ->get()
                ->pluck('count', 'blood_type')
                ->toArray();

            return response()->json([
                'status' => 'success',
                'data' => [
                    'most_common_conditions' => $mostCommonConditions,
                    'most_common_medications' => $mostCommonMedications,
                    'age_distribution' => $ageDistribution,
                    'gender_distribution' => $genderDistribution,
                    'blood_type_distribution' => $bloodTypeDistribution,
                ]
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch health trends: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * System performance metrics
     */
    public function systemMetrics(): JsonResponse
    {
        try {
            // Placeholder values - would need actual logging/monitoring system
            $apiErrorsLast24h = 0;
            $averageResponseTime = 0;

            // Storage usage (placeholder - would need S3 or filesystem calculation)
            $storageUsedMb = 0;

            // Database size estimate
            $dbSize = DB::select("SELECT 
                ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS size_mb
                FROM information_schema.tables 
                WHERE table_schema = DATABASE()")[0]->size_mb ?? 0;

            return response()->json([
                'status' => 'success',
                'data' => [
                    'api_errors_last_24h' => $apiErrorsLast24h,
                    'average_response_time_ms' => $averageResponseTime,
                    'storage_used_mb' => $storageUsedMb,
                    'database_size_mb' => $dbSize,
                ]
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch system metrics: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * AI service usage statistics
     */
    public function aiUsage(): JsonResponse
    {
        try {
            $totalConversations = ConversationSession::count();
            $totalLabReportAnalyses = LabReport::whereNotNull('analysis_result')->count();

            // Average conversation length
            $sessions = ConversationSession::whereNotNull('messages')->get();
            $totalMessages = 0;
            $sessionCount = 0;
            foreach ($sessions as $session) {
                if (is_array($session->messages)) {
                    $totalMessages += count($session->messages);
                    $sessionCount++;
                }
            }
            $averageConversationLength = $sessionCount > 0 ? round($totalMessages / $sessionCount, 2) : 0;

            // Most active AI users
            $mostActiveUsers = ConversationSession::select('user_id', DB::raw('count(*) as session_count'))
                ->groupBy('user_id')
                ->orderBy('session_count', 'desc')
                ->limit(10)
                ->with('user:id,first_name,last_name,email')
                ->get()
                ->map(function ($item) {
                    return [
                        'user_id' => $item->user_id,
                        'user_name' => $item->user ? "{$item->user->first_name} {$item->user->last_name}" : 'Unknown',
                        'user_email' => $item->user->email ?? null,
                        'session_count' => $item->session_count,
                    ];
                });

            return response()->json([
                'status' => 'success',
                'data' => [
                    'total_ai_conversations' => $totalConversations,
                    'total_lab_report_analyses' => $totalLabReportAnalyses,
                    'average_conversation_length' => $averageConversationLength,
                    'most_active_ai_users' => $mostActiveUsers,
                ]
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Failed to fetch AI usage: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Helper: Get most common items from array
     */
    private function getMostCommon(array $items, int $limit = 5): array
    {
        if (empty($items)) {
            return [];
        }
        
        $counts = array_count_values($items);
        arsort($counts);
        
        $result = [];
        $index = 0;
        foreach ($counts as $item => $count) {
            if ($index >= $limit) break;
            $result[] = ['name' => $item, 'count' => $count];
            $index++;
        }
        
        return $result;
    }

    /**
     * Helper: Group by day
     */
    private function groupByDay($query, string $dateColumn): array
    {
        $results = $query->select(
            DB::raw('DATE(' . $dateColumn . ') as date'),
            DB::raw('COUNT(*) as count')
        )
        ->groupBy(DB::raw('DATE(' . $dateColumn . ')'))
        ->orderBy('date')
        ->get();

        return $results->map(function ($item) {
            return [
                'date' => $item->date,
                'count' => (int)$item->count,
            ];
        })->toArray();
    }

    /**
     * Helper: Group by week
     */
    private function groupByWeek($query, string $dateColumn): array
    {
        $results = $query->select(
            DB::raw('YEAR(' . $dateColumn . ') as year'),
            DB::raw('WEEK(' . $dateColumn . ') as week'),
            DB::raw('COUNT(*) as count')
        )
        ->groupBy(DB::raw('YEAR(' . $dateColumn . ')'), DB::raw('WEEK(' . $dateColumn . ')'))
        ->orderBy('year')
        ->orderBy('week')
        ->get();

        return $results->map(function ($item) {
            return [
                'year' => (int)$item->year,
                'week' => (int)$item->week,
                'count' => (int)$item->count,
            ];
        })->toArray();
    }

    /**
     * Helper: Group by month
     */
    private function groupByMonth($query, string $dateColumn): array
    {
        $results = $query->select(
            DB::raw('YEAR(' . $dateColumn . ') as year'),
            DB::raw('MONTH(' . $dateColumn . ') as month'),
            DB::raw('COUNT(*) as count')
        )
        ->groupBy(DB::raw('YEAR(' . $dateColumn . ')'), DB::raw('MONTH(' . $dateColumn . ')'))
        ->orderBy('year')
        ->orderBy('month')
        ->get();

        return $results->map(function ($item) {
            return [
                'year' => (int)$item->year,
                'month' => (int)$item->month,
                'count' => (int)$item->count,
            ];
        })->toArray();
    }

    /**
     * Helper: Calculate percentage change
     */
    private function calculateChange($current, $previous): float
    {
        if ($previous == 0) {
            return $current > 0 ? 100 : 0;
        }
        return round((($current - $previous) / $previous) * 100, 2);
    }

    /**
     * Helper: Get age distribution
     */
    private function getAgeDistribution(array $ages): array
    {
        $ranges = [
            '0-18' => 0,
            '19-25' => 0,
            '26-35' => 0,
            '36-45' => 0,
            '46-55' => 0,
            '56-65' => 0,
            '66+' => 0,
        ];

        foreach ($ages as $age) {
            if ($age <= 18) {
                $ranges['0-18']++;
            } elseif ($age <= 25) {
                $ranges['19-25']++;
            } elseif ($age <= 35) {
                $ranges['26-35']++;
            } elseif ($age <= 45) {
                $ranges['36-45']++;
            } elseif ($age <= 55) {
                $ranges['46-55']++;
            } elseif ($age <= 65) {
                $ranges['56-65']++;
            } else {
                $ranges['66+']++;
            }
        }

        return $ranges;
    }
}

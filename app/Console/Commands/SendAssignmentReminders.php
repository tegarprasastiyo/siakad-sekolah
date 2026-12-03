<?php

namespace App\Console\Commands;

use App\Models\Assignment;
use App\Models\Student;
use App\Notifications\AssignmentDueReminder;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Notification;

class SendAssignmentReminders extends Command
{
    protected $signature = 'school:send-assignment-reminders';

    protected $description = 'Kirim pengingat tugas yang jatuh tempo besok kepada murid dan orang tua.';

    public function handle(): int
    {
        $assignments = Assignment::query()
            ->whereDate('due_date', now()->addDay()->toDateString())
            ->with(['subject', 'schoolClass'])
            ->get();
        $sent = 0;

        foreach ($assignments as $assignment) {
            $students = Student::active()->where('class_id', $assignment->class_id)
                ->with(['user', 'guardians.user'])
                ->whereDoesntHave('submissions', fn ($query) => $query->where('assignment_id', $assignment->id))
                ->get();

            foreach ($students as $student) {
                $recipients = collect([$student->user])
                    ->merge($student->guardians->pluck('user'))
                    ->filter(fn ($user) => $user !== null && filter_var($user->email, FILTER_VALIDATE_EMAIL))
                    ->unique('id')
                    ->values();

                if ($recipients->isNotEmpty()) {
                    Notification::send($recipients, new AssignmentDueReminder($assignment));
                    $sent += $recipients->count();
                }
            }
        }

        $this->info("Pengingat dikirim ke {$sent} akun.");

        return self::SUCCESS;
    }
}

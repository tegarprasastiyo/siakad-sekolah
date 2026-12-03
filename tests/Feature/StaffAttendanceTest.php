<?php

namespace Tests\Feature;

use App\Models\CalendarEvent;
use App\Models\Role;
use App\Models\StaffAttendance;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class StaffAttendanceTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    public function test_teacher_checks_in_once_then_out_with_server_time(): void
    {
        $this->travelTo('2026-12-02 07:30:00'); // Rabu
        $teacher = $this->userWithRole('guru');

        $this->actingAs($teacher)->post(route('staff-attendance.check-out'))->assertSessionHas('error');
        $this->actingAs($teacher)->post(route('staff-attendance.check-in'))->assertSessionHas('success');
        $this->actingAs($teacher)->post(route('staff-attendance.check-in'))->assertSessionHas('error');

        $this->travelTo('2026-12-02 15:05:00');
        $this->actingAs($teacher)->post(route('staff-attendance.check-out'))->assertSessionHas('success');

        $record = StaffAttendance::firstOrFail();
        $this->assertSame('07:30:00', $record->check_in_at);
        $this->assertSame('15:05:00', $record->check_out_at);
        $this->assertTrue($record->isLate());

        $this->actingAs($teacher)->get(route('staff-attendance.index'))
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff-attendance/index')
                ->where('today.record.check_in_at', '07:30')
                ->where('summary.late', 1));
    }

    public function test_weekend_and_calendar_holiday_block_check_in(): void
    {
        $teacher = $this->userWithRole('guru');

        $this->travelTo('2026-12-05 07:00:00'); // Sabtu
        $this->actingAs($teacher)->post(route('staff-attendance.check-in'))->assertSessionHas('error');

        CalendarEvent::create(['title' => 'Libur', 'category' => 'libur', 'start_date' => '2026-12-24', 'end_date' => '2026-12-26', 'audience_type' => 'all']);
        $this->travelTo('2026-12-24 07:00:00');
        $this->actingAs($teacher)->post(route('staff-attendance.check-in'))->assertSessionHas('error');

        $this->assertSame(0, StaffAttendance::count());
    }

    public function test_staffing_officer_records_leave_and_recap_counts_missing_days(): void
    {
        $this->travelTo('2026-12-04 10:00:00'); // Jumat; hari kerja 1–4 Des
        $officer = $this->userWithRole('kepegawaian');
        $teacher = $this->userWithRole('guru');
        $teacher->forceFill(['name' => 'Guru Satu'])->save();

        $this->actingAs($officer)->post(route('staff-attendance.record'), [
            'user_id' => $teacher->id, 'date' => '2026-12-01', 'status' => 'sakit',
        ])->assertSessionHasErrors('note');

        $this->actingAs($officer)->post(route('staff-attendance.record'), [
            'user_id' => $teacher->id, 'date' => '2026-12-01', 'status' => 'sakit', 'note' => 'Surat dokter',
        ])->assertSessionHas('success');

        $parent = $this->userWithRole('orang_tua');
        $this->actingAs($officer)->post(route('staff-attendance.record'), [
            'user_id' => $parent->id, 'date' => '2026-12-01', 'status' => 'izin', 'note' => 'x',
        ])->assertStatus(422);

        $this->actingAs($officer)->get(route('staff-attendance.recap', ['bulan' => '2026-12']))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('staff-attendance/recap')
                ->where('workingDays', 23)
                ->where('rows', fn ($rows) => collect($rows)->contains(fn ($row) => $row['name'] === 'Guru Satu' && $row['sakit'] === 1 && $row['missing'] === 3)));

        $this->actingAs($teacher)->get(route('staff-attendance.recap'))->assertForbidden();
        $this->actingAs($parent)->post(route('staff-attendance.check-in'))->assertForbidden();
    }
}

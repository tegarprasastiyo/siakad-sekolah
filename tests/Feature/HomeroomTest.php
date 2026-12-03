<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\Attendance;
use App\Models\Grade;
use App\Models\GradeWeight;
use App\Models\Guardian;
use App\Models\Major;
use App\Models\Message;
use App\Models\Role;
use App\Models\Schedule;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\StudentNote;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\User;
use App\Services\ReportScoreCalculator;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Collection;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class HomeroomTest extends TestCase
{
    use RefreshDatabase;

    private AcademicYear $year;

    private SchoolClass $class;

    private SchoolClass $otherClass;

    private User $homeroomUser;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true]);
        $major = Major::create(['code' => 'RPL', 'name' => 'RPL']);

        $this->homeroomUser = $this->userWithRole('wali_kelas');
        $teacher = Teacher::create(['name' => 'Wali', 'gender' => 'L', 'user_id' => $this->homeroomUser->id]);

        $this->class = SchoolClass::create(['name' => 'XI RPL 1', 'major_id' => $major->id, 'academic_year_id' => $this->year->id, 'homeroom_teacher_id' => $teacher->id]);
        $this->otherClass = SchoolClass::create(['name' => 'XI RPL 2', 'major_id' => $major->id, 'academic_year_id' => $this->year->id]);
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    private function student(string $nis, ?SchoolClass $class = null): Student
    {
        return Student::create(['name' => "Siswa {$nis}", 'nis' => $nis, 'gender' => 'L', 'status' => 'aktif', 'class_id' => ($class ?? $this->class)->id]);
    }

    public function test_final_score_uses_weights_and_normalises_missing_components(): void
    {
        $grade = fn (string $type, float $score) => new Grade(['type' => $type, 'score' => $score]);
        $weights = ['harian' => 30, 'tugas' => 20, 'uts' => 20, 'uas' => 30, 'praktek' => 0];

        $full = new Collection([$grade('harian', 80), $grade('harian', 90), $grade('tugas', 70), $grade('uts', 60), $grade('uas', 100)]);
        $this->assertSame(81.5, ReportScoreCalculator::finalScore($full, $weights));

        $partial = new Collection([$grade('harian', 80), $grade('tugas', 70)]);
        $this->assertSame(76.0, ReportScoreCalculator::finalScore($partial, $weights));

        $this->assertSame('C', ReportScoreCalculator::predicate(76, 75));
        $this->assertSame('D', ReportScoreCalculator::predicate(74.9, 75));
    }

    public function test_homeroom_recap_flags_students_at_risk(): void
    {
        $risky = $this->student('H001');
        $fine = $this->student('H002');

        foreach ([1, 2, 3] as $daysAgo) {
            Attendance::create(['student_id' => $risky->id, 'class_id' => $this->class->id, 'date' => now()->subDays($daysAgo)->toDateString(), 'status' => 'alpha']);
        }
        Attendance::create(['student_id' => $fine->id, 'class_id' => $this->class->id, 'date' => now()->subDay()->toDateString(), 'status' => 'hadir']);

        $this->actingAs($this->homeroomUser)->get(route('homeroom.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('homeroom/index')
                ->where('currentClass.id', $this->class->id)
                ->where('recap.summary.at_risk', 1)
                ->where('recap.students.0.name', 'Siswa H001')
                ->where('recap.students.0.attendance.alpha', 3)
                ->where('canMessage', true));
    }

    public function test_homeroom_teacher_cannot_open_another_class(): void
    {
        $this->actingAs($this->homeroomUser)
            ->get(route('homeroom.index', ['kelas' => $this->otherClass->id]))
            ->assertForbidden();
    }

    public function test_bulk_message_reaches_only_parents_of_the_class(): void
    {
        $own = $this->student('H001');
        $other = $this->student('H002', $this->otherClass);

        $ownParent = $this->userWithRole('orang_tua');
        Guardian::create(['name' => 'A', 'user_id' => $ownParent->id])->students()->attach($own->id, ['relation' => 'ayah']);
        $otherParent = $this->userWithRole('orang_tua');
        Guardian::create(['name' => 'B', 'user_id' => $otherParent->id])->students()->attach($other->id, ['relation' => 'ayah']);

        $this->actingAs($this->homeroomUser)
            ->post(route('homeroom.message', $this->class), ['subject' => 'Rapat', 'body' => 'Rapat orang tua Sabtu.'])
            ->assertSessionHas('success');

        $this->assertSame(1, Message::where('recipient_id', $ownParent->id)->count());
        $this->assertSame(0, Message::where('recipient_id', $otherParent->id)->count());

        $this->actingAs($this->homeroomUser)
            ->post(route('homeroom.message', $this->otherClass), ['subject' => 'X', 'body' => 'Y'])
            ->assertForbidden();
    }

    public function test_notes_are_scoped_and_only_author_can_edit(): void
    {
        $own = $this->student('H001');
        $other = $this->student('H002', $this->otherClass);

        $payload = fn (Student $student) => ['student_id' => $student->id, 'category' => 'prestasi', 'noted_on' => now()->toDateString(), 'note' => 'Juara lomba'];

        $this->actingAs($this->homeroomUser)->post(route('student-notes.store'), $payload($own))->assertSessionHas('success');
        $this->actingAs($this->homeroomUser)->post(route('student-notes.store'), $payload($other))->assertForbidden();

        $note = StudentNote::firstOrFail();
        $anotherHomeroom = $this->userWithRole('wali_kelas');
        $this->actingAs($anotherHomeroom)->delete(route('student-notes.destroy', $note))->assertForbidden();

        $this->actingAs($this->userWithRole('orang_tua'))->get(route('student-notes.index'))->assertForbidden();
    }

    public function test_teacher_sets_weights_once_and_waka_can_override(): void
    {
        $subject = Subject::create(['code' => 'MTK', 'name' => 'Matematika']);
        $guruUser = $this->userWithRole('guru');
        $teacher = Teacher::create(['name' => 'Guru MTK', 'gender' => 'P', 'user_id' => $guruUser->id]);
        Schedule::create(['academic_year_id' => $this->year->id, 'class_id' => $this->class->id, 'subject_id' => $subject->id, 'teacher_id' => $teacher->id, 'day' => 'senin', 'start_time' => '07:00', 'end_time' => '08:30']);

        $weights = ['harian' => 25, 'tugas' => 25, 'uts' => 20, 'uas' => 30, 'praktek' => 0, 'kkm' => 70];

        $this->actingAs($guruUser)->put(route('grade-weights.update', $subject), [...$weights, 'harian' => 30])
            ->assertSessionHasErrors('harian');

        $this->actingAs($guruUser)->put(route('grade-weights.update', $subject), $weights)->assertSessionHas('success');
        $this->actingAs($guruUser)->put(route('grade-weights.update', $subject), [...$weights, 'kkm' => 60])->assertSessionHas('error');
        $this->assertSame(70, GradeWeight::firstOrFail()->kkm);

        $this->actingAs($this->userWithRole('waka'))->put(route('grade-weights.update', $subject), [...$weights, 'kkm' => 65])->assertSessionHas('success');
        $this->assertSame(65, GradeWeight::firstOrFail()->kkm);

        $foreignSubject = Subject::create(['code' => 'BIO', 'name' => 'Biologi']);
        $this->actingAs($guruUser)->put(route('grade-weights.update', $foreignSubject), $weights)->assertForbidden();
    }
}

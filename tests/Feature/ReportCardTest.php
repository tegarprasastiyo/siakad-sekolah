<?php

namespace Tests\Feature;

use App\Models\AcademicYear;
use App\Models\Grade;
use App\Models\GradeWeight;
use App\Models\Guardian;
use App\Models\Major;
use App\Models\ReportCard;
use App\Models\Role;
use App\Models\SchoolClass;
use App\Models\Student;
use App\Models\Subject;
use App\Models\Teacher;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ReportCardTest extends TestCase
{
    use RefreshDatabase;

    private AcademicYear $year;

    private SchoolClass $class;

    private SchoolClass $otherClass;

    private User $homeroomUser;

    private Subject $subject;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->year = AcademicYear::create(['name' => '2026/2027', 'semester' => 'ganjil', 'is_active' => true]);
        $major = Major::create(['code' => 'AKL', 'name' => 'Akuntansi']);

        $this->homeroomUser = $this->userWithRole('wali_kelas');
        $teacher = Teacher::create(['name' => 'Wali', 'gender' => 'P', 'user_id' => $this->homeroomUser->id]);

        $this->class = SchoolClass::create(['name' => 'X AKL 1', 'major_id' => $major->id, 'academic_year_id' => $this->year->id, 'homeroom_teacher_id' => $teacher->id]);
        $this->otherClass = SchoolClass::create(['name' => 'XI AKL 1', 'major_id' => $major->id, 'academic_year_id' => $this->year->id]);
        $this->subject = Subject::create(['code' => 'BIN', 'name' => 'Bahasa Indonesia']);
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    private function studentWithGrades(string $nis, array $grades): Student
    {
        $student = Student::create(['name' => "Siswa {$nis}", 'nis' => $nis, 'gender' => 'L', 'status' => 'aktif', 'class_id' => $this->class->id]);

        foreach ($grades as $type => $score) {
            Grade::create([
                'student_id' => $student->id, 'class_id' => $this->class->id, 'subject_id' => $this->subject->id,
                'academic_year_id' => $this->year->id, 'type' => $type, 'score' => $score,
            ]);
        }

        return $student;
    }

    public function test_homeroom_teacher_builds_edits_and_finalizes_report_cards(): void
    {
        GradeWeight::create(['subject_id' => $this->subject->id, 'academic_year_id' => $this->year->id, 'harian' => 50, 'tugas' => 0, 'uts' => 0, 'uas' => 50, 'praktek' => 0, 'kkm' => 70]);
        $student = $this->studentWithGrades('R001', ['harian' => 80, 'uas' => 90]);

        $this->actingAs($this->homeroomUser)->post(route('report-cards.generate', $this->class))->assertSessionHas('success');

        $card = ReportCard::with('items')->where('student_id', $student->id)->firstOrFail();
        $this->assertSame('draft', $card->status);
        $this->assertSame('85.00', $card->items->first()->final_score);
        $this->assertSame('B', $card->items->first()->predicate);

        $item = $card->items->first();
        $this->actingAs($this->homeroomUser)->put(route('report-cards.update', $card), [
            'homeroom_note' => 'Pertahankan prestasi.',
            'items' => [['id' => $item->id, 'description' => 'Sangat aktif berdiskusi.']],
        ])->assertSessionHas('success');

        // Menyusun ulang tidak menimpa deskripsi yang diedit bila predikat tetap.
        $this->actingAs($this->homeroomUser)->post(route('report-cards.generate', $this->class));
        $this->assertSame('Sangat aktif berdiskusi.', $item->fresh()->description);

        $this->actingAs($this->homeroomUser)->post(route('report-cards.finalize', $this->class))->assertSessionHas('success');
        $this->assertSame('final', $card->fresh()->status);

        $this->actingAs($this->homeroomUser)->put(route('report-cards.update', $card), [
            'homeroom_note' => 'Diubah setelah final',
            'items' => [],
        ])->assertSessionHas('error');
        $this->assertSame('Pertahankan prestasi.', $card->fresh()->homeroom_note);
    }

    public function test_only_waka_can_unlock_a_final_report_card(): void
    {
        $student = $this->studentWithGrades('R001', ['uas' => 70]);
        $card = ReportCard::create(['student_id' => $student->id, 'academic_year_id' => $this->year->id, 'class_id' => $this->class->id, 'status' => 'final']);

        $this->actingAs($this->homeroomUser)->post(route('report-cards.unlock', $card))->assertForbidden();
        $this->actingAs($this->userWithRole('waka'))->post(route('report-cards.unlock', $card))->assertSessionHas('success');
        $this->assertSame('draft', $card->fresh()->status);
    }

    public function test_homeroom_teacher_cannot_touch_another_class(): void
    {
        $this->actingAs($this->homeroomUser)->post(route('report-cards.generate', $this->otherClass))->assertForbidden();
        $this->actingAs($this->homeroomUser)->get(route('report-cards.print-class', $this->otherClass))->assertForbidden();
    }

    public function test_parent_prints_only_own_final_report_card(): void
    {
        $student = $this->studentWithGrades('R001', ['uas' => 70]);
        $other = $this->studentWithGrades('R002', ['uas' => 70]);
        $draft = ReportCard::create(['student_id' => $student->id, 'academic_year_id' => $this->year->id, 'class_id' => $this->class->id, 'status' => 'draft']);
        $foreign = ReportCard::create(['student_id' => $other->id, 'academic_year_id' => $this->year->id, 'class_id' => $this->class->id, 'status' => 'final']);

        $parent = $this->userWithRole('orang_tua');
        Guardian::create(['name' => 'Wali', 'user_id' => $parent->id])->students()->attach($student->id, ['relation' => 'ibu']);

        $this->actingAs($parent)->get(route('parent.report-card', $draft))->assertNotFound();
        $this->actingAs($parent)->get(route('parent.report-card', $foreign))->assertForbidden();

        $draft->update(['status' => 'final']);
        $this->actingAs($parent)->get(route('parent.report-card', $draft))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('report-cards/print')->has('cards', 1));

        $this->actingAs($parent)->get(route('parent.children'))
            ->assertInertia(fn (Assert $page) => $page->has('extra.report_cards', 1));
    }

    public function test_operator_promotes_and_graduates_selected_students(): void
    {
        $operator = $this->userWithRole('operator');
        $staying = Student::create(['name' => 'Tinggal', 'nis' => 'P1', 'gender' => 'L', 'status' => 'aktif', 'class_id' => $this->class->id]);
        $moving = Student::create(['name' => 'Naik', 'nis' => 'P2', 'gender' => 'L', 'status' => 'aktif', 'class_id' => $this->class->id]);
        $outsider = Student::create(['name' => 'Luar', 'nis' => 'P3', 'gender' => 'L', 'status' => 'aktif', 'class_id' => $this->otherClass->id]);

        $this->actingAs($operator)->post(route('promotions.store'), [
            'source_class_id' => $this->class->id,
            'target' => (string) $this->otherClass->id,
            'student_ids' => [$moving->id, $outsider->id],
        ])->assertSessionHasErrors('student_ids');

        $this->actingAs($operator)->post(route('promotions.store'), [
            'source_class_id' => $this->class->id,
            'target' => (string) $this->otherClass->id,
            'student_ids' => [$moving->id],
        ])->assertSessionHas('success');

        $this->assertSame($this->otherClass->id, $moving->fresh()->class_id);
        $this->assertSame($this->class->id, $staying->fresh()->class_id);

        $this->actingAs($operator)->post(route('promotions.store'), [
            'source_class_id' => $this->otherClass->id,
            'target' => 'lulus',
            'student_ids' => [$moving->id, $outsider->id],
        ])->assertSessionHas('success');

        $this->assertSame('lulus', $moving->fresh()->status);
        $this->assertNull($moving->fresh()->class_id);

        $this->actingAs($this->homeroomUser)->get(route('promotions.index'))->assertForbidden();
    }
}

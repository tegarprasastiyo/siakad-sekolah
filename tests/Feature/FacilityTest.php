<?php

namespace Tests\Feature;

use App\Models\DamageReport;
use App\Models\Inventory;
use App\Models\Role;
use App\Models\Room;
use App\Models\User;
use App\Notifications\PortalNotice;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FacilityTest extends TestCase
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

    public function test_manager_maintains_rooms_and_inventory(): void
    {
        $waka = $this->userWithRole('waka');

        $this->actingAs($waka)->post('/sarpras/ruang', [
            'code' => 'LAB-1', 'name' => 'Lab Komputer 1', 'type' => 'lab', 'capacity' => 36, 'condition' => 'baik',
        ])->assertSessionHasNoErrors();
        $room = Room::where('code', 'LAB-1')->firstOrFail();

        $this->actingAs($waka)->post('/sarpras/inventaris', [
            'code' => 'INV/ELK/001', 'name' => 'Proyektor', 'category' => 'elektronik',
            'room_id' => $room->id, 'quantity' => 2, 'condition' => 'rusak_ringan', 'acquired_year' => 2024,
        ])->assertSessionHasNoErrors();

        $this->actingAs($waka)->get('/sarpras/inventaris')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('facilities/inventories')
                ->has('items.data', 1)
                ->where('totals.rusak_ringan', 2));

        // Ruang yang masih berisi barang tidak bisa dihapus.
        $this->actingAs($waka)->delete("/sarpras/ruang/{$room->id}")->assertSessionHas('error');
        $this->assertModelExists($room);

        $this->actingAs($waka)->post('/sarpras/ruang', [
            'code' => 'LAB-1', 'name' => 'Duplikat', 'type' => 'lab', 'condition' => 'baik',
        ])->assertSessionHasErrors('code');
    }

    public function test_teacher_cannot_manage_but_can_report(): void
    {
        Notification::fake();
        $operator = $this->userWithRole('operator');
        $room = Room::create(['code' => 'R-101', 'name' => 'Kelas X-1', 'type' => 'kelas', 'condition' => 'baik']);
        $item = Inventory::create(['code' => 'M-01', 'name' => 'Kipas angin', 'category' => 'elektronik', 'room_id' => $room->id, 'quantity' => 1, 'condition' => 'baik']);
        $teacher = $this->userWithRole('guru');

        $this->actingAs($teacher)->get('/sarpras/ruang')->assertForbidden();
        $this->actingAs($teacher)->post('/sarpras/ruang', ['code' => 'X', 'name' => 'X', 'type' => 'kelas', 'condition' => 'baik'])->assertForbidden();

        $this->actingAs($teacher)->post('/sarpras/kerusakan', [
            'description' => 'Kipas berbunyi keras',
            'severity' => 'sedang',
        ])->assertSessionHasErrors('room_id');

        $this->actingAs($teacher)->post('/sarpras/kerusakan', [
            'inventory_id' => $item->id,
            'description' => 'Kipas berbunyi keras lalu mati',
            'severity' => 'sedang',
            'status' => 'selesai',
            'reported_by' => $operator->id,
        ])->assertSessionHasNoErrors();

        $report = DamageReport::firstOrFail();
        $this->assertSame('dilaporkan', $report->status);
        $this->assertSame($teacher->id, $report->reported_by);
        $this->assertSame($room->id, $report->room_id, 'Ruang diambil dari lokasi barang.');
        Notification::assertSentTo($operator, PortalNotice::class);

        $this->actingAs($teacher)->put("/sarpras/kerusakan/{$report->id}", ['status' => 'selesai', 'resolution_note' => 'ok'])->assertForbidden();
        $this->actingAs($this->userWithRole('murid'))->get('/sarpras/kerusakan')->assertForbidden();
    }

    public function test_reporters_see_only_their_own_reports(): void
    {
        $room = Room::create(['code' => 'R-1', 'name' => 'Kelas', 'type' => 'kelas', 'condition' => 'baik']);
        $alice = $this->userWithRole('guru');
        $bob = $this->userWithRole('guru');

        foreach ([$alice, $bob] as $user) {
            $report = new DamageReport(['room_id' => $room->id, 'description' => 'Pintu rusak sekali', 'severity' => 'ringan']);
            $report->forceFill(['reported_by' => $user->id, 'status' => 'dilaporkan'])->save();
        }

        $this->actingAs($alice)->get('/sarpras/kerusakan')
            ->assertInertia(fn (Assert $page) => $page
                ->has('reports.data', 1)
                ->where('sees_all', false)
                ->where('counts.dilaporkan', 1));

        $bobsReport = DamageReport::where('reported_by', $bob->id)->firstOrFail();
        $this->actingAs($alice)->delete("/sarpras/kerusakan/{$bobsReport->id}")->assertForbidden();

        $this->actingAs($this->userWithRole('kepala_sekolah'))->get('/sarpras/kerusakan')
            ->assertInertia(fn (Assert $page) => $page->has('reports.data', 2)->where('sees_all', true));
    }

    public function test_status_workflow_and_reporter_notification(): void
    {
        Notification::fake();
        $room = Room::create(['code' => 'R-2', 'name' => 'Kelas', 'type' => 'kelas', 'condition' => 'baik']);
        $teacher = $this->userWithRole('guru');
        $operator = $this->userWithRole('operator');
        $report = new DamageReport(['room_id' => $room->id, 'description' => 'Atap bocor di pojok', 'severity' => 'berat']);
        $report->forceFill(['reported_by' => $teacher->id, 'status' => 'dilaporkan'])->save();

        $this->actingAs($operator)->put("/sarpras/kerusakan/{$report->id}", ['status' => 'diproses'])->assertSessionHasNoErrors();
        $this->assertSame('diproses', $report->fresh()->status);
        $this->assertNull($report->fresh()->resolved_at);

        $this->actingAs($operator)->put("/sarpras/kerusakan/{$report->id}", ['status' => 'selesai'])->assertSessionHasErrors('resolution_note');

        $this->actingAs($operator)->put("/sarpras/kerusakan/{$report->id}", [
            'status' => 'selesai', 'resolution_note' => 'Genteng diganti',
        ])->assertSessionHasNoErrors();

        $fresh = $report->fresh();
        $this->assertSame('selesai', $fresh->status);
        $this->assertSame($operator->id, $fresh->handled_by);
        $this->assertNotNull($fresh->resolved_at);
        Notification::assertSentTo($teacher, PortalNotice::class);

        // Laporan yang sudah ditutup tidak bisa dibuka lagi, dan pelapor tidak bisa membatalkannya.
        $this->actingAs($operator)->put("/sarpras/kerusakan/{$report->id}", ['status' => 'diproses'])->assertSessionHasErrors('status');
        $this->actingAs($teacher)->delete("/sarpras/kerusakan/{$report->id}")->assertSessionHas('error');
        $this->assertModelExists($report);
    }
}

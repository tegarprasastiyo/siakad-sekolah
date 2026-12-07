<?php

namespace Tests\Feature;

use App\Models\LabItem;
use App\Models\LabItemUnit;
use App\Models\LabRequest;
use App\Models\Major;
use App\Models\Role;
use App\Models\Room;
use App\Models\Teacher;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LabInventoryTest extends TestCase
{
    use RefreshDatabase;

    private Major $tourism;

    private Major $nursing;

    private Room $kitchen;

    private Room $nursingLab;

    private User $kajur;

    private Teacher $kajurTeacher;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolePermissionSeeder::class);

        $this->tourism = Major::create(['code' => 'UPW', 'name' => 'Usaha Layanan Pariwisata']);
        $this->nursing = Major::create(['code' => 'AK', 'name' => 'Asisten Keperawatan']);
        $this->kitchen = Room::create(['code' => 'LAB-UPW', 'name' => 'Lab Tata Hidang', 'type' => 'lab', 'major_id' => $this->tourism->id]);
        $this->nursingLab = Room::create(['code' => 'LAB-AK', 'name' => 'Lab Keperawatan', 'type' => 'lab', 'major_id' => $this->nursing->id]);

        $this->kajur = $this->userWithRole('guru');
        $this->kajurTeacher = Teacher::create(['name' => 'Kajur Uji', 'gender' => 'P', 'user_id' => $this->kajur->id]);
    }

    private function userWithRole(string $role): User
    {
        $user = User::factory()->create();
        $user->roles()->attach(Role::where('name', $role)->value('id'));

        return $user;
    }

    private function makeHead(): void
    {
        $this->actingAs($this->userWithRole('operator'))
            ->put("/majors/{$this->tourism->id}", ['code' => 'UPW', 'name' => 'Usaha Layanan Pariwisata', 'head_teacher_id' => $this->kajurTeacher->id])
            ->assertSessionHasNoErrors();
        $this->kajur->refresh();
    }

    private function item(Room $room, array $attributes = []): LabItem
    {
        return LabItem::create([
            'room_id' => $room->id,
            'name' => 'Alat '.$room->code,
            'unit' => 'unit',
            'required_quantity' => 0,
            ...$attributes,
        ]);
    }

    public function test_setting_head_teacher_grants_and_moves_kajur_role(): void
    {
        $this->assertFalse($this->kajur->hasRole('kajur'));

        $this->makeHead();
        $this->assertTrue($this->kajur->hasRole('kajur'));
        $this->assertTrue($this->kajur->hasPermissionTo('lab_inventory.manage'));

        // Mengubah role akun di menu Pengguna tidak menghapus kajur yang masih berlaku.
        $this->actingAs($this->userWithRole('admin_sistem'))
            ->put("/users/{$this->kajur->id}", ['name' => $this->kajur->name, 'email' => $this->kajur->email, 'role' => 'wali_kelas'])
            ->assertSessionHasNoErrors();
        $this->assertTrue($this->kajur->fresh()->hasRole('kajur'));

        // Kajur diganti: role lama dilepas.
        $other = Teacher::create(['name' => 'Kajur Baru', 'gender' => 'L']);
        $this->actingAs($this->userWithRole('operator'))
            ->put("/majors/{$this->tourism->id}", ['code' => 'UPW', 'name' => 'Usaha Layanan Pariwisata', 'head_teacher_id' => $other->id])
            ->assertSessionHasNoErrors();
        $this->assertFalse($this->kajur->fresh()->hasRole('kajur'));
    }

    public function test_kajur_only_sees_and_manages_own_major_labs(): void
    {
        $this->makeHead();
        $own = $this->item($this->kitchen);
        $foreign = $this->item($this->nursingLab);

        $this->actingAs($this->kajur)->get('/lab/alat')
            ->assertInertia(fn (Assert $page) => $page
                ->component('lab/items')
                ->has('items.data', 1)
                ->where('items.data.0.id', $own->id)
                ->has('labs', 1));

        $this->actingAs($this->kajur)->get("/lab/alat/{$foreign->id}")->assertForbidden();
        $this->actingAs($this->kajur)->post("/lab/alat/{$foreign->id}/terima", ['quantity' => 1, 'received_on' => today()->toDateString(), 'condition' => 'baik'])->assertForbidden();
        $this->actingAs($this->kajur)->post('/lab/alat', ['room_id' => $this->nursingLab->id, 'name' => 'Tensimeter', 'unit' => 'unit', 'required_quantity' => 2])->assertForbidden();

        // Waka melihat semua lab.
        $this->actingAs($this->userWithRole('waka'))->get('/lab/alat')
            ->assertInertia(fn (Assert $page) => $page->has('items.data', 2));
    }

    public function test_guru_without_major_cannot_open_lab_inventory(): void
    {
        $this->actingAs($this->userWithRole('guru'))->get('/lab/alat')->assertForbidden();
    }

    public function test_receiving_units_generates_sequential_codes_and_labels(): void
    {
        $this->makeHead();
        $item = $this->item($this->kitchen, ['name' => 'Kompor gas', 'required_quantity' => 5]);

        $this->actingAs($this->kajur)
            ->post("/lab/alat/{$item->id}/terima", ['quantity' => 3, 'received_on' => today()->toDateString(), 'condition' => 'baik', 'source' => 'BOS'])
            ->assertRedirect();
        $this->actingAs($this->kajur)
            ->post("/lab/alat/{$item->id}/terima", ['quantity' => 1, 'received_on' => today()->toDateString(), 'condition' => 'rusak_ringan'])
            ->assertRedirect();

        $codes = $item->units()->orderBy('sequence')->pluck('code')->all();
        $prefix = sprintf('AL-%04d-', $item->id);
        $this->assertSame([$prefix.'001', $prefix.'002', $prefix.'003', $prefix.'004'], $codes);

        // Kekurangan = standar - unit kondisi baik.
        $this->actingAs($this->kajur)->get('/lab/alat')
            ->assertInertia(fn (Assert $page) => $page
                ->where('items.data.0.units_count', 4)
                ->where('items.data.0.good_count', 3)
                ->where('items.data.0.damaged_count', 1)
                ->where('items.data.0.shortage', 2));

        $first = $item->units()->orderBy('sequence')->first();
        $this->actingAs($this->kajur)->get("/lab/u/{$first->code}")
            ->assertRedirect("/lab/alat/{$item->id}?unit={$first->code}");

        $ids = $item->units()->orderBy('sequence')->limit(2)->pluck('id')->implode(',');
        $this->actingAs($this->kajur)->get("/lab/alat/{$item->id}/label?unit={$ids}")
            ->assertInertia(fn (Assert $page) => $page
                ->component('lab/labels')
                ->has('labels', 2)
                ->where('labels.0.code', $prefix.'001')
                ->where('labels.0.url', route('lab.units.scan', $prefix.'001')));
    }

    public function test_item_with_units_cannot_be_deleted(): void
    {
        $this->makeHead();
        $item = $this->item($this->kitchen);
        LabItemUnit::create(['lab_item_id' => $item->id, 'sequence' => 1, 'code' => 'AL-X-001', 'condition' => 'baik', 'received_on' => today()]);

        $this->actingAs($this->kajur)->delete("/lab/alat/{$item->id}")->assertSessionHas('error');
        $this->assertModelExists($item);
    }

    public function test_request_flow_from_kajur_to_waka(): void
    {
        $this->makeHead();
        $item = $this->item($this->kitchen, ['name' => 'Blender', 'required_quantity' => 2]);

        $this->actingAs($this->kajur)->get('/lab/pengajuan')
            ->assertInertia(fn (Assert $page) => $page
                ->component('lab/requests')
                ->has('shortages', 1)
                ->where('shortages.0.shortage', 2));

        $this->actingAs($this->kajur)->post('/lab/pengajuan', [
            'room_id' => $this->kitchen->id,
            'lab_item_id' => $item->id,
            'item_name' => 'Blender',
            'quantity' => 2,
            'unit' => 'unit',
            'estimated_price' => 450000,
            'reason' => 'Unit layak pakai tidak ada.',
        ])->assertSessionHasNoErrors();
        $request = LabRequest::firstOrFail();
        $this->assertSame('diajukan', $request->status);

        // Shortage hilang dari daftar karena sudah diajukan; anggaran terbuka terhitung.
        $this->actingAs($this->kajur)->get('/lab/pengajuan')
            ->assertInertia(fn (Assert $page) => $page->has('shortages', 0)->where('open_budget', 900000));

        // Kajur tidak bisa menyetujui sendiri, dan tidak bisa mengajukan untuk lab jurusan lain.
        $this->actingAs($this->kajur)->post("/lab/pengajuan/{$request->id}/status", ['status' => 'disetujui'])->assertForbidden();
        $this->actingAs($this->kajur)->post('/lab/pengajuan', [
            'room_id' => $this->nursingLab->id, 'item_name' => 'Tensimeter', 'quantity' => 1, 'unit' => 'unit', 'reason' => 'x',
        ])->assertForbidden();

        $waka = $this->userWithRole('waka');
        $this->actingAs($waka)->post("/lab/pengajuan/{$request->id}/status", ['status' => 'ditolak'])->assertSessionHasErrors('decision_note');
        $this->actingAs($waka)->post("/lab/pengajuan/{$request->id}/status", ['status' => 'disetujui'])->assertSessionHasNoErrors();
        $this->assertSame('disetujui', $request->fresh()->status);
        $this->assertNotNull($request->fresh()->decided_at);

        // Setelah diputuskan tidak bisa dibatalkan, tapi kajur boleh menandai terpenuhi.
        $this->actingAs($this->kajur)->delete("/lab/pengajuan/{$request->id}")->assertSessionHas('error');
        $this->actingAs($this->kajur)->post("/lab/pengajuan/{$request->id}/status", ['status' => 'terpenuhi'])->assertSessionHasNoErrors();
        $this->assertSame('terpenuhi', $request->fresh()->status);
    }

    public function test_request_export_guards_formula_cells(): void
    {
        $this->makeHead();
        LabRequest::create([
            'room_id' => $this->kitchen->id,
            'item_name' => '=HYPERLINK("x")',
            'quantity' => 1,
            'unit' => 'unit',
            'reason' => 'uji',
            'status' => 'diajukan',
            'requested_by' => $this->kajur->id,
        ]);

        $csv = $this->actingAs($this->kajur)->get('/lab/pengajuan/ekspor')->streamedContent();
        $this->assertStringContainsString("'=HYPERLINK", $csv);
    }
}

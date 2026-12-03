<?php

namespace App\Http\Controllers;

use App\Models\Document;
use App\Models\Role;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Pusat dokumen: berkas di disk privat, akses diperiksa per dokumen sesuai audiensnya.
 */
class DocumentController extends Controller
{
    /** Batas ukuran unggahan dalam KB. */
    public const MAX_KB = 10240;

    public function index(Request $request): Response
    {
        $user = $request->user();
        $category = (string) $request->query('kategori', '');
        $search = trim((string) $request->query('search', ''));
        $canManage = $user->hasPermissionTo('documents.manage');

        $documents = Document::query()
            ->visibleTo($user)
            ->with(['uploader:id,name', 'roles:id,label'])
            ->when(array_key_exists($category, Document::CATEGORIES), fn ($query) => $query->where('category', $category))
            ->when($search !== '', fn ($query) => $query->where('title', 'like', "%{$search}%"))
            ->latest()
            ->paginate(20)
            ->withQueryString()
            ->through(fn (Document $document) => [
                'id' => $document->id,
                'title' => $document->title,
                'category' => $document->category,
                'category_label' => Document::CATEGORIES[$document->category] ?? $document->category,
                'description' => $document->description,
                'audience' => $document->audience,
                'audience_label' => $document->audience === 'peran'
                    ? $document->roles->pluck('label')->join(', ')
                    : Document::AUDIENCES[$document->audience],
                'role_ids' => $document->roles->pluck('id')->map(fn ($id) => (string) $id)->all(),
                'original_name' => $document->original_name,
                'size' => $document->size,
                'previewable' => $document->isPreviewable(),
                'uploader' => $canManage ? $document->uploader?->name : null,
                'created_at' => $document->created_at?->toDateTimeString(),
            ]);

        return Inertia::render('documents/index', [
            'documents' => $documents,
            'filters' => ['kategori' => $category, 'search' => $search],
            'categories' => collect(Document::CATEGORIES)->map(fn ($label, $value) => ['value' => $value, 'label' => $label])->values(),
            'audiences' => collect(Document::AUDIENCES)->map(fn ($label, $value) => ['value' => $value, 'label' => $label])->values(),
            'roles' => $canManage
                ? Role::orderBy('label')->get(['id', 'label'])->map(fn (Role $role) => ['value' => (string) $role->id, 'label' => $role->label])
                : [],
            'can_manage' => $canManage,
            'max_mb' => self::MAX_KB / 1024,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request, fileRequired: true);

        $document = DB::transaction(function () use ($data, $request) {
            $document = new Document($data);
            $this->attachFile($document, $request->file('file'));
            $document->forceFill(['uploaded_by' => $request->user()->id])->save();
            $document->roles()->sync($data['audience'] === 'peran' ? $data['role_ids'] : []);

            return $document;
        });
        ActivityLogger::log('create', "Mengunggah dokumen {$document->title}", $document, 'documents');

        return back()->with('success', 'Dokumen diunggah.');
    }

    public function update(Request $request, Document $document): RedirectResponse
    {
        $data = $this->validated($request, fileRequired: false);
        $oldPath = null;

        DB::transaction(function () use ($document, $data, $request, &$oldPath) {
            $document->fill($data);
            if ($request->hasFile('file')) {
                $oldPath = $document->file_path;
                $this->attachFile($document, $request->file('file'));
            }
            $document->save();
            $document->roles()->sync($data['audience'] === 'peran' ? $data['role_ids'] : []);
        });

        if ($oldPath !== null) {
            Storage::disk(Document::DISK)->delete($oldPath);
        }
        ActivityLogger::log('update', "Mengubah dokumen {$document->title}", $document, 'documents');

        return back()->with('success', 'Dokumen disimpan.');
    }

    public function destroy(Document $document): RedirectResponse
    {
        $path = $document->file_path;
        $document->delete();
        Storage::disk(Document::DISK)->delete($path);
        ActivityLogger::log('delete', "Menghapus dokumen {$document->title}", null, 'documents');

        return back()->with('success', 'Dokumen dihapus.');
    }

    public function preview(Request $request, Document $document): StreamedResponse
    {
        $this->authorizeView($request, $document);
        abort_unless($document->isPreviewable(), 404);

        return Storage::disk(Document::DISK)->response($document->file_path, $document->original_name, $this->safeHeaders($document), 'inline');
    }

    public function download(Request $request, Document $document): StreamedResponse
    {
        $this->authorizeView($request, $document);

        return Storage::disk(Document::DISK)->download($document->file_path, $document->original_name, $this->safeHeaders($document));
    }

    private function authorizeView(Request $request, Document $document): void
    {
        abort_unless(Document::query()->visibleTo($request->user())->whereKey($document->id)->exists(), 404);
        abort_unless(Storage::disk(Document::DISK)->exists($document->file_path), 404);
    }

    /** @return array<string, string> */
    private function safeHeaders(Document $document): array
    {
        $headers = [
            'Content-Type' => $document->mime_type,
            'X-Content-Type-Options' => 'nosniff',
            'Cache-Control' => 'private, no-store',
        ];

        // CSP ketat memblokir penampil PDF bawaan peramban, jadi hanya dipasang untuk gambar.
        if (str_starts_with($document->mime_type, 'image/')) {
            $headers['Content-Security-Policy'] = "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'";
        }

        return $headers;
    }

    /** @return array<string, mixed> */
    private function validated(Request $request, bool $fileRequired): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:200'],
            'category' => ['required', Rule::in(array_keys(Document::CATEGORIES))],
            'description' => ['nullable', 'string', 'max:1000'],
            'audience' => ['required', Rule::in(array_keys(Document::AUDIENCES))],
            'role_ids' => ['nullable', 'required_if:audience,peran', 'array'],
            'role_ids.*' => ['integer', 'exists:roles,id'],
            'file' => [$fileRequired ? 'required' : 'nullable', 'file', 'max:'.self::MAX_KB, 'mimes:pdf,jpg,jpeg,png,doc,docx,xls,xlsx,ppt,pptx'],
        ]) + ['role_ids' => []];
    }

    private function attachFile(Document $document, UploadedFile $file): void
    {
        $document->forceFill([
            'file_path' => $file->store('documents', Document::DISK),
            'original_name' => mb_substr(preg_replace('/[^\pL\pN ._()-]/u', '_', $file->getClientOriginalName()) ?: 'dokumen', 0, 200),
            'mime_type' => $file->getMimeType() ?? 'application/octet-stream',
            'size' => $file->getSize(),
        ]);
    }
}

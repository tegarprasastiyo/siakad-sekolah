<?php

namespace App\Http\Controllers;

use App\Models\LetterCode;
use App\Models\LetterTemplate;
use App\Models\SchoolLetter;
use App\Services\ActivityLogger;
use App\Support\TataUsahaScope;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class LetterTemplateController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('letters/templates', ['templates' => LetterTemplate::query()->orderBy('name')->get()->map(fn ($template) => [
            ...$template->toArray(),
            'usage_count' => TataUsahaScope::letters(
                SchoolLetter::query()->where('template_key', $template->code),
                $request->user(),
            )->count(),
        ]), 'codes' => LetterCode::options()]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);
        $data['code'] = Str::slug($data['name'], '_');
        $base = $data['code'];
        $suffix = 2;
        while (LetterTemplate::where('code', $data['code'])->exists()) {
            $data['code'] = $base.'_'.$suffix++;
        }
        $template = LetterTemplate::create($data + ['is_system' => false]);
        ActivityLogger::log('create', "Menambahkan format surat {$template->name}", $template, 'letters');

        return back()->with('success', 'Format surat berhasil ditambahkan.');
    }

    public function update(Request $request, LetterTemplate $template): RedirectResponse
    {
        $data = $this->validated($request, $template);
        $template->update($data);
        ActivityLogger::log('update', "Memperbarui format surat {$template->name}", $template, 'letters');

        return back()->with('success', 'Format surat berhasil diperbarui.');
    }

    public function destroy(LetterTemplate $template): RedirectResponse
    {
        abort_if($template->is_system || SchoolLetter::where('template_key', $template->code)->exists(), 422, 'Format bawaan atau format yang sudah dipakai tidak dapat dihapus.');
        $name = $template->name;
        $template->delete();
        ActivityLogger::log('delete', "Menghapus format surat {$name}", null, 'letters');

        return back()->with('success', 'Format surat dihapus.');
    }

    private function validated(Request $request, ?LetterTemplate $template = null): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'classification_code' => ['nullable', 'string', Rule::exists('letter_codes', 'code')],
            'description' => ['nullable', 'string', 'max:500'],
            'subject_template' => ['required', 'string', 'max:255'],
            'body_template' => ['required', 'string', 'max:12000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
    }
}

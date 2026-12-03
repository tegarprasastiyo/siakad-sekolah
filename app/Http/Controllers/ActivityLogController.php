<?php

namespace App\Http\Controllers;

use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ActivityLogController extends Controller
{
    public function index(Request $request): Response
    {
        $query = ActivityLog::query()->with('user')->latest();

        $search = trim((string) $request->query('search', ''));
        if ($search !== '') {
            $query->where(fn ($q) => $q
                ->where('description', 'like', "%{$search}%")
                ->orWhereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%")));
        }

        if ($module = $request->query('module')) {
            $query->where('module', $module);
        }

        return Inertia::render('logs/index', [
            'logs' => $query->paginate(20)->withQueryString(),
            'filters' => ['search' => $search, 'module' => $module ?? ''],
            'modules' => ActivityLog::query()->select('module')->distinct()->orderBy('module')->pluck('module')->filter()->values(),
        ]);
    }
}

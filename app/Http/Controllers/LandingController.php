<?php

namespace App\Http\Controllers;

use App\Models\News;
use App\Models\SchoolSetting;
use App\Support\OrganizationStructureData;
use App\Support\OrganizationRosterData;
use Inertia\Inertia;
use Inertia\Response;

class LandingController extends Controller
{
    public function index(): Response
    {
        $latestNews = News::query()
            ->published()
            ->latestFirst()
            ->limit(6)
            ->get()
            ->map(fn (News $item): array => $item->toCard())
            ->all();
        $organizationStructure = SchoolSetting::current()->organization_structure
            ?: OrganizationStructureData::defaults();

        return Inertia::render('welcome', [
            'latestNews' => $latestNews,
            'organizationStructure' => OrganizationStructureData::withPhotoUrls($organizationStructure),
            'organizationTeachers' => OrganizationRosterData::teachers($organizationStructure),
            'organizationSupportStaff' => OrganizationRosterData::supportStaff($organizationStructure),
        ]);
    }
}

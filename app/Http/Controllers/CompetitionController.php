<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreCompetitionRequest;
use App\Http\Requests\UpdateCompetitionRequest;
use App\Models\Competition;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class CompetitionController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Admin/Competitions', [
            'competitions' => Competition::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name']),
        ]);
    }

    public function store(StoreCompetitionRequest $request): JsonResponse
    {
        $name = $request->validated('name');

        $competition = Competition::create([
            'name' => $name,
            'slug' => Str::slug($name),
            'is_active' => true,
        ]);

        return response()->json([
            'competition' => [
                'id' => $competition->id,
                'name' => $competition->name,
            ],
        ], 201);
    }

    public function destroy(Competition $competition): RedirectResponse
    {
        $competition->delete();

        return redirect()->route('admin.competitions.index');
    }

    public function update(
        UpdateCompetitionRequest $request,
        Competition $competition,
    ): RedirectResponse {
        $competition->update([
            'name' => $request->validated('name'),
            'slug' => Str::slug($request->validated('name')),
        ]);

        return redirect()->route('admin.competitions.index');
    }
}

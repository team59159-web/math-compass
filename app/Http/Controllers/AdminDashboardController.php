<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Competition;
use App\Models\Question;
use App\Models\User;
use Inertia\Inertia;
use Inertia\Response;

class AdminDashboardController extends Controller
{
    public function index(): Response
    {
        $statusCounts = Question::query()
            ->selectRaw('status, COUNT(*) as count')
            ->groupBy('status')
            ->pluck('count', 'status');

        $categoryCounts = Category::query()
            ->where('is_active', true)
            ->withCount('questions')
            ->latest()
            ->orderByDesc('id')
            ->get(['id', 'name'])
            ->map(fn (Category $category): array => [
                'name' => $category->name,
                'count' => (int) $category->getAttribute('questions_count'),
            ]);

        return Inertia::render('Admin/Dashboard', [
            'questionCounts' => [
                'all' => $statusCounts->sum(),
                'published' => (int) $statusCounts->get('published', 0),
                'draft' => (int) $statusCounts->get('draft', 0),
                'unpublished' => (int) $statusCounts->get('unpublished', 0),
            ],
            'competitionCount' => Competition::query()
                ->where('is_active', true)
                ->count(),
            'categoryCount' => Category::query()
                ->where('is_active', true)
                ->count(),
            'studentCount' => User::query()->count(),
            'categoryCounts' => $categoryCounts,
            'recentQuestions' => Question::query()
                ->with('category:id,name')
                ->latest()
                ->limit(4)
                ->get(['id', 'category_id', 'question_text', 'status'])
                ->map(fn (Question $question): array => [
                    'id' => $question->id,
                    'question' => $question->question_text,
                    'category' => $question->category->name,
                    'status' => $question->status,
                ]),
        ]);
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Competition;
use App\Models\Question;
use App\Models\QuestionAnswer;
use App\Models\QuestionMedia;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class StudentPracticeController extends Controller
{
    public function competitions(): Response
    {
        $competitions = Competition::query()
            ->where('is_active', true)
            ->orderBy('id')
            ->get(['id', 'name']);
        $categoriesByCompetition = Question::query()
            ->whereIn('competition_id', $competitions->modelKeys())
            ->where('status', 'published')
            ->whereHas(
                'category',
                fn (Builder $query) => $query->where('is_active', true),
            )
            ->with('category:id,name')
            ->select(['competition_id', 'category_id'])
            ->groupBy('competition_id', 'category_id')
            ->get()
            ->groupBy('competition_id');

        return Inertia::render('StudentFrontend/Competitions', [
            'competitions' => $competitions->map(
                fn (Competition $competition): array => [
                    'id' => $competition->id,
                    'name' => $competition->name,
                    'categories' => $categoriesByCompetition
                        ->get($competition->id, collect())
                        ->map(fn (Question $question): array => [
                            'id' => $question->category_id,
                            'name' => $question->category->name,
                        ])
                        ->sortBy('name')
                        ->values(),
                ],
            ),
        ]);
    }

    public function index(Request $request): Response
    {
        $validated = $request->validate([
            'competition_id' => [
                'nullable',
                'integer',
                'exists:competitions,id,is_active,1',
            ],
            'category_id' => [
                'nullable',
                'integer',
                'exists:categories,id,is_active,1',
            ],
            'difficulty' => [
                'nullable',
                Rule::in(['easy', 'medium', 'hard']),
            ],
            'year_from' => [
                'nullable',
                'integer',
                'digits:4',
                'min:1900',
                'max:2100',
            ],
            'year_to' => [
                'nullable',
                'integer',
                'digits:4',
                'min:1900',
                'max:2100',
                'gte:year_from',
            ],
        ]);

        $request->session()->forget([
            'practice_answers',
            'practice_question_ids',
        ]);

        $questions = Question::query()
            ->where('status', 'published')
            ->with([
                'category:id,name',
                'competition:id,name',
                'answers',
                'media',
            ])
            ->when(
                isset($validated['competition_id']),
                fn ($query) => $query->where(
                    'competition_id',
                    $validated['competition_id'],
                ),
            )
            ->when(
                isset($validated['category_id']),
                fn ($query) => $query->where(
                    'category_id',
                    $validated['category_id'],
                ),
            )
            ->when(
                isset($validated['difficulty']),
                fn ($query) => $query->where(
                    'difficulty',
                    $validated['difficulty'],
                ),
            )
            ->when(
                isset($validated['year_from']),
                fn ($query) => $query->where(
                    'year',
                    '>=',
                    $validated['year_from'],
                ),
            )
            ->when(
                isset($validated['year_to']),
                fn ($query) => $query->where(
                    'year',
                    '<=',
                    $validated['year_to'],
                ),
            )
            ->orderBy('id')
            ->get([
                'id',
                'competition_id',
                'category_id',
                'question_text',
                'question_number',
                'question_type',
                'solution',
                'year',
                'difficulty',
            ])
            ->map(fn (Question $question): array => [
                'id' => $question->id,
                'competition_id' => $question->competition_id,
                'category_id' => $question->category_id,
                'competition' => $question->competition->name,
                'category' => $question->category->name,
                'question' => $question->question_text,
                'question_number' => $question->question_number,
                'question_type' => $question->question_type,
                'solution' => $question->solution ?? '',
                'year' => $question->year,
                'difficulty' => $question->difficulty,
                'answers' => $question->answers
                    ->sortBy('label')
                    ->map(fn (QuestionAnswer $answer): array => [
                        'label' => $answer->label,
                        'answer_text' => $answer->answer_text,
                    ])
                    ->values(),
                'media' => $question->media->map(
                    fn (QuestionMedia $media): array => [
                        'id' => $media->id,
                        'kind' => $media->kind,
                        'purpose' => $media->purpose,
                        'original_name' => $media->original_name,
                        'url' => Storage::disk('public')->url(
                            $media->file_path,
                        ),
                    ],
                ),
            ]);

        $request->session()->put(
            'practice_question_ids',
            $questions->pluck('id')->all(),
        );

        $yearRange = Question::query()
            ->where('status', 'published')
            ->whereNotNull('year')
            ->selectRaw('MIN(year) as min_year, MAX(year) as max_year')
            ->first();

        return Inertia::render('StudentFrontend/PracticeSession', [
            'selectedCompetitionId' => isset($validated['competition_id'])
                ? (int) $validated['competition_id']
                : null,
            'selectedCategoryId' => isset($validated['category_id'])
                ? (int) $validated['category_id']
                : null,
            'practiceCompetitions' => Competition::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name']),
            'practiceCategories' => Category::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name']),
            'practiceQuestions' => $questions,
            'practiceYearRange' => [
                'min' => (int) ($yearRange?->getAttribute('min_year') ?? 1900),
                'max' => (int) ($yearRange?->getAttribute('max_year') ?? 2100),
            ],
        ]);
    }
}

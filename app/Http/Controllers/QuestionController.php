<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreQuestionRequest;
use App\Http\Requests\UpdateQuestionRequest;
use App\Models\Category;
use App\Models\Competition;
use App\Models\Question;
use App\Models\QuestionAnswer;
use App\Models\QuestionMedia;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;
use Throwable;

class QuestionController extends Controller
{
    public function index(): Response
    {
        $statusCounts = Question::query()
            ->selectRaw('status, COUNT(*) as count')
            ->groupBy('status')
            ->pluck('count', 'status');

        return Inertia::render('Admin/AdminControls', [
            'competitions' => Competition::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name']),
            'categories' => Category::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name']),
            'questions' => Question::query()
                ->with([
                    'category:id,name',
                    'competition:id,name',
                    'answers',
                    'media',
                ])
                ->orderByDesc('id')
                ->get([
                    'id',
                    'category_id',
                    'competition_id',
                    'question_text',
                    'question_number',
                    'question_type',
                    'status',
                    'correct_answer',
                    'solution',
                    'year',
                    'difficulty',
                ])
                ->map(fn (Question $question): array => [
                    'id' => $question->id,
                    'category_id' => $question->category_id,
                    'competition_id' => $question->competition_id,
                    'question' => $question->question_text,
                    'question_number' => $question->question_number,
                    'question_type' => $question->question_type,
                    'category' => $question->category->name,
                    'competition' => $question->competition->name,
                    'status' => $question->status,
                    'correct_answer' => $question->correct_answer,
                    'solution' => $question->solution,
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
                            'url' => Storage::disk('public')->url($media->file_path),
                        ],
                    ),
                ]),
            'questionCounts' => [
                'all' => $statusCounts->sum(),
                'published' => (int) $statusCounts->get('published', 0),
                'draft' => (int) $statusCounts->get('draft', 0),
                'unpublished' => (int) $statusCounts->get('unpublished', 0),
            ],
        ]);
    }

    public function store(StoreQuestionRequest $request): JsonResponse
    {
        /** @var array<int, string> $storedPaths */
        $storedPaths = [];

        try {
            $question = DB::transaction(function () use ($request, &$storedPaths): Question {
                $validated = $request->validated();

                $question = Question::create([
                    'competition_id' => $validated['competition_id'],
                    'category_id' => $validated['category_id'],
                    'question_text' => $validated['question_type'] === 'image' ? '' : $validated['question'],
                    'question_type' => $validated['question_type'],
                    'question_number' => $validated['question_number'] ?? null,
                    'correct_answer' => $validated['correct_answer'],
                    'solution' => $validated['solution'] ?? null,
                    'year' => $validated['year'],
                    'difficulty' => $validated['difficulty'],
                    'status' => $validated['status'],
                ]);

                foreach ($validated['options'] as $label => $answerText) {
                    QuestionAnswer::create([
                        'question_id' => $question->id,
                        'label' => $label,
                        'answer_text' => $answerText,
                        'is_correct' => $answerText === $validated['correct_answer'],
                    ]);
                }

                /** @var UploadedFile[] $images */
                $images = $request->file('images', []);
                /** @var UploadedFile[] $pdfs */
                $pdfs = $request->file('pdfs', []);

                $this->storeMediaFiles(
                    $question,
                    $images,
                    'image',
                    $storedPaths,
                );
                $this->storeMediaFiles(
                    $question,
                    $pdfs,
                    'pdf',
                    $storedPaths,
                );

                foreach (['question', 'solution'] as $purpose) {
                    $file = $request->file($purpose.'_image');
                    if ($file instanceof UploadedFile) {
                        $this->storeMediaFiles($question, [$file], 'image', $storedPaths, $purpose);
                    }
                }

                return $question->load(['answers', 'media']);
            });
        } catch (Throwable $exception) {
            Storage::disk('public')->delete($storedPaths);

            throw $exception;
        }

        return response()->json([
            'question' => $this->serializeQuestion($question),
        ], 201);
    }

    public function update(
        UpdateQuestionRequest $request,
        Question $question,
    ): JsonResponse {
        /** @var array<int, string> $storedPaths */
        $storedPaths = [];
        /** @var array<int, string> $removedPaths */
        $removedPaths = [];

        try {
            $question = DB::transaction(function () use (
                $request,
                $question,
                &$storedPaths,
                &$removedPaths,
            ): Question {
                $validated = $request->validated();

                $replacedPurposes = [];
                foreach (['question', 'solution'] as $purpose) {
                    if ($request->hasFile($purpose.'_image') || ($purpose === 'question' && $validated['question_type'] === 'text')) {
                        $replacedPurposes[] = $purpose;
                    }
                }
                $removedMedia = $question->media()->where(function (Builder $query) use ($validated, $replacedPurposes): void {
                    $query->whereIn('id', $validated['removed_media_ids'] ?? [])
                        ->orWhereIn('purpose', $replacedPurposes);
                })->get();
                $removedPaths = $removedMedia->pluck('file_path')->all();

                $question->update([
                    'competition_id' => $validated['competition_id'],
                    'category_id' => $validated['category_id'],
                    'question_text' => $validated['question_type'] === 'image' ? '' : $validated['question'],
                    'question_type' => $validated['question_type'],
                    'question_number' => $validated['question_number'] ?? null,
                    'correct_answer' => $validated['correct_answer'],
                    'solution' => $validated['solution'] ?? null,
                    'year' => $validated['year'],
                    'difficulty' => $validated['difficulty'],
                    'status' => $validated['status'],
                ]);

                $question->answers()->delete();

                foreach ($validated['options'] as $label => $answerText) {
                    QuestionAnswer::create([
                        'question_id' => $question->id,
                        'label' => $label,
                        'answer_text' => $answerText,
                        'is_correct' => $answerText === $validated['correct_answer'],
                    ]);
                }

                /** @var UploadedFile[] $images */
                $images = $request->file('images', []);
                /** @var UploadedFile[] $pdfs */
                $pdfs = $request->file('pdfs', []);

                $this->storeMediaFiles(
                    $question,
                    $images,
                    'image',
                    $storedPaths,
                );
                $this->storeMediaFiles(
                    $question,
                    $pdfs,
                    'pdf',
                    $storedPaths,
                );

                foreach (['question', 'solution'] as $purpose) {
                    $file = $request->file($purpose.'_image');
                    if ($file instanceof UploadedFile) {
                        $this->storeMediaFiles($question, [$file], 'image', $storedPaths, $purpose);
                    }
                }
                $question->media()->whereIn('id', $removedMedia->modelKeys())->delete();

                return $question->load(['answers', 'media']);
            });
        } catch (Throwable $exception) {
            Storage::disk('public')->delete($storedPaths);

            throw $exception;
        }

        Storage::disk('public')->delete($removedPaths);

        return response()->json([
            'question' => $this->serializeQuestion($question),
        ]);
    }

    public function destroy(Question $question): JsonResponse
    {
        $mediaPaths = $question->media()->pluck('file_path')->all();

        DB::transaction(fn () => $question->delete());
        Storage::disk('public')->delete($mediaPaths);

        return response()->json([
            'message' => 'Question deleted successfully.',
        ]);
    }

    /**
     * @param  array<int, UploadedFile>  $files
     * @param  array<int, string>  $storedPaths
     */
    private function storeMediaFiles(
        Question $question,
        array $files,
        string $kind,
        array &$storedPaths,
        ?string $purpose = null,
    ): void {
        foreach ($files as $file) {
            $path = $file->store("questions/{$question->id}", 'public');

            if ($path === false) {
                throw new RuntimeException('Unable to store question media.');
            }

            $storedPaths[] = $path;

            $mimeType = $file->getMimeType();
            $fileSize = $file->getSize();

            if ($mimeType === null || $fileSize === false) {
                throw new RuntimeException('Unable to read uploaded question media.');
            }

            QuestionMedia::create([
                'question_id' => $question->id,
                'kind' => $kind,
                'purpose' => $purpose,
                'file_path' => $path,
                'original_name' => $file->getClientOriginalName(),
                'mime_type' => $mimeType,
                'file_size' => $fileSize,
            ]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeQuestion(Question $question): array
    {
        return [
            'id' => $question->id,
            'competition_id' => $question->competition_id,
            'category_id' => $question->category_id,
            'question' => $question->question_text,
            'question_number' => $question->question_number,
            'question_type' => $question->question_type,
            'correct_answer' => $question->correct_answer,
            'solution' => $question->solution,
            'year' => $question->year,
            'difficulty' => $question->difficulty,
            'status' => $question->status,
            'answers' => $question->answers->map(fn (QuestionAnswer $answer) => [
                'label' => $answer->label,
                'answer_text' => $answer->answer_text,
                'is_correct' => $answer->is_correct,
            ]),
            'media' => $question->media->map(fn (QuestionMedia $media) => [
                'id' => $media->id,
                'kind' => $media->kind,
                'purpose' => $media->purpose,
                'original_name' => $media->original_name,
                'mime_type' => $media->mime_type,
                'file_size' => $media->file_size,
                'url' => Storage::disk('public')->url($media->file_path),
            ]),
        ];
    }
}

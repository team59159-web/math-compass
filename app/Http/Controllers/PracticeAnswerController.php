<?php

namespace App\Http\Controllers;

use App\Http\Requests\SubmitPracticeAnswerRequest;
use App\Models\Question;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\JsonResponse;

class PracticeAnswerController extends Controller
{
    public function store(
        SubmitPracticeAnswerRequest $request,
    ): JsonResponse {
        $validated = $request->validated();
        $questionId = $request->integer('question_id');
        $practiceQuestionIds = $request->session()->get(
            'practice_question_ids',
            [],
        );

        if (! in_array($questionId, $practiceQuestionIds, true)) {
            return response()->json([
                'message' => 'This question is not part of the active practice session.',
            ], 422);
        }

        $question = Question::query()
            ->where('status', 'published')
            ->select(['id'])
            ->with([
                'answers' => fn (HasMany $query) => $query
                    ->select([
                        'id',
                        'question_id',
                        'label',
                        'is_correct',
                    ])
                    ->orderBy('label'),
            ])
            ->findOrFail($questionId);
        $correctOption = $question->answers
            ->firstWhere('is_correct', true)
            ?->label;

        if ($correctOption === null) {
            return response()->json([
                'message' => 'This question does not have a correct answer configured.',
            ], 422);
        }

        $isCorrect = $validated['selected_option'] === $correctOption;

        /** @var array<int, array{selected_option: string, is_correct: bool}> $answers */
        $answers = $request->session()->get('practice_answers', []);
        $answers[$question->id] = [
            'selected_option' => $validated['selected_option'],
            'is_correct' => $isCorrect,
        ];
        $request->session()->put('practice_answers', $answers);

        return response()->json([
            'question_id' => $question->id,
            'selected_option' => $validated['selected_option'],
            'is_correct' => $isCorrect,
            'correct_option' => $correctOption,
            'score' => count(array_filter(
                $answers,
                fn (array $answer): bool => $answer['is_correct'],
            )),
            'answered_count' => count($answers),
        ]);
    }
}

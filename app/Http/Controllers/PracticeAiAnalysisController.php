<?php

namespace App\Http\Controllers;

use App\Exceptions\AiProviderException;
use App\Http\Requests\AnalysePracticeRequest;
use App\Models\AiSetting;
use App\Models\Question;
use App\Services\AiPracticeAnalysisService;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Log;

class PracticeAiAnalysisController extends Controller
{
    public function store(
        AnalysePracticeRequest $request,
        AiPracticeAnalysisService $analysisService,
    ): JsonResponse {
        $setting = AiSetting::query()->first();

        if ($setting === null || blank($setting->api_key)) {
            return response()->json([
                'message' => 'AI analysis is not configured. Please contact the administrator.',
            ], 503);
        }

        $question = Question::query()
            ->where('status', 'published')
            ->select(['id', 'question_text', 'question_type'])
            ->with([
                'answers' => fn (HasMany $query) => $query
                    ->select(['id', 'question_id', 'label', 'answer_text'])
                    ->orderBy('label'),
            ])
            ->findOrFail($request->integer('question_id'));

        if ($question->question_type === 'image') {
            return response()->json([
                'message' => 'AI analysis is not enabled for image-based questions.',
            ], 422);
        }

        if ($question->answers->isEmpty()) {
            return response()->json([
                'message' => 'This question does not have any answer options yet.',
            ], 422);
        }

        try {
            $analysis = $analysisService->analyse(
                $setting,
                $question,
            );
        } catch (AiProviderException $exception) {
            Log::warning('Practice AI analysis failed.', [
                'provider' => $setting->provider,
                'model' => $setting->model,
                'reason' => $exception->getMessage(),
            ]);

            return response()->json([
                'message' => $exception->getMessage(),
            ], 502);
        }

        return response()->json(['analysis' => $analysis]);
    }
}

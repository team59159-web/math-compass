<?php

namespace App\Http\Controllers;

use App\Models\Question;
use App\Models\QuestionMedia;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class QuestionMediaController extends Controller
{
    public function destroy(Question $question, QuestionMedia $media): JsonResponse
    {
        $path = $media->file_path;

        DB::transaction(function () use ($question, $media): void {
            $media->delete();

            if ($question->question_type === 'image'
                && $media->purpose === 'question'
                && ! $question->media()->where('purpose', 'question')->exists()) {
                $question->update(['status' => 'draft']);
            }
        });

        Storage::disk('public')->delete($path);

        return response()->json([
            'message' => 'File removed successfully.',
            'question_status' => $question->status,
        ]);
    }
}

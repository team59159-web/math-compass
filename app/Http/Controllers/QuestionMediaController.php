<?php

namespace App\Http\Controllers;

use App\Models\Question;
use App\Models\QuestionMedia;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;

class QuestionMediaController extends Controller
{
    public function destroy(Question $question, QuestionMedia $media): JsonResponse
    {
        $path = $media->file_path;
        $media->delete();
        Storage::disk('public')->delete($path);

        return response()->json(['message' => 'File removed successfully.']);
    }
}

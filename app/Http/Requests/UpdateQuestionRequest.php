<?php

namespace App\Http\Requests;

use App\Models\Question;
use App\Models\QuestionMedia;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateQuestionRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $options = $this->input('options');

        if (! is_array($options)) {
            return;
        }

        if (array_key_exists('E', $options) && ($options['E'] === null || $options['E'] === '')) {
            unset($options['E']);
        }

        $correctAnswer = $this->input('correct_answer');

        if (is_string($correctAnswer)) {
            $answerLabel = strtoupper(trim($correctAnswer));

            if (in_array($answerLabel, ['A', 'B', 'C', 'D', 'E'], true)) {
                $correctAnswer = $options[$answerLabel] ?? null;
            }
        }

        $this->merge(['options' => $options, 'correct_answer' => $correctAnswer]);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        $options = $this->input('options');
        $optionValues = is_array($options) ? array_values($options) : [];
        /** @var Question $question */
        $question = $this->route('question');

        return [
            'competition_id' => [
                'required',
                'integer',
                'exists:competitions,id,is_active,1',
            ],
            'category_id' => [
                'required',
                'integer',
                'exists:categories,id,is_active,1',
            ],
            'question' => ['required', 'string', 'max:5000'],
            'question_number' => ['nullable', 'string', 'max:255'],
            'removed_media_ids' => ['sometimes', 'array'],
            'removed_media_ids.*' => [
                'required',
                'integer',
                'distinct',
                Rule::exists(QuestionMedia::class, 'id')->where('question_id', $question->id),
            ],
            'options' => ['required', 'array:A,B,C,D,E', 'min:4', 'max:5'],
            'options.*' => ['required', 'string', 'max:1000', 'distinct'],
            'options.A' => ['required'],
            'options.B' => ['required'],
            'options.C' => ['required'],
            'options.D' => ['required'],
            'correct_answer' => [
                'required',
                'string',
                'max:1000',
                Rule::in($optionValues),
            ],
            'solution' => ['nullable', 'string', 'max:10000'],
            'year' => ['required', 'integer', 'digits:4', 'min:1900', 'max:2100'],
            'difficulty' => [
                'required',
                Rule::in(['easy', 'medium', 'hard']),
            ],
            'status' => [
                'required',
                Rule::in(['draft', 'published', 'unpublished']),
            ],
            'images' => ['sometimes', 'array', 'max:10'],
            'images.*' => [
                'required',
                'file',
                'mimetypes:image/jpeg,image/png,image/svg+xml,image/webp',
                'max:5120',
            ],
            'pdfs' => ['sometimes', 'array', 'max:10'],
            'pdfs.*' => [
                'required',
                'file',
                'mimetypes:application/pdf',
                'max:10240',
            ],
        ];
    }
}

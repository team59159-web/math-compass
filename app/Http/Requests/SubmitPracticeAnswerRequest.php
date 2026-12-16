<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SubmitPracticeAnswerRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'question_id' => [
                'required',
                'integer',
                Rule::exists('questions', 'id')->where('status', 'published'),
            ],
            'selected_option' => [
                'required',
                'string',
                'size:1',
                Rule::exists('question_answers', 'label')->where(
                    'question_id',
                    $this->input('question_id'),
                ),
            ],
        ];
    }

    public function attributes(): array
    {
        return [
            'selected_option' => 'answer option',
        ];
    }
}

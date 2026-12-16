<?php

return [
    'providers' => [
        'gemini' => [
            'name' => 'Google Gemini',
            'key_url' => 'https://aistudio.google.com/app/apikey',
        ],
        'anthropic' => [
            'name' => 'Anthropic',
            'key_url' => 'https://console.anthropic.com/settings/keys',
        ],
        'qwen' => [
            'name' => 'Qwen',
            'key_url' => 'https://dashscope.console.aliyun.com/apiKey',
        ],
        'openrouter' => [
            'name' => 'OpenRouter',
            'key_url' => 'https://openrouter.ai/keys',
        ],
        'openai' => [
            'name' => 'ChatGPT (OpenAI)',
            'key_url' => 'https://platform.openai.com/api-keys',
        ],
    ],
];

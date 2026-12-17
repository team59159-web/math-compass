import type { Admin, Auth } from '@/types/auth';

declare module 'react' {
    interface InputHTMLAttributes<T> {
        passwordrules?: string;
    }
}

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            auth: Auth;
            admin: Admin | null;
            competitions: Array<{ id: number; name: string }>;
            categories: Array<{ id: number; name: string }>;
            questions?: Array<{
                question_type: 'text' | 'image';
                question_number: string | null;
                id: number;
                category_id: number;
                competition_id: number;
                question: string;
                category: string;
                competition: string;
                status: 'draft' | 'published' | 'unpublished';
                correct_answer: string;
                solution: string | null;
                year: number | null;
                difficulty: 'easy' | 'medium' | 'hard' | null;
                answers: Array<{
                    label: 'A' | 'B' | 'C' | 'D' | 'E';
                    answer_text: string;
                }>;
                media: Array<{
                    id: number;
                    kind: 'image' | 'pdf';
                    purpose: 'question' | 'solution' | null;
                    original_name: string;
                    url: string;
                }>;
            }>;
            questionCounts?: {
                all: number;
                published: number;
                draft: number;
                unpublished: number;
            };
            competitionCount?: number;
            categoryCount?: number;
            studentCount?: number;
            categoryCounts?: Array<{
                name: string;
                count: number;
            }>;
            recentQuestions?: Array<{
                id: number;
                question: string;
                category: string;
                status: 'draft' | 'published' | 'unpublished';
            }>;
            sidebarOpen: boolean;
            [key: string]: unknown;
        };
    }
}

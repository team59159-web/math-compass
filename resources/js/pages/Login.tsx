import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import { useState, type FormEvent } from 'react';

import {
    dashboard as adminDashboard,
    login as adminLogin,
} from '@/routes/admin';

function CompassLogo({ className = 'h-10 w-10' }: { className?: string }) {
    return (
        <svg
            aria-hidden="true"
            className={className}
            fill="none"
            viewBox="0 0 400 400"
            xmlns="http://www.w3.org/2000/svg"
        >
            <g
                stroke="#fff"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="7"
            >
                <path d="M187 181 L143 294" />
                <path d="M213 181 L257 294" />
                <circle cx="200" cy="105" r="28" />
                <circle cx="200" cy="151" r="15" />
            </g>
        </svg>
    );
}

export default function Login() {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setProcessing(true);
        setError('');

        try {
            await axios.post(adminLogin.url(), {
                email,
                password,
            });

            router.visit(adminDashboard.url());
        } catch (loginError) {
            if (
                axios.isAxiosError(loginError) &&
                loginError.response?.status === 422
            ) {
                setError('Invalid email or password.');
            } else {
                setError('Unable to sign in. Please try again.');
            }
        } finally {
            setProcessing(false);
        }
    };

    return (
        <main className="relative min-h-screen overflow-hidden bg-[#eef1ff] text-[#171d4a]">
            <Head title="Admin Login" />
            <div className="absolute top-0 left-0 h-44 w-44 rounded-br-full bg-[#a9b0ff]/55" />
            <div className="absolute bottom-0 left-0 h-52 w-52 rounded-tr-full bg-[#8e95f7]/55" />
            <div className="absolute top-0 right-0 h-64 w-64 rounded-bl-full bg-[#d8dcff]/45" />

            <div className="relative mx-auto flex min-h-screen w-full max-w-[1500px] items-center justify-center px-5 py-10 sm:px-8 lg:px-14">
                <div className="grid w-full items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
                    <section className="relative hidden min-h-[720px] flex-col justify-between px-5 lg:flex xl:px-10">
                        <div className="flex items-center gap-4">
                            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#1d2a78] shadow-[0_10px_30px_rgba(55,65,185,0.25)]">
                                <CompassLogo className="h-16 w-16" />
                            </div>
                            <div>
                                <h2 className="ui-heading tracking-tight text-[#17216b]">
                                    Maths Compass
                                </h2>
                                <p className="ui-subheading mt-1 tracking-[0.18em] text-[#3d4385]">
                                    Learn · Practice · Improve
                                </p>
                            </div>
                        </div>

                        <div className="max-w-xl">
                            <h1 className="text-5xl leading-tight font-bold tracking-tight text-[#17216b] xl:text-6xl">
                                Welcome{' '}
                                <span className="text-[#7747ff]">Back!</span>
                                <br />
                                <span className="text-4xl xl:text-[42px]">
                                    Admin Portal
                                </span>
                            </h1>
                            <p className="mt-6 max-w-lg text-lg leading-8 text-[#424b80]">
                                Manage questions, track performance and build a
                                better learning experience.
                            </p>

                            <div className="mt-10 flex items-center gap-5">
                                <span className="text-5xl font-bold text-[#7c55ff]">
                                    π
                                </span>
                                <span className="text-5xl font-bold text-[#5c68df]">
                                    ÷
                                </span>
                                <span className="text-5xl font-bold text-[#7c55ff]">
                                    +
                                </span>
                                <span className="text-5xl font-bold text-[#5c68df]">
                                    √
                                </span>
                            </div>

                            <svg
                                aria-hidden="true"
                                className="mt-4 h-[280px] w-full max-w-[560px]"
                                fill="none"
                                viewBox="0 0 620 300"
                                xmlns="http://www.w3.org/2000/svg"
                            >
                                <ellipse
                                    cx="310"
                                    cy="272"
                                    rx="245"
                                    fill="#c8cdf8"
                                    opacity=".55"
                                />
                                <path
                                    d="M98 214h270l-35 58H122l-24-58Z"
                                    fill="#3f3b9f"
                                />
                                <path
                                    d="M118 155h270l-34 58H95l23-58Z"
                                    fill="#6750e8"
                                />
                                <path
                                    d="M143 96h270l-35 58H119l24-58Z"
                                    fill="#5447d7"
                                />
                                <path
                                    d="M151 106h254"
                                    stroke="#dddfff"
                                    strokeWidth="8"
                                />
                                <path
                                    d="M128 165h254"
                                    stroke="#dddfff"
                                    strokeWidth="8"
                                />
                                <path
                                    d="M105 224h254"
                                    stroke="#dddfff"
                                    strokeWidth="8"
                                />
                                <path
                                    d="M270 95 201 69l69-26 69 26-69 26Z"
                                    fill="#192064"
                                />
                                <path
                                    d="M270 95v52"
                                    stroke="#192064"
                                    strokeWidth="8"
                                />
                                <path
                                    d="M212 70v29"
                                    stroke="#192064"
                                    strokeWidth="7"
                                />
                                <path
                                    d="M328 70v29"
                                    stroke="#192064"
                                    strokeWidth="7"
                                />
                                <path
                                    d="M319 80 352 141"
                                    stroke="#ffad32"
                                    strokeWidth="7"
                                />
                                <rect
                                    x="397"
                                    y="137"
                                    width="132"
                                    height="126"
                                    rx="18"
                                    fill="#6f62e8"
                                    transform="rotate(7 397 137)"
                                />
                                <rect
                                    x="412"
                                    y="152"
                                    width="102"
                                    height="34"
                                    rx="7"
                                    fill="#b8c9ff"
                                    transform="rotate(7 412 152)"
                                />
                                {[
                                    [416, 205],
                                    [454, 209],
                                    [492, 214],
                                    [412, 231],
                                    [450, 235],
                                    [488, 240],
                                ].map(([x, y]) => (
                                    <rect
                                        key={`${x}-${y}`}
                                        x={x}
                                        y={y}
                                        width="25"
                                        height="18"
                                        rx="4"
                                        fill="#283071"
                                        transform="rotate(7 416 205)"
                                    />
                                ))}
                            </svg>
                        </div>
                    </section>

                    <section className="ui-card-padding relative mx-auto w-full max-w-[470px] rounded-[28px] border border-white/70 bg-white/90 shadow-[0_24px_70px_rgba(69,73,140,0.18)] backdrop-blur-sm">
                        <div className="mb-8 text-center">
                            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-[#4d61e8] to-[#8a35ed] shadow-[0_12px_28px_rgba(92,74,226,0.32)]">
                                <CompassLogo className="h-16 w-16" />
                            </div>
                            <h2 className="ui-heading tracking-tight text-[#17216b]">
                                Maths Compass
                            </h2>
                            <p className="ui-subheading mt-2 text-[#596392]">
                                Sign in to access your dashboard
                            </p>
                        </div>

                        <form
                            className="ui-content-stack"
                            onSubmit={handleLogin}
                        >
                            <div className="relative">
                                <svg
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-[#6d75b5]"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"
                                    />
                                </svg>
                                <input
                                    autoComplete="email"
                                    className="h-14 w-full rounded-xl border border-[#d9ddf2] bg-white pr-4 pl-12 text-sm text-[#1f285e] transition outline-none placeholder:text-[#8d93b5] focus:border-[#7062ed] focus:ring-4 focus:ring-[#7062ed]/10"
                                    id="email"
                                    onChange={(event) =>
                                        setEmail(event.target.value)
                                    }
                                    placeholder="Email Address"
                                    required
                                    type="email"
                                    value={email}
                                />
                            </div>

                            <div className="relative">
                                <svg
                                    aria-hidden="true"
                                    className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-[#6d75b5]"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M16.5 10.5V6.75a4.5 4.5 0 0 0-9 0v3.75m-.75 0h10.5a2.25 2.25 0 0 1 2.25 2.25v6a2.25 2.25 0 0 1-2.25 2.25H6.75a2.25 2.25 0 0 1-2.25-2.25v-6a2.25 2.25 0 0 1 2.25-2.25Zm5.25 4.5v2.25"
                                    />
                                </svg>
                                <input
                                    autoComplete="current-password"
                                    className="h-14 w-full rounded-xl border border-[#d9ddf2] bg-white pr-12 pl-12 text-sm text-[#1f285e] transition outline-none placeholder:text-[#8d93b5] focus:border-[#7062ed] focus:ring-4 focus:ring-[#7062ed]/10"
                                    id="password"
                                    placeholder="Password"
                                    required
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(event) =>
                                        setPassword(event.target.value)
                                    }
                                />
                                <button
                                    aria-label={
                                        showPassword
                                            ? 'Hide password'
                                            : 'Show password'
                                    }
                                    className="absolute top-1/2 right-4 -translate-y-1/2 text-[#6d75b5] transition hover:text-[#4d61e8]"
                                    onClick={() =>
                                        setShowPassword((visible) => !visible)
                                    }
                                    type="button"
                                >
                                    <svg
                                        aria-hidden="true"
                                        className="h-5 w-5"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        stroke="currentColor"
                                        strokeWidth="1.8"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M2.25 12s3.75-6.75 9.75-6.75S21.75 12 21.75 12s-3.75 6.75-9.75 6.75S2.25 12 2.25 12Z"
                                        />
                                        <circle cx="12" cy="12" r="3" />
                                    </svg>
                                </button>
                            </div>

                            <label className="flex items-center gap-2 text-sm text-[#2d3566]">
                                <input
                                    className="h-4 w-4 rounded border-[#c8cdea] accent-[#6d50e8]"
                                    type="checkbox"
                                />
                                Remember Me
                            </label>

                            {error && (
                                <p
                                    aria-live="polite"
                                    className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"
                                >
                                    {error}
                                </p>
                            )}

                            <button
                                className="ui-button flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-gradient-to-r from-[#4d61e8] to-[#8a35ed] text-white shadow-[0_12px_30px_rgba(92,74,226,0.28)] transition hover:-translate-y-0.5 hover:shadow-[0_16px_34px_rgba(92,74,226,0.34)] focus:ring-4 focus:ring-[#7062ed]/25 focus:outline-none active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                                disabled={processing}
                                type="submit"
                            >
                                <svg
                                    aria-hidden="true"
                                    className="h-5 w-5"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M5 12h14m-5-5 5 5-5 5"
                                    />
                                </svg>
                                {processing ? 'Signing in...' : 'Sign In'}
                            </button>
                        </form>

                        <p className="mt-7 text-center text-xs text-[#6f77a1]">
                            Secure Access · Maths Compass
                        </p>
                    </section>
                </div>
            </div>
        </main>
    );
}

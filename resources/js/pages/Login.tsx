import { Head, router } from '@inertiajs/react';
import axios from 'axios';
import { useState, type FormEvent } from 'react';

import CompassLogo from '@/pages/StudentFrontend/CompassLogo';
import {
    dashboard as adminDashboard,
    login as adminLogin,
} from '@/routes/admin';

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
        <main className="admin-login-page relative min-h-screen overflow-hidden bg-[#FAF6EF] text-[#211B2D]">
            <Head title="Admin Login" />
            <div className="absolute top-0 left-0 h-44 w-44 rounded-br-full bg-[#E3D7E4]/55" />
            <div className="absolute bottom-0 left-0 h-52 w-52 rounded-tr-full bg-[#D8C8D9]/55" />
            <div className="absolute top-0 right-0 h-64 w-64 rounded-bl-full bg-[#EFE7F0]/45" />

            <div className="relative mx-auto flex min-h-screen w-full max-w-[1500px] items-center justify-center px-5 py-10 sm:px-8 lg:px-14">
                <div className="grid w-full items-center gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
                    <section className="relative hidden min-h-[720px] flex-col justify-between px-5 lg:flex xl:px-10">
                        <div className="flex items-center gap-4">
                            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-[#713D78] bg-[#FAF6EF] text-[#713D78]">
                                <CompassLogo className="h-[60px] w-[60px]" />
                            </div>
                            <div>
                                <h2 className="ui-heading tracking-tight text-[#211B2D]">
                                    Maths Compass
                                </h2>
                                <p className="ui-subheading mt-1 tracking-[0.18em] text-[#625964]">
                                    Learn · Practice · Improve
                                </p>
                            </div>
                        </div>

                        <div className="max-w-xl">
                            <h1 className="text-5xl leading-tight font-bold tracking-tight text-[#211B2D] xl:text-6xl">
                                Welcome{' '}
                                <span className="text-[#713D78]">Back!</span>
                                <br />
                                <span className="text-4xl xl:text-[42px]">
                                    Admin Portal
                                </span>
                            </h1>
                            <p className="mt-6 max-w-lg text-lg leading-8 text-[#625964]">
                                Manage questions, track performance and build a
                                better learning experience.
                            </p>

                            <div className="mt-10 flex items-center gap-5">
                                <span className="text-5xl font-bold text-[#713D78]">
                                    π
                                </span>
                                <span className="text-5xl font-bold text-[#4B354F]">
                                    ÷
                                </span>
                                <span className="text-5xl font-bold text-[#713D78]">
                                    +
                                </span>
                                <span className="text-5xl font-bold text-[#4B354F]">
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
                                    fill="#E3D7E4"
                                    opacity=".55"
                                />
                                <path
                                    d="M98 214h270l-35 58H122l-24-58Z"
                                    fill="#4B354F"
                                />
                                <path
                                    d="M118 155h270l-34 58H95l23-58Z"
                                    fill="#95649B"
                                />
                                <path
                                    d="M143 96h270l-35 58H119l24-58Z"
                                    fill="#713D78"
                                />
                                <path
                                    d="M151 106h254"
                                    stroke="#EFE7F0"
                                    strokeWidth="8"
                                />
                                <path
                                    d="M128 165h254"
                                    stroke="#EFE7F0"
                                    strokeWidth="8"
                                />
                                <path
                                    d="M105 224h254"
                                    stroke="#EFE7F0"
                                    strokeWidth="8"
                                />
                                <path
                                    d="M270 95 201 69l69-26 69 26-69 26Z"
                                    fill="#4B354F"
                                />
                                <path
                                    d="M270 95v52"
                                    stroke="#4B354F"
                                    strokeWidth="8"
                                />
                                <path
                                    d="M212 70v29"
                                    stroke="#4B354F"
                                    strokeWidth="7"
                                />
                                <path
                                    d="M328 70v29"
                                    stroke="#4B354F"
                                    strokeWidth="7"
                                />
                                <path
                                    d="M319 80 352 141"
                                    stroke="#B88A4A"
                                    strokeWidth="7"
                                />
                                <rect
                                    x="397"
                                    y="137"
                                    width="132"
                                    height="126"
                                    rx="18"
                                    fill="#95649B"
                                    transform="rotate(7 397 137)"
                                />
                                <rect
                                    x="412"
                                    y="152"
                                    width="102"
                                    height="34"
                                    rx="7"
                                    fill="#E3D7E4"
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
                                        fill="#4B354F"
                                        transform="rotate(7 416 205)"
                                    />
                                ))}
                            </svg>
                        </div>
                    </section>

                    <section className="ui-card-padding relative mx-auto w-full max-w-[470px] rounded-xl border border-[#E3D7E4] bg-[#FFFCF7] shadow-[0_12px_40px_rgba(75,53,79,0.06)]">
                        <div className="mb-8 text-center">
                            <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full border border-[#713D78] bg-[#FAF6EF] text-[#713D78]">
                                <CompassLogo className="h-[60px] w-[60px]" />
                            </div>
                            <h2 className="ui-heading tracking-tight text-[#211B2D]">
                                Maths Compass
                            </h2>
                            <p className="ui-subheading mt-2 text-[#625964]">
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
                                    className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-[#807383]"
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
                                    className="h-14 w-full rounded-xl border border-[#E3D7E4] bg-[#FFFCF7] pr-4 pl-12 text-sm text-[#211B2D] transition outline-none placeholder:text-[#807383] focus:border-[#713D78] focus:ring-4 focus:ring-[#713D78]/10"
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
                                    className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-[#807383]"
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
                                    className="h-14 w-full rounded-xl border border-[#E3D7E4] bg-[#FFFCF7] pr-12 pl-12 text-sm text-[#211B2D] transition outline-none placeholder:text-[#807383] focus:border-[#713D78] focus:ring-4 focus:ring-[#713D78]/10"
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
                                    className="absolute top-1/2 right-4 -translate-y-1/2 text-[#807383] transition hover:text-[#713D78]"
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

                            <label className="flex items-center gap-2 text-sm text-[#625964]">
                                <input
                                    className="h-4 w-4 rounded border-[#E3D7E4] accent-[#713D78]"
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
                                className="ui-button flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-[#713D78] text-white transition hover:bg-[#5F3265] focus:ring-4 focus:ring-[#713D78]/25 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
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

                        <p className="mt-7 text-center text-xs text-[#625964]">
                            Secure Access · Maths Compass
                        </p>
                    </section>
                </div>
            </div>
        </main>
    );
}

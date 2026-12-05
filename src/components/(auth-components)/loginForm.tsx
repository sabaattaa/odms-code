
import CredentialsLogin, { AzureLoginButton } from "./auth-buttons";

export default function LoginForm() {
    return (
        <main className="relative min-h-screen overflow-hidden bg-[#FCFAFF] text-slate-800 lg:h-screen lg:min-h-[600px]">

            {/* Background decoration */}
            <div className="pointer-events-none absolute -left-32 -top-32 h-80 w-80 rounded-full bg-purple-200/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-pink-200/30 blur-3xl" />

            <div className="relative mx-auto grid min-h-screen max-w-[1600px] lg:h-full lg:min-h-0 lg:grid-cols-[1.1fr_0.9fr]">

                {/* Left branding section */}
                <section className="relative hidden flex-col justify-between overflow-hidden px-12 py-10 lg:flex xl:px-20">

                    <div>
                        <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-purple-700 to-pink-500 text-xl font-bold text-white shadow-lg shadow-purple-200">
                                S
                            </div>

                            <div>
                                <h1 className="text-2xl font-bold tracking-tight text-purple-950">
                                    Stylo
                                </h1>
                                <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-purple-500">
                                    Management System
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="relative z-10 max-w-xl">
                        <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-purple-100 bg-white/70 px-4 py-2 text-xs font-semibold text-purple-700 shadow-sm">
                            <span className="h-2 w-2 rounded-full bg-pink-500" />
                            Enterprise Management Platform
                        </div>

                        <h2 className="text-4xl font-bold leading-[1.2] tracking-tight text-purple-950 xl:text-5xl">
                            Smarter Operations.
                            <br />
                            <span className="bg-gradient-to-r from-purple-700 to-pink-500 bg-clip-text text-transparent">
                                Better Business.
                            </span>
                        </h2>

                        <p className="mt-6 max-w-md text-sm leading-7 text-slate-500">
                            Manage your business operations, orders and workflows
                            through one intelligent and unified management platform.
                        </p>

                        {/* Abstract dashboard visual */}
                        <div className="relative mt-9 max-w-md rounded-2xl border border-purple-100 bg-white/80 p-5 shadow-xl shadow-purple-100/60 backdrop-blur-sm">

                            <div className="flex items-center justify-between">
                                <div>
                                    <p className="text-xs font-medium text-slate-400">
                                        Business overview
                                    </p>
                                    <p className="mt-1 text-lg font-bold text-purple-950">
                                        Management Dashboard
                                    </p>
                                </div>

                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                                    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.8">
                                        <rect x="3" y="3" width="7" height="7" rx="1.5" />
                                        <rect x="14" y="3" width="7" height="7" rx="1.5" />
                                        <rect x="3" y="14" width="7" height="7" rx="1.5" />
                                        <rect x="14" y="14" width="7" height="7" rx="1.5" />
                                    </svg>
                                </div>
                            </div>

                            <div className="mt-6 grid grid-cols-3 gap-3">
                                {[
                                    { label: "Orders", value: "Manage" },
                                    { label: "Customers", value: "Organize" },
                                    { label: "Operations", value: "Control" },
                                ].map((item) => (
                                    <div key={item.label} className="rounded-xl bg-purple-50/70 p-3">
                                        <p className="text-[10px] text-slate-400">{item.label}</p>
                                        <p className="mt-1 text-xs font-bold text-purple-900">
                                            {item.value}
                                        </p>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-4 flex items-center gap-2">
                                <div className="h-1.5 flex-1 rounded-full bg-purple-100">
                                    <div className="h-1.5 w-3/4 rounded-full bg-gradient-to-r from-purple-600 to-pink-500" />
                                </div>
                                <span className="text-[10px] text-slate-400">
                                    Unified workspace
                                </span>
                            </div>
                        </div>
                    </div>


                </section>

                {/* Right login section */}
                <section className="flex min-h-screen items-center justify-center px-5 py-8 lg:min-h-0 lg:px-10">

                    <div className="w-full max-w-[410px]">

                        {/* Mobile branding */}
                        <div className="mb-8 flex items-center justify-center gap-2 lg:hidden">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-700 to-pink-500 font-bold text-white">
                                S
                            </div>
                            <span className="text-2xl font-bold text-purple-950">
                                Stylo
                            </span>
                        </div>

                        <div className="rounded-2xl border border-purple-100/80 bg-white p-6 shadow-[0_20px_60px_-25px_rgba(88,28,135,0.20)] sm:p-8">

                            <div className="mb-7">
                                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
                                    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.8">
                                        <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />
                                        <path d="M4 21a8 8 0 0 1 16 0" />
                                    </svg>
                                </div>

                                <h2 className="text-2xl font-bold tracking-tight text-purple-950">
                                    Welcome back
                                </h2>

                                <p className="mt-2 text-sm leading-6 text-slate-500">
                                    Sign in to access your Stylo workspace.
                                </p>
                            </div>

                            <CredentialsLogin />

                            <div className="my-6 flex items-center gap-3">
                                <div className="h-px flex-1 bg-slate-200" />
                                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                                    Or continue with
                                </span>
                                <div className="h-px flex-1 bg-slate-200" />
                            </div>

                            <AzureLoginButton />

                        </div>


                    </div>
                </section>

            </div>
        </main>
    );
}







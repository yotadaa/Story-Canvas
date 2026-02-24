import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, KeyRound } from 'lucide-react';
import CustomInput from '../ui/CustomInput';
import { API_BASE_URL } from '../../api/axiosConfig';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleLogin = async (event) => {
        event.preventDefault();
        setError('');
        setLoading(true);

        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                credentials: 'include',
                body: new URLSearchParams({ username: email, password }).toString(),
            });

            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.detail || 'Login failed');
            }

            const data = await response.json();
            localStorage.setItem('token', data.access_token);
            navigate('/');
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-white to-slate-50 flex items-center justify-center p-6 relative overflow-hidden">
            <div className="absolute inset-0 opacity-50 blur-3xl bg-gradient-to-br from-blue-300 via-indigo-200 to-emerald-200" />
            <motion.div
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="relative z-10 w-full max-w-md bg-white/80 backdrop-blur-xl border border-white/70 rounded-3xl shadow-[0_20px_45px_-20px_rgba(15,23,42,0.55)] p-8"
            >
                <div className="text-center mb-8">
                    <p className="text-sm uppercase tracking-[0.3em] text-gray-400">Writer&apos;s Circle</p>
                    <h1 className="text-3xl font-semibold text-gray-900 mt-3">Welcome back</h1>
                    <p className="text-sm text-gray-500 mt-1">Log in to access your stories</p>
                </div>

                {error && (
                    <div className="mb-4 px-4 py-3 bg-red-50 text-red-700 rounded-2xl border border-red-100 text-sm">
                        {error}
                    </div>
                )}

                <form onSubmit={handleLogin} className="space-y-5">
                    <label className="text-xs uppercase tracking-wide text-gray-500 flex flex-col gap-2">
                        Email
                        <div className="relative">
                            <Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <CustomInput
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                required
                                className="w-full bg-white border border-gray-200 rounded-2xl py-3 pl-11 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-transparent text-sm"
                                placeholder="you@email.com"
                            />
                        </div>
                    </label>

                    <label className="text-xs uppercase tracking-wide text-gray-500 flex flex-col gap-2">
                        Password
                        <div className="relative">
                            <KeyRound size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <CustomInput
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                                minLength={6}
                                className="w-full bg-white border border-gray-200 rounded-2xl py-3 pl-11 pr-4 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-transparent text-sm"
                                placeholder="••••••••"
                            />
                        </div>
                    </label>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-slate-900 text-white font-semibold py-3 rounded-2xl shadow-[0_10px_30px_-15px_rgba(15,23,42,0.7)] transition hover:-translate-y-0.5 disabled:opacity-60"
                    >
                        {loading ? 'Signing in...' : 'Continue'}
                    </button>
                </form>

                <p className="text-center text-sm text-gray-500 mt-6">
                    Need an account?{' '}
                    <Link to="/register" className="text-blue-600 font-semibold hover:underline">
                        Sign up
                    </Link>
                </p>
            </motion.div>
        </div>
    );
};

export default Login;

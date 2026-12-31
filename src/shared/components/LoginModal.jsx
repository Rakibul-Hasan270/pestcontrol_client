/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect, useRef, useState } from "react";
import useAuth from "@/features/auth/hooks/useAuth.jsx";
import toast from "react-hot-toast";
import { jwtDecode } from "jwt-decode";
import useScrollLock from "@/shared/hooks/useScrollLock.jsx";
import Swal from "sweetalert2";
import LoadingSpinner from "@/shared/components/LoadingSpinner.jsx";
import {
    FaArrowRight,
    FaEnvelope,
    FaEye,
    FaEyeSlash,
    FaFacebookF,
    FaGithub,
    FaGoogle,
    FaLock,
    FaUser,
    FaWhatsapp,
} from "react-icons/fa";

const LoginModal = ({ open, onClose }) => {
    useScrollLock(open, () => onClose(false));
    const [loading, setLoading] = useState(false);
    const [authBusy, setAuthBusy] = useState(false);
    const [verifyingOtp, setVerifyingOtp] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const [authMode, setAuthMode] = useState("choose");
    const [emailMode, setEmailMode] = useState("login");
    const [authName, setAuthName] = useState("");
    const [authEmail, setAuthEmail] = useState("");
    const [authPassword, setAuthPassword] = useState("");
    const [authConfirmPassword, setAuthConfirmPassword] = useState("");
    const [showAuthPassword, setShowAuthPassword] = useState(false);
    const [phoneNumber, setPhoneNumber] = useState("");
    const [fullPhoneNumber, setFullPhoneNumber] = useState("");
    const [otp, setOtp] = useState(['', '', '', '']);
    const [timer, setTimer] = useState(15);
    const [resendDisabled, setResendDisabled] = useState(true);
    const [validationError, setValidationError] = useState("");
    const [openCountryModal, setOpenCountryModal] = useState(false);
    const [countrySearch, setCountrySearch] = useState("");
    const [country, setCountry] = useState({ name: 'United Arab Emirates', code: '+971', iso: 'ae' });

    const inputRefs = useRef([]);
    const {
        setUser,
        signInWithProvider,
        signInWithEmail,
        registerWithEmail,
        resetEmailPassword,
    } = useAuth();

    const countryValidationRules = {
        bd: { minLength: 10, maxLength: 10, pattern: /^1[3-9]\d{8}$/, message: "Bangladesh: 10 digits starting with 13-19" },
        ae: { minLength: 9, maxLength: 9, pattern: /^[5-9]\d{8}$/, message: "UAE: 9 digits starting with 5-9" },
        in: { minLength: 10, maxLength: 10, pattern: /^[6-9]\d{9}$/, message: "India: 10 digits starting with 6-9" },
        pk: { minLength: 10, maxLength: 10, pattern: /^3\d{9}$/, message: "Pakistan: 10 digits starting with 3" },
        us: { minLength: 10, maxLength: 10, pattern: /^\d{10}$/, message: "US: 10 digits" },
        gb: { minLength: 10, maxLength: 10, pattern: /^7\d{9}$/, message: "UK: 10 digits starting with 7" },
        default: { minLength: 6, maxLength: 15, pattern: /^\d+$/, message: "Please enter a valid phone number" }
    };

    useEffect(() => {
        if (!open) {
            setPhoneNumber(""); setFullPhoneNumber(""); setOtp(['', '', '', '']);
            setOtpSent(false); setValidationError("");
            setAuthMode("choose"); setEmailMode("login");
            setAuthName(""); setAuthEmail(""); setAuthPassword("");
            setAuthConfirmPassword("");
            setShowAuthPassword(false);
            setOpenCountryModal(false); setCountrySearch("");
            setCountry({ name: 'United Arab Emirates', code: '+971', iso: 'ae' });
        }
    }, [open]);

    useEffect(() => {
        if (timer > 0 && otpSent) {
            const interval = setInterval(() => {
                setTimer(prev => { if (prev <= 1) { setResendDisabled(false); return 0; } return prev - 1; });
            }, 1000);
            return () => clearInterval(interval);
        }
    }, [timer, otpSent]);

    useEffect(() => {
        if (otp.join('').length === 4 && otp.every(d => d !== '')) handleVerifyOtp();
    }, [otp]);

    const validatePhone = () => {
        if (!phoneNumber.trim()) { setValidationError("Please enter phone number"); return false; }
        let d = phoneNumber.replace(/\D/g, '');
        if (['bd', 'pk', 'in', 'lk', 'np'].includes(country?.iso)) d = d.replace(/^0+/, '');
        const rules = countryValidationRules[country?.iso] || countryValidationRules.default;
        if (d.length < rules.minLength || d.length > rules.maxLength || (rules.pattern && !rules.pattern.test(d))) {
            setValidationError(rules.message); return false;
        }
        return true;
    };

    const buildFullPhone = () => {
        let n = phoneNumber.replace(/\D/g, '');
        if (['bd', 'pk', 'in', 'lk', 'np'].includes(country?.iso)) n = n.replace(/^0+/, '');
        return country.code + n;
    };

    const getAuthErrorMessage = (error) => {
        const messages = {
            "auth/popup-closed-by-user": "The sign-in window was closed before completing login.",
            "auth/popup-blocked": "Your browser blocked the sign-in window. Allow popups and try again.",
            "auth/account-exists-with-different-credential": "This email is already linked to another sign-in method. Sign in with that method, then link this provider from your profile.",
            "auth/invalid-credential": "The email or password is incorrect.",
            "auth/weak-password": "Choose a password with at least 8 characters.",
            "auth/email-already-in-use": "This email already has an account. Sign in instead.",
            "auth/too-many-requests": "Too many attempts. Please wait and try again.",
        };
        return error?.response?.data?.message || messages[error?.code] ||
            error?.message || "Authentication failed. Please try again.";
    };

    const showProviderSignInError = async (error, providerName) => {
        if (error?.code === "auth/account-exists-with-different-credential") {
            const providerLabel = `${providerName[0].toUpperCase()}${providerName.slice(1)}`;
            const existingProviderLabels = {
                "facebook.com": "Facebook",
                "github.com": "GitHub",
                "google.com": "Google",
                password: "Email and password",
                phone: "Phone",
            };
            const existingProviders = error.existingProviderIds
                ?.map((providerId) => existingProviderLabels[providerId] || providerId)
                .join(", ") || (error.providerLookupErrorCode
                ? "Could not be retrieved"
                : "Not disclosed by Firebase");
            const email = error.accountConflictEmail || error.customData?.email || "Not available";

            await Swal.fire({
                icon: "warning",
                title: "This email already has an account",
                text: `Email: ${email}. Existing sign-in method(s): ${existingProviders}. Sign in with an existing method, then go to Profile → Link sign-in methods and link ${providerLabel}.`,
                confirmButtonText: "Got it",
                confirmButtonColor: "#01788E",
                customClass: {
                    container: "auth-conflict-swal-container",
                },
            });
            return;
        }

        toast.error(getAuthErrorMessage(error));
    };

    const handleProviderSignIn = async (providerName) => {
        setAuthBusy(true);
        try {
            await signInWithProvider(providerName);
            toast.success("Signed in successfully.");
            onClose();
        } catch (error) {
            await showProviderSignInError(error, providerName);
        } finally {
            setAuthBusy(false);
        }
    };

    const handleEmailSubmit = async (event) => {
        event.preventDefault();
        if (emailMode === "register" && authPassword !== authConfirmPassword) {
            toast.error("Passwords do not match.");
            return;
        }
        setAuthBusy(true);
        try {
            if (emailMode === "register") {
                await registerWithEmail(authEmail.trim(), authPassword, authName);
                setEmailMode("login");
                setAuthPassword("");
                setAuthConfirmPassword("");
                toast.success("Check your email to verify your account, then sign in.");
            } else {
                await signInWithEmail(authEmail.trim(), authPassword);
                toast.success("Signed in successfully.");
                onClose();
            }
        } catch (error) {
            toast.error(getAuthErrorMessage(error));
        } finally {
            setAuthBusy(false);
        }
    };

    const handlePasswordReset = async () => {
        if (!authEmail.trim()) {
            toast.error("Enter your email address first.");
            return;
        }
        setAuthBusy(true);
        try {
            await resetEmailPassword(authEmail.trim());
            toast.success("Password reset instructions were sent to your email.");
        } catch (error) {
            toast.error(getAuthErrorMessage(error));
        } finally {
            setAuthBusy(false);
        }
    };

    // UAE: send OTP via both WhatsApp AND SMS simultaneously
    // Other countries: send via WhatsApp only
    // const handleContinue = async () => {
    //     if (!validatePhone()) return;
    //     setLoading(true);
    //     const fullPhone = buildFullPhone();
    //     setFullPhoneNumber(fullPhone);

    //     try {
    //         if (isUAE) {
    //             // Fire both requests in parallel
    //             const [whatsappRes, smsRes] = await Promise.all([
    //                 fetch(`${import.meta.env.VITE_BACKEND_API_URL}/auth/send-otp`, {
    //                     method: 'POST',
    //                     headers: { 'Content-Type': 'application/json' },
    //                     body: JSON.stringify({ phone: fullPhone, countryCode: country?.iso, countryName: country?.name, via: 'whatsapp' })
    //                 }),
    //                 fetch(`${import.meta.env.VITE_BACKEND_API_URL}/auth/send-otp-by-sms`, {
    //                     method: 'POST',
    //                     headers: { 'Content-Type': 'application/json' },
    //                     body: JSON.stringify({ phone: fullPhone, countryCode: country?.iso, countryName: country?.name, via: 'sms' })
    //                 })
    //             ]);

    //             const [whatsappData, smsData] = await Promise.all([
    //                 whatsappRes.json(),
    //                 smsRes.json()
    //             ]);

    //             // If at least one succeeds, proceed
    //             const anySuccess = whatsappData?.success !== false || smsData?.success !== false;
    //             if (!anySuccess) {
    //                 toast.error('Something is wrong. Try again later.');
    //             } else {
    //                 setOtpSent(true); setTimer(15); setResendDisabled(true);
    //                 setTimeout(() => inputRefs.current[0]?.focus(), 100);
    //             }
    //         } else {
    //             // Non-UAE: WhatsApp only
    //             const res = await fetch(`${import.meta.env.VITE_BACKEND_API_URL}/auth/send-otp`, {
    //                 method: 'POST',
    //                 headers: { 'Content-Type': 'application/json' },
    //                 body: JSON.stringify({ phone: fullPhone, countryCode: country?.iso, countryName: country?.name, via: 'whatsapp' })
    //             });
    //             const data = await res.json();

    //             if (data?.success === false) {
    //                 toast.error('Something is wrong. Try again later.');
    //             } else {
    //                 setOtpSent(true); setTimer(15); setResendDisabled(true);
    //                 setTimeout(() => inputRefs.current[0]?.focus(), 100);
    //             }
    //         }
    //     } catch {
    //         toast.error('Network error. Please check your connection.');
    //     } finally {
    //         setLoading(false);
    //     }
    // };

    const handleVerifyOtp = async () => {
        const otpString = otp.join('');
        if (otpString.length !== 4) return;
        setVerifyingOtp(true);
        try {
            const res = await fetch(`${import.meta.env.VITE_BACKEND_API_URL}/auth/verify-otp`, {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone: fullPhoneNumber, otp: otpString })
            });
            const data = await res.json();
            if (data?.Data?.success === true) {
                const token = data?.Data?.token;
                if (token) {
                    localStorage.setItem('access-token', token);
                     toast.success(`Welcome!`);
                    onClose();
                    setUser(jwtDecode(token));
                }
            } else {
                localStorage.removeItem("access-token"); setUser(null);
                setOtp(['', '', '', '']); inputRefs.current[0]?.focus();
                toast.error(data?.Data?.message || data?.message || 'Invalid OTP. Please try again.');
            }
        } catch { toast.error('Verification failed. Please try again.'); }
        finally { setVerifyingOtp(false); }
    };

    // UAE resend: both channels again simultaneously
    // Other: WhatsApp only
    // const handleResendOtp = async () => {
    //     if (resendDisabled) return;
    //     setResendDisabled(true); setTimer(15); setOtp(['', '', '', '']);

    //     try {
    //         if (isUAE) {
    //             await Promise.all([
    //                 fetch(`${import.meta.env.VITE_BACKEND_API_URL}/auth/resend-otp`, {
    //                     method: 'POST', headers: { 'Content-Type': 'application/json' },
    //                     body: JSON.stringify({ phone: fullPhoneNumber, via: 'whatsapp' })
    //                 }),
    //                 fetch(`${import.meta.env.VITE_BACKEND_API_URL}/auth/resend-otp-by-sms`, {
    //                     method: 'POST', headers: { 'Content-Type': 'application/json' },
    //                     body: JSON.stringify({ phone: fullPhoneNumber, via: 'sms' })
    //                 })
    //             ]);
    //             inputRefs.current[0]?.focus();
    //         } else {
    //             const res = await fetch(`${import.meta.env.VITE_BACKEND_API_URL}/auth/resend-otp`, {
    //                 method: 'POST', headers: { 'Content-Type': 'application/json' },
    //                 body: JSON.stringify({ phone: fullPhoneNumber, via: 'whatsapp' })
    //             });
    //             const data = await res.json();
    //             if (data?.success === false) {
    //                 toast.error(data?.message || 'Failed to resend OTP');
    //                 setResendDisabled(false);
    //             } else {
    //                 inputRefs.current[0]?.focus();
    //             }
    //         }
    //     } catch {
    //         toast.error('Failed to resend OTP');
    //         setResendDisabled(false);
    //     }
    // };

const handleContinue = async () => {
    if (!validatePhone()) return;
    setLoading(true);
    const fullPhone = buildFullPhone();
    setFullPhoneNumber(fullPhone);

    try {
        const res = await fetch(`${import.meta.env.VITE_BACKEND_API_URL}/auth/send-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: fullPhone }),
        });
        const data = await res.json();
        if (!res.ok || data?.success === false) {
            throw new Error(data?.message || 'Could not send OTP');
        }
        setOtpSent(true);
        setTimer(15);
        setResendDisabled(true);
        setTimeout(() => inputRefs.current[0]?.focus(), 100);
    } catch (err) {
        toast.error(err?.message || 'Network error. Please try again.');
    } finally {
        setLoading(false);
    }
};

const handleResendOtp = async () => {
    if (resendDisabled) return;
    setResendDisabled(true); setTimer(15); setOtp(['', '', '', '']);

    try {
        const res = await fetch(`${import.meta.env.VITE_BACKEND_API_URL}/auth/resend-otp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ phone: fullPhoneNumber }),
        });
        const data = await res.json();
        if (!res.ok || data?.success === false) {
            throw new Error(data?.message || 'Failed to resend OTP');
        }
        inputRefs.current[0]?.focus();
    } catch (err) {
        toast.error(err?.message || 'Failed to resend OTP');
        setResendDisabled(false);
    }
};

    const handleOtpChange = (index, value) => {
        if (isNaN(value)) return;
        const newOtp = [...otp];
        newOtp[index] = value.slice(-1);
        setOtp(newOtp);
        if (value && index < 3) inputRefs.current[index + 1]?.focus();
    };

    const handleOtpKeyDown = (index, e) => {
        if (e.key === 'Backspace') {
            e.preventDefault();
            const newOtp = [...otp];
            if (newOtp[index]) { newOtp[index] = ''; setOtp(newOtp); }
            else if (index > 0) { inputRefs.current[index - 1].focus(); newOtp[index - 1] = ''; setOtp(newOtp); }
        } else if (e.key === 'ArrowLeft' && index > 0) inputRefs.current[index - 1].focus();
        else if (e.key === 'ArrowRight' && index < 3) inputRefs.current[index + 1].focus();
    };

    const handlePaste = (e) => {
        e.preventDefault();
        const digits = e.clipboardData.getData('text').replace(/\D/g, '').split('').slice(0, 4);
        const newOtp = ['', '', '', ''];
        digits.forEach((d, i) => { newOtp[i] = d; });
        setOtp(newOtp);
        inputRefs.current[Math.min(digits.length - 1, 3)]?.focus();
    };

    const handleCountrySelect = (c) => {
        setCountry(c); setOpenCountryModal(false); setCountrySearch(""); setPhoneNumber(""); setValidationError("");
    };

    const countries = [
        { name: 'Bangladesh', code: '+880', iso: 'bd' },
        { name: 'United Arab Emirates', code: '+971', iso: 'ae' },
        { name: 'India', code: '+91', iso: 'in' },
        { name: 'Pakistan', code: '+92', iso: 'pk' },
        { name: 'Afghanistan', code: '+93', iso: 'af' },
        { name: 'Albania', code: '+355', iso: 'al' },
        { name: 'Algeria', code: '+213', iso: 'dz' },
        { name: 'Argentina', code: '+54', iso: 'ar' },
        { name: 'Armenia', code: '+374', iso: 'am' },
        { name: 'Australia', code: '+61', iso: 'au' },
        { name: 'Austria', code: '+43', iso: 'at' },
        { name: 'Azerbaijan', code: '+994', iso: 'az' },
        { name: 'Bahrain', code: '+973', iso: 'bh' },
        { name: 'Belarus', code: '+375', iso: 'by' },
        { name: 'Belgium', code: '+32', iso: 'be' },
        { name: 'Brazil', code: '+55', iso: 'br' },
        { name: 'Canada', code: '+1', iso: 'ca' },
        { name: 'Chile', code: '+56', iso: 'cl' },
        { name: 'China', code: '+86', iso: 'cn' },
        { name: 'Colombia', code: '+57', iso: 'co' },
        { name: 'Croatia', code: '+385', iso: 'hr' },
        { name: 'Czech Republic', code: '+420', iso: 'cz' },
        { name: 'Denmark', code: '+45', iso: 'dk' },
        { name: 'Egypt', code: '+20', iso: 'eg' },
        { name: 'Ethiopia', code: '+251', iso: 'et' },
        { name: 'Finland', code: '+358', iso: 'fi' },
        { name: 'France', code: '+33', iso: 'fr' },
        { name: 'Germany', code: '+49', iso: 'de' },
        { name: 'Ghana', code: '+233', iso: 'gh' },
        { name: 'Greece', code: '+30', iso: 'gr' },
        { name: 'Hong Kong', code: '+852', iso: 'hk' },
        { name: 'Hungary', code: '+36', iso: 'hu' },
        { name: 'Indonesia', code: '+62', iso: 'id' },
        { name: 'Iran', code: '+98', iso: 'ir' },
        { name: 'Iraq', code: '+964', iso: 'iq' },
        { name: 'Ireland', code: '+353', iso: 'ie' },
        { name: 'Israel', code: '+972', iso: 'il' },
        { name: 'Italy', code: '+39', iso: 'it' },
        { name: 'Japan', code: '+81', iso: 'jp' },
        { name: 'Jordan', code: '+962', iso: 'jo' },
        { name: 'Kazakhstan', code: '+7', iso: 'kz' },
        { name: 'Kenya', code: '+254', iso: 'ke' },
        { name: 'Kuwait', code: '+965', iso: 'kw' },
        { name: 'Lebanon', code: '+961', iso: 'lb' },
        { name: 'Malaysia', code: '+60', iso: 'my' },
        { name: 'Maldives', code: '+960', iso: 'mv' },
        { name: 'Mexico', code: '+52', iso: 'mx' },
        { name: 'Morocco', code: '+212', iso: 'ma' },
        { name: 'Myanmar', code: '+95', iso: 'mm' },
        { name: 'Nepal', code: '+977', iso: 'np' },
        { name: 'Netherlands', code: '+31', iso: 'nl' },
        { name: 'New Zealand', code: '+64', iso: 'nz' },
        { name: 'Nigeria', code: '+234', iso: 'ng' },
        { name: 'Norway', code: '+47', iso: 'no' },
        { name: 'Oman', code: '+968', iso: 'om' },
        { name: 'Philippines', code: '+63', iso: 'ph' },
        { name: 'Poland', code: '+48', iso: 'pl' },
        { name: 'Portugal', code: '+351', iso: 'pt' },
        { name: 'Qatar', code: '+974', iso: 'qa' },
        { name: 'Romania', code: '+40', iso: 'ro' },
        { name: 'Russia', code: '+7', iso: 'ru' },
        { name: 'Saudi Arabia', code: '+966', iso: 'sa' },
        { name: 'Singapore', code: '+65', iso: 'sg' },
        { name: 'South Africa', code: '+27', iso: 'za' },
        { name: 'South Korea', code: '+82', iso: 'kr' },
        { name: 'Spain', code: '+34', iso: 'es' },
        { name: 'Sri Lanka', code: '+94', iso: 'lk' },
        { name: 'Sweden', code: '+46', iso: 'se' },
        { name: 'Switzerland', code: '+41', iso: 'ch' },
        { name: 'Syria', code: '+963', iso: 'sy' },
        { name: 'Taiwan', code: '+886', iso: 'tw' },
        { name: 'Tanzania', code: '+255', iso: 'tz' },
        { name: 'Thailand', code: '+66', iso: 'th' },
        { name: 'Tunisia', code: '+216', iso: 'tn' },
        { name: 'Turkey', code: '+90', iso: 'tr' },
        { name: 'Uganda', code: '+256', iso: 'ug' },
        { name: 'Ukraine', code: '+380', iso: 'ua' },
        { name: 'United Kingdom', code: '+44', iso: 'gb' },
        { name: 'United States', code: '+1', iso: 'us' },
        { name: 'Uzbekistan', code: '+998', iso: 'uz' },
        { name: 'Venezuela', code: '+58', iso: 've' },
        { name: 'Vietnam', code: '+84', iso: 'vn' },
        { name: 'Yemen', code: '+967', iso: 'ye' },
        { name: 'Zambia', code: '+260', iso: 'zm' },
        { name: 'Zimbabwe', code: '+263', iso: 'zw' },
    ];

    const filteredCountries = countries.filter(c =>
        c.name.toLowerCase().includes(countrySearch.toLowerCase())
    );

    if (!open) return null;

    return (
        <>
            {/* ── OVERLAY ── */}
            <div
                className="fixed inset-0 z-9999 bg-black/45 backdrop-blur-sm flex items-end justify-center md:items-center"
                onClick={onClose}
            >
                {/* ── SHEET ── */}
                <div
                    className="bg-white w-full rounded-t-md md:rounded-xl shadow-2xl px-5 pt-4 pb-9 md:px-7 md:pt-7 md:w-[460px] max-h-[90vh] overflow-y-auto font-sans"
                    onClick={e => e.stopPropagation()}
                >

                    {authMode === "choose" && (
                        <div className="space-y-3.5">
                            <div className="flex items-start justify-between mb-5">
                                <div>
                                    <h2 className="text-xl font-semibold tracking-tight text-slate-900">Log in or sign up</h2>
                                    <p className="mt-1 text-sm text-slate-500">Choose a secure way to continue.</p>
                                </div>
                                <button
                                    onClick={onClose}
                                    aria-label="Close login"
                                    className="flex h-8 w-8 items-center justify-center rounded-full text-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                >×</button>
                            </div>
                            <button
                                disabled={authBusy}
                                onClick={() => handleProviderSignIn("google")}
                                className="group flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:shadow disabled:opacity-50"
                            >
                                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-50 text-lg text-[#4285F4] transition group-hover:bg-white"><FaGoogle aria-hidden="true" /></span>
                                <span className="flex-1 text-sm font-semibold text-slate-700">Continue with Google</span>
                                <span aria-hidden="true" className="text-lg text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500">›</span>
                            </button>
                            <button
                                disabled={authBusy}
                                onClick={() => handleProviderSignIn("github")}
                                className="group flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:shadow disabled:opacity-50"
                            >
                                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-lg text-slate-800 transition group-hover:bg-white"><FaGithub aria-hidden="true" /></span>
                                <span className="flex-1 text-sm font-semibold text-slate-700">Continue with GitHub</span>
                                <span aria-hidden="true" className="text-lg text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500">›</span>
                            </button>
                            <button
                                disabled={authBusy}
                                onClick={() => handleProviderSignIn("facebook")}
                                className="group flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:shadow disabled:opacity-50"
                            >
                                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-lg text-[#1877F2] transition group-hover:bg-white"><FaFacebookF aria-hidden="true" /></span>
                                <span className="flex-1 text-sm font-semibold text-slate-700">Continue with Facebook</span>
                                <span aria-hidden="true" className="text-lg text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500">›</span>
                            </button>
                            <button
                                disabled={authBusy}
                                onClick={() => setAuthMode("email")}
                                className="group flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:shadow disabled:opacity-50"
                            >
                                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-base text-[#01788E] transition group-hover:bg-white"><FaEnvelope aria-hidden="true" /></span>
                                <span className="flex-1 text-sm font-semibold text-slate-700">Continue with email</span>
                                <span aria-hidden="true" className="text-lg text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500">›</span>
                            </button>
                            <div className="flex items-center gap-3 py-0.5 text-[11px] font-medium uppercase tracking-wider text-slate-400">
                                <span className="h-px flex-1 bg-slate-200" />or<span className="h-px flex-1 bg-slate-200" />
                            </div>
                            <button
                                disabled={authBusy}
                                onClick={() => setAuthMode("phone")}
                                className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#ef2939] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#d92131] hover:shadow-md disabled:opacity-50"
                            >
                                <FaWhatsapp className="text-lg" aria-hidden="true" />
                                Continue with WhatsApp OTP
                            </button>
                        </div>
                    )}

                    {authMode === "email" && !otpSent && (
                        <div className="space-y-5">
                            <div className="flex items-start justify-between">
                                <div className="flex items-start gap-3">
                                    <button
                                        onClick={() => setAuthMode("choose")}
                                        aria-label="Back to sign-in methods"
                                        className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-lg text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
                                    >‹</button>
                                    <div>
                                        <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                                        {emailMode === "register" ? "Create account" : "Email sign in"}
                                        </h2>
                                        <p className="mt-1 text-sm text-slate-500">
                                            {emailMode === "register"
                                                ? "Create an account to book your service."
                                                : "Welcome back. Enter your details to continue."}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={onClose}
                                    aria-label="Close login"
                                    className="flex h-8 w-8 items-center justify-center rounded-full text-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                >×</button>
                            </div>
                            <form onSubmit={handleEmailSubmit} className="space-y-4">
                                {emailMode === "register" && (
                                    <label className="block">
                                        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Full name</span>
                                        <span className="relative block">
                                            <FaUser aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400" />
                                            <input
                                                value={authName}
                                                onChange={event => setAuthName(event.target.value)}
                                                autoComplete="name"
                                                maxLength={100}
                                                placeholder="Your name"
                                                className="auth-form-input w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3.5 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-[#01788E] focus:ring-4 focus:ring-[#01788E]/10"
                                            />
                                        </span>
                                    </label>
                                )}
                                <label className="block">
                                    <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Email address</span>
                                    <span className="relative block">
                                        <FaEnvelope aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400" />
                                        <input
                                            type="email"
                                            value={authEmail}
                                            onChange={event => setAuthEmail(event.target.value)}
                                            autoComplete="email"
                                            required
                                            placeholder="you@example.com"
                                            className="auth-form-input w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3.5 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-[#01788E] focus:ring-4 focus:ring-[#01788E]/10"
                                        />
                                    </span>
                                </label>
                                <label className="block">
                                    <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Password</span>
                                    <span className="relative block">
                                        <FaLock aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400" />
                                        <input
                                            type={showAuthPassword ? "text" : "password"}
                                            value={authPassword}
                                            onChange={event => setAuthPassword(event.target.value)}
                                            autoComplete={emailMode === "register" ? "new-password" : "current-password"}
                                            minLength={8}
                                            required
                                            placeholder={emailMode === "register" ? "At least 8 characters" : "Enter your password"}
                                            className="auth-form-input w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-12 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-[#01788E] focus:ring-4 focus:ring-[#01788E]/10"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowAuthPassword(value => !value)}
                                            aria-label={showAuthPassword ? "Hide password" : "Show password"}
                                            className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                        >
                                            {showAuthPassword
                                                ? <FaEyeSlash aria-hidden="true" />
                                                : <FaEye aria-hidden="true" />}
                                        </button>
                                    </span>
                                </label>
                                {emailMode === "register" && (
                                    <label className="block">
                                        <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Confirm password</span>
                                        <span className="relative block">
                                            <FaLock aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400" />
                                            <input
                                                type={showAuthPassword ? "text" : "password"}
                                                value={authConfirmPassword}
                                                onChange={event => setAuthConfirmPassword(event.target.value)}
                                                autoComplete="new-password"
                                                minLength={8}
                                                required
                                                placeholder="Re-enter your password"
                                                className="auth-form-input w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3.5 text-sm text-slate-800 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-[#01788E] focus:ring-4 focus:ring-[#01788E]/10"
                                            />
                                        </span>
                                    </label>
                                )}
                                <button
                                    type="submit"
                                    disabled={authBusy}
                                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#ef2939] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#d92131] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {authBusy
                                        ? "Please wait..."
                                        : <>{emailMode === "register" ? "Create account" : "Sign in"}<FaArrowRight aria-hidden="true" /></>}
                                </button>
                            </form>
                            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                                {emailMode === "login" && (
                                    <button onClick={handlePasswordReset} disabled={authBusy} className="font-medium text-[#01788E] transition hover:text-[#015f70] hover:underline disabled:opacity-50">
                                        Forgot password?
                                    </button>
                                )}
                                <button
                                    onClick={() => setEmailMode(emailMode === "login" ? "register" : "login")}
                                    className="ml-auto font-medium text-[#01788E] transition hover:text-[#015f70] hover:underline"
                                >
                                    {emailMode === "login" ? "Create an account" : "I already have an account"}
                                </button>
                            </div>
                            {emailMode === "register" && <p className="mt-3 text-xs text-gray-500">Email verification is required before sign in.</p>}
                        </div>
                    )}

                    {/* ════════════════ PHONE SCREEN ════════════════ */}
                    {!otpSent && authMode === "phone" && (
                        <>
                            <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                    <button onClick={() => setAuthMode("choose")} aria-label="Back to sign-in methods" className="text-xl">‹</button>
                                    <h2 className="text-[20px] font-semibold text-[#1a1a1a] leading-tight m-0">Phone sign in</h2>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="bg-transparent border-none cursor-pointer p-1 text-[#1a1a1a] shrink-0 hover:bg-gray-100 rounded-full transition-colors"
                                >
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                                    </svg>
                                </button>
                            </div>

                            <p className="text-[15px] text-[#444] leading-relaxed mb-3">
                                Please enter your mobile number to proceed.
                            </p>

                            <label className="block text-[15px] font-semibold text-[#1a1a1a] mb-2">
                                Mobile Number
                            </label>

                            {/* Phone input row */}
                            <div className={`flex items-center w-full min-w-0 overflow-hidden h-[52px] px-3 rounded-md border bg-white ${validationError ? 'border-red-500' : 'border-gray-300'} ${validationError ? 'mb-1.5' : 'mb-3'}`}>
                                <div
                                    onClick={() => setOpenCountryModal(true)}
                                    className="flex items-center gap-1.5 pr-2.5 border-r border-gray-200 mr-2.5 cursor-pointer shrink-0 select-none"
                                >
                                    <div className="w-6 h-[17px] overflow-hidden rounded-sm shrink-0">
                                        <img src={`https://flagcdn.com/w40/${country.iso}.png`} alt={country.name} className="w-full h-full object-cover" />
                                    </div>
                                    <span className="text-[15px] font-medium text-[#1a1a1a] whitespace-nowrap">{country.code}</span>
                                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#666" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <polyline points="6 9 12 15 18 9" />
                                    </svg>
                                </div>

                                <input
                                    type="tel"
                                    value={phoneNumber}
                                    onChange={e => {
                                        let digits = e.target.value.replace(/\D/g, '');
                                        if (['bd', 'pk', 'in', 'lk', 'np'].includes(country?.iso) && e.target.value.startsWith('0')) {
                                            digits = digits.replace(/^0+/, '');
                                        }
                                        setPhoneNumber(digits);
                                        setValidationError("");
                                    }}
                                    onKeyDown={e => { if (e.key === 'Enter' && phoneNumber && !loading) handleContinue(); }}
                                    placeholder="Phone Number"
                                    inputMode="numeric"
                                    autoComplete="tel"
                                    className="flex-1 min-w-0 w-0 text-[15px] text-[#1a1a1a] outline-none border-none bg-transparent placeholder-gray-400"
                                />

                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#bbb" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 ml-1.5">
                                    <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
                                    <line x1="12" y1="18" x2="12.01" y2="18" />
                                </svg>
                            </div>

                            {validationError && (
                                <p className="flex items-center gap-1 text-[13px] text-red-500 mb-3.5">
                                    <svg fill="currentColor" viewBox="0 0 20 20" className="w-3.5 h-3.5 shrink-0">
                                        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                                    </svg>
                                    {validationError}
                                </p>
                            )}

                            <button
                                onClick={handleContinue}
                                disabled={loading || !phoneNumber}
                                className={`w-full flex items-center justify-center gap-2 py-3 rounded-sm text-[15px] font-bold text-white border-none transition-colors ${loading || !phoneNumber ? 'bg-gray-300 cursor-not-allowed' : 'bg-red-500 hover:bg-red-600 cursor-pointer'}`}
                            >
                                {loading ? (
                                    <>
                                        <LoadingSpinner size="xs" className="text-white" />
                                        SENDING...
                                    </>
                                ) : 'Continue'}
                            </button>
                        </>
                    )}

                    {/* ════════════════ OTP SCREEN ════════════════ */}
                    {otpSent && (
                        <div className="h-60">
                            <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                    <button
                                        onClick={() => { setOtpSent(false); setOtp(['', '', '', '']); setAuthMode("phone"); }}
                                        className="bg-transparent border-none cursor-pointer p-0.5 text-[#1a1a1a] flex items-center hover:bg-gray-100 rounded transition-colors"
                                    >
                                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                            <polyline points="15 18 9 12 15 6" />
                                        </svg>
                                    </button>
                                    <h2 className="text-[18px] font-semibold text-[#1a1a1a] m-0">Verify mobile number</h2>
                                </div>
                                <button
                                    onClick={onClose}
                                    className="bg-transparent border-none cursor-pointer p-1 text-[#1a1a1a] shrink-0 hover:bg-gray-100 rounded-full transition-colors"
                                >
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                                    </svg>
                                </button>
                            </div>

                            {/* Dynamic message based on country */}
                            <p className="text-[15px] text-[#444] leading-relaxed mb-2.5">
                                We've sent an OTP via <span className="font-bold text-[#1a1a1a]">WhatsApp</span> to <span className="font-bold text-[#1a1a1a]">{fullPhoneNumber}</span>.
                                <br />Please enter that below.
                            </p>

                            {/* OTP boxes */}
                            <div className="flex gap-3 justify-start mb-4" onPaste={handlePaste}>
                                {otp.map((digit, index) => (
                                    <input
                                        key={index}
                                        ref={el => (inputRefs.current[index] = el)}
                                        type="text"
                                        inputMode="numeric"
                                        pattern="[0-9]*"
                                        maxLength={1}
                                        value={digit}
                                        onChange={e => handleOtpChange(index, e.target.value)}
                                        onKeyDown={e => handleOtpKeyDown(index, e)}
                                        onFocus={e => e.target.select()}
                                        disabled={verifyingOtp}
                                        className="w-[50px] h-[50px] text-[18px] font-semibold text-center rounded-[10px] outline-none bg-gray-50 text-[#1a1a1a] transition-all duration-150 border border-gray-300"
                                        style={{ caretColor: '#f16522' }}
                                    />
                                ))}
                            </div>

                            {/* Timer / Resend */}
                            <div className="mb-5">
                                {resendDisabled ? (
                                    <p className="text-[15px] text-[#555] m-0">
                                        Resend OTP in{' '}
                                        <span className="font-bold text-[#1a1a1a]">00:{timer.toString().padStart(2, '0')}</span>
                                    </p>
                                ) : (
                                    <div className="text-start">
                                        <p className="text-start text-[12px] font-semibold mb-3">Don't get an OTP? Resend</p>
                                        <button
                                            onClick={handleResendOtp}
                                            className="border rounded-4xl px-4 py-1.5 text-[12px] font-medium"
                                        >
                                            Resend via WhatsApp
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Verifying indicator */}
                            {otp.every(d => d !== '') && (
                                <div className="flex items-center justify-center gap-1.5 text-[13px] text-gray-500 text-center">
                                    <LoadingSpinner size="xs" className="text-gray-500" />
                                    Verifying OTP...
                                </div>
                            )}
                        </div>
                    )}

                    {/* ════════════════ COUNTRY MODAL ════════════════ */}
                    {openCountryModal && (
                        <div
                            onClick={e => e.stopPropagation()}
                            className="absolute top-9/12 md:top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[360px] bg-white rounded-sm shadow-[0_10px_40px_rgba(0,0,0,0.2)] overflow-hidden z-10000"
                        >
                            <div className="flex items-center gap-2.5 px-4 py-3.5 border-b border-gray-100">
                                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                                    <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                                </svg>
                                <input
                                    type="text"
                                    placeholder="Search country"
                                    value={countrySearch}
                                    onChange={e => setCountrySearch(e.target.value)}
                                    autoFocus
                                    className="flex-1 min-w-0 text-[15px] outline-none border-none bg-transparent text-[#1a1a1a] placeholder-gray-400"
                                />
                                <button
                                    onClick={() => setOpenCountryModal(false)}
                                    className="bg-transparent border-none cursor-pointer text-gray-500 flex shrink-0 hover:text-gray-800 transition-colors"
                                >
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
                                    </svg>
                                </button>
                            </div>

                            <div className="h-[360px] overflow-y-auto">
                                {filteredCountries.map((c, i) => (
                                    <div
                                        key={i}
                                        onClick={() => handleCountrySelect(c)}
                                        className={`flex items-center gap-3 px-4 py-[11px] cursor-pointer transition-colors ${c.iso === country.iso ? 'bg-gray-100' : 'hover:bg-gray-50'}`}
                                    >
                                        <div className="w-[26px] h-[18px] overflow-hidden rounded-sm shrink-0 border border-gray-100">
                                            <img src={`https://flagcdn.com/w40/${c.iso}.png`} alt={c.name} className="w-full h-full object-cover" />
                                        </div>
                                        <span className="text-[15px] text-[#1a1a1a] flex-1">{c.name}</span>
                                        <span className="text-[13px] text-gray-400">{c.code}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default LoginModal;
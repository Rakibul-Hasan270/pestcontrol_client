import { useState } from "react";
import { useForm } from "react-hook-form";
import useAxiosSecure from "@/shared/hooks/useAxiosSecure.jsx";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import useScrollLock from "@/shared/hooks/useScrollLock.jsx";

const CassieModal = ({ open, onClose }) => {
    const { register, handleSubmit, formState: { errors }, reset } = useForm({
        defaultValues: { firstName: "", lastName: "", email: "" }
    });
    useScrollLock(open);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const axiosSecure = useAxiosSecure();
    const navigate = useNavigate();

    if (!open) return null;

    const onSubmit = async (data) => {
        setIsSubmitting(true);
        try {
            const res = await axiosSecure.patch(`/auth/update/profile`, {
                firstName: data.firstName,
                lastName: data.lastName,
                email: data.email,
            });
            if (res?.data?.success) {
                reset();
                onClose();
                navigate('/confirmation');
            }
        } catch (error) {
            console.error("Submission error:", error);
            toast.error("Failed to submit form. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    // Reusable InputField — same as Address component
    const InputField = ({ label, name, type = "text", placeholder, rules }) => (
        <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                {label}
            </label>
            <input
                type={type}
                placeholder={placeholder}
                className={`w-full px-4 py-2 border rounded text-sm transition-all duration-200
                    focus:outline-none focus:ring-2 focus:ring-[#01788E]/40 focus:border-[#01788E]
                    ${errors[name]
                        ? "border-red-400 bg-red-50"
                        : "border-gray-200 bg-gray-50 hover:border-gray-300"
                    }`}
                {...register(name, rules)}
            />
            {errors[name] && (
                <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1">
                     {errors[name].message}
                </p>
            )}
        </div>
    );

    return (
        <div className="fixed inset-0 z-9999 flex items-end md:items-center justify-center">
            {/* Overlay */}
            <div className="absolute inset-0 bg-black/50 z-10" onClick={onClose} />

            {/* Modal */}
            <form
                onSubmit={handleSubmit(onSubmit)}
                onClick={(e) => e.stopPropagation()}
                className="relative z-20 bg-white w-full rounded-t md:rounded
                    md:max-w-md flex flex-col overflow-hidden
                    h-auto max-h-[70vh] md:max-h-[90vh]"
            >
                {/* Header */}
                <div className="px-5 pt-5 pb-4 border-b border-gray-100 shrink-0">
                    {/* Mobile handle */}
                    <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4 md:hidden" />

                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-bold text-gray-800 uppercase tracking-wider">
                                Your Details
                            </h2>
                            <p className="text-xs text-gray-400 mt-0.5">
                                Please provide your details to manage your booking
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-7 h-7 flex items-center justify-center rounded-full bg-gray-100 hover:bg-gray-200 transition-colors text-gray-500 text-lg cursor-pointer"
                        >
                            ×
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="p-5 space-y-4 overflow-y-auto grow">
                    <div className="grid grid-cols-2 gap-4">
                        <InputField
                            label="First Name"
                            name="firstName"
                            placeholder="e.g. John"
                            rules={{
                                required: "First name is required",
                                minLength: { value: 2, message: "At least 2 characters" }
                            }}
                        />
                        <InputField
                            label="Last Name"
                            name="lastName"
                            placeholder="e.g. Doe"
                            rules={{
                                required: "Last name is required",
                                minLength: { value: 2, message: "At least 2 characters" }
                            }}
                        />
                    </div>

                    <InputField
                        label="Email"
                        name="email"
                        type="email"
                        placeholder="e.g. john@example.com"
                        rules={{
                            required: "Email is required",
                            pattern: {
                                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                                message: "Invalid email address"
                            }
                        }}
                    />
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-gray-100 bg-white shrink-0">
                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className={`w-full py-3 rounded font-semibold text-sm text-white transition-colors
                            ${isSubmitting
                                ? "bg-gray-300 cursor-not-allowed"
                                : "bg-red-600 hover:bg-red-600 cursor-pointer"
                            }`}
                    >
                        {isSubmitting ? "Submitting..." : "Continue →"}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default CassieModal;
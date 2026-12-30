const sizes = {
    xs: ["h-4 w-4", "h-1 w-1"],
    sm: ["h-5 w-5", "h-1.5 w-1.5"],
    md: ["h-8 w-8", "h-2 w-2"],
    lg: ["h-10 w-10", "h-2.5 w-2.5"],
    xl: ["h-12 w-12", "h-3 w-3"],
};

const LoadingSpinner = ({ size = "md", className = "", label = "Loading" }) => {
    const [spinnerSize, dotSize] = sizes[size] || sizes.md;

    return (
        <span
            role="status"
            aria-label={label}
            className={`relative inline-flex shrink-0 items-center justify-center align-middle text-[#01788E] ${spinnerSize} ${className}`}
        >
            <span
                aria-hidden="true"
                className="absolute inset-0 animate-spin rounded-full border-2 border-current/20 border-t-current"
            />
            <span
                aria-hidden="true"
                className={`animate-pulse rounded-full bg-current ${dotSize}`}
            />
        </span>
    );
};

export default LoadingSpinner;

const Cover = ({ content }) => {
    return (
        <section
            className="relative w-full rounded-md overflow-hidden"
            aria-label={content.title}
        >
            <img
                src={content.image}
                alt=""
                aria-hidden="true"
                className="block w-full h-[130px] object-cover md:h-40 lg:h-[200px] min-[576px]:max-[767px]:h-auto"
            />
            {/* শুধু এই একটা div এর opacity পরিবর্তন করো */}
            <div
                className="absolute inset-0 pointer-events-none"
                style={{ background: "rgba(0,0,0,0.4)" }}
            />

            {/* Title */}
            <div className="absolute inset-0 flex items-center justify-center px-6">
                <h1 className="text-white text-2xl font-semibold text-center leading-tight drop-shadow-lg">
                    {content.title}
                </h1>
            </div>
        </section>
    );
};

export default Cover;
import { FaArrowRight } from "react-icons/fa";
import dirhum from "@/assets/icon/dirhum.png";
import { useNavigate, useNavigation } from "react-router-dom";
import LoadingSpinner from "@/shared/components/LoadingSpinner.jsx";

const statusStyles = {
    Requested: "bg-violet-50 text-violet-700 ring-1 ring-inset ring-violet-100",
    Pending: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100",
    Delivered: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100",
    Cancelled: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-100",
};

const paymentStatusColors = {
    paid: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100",
    unpaid: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-100",
    pending: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100",
    failed: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200",
    refunded: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-100",
};

// Group bookingItems by serviceType.title → { "Ants": ["2 Bedroom Villa", ...], ... }
const getGroupedServices = (booking) => {
    if (booking.bookingItems && booking.bookingItems.length > 0) {
        const grouped = {};
        booking.bookingItems.forEach(item => {
            const propertyItem = item.propertyItem;
            if (!propertyItem) return;
            const serviceTypeTitle = propertyItem.propertyType?.serviceType?.title || 'Other';
            const itemTitle = propertyItem.title || '';
            if (!grouped[serviceTypeTitle]) grouped[serviceTypeTitle] = [];
            if (itemTitle) grouped[serviceTypeTitle].push(itemTitle);
        });
        return grouped;
    }
    // fallback: propertyItems array
    if (booking.propertyItems && booking.propertyItems.length > 0) {
        const grouped = {};
        booking.propertyItems.forEach(item => {
            const serviceTypeTitle = item.propertyType?.serviceType?.title || 'Other';
            const itemTitle = item.title || '';
            if (!grouped[serviceTypeTitle]) grouped[serviceTypeTitle] = [];
            if (itemTitle) grouped[serviceTypeTitle].push(itemTitle);
        });
        return grouped;
    }
    return null;
};

const BookingCard = ({ item }) => {
    const { status, date, time, totalPay, paymentStatus } = item;
    const navigate = useNavigate();
    const navigation = useNavigation();
    const bookingPath = `/booking-details/${item.id || item._id}`;
    const isOpening = navigation.state !== "idle" &&
        navigation.location?.pathname === bookingPath;

    const handleManageBooking = () => {
        navigate(bookingPath);
    };

    const grouped = getGroupedServices(item);

    const formattedDate = date ? new Date(date).toLocaleDateString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric'
    }) : 'Date not set';

    const formattedTime          = time || 'Time not set';
    const formattedPaymentStatus = paymentStatus?.toLowerCase() || 'unknown';
    const paymentStatusText      = paymentStatus || 'Unknown';

    return (
        <div className="group w-full max-w-xl rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_6px_20px_rgba(15,23,42,0.05)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#01788E]/30 hover:shadow-[0_12px_28px_rgba(15,23,42,0.09)] sm:p-5">

            {/* Header */}
            <div className="flex justify-between items-start gap-3">
                <div className="flex-1 min-w-0">

                    {/* Grouped services: • Ants — 2 Bedroom Villa _ 3 Bedroom Villa */}
                    {grouped && Object.keys(grouped).length > 0 ? (
                        <div className="space-y-0.5">
                            {Object.entries(grouped).map(([serviceType, titles]) => (
                                <p key={serviceType} className="text-xs sm:text-[13px] font-semibold text-gray-900 leading-snug">
                                    <span className="text-[#01788E]">•</span>{" "}
                                    {serviceType}
                                    {titles.length > 0 && (
                                        <span className="font-normal text-gray-500">
                                            {" — "}{titles.join(", ")}
                                        </span>
                                    )}
                                </p>
                            ))}
                        </div>
                    ) : (
                        <h2 className="text-sm font-semibold text-gray-900 leading-snug">
                            {item.serviceName || 'N/A'}
                        </h2>
                    )}

                    <p className="text-[11px] text-gray-500 mt-1">
                        {formattedDate} • {formattedTime}
                    </p>
                </div>

                {/* Booking Status Badge */}
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold whitespace-nowrap ${statusStyles[status] || "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200"}`}>
                    {status || 'Unknown'}
                </span>
            </div>

            {/* Divider */}
            <div className="my-3 w-full border-b border-slate-100 sm:my-4" />

            {/* Bottom */}
            <div className="flex justify-between items-center gap-2">

                {/* Price + Payment Status */}
                <div className="flex items-center gap-2 min-w-0">
                    <div className="flex items-center gap-1 shrink-0">
                        <img src={dirhum} className="h-4 w-4 sm:h-5 sm:w-5" alt="currency" />
                        <p className="text-sm font-bold tracking-tight text-slate-800 sm:text-base">
                            {totalPay?.toLocaleString?.() || totalPay || '0'}
                        </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium whitespace-nowrap ${paymentStatusColors[formattedPaymentStatus] || "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200"}`}>
                        {paymentStatusText}
                    </span>
                </div>

                {/* Manage Button */}
                <button
                    onClick={handleManageBooking}
                    disabled={isOpening}
                    aria-busy={isOpening}
                    className="flex shrink-0 items-center gap-1.5 rounded-xl border border-[#01788E]/20 bg-[#01788E]/5 px-3 py-1.5 text-xs font-semibold text-[#01788E] shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#01788E] hover:text-white hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#01788E] disabled:cursor-wait sm:px-4 sm:py-2"
                >
                    {isOpening ? (
                        <>
                            <LoadingSpinner size="xs" />
                            Opening…
                        </>
                    ) : (
                        <>
                            Manage
                            <FaArrowRight className="text-[10px] sm:text-[12px]" />
                        </>
                    )}
                </button>
            </div>
        </div>
    );
};

export default BookingCard;
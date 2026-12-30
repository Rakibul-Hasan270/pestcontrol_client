import { FaArrowRight } from "react-icons/fa";
import dirhum from "../../assets/icon/dirhum.png";
import { useNavigate, useNavigation } from "react-router-dom";
import LoadingSpinner from "../LoadingSpinner/LoadingSpinner";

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





// main component code 
// /* eslint-disable no-unused-vars */
// import { FaArrowRight } from "react-icons/fa";
// import dirhum from "../../assets/icon/dirhum.png";
// import { useNavigate } from "react-router-dom";

// const statusColors = {
//     Requested: "bg-purple-500",
//     Pending: "bg-yellow-500",
//     Delivered: "bg-green-600",
//     Cancelled: "bg-red-500",
// };

// const paymentStatusColors = {
//     paid: "bg-green-100 text-green-800 border border-green-300",
//     unpaid: "bg-red-100 text-red-800 border border-red-300",
//     pending: "bg-yellow-100 text-yellow-800 border border-yellow-300",
//     failed: "bg-gray-100 text-gray-800 border border-gray-300",
//     refunded: "bg-blue-100 text-blue-800 border border-blue-300",
// };

// const getServiceDisplay = (booking) => {
//     if (booking.bookingItems && booking.bookingItems.length > 0) {
//         return booking.bookingItems.map(item => {
//             const propertyItem = item.propertyItem;
//             if (propertyItem) {
//                 const itemTitle = propertyItem.title || '';
//                 const serviceTypeTitle = propertyItem.propertyType?.serviceType?.title || '';

//                 if (itemTitle && serviceTypeTitle) {
//                     return `${itemTitle} - ${serviceTypeTitle}`;
//                 } else if (itemTitle) {
//                     return itemTitle;
//                 } else if (serviceTypeTitle) {
//                     return serviceTypeTitle;
//                 }
//             }
//             return '';
//         }).filter(Boolean).join(', ');
//     }

//     if (booking.propertyItems && booking.propertyItems.length > 0) {
//         return booking.propertyItems.map(item => {
//             const itemTitle = item.title || '';
//             const serviceTypeTitle = item.propertyType?.serviceType?.title || '';

//             if (itemTitle && serviceTypeTitle) {
//                 return `${itemTitle} - ${serviceTypeTitle}`;
//             } else if (itemTitle) {
//                 return itemTitle;
//             } else if (serviceTypeTitle) {
//                 return serviceTypeTitle;
//             }
//             return '';
//         }).filter(Boolean).join(', ');
//     }
//     return booking.serviceName || 'N/A';
// };

// const BookingCard = ({ item }) => {
//     console.log(item);
//     const { status, date, time, totalPay, paymentStatus, propertyItems = [] } = item;
//     const navigate = useNavigate();

//     const handleManageBooking = () => {
//         navigate(`/booking-details/${item.id || item._id}`);
//     };

//     const displayService = getServiceDisplay(item);
    
//     // Format date if it exists
//     const formattedDate = date ? new Date(date).toLocaleDateString('en-US', {
//         year: 'numeric',
//         month: 'short',
//         day: 'numeric'
//     }) : 'Date not set';

//     // Format time if it exists
//     const formattedTime = time || 'Time not set';

//     // Format payment status for display
//     const formattedPaymentStatus = paymentStatus?.toLowerCase() || 'unknown';
//     const paymentStatusText = paymentStatus || 'Unknown';

//     return (
//         <div className="w-full max-w-xl border border-[#01788E] rounded p-5 shadow-md hover:shadow-lg transition cursor-pointer">
//             {/* Header */}
//             <div className="flex justify-between items-start">
//                 <div>
//                     <h2 className="text-[20px] font-semibold text-gray-900">
//                         {displayService}
//                     </h2>

//                     <p className="text-[14px] text-gray-500 mt-1">
//                         {formattedDate} • {formattedTime}
//                     </p>
//                 </div>

//                 {/* Status Badge - Booking Status */}
//                 <span
//                     className={`text-[12px] px-3 py-1 rounded-full text-white font-medium ${statusColors[status] || "bg-gray-500"}`}
//                 >
//                     {status || 'Unknown'}
//                 </span>
//             </div>

//             {/* Line */}
//             <div className="w-full border-b my-4"></div>

//             {/* Bottom */}
//             <div className="flex justify-between items-center">
//                 {/* Total Price with Payment Status */}
//                 <div className="flex items-center gap-3">
//                     <div className="flex items-center gap-1">
//                         <img src={dirhum} className="h-5 w-5" alt="currency" />
//                         <p className="text-[20px] font-bold text-gray-700">
//                             {totalPay?.toLocaleString?.() || totalPay || '0'}
//                         </p>
//                     </div>
                    
//                     {/* Payment Status Badge - Small & Short */}
//                     <span
//                         className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${paymentStatusColors[formattedPaymentStatus] || "bg-gray-100 text-gray-800"}`}
//                     >
//                         {paymentStatusText}
//                     </span>
//                 </div>

//                 {/* Manage Button */}
//                 <button
//                     onClick={handleManageBooking}
//                     className="flex items-center gap-2 text-[14px] font-semibold text-[#01788E] border border-[#01788E] px-4 py-2 rounded-lg hover:bg-[#F3FAFB] transition"
//                 >
//                     Manage
//                     <FaArrowRight className="text-[12px]" />
//                 </button>
//             </div>
//         </div>
//     );
// };

// export default BookingCard;
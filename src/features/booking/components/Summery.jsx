import { useRef, useState } from "react";
import dirhum from "@/assets/icon/dirhum.png";
import { useItem } from "@/features/booking/providers/ItemProvider.jsx";
import { useSummary } from "@/features/booking/providers/SummaryProvider.jsx";
import useScrollLock from "@/shared/hooks/useScrollLock.jsx";
import LoadingSpinner from "@/shared/components/LoadingSpinner.jsx";

export default function Summary({
    itemSummary, showInput, setShowInput,
    address, date, time, serviceTitle,
    liveAddress, open, setOpen
}) {
    const { servicePrice, subTotal, vat, totalAfterDiscount, discountAmount, useDiscount, handleApply, promoStatus, promo } = useSummary();
    const [promoCodeInput, setPromoCodeInput] = useState("");
    const [isApplyingPromo, setIsApplyingPromo] = useState(false);
    const scrollContainerRef   = useRef(null);
    const { removeItem } = useItem();

    useScrollLock(open, () => setOpen(false));

    const displayAddress = liveAddress?.displayAddress || address || "";

    const handleApplyPromo = async () => {
        const code = promoCodeInput.trim();
        if (!code || isApplyingPromo || promoStatus) return;

        setIsApplyingPromo(true);
        try {
            await handleApply(code);
        } finally {
            setIsApplyingPromo(false);
        }
    };

    // ── Shared content (used in both desktop + mobile) ───────────────────────
    const SummaryContent = () => (
        <div className="space-y-4">

            {/* Services */}
            <div>
                <h3 className="font-semibold text-gray-700 mb-2 text-xs uppercase tracking-wider">Services</h3>
                <div className="space-y-2">
                    {itemSummary.map((item, index) => (
                        <div key={item.id ?? index} className="bg-gray-50 rounded-lg p-3 border border-gray-200 hover:bg-gray-100 transition-colors">
                            <div className="flex items-start justify-between">
                                <div className="flex items-start gap-2 flex-1">
                                    <button
                                        onClick={() => removeItem(item.id)}
                                        className="w-5 h-5 flex items-center justify-center rounded-full bg-red-50 text-red-600 hover:bg-red-200 transition-colors text-[10px] mt-0.5 shrink-0"
                                    >✕</button>
                                    <div className="min-w-0">
                                        <p className="font-medium text-gray-800 text-sm truncate">{item.title}</p>
                                        <p className="text-xs text-gray-500 mt-0.5 truncate">{serviceTitle[index]}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-0.5 font-semibold text-gray-800 shrink-0 ml-2">
                                    <img src={dirhum} alt="" className="w-3.5 h-3.5" />
                                    <span className="text-sm">{item.price}</span>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Schedule */}
            {(date || time) && (
                <div>
                    <h3 className="font-semibold text-gray-700 mb-2 text-xs uppercase tracking-wider">Schedule</h3>
                    <div className="grid grid-cols-2 gap-2">
                        {date && (
                            <div className="bg-gray-50 rounded-lg p-2 border border-gray-200">
                                <p className="text-[10px] text-gray-500 mb-0.5">Date</p>
                                <p className="font-medium text-gray-800 text-sm">{date}</p>
                            </div>
                        )}
                        {time && (
                            <div className="bg-gray-50 rounded-lg p-2 border border-gray-200">
                                <p className="text-[10px] text-gray-500 mb-0.5">Time</p>
                                <p className="font-medium text-gray-800 text-sm">{time}</p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Address */}
            {displayAddress && (
                <div>
                    <h3 className="font-semibold text-gray-700 mb-2 text-xs uppercase tracking-wider">Address</h3>
                    <div className="bg-gray-50 rounded-lg p-3 border border-gray-200">
                        <p className="text-sm text-gray-800 leading-relaxed">{displayAddress}</p>
                    </div>
                </div>
            )}

            {/* Promo Code */}
            <div>
                <h3 className="font-semibold text-gray-700 mb-2 text-xs uppercase tracking-wider">Promo Code</h3>
                {promoStatus ? (
                    <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700">
                        {promo} applied successfully
                    </p>
                ) : !showInput ? (
                    <button
                        onClick={() => setShowInput(true)}
                        className="w-full py-2 border border-dashed border-gray-300 rounded-lg text-sm text-gray-600 hover:border-[#01788E] hover:text-[#01788E] transition-colors"
                    >+ Add Promo Code</button>
                ) : (
                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={promoCodeInput}
                            onChange={(event) => setPromoCodeInput(event.target.value)}
                            disabled={isApplyingPromo}
                            placeholder="Enter promo code"
                            className="flex-1 border border-gray-300 rounded px-3 py-2 text-sm focus:ring-1 focus:ring-[#01788E] focus:border-transparent outline-none"
                        />
                        <button
                            onClick={handleApplyPromo}
                            disabled={!promoCodeInput.trim() || isApplyingPromo}
                            className="flex min-w-[78px] items-center justify-center gap-2 rounded bg-red-600 px-4 py-2 text-sm text-white transition-colors hover:bg-[#016a7a] disabled:cursor-not-allowed disabled:bg-gray-300"
                        >
                            {isApplyingPromo && (
                                <LoadingSpinner size="xs" className="text-white" />
                            )}
                            {isApplyingPromo ? "Applying..." : "Apply"}
                        </button>
                    </div>
                )}
            </div>

            {/* Price Details */}
            <div>
                <h3 className="font-semibold text-gray-700 mb-2 text-xs uppercase tracking-wider">Price Details</h3>
                <div className="space-y-2 bg-gray-50 rounded-lg p-3 border border-gray-200">
                    <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Service Charge</span>
                        <span className="flex items-center gap-0.5 font-medium text-sm">
                            <img src={dirhum} className="w-3.5 h-3.5" alt="" />{servicePrice}
                        </span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Subtotal</span>
                        <span className="flex items-center gap-0.5 font-medium text-sm">
                            <img src={dirhum} className="w-3.5 h-3.5" alt="" />{subTotal}
                        </span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">VAT (5%)</span>
                        <span className="flex items-center gap-0.5 font-medium text-sm">
                            <img src={dirhum} className="w-3.5 h-3.5" alt="" />{vat.toFixed(2)}
                        </span>
                    </div>
                    {useDiscount > 0 && (
                        <div className="flex justify-between items-center text-[#01788E]">
                            <span className="text-sm">Discount ({useDiscount}%)</span>
                            <span className="flex items-center gap-0.5 font-medium text-sm">
                                -<img src={dirhum} className="w-3.5 h-3.5" alt="" />{discountAmount.toFixed(2)}
                            </span>
                        </div>
                    )}
                    <div className="border-t border-gray-200 my-1" />
                    <div className="flex justify-between items-center pt-1">
                        <span className="font-semibold text-sm text-gray-800">Total Amount</span>
                        <span className="flex items-center gap-0.5 font-bold text-base">
                            <img src={dirhum} className="w-4 h-4" alt="" />
                            {totalAfterDiscount.toFixed(2)}
                        </span>
                    </div>
                </div>
            </div>

        </div>
    );

    return (
        <>
            {/* ── DESKTOP ──────────────────────────────────────────────────── */}
            <div className="hidden lg:block lg:w-[380px] xl:w-[420px] md:mb-2">
                <div className="sticky top-14">
                    <div className="bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden">
                        <div className="p-4 border-b border-gray-200">
                            <h2 className="text-lg font-bold text-gray-800">Order Summary</h2>
                            <p className="text-xs text-gray-500 mt-0.5">
                                {itemSummary.length} item{itemSummary.length !== 1 ? 's' : ''}
                            </p>
                        </div>
                        <div
                            ref={scrollContainerRef}
                            className="overflow-y-auto p-4"
                            style={{ maxHeight: 'calc(100vh - 180px)', minHeight: '200px', scrollbarWidth: 'thin', scrollbarColor: '#CBD5E0 #F7FAFC' }}
                        >
                            {SummaryContent()}
                        </div>
                    </div>
                </div>
            </div>

            {/* ── MOBILE ───────────────────────────────────────────────────── */}
            {open && (
                <>
                    {/* Backdrop */}
                    <div
                        className="lg:hidden fixed inset-0 bg-black/40 z-50"
                        onClick={() => setOpen(false)}
                    />

                    {/* Bottom Sheet */}
                    <div
                        className="lg:hidden fixed bottom-0 left-0 w-full bg-white z-60 flex flex-col rounded-t shadow-2xl"
                        style={{ maxHeight: '85vh', height: '55vh' }}
                    >
                        {/* Drag Handle */}
                        <div className="flex justify-center pt-3 pb-1 shrink-0">
                            <div className="w-10 h-1 bg-gray-300 rounded-full" />
                        </div>

                        {/* Header */}
                        <div className="px-4 py-3 border-b border-gray-100 shrink-0">
                            <div className="flex justify-between items-center">
                                <div>
                                    <h2 className="text-base font-bold text-gray-800">Order Summary</h2>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        {itemSummary.length} item{itemSummary.length !== 1 ? 's' : ''}
                                    </p>
                                </div>
                                <button
                                    onClick={() => setOpen(false)}
                                    className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors text-xl text-gray-500"
                                >×</button>
                            </div>
                        </div>

                        {/* Scrollable Content */}
                        <div
                            className="flex-1 overflow-y-auto p-4"
                            style={{ overscrollBehavior: 'contain', scrollbarWidth: 'thin', scrollbarColor: '#CBD5E0 #F7FAFC' }}
                        >
                            {SummaryContent()}
                        </div>
                    </div>
                </>
            )}
        </>
    );
};
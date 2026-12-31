import { useEffect, useRef, useState } from "react";
import ServiceDetails from "@/features/booking/components/ServiceDetails.jsx";
import { IoBagRemoveSharp, IoLocation } from "react-icons/io5";
import { FaCalendar } from "react-icons/fa";
import { SiTicktick } from "react-icons/si";
import { useQuery } from "@tanstack/react-query";
import { useSummary } from "@/features/booking/providers/SummaryProvider.jsx";
import dirhum from "@/assets/icon/dirhum.png";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import useAuth from "@/features/auth/hooks/useAuth.jsx";
import useAxiosSecure from "@/shared/hooks/useAxiosSecure.jsx";
import useScrollLock from "@/shared/hooks/useScrollLock.jsx";
import LoadingSpinner from "@/shared/components/LoadingSpinner.jsx";
import openPaymentWindow from "@/features/payment/utils/openPaymentWindow.js";
import { subscribePaymentStatus } from "@/features/payment/utils/paymentStatusChannel.js";

export default function Confirmation() {
    const [openModal, setOpenModal] = useState(false);
    const {serviceCharge, subTotal, services, vat, date, time,mapLongitude, mapLatitude, liveAddress, itemSummary,useDiscount, promo, servicePrice, promoStatus, showInput,setShowInput, handleApply, totalAfterDiscount} = useSummary();

    const axiosSecure = useAxiosSecure();
    const [paymentMethod, setPaymentMethod] = useState("");
    const [loading, setLoading] = useState(false);
    const [paymentTabOpened, setPaymentTabOpened] = useState(false);
    const [pendingBookingId, setPendingBookingId] = useState(null);
    const [paymentResult, setPaymentResult] = useState(null);
    const paymentWindowRef = useRef(null);
    const [promoCodeInput, setPromoCodeInput] = useState("");
    const [isApplyingPromo, setIsApplyingPromo] = useState(false);
    const [shakePaymentMethods, setShakePaymentMethods] = useState(false);
    const navigate = useNavigate();
    const { user } = useAuth();

    useScrollLock(openModal);

    const { data: pendingBooking } = useQuery({
        queryKey: ["pendingBookingPayment", pendingBookingId],
        queryFn: async () => {
            const response = await axiosSecure.get(`/booking/${pendingBookingId}`);
            if (!response?.data?.Data) throw new Error("Could not verify booking payment status");
            return response.data.Data;
        },
        enabled: Boolean(pendingBookingId && paymentTabOpened),
        refetchInterval: (query) =>
            query.state.data?.paymentStatus?.toLowerCase() === "paid" ? false : 3000,
    });

    useEffect(() => {
        if (pendingBooking?.paymentStatus?.toLowerCase() === "paid") {
            setPaymentResult("success");
            setPaymentTabOpened(false);
            paymentWindowRef.current = null;
        }
    }, [pendingBooking?.paymentStatus]);

    useEffect(() => {
        if (!paymentTabOpened) return undefined;

        const closeCheck = window.setInterval(() => {
            if (paymentWindowRef.current?.closed) {
                paymentWindowRef.current = null;
                setPaymentTabOpened(false);
                setPaymentResult("cancelled");
                toast("Payment tab was closed. You can try again.");
            }
        }, 500);

        return () => window.clearInterval(closeCheck);
    }, [paymentTabOpened]);

    useEffect(() => subscribePaymentStatus((message) => {
        if (message?.bookingId !== pendingBookingId) return;

        if (message.status === "success") {
            paymentWindowRef.current = null;
            setPaymentResult("success");
            setPaymentTabOpened(false);
            toast.success("Payment completed successfully.");
        } else if (message.status === "cancelled" || message.status === "failed") {
            paymentWindowRef.current = null;
            setPaymentResult(message.status);
            setPaymentTabOpened(false);
            toast("Payment was not completed. You can try again.");
        }
    }), [pendingBookingId]);

    useEffect(() => {
        const handlePageShow = (event) => {
            if (event.persisted) setLoading(false);
        };

        window.addEventListener("pageshow", handlePageShow);
        return () => window.removeEventListener("pageshow", handlePageShow);
    }, []);

    // ── Address helper ───────────────────────────────────────────────────────
    const getDisplayAddress = () => {
        if (!liveAddress) return null;
        if (liveAddress.displayAddress) return liveAddress.displayAddress;
        switch (liveAddress.type) {
            case "Apartment":
            case "Office":
                return `${liveAddress.apartmentNo || ""} - ${liveAddress.buildingName || ""} - ${liveAddress.area || ""} - ${liveAddress.city || ""}`;
            case "Villa":
                return `${liveAddress.villaNo || ""} - ${liveAddress.community || ""} - ${liveAddress.area || ""} - ${liveAddress.city || ""}`;
            case "Other":
                return `${liveAddress.otherNo || ""} - ${liveAddress.streetName || ""} - ${liveAddress.area || ""} - ${liveAddress.city || ""}`;
            default:
                return `${liveAddress.area || ""} - ${liveAddress.city || ""}`;
        }
    };

    // ── COD ──────────────────────────────────────────────────────────────────
    const handleCashOnDelivery = async () => {
        try {
            setLoading(true);
            if (pendingBookingId) {
                const response = await axiosSecure.patch(`/booking/userBooking/${pendingBookingId}`, {
                    paymentMethod: "CashOnDelivery",
                });
                if (!response?.data?.success) {
                    throw new Error(response?.data?.message || "Failed to update payment method");
                }
                toast.success("Booking confirmed! Pay with Cash on Delivery.");
                navigate("/booking-success", {
                    state: { bookingId: pendingBookingId, paymentMethod: "Cash" },
                });
                return;
            }

            const displayAddress = getDisplayAddress() || "";
            const bookingData = {
                serviceName: services[0]?.title || "Cleaning Service",
                date, time,
                address: displayAddress,
                offer: promoStatus ? `${useDiscount}% discount` : "No offer",
                promoCode: promoStatus ? promo : undefined,
                userName: `${user?.firstName || ""} ${user?.lastName || ""}`,
                userEmail: user?.email,
                propertyItemIds: itemSummary.map((item) => item.id),
                paymentMethod: "CashOnDelivery",
                serviceFee: servicePrice,
                serviceCharge,
                cashOnDelivery: 5,
                discount: useDiscount || 0,
                subTotal: subTotal + 5,
                vat,
                totalPay: totalAfterDiscount + 5,
                longitude: mapLongitude,
                latitude: mapLatitude,
                status: "Requested",
                userId: user?.id,
                paymentStatus: "Unpaid",
            };
            const response = await axiosSecure.post("/booking/create", bookingData);
            if (response.data.success) {
                toast.success("Booking confirmed! Pay with Cash on Delivery.");
                navigate("/booking-success", { state: { bookingId: response.data.bookingId, paymentMethod: "Cash" } });
            } else {
                throw new Error("Booking creation failed");
            }
        } catch (err) {
            toast.error(err?.response?.data?.message || err?.message || "Booking failed!");
        } finally {
            setLoading(false);
        }
    };

    // ── Online Payment ───────────────────────────────────────────────────────
    const handleOnlinePayment = async () => {
        const paymentWindow = openPaymentWindow();
        if (!paymentWindow) {
            toast.error("Allow pop-ups to continue to Ziina payment.");
            return;
        }
        paymentWindow.opener = null;
        paymentWindowRef.current = paymentWindow;
        let bookingId = pendingBookingId;

        try {
            setLoading(true);
            if (!bookingId) {
                const bookingData = {
                    serviceName: services[0]?.title || "Cleaning Service",
                    date, time,
                    address: getDisplayAddress() || "",
                    offer: promoStatus ? `${useDiscount}% discount` : "No offer",
                    promoCode: promoStatus ? promo : undefined,
                    userName: `${user?.firstName || ""} ${user?.lastName || ""}`,
                    userEmail: user?.email,
                    propertyItemIds: itemSummary.map((item) => item.id),
                    paymentMethod: "Online",
                    serviceFee: servicePrice,
                    serviceCharge,
                    cashOnDelivery: 0,
                    discount: useDiscount || 0,
                    subTotal, vat,
                    totalPay: totalAfterDiscount,
                    longitude: mapLongitude,
                    latitude: mapLatitude,
                    status: "Requested",
                    userId: user?.id,
                    paymentStatus: "Unpaid",
                };
                const bookingResponse = await axiosSecure.post("/booking/create", bookingData);
                if (!bookingResponse.data.success) throw new Error("Booking creation failed");
                bookingId = bookingResponse.data.Data.id;
                if (!bookingId) throw new Error("Booking was created without an ID");
                setPendingBookingId(bookingId);
            }

            const paymentResponse = await axiosSecure.post("/payments/ziina/create", {
                order_id: bookingId,
            });
            if (paymentResponse.data?.payment_url) {
                paymentWindow.location.replace(paymentResponse.data.payment_url);
                setPaymentTabOpened(true);
                setPaymentResult("waiting");
                setLoading(false);
                toast.success("Ziina payment opened in a new tab.");
            } else {
                paymentWindow.close();
                paymentWindowRef.current = null;
                setPaymentResult("failed");
                toast.error("Payment initiation failed.");
                setLoading(false);
            }
        } catch (err) {
            paymentWindow.close();
            paymentWindowRef.current = null;
            if (bookingId) setPaymentResult("failed");
            toast.error(err?.response?.data?.message || "Payment failed!");
            setLoading(false);
        }
    };

    // ── Confirm handler ──────────────────────────────────────────────────────
    const handleBookingConfirmation = async () => {
        if (user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") {
            toast.error("Admin accounts cannot place bookings. Please use a customer account.");
            return;
        }
        if (!paymentMethod) {
            toast.error("Please select a payment method!");
            setShakePaymentMethods(false);
            window.requestAnimationFrame(() => setShakePaymentMethods(true));
            return;
        }
        if (!user) { toast.error("Please login to continue!"); navigate("/login"); return; }
        if (!date || !time) { toast.error("Please select date and time!"); return; }
        if (!liveAddress) { toast.error("Please select an address!"); return; }
        if (paymentMethod === "Cash") await handleCashOnDelivery();
        else if (paymentMethod === "Card") await handleOnlinePayment();
    };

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

    const grouped = itemSummary?.reduce((acc, item) => {
      const key = item.propertyType.serviceType.title;
      if (!acc[key]) acc[key] = [];
      acc[key].push(item.title);
      return acc;
    }, {});

    // ── Price calculations ───────────────────────────────────────────────────
    const COD_CHARGE = 5;
    const isCash = paymentMethod === "Cash";
    const subTotalWithCOD = isCash ? Number(subTotal) + COD_CHARGE : Number(subTotal);
    const vatAmount = Number(vat || 0).toFixed(2);
    const discountAmount = useDiscount > 0
        ? ((Number(subTotal) + Number(vat || 0)) * useDiscount) / 100
        : 0;
    const finalTotal = isCash
        ? (totalAfterDiscount + COD_CHARGE).toFixed(2)
        : totalAfterDiscount.toFixed(2);

    return (
        <div className="md:pb-14">
            {/* Step Indicator */}
            <div className="hidden md:block">
                <ServiceDetails title="Review & Confirm" currentStep={4} />
            </div>

            <div className="max-w-3xl mx-auto mt-10 md:mt-0 space-y-3 md:space-y-4 px-6 md:px-9">

                {/* ── Booking Details Card ── */}
                <div className="bg-white rounded-2xl">
                    <h2 className="text-sm md:text-base font-bold text-gray-600 uppercase tracking-wider mb-4">
                        Booking Details
                    </h2>

                    <div className="space-y-3">
                        <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-full bg-[#e8f4f6] flex items-center justify-center shrink-0">
                                <IoBagRemoveSharp className="text-[#01788E] text-base" />
                            </div>
                            <div>
                                <p className="text-[10px] md:text-xs text-gray-400 font-medium uppercase tracking-wider">Service</p>
                                <p className="text-sm md:text-base font-semibold text-gray-600 mt-0.5">
                                        
                                        {Object.entries(grouped || {}).map(([serviceType, titles]) => (
                                          <p key={serviceType} className="text-sm md:text-base font-semibold text-gray-600 mt-0.5">
                                            • {serviceType} — {titles.join(", ")}
                                          </p>
                                        ))}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-full bg-[#e8f4f6] flex items-center justify-center shrink-0">
                                <FaCalendar className="text-[#01788E] text-sm" />
                            </div>
                            <div>
                                <p className="text-[10px] md:text-xs text-gray-400 font-medium uppercase tracking-wider">Schedule</p>
                                <p className="text-sm md:text-base font-semibold text-gray-600 mt-0.5">
                                    {date || "Not selected"}, between {time || "Not selected"}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-full bg-[#e8f4f6] flex items-center justify-center shrink-0">
                                <IoLocation className="text-[#01788E] text-base" />
                            </div>
                            <div>
                                <p className="text-[10px] md:text-xs text-gray-400 font-medium uppercase tracking-wider">Address</p>
                                <p className="text-sm md:text-base font-semibold text-gray-600 mt-0.5">
                                    {getDisplayAddress() || "No address provided"}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Map */}
                    <div className="mt-4 w-full h-40 md:h-56 rounded overflow-hidden border border-gray-100">
                        <iframe
                            width="100%"
                            height="100%"
                            loading="lazy"
                            src={`https://www.google.com/maps?q=${mapLatitude || 0},${mapLongitude || 0}&z=16&output=embed`}
                            style={{ pointerEvents: "none" }}
                            title="Location Map"
                        />
                    </div>
                </div>

                {/* ── Promo / Offer Card ── */}
                <div className="bg-white rounded-2xl">
                    {promoStatus ? (
                        <>
                            <h2 className="text-sm md:text-base font-bold text-gray-600 uppercase tracking-wider mb-3">
                                Offer Applied
                            </h2>
                            <div className="flex items-center justify-between p-3 bg-[#e8f4f6] rounded border border-[#b6dce2]">
                                <span className="text-xs md:text-sm font-medium text-gray-600">Discount</span>
                                <div className="flex items-center gap-2">
                                    <span className="text-xs md:text-sm bg-[#d2eef2] text-[#01788E] px-3 py-1 rounded-lg font-semibold flex items-center gap-1">
                                        <img className="h-3 w-3" src={dirhum} alt="" />
                                        {useDiscount}% off
                                    </span>
                                    <SiTicktick className="text-[#01788E] text-base md:text-lg" />
                                </div>
                            </div>
                        </>
                    ) : (
                        <>
                            <h2 className="text-sm md:text-base font-bold text-gray-600 uppercase tracking-wider mb-3">
                                Promo Code
                            </h2>
                            {!showInput ? (
                                <button
                                    onClick={() => setShowInput(true)}
                                    className="w-full py-2.5 border border-dashed border-gray-300 rounded text-sm text-gray-500 hover:border-[#01788E] hover:text-[#01788E] transition-colors"
                                >
                                    + Add Promo Code
                                </button>
                            ) : (
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        value={promoCodeInput}
                                        onChange={(event) => setPromoCodeInput(event.target.value)}
                                        disabled={isApplyingPromo}
                                        placeholder="Enter promo code"
                                        className="flex-1 border border-gray-300 rounded px-3 py-2.5 text-sm focus:ring-1 focus:ring-[#01788E] focus:border-transparent outline-none"
                                    />
                                    <button
                                        onClick={handleApplyPromo}
                                        disabled={!promoCodeInput.trim() || isApplyingPromo}
                                        className="flex min-w-[84px] items-center justify-center gap-2 rounded bg-[#01788E] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#016a7a] disabled:cursor-not-allowed disabled:bg-gray-300"
                                    >
                                        {isApplyingPromo && (
                                            <LoadingSpinner size="xs" className="text-white" />
                                        )}
                                        {isApplyingPromo ? "Applying..." : "Apply"}
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>

                {/* ── Payment Method Card ── */}
                <div className="bg-white rounded-2xl">
                    <h2 className="text-sm md:text-base font-bold text-gray-600 uppercase tracking-wider mb-3">
                        Pay With
                    </h2>

                    <div
                        className={`space-y-2.5 ${shakePaymentMethods ? "animate-payment-method-shake" : ""}`}
                        onAnimationEnd={() => setShakePaymentMethods(false)}
                    >
                        {/* Card Payment */}
                        <div
                            onClick={() => { setOpenModal(true); setPaymentMethod("Card"); }}
                            className={`border rounded p-3 md:p-4 flex items-center justify-between cursor-pointer transition-all
                                ${paymentMethod === "Card"
                                    ? "border-[#01788E] bg-[#e8f4f6]"
                                    : "border-gray-200 hover:bg-gray-50"}`}
                        >
                            <div className="flex items-center gap-3">
                                <div className="relative flex items-center justify-center">
                                    <input
                                        type="radio"
                                        name="payment"
                                        checked={paymentMethod === "Card"}
                                        readOnly
                                        className="peer h-4 w-4 md:h-5 md:w-5 cursor-pointer appearance-none rounded-full border-2 border-[#01788E] checked:border-[#01788E] transition-all"
                                    />
                                    <div className="absolute w-2 h-2 md:w-2.5 md:h-2.5 bg-[#01788E] rounded-full opacity-0 peer-checked:opacity-100 transition-opacity" />
                                </div>
                                <span className="text-sm md:text-base font-medium text-gray-600">
                                    Pay by card with Ziina
                                </span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <div className="bg-white border border-gray-200 rounded px-1 py-0.5 md:px-1.5 md:py-1 h-6 md:h-8 flex items-center">
                                    <img src="https://i.postimg.cc/KYj6NrYX/visa.jpg" alt="Visa" className="h-2 md:h-3" />
                                </div>
                                <div className="bg-white border border-gray-200 rounded px-1 py-0.5 md:px-1.5 md:py-1 h-6 md:h-8 flex items-center">
                                    <img src="https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg" alt="Mastercard" className="h-3 md:h-5" />
                                </div>
                                <div className="bg-white border border-gray-200 rounded px-1 py-0.5 md:px-1.5 md:py-1 h-6 md:h-8 flex items-center flex-col justify-center leading-none">
                                    <img src="https://i.postimg.cc/vmTJzLZC/images.jpg" alt="Debit" className="h-1.5 md:h-2" />
                                    <span className="text-[4px] md:text-[6px] font-bold italic text-blue-900">DEBIT</span>
                                </div>
                            </div>
                        </div>

                        {/* Cash on Delivery */}
                        <div
                            onClick={() => setPaymentMethod("Cash")}
                            className={`border rounded p-3 md:p-4 flex items-center justify-between cursor-pointer transition-all
                                ${paymentMethod === "Cash"
                                    ? "border-red-600 bg-red-100"
                                    : "border-gray-200 hover:bg-gray-50"}`}
                        >
                            <div className="flex items-center gap-3">
                                <div className="relative flex items-center justify-center">
                                    <input
                                        type="radio"
                                        name="payment"
                                        checked={paymentMethod === "Cash"}
                                        readOnly
                                        className="peer h-4 w-4 md:h-5 md:w-5 cursor-pointer appearance-none rounded-full border-2 border-red-600 checked:border-red-600 transition-all"
                                    />
                                    <div className="absolute w-2 h-2 md:w-2.5 md:h-2.5 bg-red-600 rounded-full opacity-0 peer-checked:opacity-100 transition-opacity" />
                                </div>
                                <span className="text-sm md:text-base font-medium text-gray-600">
                                    Cash On Delivery
                                </span>
                            </div>
                            <span className="bg-[#FFEDD5] text-red-600 text-[10px] md:text-xs font-bold px-2 md:px-2.5 py-1 rounded-lg border border-[#FDBA74]">
                                +5 AED FEE
                            </span>
                        </div>
                    </div>
                </div>

                {/* ── Payment Summary Card ── */}
                <div className="bg-white rounded-2xl">
                    <h2 className="text-sm md:text-base font-bold text-gray-600 uppercase tracking-wider mb-4">
                        Payment Summary
                    </h2>

                    <div className="space-y-2.5">
                        {/* Row helper */}
                        {[
                            { label: "Service Charges", value: servicePrice },
                            { label: "Service Fee", value: serviceCharge },
                            isCash ? { label: "Cash On Delivery", value: "5.00", accent: true } : null,
                            { label: "Sub Total", value: subTotalWithCOD.toFixed(2) },
                            { label: "VAT (5%)", value: vatAmount },
                        ].filter(Boolean).map((row) => (
                            <div key={row.label} className="flex justify-between items-center">
                                <span className={`text-xs md:text-sm ${row.accent ? "text-red-600 font-semibold" : "text-gray-600 font-medium"}`}>
                                    {row.label}
                                </span>
                                <span className={`flex items-center gap-0.5 text-xs md:text-sm font-semibold ${row.accent ? "text-red-600" : "text-gray-600"}`}>
                                    <img className="h-2.5 w-2.5 md:h-3 md:w-3 mt-0.5" src={dirhum} alt="" />
                                    {row.value}
                                </span>
                            </div>
                        ))}

                        {useDiscount > 0 && (
                            <div className="flex justify-between items-center">
                                <span className="text-xs md:text-sm text-[#01788E] font-medium">
                                    Discount ({useDiscount}%)
                                </span>
                                <span className="flex items-center gap-1 text-xs md:text-sm font-semibold text-[#01788E]">
                                    -<img className="h-2.5 w-2.5 md:h-3 md:w-3" src={dirhum} alt="" />
                                    {discountAmount.toFixed(2)}
                                </span>
                            </div>
                        )}

                        <div className="border-t border-gray-200 pt-3 mt-1">
                            <div className="flex justify-between items-center">
                                <span className="text-sm md:text-base font-bold text-gray-600">Total to pay</span>
                                <span className="flex items-center gap-0.5 text-base md:text-lg font-bold text-[#01788E]">
                                    <img className="h-3.5 w-3.5 md:h-4 md:w-4 mt-0.5" src={dirhum} alt="" />
                                    {finalTotal}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Book Now Button */}
                <div className="w-full p-2 flex justify-center">
                    <button
                        onClick={() => paymentResult === "success" && pendingBookingId
                            ? navigate(`/booking-details/${pendingBookingId}`)
                            : handleBookingConfirmation()}
                        disabled={loading || paymentTabOpened}
                        className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-sm font-semibold text-white w-[90%] md:w-[60%] lg:w-60
                            ${loading || paymentTabOpened ? "bg-gray-300 cursor-not-allowed" : "bg-[#01788E] hover:bg-[#016a7a] cursor-pointer"}`}
                    >
                        {loading || paymentTabOpened ? (
                            <>
                                <LoadingSpinner size="xs" className="text-[#01788E]" />
                                {loading
                                    ? paymentMethod === "Card" ? "Opening Ziina..." : "Confirming booking..."
                                    : "Waiting for payment..."}
                            </>
                        ) : paymentResult === "success" ? "View booking details" : paymentMethod === "Card" && paymentResult === "cancelled" ? (
                            "Try Ziina payment again"
                        ) : paymentMethod === "Card" && paymentResult === "failed" ? (
                            "Retry Ziina payment"
                        ) : (
                            <>Book Now <span className="text-xl">→</span></>
                        )}
                    </button>
                </div>
            </div>

            {/* ── Online Payment Modal ── */}
            {openModal && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded w-full max-w-sm shadow-xl relative overflow-hidden">

                        {/* Modal Header */}
                        <div className="bg-[#01788E] px-5 py-4 flex items-center justify-between">
                            <h2 className="text-base font-semibold text-white">Online Payment</h2>
                            <button
                                onClick={() => { setOpenModal(false); setPaymentMethod(""); }}
                                className="w-7 h-7 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 transition-colors text-white text-xl"
                            >×</button>
                        </div>

                        <div className="p-5">
                            <p className="text-sm text-gray-600 text-center leading-relaxed">
                                You will be redirected to Ziina payment gateway to complete your payment securely.
                            </p>

                            <div className="flex items-start gap-2 bg-[#e8f4f6] text-[#01788E] text-xs md:text-sm p-3 rounded mt-4">
                                <span className="shrink-0 mt-0.5">ℹ️</span>
                                <span>Your payment will be processed securely by Ziina.</span>
                            </div>

                            <div className="flex gap-3 mt-5">
                                <button
                                    onClick={() => { setOpenModal(false); setPaymentMethod(""); }}
                                    className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded text-sm font-semibold hover:bg-gray-50 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={() => { setPaymentMethod("Card"); setOpenModal(false); }}
                                    className="flex-1 bg-[#01788E] text-white py-2.5 rounded text-sm font-semibold hover:bg-[#016a7a] transition-colors"
                                >
                                    Confirm
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
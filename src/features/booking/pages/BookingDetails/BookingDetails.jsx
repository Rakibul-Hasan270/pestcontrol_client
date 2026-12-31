/* eslint-disable no-unused-vars */
import { useEffect, useRef, useState } from "react";
import { FaUser } from "react-icons/fa";
import { useLoaderData, useNavigate, useRevalidator } from "react-router-dom";
import { IoIosArrowBack, IoIosArrowForward } from "react-icons/io";
import dirhum from "@/assets/icon/dirhum.png";
import { useQuery } from "@tanstack/react-query";
import { LuArrowLeft } from "react-icons/lu";
import { useForm } from "react-hook-form";
import { MdLocationOn, MdCalendarToday, MdPayment, MdInfo } from "react-icons/md";
import { HiBuildingOffice } from "react-icons/hi2";
import { BsClock, BsTag } from "react-icons/bs";
import { TbReceipt } from "react-icons/tb";
import { IoClose } from "react-icons/io5";
import useAxiosSecure from "@/shared/hooks/useAxiosSecure.jsx";
import toast from "react-hot-toast";
import useAuth from "@/features/auth/hooks/useAuth.jsx";
import LoadingSpinner from "@/shared/components/LoadingSpinner.jsx";
import openPaymentWindow from "@/features/payment/utils/openPaymentWindow.js";
import { subscribePaymentStatus } from "@/features/payment/utils/paymentStatusChannel.js";

// ── Teal focus helper (consistent with other components) ──────────────────────
const tealFocus = {
    onFocus: (e) => {
        e.target.style.borderColor = '#01788E';
        e.target.style.boxShadow = '0 0 0 2px rgba(1,120,142,0.15)';
    },
    onBlur: (e) => {
        e.target.style.borderColor = '#d1d5db';
        e.target.style.boxShadow = 'none';
    }
};

// ── Status colours ────────────────────────────────────────────────────────────
const statusConfig = {
    Requested: { bg: 'bg-purple-100', text: 'text-purple-700', dot: 'bg-purple-500' },
    Pending:   { bg: 'bg-yellow-100', text: 'text-yellow-700', dot: 'bg-yellow-500' },
    Delivered: { bg: 'bg-emerald-100', text: 'text-emerald-700', dot: 'bg-emerald-500' },
    Cancelled: { bg: 'bg-red-100',    text: 'text-red-700',    dot: 'bg-red-500'    },
};

// ── Shared modal shell ────────────────────────────────────────────────────────
const ModalShell = ({ title, subtitle, onClose, children, footer, wide = false }) => (
    <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4"
        onClick={onClose}
    >
        <div
            className={`relative w-full ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'} bg-white sm:rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh] rounded-t-2xl`}
            onClick={(e) => e.stopPropagation()}
        >
            {/* Teal top strip */}
            <div className="h-1 w-full shrink-0" style={{ background: 'linear-gradient(to right, #01788E, #015f70)' }} />

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
                <div>
                    <h2 className="text-sm sm:text-base font-semibold text-gray-900">{title}</h2>
                    {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
                </div>
                <button
                    onClick={onClose}
                    className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                >
                    <IoClose className="w-4 h-4" />
                </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

            {/* Footer */}
            {footer && <div className="border-t border-gray-100 px-5 py-4 shrink-0 bg-white">{footer}</div>}
        </div>
    </div>
);

export default function BookingDetails() {
    const item       = useLoaderData();
    const navigate   = useNavigate();
    const revalidator = useRevalidator();
    const scrollerRef = useRef(null);
    const axiosSecure = useAxiosSecure();
    const { user }   = useAuth();

    const [openModal,           setOpenModal]           = useState(false);
    const [modalAddress,        setModalAddress]        = useState(false);
    const [modalPrice,          setModalPrice]          = useState(false);
    const [modalRescudle,       setModalRescudle]       = useState(false);
    const [modalPaymentMethod,  setModalPaymentMethod]  = useState(false);
    const [modalAddressUpdate,  setModalAddressUpdate]  = useState(false);
    const [modalCancelConfirmation, setModalCancelConfirmation] = useState(false);

    const [selectedDay,           setSelectedDay]           = useState(null);
    const [selectedTime,          setSelectedTime]          = useState(null);
    const [isUpdatingAddress,     setIsUpdatingAddress]     = useState(false);
    const [isUpdatingPayment,     setIsUpdatingPayment]     = useState(false);
    const [isRescheduling,         setIsRescheduling]         = useState(false);
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(
        item?.Data?.paymentMethod === "Online" ? "Online" : "Cash"
    );
    const [isCancelling,          setIsCancelling]          = useState(false);

    const { register, handleSubmit, formState: { errors }, setValue } = useForm({ mode: "onChange" });
    const [selectedType, setSelectedType] = useState("Apartment");
    const propertyTypes = ["Apartment", "Villa", "Office", "Other"];

    // ── Body scroll lock ──────────────────────────────────────────────────────
    const anyModal = openModal || modalAddress || modalPrice || modalRescudle || modalPaymentMethod || modalAddressUpdate || modalCancelConfirmation;
    useEffect(() => {
        document.body.style.overflow = anyModal ? 'hidden' : '';
        return () => { document.body.style.overflow = ''; };
    }, [anyModal]);

    useEffect(() => subscribePaymentStatus((message) => {
        if (message?.bookingId !== item?.Data?.id) return;

        revalidator.revalidate();
        if (message.status === "success") {
            toast.success("Payment completed successfully.");
        } else if (message.status === "cancelled" || message.status === "failed") {
            toast("Payment was not completed. You can retry from Payment settings.");
        }
    }), [item?.Data?.id, revalidator]);

    // ── Date-time query ───────────────────────────────────────────────────────
    const { data: dateTime, isLoading: dtLoading } = useQuery({
        queryKey: ['date-time-user'],
        queryFn: async () => {
            const res = await axiosSecure.get('/date-time');
            if (!res?.data?.success) throw new Error("Failed to fetch date-time");
            return res.data;
        }
    });

    // ── Formatters ────────────────────────────────────────────────────────────
    const formatDateForDisplay = (dateString) => {
        if (!dateString) return "";
        try {
            return new Date(dateString).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
        } catch { return dateString; }
    };
    const getFullDateLabel = (dateString) => {
        if (!dateString) return "";
        try {
            return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        } catch { return dateString; }
    };

    // ── Available days ────────────────────────────────────────────────────────
    const getAvailableDays = () => {
        if (!dateTime?.Data || !Array.isArray(dateTime.Data)) return [];
        const dateMap = new Map();
        dateTime.Data.forEach(it => {
            const date      = it.date;
            const timeSlots = it.time || [];
            if (dateMap.has(date)) {
                const existing = dateMap.get(date);
                timeSlots.forEach(slot => { if (!existing.timeSlots.includes(slot)) existing.timeSlots.push(slot); });
            } else {
                dateMap.set(date, { id: it.id, date, short: formatDateForDisplay(date), label: getFullDateLabel(date), timeSlots: [...timeSlots] });
            }
        });
        return Array.from(dateMap.values()).sort((a, b) => new Date(a.date) - new Date(b.date));
    };

    const getAvailableTimes = () => {
        if (!selectedDay) return [];
        const dayData = getAvailableDays().find(d => d.date === selectedDay);
        return dayData?.timeSlots?.sort((a, b) => a.localeCompare(b)) || [];
    };

    const scroll = (dir) => {
        scrollerRef.current?.scrollBy({ left: dir === "left" ? -200 : 200, behavior: "smooth" });
    };

    const availableDays  = getAvailableDays();
    const availableTimes = getAvailableTimes();

    // Auto-select first date
    useEffect(() => {
        if (dateTime?.Data?.length > 0 && !selectedDay) {
            const days = getAvailableDays();
            if (days.length > 0) setSelectedDay(days[0].date);
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [dateTime, selectedDay]);

    // ── Address helpers ───────────────────────────────────────────────────────
    const extractAddressParts = (addressString) => {
        if (!addressString) return { apartmentNo: "", buildingName: "", area: "", city: "", type: "Apartment" };
        const parts = addressString.split(" - ").map(p => p.trim());
        return { apartmentNo: parts[0] || "", buildingName: parts[1] || "", area: parts[2] || "", city: parts[3] || "", type: "Apartment" };
    };
    const addressParts = extractAddressParts(item?.Data?.address);

    const formatDisplayAddress = (type, data) => {
        switch (type) {
            case "Apartment": case "Office":
                return `${data.apartmentNo || ''} - ${data.buildingName || ''} - ${data.area || ''} - ${data.city || ''}`;
            case "Villa":
                return `${data.villaNo || ''} - ${data.community || ''} - ${data.area || ''} - ${data.city || ''}`;
            case "Other":
                return `${data.otherNo || ''} - ${data.streetName || ''} - ${data.area || ''} - ${data.city || ''}`;
            default:
                return `${data.area || ''} - ${data.city || ''}`;
        }
    };

    const handleTypeChange = (type) => {
        setSelectedType(type);
        ['buildingName','apartmentNo','community','villaNo','streetName','otherNo','nickname'].forEach(f => setValue(f, ""));
    };

    console.log(item);

    // Load address into form
    useEffect(() => {
        if (modalAddressUpdate && item?.Data?.address) {
            const parts = item.Data.address.split(" - ");
            if (parts.length >= 4) {
                setValue("apartmentNo",  parts[0] || "");
                setValue("buildingName", parts[1] || "");
                setValue("area",         parts[2] || "");
                setValue("city",         parts[3] || "");
                setSelectedType("Apartment");
            }
        }
    }, [modalAddressUpdate, item?.Data?.address, setValue]);

    // ── API calls ─────────────────────────────────────────────────────────────
    const handleAddressUpdate = async (data) => {
        const bookingId = item?.Data?.id;
        if (!bookingId) return false;
        setIsUpdatingAddress(true);
        try {
            const res = await axiosSecure.patch(`/booking/userBooking/${bookingId}`, { address: formatDisplayAddress(selectedType, data) });
            if (res?.data?.success) {
                toast.success('Address updated successfully');
                setModalAddressUpdate(false);
                revalidator.revalidate();
            }
            else toast.error('Something went wrong');
        } catch { toast.error('Something went wrong'); }
        finally { setIsUpdatingAddress(false); }
        return true;
    };

    const handlePaymentMethodUpdate = async () => {
        const bookingId = item?.Data?.id;
        if (!bookingId) { toast.error("Booking ID not found!"); return; }
        if (bookingData?.paymentStatus?.toLowerCase() === "paid") {
            toast.error("Payment is already complete; the method cannot be changed.");
            return;
        }
        const paymentWindow = selectedPaymentMethod === "Online"
            ? openPaymentWindow()
            : null;
        if (selectedPaymentMethod === "Online" && !paymentWindow) {
            toast.error("Allow pop-ups to continue to Ziina payment.");
            return;
        }
        if (paymentWindow) paymentWindow.opener = null;

        setIsUpdatingPayment(true);
        try {
            const paymentMethodValue = selectedPaymentMethod === "Cash" ? "CashOnDelivery" : "Online";
            const response = await axiosSecure.patch(`/booking/userBooking/${bookingId}`, { paymentMethod: paymentMethodValue });
            if (!response?.data?.success) {
                paymentWindow?.close();
                toast.error(response?.data?.message || "Failed to update payment method");
                return;
            }

            if (selectedPaymentMethod === "Online") {
                const paymentResponse = await axiosSecure.post("/payments/ziina/create", {
                    order_id: bookingId,
                });
                const paymentUrl = paymentResponse?.data?.payment_url;
                if (!paymentUrl) throw new Error("Payment provider did not return a payment link");
                paymentWindow.location.replace(paymentUrl);
                setModalPaymentMethod(false);
                revalidator.revalidate();
                toast.success("Ziina payment opened in a new tab.");
                return;
            }

            toast.success("Payment method updated successfully!");
            setModalPaymentMethod(false);
            revalidator.revalidate();
        } catch (error) {
            paymentWindow?.close();
            toast.error(error?.response?.data?.message || error?.message || "Network error. Please try again.");
        } finally { setIsUpdatingPayment(false); }
    };

    const handleRescheduleSubmit = async (id) => {
        if (!selectedDay)  { toast.error("Please select a day"); return; }
        if (!selectedTime) { toast.error("Please select a time slot"); return; }
        setIsRescheduling(true);
        try {
            const res = await axiosSecure.patch(`/booking/userBooking/${id}`, { date: selectedDay, time: selectedTime });
            if (res?.data?.success) {
                setModalRescudle(false);
                revalidator.revalidate();
                toast.success("Booking rescheduled successfully!");
            }
            else toast.error("Failed to reschedule booking");
        } catch { toast.error("Network error. Please try again."); }
        finally { setIsRescheduling(false); }
    };

    const handleUserUpdateBookingStatus = async (id) => {
        setIsCancelling(true);
        try {
            const res = await axiosSecure.patch(`/booking/userBooking/${id}`, { status: 'Cancelled' });
            if (res?.data?.success) {
                toast.success("Booking cancelled successfully!");
                setModalCancelConfirmation(false);
                revalidator.revalidate();
            }
            else toast.error("Failed to cancel booking");
        } catch { toast.error("Something went wrong!"); }
        finally { setIsCancelling(false); }
    };

    const requestBookingCancellation = () => {
        setOpenModal(false);
        setModalCancelConfirmation(true);
    };

    // ── Derived values ────────────────────────────────────────────────────────
    const bookingData   = item?.Data;
    const isPaymentPaid = bookingData?.paymentStatus?.toLowerCase() === "paid";
    const statusCfg     = statusConfig[bookingData?.status] || { bg: 'bg-gray-100', text: 'text-gray-600', dot: 'bg-gray-400' };
    const formattedDate = bookingData?.date
        ? new Date(bookingData.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
        : 'Not set';

    // Group booking items by serviceType
    const groupedItems = (() => {
        if (!bookingData?.bookingItems?.length) return null;
        const grouped = {};
        bookingData.bookingItems.forEach(it => {
            const pi    = it.propertyItem;
            if (!pi) return;
            const key   = pi.propertyType?.serviceType?.title || 'Other';
            const title = pi.title || '';
            if (!grouped[key]) grouped[key] = [];
            if (title) grouped[key].push(title);
        });
        return grouped;
    })();

    const openPaymentMethodModal = () => {
        if (isPaymentPaid) return;
        setSelectedPaymentMethod(bookingData?.paymentMethod === "Online" ? "Online" : "Cash");
        setModalPaymentMethod(true);
    };

    const handlePreviousPage = () => {
        const historyIndex = window.history.state?.idx;
        if (typeof historyIndex === "number" && historyIndex > 0) navigate(-1);
        else navigate("/dashboard/booking");
    };

    // ── Input class ───────────────────────────────────────────────────────────
    const inputCls = "w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm outline-none transition-all";

    return (
        <div className="min-h-screen py-12 sm:py-8 px-5 md:px-0">
            <div className="max-w-5xl mx-auto">

                {/* ── Page Header ── */}
                <div className="mb-6 flex items-center gap-3">
                    <button
                        type="button"
                        onClick={handlePreviousPage}
                        aria-label="Go to previous page"
                        title="Go to previous page"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 transition-colors hover:border-[#01788E]/40 hover:bg-gray-50 hover:text-[#01788E]"
                    >
                        <IoIosArrowBack className="text-base" />
                    </button>
                    <div>
                        <h1 className="text-xl sm:text-2xl font-bold text-gray-800">Booking Details</h1>
                        <p className="text-xs sm:text-sm text-gray-500 mt-1">
                            ID: <span className="font-medium text-gray-700">{bookingData?.id || 'N/A'}</span>
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">

                    {/* ══ LEFT COLUMN ══════════════════════════════════════════ */}
                    <div className="lg:col-span-2 space-y-4">

                        {/* ── Status Banner ── */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                            <div className="p-4 sm:p-5 flex items-center justify-between gap-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                                        style={{ background: 'rgba(1,120,142,0.1)' }}>
                                        <BsClock className="text-base" style={{ color: '#01788E' }} />
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500">Booking Status</p>
                                        <p className="text-sm font-semibold text-gray-900">
                                            {bookingData?.status === 'Requested' ? 'Confirmed & Awaiting' : bookingData?.status || 'Unknown'}
                                        </p>
                                    </div>
                                </div>
                                <span className={`inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold px-3 py-1.5 rounded-full ${statusCfg.bg} ${statusCfg.text}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
                                    {bookingData?.status || 'Unknown'}
                                </span>
                            </div>
                        </div>

                        {/* ── Schedule & Address ── */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-5">
                            <h3 className="text-xs sm:text-sm font-semibold text-gray-700 uppercase tracking-wider mb-4">
                                Booking Info
                            </h3>
                            <div className="space-y-3">
                                {/* Date & Time */}
                                <div className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 bg-gray-50">
                                    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                                        style={{ background: 'rgba(1,120,142,0.1)' }}>
                                        <MdCalendarToday className="text-sm" style={{ color: '#01788E' }} />
                                    </div>
                                    <div>
                                        <p className="text-[10px] sm:text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Schedule</p>
                                        <p className="text-sm font-semibold text-gray-800 mt-0.5">{formattedDate}</p>
                                        <p className="text-xs text-gray-500 mt-0.5">{bookingData?.time || 'Not set'}</p>
                                    </div>
                                </div>

                                {/* Address */}
                                <div className="flex items-start gap-3 p-3 rounded-lg border border-gray-200 bg-gray-50">
                                    <div className="w-8 h-8 rounded-lg bg-white border border-gray-200 flex items-center justify-center shrink-0">
                                        <MdLocationOn className="text-sm text-[#01788E]" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-[10px] sm:text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Address</p>
                                        <p className="text-sm text-gray-700 mt-0.5 leading-snug">{bookingData?.address || 'No address provided'}</p>
                                    </div>
                                    <button
                                        onClick={() => setModalAddress(true)}
                                        className="text-xs font-semibold shrink-0 flex items-center gap-1 transition-colors"
                                        style={{ color: '#01788E' }}
                                    >
                                        View <IoIosArrowForward className="text-[10px]" />
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* ── Service Details ── */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-5">
                            <h3 className="text-xs sm:text-sm font-semibold text-gray-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                                <HiBuildingOffice className="text-gray-400" /> Service Details
                            </h3>

                            {/* Grouped items */}
                            {groupedItems && Object.keys(groupedItems).length > 0 ? (
                            <div className="space-y-0.5 mb-4">
                                    {Object.entries(groupedItems).map(([serviceType, titles]) => (
                                        <p key={serviceType} className="text-sm font-semibold text-gray-900 leading-snug">
                                            <span style={{ color: '#01788E' }}>•</span>{" "}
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
                                <h2 className="text-sm font-semibold text-gray-900 leading-snug mb-4">
                                    {bookingData?.serviceName || 'N/A'}
                                </h2>
                            )}

                            <div className="flex items-center justify-between p-3 rounded-lg border border-gray-200 bg-gray-50">
                                <div className="flex items-center gap-2">
                                    <BsTag className="text-gray-400 text-sm" />
                                    <span className="text-xs sm:text-sm font-medium text-gray-600">Service Fee</span>
                                </div>
                                <div className="flex items-center gap-1">
                                    <img src={dirhum} alt="Currency" className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                    <span className="text-sm sm:text-base font-bold text-gray-900">{bookingData?.serviceFee}</span>
                                </div>
                            </div>
                        </div>

                        {/* ── Map ── */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                            <div className="h-40 sm:h-52">
                                <iframe
                                    width="100%" height="100%"
                                    loading="lazy"
                                    src={`https://www.google.com/maps?q=${bookingData?.latitude || 0},${bookingData?.longitude || 0}&z=16&output=embed`}
                                    style={{ pointerEvents: "none" }}
                                    title="Location Map"
                                />
                            </div>
                        </div>

                        {/* ── Rating ── */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-5">
                            <h3 className="text-xs sm:text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">
                                Rate Your Experience
                            </h3>
                            <div className="rating rating-lg">
                                {[1, 2, 3, 4, 5].map((star) => (
                                    <input key={star} type="radio" name="rating-9"
                                        className="mask mask-star-2 bg-orange-400" aria-label={`${star} star`} />
                                ))}
                            </div>
                            <p className="text-xs text-gray-400 mt-2">Share your experience to help us improve</p>
                        </div>
                    </div>

                    {/* ══ RIGHT COLUMN ═════════════════════════════════════════ */}
                    <div className="space-y-4">

                        {/* ── Payment Summary ── */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                            <div className="p-4 sm:p-5">
                                <h3 className="text-xs sm:text-sm font-semibold text-gray-700 uppercase tracking-wider mb-4 flex items-center gap-2">
                                    <TbReceipt className="text-gray-400" /> Payment Summary
                                </h3>

                                <div className="flex items-center justify-between p-3 rounded-lg border border-gray-200 bg-gray-50 mb-3">
                                    <div className="flex items-center gap-2">
                                        <MdPayment className="text-gray-400 text-sm" />
                                        <span className="text-xs sm:text-sm text-gray-600">Method</span>
                                    </div>
                                    <span className="text-xs sm:text-sm font-semibold text-gray-800">{bookingData?.paymentMethod}</span>
                                </div>

                                <div className="p-3 rounded-lg border border-gray-200 bg-gray-50 mb-3">
                                    <p className="text-[10px] sm:text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Total to Pay</p>
                                    <div className="flex items-center gap-1.5 mt-1">
                                        <img src={dirhum} alt="Currency" className="w-4 h-4 sm:w-5 sm:h-5" />
                                       <span className="text-xl sm:text-2xl font-bold text-gray-900">
                                            {(bookingData?.totalPay ?? 0).toFixed(2)}
                                       </span>
                                    </div>
                                    <p className="text-[10px] text-gray-400 mt-0.5">Inclusive of all charges</p>
                                </div>

                                <button
                                    onClick={() => setModalPrice(true)}
                                    className="w-full py-2.5 rounded-lg border border-gray-200 text-xs sm:text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center justify-center gap-1.5 transition-colors"
                                >
                                    View Full Breakdown <IoIosArrowForward className="text-xs" />
                                </button>
                            </div>
                        </div>

                        {/* ── Manage Booking ── */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-5">
                            <h3 className="text-xs sm:text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">
                                Manage Booking
                            </h3>

                            <div className="grid grid-cols-2 gap-2 mb-3">
                                {[
                                    { label: 'Reschedule', icon: <MdCalendarToday />, onClick: () => setModalRescudle(true) },
                                    { label: 'Address',    icon: <MdLocationOn />,    onClick: () => setModalAddressUpdate(true) },
                                    { label: 'Payment',    icon: <MdPayment />,       onClick: openPaymentMethodModal, disabled: isPaymentPaid },
                                    { label: 'More',       icon: <MdInfo />,          onClick: () => setOpenModal(true) },
                                ].map(({ label, icon, onClick, disabled = false }) => (
                                    <button
                                        key={label}
                                        onClick={disabled ? undefined : onClick}
                                        disabled={disabled}
                                        title={disabled ? "Payment is already complete" : undefined}
                                        className={`flex flex-col items-center gap-1.5 py-3 rounded-lg border border-gray-200 bg-gray-50 text-xs font-semibold text-gray-700 transition-colors active:scale-95 ${
                                            disabled ? "cursor-not-allowed opacity-50" : "hover:bg-gray-100"
                                        }`}
                                    >
                                        <span className="text-base text-[#01788E]">{icon}</span>
                                        {disabled ? "Paid" : label}
                                    </button>
                                ))}
                            </div>

                            <button
                                onClick={requestBookingCancellation}
                                disabled={isCancelling || bookingData?.status === 'Cancelled'}
                                className="w-full py-2.5 rounded-lg border border-red-200 bg-red-50 text-xs sm:text-sm font-semibold text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                                {isCancelling ? 'Cancelling…' : bookingData?.status === 'Cancelled' ? 'Already Cancelled' : 'Cancel Booking'}
                            </button>
                        </div>

                        {/* ── Service Provider ── */}
                        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 sm:p-5">
                            <h3 className="text-xs sm:text-sm font-semibold text-gray-700 uppercase tracking-wider mb-3">
                                Service Provider
                            </h3>
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-lg border border-gray-200 bg-gray-50 flex items-center justify-center shrink-0">
                                    <FaUser className="text-sm" style={{ color: '#01788E' }} />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-gray-900">Al Mandhar Pest Control</p>
                                    <p className="text-xs text-gray-500">Service Provider</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ════════════════════════════════════════════════════════════════
                MODALS
            ════════════════════════════════════════════════════════════════ */}

            {/* ── Manage Options Modal ── */}
            {openModal && (
                <ModalShell title="Manage Booking" subtitle="Choose an option" onClose={() => setOpenModal(false)}>
                    <div className="divide-y divide-gray-50">
                        {[
                            { label: 'Reschedule',      desc: 'Change date or time',      icon: <MdCalendarToday />, color: '#01788E', bg: 'rgba(1,120,142,0.1)', onClick: () => { setOpenModal(false); setModalRescudle(true); } },
                            { label: 'Change Address',  desc: 'Update service location',  icon: <MdLocationOn />,    color: '#059669', bg: '#d1fae5',             onClick: () => { setOpenModal(false); setModalAddressUpdate(true); } },
                            { label: 'Payment Method',  desc: isPaymentPaid ? 'Payment already completed' : 'Update payment details', icon: <MdPayment />, color: '#d97706', bg: '#fef3c7', onClick: () => { setOpenModal(false); openPaymentMethodModal(); }, disabled: isPaymentPaid },
                        ].map(({ label, desc, icon, color, bg, onClick, disabled = false }) => (
                            <button key={label} onClick={disabled ? undefined : onClick} disabled={disabled}
                                className={`w-full flex items-center justify-between py-3.5 transition-colors rounded-lg px-1 ${
                                    disabled ? "cursor-not-allowed opacity-50" : "hover:bg-gray-50"
                                }`}>
                                <div className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0"
                                        style={{ background: bg, color }}>
                                        {icon}
                                    </div>
                                    <div className="text-left">
                                        <p className="text-sm font-semibold text-gray-800">{label}</p>
                                        <p className="text-xs text-gray-400">{desc}</p>
                                    </div>
                                </div>
                                <IoIosArrowForward className="text-gray-300 text-xs" />
                            </button>
                        ))}

                        <button
                            onClick={requestBookingCancellation}
                            disabled={isCancelling || bookingData?.status === 'Cancelled'}
                            className="w-full flex items-center justify-between py-3.5 hover:bg-red-50 transition-colors rounded-lg px-1 disabled:opacity-50"
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-9 h-9 rounded-xl bg-red-100 flex items-center justify-center shrink-0">
                                    <IoClose className="text-red-500 text-base" />
                                </div>
                                <div className="text-left">
                                    <p className="text-sm font-semibold text-red-600">Cancel Booking</p>
                                    <p className="text-xs text-red-400">This action cannot be undone</p>
                                </div>
                            </div>
                            <IoIosArrowForward className="text-red-300 text-xs" />
                        </button>
                    </div>
                </ModalShell>
            )}

            {/* ── Cancel Booking Confirmation Modal ── */}
            {modalCancelConfirmation && (
                <ModalShell
                    title="Cancel Booking?"
                    subtitle="Are you sure you want to cancel this booking? This action cannot be undone."
                    onClose={() => setModalCancelConfirmation(false)}
                    footer={
                        <div className="flex gap-3">
                            <button
                                type="button"
                                onClick={() => setModalCancelConfirmation(false)}
                                disabled={isCancelling}
                                className="flex-1 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                Keep Booking
                            </button>
                            <button
                                type="button"
                                onClick={() => handleUserUpdateBookingStatus(bookingData?.id)}
                                disabled={isCancelling}
                                className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isCancelling ? 'Cancelling…' : 'Yes, Cancel'}
                            </button>
                        </div>
                    }
                >
                    <p className="text-sm text-gray-600">
                        Your booking will be marked as cancelled. You can keep it by choosing “Keep Booking”.
                    </p>
                </ModalShell>
            )}

            {/* ── Address View Modal ── */}
            {modalAddress && (
                <ModalShell title="Address Details" onClose={() => setModalAddress(false)}>
                    <div className="space-y-2">
                        {[
                            { label: 'City',           value: addressParts.city         },
                            { label: 'Area',           value: addressParts.area         },
                            { label: 'Building Name',  value: addressParts.buildingName },
                            { label: 'Apartment No.',  value: addressParts.apartmentNo  },
                        ].map(({ label, value }) => (
                            <div key={label} className="flex items-center justify-between p-3 rounded-xl border border-gray-100">
                                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">{label}</span>
                                <span className="text-sm font-semibold text-gray-800">{value || 'Not specified'}</span>
                            </div>
                        ))}
                    </div>
                </ModalShell>
            )}

            {/* ── Price Breakdown Modal ── */}
            {modalPrice && (
                <ModalShell title="Payment Breakdown" subtitle="Detailed breakdown of all charges" onClose={() => setModalPrice(false)}>
                    <div className="space-y-2">
                        {[
                            { label: 'Service Charges',          value: bookingData?.serviceCharge  },
                            { label: 'Service Fee',              value: bookingData?.serviceFee     },
                            { label: 'Discount',                 value: bookingData?.discount       },
                            { label: 'Sub Total',                value: bookingData?.subTotal       },
                            { label: 'VAT (5%)',                 value: bookingData?.vat            },
                            { label: 'Cash on Delivery Charges', value: bookingData?.cashOnDelivery },
                        ].map(({ label, value }) => (
                            <div key={label} className="flex items-center justify-between p-3 rounded-xl bg-gray-50">
                                <span className="text-xs sm:text-sm text-gray-600">{label}</span>
                                <div className="flex items-center gap-1">
                                    <img src={dirhum} alt="" className="w-3.5 h-3.5" />
                                    <span className="text-sm font-semibold text-gray-900">{(value ?? '0').toFixed(2)}</span>
                                </div>
                            </div>
                        ))}

                        {/* Total */}
                        <div className="flex items-center justify-between p-4 rounded-xl mt-2"
                            style={{ background: 'rgba(1,120,142,0.08)', border: '1px solid rgba(1,120,142,0.2)' }}>
                            <div>
                                <p className="text-sm font-bold text-gray-900">Total to Pay</p>
                                <p className="text-xs text-gray-500">Inclusive of all taxes</p>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <img src={dirhum} alt="" className="w-4 h-4 sm:w-5 sm:h-5" />
                                <span className="text-lg sm:text-xl font-bold" style={{ color: '#01788E' }}>{(bookingData?.totalPay ?? 0).toFixed(2)}</span>
                            </div>
                        </div>
                    </div>
                </ModalShell>
            )}

            {/* ── Reschedule Modal ── */}
            {modalRescudle && (
                <ModalShell
                    title="Reschedule Booking"
                    subtitle="Select a new date and time"
                    onClose={() => setModalRescudle(false)}
                    wide
                    footer={
                        <button
                            onClick={() => handleRescheduleSubmit(bookingData?.id)}
                            disabled={!selectedDay || !selectedTime || isRescheduling}
                            className="w-full py-3 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                            style={{ background: selectedDay && selectedTime ? 'linear-gradient(135deg, #01788E, #015f70)' : undefined }}
                        >
                            {isRescheduling ? (
                                <><LoadingSpinner size="xs" className="text-white" /> Rescheduling…</>
                            ) : selectedDay && selectedTime ? 'Confirm Reschedule' : 'Select date and time to continue'}
                        </button>
                    }
                >
                    <div className="space-y-6">
                        <div>
                            <p className="text-xs sm:text-sm font-semibold text-gray-800 mb-3">Which day would you like to come?</p>
                            {dtLoading ? (
                                <div className="flex justify-center py-8">
                                    <LoadingSpinner size="md" />
                                </div>
                            ) : availableDays.length === 0 ? (
                                <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-xl">
                                    <MdCalendarToday className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                                    <p className="text-sm text-gray-500">No available dates</p>
                                </div>
                            ) : (
                                <div className="relative">
                                    <button onClick={() => scroll("left")}
                                        aria-label="Scroll to earlier dates"
                                        className="flex absolute left-0 top-1/2 -translate-y-1/2 z-10 w-7 h-7 bg-white/95 text-gray-600 hover:text-[#01788E] items-center justify-center">
                                        <IoIosArrowBack className="text-current" />
                                    </button>
                                    <div ref={scrollerRef} className="flex gap-2 overflow-x-auto no-scrollbar py-1 px-8 snap-x snap-mandatory">
                                        {availableDays.map((day, index) => {
                                            const isActive = selectedDay === day.date;
                                            return (
                                                <button
                                                    type="button"
                                                    key={`${day.date}-${index}`}
                                                    onClick={() => setSelectedDay(day.date)}
                                                    title={`${day.timeSlots.length} available time slots`}
                                                    aria-pressed={isActive}
                                                    className={`snap-start flex h-12 min-w-[84px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-md border px-2 transition-colors ${
                                                        isActive
                                                            ? "border-[#B2D7DE] bg-[#B2D7DE]"
                                                            : "border-gray-200 bg-white hover:border-[#01788E]/40"
                                                    }`}
                                                >
                                                    <div className="text-[11px] text-gray-600">{day.short.split(',')[0]}</div>
                                                    <div className="text-[11px] font-semibold text-gray-800">{day.short.split(',')[1]?.trim()}</div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                    <button onClick={() => scroll("right")}
                                        aria-label="Scroll to later dates"
                                        className="flex absolute right-0 top-1/2 -translate-y-1/2 z-10 w-7 h-7 bg-white/95 text-gray-600 hover:text-[#01788E] items-center justify-center">
                                        <IoIosArrowForward className="text-current" />
                                    </button>
                                </div>
                            )}
                        </div>

                        {selectedDay && (
                            <div>
                                <p className="text-xs sm:text-sm font-semibold text-gray-800 mb-3">What time would you like us to arrive?</p>
                                {availableTimes.length === 0 ? (
                                    <div className="text-center py-6 border-2 border-dashed border-gray-200 rounded-xl">
                                        <BsClock className="w-7 h-7 text-gray-300 mx-auto mb-2" />
                                        <p className="text-sm text-gray-500">No time slots for this date</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        {availableTimes.map((slot, i) => (
                                            <button
                                                type="button"
                                                key={i}
                                                onClick={() => setSelectedTime(slot)}
                                                aria-pressed={selectedTime === slot}
                                                className="w-full text-left rounded-md border px-4 py-4 text-xs sm:text-sm font-medium transition-colors"
                                                style={selectedTime === slot
                                                    ? { background: '#E8F4F6', borderColor: '#01788E', color: '#015f70' }
                                                    : { background: '#fff', borderColor: '#e5e7eb', color: '#374151' }}
                                            >
                                                {slot}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="flex gap-2.5 p-3 rounded-xl text-xs text-gray-500 border border-gray-100 bg-gray-50">
                            <MdInfo className="text-gray-400 shrink-0 mt-0.5" />
                            Free cancellation up to 6 hours before your booking start time.
                        </div>
                    </div>
                </ModalShell>
            )}

            {/* ── Payment Method Modal ── */}
            {modalPaymentMethod && (
                <ModalShell
                    title="Update Payment Method"
                    subtitle="Select your preferred payment method"
                    onClose={() => setModalPaymentMethod(false)}
                    footer={
                        <div className="flex gap-3">
                            <button onClick={() => setModalPaymentMethod(false)} disabled={isUpdatingPayment}
                                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50">
                                Cancel
                            </button>
                            <button onClick={handlePaymentMethodUpdate} disabled={isUpdatingPayment || isPaymentPaid}
                                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                                style={{ background: 'linear-gradient(135deg, #01788E, #015f70)' }}>
                                {isUpdatingPayment ? (
                                    <><LoadingSpinner size="xs" className="text-white" /> {selectedPaymentMethod === "Online" ? "Redirecting…" : "Updating…"}</>
                                ) : isPaymentPaid ? "Already Paid" : selectedPaymentMethod === "Online" ? "Continue to Ziina" : "Update Method"}
                            </button>
                        </div>
                    }
                >
                    <div className="space-y-3">
                        <div className="p-3 rounded-xl border border-gray-100 bg-gray-50 mb-4">
                            <p className="text-xs text-gray-500">Current method: <span className="font-semibold text-gray-800">{bookingData?.paymentMethod || 'Not specified'}</span></p>
                        </div>

                        {/* Card */}
                        <div
                            onClick={() => { if (!isPaymentPaid) setSelectedPaymentMethod("Online"); }}
                            className={`border rounded-xl p-4 transition-all ${isPaymentPaid ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                            style={selectedPaymentMethod === "Online"
                                ? { borderColor: '#01788E', background: 'rgba(1,120,142,0.05)' }
                                : { borderColor: '#e5e7eb' }}
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all`}
                                        style={selectedPaymentMethod === "Online"
                                            ? { borderColor: '#01788E', background: '#01788E' }
                                            : { borderColor: '#d1d5db' }}>
                                        {selectedPaymentMethod === "Online" && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                    </div>
                                    <span className="text-sm font-medium text-gray-800">Pay by card with Ziina</span>
                                </div>
                                <div className="flex gap-1.5">
                                    <div className="border border-gray-200 rounded px-1.5 py-1 h-7 flex items-center bg-white">
                                        <img src="https://i.postimg.cc/KYj6NrYX/visa.jpg" alt="Visa" className="h-2.5" />
                                    </div>
                                    <div className="border border-gray-200 rounded px-1.5 py-1 h-7 flex items-center bg-white">
                                        <img src="https://upload.wikimedia.org/wikipedia/commons/2/2a/Mastercard-logo.svg" alt="Mastercard" className="h-4" />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Cash */}
                        <div
                            onClick={() => { if (!isPaymentPaid) setSelectedPaymentMethod("Cash"); }}
                            className={`border rounded-xl p-4 transition-all ${isPaymentPaid ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
                            style={selectedPaymentMethod === "Cash"
                                ? { borderColor: '#01788E', background: 'rgba(1,120,142,0.05)' }
                                : { borderColor: '#e5e7eb' }}
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all"
                                        style={selectedPaymentMethod === "Cash"
                                            ? { borderColor: '#01788E', background: '#01788E' }
                                            : { borderColor: '#d1d5db' }}>
                                        {selectedPaymentMethod === "Cash" && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                                    </div>
                                    <span className="text-sm font-medium text-gray-800">Cash On Delivery</span>
                                </div>
                                <span className="text-[10px] font-bold px-2 py-1 rounded-lg border"
                                    style={{ background: '#FFF7ED', color: '#d97706', borderColor: '#FED7AA' }}>
                                    +5 AED FEE
                                </span>
                            </div>
                        </div>

                        {/* Info note */}
                        <div className="p-3 rounded-xl border text-xs leading-relaxed"
                            style={{ background: 'rgba(1,120,142,0.04)', borderColor: 'rgba(1,120,142,0.2)', color: '#015f70' }}>
                            <p className="font-semibold mb-1">Note</p>
                            Cash on Delivery includes an additional fee. Online payments are processed securely via Ziina.
                        </div>
                    </div>
                </ModalShell>
            )}

            {/* ── Address Update Modal ── */}
            {modalAddressUpdate && (
                <ModalShell
                    title="Update Address"
                    subtitle="Update your service location details"
                    onClose={() => setModalAddressUpdate(false)}
                    wide
                    footer={
                        <div className="flex gap-3">
                            <button type="button" onClick={() => setModalAddressUpdate(false)} disabled={isUpdatingAddress}
                                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-50">
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={handleSubmit(handleAddressUpdate)}
                                disabled={isUpdatingAddress}
                                className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                                style={{ background: 'linear-gradient(135deg, #01788E, #015f70)' }}
                            >
                                {isUpdatingAddress ? (
                                    <><LoadingSpinner size="xs" className="text-white" /> Updating…</>
                                ) : 'Update Address'}
                            </button>
                        </div>
                    }
                >
                    {/* Type tabs */}
                    <div className="flex gap-2 mb-5 overflow-x-auto no-scrollbar pb-1">
                        {propertyTypes.map(btn => (
                            <button
                                key={btn}
                                type="button"
                                onClick={() => handleTypeChange(btn)}
                                className="px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-all shrink-0"
                                style={selectedType === btn
                                    ? { background: '#01788E', color: '#fff', borderColor: '#01788E' }
                                    : { background: '#fff', color: '#374151', borderColor: '#e5e7eb' }}
                            >
                                {btn}
                            </button>
                        ))}
                    </div>

                    <form className="space-y-4">
                        <div>
                            <label className="block text-[11px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">City</label>
                            <input {...register("city", { required: "City is required" })} {...tealFocus}
                                type="text" placeholder="Enter City" className={inputCls} />
                            {errors.city && <p className="text-red-500 text-[11px] mt-1">{errors.city.message}</p>}
                        </div>
                        <div>
                            <label className="block text-[11px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Area</label>
                            <input {...register("area", { required: "Area is required" })} {...tealFocus}
                                type="text" placeholder="Enter Area" className={inputCls} />
                            {errors.area && <p className="text-red-500 text-[11px] mt-1">{errors.area.message}</p>}
                        </div>

                        {selectedType === "Villa" && (
                            <>
                                <div>
                                    <label className="block text-[11px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Community / Street</label>
                                    <input {...register("community", { required: "Community is required" })} {...tealFocus}
                                        type="text" placeholder="Enter Community / Street Name" className={inputCls} />
                                    {errors.community && <p className="text-red-500 text-[11px] mt-1">{errors.community.message}</p>}
                                </div>
                                <div>
                                    <label className="block text-[11px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Villa No.</label>
                                    <input {...register("villaNo", { required: "Villa number is required" })} {...tealFocus}
                                        type="text" placeholder="Enter Villa Number" className={inputCls} />
                                    {errors.villaNo && <p className="text-red-500 text-[11px] mt-1">{errors.villaNo.message}</p>}
                                </div>
                            </>
                        )}

                        {selectedType === "Other" && (
                            <>
                                <div>
                                    <label className="block text-[11px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Street / Building Name</label>
                                    <input {...register("streetName", { required: "Street/Building name is required" })} {...tealFocus}
                                        type="text" placeholder="Enter Street / Building Name" className={inputCls} />
                                    {errors.streetName && <p className="text-red-500 text-[11px] mt-1">{errors.streetName.message}</p>}
                                </div>
                                <div>
                                    <label className="block text-[11px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Apartment / Villa No.</label>
                                    <input {...register("otherNo", { required: "Number is required" })} {...tealFocus}
                                        type="text" placeholder="Enter Apartment / Villa No" className={inputCls} />
                                    {errors.otherNo && <p className="text-red-500 text-[11px] mt-1">{errors.otherNo.message}</p>}
                                </div>
                            </>
                        )}

                        {selectedType !== "Villa" && selectedType !== "Other" && (
                            <>
                                <div>
                                    <label className="block text-[11px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Building Name</label>
                                    <input {...register("buildingName", { required: "Building name is required" })} {...tealFocus}
                                        type="text" placeholder="Enter Building Name" className={inputCls} />
                                    {errors.buildingName && <p className="text-red-500 text-[11px] mt-1">{errors.buildingName.message}</p>}
                                </div>
                                <div>
                                    <label className="block text-[11px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Apartment No.</label>
                                    <input {...register("apartmentNo", { required: "Apartment number is required" })} {...tealFocus}
                                        type="text" placeholder="Enter Apartment No" className={inputCls} />
                                    {errors.apartmentNo && <p className="text-red-500 text-[11px] mt-1">{errors.apartmentNo.message}</p>}
                                </div>
                            </>
                        )}
                    </form>
                </ModalShell>
            )}
        </div>
    );
};
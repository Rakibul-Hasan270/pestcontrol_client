/* eslint-disable react-hooks/exhaustive-deps */
import { useEffect, useRef, useState } from "react";
import NextBtn from "@/features/booking/components/NextBtn.jsx";
import ServiceDetails from "@/features/booking/components/ServiceDetails.jsx";
import Summery from "@/features/booking/components/Summery.jsx";
import { useSummary } from "@/features/booking/providers/SummaryProvider.jsx";
import { IoIosArrowBack, IoIosArrowForward, IoIosArrowUp } from "react-icons/io";
import { FaCalendarAlt, FaClock } from "react-icons/fa";
import { IoClose } from "react-icons/io5";
import { useQuery } from "@tanstack/react-query";
import dirhum from "@/assets/icon/dirhum.png";
import useAuth from "@/features/auth/hooks/useAuth.jsx";
import { useNavigate } from "react-router-dom";
import LoadingSpinner from "@/shared/components/LoadingSpinner.jsx";

const DateTime = () => {
  const [selectedDay, setSelectedDay] = useState(null);
  const [selectedTime, setSelectedTime] = useState(null);
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualDate, setManualDate] = useState("");
  const [manualTime, setManualTime] = useState("");
  const scrollerRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const {
    itemSummary,
    totalAfterDiscount,
    serviceTitle,
    showInput,
    setShowInput,
    setDate,
    setTime,
    liveAddress,
    totalVatRate,
    setCassieModalOpen,
  } = useSummary();

  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: dateTime, isLoading } = useQuery({
    queryKey: ["date-time-user"],
    queryFn: async () => {
      const res = await fetch(
        `${import.meta.env.VITE_BACKEND_API_URL}/date-time`,
      );
      if (!res.ok) throw new Error("Failed to fetch date-time");
      return res.json();
    },
  });

  // ── Formatters ────────────────────────────────────────────────
  const formatDateForDisplay = (dateString) => {
    if (!dateString) return "";
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateString;
    }
  };

  const getFullDateLabel = (dateString) => {
    if (!dateString) return "";
    try {
      return new Date(dateString).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return dateString;
    }
  };

  const formatDateForAPI = (dateString) => {
    if (!dateString) return "";
    try {
      const d = new Date(dateString);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    } catch {
      return dateString;
    }
  };

  //   const formatTimeForDisplay = (timeString) => {
  //     if (!timeString) return "";
  //     try {
  //       if (timeString.includes("AM") || timeString.includes("PM"))
  //         return timeString;
  //       const [hours, minutes] = timeString.split(":");
  //       const hour = parseInt(hours, 10);
  //       const ampm = hour >= 12 ? "PM" : "AM";
  //       const hour12 = hour % 12 || 12;
  //       return `${hour12}:${minutes} ${ampm}`;
  //     } catch {
  //       return timeString;
  //     }
  //   };

  const convertTo12Hour = (time24) => {
    if (!time24) return "";
    const [hours, minutes] = time24.split(":");
    const hour = parseInt(hours, 10);
    const ampm = hour >= 12 ? "PM" : "AM";
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  // ── Available days (deduped + sorted) ────────────────────────
  const getAvailableDays = () => {
    if (!dateTime?.Data || !Array.isArray(dateTime.Data)) return [];
    const dateMap = new Map();
    dateTime.Data.forEach((item) => {
      const date = item.date;
      const timeSlots = item.time || [];
      if (dateMap.has(date)) {
        const existing = dateMap.get(date);
        timeSlots.forEach((slot) => {
          if (!existing.timeSlots.includes(slot)) existing.timeSlots.push(slot);
        });
      } else {
        dateMap.set(date, {
          id: item.id,
          date,
          short: formatDateForDisplay(date),
          label: getFullDateLabel(date),
          timeSlots: [...timeSlots],
        });
      }
    });
    return Array.from(dateMap.values()).sort(
      (a, b) => new Date(a.date) - new Date(b.date),
    );
  };

  const getAvailableTimes = () => {
    if (!selectedDay) return [];
    const dayData = getAvailableDays().find((d) => d.date === selectedDay);
    if (!dayData?.timeSlots) return [];
    const getMinutes = (time) => {
      const [timePart, period] = time.split(" ");
      let [h, m] = timePart.split(":").map(Number);
      if (period === "PM" && h !== 12) h += 12;
      if (period === "AM" && h === 12) h = 0;
      return h * 60 + m;
    };
    return [...dayData.timeSlots].sort((a, b) => getMinutes(a) - getMinutes(b));
  };

  const scroll = (dir) => {
    if (!scrollerRef.current) return;
    scrollerRef.current.scrollBy({
      left: dir === "left" ? -200 : 200,
      behavior: "smooth",
    });
  };

  //   const isManualInputValid = () => manualDate && manualTime;
  const isDateTimeSelected = () =>
    (selectedDay && selectedTime) || (manualDate && manualTime);

  const getDisplayDate = () => {
    if (showManualInput && manualDate)
      return getFullDateLabel(formatDateForAPI(manualDate));
    return selectedDay ? getFullDateLabel(selectedDay) : null;
  };
  const getDisplayTime = () => {
    if (showManualInput && manualTime) return convertTo12Hour(manualTime);
    return selectedTime;
  };
  const getDateForState = () =>
    showManualInput && manualDate ? formatDateForAPI(manualDate) : selectedDay;
  const getTimeForState = () =>
    showManualInput && manualTime ? convertTo12Hour(manualTime) : selectedTime;

  const getTomorrowDate = () => {
    const t = new Date();
    t.setDate(t.getDate() + 1);
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
  };

  // ── Effects ───────────────────────────────────────────────────
  useEffect(() => {
    if (dateTime?.Data?.length > 0 && !selectedDay && !showManualInput) {
      const days = getAvailableDays();
      if (days.length > 0) setSelectedDay(days[0].date);
    }
  }, [dateTime, selectedDay, showManualInput]);

  useEffect(() => {
    setDate(getDateForState());
    setTime(getTimeForState());
  }, [selectedDay, selectedTime, manualDate, manualTime, showManualInput]);

  useEffect(() => {
    if (modalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [modalOpen]);

  const availableDays = getAvailableDays();
  const availableTimes = getAvailableTimes();

  if (isLoading)
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-center">
          <LoadingSpinner size="lg" className="mb-4" />
          <p className="text-sm text-gray-500">Loading available dates…</p>
        </div>
      </div>
    );

  return (
    <div className="mt-10 md:mt-0 pb-20">
      <div className="mt-6 md:mt-0">
        <ServiceDetails title="Date & Time" currentStep={3} />
      </div>

      <div className="flex gap-8 mt-5">
        <div className="md:w-[60%] mb-4 space-y-4 w-full">
          <div className="px-6 md:px-9 py-3 bg-white rounded shadow-sm">
            {/* ── Toggle Tabs ── */}
            <div className="mb-5 flex gap-2 sm:gap-3">
              <button
                onClick={() => setShowManualInput(false)}
                className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded text-xs sm:text-sm font-medium transition-colors
                                    ${!showManualInput ? "bg-[#01788E] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
              >
                Available Slots
              </button>
              <button
                onClick={() => setShowManualInput(true)}
                className={`flex-1 sm:flex-none px-3 sm:px-4 py-2 rounded text-xs sm:text-sm font-medium transition-colors
                                    ${showManualInput ? "bg-[#01788E] text-white" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}
              >
                Custom Date & Time
              </button>
            </div>

            {!showManualInput ? (
              <>
                <h3 className="text-sm sm:text-base font-semibold mb-4 text-gray-800">
                  Which day would you like us to come?
                </h3>

                {availableDays.length === 0 ? (
                  <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded">
                    <FaCalendarAlt className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                    <p className="text-sm font-semibold text-gray-500">
                      No available dates
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      Please check back later for available slots
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Day scroller */}
                    <div className="relative md:max-w-4xl md:mx-auto">
                      <button
                        onClick={() => scroll("left")}
                        className="hidden absolute -left-4 top-1/2 -translate-y-1/2 z-10 h-10 w-10 md:flex items-center justify-center"
                      >
                        <IoIosArrowBack className="text-3xl font-bold" />
                      </button>

                      <div
                        ref={scrollerRef}
                        className="flex gap-2 sm:gap-3 overflow-x-auto no-scrollbar py-2 sm:px-10"
                      >
                        {availableDays.map((day, index) => {
                          const isActive = selectedDay === day.date;
                          return (
                            <div
                              key={`${day.date}-${index}`}
                              onClick={() => setSelectedDay(day.date)}
                              className={`snap-start min-w-20 sm:min-w-[85px] px-2 py-1 rounded border cursor-pointer flex flex-col items-center gap-1 transition
                                                                ${isActive ? "bg-[#B2D7DE] border-transparent shadow" : "bg-white border-gray-200 hover:bg-gray-50"}`}
                            >
                              <div className="text-center py-1.5 sm:py-2">
                                <div className="text-[11px] sm:text-xs text-gray-600">
                                  {day.short.split(",")[0]}
                                </div>
                                <div className="text-[11px] sm:text-xs font-semibold text-gray-800">
                                  {day.short.split(",")[1]?.trim()}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <button
                        onClick={() => scroll("right")}
                        className="hidden absolute right-0 top-1/2 -translate-y-1/2 z-10 h-10 w-10 md:flex items-center justify-center cursor-pointer"
                      >
                        <IoIosArrowForward className="text-3xl font-bold" />
                      </button>
                    </div>

                    {/* Time slots */}
                    {selectedDay && (
                      <>
                        <h3 className="text-sm sm:text-base font-semibold mt-6 sm:mt-8 mb-3 sm:mb-4 text-gray-800">
                          What time would you like us to arrive?
                        </h3>

                        {availableTimes.length === 0 ? (
                          <div className="text-center py-6 border-2 border-dashed border-gray-200 rounded">
                            <FaClock className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                            <p className="text-sm text-gray-500">
                              No time slots available for this date
                            </p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4">
                            {availableTimes.map((timeSlot, index) => (
                              <button
                                key={index}
                                onClick={() => setSelectedTime(timeSlot)}
                                className={`w-full text-left rounded border px-4 sm:px-6 py-3 sm:py-4 transition
                                                                    ${
                                                                      selectedTime ===
                                                                      timeSlot
                                                                        ? "bg-[#E6F6F6] border-teal-300 shadow-sm"
                                                                        : "bg-white border-gray-200 hover:bg-gray-50"
                                                                    }`}
                              >
                                <span className="text-xs sm:text-sm font-medium text-gray-800">
                                  {timeSlot}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </>
                )}
              </>
            ) : (
              <>
                {/* ── Manual Input ── */}
                <h3 className="text-sm sm:text-base font-semibold mb-5 text-gray-800">
                  Choose your preferred date and time
                </h3>

                <div className="space-y-5">
                  {/* Date */}
                  <div>
                    <label className="block text-[11px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                      <div className="flex items-center gap-2">
                        <FaCalendarAlt className="text-[#01788E]" /> Select Date
                      </div>
                    </label>
                    <div className="relative">
                      <input
                        type="date"
                        value={manualDate}
                        onChange={(e) => setManualDate(e.target.value)}
                        min={getTomorrowDate()}
                        className="w-full p-2.5 sm:p-3 pl-10 border border-gray-200 rounded text-sm focus:ring-2 focus:ring-[#01788E]/20 focus:border-[#01788E] outline-none transition-all"
                      />
                      <FaCalendarAlt className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                    </div>
                  </div>

                  {/* Time */}
                  <div>
                    <label className="block text-[11px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                      <div className="flex items-center gap-2">
                        <FaClock className="text-[#01788E]" /> Select Time
                      </div>
                    </label>
                    <div className="relative">
                      <input
                        type="time"
                        value={manualTime}
                        onChange={(e) => setManualTime(e.target.value)}
                        className="w-full p-2.5 sm:p-3 pl-10 border border-gray-200 -xl text-sm focus:ring-2 focus:ring-[#01788E]/20 focus:border-[#01788E] outline-none transition-all"
                      />
                      <FaClock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm" />
                    </div>
                    <p className="mt-1.5 text-[11px] text-gray-400">
                      Our service hours are 8:00 AM – 8:00 PM
                    </p>
                  </div>

                  {/* Info note */}
                  <div
                    className="p-3 sm:p-4 rounded border"
                    style={{
                      background: "rgba(1,120,142,0.05)",
                      borderColor: "rgba(1,120,142,0.2)",
                    }}
                  >
                    <div className="flex items-start gap-2.5">
                      <svg
                        className="w-4 h-4 mt-0.5 shrink-0"
                        style={{ color: "#01788E" }}
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <p
                        className="text-xs sm:text-[13px] leading-relaxed"
                        style={{ color: "#015f70" }}
                      >
                        <span className="font-semibold">Note:</span> Custom
                        dates are subject to availability. We'll contact you
                        within 2 hours to confirm your booking.
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* ── Cancellation note ── */}
            <div className="mt-6 sm:mt-8 p-3 sm:p-4 bg-gray-50 border border-gray-100 rounded flex gap-3 text-xs sm:text-sm text-gray-600">
              <svg
                className="w-4 h-4 text-gray-400 mt-0.5 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
              >
                <path
                  d="M12 9v2m0 4h.01M21 12A9 9 0 1112 3a9 9 0 019 9z"
                  strokeWidth="1.5"
                />
              </svg>
              <div>
                Free cancellation up to 6 hours before your booking start time.{" "}
                <button
                  onClick={() => setModalOpen(true)}
                  className="font-semibold underline"
                  style={{ color: "#01788E" }}
                >
                  View cancellation policy
                </button>
              </div>
            </div>
          </div>
        </div>

 {/* Cancellation Policy  */}
       {modalOpen && (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
    onClick={() => setModalOpen(false)}
  >
    <div
      className="w-full max-w-md bg-white rounded shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Modal header — fixed, never scrolls */}
      <div
        className="h-1 w-full shrink-0"
        style={{ background: "linear-gradient(to right, #01788E, #015f70)" }}
      />
      <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-gray-100 shrink-0">
        <h2 className="text-sm sm:text-base font-semibold text-gray-900">
          Cancellation Policy
        </h2>
        <button
          onClick={() => setModalOpen(false)}
          className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded transition-colors"
        >
          <IoClose className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable area */}
      <div className="overflow-y-auto flex-1 min-h-0">

        {/* Table header */}
        <div className="flex justify-between px-5 sm:px-6 py-3 bg-gray-50 border-b border-gray-100">
          <span className="text-[11px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Type
          </span>
          <span className="text-[11px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Fee
          </span>
        </div>

        {/* Rows */}
        {[
          { label: "Within 15 min of placing the booking", fee: "Free", feeColor: "text-emerald-600" },
          { label: "6+ hours before the booking", fee: "Free", feeColor: "text-emerald-600" },
          { label: "Less than 6 hours before the booking", fee: "100% of price\n(Max AED 150)", feeColor: "text-red-500" },
        ].map(({ label, fee, feeColor }, i) => (
          <div key={i}>
            <div className="flex items-center justify-between px-5 sm:px-6 py-4 gap-4">
              <p className="text-xs sm:text-sm text-gray-700 leading-snug max-w-[60%]">{label}</p>
              <p className={`text-xs sm:text-sm font-semibold text-right whitespace-pre-line ${feeColor}`}>{fee}</p>
            </div>
            {i < 2 && <div className="h-px bg-gray-100 mx-5 sm:mx-6" />}
          </div>
        ))}

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 border-t border-gray-100 bg-gray-50/60">
          <p className="text-[11px] sm:text-xs text-gray-400 leading-relaxed">
            Cancellations must be submitted through the app or by contacting
            support. Refunds are processed within 5–7 business days.
          </p>
        </div>

      </div>
    </div>
  </div>
)}

        <Summery
          serviceTitle={serviceTitle}
          itemSummary={itemSummary}
          totalVatRate={totalVatRate}
          showInput={showInput}
          setShowInput={setShowInput}
          date={getDisplayDate()}
          time={getDisplayTime()}
          address={liveAddress?.displayAddress}
          isValid={isDateTimeSelected()}
          open={open}
          setOpen={setOpen}
        />
      </div>

      {/* ── Mobile bottom bar ── */}
      <div className="lg:hidden fixed bottom-0 left-0 w-full bg-white shadow-[0_-2px_10px_rgba(0,0,0,0.08)] border-t border-gray-200 z-50">
        <div className="flex justify-center px-3 py-2">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setOpen(true)}
              className="cursor-pointer select-none active:scale-[0.98] transition-transform focus:outline-none focus:ring-2 focus:ring-[#01788E]/30 focus:ring-offset-2 rounded px-1"
            >
                  <p className="text-[10px] text-gray-600 font-medium uppercase">View Summary</p>
                   <div className="flex items-center gap-0.5 justify-center">
                       <img src={dirhum} className="w-3.5 h-3.5" alt="" />
                       <span className="text-sm sm:text-base font-bold text-gray-900">
                           {totalAfterDiscount.toFixed(2)}
                       </span>
                       <span className="text-gray-900 text-sm"><IoIosArrowUp /></span>
                   </div> 
            </button>

            <div className="w-[140px]">
              <NextBtn
                disabled={!isDateTimeSelected()}
                onClick={() => {
                  if (!user?.email) {
                    setCassieModalOpen(true);
                  } else {
                    setCassieModalOpen(false);
                    navigate("/confirmation");
                  }
                  return false;
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="hidden lg:block">
        <NextBtn
          disabled={!isDateTimeSelected()}
          onClick={() => {
            if (!user?.email) {
              setCassieModalOpen(true);
            } else {
              setCassieModalOpen(false);
              navigate("/confirmation");
            }
            return false;
          }}
        />
      </div>
    </div>
  );
};

export default DateTime;
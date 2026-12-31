/* eslint-disable no-unused-vars */
import { useState, useCallback, useEffect, useRef } from "react";
import { FaLocationCrosshairs, FaPlus, FaMinus } from "react-icons/fa6";
import { FaSatellite } from "react-icons/fa";
import {
  GoogleMap,
  useJsApiLoader,
  Autocomplete,
} from "@react-google-maps/api";
import NextBtn from "@/features/booking/components/NextBtn.jsx";
import Summery from "@/features/booking/components/Summery.jsx";
import { useSummary } from "@/features/booking/providers/SummaryProvider.jsx";
import ServiceDetails from "@/features/booking/components/ServiceDetails.jsx";
import { useNavigate } from "react-router-dom";
import dirhum from "@/assets/icon/dirhum.png";
import toast from "react-hot-toast";
import { IoIosArrowUp } from "react-icons/io";
import { createPortal } from "react-dom";
import LoadingSpinner from "@/shared/components/LoadingSpinner.jsx";

const containerStyle = { width: "100%", height: "460px" };
const defaultCenter = { lat: 25.2048, lng: 55.2708 };

export default function LocationPicker() {
  const navigate = useNavigate();
  const { isLoaded } = useJsApiLoader({
    googleMapsApiKey: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
    libraries: ["places"],
  });

  const [showMapOverlay, setShowMapOverlay] = useState(true);
  const [isLocationLoading, setIsLocationLoading] = useState(false);

  const {
    itemSummary,
    totalAfterDiscount,
    showInput,
    setShowInput,
    address,
    serviceTitle,
    setMapLongitude,
    setMapLatitude,
    setAddressLocation,
    liveAddress,
    saveAddress,
    setLiveAddress,
    totalVatRate,
    mapLongitude,
    mapLatitude,
  } = useSummary();

  const [selectedAddressId, setSelectedAddressId] = useState(
    liveAddress?.id || null,
  );
  const [currentAddress, setCurrentAddress] = useState(null);
  const [isGettingCurrentAddress, setIsGettingCurrentAddress] = useState(false);
  const [showCurrentAddressOption, setShowCurrentAddressOption] =
    useState(false);
  const [isNextDisabled, setIsNextDisabled] = useState(true);
  const [, setMapAddressSelected] = useState(false);
  const [fromListSelection, setFromListSelection] = useState(false);
  const [selectedPos, setSelectedPos] = useState(defaultCenter);
  const [map, setMap] = useState(null);
  const [autocomplete, setAutocomplete] = useState(null);
  const [mapType, setMapType] = useState("roadmap");
  const [open, setOpen] = useState(false);
  const [showMapForNew, setShowMapForNew] = useState(false);
  const [dropdownRect, setDropdownRect] = useState(null);

  const autocompleteRef = useRef(null);
  const dropdownRef = useRef(null);

  // ─── Close dropdown on outside click ───────────────────────────
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target) &&
        autocompleteRef.current &&
        !autocompleteRef.current.contains(e.target)
      ) {
        setShowCurrentAddressOption(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  // ─── Fresh user → show map ─────────────────────────────────────
  useEffect(() => {
    if (saveAddress.length === 0) {
      setShowMapForNew(true);
      setShowMapOverlay(true);
      setSelectedAddressId(null);
      setIsNextDisabled(true);
    }
  }, [saveAddress]);

useEffect(() => {
    const handleScroll = () => {
        if (showCurrentAddressOption) {
            setShowCurrentAddressOption(false);
        }
    };
    window.addEventListener("scroll", handleScroll, true);
    return () => window.removeEventListener("scroll", handleScroll, true);
}, [showCurrentAddressOption]);

  const getAddressFromLatLng = (lat, lng) => {
    const geocoder = new window.google.maps.Geocoder();
    return new Promise((resolve, reject) => {
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        if (status === "OK" && results[0]) {
          resolve(results[0].formatted_address);
        } else {
          reject("Address not found");
        }
      });
    });
  };

  const handleLocation = useCallback(
    async (pos) => {
      setSelectedPos(pos);
      map?.panTo(pos);
      const addressText = await getAddressFromLatLng(pos.lat, pos.lng);
      setAddressLocation(addressText);
      setMapLatitude(pos.lat);
      setMapLongitude(pos.lng);
      return addressText;
    },
    [map, setAddressLocation, setMapLatitude, setMapLongitude],
  );

  // ─── handleMapClick depends on handleLocation ──────────────────
  const handleMapClick = useCallback(
    async (event) => {
      const pos = {
        lat: event.latLng.lat(),
        lng: event.latLng.lng(),
      };
      await handleLocation(pos);
      setIsNextDisabled(false);
      setMapAddressSelected(true);
      setFromListSelection(false);
      setShowCurrentAddressOption(false);
    },
    [handleLocation],
  );

  const handleAddressSelect = (addr) => {
    setSelectedAddressId(addr.id);
    setLiveAddress(addr);
    if (addr.latitude && addr.longitude) {
      setMapLatitude(addr.latitude);
      setMapLongitude(addr.longitude);
      setAddressLocation(addr.displayAddress);
    }
    setIsNextDisabled(false);
    setFromListSelection(true);
    setShowMapForNew(false);
  };

  const onLoadAutocomplete = (auto) => {
    setAutocomplete(auto);
    // Don't attach manual click listener; handled via JSX onClick
  };

  const onPlaceChanged = async () => {
    if (!autocomplete) return;
    const place = autocomplete.getPlace();
    if (!place.geometry) return;
    const pos = {
      lat: place.geometry.location.lat(),
      lng: place.geometry.location.lng(),
    };
    await handleLocation(pos);
    setIsNextDisabled(false);
    setMapAddressSelected(true);
    setFromListSelection(false);
    setShowCurrentAddressOption(false);
  };

  const getCurrentAddress = async () => {
    setIsGettingCurrentAddress(true);
    try {
      if (!navigator.geolocation) {
        throw new Error("Geolocation is not supported by your browser");
      }
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0,
        });
      });
      const pos = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };
      const geocoder = new window.google.maps.Geocoder();
      const result = await new Promise((resolve, reject) => {
        geocoder.geocode({ location: pos }, (results, status) => {
          if (status === "OK" && results[0])
            resolve(results[0].formatted_address);
          else reject("Could not get address");
        });
      });
      const currentAddr = {
        id: "current-location",
        displayAddress: result,
        latitude: pos.lat,
        longitude: pos.lng,
        type: "Current Location",
        area: "Current Location",
        city: "",
        isCurrentLocation: true,
      };
      setCurrentAddress(currentAddr);
      setSelectedPos(pos);
      map?.panTo(pos);
      setMapLatitude(pos.lat);
      setMapLongitude(pos.lng);
      setAddressLocation(result);
      setIsNextDisabled(false);
      setMapAddressSelected(true);
      setFromListSelection(false);
      setShowCurrentAddressOption(false);
      if (autocomplete?.inputField) autocomplete.inputField.value = result;
      return currentAddr;
    } catch (error) {
      console.error("Error getting current address:", error);
      toast.error(
        "Could not get your current location. Please check your location permissions.",
      );
      return null;
    } finally {
      setIsGettingCurrentAddress(false);
    }
  };

  const handleCurrentAddressClick = async () => {
    const addr = await getCurrentAddress();
    if (addr) {
      setSelectedAddressId(addr.id);
      setLiveAddress(addr);
    }
  };

  const gotoMyLocation = () => {
    navigator.geolocation.getCurrentPosition((position) => {
      const pos = {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };
      handleLocation(pos);
      setIsNextDisabled(false);
      setMapAddressSelected(true);
      setFromListSelection(false);
      setShowCurrentAddressOption(false);
    });
  };

  // ─── handleNextClick — fallback navigate if neither flag set ───
  const handleNextClick = async () => {
    if (showMapForNew) {
      navigate("/address");
      return false;
    }
    if (fromListSelection) {
      navigate("/date-time");
      return false;
    }
    // Map address selected (not from list)
    navigate("/date-time");
    return false;
  };

  if (!isLoaded)
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );

  return (
    <div className="mb-20">
      {!showMapForNew && (
        <div className="mt-10 md:mt-0">
          <ServiceDetails title="Address" currentStep={2} />
        </div>
      )}

      <div className="flex justify-center gap-8 md:mt-5">
        {/* ── Main Card ─────────────────────────────────────────────── */}
        <div className="md:w-[60%] mb-4 w-full overflow-hidden">
          {/* Card Header */}
          <div className={`${showMapForNew? 'px-6 pt-9 md:pt-4 pb-4': 'px-6 pt-1 md:pt-4 pb-4'} border-b border-gray-100`}>
            <h2 className="text-xl font-semibold text-gray-900">
              Where do you need the service?
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Select a saved address or pin a new location on the map
            </p>
          </div>

          {/* ── Saved Addresses View ─────────────────────────────── */}
          {saveAddress.length > 0 && !showMapForNew ? (
            <div className="mx-6 md:mx-9 my-5 space-y-3 bg-white rounded-xl shadow-lg border border-gray-200 overflow-hidden p-4">
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider">
                Saved Addresses
              </h3>

              {saveAddress.map((addr) => {
                const isSelected = selectedAddressId === addr.id;
                return (
                  <div
                    key={addr.id}
                    onClick={() => handleAddressSelect(addr)}
                    className={`
                                            relative flex items-start gap-4 p-4 rounded-xl border border-gray-200 bg-white cursor-pointer
                                            shadow-lg transition-all duration-200 group hover:-translate-y-0.5 hover:bg-gray-50 active:translate-y-0
                                        `}
                  >
                    {/* ── BUG FIX: Radio filled when selected ── */}
                    <div className="mt-0.5 shrink-0">
                      <div
                        className={`
                                                w-5 h-5 rounded-full border-2 flex items-center justify-center
                                                transition-all duration-200
                                                ${
                                                  isSelected
                                                    ? "border-[#01788E] bg-[#01788E]"
                                                    : "border-gray-300 group-hover:border-[#01788E]/60"
                                                }
                                            `}
                      >
                        {isSelected && (
                          <div className="w-2 h-2 rounded-full bg-white" />
                        )}
                      </div>
                    </div>

                    <div className="flex-1 min-w-0">
                      {/* Address type badge */}
                      <span
                        className={`
                                                inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold tracking-wide mb-1.5
                                                bg-gray-100 text-gray-600
                                            `}
                      >
                        {addr.type || "Address"}
                      </span>

                      <p
                        className={`font-semibold text-sm leading-snug truncate
                                                ${isSelected ? "text-gray-900" : "text-gray-700"}`}
                      >
                        {addr.displayAddress}
                      </p>

                      <p className="text-xs text-gray-400 mt-0.5">
                        {addr.area}
                        {addr.city ? `, ${addr.city}` : ""}
                      </p>

                      {addr.buildingName && (
                        <p className="text-xs text-gray-400 mt-0.5">
                          🏢 {addr.buildingName}
                        </p>
                      )}
                    </div>

                    {isSelected && (
                      <div className="shrink-0 flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#01788E]">
                        <svg
                          className="w-4 h-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2.5}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                        Selected
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Add New Address button */}
              <button
                onClick={() => {
                  setShowMapForNew(true);
                  setShowMapOverlay(true);
                  setSelectedAddressId(null);
                  setFromListSelection(false);
                  setIsNextDisabled(true);
                  if (mapLatitude && mapLongitude) {
                    setSelectedPos({ lat: mapLatitude, lng: mapLongitude });
                  }
                }}
                className="
                                    mt-2 w-full flex items-center justify-center gap-2
                                    border border-dashed border-gray-300 rounded-xl bg-white shadow-sm
                                    py-3 text-gray-600 text-sm font-medium
                                    hover:-translate-y-0.5 hover:border-[#01788E] hover:bg-gray-50 hover:text-[#01788E] hover:shadow-md active:translate-y-0
                                    transition-all duration-200
                                "
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gray-100">
                  <FaPlus className="h-3.5 w-3.5 text-[#01788E]" />
                </span>
                Add New Address
              </button>
            </div>
          ) : (
            /* ── Map View ───────────────────────────────────────── */
            <div className="relative">
              {/* Search bar */}
              <div className="px-4 pt-4 pb-3 bg-white z-20 relative">
                <div className="relative" ref={autocompleteRef}>
                  <Autocomplete
                    onLoad={onLoadAutocomplete}
                    onPlaceChanged={onPlaceChanged}
                  >
                    <div className="relative">
                      <svg
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
                        />
                      </svg>
                      <input
                        type="text"
                        placeholder="Search for your address…"
                        className="
                                                    w-full pl-10 pr-4 py-2.5 text-sm
                                                    border border-gray-200 rounded
                                                    focus:outline-none focus:ring-2 focus:ring-[#01788E]/30 focus:border-[#01788E]
                                                    transition-all
                                                "
                        onClick={() => {
    setShowMapOverlay(false);
    const rect = autocompleteRef.current?.getBoundingClientRect();
    setDropdownRect(rect);
    setShowCurrentAddressOption(true);
}}
                      />
                    </div>
                  </Autocomplete>

                  {/* Current location dropdown */}
{showCurrentAddressOption && dropdownRect && createPortal(
    <div
        ref={dropdownRef}
        className="fixed bg-white border border-gray-200 rounded shadow-lg overflow-hidden"
        style={{
            zIndex: 99999,
            top: dropdownRect.bottom + 4,
            left: dropdownRect.left,
            width: dropdownRect.width,
        }}
    >
        <button
            onClick={handleCurrentAddressClick}
            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[#01788E]/5 transition-colors text-left"
        >
            <div className="w-8 h-8 rounded-full bg-[#01788E]/10 flex items-center justify-center shrink-0">
                {isGettingCurrentAddress ? (
                    <LoadingSpinner size="xs" />
                ) : (
                    <FaLocationCrosshairs className="text-[#01788E] w-3.5 h-3.5" />
                )}
            </div>
            <div>
                <p className="text-sm font-medium text-gray-800">Use Current Location</p>
                <p className="text-xs text-gray-500">
                    {isGettingCurrentAddress ? "Detecting your location…" : "Detect via GPS"}
                </p>
            </div>
        </button>
    </div>,
    document.body
)}
                </div>
              </div>

              {/* Map container */}
              <div className="relative">
                <GoogleMap
                  mapContainerStyle={containerStyle}
                  center={selectedPos}
                  zoom={15}
                  onLoad={setMap}
                  onClick={handleMapClick}
                  mapTypeId={mapType}
                  options={{
                    disableDefaultUI: true,
                    zoomControl: false,
                    mapTypeControl: false,
                    fullscreenControl: false,
                    streetViewControl: false,
                    keyboardShortcuts: false,
                    gestureHandling: "greedy",
                    scrollwheel: false,
                  }}
                >
                  <img
                    // src="https://servicemarket.com/dist/images/map-marker.svg"
                    src="https://i.postimg.cc/yYL8WmWL/Chat-GPT-Image-Mar-12-2026-10-47-03-AM-removebg-preview.png"
                    alt="center marker"
                    className="pointer-events-none"
                    style={{
                      position: "absolute",
                      top: "50%",
                      left: "50%",
                      transform: "translate(-50%, -100%)",
                      width: "80px",
                      height: "85px",
                      zIndex: 20,
                    }}
                  />
                </GoogleMap>

                {/* Map controls */}
                <div className="absolute top-3 right-3 z-20 flex flex-col gap-1.5">
                  {[
                    {
                      icon: <FaPlus className="w-3 h-3" />,
                      action: () => map?.setZoom(map.getZoom() + 1),
                      title: "Zoom in",
                    },
                    {
                      icon: <FaMinus className="w-3 h-3" />,
                      action: () => map?.setZoom(map.getZoom() - 1),
                      title: "Zoom out",
                    },
                    {
                      icon: <FaLocationCrosshairs className="w-3 h-3" />,
                      action: gotoMyLocation,
                      title: "My location",
                    },
                    {
                      icon: <FaSatellite className="w-3 h-3" />,
                      action: () =>
                        setMapType(
                          mapType === "roadmap" ? "hybrid" : "roadmap",
                        ),
                      title: "Toggle satellite",
                    },
                  ].map(({ icon, action, title }) => (
                    <button
                      key={title}
                      onClick={action}
                      title={title}
                      className="
                                                w-8 h-8 bg-white rounded-lg shadow-md
                                                flex items-center justify-center
                                                text-gray-600 hover:text-[#01788E]
                                                hover:shadow-lg transition-all duration-150
                                                border border-gray-100
                                            "
                    >
                      {icon}
                    </button>
                  ))}
                </div>

                {/* Location permission overlay */}
                {showMapForNew && showMapOverlay && (
                  <div className="absolute inset-0 z-30 bg-black/50 backdrop-blur-[2px] flex items-center justify-center">
                    <div className="bg-white rounded p-6 w-[85%] max-w-xs text-center shadow-2xl">
                      <div className="w-14 h-14 bg-[#01788E]/10 rounded-full flex items-center justify-center mx-auto mb-4">
                        <FaLocationCrosshairs className="text-[#01788E] text-2xl" />
                      </div>
                      <h3 className="text-base font-semibold text-gray-900 mb-1">
                        Use your current location?
                      </h3>
                      <p className="text-xs text-gray-500 mb-5 leading-relaxed">
                        We can automatically detect your location to make
                        address entry faster.
                      </p>
                      <div className="flex gap-2">
                        <button
                          disabled={isLocationLoading}
                          onClick={async () => {
                            try {
                              setIsLocationLoading(true);
                              await getCurrentAddress();
                              setShowMapOverlay(false);
                            } catch (error) {
                              toast.error("Location permission denied");
                            } finally {
                              setIsLocationLoading(false);
                            }
                          }}
                          className={`
                                                        flex-1 py-2.5 rounded text-sm font-semibold
                                                        flex items-center justify-center gap-2
                                                        transition-all duration-200
                                                        ${
                                                          isLocationLoading
                                                            ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                                            : "bg-[#01788E] text-white hover:bg-[#015f72] active:scale-[0.98]"
                                                        }
                                                    `}
                        >
                          {isLocationLoading ? (
                            <>
                              <LoadingSpinner size="xs" className="text-gray-400" />
                              Detecting…
                            </>
                          ) : (
                            <>
                              <FaLocationCrosshairs className="w-3.5 h-3.5" />
                              Use Location
                            </>
                          )}
                        </button>
                        <button
                          disabled={isLocationLoading}
                          onClick={() => setShowMapOverlay(false)}
                          className="
                                                        flex-1 py-2.5 rounded text-sm font-medium
                                                        border border-gray-200 text-gray-600
                                                        hover:bg-gray-50 active:scale-[0.98]
                                                        disabled:opacity-40 transition-all duration-200
                                                    "
                        >
                          Skip
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Back to saved addresses */}
              {saveAddress.length > 0 && (
                <div className="px-4 py-3 border-t border-gray-100">
                  <button
                    onClick={() => {
                      setShowMapForNew(false);
                      setShowMapOverlay(false);
                    }}
                    className="flex items-center gap-1.5 text-sm text-[#01788E] font-medium hover:underline"
                  >
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                    Back to saved addresses
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <Summery
          serviceTitle={serviceTitle}
          address={address}
          itemSummary={itemSummary}
          totalVatRate={totalVatRate}
          showInput={showInput}
          setShowInput={setShowInput}
          liveAddress={liveAddress}
          isValid={!isNextDisabled}
          open={open}
          setOpen={setOpen}
        />
      </div>

      {/* Mobile bottom bar */}
      <div className="lg:hidden fixed bottom-0 left-0 w-full bg-white shadow-[0_-2px_10px_rgba(0,0,0,0.08)] border-t border-gray-200 z-50">
        <div className="flex justify-center px-3 py-2">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setOpen(true)}
              className="cursor-pointer select-none active:scale-[0.98] transition-transform focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 rounded-lg px-1"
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
              <NextBtn disabled={isNextDisabled} onClick={handleNextClick} />
            </div>
          </div>
        </div>
      </div>

      <div className="hidden lg:block">
        <NextBtn disabled={isNextDisabled} onClick={handleNextClick} />
      </div>
    </div>
  );
};
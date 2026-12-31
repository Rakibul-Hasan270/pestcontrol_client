import { useState, useEffect } from "react";
import { IoAddSharp } from "react-icons/io5";
import { MdOutlineArrowBack } from "react-icons/md";
import { IoClose } from "react-icons/io5";
import dirhum from "@/assets/icon/dirhum.png"
import { useItem } from "@/features/booking/providers/ItemProvider.jsx";

const ContentModal = ({ setShowModal, property }) => {
    const [quantities, setQuantities] = useState({});
    const { addItem, removeItem } = useItem();
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);

    // Restore previously added items from localStorage on modal open
    useEffect(() => {
        const savedItems = JSON.parse(localStorage.getItem("item")) || [];
        const initialQuantities = {};
        savedItems.forEach((id) => {
            initialQuantities[id] = 1;
        });
        setQuantities(initialQuantities);
    }, []);

    const handleAdd = (id) => {
        setQuantities((prev) => ({ ...prev, [id]: 1 }));
        addItem(id);
    };

    const handleRemove = (id) => {
        setQuantities((prev) => {
            const updated = { ...prev };
            delete updated[id];
            return updated;
        });
        removeItem(id);
    };

    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = ''; };
    }, []);

    if (!property) {
        return (
            <div className="fixed inset-0 text-[#5D4F52] bg-black/70 flex items-center justify-center z-50 p-4">
                <div className="bg-white p-6 rounded-lg shadow-xl max-w-sm w-full text-center">
                    <p className="text-gray-600 mb-4">No property data found.</p>
                    <button
                        onClick={() => setShowModal(false)}
                        className="w-full px-4 py-3 bg-[#01788E] text-white rounded-lg font-medium hover:bg-[#016379] transition-colors"
                    >
                        Close
                    </button>
                </div>
            </div>
        );
    }

    const handelDetails = (item) => {
        setSelectedItem(item);
        setShowDetailModal(true);
    };

    const closeDetailModal = () => {
        setShowDetailModal(false);
        setSelectedItem(null);
    };

    const items = Array.isArray(property.propertyItems) ? property.propertyItems : [];
    return (
        <>
            <div className="fixed inset-0 bg-black/70 z-99 flex md:items-center md:justify-center">
                <div className="absolute inset-0" onClick={() => setShowModal(false)} />

                {/* Modal panel */}
                <div
                    className="bg-white w-full md:max-w-2xl md:rounded-xl shadow-2xl
                               fixed bottom-0 md:static
                               flex flex-col
                               h-[70vh] md:h-[90vh]
                               z-10"
                    onClick={(e) => e.stopPropagation()}
                >
                    {/* ── Header ── */}
                    <div className="shrink-0 border-b border-gray-200 md:rounded-t-xl px-4 sm:px-6 py-4">
                        <div className="flex items-center justify-between gap-2">
                            <button
                                onClick={() => setShowModal(false)}
                                className="text-gray-400 hover:text-gray-600 p-1 transition-colors shrink-0"
                            >
                                <MdOutlineArrowBack className="w-6 h-6" />
                            </button>
                            <h2 className="text-base sm:text-lg font-semibold text-gray-800 flex-1 text-center truncate">
                                {property.title}
                            </h2>
                            {/* spacer to keep title centered */}
                            <div className="w-7 shrink-0" />
                        </div>
                    </div>

                    {/* ── Items List — scrollable ── */}
                    <div className="flex-1 overflow-y-auto px-6 md:px-8">
                        {items.length > 0 ? (
                            <div className="space-y-0">
                                {items.map((item) => {
                                    const itemId = item.id || item._id;
                                    const qty = quantities[itemId] || 0;
                                    return (
                                        <div
                                            key={itemId}
                                            className="border-b border-gray-200 py-4 last:border-b-0"
                                        >
                                            <div className="flex gap-4">
                                                {/* Image */}
                                                <div
                                                    onClick={() => handelDetails(item)}
                                                    className="shrink-0 cursor-pointer"
                                                >
                                                    <img
                                                        src={item.image}
                                                        alt={item.title}
                                                        className="w-[78px] h-[78px] object-cover rounded"
                                                    />
                                                </div>

                                                {/* Content */}
                                                <div className="flex-1 min-w-0">
                                                    <div
                                                        onClick={() => handelDetails(item)}
                                                        className="cursor-pointer"
                                                    >
                                                        <h3 className="text-[14px] sm:text-base font-medium line-clamp-1 text-gray-800">
                                                            {item.title}
                                                        </h3>
                                                        <p className="text-gray-800 text-[12px] sm:text-sm mt-1 line-clamp-2">
                                                            {item.description}
                                                        </p>
                                                    </div>

                                                    <div className="flex justify-between mt-3">
                                                        {/* Price */}
                                                        <div className="flex items-center justify-center gap-0 mb-3">
                                                            <img className="h-3.5 w-4 mt-0.5" src={dirhum} alt="AED" />
                                                            <span className="text-sm sm:text-base font-semibold text-gray-700">
                                                                {item.price?.toLocaleString?.() ?? item.price}
                                                            </span>
                                                        </div>

                                                        {/* Add btn */}
                                                        {qty === 0 ? (
                                                            <button
                                                                onClick={() => handleAdd(itemId)}
                                                                className="border border-[#01788E] text-[#01788E] px-2.5 py-0.5 rounded flex items-center gap-1 font-normal text-[12px] cursor-pointer hover:bg-[#01788E]/5 transition-colors"
                                                            >
                                                                <span>Add</span>
                                                                <IoAddSharp className="text-[15px]" />
                                                            </button>
                                                        ) : (
                                                            <div className="flex items-center gap-2">
                                                                <button
                                                                    onClick={() => handleRemove(itemId)}
                                                                    className="w-7 h-7 flex justify-center items-center pb-1
                                                                 border border-[#01788E] rounded-full text-[#01788E] transition-colors text-lg cursor-pointer"
                                                                >
                                                                    −
                                                                </button>
                                                                <span className="font-semibold text-gray-800 text-sm sm:text-base w-5 text-center">
                                                                    {qty}
                                                                </span>

                                                                <button
                                                                    className="w-7 h-7 flex justify-center items-center pb-1
                                                                 border border-[#01788E] rounded-full text-[#01788E] transition-colors text-lg cursor-pointer"
                                                                    title="Maximum quantity reached"
                                                                >
                                                                    +
                                                                </button>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-full py-12 text-center">
                                <div className="text-5xl mb-4">📭</div>
                                <p className="text-gray-500 text-base font-medium">No options available</p>
                                <p className="text-gray-400 text-sm mt-1">Check back later for new options</p>
                            </div>
                        )}
                    </div>

                    {/* ── Footer ── */}
                    <div className="shrink-0 border-t border-gray-100 md:rounded-b-xl px-4 sm:px-6 py-3">
                        <button
                            onClick={() => setShowModal(false)}
                            className="w-full bg-red-500 hover:bg-red-600 cursor-pointer active:scale-[0.98] text-white font-semibold py-3 rounded text-sm sm:text-base tracking-wide transition-all duration-200"
                        >
                            Continue
                        </button>
                    </div>
                </div>
            </div>

            {/* ── Detail Modal ── */}
            {showDetailModal && selectedItem && (
                <div
                    className="fixed inset-0 bg-black/50 flex items-center justify-center z-999 p-4"
                    onClick={closeDetailModal}
                >
                    <div
                        className="bg-white rounded shadow-2xl w-full max-w-md md:max-w-[560px] max-h-[80vh] md:max-h-[88vh] flex flex-col relative overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Close Button */}
                        <button
                            onClick={closeDetailModal}
                            className="absolute top-3 right-3 z-10 bg-white/90 rounded-full w-8 h-8 flex items-center justify-center text-gray-500 hover:text-gray-800 shadow-sm transition-colors"
                        >
                            <IoClose className="w-4 h-4" />
                        </button>

                        {/* Hero Image */}
                        <div
                            className="h-44 sm:h-52 bg-cover bg-center shrink-0"
                            style={{ backgroundImage: `url(${selectedItem.image})` }}
                        />

                        {/* Scrollable Content */}
                        <div className="flex-1 overflow-y-auto">
                            <div className="p-4 sm:p-6">
                                {/* Title + Price */}
                                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-3">
                                    <h2 className="text-base sm:text-lg font-semibold text-gray-800">
                                        {selectedItem.title}
                                    </h2>
                                    <span className="flex items-center gap-1 text-base sm:text-lg font-bold text-gray-800 shrink-0">
                                        {selectedItem.price}
                                        <img src={dirhum} alt="AED" className="w-4 h-4 sm:w-5 sm:h-5" />
                                    </span>
                                </div>

                                {/* Description */}
                                <p className="text-sm text-gray-500 leading-relaxed mb-4">
                                    {selectedItem.description}
                                </p>

                                {/* What's Included */}
                                {[selectedItem.feature1, selectedItem.feature2, selectedItem.feature3, selectedItem.feature4].some(Boolean) && (
                                    <>
                                        <hr className="border-gray-100 mb-4" />
                                        <h3 className="text-sm sm:text-base font-bold text-gray-800 mb-3">
                                            What&apos;s included
                                        </h3>
                                        <div className="space-y-2.5">
                                            {[selectedItem.feature1, selectedItem.feature2, selectedItem.feature3, selectedItem.feature4]
                                                .filter(Boolean)
                                                .map((feat, i) => (
                                                    <div key={i} className="flex items-start gap-2.5">
                                                        <div className="mt-1.5 w-2.5 h-2.5 border border-gray-400 rounded-full shrink-0" />
                                                        <p className="text-sm text-gray-600 leading-snug">{feat}</p>
                                                    </div>
                                                ))}
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>

                        {/* Footer */}
                        <div className="shrink-0 border-t border-gray-100 px-4 sm:px-6 py-2.5">
                            {/* Quantity row */}
                            <div className="flex items-center justify-center gap-4 sm:gap-6 mb-4">
                                <button
                                    onClick={() => handleRemove(selectedItem.id || selectedItem._id)}
                                    className="w-7 h-7 flex justify-center items-center pb-1
                                                                 border border-[#01788E] rounded-full text-[#01788E] transition-colors text-lg cursor-pointer"
                                >
                                    −
                                </button>
                                <span className="text-base sm:text-lg font-semibold w-8 text-center">
                                    {quantities[selectedItem.id || selectedItem._id] || 0}
                                </span>
                                <button
                                    disabled
                                    className="w-7 h-7 flex justify-center items-center pb-1
                                                                 border border-[#01788E] rounded-full text-[#01788E] transition-colors text-lg cursor-pointercursor-not-allowed"
                                    title="Maximum quantity reached"
                                >
                                    +
                                </button>
                            </div>

                            {/* Add to basket button */}
                            {(() => {
                                const iid = selectedItem.id || selectedItem._id;
                                const inCart = !!quantities[iid];
                                return (
                                    <button
                                        onClick={() => {
                                            if (!inCart) handleAdd(iid);
                                            closeDetailModal();
                                        }}
                                        className={`w-full sm:w-[305px] mx-auto py-1.5 flex items-center justify-center gap-1.5 border font-semibold rounded transition-colors text-sm sm:text-base
                                            ${inCart
                                                ? 'border-gray-300 text-gray-400 cursor-default'
                                                : 'border-[#01788E] text-[#01788E] hover:bg-[#01788E]/5 cursor-pointer'}`}
                                    >
                                        <span className="text-lg font-medium">+</span>
                                        {inCart ? 'Already Added' : 'Add To Basket'}
                                    </button>
                                );
                            })()}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default ContentModal;
const CHANNEL_NAME = "mpc-ziina-payment-status";
let channel;

const getChannel = () => {
    if (typeof window === "undefined" || !("BroadcastChannel" in window)) return null;
    if (!channel) channel = new BroadcastChannel(CHANNEL_NAME);
    return channel;
};

export const publishPaymentStatus = (message) => {
    getChannel()?.postMessage(message);
};

export const subscribePaymentStatus = (listener) => {
    const paymentChannel = getChannel();
    if (!paymentChannel) return () => {};

    const handleMessage = (event) => listener(event.data);
    paymentChannel.addEventListener("message", handleMessage);

    return () => paymentChannel.removeEventListener("message", handleMessage);
};

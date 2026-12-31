import { lazy, Suspense } from "react";
import { createBrowserRouter } from "react-router-dom";
import axiosSecure from "@/shared/utils/axiosSecure.js";
import ProtectedRouteUser from "@/app/routes/ProtectedRouteUser.jsx";
import ProtectedRouteAdmin from "@/app/routes/ProtectedRouteAdmin.jsx";
import ScrollToTop from "@/shared/components/ScrollToTop.jsx";
import LoadingSpinner from "@/shared/components/LoadingSpinner.jsx";

const Main = lazy(() => import("@/layouts/Main.jsx"));
const Home = lazy(() => import("@/features/services/pages/Home.jsx"));
const Address = lazy(() => import("@/features/booking/pages/Address/Address.jsx"));
const DateTime = lazy(() => import("@/features/booking/pages/DateTime/DateTime.jsx"));
const Confirmation = lazy(() => import("@/features/booking/pages/Confirmation/Confirmation.jsx"));
const UserDashboard = lazy(() => import("@/layouts/UserDashboard.jsx"));
const UserBooking = lazy(() => import("@/features/user/pages/UserBooking.jsx"));
const UserProfile = lazy(() => import("@/features/user/pages/UserProfile.jsx"));
const BookingSuccess = lazy(() => import("@/features/booking/pages/BookingSuccess/BookingSuccess.jsx"));
const SavedLocations = lazy(() => import("@/features/user/pages/SaveLocations.jsx"));
const MyWallet = lazy(() => import("@/features/user/pages/MyWallet.jsx"));
const DeleteAccount = lazy(() => import("@/features/user/pages/DeleteAccount.jsx"));
const BookingDetails = lazy(() => import("@/features/booking/pages/BookingDetails/BookingDetails.jsx"));
const AddServices = lazy(() => import("@/features/admin/pages/AddServices.jsx"));
const AdminBooking = lazy(() => import("@/features/admin/pages/AdminBooking.jsx"));
const AddServiceType = lazy(() => import("@/features/admin/pages/AddServiceType.jsx"));
const AddPropertyType = lazy(() => import("@/features/admin/pages/AddPropertyType.jsx"));
const AddPropertyItem = lazy(() => import("@/features/admin/pages/AddPropertyItem.jsx"));
const AdminDateTime = lazy(() => import("@/features/admin/pages/AdminDateTime.jsx"));
const LocationPicker = lazy(() => import("@/features/booking/pages/LocationPicker/LocationPicker.jsx"));
const AddPromoCode = lazy(() => import("@/features/admin/pages/AddPromoCode.jsx"));
const UserManagement = lazy(() => import("@/features/admin/pages/UserManagement.jsx"));
const PaymentSuccess = lazy(() => import("@/features/payment/components/PaymentSuccess.jsx"));
const PaymentCancelled = lazy(() => import("@/features/payment/components/PaymentCancelled.jsx"));

const withLoading = (element) => (
    <Suspense fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
            <LoadingSpinner size="lg" label="Loading page" />
        </div>
    }>
        {element}
    </Suspense>
);

export const router = createBrowserRouter([
    {
        path: '/',
        element: withLoading(
            <>
                <ScrollToTop />
                <Main />
            </>
        ),
        children: [
            { path: '/', element: withLoading(<Home />) },
            { path: 'location', element: withLoading(<ProtectedRouteUser><LocationPicker /></ProtectedRouteUser>) },
            { path: 'address', element: withLoading(<ProtectedRouteUser><Address /></ProtectedRouteUser>) },
            { path: 'date-time', element: withLoading(<ProtectedRouteUser><DateTime /></ProtectedRouteUser>) },
            { path: 'confirmation', element: withLoading(<ProtectedRouteUser><Confirmation /></ProtectedRouteUser>) },
            { path: 'booking-success', element: withLoading(<ProtectedRouteUser><BookingSuccess /></ProtectedRouteUser>) },
            {
                path: "/booking-details/:id",
                element: withLoading(<ProtectedRouteUser><BookingDetails /></ProtectedRouteUser>),
                loader: async ({ params }) => {
                    const res = await axiosSecure.get(`/booking/${params.id}`);
                    return res.data;
                }
            },
        ]
    },
    {
        path: 'dashboard',
        element: withLoading(<ProtectedRouteUser><UserDashboard /></ProtectedRouteUser>),
        children: [
            { path: 'booking', element: withLoading(<ProtectedRouteUser><UserBooking /></ProtectedRouteUser>) },
            { path: 'profile', element: withLoading(<ProtectedRouteUser><UserProfile /></ProtectedRouteUser>) },
            { path: 'saved-locations', element: withLoading(<ProtectedRouteUser><SavedLocations /></ProtectedRouteUser>) },
            // { path: 'payment-methods', element: <ProtectedRouteUser> <PaymentMethods /></ProtectedRouteUser> },
            { path: 'wallet', element: withLoading(<ProtectedRouteUser><MyWallet /></ProtectedRouteUser>) },
            { path: 'delete-account', element: withLoading(<ProtectedRouteUser><DeleteAccount /></ProtectedRouteUser>) },
            // { path: 'invite-friend', element: <ProtectedRouteUser><InviteFriend /></ProtectedRouteUser> },
            { path: 'payment-success', element: withLoading(<ProtectedRouteUser><PaymentSuccess /></ProtectedRouteUser>) },
            { path: 'payment-cancel', element: withLoading(<ProtectedRouteUser><PaymentCancelled /></ProtectedRouteUser>) },

            // admin routes 
            { path: 'add-services', element: withLoading(<ProtectedRouteAdmin><AddServices /></ProtectedRouteAdmin>) },
            { path: 'admin-booking', element: withLoading(<ProtectedRouteAdmin><AdminBooking /></ProtectedRouteAdmin>) },
            { path: 'add-service-type', element: withLoading(<ProtectedRouteAdmin><AddServiceType /></ProtectedRouteAdmin>) },
            { path: 'add-property-type', element: withLoading(<ProtectedRouteAdmin><AddPropertyType /></ProtectedRouteAdmin>) },
            { path: 'add-property-item', element: withLoading(<ProtectedRouteAdmin><AddPropertyItem /></ProtectedRouteAdmin>) },
            { path: 'add-promo-code', element: withLoading(<ProtectedRouteAdmin><AddPromoCode /></ProtectedRouteAdmin>) },
            { path: 'admin-date-time', element: withLoading(<ProtectedRouteAdmin><AdminDateTime /></ProtectedRouteAdmin>) },
            { path: 'user-management', element: withLoading(<ProtectedRouteAdmin><UserManagement /></ProtectedRouteAdmin>) },
        ]
    }
]);
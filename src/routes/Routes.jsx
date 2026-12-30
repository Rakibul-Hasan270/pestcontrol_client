import { lazy, Suspense } from "react";
import { createBrowserRouter } from "react-router-dom";
import axiosSecure from "../utils/axiosSecure";
import ProtectedRouteUser from "./ProtectedRouteUser";
import ProtectedRouteAdmin from "./ProtectedRouteAdmin";
import ScrollToTop from "../components/ScrollToTop/ScrollToTop";
import LoadingSpinner from "../components/LoadingSpinner/LoadingSpinner";

const Main = lazy(() => import("../layout/Main"));
const Home = lazy(() => import("./pages/Home/Home/Home"));
const Address = lazy(() => import("./pages/Address/Address"));
const DateTime = lazy(() => import("./pages/DateTime/DateTime"));
const Confirmation = lazy(() => import("./pages/Confirmation/Confirmation"));
const UserDashboard = lazy(() => import("../layout/UserDashboard"));
const UserBooking = lazy(() => import("../UserDashboard/UserBooking"));
const UserProfile = lazy(() => import("../UserDashboard/UserProfile"));
const BookingSuccess = lazy(() => import("./pages/BookingSuccess/BookingSuccess"));
const SavedLocations = lazy(() => import("../UserDashboard/SaveLocations"));
const MyWallet = lazy(() => import("../UserDashboard/MyWallet"));
const DeleteAccount = lazy(() => import("../UserDashboard/DeleteAccount"));
const BookingDetails = lazy(() => import("./pages/BookingDetails/BookingDetails"));
const AddServices = lazy(() => import("../AdminDashboard/AddServices"));
const AdminBooking = lazy(() => import("../AdminDashboard/AdminBooking"));
const AddServiceType = lazy(() => import("../AdminDashboard/AddServiceType"));
const AddPropertyType = lazy(() => import("../AdminDashboard/AddPropertyType"));
const AddPropertyItem = lazy(() => import("../AdminDashboard/AddPropertyItem"));
const AdminDateTime = lazy(() => import("../AdminDashboard/AdminDateTime"));
const LocationPicker = lazy(() => import("./pages/LocationPicker/LocationPicker"));
const AddPromoCode = lazy(() => import("../AdminDashboard/AddPromoCode"));
const UserManagement = lazy(() => import("../AdminDashboard/UserManagement"));
const PaymentSuccess = lazy(() => import("../components/PaymentSuccess/PaymentSuccess"));
const PaymentCancelled = lazy(() => import("../components/PaymentCancelled/PaymentCancelled"));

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
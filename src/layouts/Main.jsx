import { Outlet } from "react-router-dom";
import Navbar from "@/shared/components/Navbar.jsx";
import LoginModal from "@/shared/components/LoginModal.jsx";
import CassieModal from "@/shared/components/CassieModal.jsx";
import { useSummary } from "@/features/booking/providers/SummaryProvider.jsx";

const Main = () => {
    const { loginModalOpen, setLoginModalOpen, cassieModalOpen, setCassieModalOpen } = useSummary();

    return (
        <div className="mx-auto bg-white text-gray-600">
            <Navbar></Navbar>
            <div className="max-w-[1000px] mx-auto">
                <Outlet></Outlet>
            </div>
            {/* <Footer></Footer> */}

            <LoginModal
                open={loginModalOpen}
                onClose={() => setLoginModalOpen(false)}
            />

            <CassieModal
                open={cassieModalOpen}
                onClose={() => setCassieModalOpen(false)}
            />
        </div>
    );
};

export default Main;
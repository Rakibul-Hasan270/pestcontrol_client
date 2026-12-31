/* eslint-disable no-unused-vars */
import { FaCalendarAlt, FaUsers } from "react-icons/fa";
import { MdDeleteSweep, MdMenu } from "react-icons/md";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import logo from "@/assets/logo/logo.png";
import { FaUser } from "react-icons/fa";
import { FaLocationDot } from "react-icons/fa6";
import { FaWallet } from "react-icons/fa6";
import { RiLogoutCircleLine } from "react-icons/ri";
import { RiMacbookFill } from "react-icons/ri";
import { SiServerless } from "react-icons/si";
import { LuProportions } from "react-icons/lu";
import { MdWatchLater } from "react-icons/md";
import { SiProton } from "react-icons/si";
import useAuth from "@/features/auth/hooks/useAuth.jsx";
import { useState } from "react";
import { RiDeleteBin5Fill } from "react-icons/ri";


const UserDashboard = () => {
    const { user, logOut } = useAuth();
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const navigate = useNavigate();
    const role = user?.role;

    const closeDrawer = () => {
        const drawerCheckbox = document.getElementById('dashboard-drawer');
        if (drawerCheckbox && window.innerWidth < 1024) {
            drawerCheckbox.checked = false;
        }
    };

    const handleLogout = () => {
        logOut();
        navigate("/");
        closeDrawer();
    };

    const handleNavClick = () => closeDrawer();

    // ── Reusable NavLink factory ──────────────────────────────────────────────
    const SideNavLink = ({ to, icon: Icon, label }) => (
        <li className="list-none">
            <NavLink
                to={to}
                onClick={handleNavClick}
                className={({ isActive }) =>
                    `relative flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium transition-all duration-150
                    ${isActive
                        ? "text-[#01788E] font-semibold bg-[#01788E]/8 border-l-[3px] border-[#01788E]"
                        : "text-gray-600 hover:text-[#01788E] hover:bg-gray-50 border-l-[3px] border-transparent"
                    }`
                }
            >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
            </NavLink>
        </li>
    );

    // ── Nav item groups ───────────────────────────────────────────────────────
    const userNavGroups = [
        {
            label: "Bookings",
            items: [
                { to: "/dashboard/booking", icon: FaCalendarAlt, label: "My Bookings" },
            ],
        },
        {
            label: "My account",
            items: [
                { to: "/dashboard/profile", icon: FaUser, label: "My Profile" },
                { to: "/dashboard/saved-locations", icon: FaLocationDot, label: "Saved Locations" },
            ],
        },
        {
            label: "Payments",
            items: [
                { to: "/dashboard/wallet", icon: FaWallet, label: "My Wallet" },
            ],
        },
        {
            label: "Account settings",
            items: [
                { to: "/dashboard/delete-account", icon: RiDeleteBin5Fill, label: "Delete Account" },
            ],
        },
    ];

    const adminNavGroups = [
        {
            label: "Operations",
            items: [
                { to: "/dashboard/admin-booking", icon: RiMacbookFill, label: "Booking" },
                { to: "/dashboard/admin-date-time", icon: MdWatchLater, label: "Date & Time Slot" },
            ],
        },
        {
            label: "Administration",
            items: [
                { to: "/dashboard/user-management", icon: FaUsers, label: "User Management" },
                { to: "/dashboard/add-promo-code", icon: SiProton, label: "Promo Codes" },
            ],
        },
    ];
    const serviceNavItems = [
        { to: "/dashboard/add-services", icon: FaCalendarAlt, label: "Services" },
        { to: "/dashboard/add-service-type", icon: SiServerless, label: "Service Type" },
        { to: "/dashboard/add-property-type", icon: LuProportions, label: "Property Type" },
        { to: "/dashboard/add-property-item", icon: FaCalendarAlt, label: "Property Item" },
    ];

    // ── Sidebar content ───────────────────────────────────────────────────────
    const SidebarContent = () => (
        <div className="flex flex-col h-full min-h-screen">
            {/* Logo */}
            <div className="px-4 pt-6 pb-4 border-b border-gray-100">
                <Link to="/" onClick={handleNavClick}>
                    <img src={logo} alt="logo" className="w-40 mx-auto" />
                </Link>

                {/* User badge */}
                <div className="mt-4 flex items-center gap-2.5 p-2.5 bg-[#01788E]/5 rounded-xl border border-[#01788E]/10">
                    <div className="w-8 h-8 rounded-full bg-[#01788E]/10 flex items-center justify-center shrink-0">
                        <FaUser className="w-3.5 h-3.5 text-[#01788E]" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-[10px] font-bold text-[#01788E] uppercase tracking-wider truncate">
                            {role === 'SUPER_ADMIN' ? 'Super Admin' : role === 'ADMIN' ? 'Admin' : 'User'}
                        </p>
                        <p className="text-[11px] font-semibold text-gray-500 truncate">
                            {user?.firstName || ''}
                        </p>
                        <p className="text-[9px] text-gray-400 truncate">
                            {user?.email || ''}
                        </p>
                    </div>
                </div>
            </div>

            {/* Nav links */}
            <nav className="flex-1 py-3 overflow-y-auto">
                {role === 'USER' && (
                    <p className="px-4 mb-1 text-[9px] font-bold text-gray-400 uppercase tracking-widest">
                        My Account
                    </p>
                )}

                <ul className="space-y-0.5">
                    {role === 'USER' && userNavGroups.map((group, index) => (
                        <li
                            key={group.label}
                            className={`list-none ${index > 0 ? "mt-2 border-t border-gray-100 pt-3" : ""}`}
                        >
                            <p className="px-4 pb-1 text-[9px] font-bold uppercase tracking-[0.16em] text-gray-400">
                                {group.label}
                            </p>
                            <ul className="space-y-0.5">
                                {group.items.map(item => <SideNavLink key={item.to} {...item} />)}
                            </ul>
                        </li>
                    ))}

                    {(role === 'ADMIN' || role === 'SUPER_ADMIN') && (
                        <>
                            {adminNavGroups.slice(0, 1).map(group => (
                                <li key={group.label} className="list-none">
                                    <p className="px-4 pb-1 pt-1 text-[9px] font-bold uppercase tracking-[0.16em] text-gray-400">
                                        {group.label}
                                    </p>
                                    <ul className="space-y-0.5">
                                        {group.items.map(item => <SideNavLink key={item.to} {...item} />)}
                                    </ul>
                                </li>
                            ))}

                            <li className="list-none mt-2 border-t border-gray-100 pt-3">
                                <p className="px-4 pb-1 text-[9px] font-bold uppercase tracking-[0.16em] text-gray-400">
                                    Service catalog
                                </p>
                            </li>
                            {serviceNavItems.map(item => (
                                <SideNavLink key={item.to} {...item} />
                            ))}
                            {adminNavGroups.slice(1).map(group => (
                                <li key={group.label} className="list-none mt-2 border-t border-gray-100 pt-3">
                                    <p className="px-4 pb-1 text-[9px] font-bold uppercase tracking-[0.16em] text-gray-400">
                                        {group.label}
                                    </p>
                                    <ul className="space-y-0.5">
                                        {group.items.map(item => <SideNavLink key={item.to} {...item} />)}
                                    </ul>
                                </li>
                            ))}
                        </>
                    )}
                </ul>
            </nav>

            {/* Logout — pinned to bottom */}
            <div className="border-t border-gray-100 p-3">
                <button
                    onClick={handleLogout}
                    className="
                        w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl
                        text-xs font-medium text-red-500
                        hover:bg-red-50 border border-transparent hover:border-red-100
                        transition-all duration-150 group
                    "
                >
                    <RiLogoutCircleLine className="w-3.5 h-3.5 group-hover:rotate-12 transition-transform" />
                    Logout
                </button>
            </div>
        </div>
    );

    return (
        <div className="w-full min-h-screen bg-white text-gray-500">
            <div className="drawer lg:drawer-open max-w-7xl mx-auto">
                <input id="dashboard-drawer" type="checkbox" className="drawer-toggle" />

                {/* ── Main content ── */}
                <div className="drawer-content flex flex-col min-h-screen">

                    {/* Mobile top bar */}
           <div className="sticky top-0 z-30 w-full flex justify-between items-center lg:hidden px-4 py-3 bg-white border-b border-gray-100 shadow-sm">
    
    {/* Left: Hamburger + Logo */}
    <div className="flex items-center gap-2">
        <label htmlFor="dashboard-drawer" className="btn btn-ghost p-1.5 -ml-1.5">
            <MdMenu size={22} className="text-gray-600" />
        </label>
        <Link to="/">
            <img src={logo} alt="logo" className="h-7 w-auto" />
        </Link>
    </div>

    {/* Right: Avatar with Dropdown */}
    <div className="relative">
        <button
            onClick={() => setDropdownOpen(prev => !prev)}
            className="w-8 h-8 rounded-full bg-[#01788E]/10 border border-[#01788E]/20 flex items-center justify-center"
        >
            <FaUser className="w-3.5 h-3.5 text-[#01788E]" />
        </button>

        {dropdownOpen && (
            <>
                {/* Backdrop */}
                <div
                    className="fixed inset-0 z-40"
                    onClick={() => setDropdownOpen(false)}
                />

                {/* Dropdown */}
                <div className="absolute right-0 top-10 z-50 w-52 bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
                    
                    {/* User Info */}
                    <div className="px-4 py-3 bg-[#01788E]/5 border-b border-gray-100">
                        <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-full bg-[#01788E]/10 flex items-center justify-center flex-shrink-0">
                                <FaUser className="w-4 h-4 text-[#01788E]" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-xs font-bold text-gray-800 truncate">
                                    {user?.firstName} {user?.lastName}
                                </p>
                                <p className="text-[10px] font-semibold text-[#01788E] uppercase tracking-wide">
                                    {role === 'SUPER_ADMIN' ? 'Super Admin' : role === 'ADMIN' ? 'Admin' : 'User'}
                                </p>
                                <p className="text-[10px] text-gray-400 truncate">
                                    {user?.email}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Logout */}
                    <button
                        onClick={() => { setDropdownOpen(false); handleLogout(); }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs text-red-500 hover:bg-red-50 transition-colors"
                    >
                        <RiLogoutCircleLine className="w-4 h-4" />
                        Logout
                    </button>
                </div>
            </>
        )}
    </div>
</div>

                    {/* Page content */}
                    <div className="flex-1 px-3 sm:px-6 lg:px-4 py-4 sm:py-6">
                        <Outlet />
                    </div>
                </div>

                {/* ── Sidebar ── */}
                <div className="drawer-side z-40">
                    <label htmlFor="dashboard-drawer" className="drawer-overlay" />

                    <aside className="w-64 md:w-60 bg-white border-r border-gray-100 shadow-sm relative">
                        {/* Mobile close button */}
                        <label
                            htmlFor="dashboard-drawer"
                            className="btn btn-sm btn-circle btn-ghost absolute right-2 top-2 lg:hidden text-gray-400 hover:text-gray-600"
                        >
                            ✕
                        </label>

                        <SidebarContent />
                    </aside>
                </div>
            </div>
        </div>
    );
};

export default UserDashboard;
import React, { useState, useRef, useEffect } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import axios from "axios";
import logo from "../../assets/logo.png";
import profilePic from "../../assets/profile.jpg";
import NotificationIcon from "./NotificationIcon";
import MessageInsert from "../MessaageInsert/MessageInsert";

function getNavIcon(label) {
  const props = { className: "w-5 h-5 shrink-0", fill: "none", stroke: "currentColor", viewBox: "0 0 24 24", strokeWidth: 1.8 };
  switch (label) {
    case "Dashboard":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" />
        </svg>
      );
    case "Users":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a4 4 0 00-5-3.87M9 20H4v-2a4 4 0 015-3.87m6-4a4 4 0 11-8 0 4 4 0 018 0zm6 2a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    case "Projects":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
        </svg>
      );
    case "Financial":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case "Services":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    case "Communication":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h8m-8 4h5m-7 5l-3 2V5a2 2 0 012-2h14a2 2 0 012 2v11a2 2 0 01-2 2H6z" />
        </svg>
      );
    case "Inventory":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      );
    case "Assign Supervisor":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
        </svg>
      );
    case "Progress":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
        </svg>
      );
    case "Reports":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      );
    case "Documents":
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
      );
    default:
      return (
        <svg {...props}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 12l9-9 9 9M4 10v10a1 1 0 001 1h5v-6h4v6h5a1 1 0 001-1V10" />
        </svg>
      );
  }
}

function Nav() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [role, setRole] = useState("");
  const [userData, setUserData] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recent, setRecent] = useState([]);
  const [users, setUsers] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ subject: "", message: "", recipientId: "" });
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  const toggleMenu = () => setMenuOpen(!menuOpen);
  const toggleDropdown = () => {
    setNotifOpen(false);
    setDropdownOpen(!dropdownOpen);
  };

  const handleLogout = () => {
    if (window.confirm("Are you sure you want to logout?")) {
      // Clear all authentication data
      localStorage.removeItem("authToken");
      localStorage.removeItem("userData");
      localStorage.removeItem("ad_role");

      // Redirect to signin page
      navigate("/signin");
    }
  };

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    // Try to read role and user data from storage set during sign-in
    const storedRole = localStorage.getItem("ad_role");
    const storedUserData = localStorage.getItem("userData");

    if (storedRole) {
      // normalize role to a consistent format (capitalized words)
      const normalized = storedRole.trim();
      setRole(normalized);
    }
    if (storedUserData) {
      try {
        setUserData(JSON.parse(storedUserData));
      } catch (error) {
        console.error("Error parsing user data:", error);
      }
    }
  }, []);

  // Notification: fetch unread inbox count
  useEffect(() => {
    const BASE_URL = "http://localhost:5000";
    let timer;

    // stable fetch function so other listeners can call it
    const fetchUnread = async () => {
      try {
        const token = localStorage.getItem("authToken");
        if (!token) { setUnreadCount(0); setRecent([]); return; }
        const res = await axios.get(`${BASE_URL}/messages/inbox`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const msgs = res.data?.messages || [];
        const count = msgs.filter(m => (m.isRead === false) || (m.status === 'Unread')).length;
        setUnreadCount(count);
        // store top 5 recent by date
        const sorted = [...msgs].sort((a,b) => new Date(b.date || 0) - new Date(a.date || 0));
        setRecent(sorted.slice(0,5));
      } catch (e) {
        // silent fail
      }
    };

    fetchUnread();
    // poll every 30s
    timer = setInterval(fetchUnread, 30000);

    // listen for immediate read events (so nav updates instantly)
    const onMessageRead = () => { fetchUnread(); };
    window.addEventListener('messageRead', onMessageRead);

    return () => { if (timer) clearInterval(timer); window.removeEventListener('messageRead', onMessageRead); };
  }, []);

  // Load users for quick compose
  useEffect(() => {
    const loadUsers = async () => {
      try {
        const token = localStorage.getItem("authToken");
        if (!token) return;
        const res = await axios.get("http://localhost:5000/users/directory", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUsers(res.data.users || []);
      } catch (_) {}
    };
    loadUsers();
  }, []);

  const communicationPath = (() => {
    switch (role) {
      case "Admin": return "/admin/communication";
      case "Project Manager": return "/pm/communication";
      case "Site Manager": return "/pm/communication";
      case "Site Supervisor": return "/site-supervisor/communication";
      case "Supervisor": return "/site-supervisor/communication"; // legacy mapping
      case "Labor": return "/labor/communication";
      case "Client":
      default: return "/client/communication";
    }
  })();

  const openCompose = () => {
    setForm({ subject: "", message: "", recipientId: "" });
    setModalOpen(true);
    setNotifOpen(false);
  };

  const submitCompose = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const token = localStorage.getItem("authToken");
      await axios.post("http://localhost:5000/messages", {
        subject: form.subject,
        message: form.message,
        recipientId: form.recipientId,
      }, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      setModalOpen(false);
      // After sending, navigate to Sent for visibility
      navigate(communicationPath);
    } catch (err) {
      alert(err.response?.data?.error || err.message || "Failed to send message");
    } finally {
      setSubmitting(false);
    }
  };

  const links = (() => {
    const isClient = role === "Client";
    const isAdmin = role === "Admin";
    const isPM = role === "Project Manager" || role === "Site Manager";
    const isSM = false;
    const isSS = role === "Site Supervisor";
    const isSup = role === "Supervisor"; // legacy label, map to site-supervisor pages
    const isLabor = role === "Labor";

    if (isClient) {
      const base = "/client";
      return [
        { to: `${base}/dashboard`, label: "Dashboard" },
        { to: `${base}/projects`, label: "Projects" },
        { to: `${base}/financial`, label: "Financial" },
        { to: `${base}/services`, label: "Services" },
        { to: `${base}/communication`, label: "Communication" },
      ];
    } else if (isAdmin) {
      const base = "/admin";
      return [
        { to: `${base}/dashboard`, label: "Dashboard" },
        { to: `${base}/users`, label: "Users" },
        { to: `${base}/projects`, label: "Projects" },
        { to: `${base}/financial`, label: "Financial" },
        { to: `${base}/communication`, label: "Communication" },
        { to: `${base}/inventory`, label: "Inventory" },
      ];
    } else if (isPM) {
      const base = "/pm";
      return [
        { to: `${base}/dashboard`, label: "Dashboard" },
        { to: `${base}/projects`, label: "Projects" },
        { to: `${base}/assign`, label: "Assign Supervisor" },
        { to: `${base}/progress`, label: "Progress" },
        { to: `${base}/reports`, label: "Reports" },
        { to: `${base}/documents`, label: "Documents" },
        { to: `${base}/communication`, label: "Communication" },
      ];
    } else if (isSM) {
      const base = "/site-manager";
      return [
        { to: `${base}/dashboard`, label: "Dashboard" },
        { to: `${base}/projects`, label: "Projects" },
        { to: `${base}/financial`, label: "Financial" },
        { to: `${base}/services`, label: "Services" },
        { to: `${base}/communication`, label: "Communication" },
        { to: `${base}/inventory`, label: "Inventory" },
      ];
    } else if (isSS || isSup) {
      // Unify Site Supervisor + legacy Supervisor with Site Manager style nav
      const base = "/site-supervisor";
      return [
        { to: `${base}/dashboard`, label: "Dashboard" },
        { to: `${base}/projects`, label: "Projects" },
        { to: `${base}/financial`, label: "Financial" },
        { to: `${base}/communication`, label: "Communication" },
        { to: `${base}/inventory`, label: "Inventory" },
      ];
    } else if (isLabor) {
      const base = "/labor";
      return [
        { to: `${base}/dashboard`, label: "Dashboard" },
        { to: `${base}/projects`, label: "Projects" },
        { to: `${base}/services`, label: "Services" },
        { to: `${base}/communication`, label: "Communication" },
        { to: `${base}/inventory`, label: "Inventory" },
      ];
    }
    // Guest
    return [
      { to: "/", label: "Home" },
      { to: "/projects", label: "Projects" },
    ];
  })();

  return (
    <>
      {/* Mobile Sidebar Toggle Button */}
      <button
        type="button"
        onClick={toggleMenu}
        aria-label="Toggle sidebar"
        className="lg:hidden fixed top-4 left-4 z-40 p-2.5 rounded-lg bg-[#0B3954] text-white shadow-lg border border-white/15 hover:bg-[#092c40] transition"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* Mobile Backdrop */}
      {menuOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 bg-[#0B3954] text-white flex flex-col border-r border-white/10 shadow-xl transform transition-transform duration-300 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Top Accent Gradient Bar */}
        <div className="h-[3px] w-full bg-gradient-to-r from-[#F5CB5C] via-[#F5CB5C]/50 to-transparent shrink-0" />

        {/* Brand Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={logo}
              alt="Company Logo"
              className="h-10 w-10 object-contain rounded shrink-0"
            />
            <div className="min-w-0">
              <div className="text-base font-extrabold tracking-wide truncate">AD Construction</div>
              <div className="text-[11px] font-medium text-[#F5CB5C] truncate">{role || "Client"} Portal</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-white/45">
            Navigation
          </div>
          <ul className="space-y-1">
            {links.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                      isActive
                        ? "bg-[#F5CB5C] text-[#0B3954] font-semibold shadow-sm"
                        : "text-white/85 hover:text-white hover:bg-white/10"
                    }`
                  }
                >
                  {getNavIcon(item.label)}
                  <span className="truncate">{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>

          {!role && (
            <div className="mt-6 pt-4 border-t border-white/10 space-y-1">
              <Link
                to="/signin"
                onClick={() => setMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-semibold text-white/90 hover:text-white hover:bg-white/10 transition"
              >
                Sign In
              </Link>
              <Link
                to="/signup"
                onClick={() => setMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-semibold text-white/90 hover:text-white hover:bg-white/10 transition"
              >
                Sign Up
              </Link>
            </div>
          )}
        </nav>

        {/* Bottom Notification & Profile Section */}
        <div className="relative border-t border-white/10 p-3 space-y-2 shrink-0" ref={dropdownRef}>
          {/* Messages / Notifications Trigger */}
          <button
            type="button"
            onClick={() => {
              setDropdownOpen(false);
              setNotifOpen(!notifOpen);
            }}
            title="Messages"
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-white/10 transition-colors text-sm font-medium text-white/90"
          >
            <div className="flex items-center gap-3">
              <div className="scale-75 origin-left -mr-2">
                <NotificationIcon count={unreadCount} />
              </div>
              <span>Messages</span>
            </div>
            {unreadCount > 0 && (
              <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Messages Popover */}
          {notifOpen && (
            <div className="fixed left-3 right-3 bottom-24 sm:w-96 lg:absolute lg:left-full lg:right-auto lg:bottom-2 lg:ml-3 bg-white text-black rounded-xl shadow-2xl z-50 border border-gray-200 overflow-hidden">
              <div className="px-4 py-3 border-b flex items-center justify-between">
                <div className="font-semibold text-[#0B3954]">Messages</div>
                <div className="text-xs text-gray-500">Unread: {unreadCount}</div>
              </div>
              <div className="max-h-80 overflow-auto">
                {recent.length === 0 && (
                  <div className="px-4 py-6 text-gray-500 text-sm">No recent messages</div>
                )}
                {recent.map(m => (
                  <button
                    key={m._id}
                    onClick={() => { setNotifOpen(false); setMenuOpen(false); navigate(communicationPath); }}
                    className={`w-full text-left px-4 py-3 border-b hover:bg-gray-50 ${!m.isRead ? 'bg-yellow-50' : ''}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-medium text-[#0B3954] line-clamp-1">{m.subject}</div>
                      <span className={`ml-2 text-[10px] px-2 py-0.5 rounded-full ${m.status==='Unread'?'bg-yellow-100 text-yellow-700':'bg-green-100 text-green-700'}`}>{m.status || (m.isRead?'Read':'Unread')}</span>
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">From {m.sender} • {m.date ? new Date(m.date).toLocaleDateString() : ''}</div>
                    {m.message && <div className="text-xs text-gray-500 mt-1 line-clamp-1">{m.message}</div>}
                  </button>
                ))}
              </div>
              <div className="px-4 py-3 flex items-center justify-between bg-gray-50">
                <Link to={communicationPath} onClick={() => { setNotifOpen(false); setMenuOpen(false); }} className="text-sm text-[#0B3954] hover:underline">Open Communication</Link>
                <button onClick={openCompose} className="px-3 py-1.5 rounded-md bg-[#0B3954] text-white text-sm hover:bg-[#0a2f46]">+ New</button>
              </div>
            </div>
          )}

          {/* Profile Button */}
          <button
            type="button"
            onClick={toggleDropdown}
            aria-haspopup="true"
            aria-expanded={dropdownOpen}
            className="w-full flex items-center justify-between gap-2 hover:bg-white/10 rounded-lg p-2 transition-colors focus:outline-none focus:ring-2 focus:ring-[#F5CB5C]/60"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={userData?.profileImage ? userData.profileImage : profilePic}
                alt="Profile"
                className="w-9 h-9 rounded-full border-2 border-white/70 object-cover shadow shrink-0"
              />
              <div className="text-left min-w-0">
                <div className="text-sm font-semibold truncate">{userData?.name || "Guest User"}</div>
                <div className="text-xs text-gray-300 truncate">{role || "Client"}</div>
              </div>
            </div>
            <svg
              className={`w-4 h-4 shrink-0 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {/* Profile Dropdown Menu */}
          {dropdownOpen && (
            <div className="absolute bottom-full left-3 right-3 mb-2 bg-white rounded-xl shadow-2xl z-50 border border-gray-200 overflow-hidden">
              {/* User Info Section */}
              <div className="p-4 bg-gradient-to-r from-[#0B3954] to-[#1a4c6b] text-white">
                <div className="flex items-center gap-3">
                  <img
                    src={userData?.profileImage ? userData.profileImage : profilePic}
                    alt="Profile"
                    className="w-11 h-11 rounded-full border-2 border-white/70 object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="font-semibold text-base truncate">{userData?.name || "Guest User"}</div>
                    <div className="text-xs text-gray-200 truncate">{userData?.gmail || "guest@example.com"}</div>
                    <div className="text-xs text-gray-300">Role: {role || "Client"}</div>
                  </div>
                </div>
              </div>

              {/* Menu Items */}
              <div className="py-2">
                <Link
                  to="/profile"
                  onClick={() => { setDropdownOpen(false); setMenuOpen(false); }}
                  className="flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  View Profile
                </Link>

                <div className="border-t border-gray-200 my-1.5"></div>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                >
                  <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                  </svg>
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Quick Compose Modal */}
      <MessageInsert
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={submitCompose}
        form={form}
        setForm={setForm}
        submitting={submitting}
        editingId={null}
        users={users}
      />
    </>
  );
}

export default Nav;

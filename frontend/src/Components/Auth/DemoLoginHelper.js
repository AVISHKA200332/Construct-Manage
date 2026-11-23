import React, { useState } from "react";

export const DEMO_ROLES = [
  {
    role: "Admin",
    title: "Admin",
    tag: "System Admin",
    gmail: "admin@gmail.com",
    password: "password123",
    icon: "👑",
    badgeColor: "bg-purple-100 text-purple-800 border-purple-300",
    activeColor: "ring-2 ring-purple-500 bg-purple-50",
    path: "/admin/dashboard",
    description: "User management, financials, inventory & system settings"
  },
  {
    role: "Project Manager",
    title: "Project Manager",
    tag: "PM",
    gmail: "pm@gmail.com",
    password: "password123",
    icon: "📋",
    badgeColor: "bg-blue-100 text-blue-800 border-blue-300",
    activeColor: "ring-2 ring-blue-500 bg-blue-50",
    path: "/pm/dashboard",
    description: "Project tracking, supervisor assignment & documents"
  },
  {
    role: "Site Supervisor",
    title: "Site Supervisor",
    tag: "Supervisor",
    gmail: "supervisor@gmail.com",
    password: "password123",
    icon: "🏗️",
    badgeColor: "bg-emerald-100 text-emerald-800 border-emerald-300",
    activeColor: "ring-2 ring-emerald-500 bg-emerald-50",
    path: "/site-supervisor/dashboard",
    description: "Daily updates, labor assignments & site issue tracking"
  },
  {
    role: "Labor",
    title: "Labor",
    tag: "Field Worker",
    gmail: "labor@gmail.com",
    password: "password123",
    icon: "🛠️",
    badgeColor: "bg-amber-100 text-amber-800 border-amber-300",
    activeColor: "ring-2 ring-amber-500 bg-amber-50",
    path: "/labor/dashboard",
    description: "Assigned tasks, service logs & project communication"
  },
  {
    role: "Client",
    title: "Client",
    tag: "Customer",
    gmail: "client@gmail.com",
    password: "password123",
    icon: "💼",
    badgeColor: "bg-indigo-100 text-indigo-800 border-indigo-300",
    activeColor: "ring-2 ring-indigo-500 bg-indigo-50",
    path: "/client/dashboard",
    description: "Project progress, finance records & service requests"
  },
  {
    role: "Site Manager",
    title: "Site Manager",
    tag: "Operations",
    gmail: "sitemanager@gmail.com",
    password: "password123",
    icon: "🏢",
    badgeColor: "bg-teal-100 text-teal-800 border-teal-300",
    activeColor: "ring-2 ring-teal-500 bg-teal-50",
    path: "/site-manager/dashboard",
    description: "Site inventory, material management & reports"
  }
];

/**
 * Perform demo login by first attempting a real API login to get a valid JWT.
 * Falls back to a client-side demo session only when the backend is unreachable.
 *
 * A real token means all API calls (projects, tasks, etc.) will work correctly
 * because the backend can verify the JWT and look up the user.
 */
export const performDemoLogin = async (demoUser) => {
  if (!demoUser) return;

  const apiBase = process.env.REACT_APP_API_URL || 'https://ad-construction-1.onrender.com';

  try {
    // Attempt real login with the demo credentials
    const response = await fetch(`${apiBase}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ gmail: demoUser.gmail, password: demoUser.password }),
      signal: AbortSignal.timeout(6000),
    });

    if (response.ok) {
      const data = await response.json();
      if (data.success && data.token) {
        // Real token from backend — all API calls will work
        localStorage.setItem("authToken", data.token);
        localStorage.setItem("userData", JSON.stringify(data.user));
        localStorage.setItem("ad_role", data.user.role);
        window.dispatchEvent(new Event("storage"));
        window.location.href = demoUser.path;
        return;
      }
    }
  } catch (_) {
    // Network error or timeout — backend is offline, fall through to demo session
    console.warn("Demo login: backend unreachable, using offline demo session.");
  }

  // ── Offline / fallback: client-side demo session ──────────────────────────
  // Note: API calls that require a real user (like GET /projects) will return
  // 401 until the backend is running and the user logs in with real credentials.
  const userObj = {
    _id: `demo-${demoUser.role.toLowerCase().replace(/[^a-z0-9]/g, "-")}-001`,
    name: `Demo ${demoUser.title}`,
    gmail: demoUser.gmail,
    role: demoUser.role,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const payload = btoa(
    unescape(
      encodeURIComponent(
        JSON.stringify({
          userId: userObj._id,
          role: userObj.role,
          iat: Math.floor(Date.now() / 1000),
          exp: Math.floor(Date.now() / 1000) + 7 * 24 * 60 * 60
        })
      )
    )
  );
  const demoToken = `${header}.${payload}.demo_signature`;

  localStorage.setItem("authToken", demoToken);
  localStorage.setItem("userData", JSON.stringify(userObj));
  localStorage.setItem("ad_role", userObj.role);

  window.dispatchEvent(new Event("storage"));
  window.location.href = demoUser.path;
};

export default function DemoLoginHelper({ onAutoFill, selectedRole }) {
  const [collapsed, setCollapsed] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  const handleSelect = (demoUser, e) => {
    if (e) e.stopPropagation();
    if (onAutoFill) {
      onAutoFill(demoUser);
    }
    setStatusMsg(`Auto-filled credentials for ${demoUser.title} (${demoUser.gmail})`);
    setTimeout(() => setStatusMsg(""), 3500);
  };

  const handleQuickLogin = (demoUser, e) => {
    if (e) e.stopPropagation();
    performDemoLogin(demoUser);
  };

  return (
    <div className="mb-6 rounded-xl border border-amber-300/80 bg-amber-50/70 p-4 shadow-sm transition-all">
      {/* Header with Dev Indicator & Collapse Button */}
      <div className="flex items-center justify-between pb-2 border-b border-amber-200/70">
        <div className="flex items-center gap-2">
          <span className="flex h-2.5 w-2.5 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500"></span>
          </span>
          <span className="text-xs font-bold uppercase tracking-wider text-[#0B3954]">
            Dev Auto-Fill
          </span>
          <span className="text-[10px] bg-amber-200/80 text-amber-900 font-semibold px-2 py-0.5 rounded-full">
            All Roles
          </span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="text-xs text-gray-600 hover:text-gray-900 font-medium px-2 py-0.5 rounded hover:bg-amber-100 transition"
        >
          {collapsed ? "Show Options ▼" : "Minimize ▲"}
        </button>
      </div>

      {!collapsed && (
        <>
          <p className="text-xs text-gray-600 mt-2 mb-3">
            Click <strong>Auto-fill</strong> to populate inputs and hit Sign In, or click <strong>⚡ Quick</strong> to enter dashboard immediately during development.
          </p>

          {/* Role Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {DEMO_ROLES.map((demo) => {
              const isSelected = selectedRole === demo.role;
              return (
                <div
                  key={demo.role}
                  onClick={(e) => handleSelect(demo, e)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") handleSelect(demo, e);
                  }}
                  title={demo.description}
                  className={`relative cursor-pointer rounded-lg border p-2 text-left transition-all hover:shadow-md bg-white ${
                    isSelected ? demo.activeColor : "border-gray-200 hover:border-amber-400"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-base" role="img" aria-label={demo.title}>
                      {demo.icon}
                    </span>
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${demo.badgeColor}`}
                    >
                      {demo.tag}
                    </span>
                  </div>
                  <div className="font-semibold text-xs text-[#0B3954] truncate">
                    {demo.title}
                  </div>
                  <div className="text-[10px] text-gray-500 font-mono truncate">
                    {demo.gmail}
                  </div>

                  {/* Actions Bar */}
                  <div className="mt-2 flex items-center justify-between gap-1 pt-1 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={(e) => handleSelect(demo, e)}
                      className="text-[10px] font-medium text-amber-700 hover:text-amber-900 underline"
                    >
                      Auto-fill
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleQuickLogin(demo, e)}
                      title={`Instant login to ${demo.path}`}
                      className="text-[10px] font-bold bg-[#0B3954] text-[#F5CB5C] hover:bg-[#08283b] px-1.5 py-0.5 rounded shadow-xs"
                    >
                      ⚡ Quick
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Feedback message banner */}
          {statusMsg && (
            <div className="mt-2 p-1.5 text-center text-xs font-medium text-emerald-800 bg-emerald-100/90 rounded border border-emerald-300 animate-fadeIn">
              ✓ {statusMsg}
            </div>
          )}

          <div className="mt-2.5 text-[10px] text-gray-500 flex items-center justify-between">
            <span>Default dev password: <code className="bg-gray-100 px-1 py-0.5 rounded font-mono text-gray-700">password123</code></span>
            <span className="italic">Until development ends</span>
          </div>
        </>
      )}
    </div>
  );
}

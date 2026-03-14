// src/components/Sidebar.tsx
import { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  Users,
  Calendar,
  FileText,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Bell,
  Search,
  Menu,
  Shield,
  X,
  Home,
  PieChart,
  MessageSquare,
  HelpCircle,
} from "lucide-react";

interface SidebarProps {
  children?: React.ReactNode;
}

export const Sidebar = ({ children }: SidebarProps) => {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userName, setUserName] = useState("");
  const [userInitials, setUserInitials] = useState("JD");

  useEffect(() => {
    // Récupérer le rôle depuis localStorage
    const role = localStorage.getItem("userRole");
    setIsAdmin(role === "ADMIN");

    // Récupérer les infos utilisateur (à adapter selon votre structure)
    const token = localStorage.getItem("token");
    if (token) {
      try {
        const base64Url = token.split(".")[1];
        const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
        const payload = JSON.parse(window.atob(base64));

        // Si vous avez le nom dans le token
        if (payload.firstName && payload.lastName) {
          setUserName(`${payload.firstName} ${payload.lastName}`);
          setUserInitials(
            `${payload.firstName.charAt(0)}${payload.lastName.charAt(0)}`,
          );
        } else {
          // Sinon, utiliser l'email
          setUserName(payload.sub || "Utilisateur");
          setUserInitials(payload.sub?.charAt(0).toUpperCase() || "U");
        }
      } catch (error) {
        console.error("Erreur décodage token", error);
      }
    }
  }, []);

  // Menu items de base (accessibles à tous)
  const baseMenuItems = [
    { path: "/properties", icon: Building2, label: "Propriétés" },
    { path: "/tenants", icon: Users, label: "Locataires" },
    { path: "/calendar", icon: Calendar, label: "Calendrier" },
    { path: "/documents", icon: FileText, label: "Documents" },
    { path: "/messages", icon: MessageSquare, label: "Messages", badge: 3 },
    { path: "/analytics", icon: PieChart, label: "Analytiques" },
  ];

  // Menu items pour admin uniquement
  const adminMenuItems = [
    { path: "/users", icon: Shield, label: "Utilisateurs" },
    { path: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  ];

  // Construction du menu final selon le rôle
  const menuItems = isAdmin
    ? [...baseMenuItems, ...adminMenuItems] // Admin voit tout
    : baseMenuItems; // Agent ne voit pas "Utilisateurs"

  const bottomMenuItems = [
    { path: "/settings", icon: Settings, label: "Paramètres" },
    { path: "/help", icon: HelpCircle, label: "Aide" },
  ];

  const handleLogout = () => {
    // Supprimer toutes les données de session
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("userRole");
    localStorage.removeItem("rememberedEmail");
    window.location.href = "/login";
  };

  return (
    <>
      {/* Mobile menu button */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-blue-600 text-white rounded-lg shadow-lg"
      >
        <Menu size={24} />
      </button>

      {/* Overlay for mobile */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 h-full bg-white dark:bg-gray-900 
          shadow-2xl transition-all duration-300 z-50
          ${collapsed ? "w-20" : "w-64"}
          ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {/* Logo */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200 dark:border-gray-800">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg flex items-center justify-center">
              <Home className="w-5 h-5 text-white" />
            </div>
            {!collapsed && (
              <span className="font-bold text-lg text-gray-800 dark:text-white">
                PropManager
              </span>
            )}
          </div>

          {/* Toggle button - desktop only */}
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:block p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            {collapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
          </button>

          {/* Close button - mobile only */}
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            <X size={20} />
          </button>
        </div>

        {/* Badge de rôle (visible seulement en mode non-collapsed) */}
        {!collapsed && (
          <div className="px-4 py-2">
            <span
              className={`text-xs font-medium px-2 py-1 rounded-full ${
                isAdmin
                  ? "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400"
                  : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
              }`}
            >
              {isAdmin ? "Administrateur" : "Agent"}
            </span>
          </div>
        )}

        {/* Search - optional */}
        {!collapsed && (
          <div className="p-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher..."
                className="w-full pl-10 pr-4 py-2 bg-gray-100 dark:bg-gray-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        )}

        {/* Navigation - Main */}
        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1 px-2">
            {menuItems.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center ${collapsed ? "justify-center" : "justify-start"} px-3 py-2 rounded-lg transition-colors relative group ${
                      isActive
                        ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                    }`
                  }
                >
                  <item.icon size={20} />
                  {!collapsed && (
                    <>
                      <span className="ml-3 text-sm font-medium">
                        {item.label}
                      </span>
                      {item.badge && (
                        <span className="ml-auto bg-red-500 text-white text-xs px-2 py-1 rounded-full">
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                  {collapsed && (
                    <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-sm rounded opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap z-50">
                      {item.label}
                      {item.badge && (
                        <span className="ml-2 bg-red-500 px-1.5 py-0.5 rounded-full text-xs">
                          {item.badge}
                        </span>
                      )}
                    </div>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* Bottom section */}
        <div className="border-t border-gray-200 dark:border-gray-800 p-2">
          <ul className="space-y-1">
            {bottomMenuItems.map((item) => (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center ${collapsed ? "justify-center" : "justify-start"} px-3 py-2 rounded-lg transition-colors relative group ${
                      isActive
                        ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
                        : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                    }`
                  }
                >
                  <item.icon size={20} />
                  {!collapsed && (
                    <span className="ml-3 text-sm font-medium">
                      {item.label}
                    </span>
                  )}
                  {collapsed && (
                    <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-sm rounded opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap z-50">
                      {item.label}
                    </div>
                  )}
                </NavLink>
              </li>
            ))}

            {/* Logout button */}
            <li>
              <button
                onClick={handleLogout}
                className={`w-full flex items-center ${collapsed ? "justify-center" : "justify-start"} px-3 py-2 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-600 dark:hover:text-red-400 transition-colors relative group`}
              >
                <LogOut size={20} />
                {!collapsed && (
                  <span className="ml-3 text-sm font-medium">Déconnexion</span>
                )}
                {collapsed && (
                  <div className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-sm rounded opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all whitespace-nowrap z-50">
                    Déconnexion
                  </div>
                )}
              </button>
            </li>
          </ul>

          {/* User profile */}
          {!collapsed && (
            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-800">
              <div className="flex items-center px-3">
                <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-semibold">
                  {userInitials}
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {userName}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {isAdmin ? "Administrateur" : "Agent"}
                  </p>
                </div>
                <button className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded">
                  <Bell size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Main content */}
      <main
        className={`transition-all duration-300 ${collapsed ? "lg:ml-20" : "lg:ml-64"} ml-0`}
      >
        <div className="p-4 lg:p-8">{children}</div>
      </main>
    </>
  );
};

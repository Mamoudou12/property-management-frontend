// src/layouts/MainLayout.tsx
import { Outlet } from "react-router-dom";
import { Sidebar } from "../components/Sidebar";

export const MainLayout = () => {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <Sidebar>
        <Outlet />
      </Sidebar>
    </div>
  );
};
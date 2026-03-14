// src/App.tsx
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Properties from "./pages/properties/Properties";
// import Tenants from "./pages/Tenants";
import { PrivateRoute } from "./components/PrivateRoute";
import { MainLayout } from "./layouts/MainLayout";
import CalendarPage from "./pages/Calendar";

// Importer les composants pour les détails et édition
import PropertyDetails from "../src/pages/properties/PropertyDetails";
import AddProperty from "../src/pages/properties/AddProperty";
import EditProperty from "../src/pages/properties/EditProperty";

import Users from "../src/pages/users/Users";
import UserDetails from "../src/pages/users/UserDetails";
import AddUser from "../src/pages/users/AddUser";
import EditUser from "../src/pages/users/EditUser";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          path="/"
          element={
            <PrivateRoute>
              <MainLayout />
            </PrivateRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="calendar" element={<CalendarPage />} />

          {/* Routes pour les propriétés */}
          <Route path="properties" element={<Properties />} />
          <Route path="properties/new" element={<AddProperty />} />
          <Route path="properties/:id" element={<PropertyDetails />} />
          <Route path="properties/:id/edit" element={<EditProperty />} />

          <Route path="users" element={<Users />} />
          <Route path="users/new" element={<AddUser />} />
          <Route path="users/:id" element={<UserDetails />} />
          <Route path="users/:id/edit" element={<EditUser />} />

          {/* <Route path="tenants" element={<Tenants />} /> */}
          {/* Ajoutez vos autres routes protégées ici */}
        </Route>
      </Routes>
    </Router>
  );
}

export default App;

// src/services/authService.ts
import axios from "axios";

const API_URL = "http://localhost:8080/auth";

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken?: string;
  email?: string;
  role?: string;  // ✅ Changé de "roles" (tableau) à "role" (string)
}

export const login = async (data: LoginRequest): Promise<LoginResponse> => {
  console.log("💡 Sending login request to backend:", data);

  const res = await axios.post<LoginResponse>(`${API_URL}/login`, data, {
    headers: { "Content-Type": "application/json" },
    withCredentials: false
  });

  console.log("💡 Response received from backend:", res.data);
  
  // ✅ Après la réponse, stocker automatiquement le rôle
  if (res.data.role) {
    localStorage.setItem("userRole", res.data.role);
    console.log("👤 Rôle utilisateur stocké:", res.data.role);
  }
  
  return res.data;
};

// ✅ FONCTION DE DÉCONNEXION
export const logout = (): void => {
  console.log("🚪 Déconnexion en cours...");
  
  // Supprimer les tokens ET le rôle du localStorage
  localStorage.removeItem("token");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("userRole");  // ✅ Ajout
  
  console.log("✅ Tokens et rôle supprimés du localStorage");
};

// Vérifier si l'utilisateur est connecté
export const isAuthenticated = (): boolean => {
  return !!localStorage.getItem("token");
};

// ✅ Nouvelle fonction : récupérer le rôle
export const getUserRole = (): string | null => {
  return localStorage.getItem("userRole");
};

// ✅ Nouvelle fonction : vérifier si admin
export const isAdmin = (): boolean => {
  const role = getUserRole();
  return role === 'ADMIN';
};

// ✅ Nouvelle fonction : vérifier si agent
export const isAgent = (): boolean => {
  const role = getUserRole();
  return role === 'AGENT';
};

// Fonction utilitaire pour ajouter JWT aux requêtes sécurisées
export const authAxios = (token: string) => {
  return axios.create({
    baseURL: "http://localhost:8080",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    }
  });
};

// ✅ Optionnel : décoder le token pour extraire les infos
export const decodeToken = (token: string): any => {
  try {
    const base64Url = token.split('.')[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(window.atob(base64));
  } catch (error) {
    console.error("Erreur décodage token:", error);
    return null;
  }
};
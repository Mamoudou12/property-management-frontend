// src/pages/UserDetails.tsx
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  ArrowLeft, 
  Edit, 
  Trash2,
  Mail,
  Calendar,
  Shield,
  UserCircle,
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw,
  Building2
} from "lucide-react";
import { authAxios } from "../../services/authService";

interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'AGENT';
  status: 'ACTIVE' | 'INACTIVE' | 'PENDING';
  enabled: boolean;
  createdAt: string;
}

export default function UserDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchUser();
  }, [id]);

  const fetchUser = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const client = authAxios(token!);
      
      const response = await client.get(`/api/users/${id}`);
      setUser(response.data);
    } catch (err: any) {
      console.error("Erreur chargement utilisateur:", err);
      setError("Impossible de charger les détails de l'utilisateur");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!user) return;
    
    try {
      setActionLoading(true);
      const token = localStorage.getItem("token");
      const client = authAxios(token!);
      
      await client.delete(`/api/users/${user.id}`);
      navigate("/users");
    } catch (err: any) {
      console.error("Erreur suppression:", err);
      alert("Impossible de supprimer l'utilisateur");
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!user) return;
    
    try {
      setActionLoading(true);
      const token = localStorage.getItem("token");
      const client = authAxios(token!);
      
      const updatedUser = {
        ...user,
        enabled: !user.enabled
      };
      
      await client.put(`/api/users/${user.id}`, updatedUser);
      
      // Recharger l'utilisateur
      await fetchUser();
      setShowStatusModal(false);
      
    } catch (err: any) {
      console.error("Erreur changement statut:", err);
      alert("Impossible de modifier le statut");
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getRoleIcon = (role: string) => {
    switch(role) {
      case 'ADMIN':
        return <Shield className="w-5 h-5 text-purple-600" />;
      default:
        return <UserCircle className="w-5 h-5 text-blue-600" />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent"></div>
          <p className="mt-2 text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center bg-white p-8 rounded-xl shadow-sm">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600">{error || "Utilisateur non trouvé"}</p>
          <button
            onClick={() => navigate("/users")}
            className="mt-4 text-blue-600 hover:text-blue-700"
          >
            Retour aux utilisateurs
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header avec navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate("/users")}
          className="flex items-center text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Retour aux utilisateurs
        </button>
        <div className="flex space-x-3">
          <button
            onClick={() => setShowStatusModal(true)}
            className={`flex items-center px-4 py-2 rounded-lg ${
              user.enabled
                ? 'bg-orange-600 hover:bg-orange-700 text-white'
                : 'bg-green-600 hover:bg-green-700 text-white'
            }`}
          >
            {user.enabled ? (
              <>
                <XCircle className="w-4 h-4 mr-2" />
                Désactiver
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Activer
              </>
            )}
          </button>
          <button
            onClick={() => navigate(`/users/${id}/edit`)}
            className="flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Edit className="w-4 h-4 mr-2" />
            Modifier
          </button>
          <button
            onClick={() => setShowDeleteModal(true)}
            className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Supprimer
          </button>
        </div>
      </div>

      {/* Carte utilisateur */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-8">
          <div className="flex items-center space-x-4">
            <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center">
              <span className="text-3xl font-bold text-blue-600">
                {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
              </span>
            </div>
            <div className="text-white">
              <h1 className="text-2xl font-bold">{user.firstName} {user.lastName}</h1>
              <p className="text-blue-100 flex items-center mt-1">
                <Mail className="w-4 h-4 mr-2" />
                {user.email}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Informations générales */}
            <div>
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Informations générales</h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-500">ID</span>
                  <span className="text-sm font-medium text-gray-900">#{user.id}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-500">Email</span>
                  <span className="text-sm font-medium text-gray-900">{user.email}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-500">Rôle</span>
                  <div className="flex items-center">
                    {getRoleIcon(user.role)}
                    <span className="text-sm font-medium text-gray-900 ml-2">
                      {user.role === 'ADMIN' ? 'Administrateur' : 'Agent'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-500">Statut</span>
                  {user.enabled ? (
                    <span className="flex items-center text-green-600">
                      <CheckCircle className="w-4 h-4 mr-1" />
                      Actif
                    </span>
                  ) : (
                    <span className="flex items-center text-red-600">
                      <XCircle className="w-4 h-4 mr-1" />
                      Inactif
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Dates */}
            <div>
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Dates</h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <span className="text-sm text-gray-500">Date d'inscription</span>
                  <span className="text-sm font-medium text-gray-900 flex items-center">
                    <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                    {formatDate(user.createdAt)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Statistiques (optionnel) */}
          {user.role === 'AGENT' && (
            <div className="mt-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Statistiques</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gray-50 p-4 rounded-lg text-center">
                  <Building2 className="w-6 h-6 text-blue-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-gray-800">0</p>
                  <p className="text-xs text-gray-500">Propriétés gérées</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg text-center">
                  <UserCircle className="w-6 h-6 text-green-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-gray-800">0</p>
                  <p className="text-xs text-gray-500">Locataires</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg text-center">
                  <Calendar className="w-6 h-6 text-purple-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold text-gray-800">0</p>
                  <p className="text-xs text-gray-500">Baux actifs</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal de confirmation suppression */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Confirmer la suppression
            </h3>
            <p className="text-gray-600 mb-6">
              Êtes-vous sûr de vouloir supprimer l'utilisateur <br />
              <span className="font-semibold">{user.firstName} {user.lastName}</span> ?
              Cette action est irréversible.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={handleDelete}
                disabled={actionLoading}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 flex items-center"
              >
                {actionLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    Suppression...
                  </>
                ) : (
                  "Supprimer"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de changement de statut */}
      {showStatusModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {user.enabled ? "Désactiver l'utilisateur" : "Activer l'utilisateur"}
            </h3>
            <p className="text-gray-600 mb-6">
              Êtes-vous sûr de vouloir {user.enabled ? "désactiver" : "activer"} 
              <span className="font-semibold"> {user.firstName} {user.lastName}</span> ?
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowStatusModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={handleToggleStatus}
                disabled={actionLoading}
                className={`px-4 py-2 text-white rounded-lg disabled:opacity-50 flex items-center ${
                  user.enabled 
                    ? 'bg-orange-600 hover:bg-orange-700' 
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {actionLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    {user.enabled ? "Désactivation..." : "Activation..."}
                  </>
                ) : (
                  user.enabled ? "Désactiver" : "Activer"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
// src/pages/users/Users.tsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Users as UsersIcon, 
  Plus, 
  Search, 
  Filter,
  Edit, 
  Trash2, 
  Eye, 
  Mail, 
  ChevronLeft, 
  ChevronRight,
  Shield,
  UserCircle,
  Calendar,
  AlertCircle,
  CheckCircle,
  XCircle,
  Power,
  RefreshCw
} from "lucide-react";
import { authAxios } from "../../services/authService";

interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'AGENT';
  enabled: boolean;
  createdAt: string;
}

export default function Users() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<User[]>([]);
  const [actionLoading, setActionLoading] = useState(false);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(0);
  const [usersPerPage] = useState(10);
  
  // Filtres et recherche
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  
  // Statistiques
  const [stats, setStats] = useState({
    total: 0,
    admins: 0,
    agents: 0,
    active: 0
  });

  // Modals
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showStatusModal, setShowStatusModal] = useState(false);

  useEffect(() => {
    // Vérifier si l'utilisateur est admin
    const role = localStorage.getItem("userRole");
    if (role !== 'ADMIN') {
      navigate('/dashboard');
      return;
    }

    fetchUsers();
  }, [navigate]);

  useEffect(() => {
    filterUsers();
  }, [searchTerm, roleFilter, statusFilter, users]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const client = authAxios(token!);
      
      const response = await client.get("/api/users");
      console.log("Utilisateurs reçus:", response.data);
      
      const usersData = Array.isArray(response.data) ? response.data : [];
      setUsers(usersData);
      setFilteredUsers(usersData);
      
      // Calculer les stats
      setStats({
        total: usersData.length,
        admins: usersData.filter((u: User) => u.role === 'ADMIN').length,
        agents: usersData.filter((u: User) => u.role === 'AGENT').length,
        active: usersData.filter((u: User) => u.enabled).length
      });
      
    } catch (err: any) {
      console.error("Erreur chargement utilisateurs:", err);
      setError("Impossible de charger les utilisateurs");
    } finally {
      setLoading(false);
    }
  };

  const filterUsers = () => {
    let filtered = [...users];
    
    // Filtre par recherche
    if (searchTerm) {
      filtered = filtered.filter(u => 
        u.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Filtre par rôle
    if (roleFilter !== "ALL") {
      filtered = filtered.filter(u => u.role === roleFilter);
    }
    
    // Filtre par statut
    if (statusFilter !== "ALL") {
      filtered = filtered.filter(u => 
        statusFilter === 'ACTIVE' ? u.enabled : !u.enabled
      );
    }
    
    setFilteredUsers(filtered);
  };

  const handleDelete = async (id: number) => {
    try {
      setActionLoading(true);
      const token = localStorage.getItem("token");
      const client = authAxios(token!);
      
      await client.delete(`/api/users/${id}`);
      
      // Recharger la liste
      fetchUsers();
      setShowDeleteModal(false);
      setSelectedUser(null);
      
    } catch (err: any) {
      console.error("Erreur suppression:", err);
      alert("Impossible de supprimer l'utilisateur");
    } finally {
      setActionLoading(false);
    }
  };

  // Dans Users.tsx, modifiez handleToggleStatus
const handleToggleStatus = async (user: User) => {
  try {
    setActionLoading(true);
    const token = localStorage.getItem("token");
    const client = authAxios(token!);
    
    // ✅ Utiliser PATCH au lieu de PUT
    const response = await client.patch(`/api/users/${user.id}/toggle-status`);
    console.log("📥 Réponse toggle:", response.data);
    
    await fetchUsers();
    setShowStatusModal(false);
    setSelectedUser(null);
    
  } catch (err: any) {
    console.error("❌ Erreur:", err.response?.data || err.message);
    alert("Impossible de modifier le statut de l'utilisateur");
  } finally {
    setActionLoading(false);
  }
};
  const getRoleBadge = (role: string) => {
    switch(role) {
      case 'ADMIN':
        return <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs rounded-full font-medium">Admin</span>;
      case 'AGENT':
        return <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full font-medium">Agent</span>;
      default:
        return <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded-full font-medium">{role}</span>;
    }
  };

  const getStatusBadge = (enabled: boolean) => {
    return enabled 
      ? <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full font-medium flex items-center">
          <CheckCircle className="w-3 h-3 mr-1" />
          Actif
        </span>
      : <span className="px-2 py-1 bg-red-100 text-red-700 text-xs rounded-full font-medium flex items-center">
          <XCircle className="w-3 h-3 mr-1" />
          Inactif
        </span>;
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "N/A";
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  // Pagination
  const indexOfLastUser = (currentPage + 1) * usersPerPage;
  const indexOfFirstUser = indexOfLastUser - usersPerPage;
  const currentUsers = filteredUsers.slice(indexOfFirstUser, indexOfLastUser);
  const totalPages = Math.ceil(filteredUsers.length / usersPerPage);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent"></div>
          <p className="mt-2 text-gray-600">Chargement des utilisateurs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Utilisateurs</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gérez les administrateurs et agents
          </p>
        </div>
        <button
          onClick={() => navigate('/users/new')}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
        >
          <Plus className="w-4 h-4 mr-2" />
          Nouvel utilisateur
        </button>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard title="Total" value={stats.total} icon={UsersIcon} color="blue" />
        <StatCard title="Administrateurs" value={stats.admins} icon={Shield} color="purple" />
        <StatCard title="Agents" value={stats.agents} icon={UserCircle} color="green" />
        <StatCard title="Actifs" value={stats.active} icon={CheckCircle} color="green" />
      </div>

      {/* Barre de recherche et filtres */}
      <div className="bg-white rounded-xl shadow-sm p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Rechercher un utilisateur..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">Tous les rôles</option>
            <option value="ADMIN">Administrateurs</option>
            <option value="AGENT">Agents</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="ALL">Tous les statuts</option>
            <option value="ACTIVE">Actifs</option>
            <option value="INACTIVE">Inactifs</option>
          </select>
        </div>

        {(searchTerm || roleFilter !== 'ALL' || statusFilter !== 'ALL') && (
          <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
            <Filter className="w-4 h-4" />
            <span>Filtres actifs:</span>
            {searchTerm && (
              <span className="bg-gray-100 px-2 py-1 rounded-full text-xs">
                Recherche: {searchTerm}
              </span>
            )}
            {roleFilter !== 'ALL' && (
              <span className="bg-gray-100 px-2 py-1 rounded-full text-xs">
                Rôle: {roleFilter === 'ADMIN' ? 'Administrateurs' : 'Agents'}
              </span>
            )}
            {statusFilter !== 'ALL' && (
              <span className="bg-gray-100 px-2 py-1 rounded-full text-xs">
                Statut: {statusFilter === 'ACTIVE' ? 'Actifs' : 'Inactifs'}
              </span>
            )}
            <button
              onClick={() => {
                setSearchTerm("");
                setRoleFilter("ALL");
                setStatusFilter("ALL");
              }}
              className="text-red-500 hover:text-red-700 text-xs"
            >
              Effacer tout
            </button>
          </div>
        )}
      </div>

      {/* Message d'erreur */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
          <AlertCircle className="w-5 h-5 mr-2" />
          {error}
        </div>
      )}

      {/* Tableau des utilisateurs */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Utilisateur</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rôle</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date d'ajout</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {currentUsers.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
                        {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                      </div>
                      <div className="ml-3">
                        <p className="text-sm font-medium text-gray-900">
                          {user.firstName} {user.lastName}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center text-sm text-gray-600">
                      <Mail className="w-4 h-4 mr-2 text-gray-400" />
                      {user.email}
                    </div>
                  </td>
                  <td className="px-6 py-4">{getRoleBadge(user.role)}</td>
                  <td className="px-6 py-4">{getStatusBadge(user.enabled)}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{formatDate(user.createdAt)}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => navigate(`/users/${user.id}`)}
                        className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                        title="Voir détails"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => navigate(`/users/${user.id}/edit`)}
                        className="p-1 text-green-600 hover:bg-green-50 rounded"
                        title="Modifier"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      
                      {/* ✅ Bouton Activer/Désactiver */}
                      <button
                        onClick={() => {
                          setSelectedUser(user);
                          setShowStatusModal(true);
                        }}
                        className={`p-1 rounded ${
                          user.enabled 
                            ? 'text-orange-600 hover:bg-orange-50' 
                            : 'text-green-600 hover:bg-green-50'
                        }`}
                        title={user.enabled ? "Désactiver" : "Activer"}
                      >
                        <Power className="w-4 h-4" />
                      </button>
                      
                      <button
                        onClick={() => {
                          setSelectedUser(user);
                          setShowDeleteModal(true);
                        }}
                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                        title="Supprimer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Message si aucun utilisateur */}
        {filteredUsers.length === 0 && (
          <div className="text-center py-12">
            <UsersIcon className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-700 mb-2">Aucun utilisateur trouvé</h3>
            <p className="text-sm text-gray-500">
              {searchTerm || roleFilter !== 'ALL' || statusFilter !== 'ALL'
                ? "Aucun utilisateur ne correspond à vos critères"
                : "Commencez par ajouter votre premier utilisateur"}
            </p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {filteredUsers.length > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-gray-500">
            Affichage de {indexOfFirstUser + 1} à {Math.min(indexOfLastUser, filteredUsers.length)} sur {filteredUsers.length} utilisateurs
          </p>
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(0, prev - 1))}
              disabled={currentPage === 0}
              className="p-2 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            
            {Array.from({ length: totalPages }, (_, i) => (
              <button
                key={i}
                onClick={() => setCurrentPage(i)}
                className={`px-3 py-1 rounded-lg ${
                  currentPage === i
                    ? 'bg-blue-600 text-white'
                    : 'hover:bg-gray-100'
                }`}
              >
                {i + 1}
              </button>
            ))}
            
            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages - 1, prev + 1))}
              disabled={currentPage === totalPages - 1}
              className="p-2 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Modal de confirmation suppression */}
      {showDeleteModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Confirmer la suppression
            </h3>
            <p className="text-gray-600 mb-6">
              Êtes-vous sûr de vouloir supprimer l'utilisateur <br />
              <span className="font-semibold">{selectedUser.firstName} {selectedUser.lastName}</span> ?
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setSelectedUser(null);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={() => handleDelete(selectedUser.id)}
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

      {/* ✅ Modal de confirmation activation/désactivation */}
      {showStatusModal && selectedUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {selectedUser.enabled ? "Désactiver l'utilisateur" : "Activer l'utilisateur"}
            </h3>
            <p className="text-gray-600 mb-6">
              Êtes-vous sûr de vouloir {selectedUser.enabled ? "désactiver" : "activer"} 
              <span className="font-semibold"> {selectedUser.firstName} {selectedUser.lastName}</span> ?
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowStatusModal(false);
                  setSelectedUser(null);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={() => handleToggleStatus(selectedUser)}
                disabled={actionLoading}
                className={`px-4 py-2 text-white rounded-lg disabled:opacity-50 flex items-center ${
                  selectedUser.enabled 
                    ? 'bg-orange-600 hover:bg-orange-700' 
                    : 'bg-green-600 hover:bg-green-700'
                }`}
              >
                {actionLoading ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    {selectedUser.enabled ? "Désactivation..." : "Activation..."}
                  </>
                ) : (
                  selectedUser.enabled ? "Désactiver" : "Activer"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Composant StatCard
interface StatCardProps {
  title: string;
  value: number;
  icon: React.ElementType;
  color: 'blue' | 'purple' | 'green' | 'orange';
}

const StatCard = ({ title, value, icon: Icon, color }: StatCardProps) => {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    purple: 'bg-purple-50 text-purple-600',
    green: 'bg-green-50 text-green-600',
    orange: 'bg-orange-50 text-orange-600'
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-4 hover:shadow-md transition-all">
      <div className={`p-2 rounded-lg ${colors[color]} inline-block mb-2`}>
        <Icon className="w-4 h-4" />
      </div>
      <p className="text-sm text-gray-500">{title}</p>
      <p className="text-xl font-bold text-gray-800">{value}</p>
    </div>
  );
};
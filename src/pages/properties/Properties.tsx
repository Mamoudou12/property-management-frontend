// src/pages/Properties.tsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Home, Plus, Search, Filter, MoreVertical, 
  Edit, Trash2, Eye, MapPin, Users, Euro,
  ChevronLeft, ChevronRight, Grid3x3, List,
  Building2, Key, Calendar, AlertCircle, Hash
} from "lucide-react";
import { authAxios } from "../../services/authService";

// Types avec vos attributs
interface Property {
  id: number;
  propertyReference: string;
  propertyType: string;
  address: string;
  area: number;
  numberOfRooms: number;
  monthlyRent: number;
  status: string;
  description?: string;
  imageUrl?: string;
  tenant?: {
    id: number;
    firstName: string;
    lastName: string;
  };
}

interface PropertiesResponse {
  content: Property[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

// URL de base du backend
const API_BASE_URL = "http://localhost:8080";

export default function Properties() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // ✅ État pour le rôle utilisateur
  const [userRole, setUserRole] = useState<string | null>(null);
  
  // État des propriétés
  const [properties, setProperties] = useState<Property[]>([]);
  const [filteredProperties, setFilteredProperties] = useState<Property[]>([]);
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [pageSize] = useState(10);
  
  // Filtres et recherche
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  
  // Types de propriétés (pour le filtre)
  const [propertyTypes, setPropertyTypes] = useState<string[]>([]);
  
  // Propriété sélectionnée pour les actions
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Statistiques
  const [stats, setStats] = useState({
    total: 0,
    available: 0,
    rented: 0,
    maintenance: 0
  });

  // Fonction pour sécuriser les tableaux
  const ensureArray = <T,>(data: T[] | null | undefined): T[] => {
    return Array.isArray(data) ? data : [];
  };

  // Fonction pour construire l'URL complète de l'image
  const getImageUrl = (imageUrl?: string) => {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http')) return imageUrl;
    return `${API_BASE_URL}${imageUrl}`;
  };

  // ✅ Récupérer le rôle au chargement
  useEffect(() => {
    const role = localStorage.getItem("userRole");
    setUserRole(role);
  }, []);

  useEffect(() => {
    fetchProperties();
    fetchStats();
  }, [currentPage]);

  useEffect(() => {
    filterProperties();
  }, [searchTerm, statusFilter, typeFilter, properties]);

  const fetchProperties = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const client = authAxios(token!);
      
      // Construire l'URL avec les paramètres de pagination
      let url = `/api/properties?page=${currentPage}&size=${pageSize}`;
      if (statusFilter !== "ALL") url += `&status=${statusFilter}`;
      if (typeFilter !== "ALL") url += `&type=${typeFilter}`;
      
      const response = await client.get(url);
      console.log("Propriétés reçues:", response.data);
      
      // Adapter selon le format de réponse (Spring Boot paginé ou non)
      if (response.data && response.data.content) {
        // Format paginé
        setProperties(response.data.content);
        setTotalPages(response.data.totalPages);
        setTotalElements(response.data.totalElements);
      } else if (Array.isArray(response.data)) {
        // Format tableau simple
        setProperties(response.data);
        setTotalPages(1);
        setTotalElements(response.data.length);
      } else {
        setProperties([]);
      }
      
    } catch (err: any) {
      console.error("Erreur chargement propriétés:", err);
      setError("Impossible de charger les propriétés");
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem("token");
      const client = authAxios(token!);
      
      const response = await client.get("/api/properties/stats");
      console.log("Stats reçues:", response.data);
      
      setStats({
        total: response.data.totalProperties || 0,
        available: response.data.available || response.data.availableProperties || 0,
        rented: response.data.rented || response.data.rentedProperties || 0,
        maintenance: response.data.maintenance || 0
      });

      // Extraire les types de propriétés pour le filtre
      if (response.data.propertiesByType) {
        setPropertyTypes(response.data.propertiesByType.map((item: any) => item.type));
      } else {
        // Types par défaut si non fournis
        setPropertyTypes(["Appartement", "Maison", "Studio", "Local commercial", "Bureau"]);
      }
      
    } catch (err: any) {
      console.warn("Impossible de charger les stats", err);
    }
  };

  const filterProperties = () => {
    let filtered = [...properties];
    
    // Filtre par recherche
    if (searchTerm) {
      filtered = filtered.filter(p => 
        p.propertyReference?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.address?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    // Filtre par statut (si pas déjà appliqué par l'API)
    if (statusFilter !== "ALL") {
      filtered = filtered.filter(p => p.status === statusFilter);
    }
    
    // Filtre par type (si pas déjà appliqué par l'API)
    if (typeFilter !== "ALL") {
      filtered = filtered.filter(p => p.propertyType === typeFilter);
    }
    
    setFilteredProperties(filtered);
  };

  const handleDelete = async (id: number) => {
    try {
      const token = localStorage.getItem("token");
      const client = authAxios(token!);
      
      await client.delete(`/api/properties/${id}`);
      
      // Recharger les propriétés
      fetchProperties();
      fetchStats();
      setShowDeleteModal(false);
      setSelectedProperty(null);
      
    } catch (err: any) {
      console.error("Erreur suppression:", err);
      alert("Impossible de supprimer la propriété");
    }
  };

  const getStatusBadge = (status: string) => {
    const statusMap: Record<string, { color: string; text: string }> = {
      'AVAILABLE': { color: 'bg-green-100 text-green-700', text: 'Disponible' },
      'RENTED': { color: 'bg-blue-100 text-blue-700', text: 'Loué' },
      'MAINTENANCE': { color: 'bg-orange-100 text-orange-700', text: 'Maintenance' }
    };

    const defaultStatus = { color: 'bg-gray-100 text-gray-700', text: status };
    const statusInfo = statusMap[status] || defaultStatus;

    return (
      <span className={`px-2 py-1 ${statusInfo.color} text-xs rounded-full font-medium`}>
        {statusInfo.text}
      </span>
    );
  };

  const formatAmount = (amount: number) => {
    return amount?.toLocaleString() || '0';
  };

  // ✅ Vérification du rôle
  const isAdmin = userRole === 'ADMIN';

  if (loading && properties.length === 0) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent"></div>
          <p className="mt-2 text-gray-600">Chargement des propriétés...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Propriétés</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gérez votre parc immobilier
          </p>
        </div>
        <button
          onClick={() => navigate('/properties/new')}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center transition-colors"
        >
          <Plus className="w-4 h-4 mr-2" />
          Nouvelle propriété
        </button>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Total"
          value={stats.total}
          icon={Building2}
          color="blue"
        />
        <StatCard
          title="Disponibles"
          value={stats.available}
          icon={Key}
          color="green"
        />
        <StatCard
          title="Louées"
          value={stats.rented}
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Maintenance"
          value={stats.maintenance}
          icon={AlertCircle}
          color="orange"
        />
      </div>

      {/* Barre de recherche et filtres */}
      <div className="bg-white rounded-xl shadow-sm p-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Recherche */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Rechercher une propriété..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Filtres */}
          <div className="flex gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Tous les statuts</option>
              <option value="AVAILABLE">Disponibles</option>
              <option value="RENTED">Louées</option>
              <option value="MAINTENANCE">Maintenance</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">Tous les types</option>
              {propertyTypes.map(type => (
                <option key={type} value={type}>{type}</option>
              ))}
            </select>

            {/* Bouton pour changer de vue */}
            <div className="flex border border-gray-300 rounded-lg overflow-hidden">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 ${viewMode === 'grid' ? 'bg-blue-50 text-blue-600' : 'bg-white text-gray-600'}`}
              >
                <Grid3x3 className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 ${viewMode === 'list' ? 'bg-blue-50 text-blue-600' : 'bg-white text-gray-600'}`}
              >
                <List className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Résumé des filtres */}
        {(searchTerm || statusFilter !== 'ALL' || typeFilter !== 'ALL') && (
          <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
            <Filter className="w-4 h-4" />
            <span>Filtres actifs:</span>
            {searchTerm && (
              <span className="bg-gray-100 px-2 py-1 rounded-full text-xs">
                Recherche: {searchTerm}
              </span>
            )}
            {statusFilter !== 'ALL' && (
              <span className="bg-gray-100 px-2 py-1 rounded-full text-xs">
                Statut: {statusFilter}
              </span>
            )}
            {typeFilter !== 'ALL' && (
              <span className="bg-gray-100 px-2 py-1 rounded-full text-xs">
                Type: {typeFilter}
              </span>
            )}
            <button
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("ALL");
                setTypeFilter("ALL");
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

      {/* Liste des propriétés */}
      {filteredProperties.length > 0 ? (
        viewMode === 'grid' ? (
          // Vue Grille
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                onView={() => navigate(`/properties/${property.id}`)}
                onEdit={() => navigate(`/properties/${property.id}/edit`)}
                onDelete={() => {
                  setSelectedProperty(property);
                  setShowDeleteModal(true);
                }}
                getStatusBadge={getStatusBadge}
                formatAmount={formatAmount}
                getImageUrl={getImageUrl}
                isAdmin={isAdmin} // ✅ Passage de la prop
              />
            ))}
          </div>
        ) : (
          // Vue Liste
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Image</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Référence</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Adresse</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Loyer</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Surface</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Pièces</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredProperties.map((property) => (
                  <tr key={property.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-100">
                        {property.imageUrl ? (
                          <img 
                            src={getImageUrl(property.imageUrl)} 
                            alt={property.propertyReference}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              e.currentTarget.src = 'https://via.placeholder.com/48?text=No+Image';
                            }}
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-r from-blue-500 to-indigo-600">
                            <span className="text-white text-sm font-bold">
                              {property.propertyReference?.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <Hash className="w-4 h-4 text-gray-400 mr-2" />
                        <span className="font-medium text-gray-900">{property.propertyReference}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{property.address || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{property.propertyType}</td>
                    <td className="px-6 py-4">{getStatusBadge(property.status)}</td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {property.monthlyRent?.toLocaleString()} MRU
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{property.area || '-'} m²</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{property.numberOfRooms || '-'}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => navigate(`/properties/${property.id}`)}
                          className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                          title="Voir détails"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => navigate(`/properties/${property.id}/edit`)}
                          className="p-1 text-green-600 hover:bg-green-50 rounded"
                          title="Modifier"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        {/* ✅ Bouton suppression conditionnel */}
                        {isAdmin && (
                          <button
                            onClick={() => {
                              setSelectedProperty(property);
                              setShowDeleteModal(true);
                            }}
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : (
        <div className="bg-white rounded-xl shadow-sm p-12 text-center">
          <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-700 mb-2">Aucune propriété trouvée</h3>
          <p className="text-sm text-gray-500 mb-6">
            {searchTerm || statusFilter !== 'ALL' || typeFilter !== 'ALL'
              ? "Aucune propriété ne correspond à vos critères"
              : "Commencez par ajouter votre première propriété"}
          </p>
          {(searchTerm || statusFilter !== 'ALL' || typeFilter !== 'ALL') && (
            <button
              onClick={() => {
                setSearchTerm("");
                setStatusFilter("ALL");
                setTypeFilter("ALL");
              }}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium"
            >
              Effacer les filtres
            </button>
          )}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center items-center space-x-2">
          <button
            onClick={() => setCurrentPage(Math.max(0, currentPage - 1))}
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
            onClick={() => setCurrentPage(Math.min(totalPages - 1, currentPage + 1))}
            disabled={currentPage === totalPages - 1}
            className="p-2 border rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Modal de confirmation de suppression */}
      {showDeleteModal && selectedProperty && isAdmin && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Confirmer la suppression
            </h3>
            <p className="text-gray-600 mb-6">
              Êtes-vous sûr de vouloir supprimer la propriété "{selectedProperty.propertyReference}" ? 
              Cette action est irréversible.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setSelectedProperty(null);
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={() => handleDelete(selectedProperty.id)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Composant pour les cartes de propriétés (vue grille)
interface PropertyCardProps {
  property: Property;
  onView: () => void;
  onEdit: () => void;
  onDelete: () => void;
  getStatusBadge: (status: string) => JSX.Element;
  formatAmount: (amount: number) => string;
  getImageUrl: (url?: string) => string | null;
  isAdmin: boolean; // ✅ Ajout de la prop
}

const PropertyCard = ({ property, onView, onEdit, onDelete, getStatusBadge, formatAmount, getImageUrl, isAdmin }: PropertyCardProps) => {
  const [imageError, setImageError] = useState(false);
  const fullImageUrl = getImageUrl(property.imageUrl);

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-all group">
      <div className="h-40 bg-gradient-to-r from-blue-500 to-indigo-600 relative">
        {fullImageUrl && !imageError ? (
          <img 
            src={fullImageUrl} 
            alt={property.propertyReference} 
            className="w-full h-full object-cover"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-white text-4xl font-bold">
            {property.propertyReference?.charAt(0).toUpperCase()}
          </div>
        )}
        <div className="absolute top-2 right-2">
          {getStatusBadge(property.status)}
        </div>
      </div>
      
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 mb-1 group-hover:text-blue-600">
          {property.propertyReference}
        </h3>
        
        <p className="text-sm text-gray-500 mb-2 flex items-center">
          <MapPin className="w-3 h-3 mr-1" />
          {property.address ? property.address.split(',')[0] : 'Adresse non spécifiée'}
        </p>
        
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-gray-600">{property.propertyType}</span>
          <span className="text-sm font-semibold text-green-600">
            {formatAmount(property.monthlyRent || 0)} MRU
          </span>
        </div>
        
        <div className="flex items-center justify-between text-xs text-gray-500 mb-4">
          <span>{property.numberOfRooms || '-'} pièces</span>
          <span>{property.area || '-'} m²</span>
        </div>
        
        <div className="flex justify-end space-x-2 pt-3 border-t border-gray-100">
          <button
            onClick={onView}
            className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
            title="Voir détails"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            onClick={onEdit}
            className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors"
            title="Modifier"
          >
            <Edit className="w-4 h-4" />
          </button>
          {/* ✅ Bouton suppression conditionnel */}
          {isAdmin && (
            <button
              onClick={onDelete}
              className="p-1 text-red-600 hover:bg-red-50 rounded transition-colors"
              title="Supprimer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

// Composant pour les cartes de statistiques
interface StatCardProps {
  title: string;
  value: number;
  icon: React.ElementType;
  color: 'blue' | 'green' | 'orange' | 'purple';
}

const StatCard = ({ title, value, icon: Icon, color }: StatCardProps) => {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    orange: 'bg-orange-50 text-orange-600',
    purple: 'bg-purple-50 text-purple-600'
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-4 hover:shadow-md transition-all">
      <div className="flex items-center justify-between mb-2">
        <div className={`p-2 rounded-lg ${colors[color]}`}>
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <p className="text-sm text-gray-500 mb-1">{title}</p>
      <p className="text-xl font-bold text-gray-800">{value}</p>
    </div>
  );
};
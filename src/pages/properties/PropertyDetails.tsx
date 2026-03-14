// src/pages/PropertyDetails.tsx
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { 
  Home, MapPin, Users, Euro, Calendar, 
  Edit, Trash2, ArrowLeft, Building2, Key,
  FileText, Phone, Mail, AlertCircle, Hash, Ruler, DoorOpen,
  Maximize2, X, Download
} from "lucide-react";
import { authAxios } from "../../services/authService";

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
    email: string;
    phone: string;
  };
}

// URL de base du backend
const API_BASE_URL = "http://localhost:8080";

export default function PropertyDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showImageModal, setShowImageModal] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    fetchProperty();
  }, [id]);

  const fetchProperty = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const client = authAxios(token!);
      
      const response = await client.get(`/api/properties/${id}`);
      console.log("Propriété reçue:", response.data);
      setProperty(response.data);
    } catch (err: any) {
      console.error("Erreur chargement propriété:", err);
      setError("Impossible de charger les détails de la propriété");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      const token = localStorage.getItem("token");
      const client = authAxios(token!);
      
      await client.delete(`/api/properties/${id}`);
      navigate("/properties");
    } catch (err: any) {
      console.error("Erreur suppression:", err);
      alert("Impossible de supprimer la propriété");
    }
  };

  const getFullImageUrl = (url?: string) => {
    if (!url) return null;
    if (url.startsWith('http')) return url;
    return `${API_BASE_URL}${url}`;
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
      <span className={`px-3 py-1 ${statusInfo.color} text-sm rounded-full font-medium`}>
        {statusInfo.text}
      </span>
    );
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

  if (error || !property) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center bg-white p-8 rounded-xl shadow-sm">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <p className="text-gray-600">{error || "Propriété non trouvée"}</p>
          <button
            onClick={() => navigate("/properties")}
            className="mt-4 text-blue-600 hover:text-blue-700"
          >
            Retour aux propriétés
          </button>
        </div>
      </div>
    );
  }

  const fullImageUrl = getFullImageUrl(property.imageUrl);

  return (
    <div className="space-y-6">
      {/* Header avec navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate("/properties")}
          className="flex items-center text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Retour aux propriétés
        </button>
        <div className="flex space-x-3">
          <button
            onClick={() => navigate(`/properties/${id}/edit`)}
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

      {/* En-tête avec nom et statut */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center">
              <Home className="w-8 h-8 text-white" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-2xl font-bold text-gray-900">
                  {property.propertyReference}
                </h1>
                <span className="text-sm text-gray-400">(ID: {property.id})</span>
              </div>
              <p className="text-gray-500 flex items-center mt-1">
                <MapPin className="w-4 h-4 mr-1" />
                {property.address || 'Adresse non spécifiée'}
              </p>
            </div>
          </div>
          {getStatusBadge(property.status)}
        </div>
      </div>

      {/* Section Image - Améliorée et plus visible */}
      {fullImageUrl ? (
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="relative group">
            {/* Image principale */}
            <div className="relative h-[400px] bg-gray-100">
              <img
                src={fullImageUrl}
                alt={property.propertyReference}
                className="w-full h-full object-contain"
                onError={() => setImageError(true)}
              />
              
              {/* Overlay au survol */}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
                <div className="flex space-x-3">
                  <button
                    onClick={() => setShowImageModal(true)}
                    className="p-3 bg-white rounded-full hover:bg-gray-100 transition-colors transform hover:scale-110"
                    title="Agrandir l'image"
                  >
                    <Maximize2 className="w-6 h-6 text-gray-700" />
                  </button>
                  <a
                    href={fullImageUrl}
                    download={`${property.propertyReference}.jpg`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-3 bg-white rounded-full hover:bg-gray-100 transition-colors transform hover:scale-110"
                    title="Télécharger l'image"
                  >
                    <Download className="w-6 h-6 text-gray-700" />
                  </a>
                </div>
              </div>
            </div>

            {/* Légende de l'image */}
            <div className="px-6 py-3 bg-gray-50 border-t border-gray-200 flex justify-between items-center">
              <span className="text-sm text-gray-600">
                Image de la propriété • Cliquez pour agrandir
              </span>
              <span className="text-xs text-gray-400">
                {property.imageUrl?.split('/').pop()}
              </span>
            </div>
          </div>
        </div>
      ) : (
        // Placeholder quand pas d'image
        <div className="bg-white rounded-xl shadow-sm overflow-hidden">
          <div className="h-[300px] bg-gradient-to-r from-gray-100 to-gray-200 flex flex-col items-center justify-center">
            <Home className="w-24 h-24 text-gray-400 mb-4" />
            <p className="text-gray-500 text-lg">Aucune image disponible</p>
            <p className="text-gray-400 text-sm mt-2">
              Pour cette propriété
            </p>
            <button
              onClick={() => navigate(`/properties/${id}/edit`)}
              className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
            >
              <Edit className="w-4 h-4 mr-2" />
              Ajouter une image
            </button>
          </div>
        </div>
      )}

      {/* Informations principales */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Colonne de gauche - Détails */}
        <div className="lg:col-span-2 space-y-6">
          {/* Caractéristiques */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Caractéristiques</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <Hash className="w-5 h-5 text-blue-600 mx-auto mb-2" />
                <p className="text-xs text-gray-500">Référence</p>
                <p className="font-medium text-sm">{property.propertyReference}</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <Building2 className="w-5 h-5 text-purple-600 mx-auto mb-2" />
                <p className="text-xs text-gray-500">Type</p>
                <p className="font-medium">{property.propertyType}</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <Euro className="w-5 h-5 text-green-600 mx-auto mb-2" />
                <p className="text-xs text-gray-500">Loyer mensuel</p>
                <p className="font-medium">{property.monthlyRent?.toLocaleString()} MRU</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <Ruler className="w-5 h-5 text-orange-600 mx-auto mb-2" />
                <p className="text-xs text-gray-500">Surface</p>
                <p className="font-medium">{property.area || '-'} m²</p>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <DoorOpen className="w-5 h-5 text-indigo-600 mx-auto mb-2" />
                <p className="text-xs text-gray-500">Pièces</p>
                <p className="font-medium">{property.numberOfRooms || '-'}</p>
              </div>
            </div>
          </div>

          {/* Description */}
          {property.description && (
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Description</h2>
              <p className="text-gray-600 whitespace-pre-line">{property.description}</p>
            </div>
          )}

          {/* Locataire actuel (si présent) */}
          {property.tenant && (
            <div className="bg-white rounded-xl shadow-sm p-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Locataire actuel</h2>
              <div className="flex items-start space-x-4">
                <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-gray-900">
                    {property.tenant.firstName} {property.tenant.lastName}
                  </p>
                  <div className="mt-2 space-y-1">
                    <p className="text-sm text-gray-600 flex items-center">
                      <Mail className="w-4 h-4 mr-2" />
                      {property.tenant.email}
                    </p>
                    <p className="text-sm text-gray-600 flex items-center">
                      <Phone className="w-4 h-4 mr-2" />
                      {property.tenant.phone || "Non renseigné"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Colonne de droite - Informations supplémentaires */}
        <div className="space-y-6">
          {/* Informations générales */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Informations</h2>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">ID</span>
                <span className="font-medium">#{property.id}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Référence</span>
                <span className="font-medium">{property.propertyReference}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Adresse</span>
                <span className="font-medium text-right">{property.address || '-'}</span>
              </div>
            </div>
          </div>

          {/* Actions rapides */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Actions rapides</h2>
            <div className="space-y-2">
              <button
                onClick={() => navigate(`/leases/new?property=${id}`)}
                className="w-full text-left px-4 py-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <FileText className="w-5 h-5 text-blue-600 inline mr-3" />
                Créer un bail
              </button>
              <button
                onClick={() => navigate(`/maintenance/new?property=${id}`)}
                className="w-full text-left px-4 py-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <AlertCircle className="w-5 h-5 text-orange-600 inline mr-3" />
                Planifier une maintenance
              </button>
              <button
                onClick={() => navigate(`/visits/new?property=${id}`)}
                className="w-full text-left px-4 py-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <Calendar className="w-5 h-5 text-green-600 inline mr-3" />
                Programmer une visite
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal de confirmation de suppression */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              Confirmer la suppression
            </h3>
            <p className="text-gray-600 mb-6">
              Êtes-vous sûr de vouloir supprimer la propriété "{property.propertyReference}" ? 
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
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal d'agrandissement d'image */}
      {showImageModal && fullImageUrl && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50 p-4">
          <button
            onClick={() => setShowImageModal(false)}
            className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
          >
            <X className="w-6 h-6 text-white" />
          </button>
          
          <div className="max-w-6xl max-h-[90vh] relative">
            <img
              src={fullImageUrl}
              alt={property.propertyReference}
              className="max-w-full max-h-[90vh] object-contain"
            />
            
            <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 bg-black/50 text-white px-4 py-2 rounded-lg text-sm">
              {property.propertyReference}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
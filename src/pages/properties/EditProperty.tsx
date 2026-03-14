// src/pages/EditProperty.tsx
import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Save, ArrowLeft, AlertCircle, Upload, X, Trash2 } from "lucide-react";
import { authAxios } from "../../services/authService";

interface PropertyForm {
  propertyReference: string;
  propertyType: string;
  address: string;
  area: number;
  numberOfRooms: number;
  monthlyRent: number;
  status: string;
  description: string;
  imageUrl: string;
}

// URL de base du backend
const API_BASE_URL = "http://localhost:8080";

export default function EditProperty() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [error, setError] = useState("");
  
  // États pour l'upload d'image
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [uploadError, setUploadError] = useState("");
  
  const [formData, setFormData] = useState<PropertyForm>({
    propertyReference: "",
    propertyType: "Appartement",
    address: "",
    area: 0,
    numberOfRooms: 1,
    monthlyRent: 0,
    status: "AVAILABLE",
    description: "",
    imageUrl: ""
  });

  const propertyTypes = [
    "Appartement",
    "Maison",
    "Studio",
    "Local commercial",
    "Bureau",
    "Villa"
  ];

  const statusOptions = [
    { value: "AVAILABLE", label: "Disponible" },
    { value: "RENTED", label: "Loué" },
    { value: "MAINTENANCE", label: "Maintenance" }
  ];

  useEffect(() => {
    fetchProperty();
  }, [id]);

  const fetchProperty = async () => {
    try {
      setFetchLoading(true);
      const token = localStorage.getItem("token");
      const client = authAxios(token!);
      
      const response = await client.get(`/api/properties/${id}`);
      const property = response.data;
      
      setFormData({
        propertyReference: property.propertyReference || "",
        propertyType: property.propertyType || "Appartement",
        address: property.address || "",
        area: property.area || 0,
        numberOfRooms: property.numberOfRooms || 1,
        monthlyRent: property.monthlyRent || 0,
        status: property.status || "AVAILABLE",
        description: property.description || "",
        imageUrl: property.imageUrl || ""
      });
    } catch (err: any) {
      console.error("Erreur chargement:", err);
      setError("Impossible de charger la propriété");
    } finally {
      setFetchLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? parseFloat(value) || 0 : value
    }));
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Vérifier le type de fichier
      if (!file.type.startsWith('image/')) {
        setUploadError("Le fichier doit être une image");
        return;
      }
      
      // Vérifier la taille (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        setUploadError("L'image ne doit pas dépasser 10MB");
        return;
      }

      setSelectedFile(file);
      setUploadError("");
      
      // Créer une URL de prévisualisation
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    try {
      setUploadLoading(true);
      setUploadError("");
      
      const token = localStorage.getItem("token");
      const client = authAxios(token!);

      const formData = new FormData();
      formData.append("file", selectedFile);

      const response = await client.post("/api/files/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      // L'URL retournée par le backend
      const imageUrl = response.data;
      setFormData(prev => ({ ...prev, imageUrl }));
      
      // Reset file selection
      setSelectedFile(null);
      setPreviewUrl("");
      
    } catch (err: any) {
      console.error("Erreur upload:", err);
      setUploadError("Impossible d'uploader l'image");
    } finally {
      setUploadLoading(false);
    }
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    setPreviewUrl("");
    setUploadError("");
  };

  const handleRemoveImage = () => {
    setFormData(prev => ({ ...prev, imageUrl: "" }));
  };

  const getFullImageUrl = (url: string) => {
    if (!url) return "";
    if (url.startsWith('http')) return url;
    return `${API_BASE_URL}${url}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      setError("");
      
      const token = localStorage.getItem("token");
      const client = authAxios(token!);
      
      await client.put(`/api/properties/${id}`, formData);
      
      navigate(`/properties/${id}`);
    } catch (err: any) {
      console.error("Erreur modification:", err);
      setError("Impossible de modifier la propriété");
    } finally {
      setLoading(false);
    }
  };

  if (fetchLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent"></div>
          <p className="mt-2 text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => navigate(`/properties/${id}`)}
          className="flex items-center text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Retour aux détails
        </button>
        <h1 className="text-2xl font-bold text-gray-800">Modifier la propriété</h1>
      </div>

      {/* Formulaire */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
            <AlertCircle className="w-5 h-5 mr-2" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Référence */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Référence *
            </label>
            <input
              type="text"
              name="propertyReference"
              value={formData.propertyReference}
              onChange={handleChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Type et Statut */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Type *
              </label>
              <select
                name="propertyType"
                value={formData.propertyType}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {propertyTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Statut *
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {statusOptions.map(option => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Adresse */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Adresse
            </label>
            <input
              type="text"
              name="address"
              value={formData.address}
              onChange={handleChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Caractéristiques */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Loyer (MRU)
              </label>
              <input
                type="number"
                name="monthlyRent"
                value={formData.monthlyRent}
                onChange={handleChange}
                min="0"
                step="0.01"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Surface (m²)
              </label>
              <input
                type="number"
                name="area"
                value={formData.area}
                onChange={handleChange}
                min="0"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nombre de pièces
              </label>
              <input
                type="number"
                name="numberOfRooms"
                value={formData.numberOfRooms}
                onChange={handleChange}
                min="1"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Upload d'image */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Image de la propriété
            </label>
            
            {/* Image actuelle */}
            {formData.imageUrl && !selectedFile && (
              <div className="mb-4 relative">
                <p className="text-xs text-gray-500 mb-2">Image actuelle :</p>
                <div className="relative inline-block">
                  <img
                    src={getFullImageUrl(formData.imageUrl)}
                    alt="Aperçu"
                    className="w-48 h-32 object-cover rounded-lg border border-gray-200"
                    onError={(e) => {
                      e.currentTarget.src = 'https://via.placeholder.com/200x150?text=Erreur+chargement';
                    }}
                  />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                    title="Supprimer l'image"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Zone d'upload */}
            {!formData.imageUrl && !selectedFile && (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="image-upload"
                />
                <label
                  htmlFor="image-upload"
                  className="cursor-pointer inline-flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                >
                  <Upload className="w-4 h-4 mr-2" />
                  Choisir une image
                </label>
                <p className="text-xs text-gray-500 mt-2">
                  PNG, JPG, JPEG (max 10MB)
                </p>
              </div>
            )}

            {/* Prévisualisation de l'image sélectionnée */}
            {selectedFile && previewUrl && (
              <div className="relative">
                <p className="text-xs text-gray-500 mb-2">Nouvelle image :</p>
                <div className="relative inline-block">
                  <img
                    src={previewUrl}
                    alt="Prévisualisation"
                    className="w-48 h-32 object-cover rounded-lg border border-gray-200"
                  />
                  <button
                    type="button"
                    onClick={removeSelectedFile}
                    className="absolute -top-2 -right-2 p-1 bg-red-500 text-white rounded-full hover:bg-red-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                
                {!formData.imageUrl && (
                  <button
                    type="button"
                    onClick={handleUpload}
                    disabled={uploadLoading}
                    className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm"
                  >
                    {uploadLoading ? "Upload en cours..." : "Uploader cette image"}
                  </button>
                )}
              </div>
            )}

            {/* Message d'erreur upload */}
            {uploadError && (
              <p className="text-red-500 text-sm mt-2">{uploadError}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Boutons */}
          <div className="flex justify-end space-x-3 pt-4 border-t">
            <button
              type="button"
              onClick={() => navigate(`/properties/${id}`)}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              <Save className="w-4 h-4 mr-2" />
              {loading ? "Modification..." : "Enregistrer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
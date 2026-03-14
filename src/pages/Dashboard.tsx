import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { logout, isAuthenticated, authAxios } from "../services/authService";
import { 
  Home, Users, Key, Euro, TrendingUp, Calendar, 
  PieChart, BarChart3, Activity, AlertCircle, Building,
  DollarSign, Percent, UserPlus, FileText
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart as RePieChart, Pie, Cell,
  AreaChart, Area
} from 'recharts';

// Types basés sur votre documentation API
interface StatsResponse {
  totalProperties: number;
  totalAvailableProperties: number;
  totalRentedProperties: number;
  totalRevenue: number;
  totalMonthlyRevenue: number;
}

interface Property {
  id: number;
  name: string;
  description?: string;
  propertyType: string;
  status: 'AVAILABLE' | 'RENTED' | 'MAINTENANCE';
  rentAmount?: number;
  address?: string;
  city?: string;
  createdAt: string;
}

interface Tenant {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  createdAt: string;
}

interface Lease {
  id: number;
  propertyId: number;
  tenantId: number;
  startDate: string;
  endDate: string;
  rentAmount: number;
  status: 'ACTIVE' | 'EXPIRED' | 'PENDING';
  property?: Property;
  tenant?: Tenant;
}

interface RevenueData {
  month: string;
  amount: number;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [apiErrors, setApiErrors] = useState<string[]>([]);
  
  // États pour les données
  const [stats, setStats] = useState<StatsResponse>({
    totalProperties: 0,
    totalAvailableProperties: 0,
    totalRentedProperties: 0,
    totalRevenue: 0,
    totalMonthlyRevenue: 0
  });
  
  const [properties, setProperties] = useState<Property[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [leases, setLeases] = useState<Lease[]>([]);
  const [revenueHistory, setRevenueHistory] = useState<RevenueData[]>([]);
  const [propertiesByType, setPropertiesByType] = useState<{ type: string; count: number; }[]>([]);

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

  // Fonction utilitaire pour sécuriser les tableaux
  const ensureArray = <T,>(data: T[] | null | undefined): T[] => {
    return Array.isArray(data) ? data : [];
  };

  useEffect(() => {
    if (!isAuthenticated()) {
      navigate("/login");
      return;
    }

    const fetchDashboardData = async () => {
  try {
    setLoading(true);
    setError("");
    setApiErrors([]);
    
    const token = localStorage.getItem("token");
    const client = authAxios(token!);

    // 1. Récupérer les stats
    try {
      const statsResponse = await client.get("/api/properties/stats");
      console.log("Stats reçues:", statsResponse.data);
      
      if (statsResponse.data) {
        setStats({
          totalProperties: statsResponse.data.totalProperties || 0,
          totalAvailableProperties: statsResponse.data.available || statsResponse.data.availableProperties || 0,
          totalRentedProperties: statsResponse.data.rented || statsResponse.data.rentedProperties || 0,
          totalRevenue: statsResponse.data.totalRevenue || 0,
          totalMonthlyRevenue: statsResponse.data.totalMonthlyRevenue || 0
        });
      }
    } catch (err: any) {
      console.warn("Stats non disponibles", err);
      setApiErrors(prev => [...prev, "Impossible de charger les statistiques"]);
    }

    // 2. Récupérer toutes les propriétés
    try {
      const propertiesResponse = await client.get("/api/properties");
      console.log("Propriétés reçues:", propertiesResponse.data);
      
      // ✅ GESTION DU FORMAT PAGINÉ SPRING BOOT
      let propertiesData = [];
      if (propertiesResponse.data && propertiesResponse.data.content) {
        // Format paginé : { content: [...], totalElements, ... }
        propertiesData = propertiesResponse.data.content;
      } else if (Array.isArray(propertiesResponse.data)) {
        // Format tableau simple
        propertiesData = propertiesResponse.data;
      } else if (propertiesResponse.data && typeof propertiesResponse.data === 'object') {
        // Autre format objet, essayer de trouver un tableau
        propertiesData = propertiesResponse.data.data || propertiesResponse.data.results || [];
      }
      
      console.log("Propriétés extraites:", propertiesData);
      setProperties(propertiesData);
      
      // Extraire les types des propriétés
      if (propertiesData.length > 0) {
        extractTypesFromProperties(propertiesData);
      }
    } catch (err: any) {
      console.warn("Propriétés non disponibles", err);
      setApiErrors(prev => [...prev, "Impossible de charger les propriétés"]);
    }

    // 3. Récupérer tous les locataires
    try {
      const tenantsResponse = await client.get("/api/tenants");
      console.log("Locataires reçus:", tenantsResponse.data);
      
      // Adapter selon le format (paginé ou non)
      let tenantsData = [];
      if (tenantsResponse.data && tenantsResponse.data.content) {
        tenantsData = tenantsResponse.data.content;
      } else if (Array.isArray(tenantsResponse.data)) {
        tenantsData = tenantsResponse.data;
      } else {
        tenantsData = tenantsResponse.data || [];
      }
      
      setTenants(tenantsData);
    } catch (err: any) {
      console.warn("Locataires non disponibles", err);
      setApiErrors(prev => [...prev, "Impossible de charger les locataires"]);
    }

    // 4. Récupérer tous les baux
    try {
      const leasesResponse = await client.get("/api/leases");
      console.log("Baux reçus:", leasesResponse.data);
      
      // Adapter selon le format
      let leasesData = [];
      if (leasesResponse.data && leasesResponse.data.content) {
        leasesData = leasesResponse.data.content;
      } else if (Array.isArray(leasesResponse.data)) {
        leasesData = leasesResponse.data;
      } else {
        leasesData = leasesResponse.data || [];
      }
      
      setLeases(leasesData);
      
      // Générer l'historique des revenus
      if (leasesData.length > 0) {
        generateRevenueHistory(leasesData);
      }
    } catch (err: any) {
      console.warn("Baux non disponibles", err);
      setApiErrors(prev => [...prev, "Impossible de charger les baux"]);
    }

  } catch (error: any) {
    console.error("Erreur dashboard:", error);
    setError("Impossible de charger les données. Veuillez réessayer.");
  } finally {
    setLoading(false);
  }
};

    fetchDashboardData();
  }, [navigate]);

  // Extraire les types de propriétés
  // Remplacer la fonction extractTypesFromProperties par celle-ci :

const extractTypesFromProperties = (propertiesData: Property[]) => {
  console.log("Données propriétés pour extraction des types:", propertiesData);
  
  const typeCount: { [key: string]: number } = {};
  
  propertiesData.forEach(prop => {
    // Essayer différentes propriétés possibles pour le type
    const type = prop.propertyType || prop.type || 'Non spécifié';
    typeCount[type] = (typeCount[type] || 0) + 1;
  });

  const typesArray = Object.entries(typeCount).map(([type, count]) => ({
    type,
    count
  }));

  console.log("Types extraits:", typesArray);
  setPropertiesByType(typesArray);
};
  // Générer l'historique des revenus sur 12 mois
  const generateRevenueHistory = (leasesData: Lease[]) => {
    const monthlyRevenue: { [key: string]: number } = {};
    const now = new Date();
    
    // Initialiser les 12 derniers mois
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthlyRevenue[monthKey] = 0;
    }

    // Agréger les revenus des baux actifs
    leasesData.forEach(lease => {
      if (lease.status === 'ACTIVE') {
        const date = new Date(lease.startDate);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        if (monthlyRevenue.hasOwnProperty(monthKey)) {
          monthlyRevenue[monthKey] += lease.rentAmount || 0;
        }
      }
    });

    const revenueArray = Object.entries(monthlyRevenue)
      .map(([month, amount]) => ({
        month,
        amount
      }))
      .sort((a, b) => a.month.localeCompare(b.month));

    setRevenueHistory(revenueArray);
  };

  const handleLogout = () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    logout();
    navigate("/login");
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

  const formatMonth = (monthString: string) => {
    if (!monthString) return "";
    const [year, month] = monthString.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1, 1);
    return date.toLocaleDateString('fr-FR', { month: 'short' });
  };

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'MRU',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent"></div>
          <p className="mt-2 text-gray-600">Chargement des statistiques...</p>
        </div>
      </div>
    );
  }

  // ✅ SÉCURISER TOUS LES TABLEAUX AVANT UTILISATION
  const propertiesArray = ensureArray(properties);
  const tenantsArray = ensureArray(tenants);
  const leasesArray = ensureArray(leases);
  const revenueArray = ensureArray(revenueHistory);
  const typesArray = ensureArray(propertiesByType);

  // Utiliser les stats de l'API
  const totalProperties = stats.totalProperties || propertiesArray.length;
  const availableProperties = stats.totalAvailableProperties || propertiesArray.filter(p => p?.status === 'AVAILABLE').length;
  const rentedProperties = stats.totalRentedProperties || propertiesArray.filter(p => p?.status === 'RENTED').length;
  const totalRevenue = stats.totalRevenue || leasesArray.reduce((sum, lease) => sum + (lease?.rentAmount || 0), 0);
  const monthlyRevenue = stats.totalMonthlyRevenue || 0;
  const occupancyRate = totalProperties > 0 ? (rentedProperties / totalProperties) * 100 : 0;

  // Données pour les graphiques
  const chartRevenueData = revenueArray.map(item => ({
    name: formatMonth(item?.month),
    revenus: item?.amount || 0,
    mois: item?.month
  }));

  const occupancyData = [
    { name: 'Loué', value: rentedProperties },
    { name: 'Disponible', value: availableProperties }
  ];

  // Statistiques supplémentaires
  const activeLeases = leasesArray.filter(l => l?.status === 'ACTIVE').length;
  const expiringLeases = leasesArray.filter(l => {
    if (!l?.endDate) return false;
    const endDate = new Date(l.endDate);
    const now = new Date();
    const daysUntilExpiry = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 3600 * 24));
    return daysUntilExpiry > 0 && daysUntilExpiry <= 30;
  }).length;

  return (
    <div className="min-h-screen bg-gray-100">
      {/* NAVBAR */}
      <nav className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center space-x-3">
              <Building className="w-6 h-6 text-blue-600" />
              <h1 className="text-xl font-semibold text-gray-800">
                Property Management
              </h1>
            </div>
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
            >
              {isLoggingOut ? "Déconnexion..." : "Déconnexion"}
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Messages d'erreur */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
            <AlertCircle className="w-5 h-5 mr-2" />
            {error}
          </div>
        )}

        {apiErrors.length > 0 && (
          <div className="mb-6 bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded-lg">
            <p className="font-medium mb-1">Informations partielles :</p>
            <ul className="list-disc list-inside text-sm">
              {apiErrors.map((err, idx) => (
                <li key={idx}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {/* KPI CARDS - 4 premiers */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <StatCard
            title="Total Propriétés"
            value={totalProperties}
            icon={Home}
            color="blue"
            trend="Parc immobilier"
          />
          <StatCard
            title="Disponibles"
            value={availableProperties}
            icon={Key}
            color="green"
            trend={`${((availableProperties / (totalProperties || 1)) * 100).toFixed(1)}% du parc`}
          />
          <StatCard
            title="Louées"
            value={rentedProperties}
            icon={Users}
            color="blue"
            trend={`${((rentedProperties / (totalProperties || 1)) * 100).toFixed(1)}% occupé`}
          />
          <StatCard
            title="Revenus Mensuels"
            value={formatAmount(monthlyRevenue)}
            icon={DollarSign}
            color="purple"
            trend={`Total: ${formatAmount(totalRevenue)}`}
          />
        </div>

        {/* KPI CARDS - 4 suivants (stats supplémentaires) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            title="Locataires"
            value={tenantsArray.length}
            icon={UserPlus}
            color="orange"
            trend="Inscrits"
          />
          <StatCard
            title="Baux actifs"
            value={activeLeases}
            icon={FileText}
            color="blue"
            trend={`${activeLeases} contrats`}
          />
          <StatCard
            title="Expiration ≤30j"
            value={expiringLeases}
            icon={Calendar}
            color="orange"
            trend="À renouveler"
          />
          <StatCard
            title="Taux occupation"
            value={`${occupancyRate.toFixed(1)}%`}
            icon={Percent}
            color="green"
            trend={`${rentedProperties}/${totalProperties} louées`}
          />
        </div>

        {/* GRAPHIQUES - Première ligne */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Graphique des revenus mensuels */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">Évolution des revenus</h3>
                <p className="text-sm text-gray-500">Moyenne mensuelle: {formatAmount(monthlyRevenue)}</p>
              </div>
              <BarChart3 className="w-5 h-5 text-gray-400" />
            </div>
            {chartRevenueData.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={chartRevenueData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={(value) => formatAmount(Number(value))} />
                  <Legend />
                  <Area type="monotone" dataKey="revenus" stroke="#3B82F6" fill="#93C5FD" name="Revenus" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-gray-500">
                Aucune donnée de revenus disponible
              </div>
            )}
          </div>

          {/* Graphique des types de propriétés */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">Types de propriétés</h3>
                <p className="text-sm text-gray-500">Répartition par catégorie</p>
              </div>
              <PieChart className="w-5 h-5 text-gray-400" />
            </div>
            {typesArray.length > 0 ? (
              <ResponsiveContainer width="100%" height={300}>
                <RePieChart>
                  <Pie
                    data={typesArray}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ type, count }) => `${type} (${count})`}
                    outerRadius={100}
                    dataKey="count"
                    nameKey="type"
                  >
                    {typesArray.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </RePieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[300px] flex items-center justify-center text-gray-500">
                Aucune donnée disponible
              </div>
            )}
          </div>
        </div>

        {/* GRAPHIQUES - Deuxième ligne */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Graphique d'occupation */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold text-gray-800">Taux d'occupation</h3>
                <p className="text-sm text-gray-500">Propriétés louées vs disponibles</p>
              </div>
              <Activity className="w-5 h-5 text-gray-400" />
            </div>
            {totalProperties > 0 ? (
              <>
                <ResponsiveContainer width="100%" height={250}>
                  <RePieChart>
                    <Pie
                      data={occupancyData.filter(d => d.value > 0)}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(1)}%)`}
                      outerRadius={80}
                      dataKey="value"
                    >
                      <Cell fill="#10B981" /> {/* Loué - vert */}
                      <Cell fill="#F59E0B" /> {/* Disponible - orange */}
                    </Pie>
                    <Tooltip />
                  </RePieChart>
                </ResponsiveContainer>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">Loyer moyen</p>
                    <p className="text-xl font-bold text-blue-600">
                      {rentedProperties > 0 ? formatAmount(totalRevenue / rentedProperties / 12) : formatAmount(0)}
                    </p>
                  </div>
                  <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm text-gray-500">Revenu annuel</p>
                    <p className="text-xl font-bold text-green-600">
                      {formatAmount(totalRevenue)}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="h-[250px] flex items-center justify-center text-gray-500">
                Aucune propriété disponible
              </div>
            )}
          </div>

          {/* Dernières activités */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Dernières activités</h3>
            {leasesArray.length > 0 ? (
              <div className="space-y-4 max-h-[350px] overflow-y-auto pr-2">
                {leasesArray.slice(0, 5).map((lease) => {
                  const property = propertiesArray.find(p => p?.id === lease?.propertyId);
                  const tenant = tenantsArray.find(t => t?.id === lease?.tenantId);
                  return (
                    <div key={lease?.id} className="flex items-start space-x-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                        <Activity size={16} className="text-blue-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">
                          {property?.name || 'Propriété'} • {tenant?.firstName} {tenant?.lastName}
                        </p>
                        <p className="text-xs text-gray-500">
                          Bail du {formatDate(lease?.startDate)} au {formatDate(lease?.endDate)}
                        </p>
                      </div>
                      <span className="text-xs font-medium text-green-600 bg-green-50 px-2 py-1 rounded flex-shrink-0">
                        {formatAmount(lease?.rentAmount || 0)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12">
                <Activity className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500">Aucune activité récente</p>
              </div>
            )}
          </div>
        </div>

        {/* TABLEAUX RÉCENTS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Derniers locataires */}
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-800">
                Derniers locataires
              </h2>
              <span className="text-sm text-gray-500">Total: {tenantsArray.length}</span>
            </div>
            {tenantsArray.length > 0 ? (
              <div className="divide-y divide-gray-200 max-h-[300px] overflow-y-auto">
                {tenantsArray.slice(0, 5).map((tenant) => (
                  <div key={tenant?.id} className="px-6 py-4 hover:bg-gray-50">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-medium text-gray-900">
                          {tenant?.firstName} {tenant?.lastName}
                        </p>
                        <p className="text-sm text-gray-500">{tenant?.email}</p>
                      </div>
                      <span className="text-xs text-gray-400 bg-gray-100 px-2 py-1 rounded">
                        {formatDate(tenant?.createdAt)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500">Aucun locataire</p>
              </div>
            )}
          </div>

          {/* Derniers baux */}
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-800">
                Derniers baux
              </h2>
              <span className="text-sm text-gray-500">Total: {leasesArray.length}</span>
            </div>
            {leasesArray.length > 0 ? (
              <div className="divide-y divide-gray-200 max-h-[300px] overflow-y-auto">
                {leasesArray.slice(0, 5).map((lease) => {
                  const property = propertiesArray.find(p => p?.id === lease?.propertyId);
                  const tenant = tenantsArray.find(t => t?.id === lease?.tenantId);
                  return (
                    <div key={lease?.id} className="px-6 py-4 hover:bg-gray-50">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium text-gray-900">
                            {property?.name || `Propriété #${lease?.propertyId}`}
                          </p>
                          <p className="text-sm text-gray-500">
                            {tenant?.firstName} {tenant?.lastName}
                          </p>
                        </div>
                        <span className="text-sm font-medium text-green-600 bg-green-50 px-2 py-1 rounded">
                          {formatAmount(lease?.rentAmount || 0)}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center text-xs text-gray-400">
                        <Calendar className="w-3 h-3 mr-1" />
                        Du {formatDate(lease?.startDate)} au {formatDate(lease?.endDate)}
                        <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                          lease?.status === 'ACTIVE' ? 'bg-green-100 text-green-600' : 
                          lease?.status === 'EXPIRED' ? 'bg-red-100 text-red-600' : 
                          'bg-yellow-100 text-yellow-600'
                        }`}>
                          {lease?.status}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12">
                <FileText className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-500">Aucun bail</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

// Composant StatCard amélioré
interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  color: 'blue' | 'green' | 'purple' | 'orange';
  trend?: string;
}

const StatCard = ({ title, value, icon: Icon, color, trend }: StatCardProps) => {
  const colors = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    purple: 'bg-purple-50 text-purple-600',
    orange: 'bg-orange-50 text-orange-600'
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-all hover:scale-105 duration-200">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-lg ${colors[color]}`}>
          <Icon className="w-5 h-5" />
        </div>
        {trend && (
          <span className="text-xs font-medium text-gray-600 bg-gray-100 px-2 py-1 rounded-full">
            {trend}
          </span>
        )}
      </div>
      <p className="text-sm text-gray-500 mb-1">{title}</p>
      <p className="text-2xl font-bold text-gray-800">{value}</p>
    </div>
  );
};
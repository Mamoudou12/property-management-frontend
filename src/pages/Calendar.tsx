// // src/pages/Calendar.tsx
// import { useState, useEffect } from 'react';
// import { Calendar as BigCalendar, momentLocalizer } from 'react-big-calendar';
// import moment from 'moment';
// import 'react-big-calendar/lib/css/react-big-calendar.css';
// import { Calendar as CalendarIcon, Clock, Users, Home, Wrench, Euro, AlertCircle } from 'lucide-react';
// import { authAxios } from '../services/authService';
// import { useNavigate } from 'react-router-dom';

// const localizer = momentLocalizer(moment);

// // Types
// interface CalendarEvent {
//   id: string;
//   title: string;
//   start: Date;
//   end: Date;
//   type: 'visite' | 'paiement' | 'maintenance' | 'bail';
//   propertyName?: string;
//   tenantName?: string;
//   status?: string;
//   amount?: number;
// }

// interface Lease {
//   id: number;
//   propertyId: number;
//   tenantId: number;
//   startDate: string;
//   endDate: string;
//   rentAmount: number;
//   status: string;
//   property?: {
//     id: number;
//     name: string;
//   };
//   tenant?: {
//     id: number;
//     firstName: string;
//     lastName: string;
//   };
// }

// interface Maintenance {
//   id: number;
//   propertyId: number;
//   title: string;
//   description: string;
//   scheduledDate: string;
//   status: string;
//   property?: {
//     name: string;
//   };
// }

// interface Visit {
//   id: number;
//   propertyId: number;
//   tenantId?: number;
//   date: string;
//   time: string;
//   status: string;
//   property?: {
//     name: string;
//   };
//   tenant?: {
//     firstName: string;
//     lastName: string;
//   };
// }

// export default function CalendarPage() {
//   const navigate = useNavigate();
//   const [events, setEvents] = useState<CalendarEvent[]>([]);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState("");
//   const [selectedDate, setSelectedDate] = useState(new Date());

//   // Fonction pour sécuriser les tableaux
//   const ensureArray = <T,>(data: T[] | null | undefined): T[] => {
//     return Array.isArray(data) ? data : [];
//   };

//   useEffect(() => {
//     fetchCalendarData();
//   }, []);

//   const fetchCalendarData = async () => {
//     try {
//       setLoading(true);
//       const token = localStorage.getItem("token");
//       const client = authAxios(token!);

//       // Récupérer toutes les données nécessaires
//       const [leasesRes, maintenancesRes, visitsRes] = await Promise.all([
//         client.get("/api/leases").catch(err => {
//           console.warn("Baux non disponibles", err);
//           return { data: [] };
//         }),
//         client.get("/api/maintenances").catch(err => {
//           console.warn("Maintenances non disponibles", err);
//           return { data: [] };
//         }),
//         client.get("/api/visits").catch(err => {
//           console.warn("Visites non disponibles", err);
//           return { data: [] };
//         })
//       ]);

//       const leasesData = ensureArray(leasesRes.data?.content || leasesRes.data);
//       const maintenancesData = ensureArray(maintenancesRes.data?.content || maintenancesRes.data);
//       const visitsData = ensureArray(visitsRes.data?.content || visitsRes.data);

//       // Transformer les données en événements de calendrier
//       const calendarEvents: CalendarEvent[] = [];

//       // 1. Baux -> événements de type 'bail'
//       leasesData.forEach((lease: any) => {
//         // Événement de début de bail
//         calendarEvents.push({
//           id: `lease-start-${lease.id}`,
//           title: `Début bail - ${lease.property?.name || 'Propriété'}`,
//           start: new Date(lease.startDate),
//           end: new Date(lease.startDate),
//           type: 'bail',
//           propertyName: lease.property?.name,
//           tenantName: lease.tenant ? `${lease.tenant.firstName} ${lease.tenant.lastName}` : undefined,
//           amount: lease.rentAmount
//         });

//         // Événement de fin de bail
//         calendarEvents.push({
//           id: `lease-end-${lease.id}`,
//           title: `Fin bail - ${lease.property?.name || 'Propriété'}`,
//           start: new Date(lease.endDate),
//           end: new Date(lease.endDate),
//           type: 'bail',
//           propertyName: lease.property?.name,
//           tenantName: lease.tenant ? `${lease.tenant.firstName} ${lease.tenant.lastName}` : undefined,
//           status: 'expiration'
//         });

//         // Paiements mensuels (récurrents)
//         const start = new Date(lease.startDate);
//         const end = new Date(lease.endDate);
//         const currentDate = new Date(start);
        
//         while (currentDate <= end) {
//           calendarEvents.push({
//             id: `payment-${lease.id}-${currentDate.toISOString()}`,
//             title: `Paiement loyer - ${lease.property?.name || 'Propriété'}`,
//             start: new Date(currentDate),
//             end: new Date(currentDate),
//             type: 'paiement',
//             propertyName: lease.property?.name,
//             tenantName: lease.tenant ? `${lease.tenant.firstName} ${lease.tenant.lastName}` : undefined,
//             amount: lease.rentAmount
//           });
//           currentDate.setMonth(currentDate.getMonth() + 1);
//         }
//       });

//       // 2. Maintenances -> événements de type 'maintenance'
//       maintenancesData.forEach((maint: any) => {
//         calendarEvents.push({
//           id: `maint-${maint.id}`,
//           title: maint.title || 'Maintenance',
//           start: new Date(maint.scheduledDate),
//           end: new Date(maint.scheduledDate),
//           type: 'maintenance',
//           propertyName: maint.property?.name,
//           status: maint.status
//         });
//       });

//       // 3. Visites -> événements de type 'visite'
//       visitsData.forEach((visit: any) => {
//         const visitDate = new Date(visit.date);
//         if (visit.time) {
//           const [hours, minutes] = visit.time.split(':');
//           visitDate.setHours(parseInt(hours), parseInt(minutes));
//         }

//         calendarEvents.push({
//           id: `visit-${visit.id}`,
//           title: `Visite - ${visit.property?.name || 'Propriété'}`,
//           start: visitDate,
//           end: new Date(visitDate.getTime() + 60 * 60 * 1000), // +1 heure
//           type: 'visite',
//           propertyName: visit.property?.name,
//           tenantName: visit.tenant ? `${visit.tenant.firstName} ${visit.tenant.lastName}` : undefined,
//           status: visit.status
//         });
//       });

//       setEvents(calendarEvents);

//     } catch (err: any) {
//       console.error("Erreur chargement calendrier:", err);
//       setError("Impossible de charger les données du calendrier");
//     } finally {
//       setLoading(false);
//     }
//   };

//   const eventColors = {
//     visite: 'bg-blue-500',
//     paiement: 'bg-green-500',
//     maintenance: 'bg-orange-500',
//     bail: 'bg-purple-500'
//   };

//   const eventStyleGetter = (event: CalendarEvent) => {
//     return {
//       className: `${eventColors[event.type]} text-white p-1 rounded text-xs`
//     };
//   };

//   // Filtrer les événements pour les résumés
//   const today = new Date();
//   const todayEvents = events.filter(e => 
//     e.start.toDateString() === today.toDateString()
//   );
  
//   const upcomingPayments = events.filter(e => 
//     e.type === 'paiement' && 
//     e.start > today &&
//     e.start < new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000) // 7 jours
//   );

//   const upcomingMaintenance = events.filter(e => 
//     e.type === 'maintenance' && 
//     e.start > today
//   ).slice(0, 5);

//   if (loading) {
//     return (
//       <div className="min-h-screen bg-gray-100 flex items-center justify-center">
//         <div className="text-center">
//           <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent"></div>
//           <p className="mt-2 text-gray-600">Chargement du calendrier...</p>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="space-y-6">
//       {/* Header */}
//       <div className="flex items-center justify-between">
//         <h1 className="text-2xl font-bold text-gray-800">Calendrier</h1>
//         <div className="flex space-x-3">
//           <select className="px-3 py-2 border border-gray-300 rounded-lg text-sm">
//             <option value="month">Mois</option>
//             <option value="week">Semaine</option>
//             <option value="day">Jour</option>
//           </select>
//           <button 
//             onClick={() => navigate('/visits/new')}
//             className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm"
//           >
//             Nouvelle visite
//           </button>
//         </div>
//       </div>

//       {error && (
//         <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
//           <AlertCircle className="w-5 h-5 mr-2" />
//           {error}
//         </div>
//       )}

//       {/* Légende */}
//       <div className="flex flex-wrap gap-4 bg-white p-4 rounded-lg shadow-sm">
//         <div className="flex items-center">
//           <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
//           <span className="text-sm">Visites</span>
//         </div>
//         <div className="flex items-center">
//           <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
//           <span className="text-sm">Paiements</span>
//         </div>
//         <div className="flex items-center">
//           <div className="w-3 h-3 bg-orange-500 rounded-full mr-2"></div>
//           <span className="text-sm">Maintenance</span>
//         </div>
//         <div className="flex items-center">
//           <div className="w-3 h-3 bg-purple-500 rounded-full mr-2"></div>
//           <span className="text-sm">Baux</span>
//         </div>
//         <div className="ml-auto text-sm text-gray-500">
//           Total: {events.length} événements
//         </div>
//       </div>

//       {/* Calendrier principal */}
//       <div className="bg-white rounded-xl shadow-sm p-6 h-[600px]">
//         <BigCalendar
//           localizer={localizer}
//           events={events}
//           startAccessor="start"
//           endAccessor="end"
//           style={{ height: '100%' }}
//           views={['month', 'week', 'day', 'agenda']}
//           date={selectedDate}
//           onNavigate={(date) => setSelectedDate(date)}
//           messages={{
//             next: "Suivant",
//             previous: "Précédent",
//             today: "Aujourd'hui",
//             month: "Mois",
//             week: "Semaine",
//             day: "Jour",
//             agenda: "Agenda"
//           }}
//           eventPropGetter={eventStyleGetter}
//           onSelectEvent={(event) => {
//             console.log("Événement sélectionné:", event);
//             // Naviguer vers la page de détail selon le type
//             if (event.id.startsWith('lease-')) {
//               navigate(`/leases/${event.id.split('-')[2]}`);
//             } else if (event.id.startsWith('payment-')) {
//               navigate(`/payments`);
//             } else if (event.id.startsWith('maint-')) {
//               navigate(`/maintenance/${event.id.split('-')[1]}`);
//             } else if (event.id.startsWith('visit-')) {
//               navigate(`/visits/${event.id.split('-')[1]}`);
//             }
//           }}
//         />
//       </div>

//       {/* Résumés */}
//       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
//         {/* Aujourd'hui */}
//         <div className="bg-white rounded-xl shadow-sm p-6">
//           <div className="flex items-center mb-4">
//             <Clock className="w-5 h-5 text-blue-600 mr-2" />
//             <h3 className="font-semibold text-gray-800">Aujourd'hui</h3>
//           </div>
//           {todayEvents.length > 0 ? (
//             <div className="space-y-3">
//               {todayEvents.slice(0, 3).map(event => (
//                 <div key={event.id} className="text-sm p-2 bg-gray-50 rounded">
//                   <p className="font-medium">{event.title}</p>
//                   <p className="text-gray-500">
//                     {moment(event.start).format('HH:mm')}
//                   </p>
//                 </div>
//               ))}
//               {todayEvents.length > 3 && (
//                 <p className="text-xs text-gray-500">
//                   +{todayEvents.length - 3} autres événements
//                 </p>
//               )}
//             </div>
//           ) : (
//             <p className="text-sm text-gray-500">Aucun événement aujourd'hui</p>
//           )}
//         </div>

//         {/* Paiements à venir */}
//         <div className="bg-white rounded-xl shadow-sm p-6">
//           <div className="flex items-center mb-4">
//             <Euro className="w-5 h-5 text-green-600 mr-2" />
//             <h3 className="font-semibold text-gray-800">Paiements à venir (7j)</h3>
//           </div>
//           {upcomingPayments.length > 0 ? (
//             <div className="space-y-3">
//               {upcomingPayments.slice(0, 3).map(event => (
//                 <div key={event.id} className="text-sm p-2 bg-gray-50 rounded">
//                   <p className="font-medium">{event.title}</p>
//                   <p className="text-gray-500">
//                     {moment(event.start).format('DD/MM')} - {event.amount?.toLocaleString()} MRU
//                   </p>
//                 </div>
//               ))}
//               {upcomingPayments.length > 3 && (
//                 <p className="text-xs text-gray-500">
//                   +{upcomingPayments.length - 3} autres
//                 </p>
//               )}
//             </div>
//           ) : (
//             <p className="text-sm text-gray-500">Aucun paiement à venir</p>
//           )}
//         </div>

//         {/* Maintenances */}
//         <div className="bg-white rounded-xl shadow-sm p-6">
//           <div className="flex items-center mb-4">
//             <Wrench className="w-5 h-5 text-orange-600 mr-2" />
//             <h3 className="font-semibold text-gray-800">Maintenances à venir</h3>
//           </div>
//           {upcomingMaintenance.length > 0 ? (
//             <div className="space-y-3">
//               {upcomingMaintenance.slice(0, 3).map(event => (
//                 <div key={event.id} className="text-sm p-2 bg-gray-50 rounded">
//                   <p className="font-medium">{event.title}</p>
//                   <p className="text-gray-500">
//                     {moment(event.start).format('DD/MM/YYYY')}
//                   </p>
//                 </div>
//               ))}
//               {upcomingMaintenance.length > 3 && (
//                 <p className="text-xs text-gray-500">
//                   +{upcomingMaintenance.length - 3} autres
//                 </p>
//               )}
//             </div>
//           ) : (
//             <p className="text-sm text-gray-500">Aucune maintenance prévue</p>
//           )}
//         </div>
//       </div>
//     </div>
//   );
// }


// src/pages/Calendar.tsx
import { useState, useEffect } from 'react';
import { Calendar as BigCalendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { Calendar as CalendarIcon, Clock, Users, Home, Euro, AlertCircle, FileText } from 'lucide-react';
import { authAxios } from '../services/authService';
import { useNavigate } from 'react-router-dom';

// Configuration de moment en français
moment.locale('fr', {
  months: 'janvier_février_mars_avril_mai_juin_juillet_août_septembre_octobre_novembre_décembre'.split('_'),
  monthsShort: 'janv._févr._mars_avr._mai_juin_juil._août_sept._oct._nov._déc.'.split('_'),
  weekdays: 'dimanche_lundi_mardi_mercredi_jeudi_vendredi_samedi'.split('_'),
  weekdaysShort: 'dim._lun._mar._mer._jeu._ven._sam.'.split('_'),
  weekdaysMin: 'Di_Lu_Ma_Me_Je_Ve_Sa'.split('_'),
});

const localizer = momentLocalizer(moment);

// Types
interface CalendarEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  type: 'debut_bail' | 'fin_bail' | 'paiement';
  propertyName?: string;
  tenantName?: string;
  amount?: number;
  status?: string;
}

interface Lease {
  id: number;
  propertyId: number;
  tenantId: number;
  startDate: string;
  endDate: string;
  rentAmount: number;
  status: string;
  property?: {
    id: number;
    name: string;
    propertyType?: string;
  };
  tenant?: {
    id: number;
    firstName: string;
    lastName: string;
    email?: string;
  };
}

export default function CalendarPage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [stats, setStats] = useState({
    totalLeases: 0,
    activeLeases: 0,
    expiringThisMonth: 0,
    monthlyRevenue: 0
  });

  // Fonction pour sécuriser les tableaux
  const ensureArray = <T,>(data: T[] | null | undefined): T[] => {
    return Array.isArray(data) ? data : [];
  };

  useEffect(() => {
    fetchCalendarData();
  }, []);

  const fetchCalendarData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const client = authAxios(token!);

      // Récupérer les baux
      const leasesRes = await client.get("/api/leases").catch(err => {
        console.warn("Baux non disponibles", err);
        return { data: [] };
      });

      // Récupérer les stats des propriétés
      const statsRes = await client.get("/api/properties/stats").catch(err => {
        console.warn("Stats non disponibles", err);
        return { data: { totalMonthlyRevenue: 0 } };
      });

      // Traiter les données des baux
      const leasesData = ensureArray(leasesRes.data?.content || leasesRes.data);
      
      // Transformer les baux en événements de calendrier
      const calendarEvents: CalendarEvent[] = [];

      leasesData.forEach((lease: Lease) => {
        if (!lease.startDate || !lease.endDate) return;

        const startDate = new Date(lease.startDate);
        const endDate = new Date(lease.endDate);
        
        // Événement de début de bail
        calendarEvents.push({
          id: `debut-${lease.id}`,
          title: `🏠 Début bail - ${lease.property?.name || 'Propriété'}`,
          start: startDate,
          end: startDate,
          type: 'debut_bail',
          propertyName: lease.property?.name,
          tenantName: lease.tenant ? `${lease.tenant.firstName} ${lease.tenant.lastName}` : undefined,
          amount: lease.rentAmount
        });

        // Événement de fin de bail
        calendarEvents.push({
          id: `fin-${lease.id}`,
          title: `⚠️ Fin bail - ${lease.property?.name || 'Propriété'}`,
          start: endDate,
          end: endDate,
          type: 'fin_bail',
          propertyName: lease.property?.name,
          tenantName: lease.tenant ? `${lease.tenant.firstName} ${lease.tenant.lastName}` : undefined,
          status: lease.status
        });

        // Paiements mensuels (récurrents)
        const currentDate = new Date(startDate);
        const today = new Date();
        let monthsAdded = 0;
        
        // Limiter à 12 mois dans le futur pour éviter trop d'événements
        while (currentDate <= endDate && monthsAdded < 24) {
          // Ne créer des événements que pour les dates futures et jusqu'à 12 mois
          if (currentDate >= today || monthsAdded < 6) {
            calendarEvents.push({
              id: `paiement-${lease.id}-${currentDate.toISOString()}`,
              title: `💰 Paiement loyer - ${lease.property?.name || 'Propriété'}`,
              start: new Date(currentDate),
              end: new Date(currentDate),
              type: 'paiement',
              propertyName: lease.property?.name,
              tenantName: lease.tenant ? `${lease.tenant.firstName} ${lease.tenant.lastName}` : undefined,
              amount: lease.rentAmount
            });
          }
          
          currentDate.setMonth(currentDate.getMonth() + 1);
          monthsAdded++;
        }
      });

      // Calculer les stats
      const activeLeases = leasesData.filter((l: Lease) => l.status === 'ACTIVE').length;
      const now = new Date();
      const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate());
      
      const expiringThisMonth = leasesData.filter((l: Lease) => {
        const endDate = new Date(l.endDate);
        return endDate >= now && endDate <= nextMonth;
      }).length;

      setStats({
        totalLeases: leasesData.length,
        activeLeases,
        expiringThisMonth,
        monthlyRevenue: statsRes.data?.totalMonthlyRevenue || 0
      });

      setEvents(calendarEvents);
      console.log(`${calendarEvents.length} événements générés`);

    } catch (err: any) {
      console.error("Erreur chargement calendrier:", err);
      setError("Impossible de charger les données du calendrier");
    } finally {
      setLoading(false);
    }
  };

  // Couleurs des événements
  const eventStyleGetter = (event: CalendarEvent) => {
    let className = '';
    
    switch (event.type) {
      case 'debut_bail':
        className = 'bg-green-500 border-green-600 text-white';
        break;
      case 'fin_bail':
        className = 'bg-red-500 border-red-600 text-white';
        break;
      case 'paiement':
        className = 'bg-blue-500 border-blue-600 text-white';
        break;
      default:
        className = 'bg-gray-500 border-gray-600 text-white';
    }

    return {
      className: `${className} p-1 rounded text-xs font-medium`
    };
  };

  // Filtrer les événements pour les résumés
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const todayEvents = events.filter(e => {
    const eventDate = new Date(e.start);
    eventDate.setHours(0, 0, 0, 0);
    return eventDate.getTime() === today.getTime();
  });
  
  const upcomingPayments = events.filter(e => 
    e.type === 'paiement' && 
    e.start > today &&
    e.start < new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000) // 30 jours
  );

  const expiringLeases = events.filter(e => 
    e.type === 'fin_bail' && 
    e.start > today &&
    e.start < new Date(today.getTime() + 60 * 24 * 60 * 60 * 1000) // 60 jours
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent"></div>
          <p className="mt-2 text-gray-600">Chargement du calendrier...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Calendrier des loyers</h1>
          <p className="text-sm text-gray-500 mt-1">
            Gérez les échéances et les baux
          </p>
        </div>
        <button 
          onClick={() => navigate('/leases/new')}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 text-sm flex items-center"
        >
          <FileText className="w-4 h-4 mr-2" />
          Nouveau bail
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center">
          <AlertCircle className="w-5 h-5 mr-2" />
          {error}
        </div>
      )}

      {/* Statistiques rapides */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-sm text-gray-500">Total baux</p>
          <p className="text-2xl font-bold text-gray-800">{stats.totalLeases}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-sm text-gray-500">Baux actifs</p>
          <p className="text-2xl font-bold text-green-600">{stats.activeLeases}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-sm text-gray-500">Expiration ce mois</p>
          <p className="text-2xl font-bold text-orange-600">{stats.expiringThisMonth}</p>
        </div>
        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-sm text-gray-500">Revenus mensuels</p>
          <p className="text-2xl font-bold text-blue-600">
            {stats.monthlyRevenue.toLocaleString()} MRU
          </p>
        </div>
      </div>

      {/* Légende */}
      <div className="flex flex-wrap gap-4 bg-white p-4 rounded-lg shadow-sm">
        <div className="flex items-center">
          <div className="w-3 h-3 bg-green-500 rounded-full mr-2"></div>
          <span className="text-sm">Début de bail</span>
        </div>
        <div className="flex items-center">
          <div className="w-3 h-3 bg-red-500 rounded-full mr-2"></div>
          <span className="text-sm">Fin de bail</span>
        </div>
        <div className="flex items-center">
          <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
          <span className="text-sm">Paiement de loyer</span>
        </div>
        <div className="ml-auto text-sm text-gray-500">
          {events.length} événements au total
        </div>
      </div>

      {/* Calendrier principal */}
      <div className="bg-white rounded-xl shadow-sm p-6 h-[600px]">
        <BigCalendar
          localizer={localizer}
          events={events}
          startAccessor="start"
          endAccessor="end"
          style={{ height: '100%' }}
          views={['month', 'week', 'day']}
          date={selectedDate}
          onNavigate={(date) => setSelectedDate(date)}
          messages={{
            next: "Suivant",
            previous: "Précédent",
            today: "Aujourd'hui",
            month: "Mois",
            week: "Semaine",
            day: "Jour"
          }}
          eventPropGetter={eventStyleGetter}
          onSelectEvent={(event) => {
            if (event.id.startsWith('debut-') || event.id.startsWith('fin-')) {
              const leaseId = event.id.split('-')[1];
              navigate(`/leases/${leaseId}`);
            } else if (event.id.startsWith('paiement-')) {
              navigate('/payments');
            }
          }}
          popup
          tooltipAccessor={(event) => {
            if (event.type === 'paiement' && event.amount) {
              return `${event.title}\nMontant: ${event.amount.toLocaleString()} MRU`;
            }
            return event.title;
          }}
        />
      </div>

      {/* Résumés */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Aujourd'hui */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center mb-4">
            <Clock className="w-5 h-5 text-blue-600 mr-2" />
            <h3 className="font-semibold text-gray-800">Aujourd'hui</h3>
          </div>
          {todayEvents.length > 0 ? (
            <div className="space-y-3">
              {todayEvents.slice(0, 3).map(event => (
                <div key={event.id} className="text-sm p-3 bg-gray-50 rounded-lg">
                  <p className="font-medium">{event.title}</p>
                  {event.amount && (
                    <p className="text-xs text-gray-600 mt-1">
                      Montant: {event.amount.toLocaleString()} MRU
                    </p>
                  )}
                  {event.tenantName && (
                    <p className="text-xs text-gray-500">
                      Locataire: {event.tenantName}
                    </p>
                  )}
                </div>
              ))}
              {todayEvents.length > 3 && (
                <p className="text-xs text-gray-500">
                  +{todayEvents.length - 3} autres événements
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-500">Aucun événement aujourd'hui</p>
          )}
        </div>

        {/* Paiements à venir (30 jours) */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center mb-4">
            <Euro className="w-5 h-5 text-green-600 mr-2" />
            <h3 className="font-semibold text-gray-800">Paiements à venir (30j)</h3>
          </div>
          {upcomingPayments.length > 0 ? (
            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {upcomingPayments.slice(0, 5).map(event => (
                <div key={event.id} className="text-sm p-3 bg-gray-50 rounded-lg">
                  <p className="font-medium">{event.title}</p>
                  <div className="flex justify-between mt-1">
                    <span className="text-xs text-gray-500">
                      {moment(event.start).format('DD/MM/YYYY')}
                    </span>
                    <span className="text-xs font-semibold text-green-600">
                      {event.amount?.toLocaleString()} MRU
                    </span>
                  </div>
                  {event.tenantName && (
                    <p className="text-xs text-gray-500 mt-1">
                      {event.tenantName}
                    </p>
                  )}
                </div>
              ))}
              {upcomingPayments.length > 5 && (
                <p className="text-xs text-gray-500">
                  +{upcomingPayments.length - 5} autres paiements
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-500">Aucun paiement à venir</p>
          )}
        </div>

        {/* Baux expirant bientôt */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center mb-4">
            <Home className="w-5 h-5 text-orange-600 mr-2" />
            <h3 className="font-semibold text-gray-800">Baux expirant bientôt</h3>
          </div>
          {expiringLeases.length > 0 ? (
            <div className="space-y-3 max-h-[300px] overflow-y-auto">
              {expiringLeases.slice(0, 5).map(event => (
                <div key={event.id} className="text-sm p-3 bg-gray-50 rounded-lg">
                  <p className="font-medium">{event.title}</p>
                  <div className="flex justify-between mt-1">
                    <span className="text-xs text-gray-500">
                      Expire le {moment(event.start).format('DD/MM/YYYY')}
                    </span>
                    <span className="text-xs font-semibold text-orange-600">
                      À renouveler
                    </span>
                  </div>
                  {event.tenantName && (
                    <p className="text-xs text-gray-500 mt-1">
                      Locataire: {event.tenantName}
                    </p>
                  )}
                </div>
              ))}
              {expiringLeases.length > 5 && (
                <p className="text-xs text-gray-500">
                  +{expiringLeases.length - 5} autres baux
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-500">Aucun bail expirant bientôt</p>
          )}
        </div>
      </div>
    </div>
  );
}
import React, { useEffect, useMemo, useState } from 'react';
import {
  TrendingUp,
  Users,
  Calendar,
  Building,
  UserCheck,
  CreditCard,
  Plane,
  Compass,
  Briefcase,
  Sparkles,
  ArrowRight,
  Bed,
  Link2,
} from 'lucide-react';
import { Customer, Agent, Destination, Booking, VacationPackage } from '../types';

interface HomeViewProps {
  customers: Customer[];
  agents: Agent[];
  destinations: Destination[];
  bookings: Booking[];
  onNavigate: (page: string) => void;
}

type DbCustomer = {
  customer_id: number;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  birth_date: string | null;
  passport_number: string | null;
  country: string | null;
  phone_verified: boolean | null;
  preferred_destination: string | null;
};

type DbAgent = {
  agent_id: number;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  phone: string | null;
  commission_rate: number | string | null;
  is_active: boolean | null;
};

type DbDestination = {
  destination_id: number;
  country: string | null;
  city: string | null;
  description: string | null;
  popularity_score: number | string | null;
  best_season: string | null;
};

type DbPackage = {
  package_id: number;
  package_name: string | null;
  start_date: string | null;
  end_date: string | null;
  price_per_person: number | string | null;
  hotel_id: number | string | null;
  flight_id: number | string | null;
  destination_id: number | string | null;
  description: string | null;
  is_active: boolean | null;
};

type DbBooking = {
  booking_id: number;
  booking_date: string | null;
  travelers_count: number | string | null;
  status: string | null;
  customer_id: number | string | null;
  package_id: number | string | null;
  agent_id: number | string | null;
  entry_date: string | null;
  end_date: string | null;
  payment_id: number | string | null;
  last_modified_at: string | null;
  notes: string | null;
};

type DbPayment = {
  payment_id: number;
  amount: number | string | null;
  payment_date: string | null;
  payment_method: string | null;
  payment_status: string | null;
  booking_id: number | string | null;
  total_amount: number | string | null;
  payment_reference_code: string | null;
  processed_at: string | null;
};

type DbRoom = {
  room_id: number;
  hotel_id: number | string | null;
  room_type: string | null;
  capacity: number | string | null;
  beds: number | string | null;
  price_per_night: number | string | null;
  availability_status: string | null;
  booking_id: number | string | null;
};

type DbHotel = {
  hotel_id: number;
  hotel_name: string | null;
  rating: number | string | null;
  price_per_night: number | string | null;
  destination_id: number | string | null;
  base_price_per_night: number | string | null;
  location: string | null;
  address: string | null;
  description: string | null;
  image_url?: string | null;
  average_rating: number | string | null;
  review_count: number | string | null;
};

type DbFlight = {
  flight_id: number;
  airline: string | null;
  origin: string | null;
  departure_date: string | null;
  return_date: string | null;
  price: number | string | null;
  destination_id: number | string | null;
  seats_available: number | string | null;
  is_cancelled: boolean | null;
};

type DashboardBooking = Booking & {
  id: string;
  customerId?: string;
  packageId?: string;
  agentId?: string;
  bookingDate?: string;
  lastModifiedAt?: string;
  status?: string;
  travelers?: number;
  entryDate?: string;
  endDate?: string;
};

type DashboardPayment = {
  id: string;
  bookingId: string;
  amount?: number;
  paymentDate?: string;
  status: string;
  reference?: string;
};

type DashboardRoom = {
  id: string;
  hotelId: string;
  roomType: string;
  isAvailable: boolean;
  bookingId: string;
};

const formatDate = (value: string | null | undefined) => {
  if (!value) return '';
  return value.substring(0, 10);
};

const cleanText = (value: string | null | undefined) => {
  return value ? value.trim() : '';
};

const normalizeStatus = (value: string | null | undefined) => {
  return cleanText(value) || 'Pending';
};

const formatMoney = (value: number | undefined) => {
  if (value === undefined || Number.isNaN(value)) return 'Not filled';
  return `$${value.toFixed(2)}`;
};

const isRoomAvailable = (value: string | null | undefined) => {
  const status = cleanText(value).toLowerCase();
  return status === 'available' || status === 'vacant' || status === 'ready' || status === 'true';
};

export default function HomeView({ customers, agents, destinations, bookings, onNavigate }: HomeViewProps) {
  const [dbCustomers, setDbCustomers] = useState<Customer[]>([]);
  const [dbAgents, setDbAgents] = useState<Agent[]>([]);
  const [dbDestinations, setDbDestinations] = useState<Destination[]>([]);
  const [dbBookings, setDbBookings] = useState<DashboardBooking[]>([]);
  const [dbPackages, setDbPackages] = useState<VacationPackage[]>([]);
  const [dbPayments, setDbPayments] = useState<DashboardPayment[]>([]);
  const [dbRooms, setDbRooms] = useState<DashboardRoom[]>([]);
  const [hotelsCount, setHotelsCount] = useState(0);
  const [flightsCount, setFlightsCount] = useState(0);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);

  const fetchJson = async <T,>(url: string): Promise<T[]> => {
    const response = await fetch(url);
    if (!response.ok) return [];
    return response.json();
  };

  const loadDashboardData = async () => {
    try {
      setIsLoadingDashboard(true);

      const [
        customersData,
        agentsData,
        destinationsData,
        bookingsData,
        packagesData,
        paymentsData,
        roomsData,
        hotelsData,
        flightsData
      ] = await Promise.all([
        fetchJson<DbCustomer>('http://localhost:5000/api/customers'),
        fetchJson<DbAgent>('http://localhost:5000/api/agents'),
        fetchJson<DbDestination>('http://localhost:5000/api/destinations'),
        fetchJson<DbBooking>('http://localhost:5000/api/bookings'),
        fetchJson<DbPackage>('http://localhost:5000/api/vacationpackages'),
        fetchJson<DbPayment>('http://localhost:5000/api/payments'),
        fetchJson<DbRoom>('http://localhost:5000/api/rooms'),
        fetchJson<DbHotel>('http://localhost:5000/api/hotels'),
        fetchJson<DbFlight>('http://localhost:5000/api/flights')
      ]);

      setDbCustomers(customersData.map(customer => ({
        id: String(customer.customer_id),
        firstName: cleanText(customer.first_name),
        lastName: cleanText(customer.last_name),
        email: cleanText(customer.email),
        phone: cleanText(customer.phone),
        birthDate: formatDate(customer.birth_date),
        passportNumber: cleanText(customer.passport_number),
        country: cleanText(customer.country),
        phoneVerified: Boolean(customer.phone_verified),
        preferredDestination: cleanText(customer.preferred_destination)
      } as Customer)));

      setDbAgents(agentsData.map(agent => ({
        id: String(agent.agent_id),
        firstName: cleanText(agent.first_name),
        lastName: cleanText(agent.last_name),
        email: cleanText(agent.email),
        phone: cleanText(agent.phone),
        commissionRate: agent.commission_rate === null || agent.commission_rate === undefined ? undefined : Number(agent.commission_rate),
        isActive: Boolean(agent.is_active),
        status: Boolean(agent.is_active) ? 'Active' : 'Inactive'
      } as Agent)));

      setDbDestinations(destinationsData.map(destination => ({
        id: String(destination.destination_id),
        country: cleanText(destination.country),
        city: cleanText(destination.city),
        description: cleanText(destination.description),
        popularityScore: destination.popularity_score === null || destination.popularity_score === undefined ? undefined : Number(destination.popularity_score),
        bestSeason: cleanText(destination.best_season)
      } as Destination)));

      setDbPackages(packagesData.map(pkg => ({
        id: String(pkg.package_id),
        name: cleanText(pkg.package_name),
        packageName: cleanText(pkg.package_name),
        startDate: formatDate(pkg.start_date),
        endDate: formatDate(pkg.end_date),
        price: pkg.price_per_person === null || pkg.price_per_person === undefined ? undefined : Number(pkg.price_per_person),
        hotelId: pkg.hotel_id === null || pkg.hotel_id === undefined ? '' : String(pkg.hotel_id),
        flightId: pkg.flight_id === null || pkg.flight_id === undefined ? '' : String(pkg.flight_id),
        destinationId: pkg.destination_id === null || pkg.destination_id === undefined ? '' : String(pkg.destination_id),
        description: cleanText(pkg.description),
        status: Boolean(pkg.is_active) ? 'Active' : 'Inactive'
      } as VacationPackage)));

      setDbBookings(bookingsData.map(booking => ({
        id: String(booking.booking_id),
        customerId: booking.customer_id === null || booking.customer_id === undefined ? '' : String(booking.customer_id),
        packageId: booking.package_id === null || booking.package_id === undefined ? '' : String(booking.package_id),
        agentId: booking.agent_id === null || booking.agent_id === undefined ? '' : String(booking.agent_id),
        bookingDate: formatDate(booking.booking_date),
        lastModifiedAt: booking.last_modified_at || booking.booking_date || '',
        status: normalizeStatus(booking.status),
        travelers: booking.travelers_count === null || booking.travelers_count === undefined ? undefined : Number(booking.travelers_count),
        entryDate: formatDate(booking.entry_date),
        endDate: formatDate(booking.end_date),
        notes: cleanText(booking.notes)
      } as DashboardBooking)));

      setDbPayments(paymentsData.map(payment => ({
        id: String(payment.payment_id),
        bookingId: payment.booking_id === null || payment.booking_id === undefined ? '' : String(payment.booking_id),
        amount: payment.amount === null || payment.amount === undefined ? undefined : Number(payment.amount),
        paymentDate: formatDate(payment.payment_date),
        status: normalizeStatus(payment.payment_status),
        reference: cleanText(payment.payment_reference_code)
      })));

      setDbRooms(roomsData.map(room => ({
        id: String(room.room_id),
        hotelId: room.hotel_id === null || room.hotel_id === undefined ? '' : String(room.hotel_id),
        roomType: cleanText(room.room_type),
        isAvailable: isRoomAvailable(room.availability_status),
        bookingId: room.booking_id === null || room.booking_id === undefined ? '' : String(room.booking_id)
      })));

      setHotelsCount(hotelsData.length);
      setFlightsCount(flightsData.length);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setIsLoadingDashboard(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dashboardCustomers = dbCustomers.length > 0 ? dbCustomers : customers;
  const dashboardAgents = dbAgents.length > 0 ? dbAgents : agents;
  const dashboardDestinations = dbDestinations.length > 0 ? dbDestinations : destinations;
  const dashboardBookings = dbBookings.length > 0 ? dbBookings : bookings as DashboardBooking[];
  const dashboardPackages = dbPackages;
  const dashboardPayments = dbPayments;
  const dashboardRooms = dbRooms;

  const customerMap = useMemo(() => {
    const map = new Map<string, Customer>();
    dashboardCustomers.forEach(customer => map.set(String(customer.id), customer));
    return map;
  }, [dashboardCustomers]);

  const packageMap = useMemo(() => {
    const map = new Map<string, VacationPackage>();
    dashboardPackages.forEach(pkg => map.set(String(pkg.id), pkg));
    return map;
  }, [dashboardPackages]);

  const paymentMap = useMemo(() => {
    const map = new Map<string, DashboardPayment>();
    dashboardPayments.forEach(payment => {
      if (payment.bookingId) map.set(String(payment.bookingId), payment);
    });
    return map;
  }, [dashboardPayments]);

  const getCustomerName = (customerId: string | undefined) => {
    const customer = customerId ? customerMap.get(String(customerId)) : undefined;
    if (!customer) return 'Unknown customer';
    return `${customer.firstName || ''} ${customer.lastName || ''}`.trim() || 'Unnamed customer';
  };

  const getPackageName = (packageId: string | undefined) => {
    const pkg = packageId ? packageMap.get(String(packageId)) : undefined;
    if (!pkg) return 'Unknown package';
    return (pkg as any).packageName || (pkg as any).name || 'Unnamed package';
  };

  const getPackagePrice = (packageId: string | undefined) => {
    const pkg = packageId ? packageMap.get(String(packageId)) : undefined;
    const price = (pkg as any)?.price;
    return price === undefined || price === null ? undefined : Number(price);
  };

  const getBookingAmount = (booking: DashboardBooking) => {
    const payment = paymentMap.get(String(booking.id));
    if (payment?.amount !== undefined) return payment.amount;

    const packagePrice = getPackagePrice(booking.packageId);
    const travelers = booking.travelers === undefined || booking.travelers === null ? undefined : Number(booking.travelers);

    if (packagePrice === undefined || travelers === undefined) return undefined;
    return packagePrice * travelers;
  };

  const totalBookingsCount = dashboardBookings.length;
  const confirmedBookingsCount = dashboardBookings.filter(booking => normalizeStatus(booking.status) === 'Confirmed').length;
  const pendingBookingsCount = dashboardBookings.filter(booking => normalizeStatus(booking.status) === 'Pending').length;
  const cancelledBookingsCount = dashboardBookings.filter(booking => normalizeStatus(booking.status) === 'Cancelled').length;
  const activeAgentsCount = dashboardAgents.filter(agent => agent.status === 'Active' || Boolean((agent as any).isActive)).length;
  const totalRoomsCount = dashboardRooms.length;
  const availableRoomsCount = dashboardRooms.filter(room => room.isAvailable).length;
  const occupiedRoomsCount = dashboardRooms.filter(room => !room.isAvailable).length;
  const completedPaymentsTotal = dashboardPayments
    .filter(payment => normalizeStatus(payment.status) === 'Completed')
    .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

  const getRecentTime = (booking: DashboardBooking) => {
    const value = booking.lastModifiedAt || booking.bookingDate || '';
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? 0 : time;
  };

  const recentTransactions = useMemo(() => {
    return [...dashboardBookings]
      .sort((a, b) => getRecentTime(b) - getRecentTime(a))
      .slice(0, 5)
      .map(booking => ({
        reference: `Booking ${booking.id}`,
        customer: getCustomerName(booking.customerId),
        packageName: getPackageName(booking.packageId),
        status: normalizeStatus(booking.status),
        amount: formatMoney(getBookingAmount(booking))
      }));
  }, [dashboardBookings, customerMap, packageMap, paymentMap]);

  const navigationModules = [
    { id: 'customers', label: 'Customers', count: dashboardCustomers.length, icon: Users, color: 'hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200' },
    { id: 'agents', label: 'Agents', count: dashboardAgents.length, icon: UserCheck, color: 'hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200' },
    { id: 'destinations', label: 'Destinations', count: dashboardDestinations.length, icon: Compass, color: 'hover:bg-green-50 hover:text-green-700 hover:border-green-200' },
    { id: 'hotels', label: 'Hotels', count: hotelsCount, icon: Building, color: 'hover:bg-cyan-50 hover:text-cyan-700 hover:border-cyan-200' },
    { id: 'flights', label: 'Flights', count: flightsCount, icon: Plane, color: 'hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200' },
    { id: 'packages', label: 'Vacation Packages', count: dashboardPackages.length, icon: Briefcase, color: 'hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200' },
    { id: 'bookings', label: 'Bookings', count: dashboardBookings.length, icon: Calendar, color: 'hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200' },
    { id: 'payments', label: 'Payments', count: dashboardPayments.length, icon: CreditCard, color: 'hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200' },
    { id: 'rooms', label: 'Rooms Inventory', count: dashboardRooms.length, icon: Bed, color: 'hover:bg-pink-50 hover:text-pink-700 hover:border-pink-200' },
    { id: 'services', label: 'Services Catalog', icon: Sparkles, color: 'hover:bg-violet-50 hover:text-violet-700 hover:border-violet-200' },
    { id: 'hotel-services', label: 'Hotel Services', icon: Link2, color: 'hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200' },
    { id: 'reserved-rooms', label: 'Reserved Rooms', icon: Building, color: 'hover:bg-orange-50 hover:text-orange-700 hover:border-orange-200' },
    { id: 'reports', label: 'Reports & Actions', icon: TrendingUp, color: 'hover:bg-neutral-100 hover:text-slate-900 hover:border-slate-300' }
  ];

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-700 to-indigo-800 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-96 h-96 rounded-full bg-blue-600 opacity-20 filter blur-3xl pointer-events-none"></div>
        <div className="relative z-10">
          <span className="bg-blue-600/50 text-xs text-blue-200 border border-blue-400/30 px-3 py-1 rounded-full font-medium">
            SYSTEM DASHBOARD {isLoadingDashboard ? 'LOADING' : 'READY'}
          </span>
          <h1 className="text-3xl font-display font-bold mt-3 tracking-tight">
            Travel Agency Management System
          </h1>
          <p className="text-blue-100 text-sm mt-2 max-w-2xl">
            A clear overview of the travel agency system, with quick access to every main screen and recent booking activity.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Completed Payments Total</p>
              <h3 className="text-2xl font-display font-bold text-slate-900 mt-1">{formatMoney(completedPaymentsTotal)}</h3>
              <p className="text-xs text-slate-500 mt-2">Calculated from payments marked Completed</p>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Total Bookings</p>
              <h3 className="text-2xl font-display font-bold text-slate-900 mt-1">{totalBookingsCount}</h3>
              <p className="text-xs text-slate-500 mt-2">Confirmed: {confirmedBookingsCount} | Pending: {pendingBookingsCount} | Cancelled: {cancelledBookingsCount}</p>
            </div>
            <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Total Rooms</p>
              <h3 className="text-2xl font-display font-bold text-slate-900 mt-1">{totalRoomsCount}</h3>
              <p className="text-xs text-slate-500 mt-2">Available: {availableRoomsCount} | Occupied: {occupiedRoomsCount}</p>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
              <Bed className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Active Agents</p>
              <h3 className="text-2xl font-display font-bold text-slate-900 mt-1">{activeAgentsCount}</h3>
              <p className="text-xs text-slate-500 mt-2">Total agents: {dashboardAgents.length}</p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="text-sm font-semibold tracking-wide text-slate-400 uppercase mb-4">VoyageFlow Navigation Modules</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {navigationModules.map(mod => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                onClick={() => onNavigate(mod.id)}
                className={`p-4 bg-[#f8fafc] border border-slate-200 rounded-xl text-center flex flex-col items-center justify-center transition-all cursor-pointer ${mod.color}`}
              >
                <Icon className="w-5 h-5 mb-2 text-slate-500" />
                <span className="text-xs font-semibold tracking-tight leading-3 h-6 flex items-center justify-center">{mod.label}</span>
                {mod.count !== undefined && (
                  <span className="text-[10px] text-slate-400 mt-1 font-bold">{mod.count} records</span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col">
          <div className="p-5 border-b border-slate-100 flex justify-between items-center">
            <h2 className="font-display font-semibold text-slate-800">Recent Booking Activity</h2>
            <button onClick={() => onNavigate('bookings')} className="text-xs text-blue-600 hover:underline font-medium flex items-center">
              View Bookings <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>
          <div className="p-0 overflow-x-auto flex-1">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f8fafc] border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">Booking Reference</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Package</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {recentTransactions.map((trx) => (
                  <tr key={trx.reference} className="hover:bg-blue-50/50 transition-colors">
                    <td className="px-5 py-4 text-xs text-blue-600 font-semibold">{trx.reference}</td>
                    <td className="px-5 py-4 text-slate-900">{trx.customer}</td>
                    <td className="px-5 py-4 text-slate-500">{trx.packageName}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex px-2 py-1 text-[10px] font-bold uppercase rounded-full tracking-wide ${
                        trx.status === 'Confirmed'
                          ? 'bg-green-100 text-green-700'
                          : trx.status === 'Cancelled'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-amber-100 text-amber-700'
                      }`}>
                        {trx.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right text-slate-900 font-semibold">{trx.amount}</td>
                  </tr>
                ))}

                {recentTransactions.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-10 text-center text-slate-400 text-xs">
                      No booking records loaded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { 
  Home, 
  Users, 
  UserCheck, 
  MapPin, 
  Building, 
  Plane, 
  Compass, 
  CalendarRange, 
  CreditCard, 
  Bed, 
  Sparkles, 
  Link2, 
  KeyRound, 
  BarChart3, 
  Menu, 
  X, 
  PlaneTakeoff,
  CircleDot
} from 'lucide-react';

// Import mock datasets for the screens that are not connected to backend yet
import {
  INITIAL_AGENTS,
  INITIAL_DESTINATIONS,
  INITIAL_HOTELS,
  INITIAL_FLIGHTS,
  INITIAL_PACKAGES,
  INITIAL_BOOKINGS,
  INITIAL_PAYMENTS,
  INITIAL_ROOMS,
  INITIAL_SERVICES,
  INITIAL_HOTEL_SERVICES,
  INITIAL_RESERVED_ROOMS
} from './data';

// Import Views
import HomeView from './components/HomeView';
import CustomersView from './components/CustomersView';
import AgentsView from './components/AgentsView';
import DestinationsView from './components/DestinationsView';
import HotelsView from './components/HotelsView';
import FlightsView from './components/FlightsView';
import PackagesView from './components/PackagesView';
import BookingsView from './components/BookingsView';
import PaymentsView from './components/PaymentsView';
import RoomsView from './components/RoomsView';
import ServicesView from './components/ServicesView';
import HotelServicesView from './components/HotelServicesView';
import ReservedRoomsView from './components/ReservedRoomsView';
import ReportsView from './components/ReportsView';

import { 
  Customer, 
  Agent, 
  Destination, 
  Hotel, 
  Flight, 
  VacationPackage, 
  Booking, 
  Payment, 
  Room, 
  Service, 
  HotelService, 
  ReservedRoom 
} from './types';

type PageID = 
  | 'home'
  | 'customers'
  | 'agents'
  | 'destinations'
  | 'hotels'
  | 'flights'
  | 'packages'
  | 'bookings'
  | 'payments'
  | 'rooms'
  | 'services'
  | 'hotel-services'
  | 'reserved-rooms'
  | 'reports';

type DbCustomer = {
  customer_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  birth_date: string;
  passport_number: string;
  country: string | null;
  phone_verified: boolean | null;
  preferred_destination: string | null;
};

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageID>('home');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Customers are now loaded from PostgreSQL through the backend
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customersLoading, setCustomersLoading] = useState(true);
  const [customersError, setCustomersError] = useState<string | null>(null);

  // Other screens still use mock data for now
  const [agents, setAgents] = useState<Agent[]>(INITIAL_AGENTS);
  const [destinations, setDestinations] = useState<Destination[]>(INITIAL_DESTINATIONS);
  const [hotels, setHotels] = useState<Hotel[]>(INITIAL_HOTELS);
  const [flights, setFlights] = useState<Flight[]>(INITIAL_FLIGHTS);
  const [packages, setPackages] = useState<VacationPackage[]>(INITIAL_PACKAGES);
  const [bookings, setBookings] = useState<Booking[]>(INITIAL_BOOKINGS);
  const [payments, setPayments] = useState<Payment[]>(INITIAL_PAYMENTS);
  const [rooms, setRooms] = useState<Room[]>(INITIAL_ROOMS);
  const [services, setServices] = useState<Service[]>(
    INITIAL_SERVICES.map(s => ({
      ...s,
      serviceName: s.name
    }))
  );
  const [hotelServices, setHotelServices] = useState<HotelService[]>(
    INITIAL_HOTEL_SERVICES.map(hs => ({
      id: hs.id,
      hotelId: hs.hotelId,
      serviceId: hs.serviceId
    }))
  );
  const [reservedRooms, setReservedRooms] = useState<ReservedRoom[]>(
    INITIAL_RESERVED_ROOMS.map(rr => ({
      id: rr.id,
      bookingId: rr.bookingId,
      roomId: rr.roomId
    }))
  );

  const mapDbCustomerToFrontend = (customer: DbCustomer): Customer => {
    return {
      id: String(customer.customer_id),
      firstName: customer.first_name,
      lastName: customer.last_name,
      email: customer.email,
      phone: customer.phone,
      birthDate: customer.birth_date ? customer.birth_date.substring(0, 10) : '',
      passportNumber: customer.passport_number,
      country: customer.country || '',
      phoneVerified: Boolean(customer.phone_verified),
      preferredDestination: customer.preferred_destination || ''
    } as Customer;
  };

  const loadCustomersFromBackend = async () => {
    try {
      setCustomersLoading(true);
      setCustomersError(null);

      const response = await fetch('http://localhost:5000/api/customers');

      if (!response.ok) {
        throw new Error(`Failed to load customers. Status: ${response.status}`);
      }

      const data: DbCustomer[] = await response.json();
      const mappedCustomers = data.map(mapDbCustomerToFrontend);

      setCustomers(mappedCustomers);
    } catch (error) {
      console.error('Error loading customers from backend:', error);
      setCustomersError('Failed to load customers from database');
    } finally {
      setCustomersLoading(false);
    }
  };

  useEffect(() => {
    loadCustomersFromBackend();
  }, []);

  const navigationItems = [
    { id: 'home', label: 'Home Dashboard', icon: Home, group: 'SYSTEM CORE' },
    
    { id: 'customers', label: 'Customers Catalogue', icon: Users, group: 'DIRECTORIES' },
    { id: 'agents', label: 'Agents Registry', icon: UserCheck, group: 'DIRECTORIES' },
    { id: 'destinations', label: 'Destinations Index', icon: MapPin, group: 'DIRECTORIES' },
    
    { id: 'hotels', label: 'Hotels Directory', icon: Building, group: 'INVENTORY' },
    { id: 'flights', label: 'Flights Schedule', icon: Plane, group: 'INVENTORY' },
    { id: 'packages', label: 'Vacation Packages', icon: Compass, group: 'INVENTORY' },
    
    { id: 'bookings', label: 'Bookings Ledger', icon: CalendarRange, group: 'OPERATIONS' },
    { id: 'payments', label: 'Payments Journal', icon: CreditCard, group: 'OPERATIONS' },
    
    { id: 'rooms', label: 'Rooms Allocation', icon: Bed, group: 'PROPERTIES & RELATIONS' },
    { id: 'services', label: 'Aux Services Catalog', icon: Sparkles, group: 'PROPERTIES & RELATIONS' },
    { id: 'hotel-services', label: 'Hotel Service links', icon: Link2, group: 'PROPERTIES & RELATIONS' },
    { id: 'reserved-rooms', label: 'Reserved Chambers', icon: KeyRound, group: 'PROPERTIES & RELATIONS' },
    
    { id: 'reports', label: 'Reports & Console', icon: BarChart3, group: 'INTEL' }
  ] as const;

  const navigateTo = (page: PageID) => {
    setCurrentPage(page);
    setSidebarOpen(false);
  };

  const renderCustomersPage = () => {
    if (customersLoading) {
      return (
        <div className="p-8 bg-white border border-gray-100 rounded-2xl">
          <h2 className="text-xl font-bold text-gray-800">Loading customers...</h2>
          <p className="text-gray-500 mt-2">Loading real data from PostgreSQL.</p>
        </div>
      );
    }

    if (customersError) {
      return (
        <div className="p-8 bg-white border border-red-100 rounded-2xl">
          <h2 className="text-xl font-bold text-red-700">Customers loading error</h2>
          <p className="text-gray-600 mt-2">{customersError}</p>
          <button
            onClick={loadCustomersFromBackend}
            className="mt-4 px-4 py-2 bg-blue-600 text-white text-sm font-semibold rounded-lg"
          >
            Try Again
          </button>
        </div>
      );
    }

    return (
      <CustomersView 
        customers={customers} 
        setCustomers={setCustomers} 
      />
    );
  };

  const renderActiveView = () => {
    switch (currentPage) {
      case 'home':
        return (
          <HomeView 
            onNavigate={navigateTo as any} 
            customers={customers} 
            agents={agents} 
            bookings={bookings} 
            destinations={destinations} 
          />
        );

      case 'customers':
        return renderCustomersPage();

      case 'agents':
        return <AgentsView agents={agents} setAgents={setAgents} />;

      case 'destinations':
        return <DestinationsView destinations={destinations} setDestinations={setDestinations} />;

      case 'hotels':
        return (
          <HotelsView 
            hotels={hotels} 
            setHotels={setHotels} 
            destinations={destinations} 
          />
        );

      case 'flights':
        return (
          <FlightsView 
            flights={flights} 
            setFlights={setFlights} 
            destinations={destinations} 
          />
        );

      case 'packages':
        return (
          <PackagesView 
            packages={packages} 
            setPackages={setPackages} 
            destinations={destinations} 
            hotels={hotels}
            flights={flights}
          />
        );

      case 'bookings':
        return (
          <BookingsView 
            bookings={bookings} 
            setBookings={setBookings} 
            customers={customers} 
            agents={agents} 
            packages={packages} 
          />
        );

      case 'payments':
        return (
          <PaymentsView 
            payments={payments} 
            setPayments={setPayments} 
            bookings={bookings} 
            customers={customers} 
            packages={packages} 
          />
        );

      case 'rooms':
        return (
          <RoomsView 
            rooms={rooms} 
            setRooms={setRooms} 
            hotels={hotels} 
            bookings={bookings} 
          />
        );

      case 'services':
        return <ServicesView services={services} setServices={setServices} />;

      case 'hotel-services':
        return (
          <HotelServicesView 
            hotelServices={hotelServices} 
            setHotelServices={setHotelServices} 
            hotels={hotels} 
            services={services} 
          />
        );

      case 'reserved-rooms':
        return (
          <ReservedRoomsView 
            reservedRooms={reservedRooms} 
            setReservedRooms={setReservedRooms} 
            bookings={bookings} 
            rooms={rooms} 
            customers={customers} 
            hotels={hotels} 
          />
        );

      case 'reports':
        return (
          <ReportsView 
            customers={customers}
            agents={agents}
            packages={packages}
            bookings={bookings}
            hotels={hotels}
            rooms={rooms}
            services={services}
            hotelServices={hotelServices}
            reservedRooms={reservedRooms}
            destinations={destinations}
          />
        );

      default:
        return (
          <div className="p-8 text-center bg-white border border-gray-100 rounded-2xl">
            <h2 className="text-xl font-bold text-gray-800">404 View Not Found</h2>
            <p className="text-gray-500 mt-2">The selected travel section is not implemented yet.</p>
          </div>
        );
    }
  };

  const groupedNavigation = navigationItems.reduce<{ [key: string]: typeof navigationItems[number][] }>((acc, item) => {
    if (!acc[item.group]) {
      acc[item.group] = [];
    }

    acc[item.group].push(item);
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-[#f8fafc] flex font-sans select-none antialiased text-slate-700">
      
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b border-slate-200 z-50 px-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center space-x-2">
          <span className="p-1.5 bg-blue-600 rounded-lg text-white">
            <PlaneTakeoff className="w-5 h-5" />
          </span>
          <span className="font-display font-bold tracking-tight text-slate-800 text-sm">
            VoyageFlow
          </span>
        </div>

        <button 
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-1.5 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 cursor-pointer"
        >
          {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-[#0f172a] text-slate-300 flex flex-col justify-between transition-transform duration-300 transform border-r border-slate-800
        lg:translate-x-0 lg:static lg:inset-auto h-screen
        ${sidebarOpen ? 'translate-x-0 pt-16 lg:pt-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        <div>
          <div className="hidden lg:flex items-center space-x-3 p-6 bg-[#1e293b] border-b border-slate-800">
            <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center font-bold text-white text-lg">
              V
            </div>

            <div>
              <div className="flex items-center space-x-1.5">
                <span className="font-display font-bold text-white text-base tracking-tight leading-none">
                  VoyageFlow
                </span>
                <span className="h-1.5 w-1.5 bg-blue-400 rounded-full animate-pulse"></span>
              </div>

              <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block mt-0.5">
                Control Terminal
              </span>
            </div>
          </div>

          <div className="mx-4 mt-4 px-3 py-2 bg-slate-800/60 rounded-xl border border-slate-700 flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CircleDot className="w-3 h-3 text-blue-400 animate-pulse" />
              <span className="text-[10px] font-bold text-slate-300 uppercase">
                Interactive Preview
              </span>
            </div>

            <span className="text-[9px] bg-slate-700 text-slate-200 px-1.5 py-0.5 font-bold rounded">
              GDS
            </span>
          </div>

          <nav className="flex-1 overflow-y-auto px-1 py-4 space-y-4 max-h-[calc(100vh-160px)] custom-scrollbar">
            {Object.entries(groupedNavigation).map(([group, items]) => (
              <div key={group} className="space-y-0.5">
                <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-5 py-2">
                  {group}
                </h4>

                {items.map(item => {
                  const Icon = item.icon;
                  const isActive = currentPage === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => navigateTo(item.id)}
                      className={`
                        w-full flex items-center px-5 py-2.5 text-sm transition-colors cursor-pointer text-left
                        ${isActive 
                          ? 'bg-blue-600 text-white border-r-4 border-blue-400 font-medium' 
                          : 'text-slate-300 hover:bg-slate-800 hover:text-white'}
                      `}
                    >
                      <Icon className={`w-4 h-4 mr-3 opacity-80 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center space-x-3 p-2 rounded-lg bg-slate-800/50">
            <div className="w-9 h-9 rounded-full bg-slate-600 flex-shrink-0 border border-slate-500 flex items-center justify-center font-bold text-white text-xs">
              AD
            </div>

            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-white truncate">
                Admin Operator
              </p>
              <p className="text-[10px] text-slate-400 truncate">
                admin@voyageflow.com
              </p>
            </div>
          </div>
        </div>
      </aside>

      <main className="flex-1 min-w-0 flex flex-col pt-16 lg:pt-0 max-h-screen overflow-y-auto font-sans">
        <div className="hidden lg:flex h-16 border-b border-slate-200 bg-white items-center justify-between px-8 shrink-0 shadow-sm">
          <div className="flex items-center space-x-6 text-xs text-slate-500 font-semibold">
            <span className="text-slate-800 font-bold border-r pr-6 border-slate-200">
              VoyageFlow GDS Terminal
            </span>

            <span>
              Roster Indices: <strong className="text-slate-700">{customers.length}</strong> clients
            </span>

            <span>
              Hotels Linked: <strong className="text-slate-700">{hotels.length}</strong> properties
            </span>

            <span>
              Flight Registry: <strong className="text-slate-700">{flights.length}</strong> departures
            </span>
          </div>
          
          <div className="flex items-center space-x-3">
            <span className="text-[10px] font-mono text-slate-400">
              GDS v2.0.4 - UTC Stable
            </span>
          </div>
        </div>

        <div className="p-4 md:p-8 flex-1">
          {renderActiveView()}
        </div>

        <div className="h-12 border-t border-slate-200 bg-white px-8 flex items-center space-x-8 text-[10px] font-medium text-slate-400 uppercase tracking-widest shrink-0">
          <div className="flex items-center">
            <span className="w-2 h-2 rounded-full bg-green-500 mr-2"></span>
            System Online
          </div>

          <div className="flex items-center">
            <span className="w-2 h-2 rounded-full bg-blue-500 mr-2"></span>
            {bookings.length} Bookings Mapped
          </div>

          <div className="flex items-center">
            <span className="w-2 h-2 rounded-full bg-slate-300 mr-2"></span>
            DB Connected
          </div>
        </div>
      </main>
    </div>
  );
}
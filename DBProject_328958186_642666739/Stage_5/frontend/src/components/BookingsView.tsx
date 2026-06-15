import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Search,
  Plus,
  RefreshCw,
  DollarSign,
  Users,
  Trash2,
  CheckCircle,
  Clock,
  XCircle
} from 'lucide-react';
import { Booking, Customer, Agent, VacationPackage, Flight } from '../types';

interface BookingsViewProps {
  bookings: Booking[];
  setBookings: React.Dispatch<React.SetStateAction<Booking[]>>;
  customers: Customer[];
  agents: Agent[];
  packages: VacationPackage[];
}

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
  total_price?: number | string | null;
  total_amount?: number | string | null;
  amount?: number | string | null;
  payment_reference_code?: string | null;
};

type DbCustomer = {
  customer_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  birth_date: string | null;
  passport_number: string;
  country: string | null;
  phone_verified: boolean | null;
  preferred_destination: string | null;
};

type DbAgent = {
  agent_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string | null;
  commission_rate: number | string | null;
  is_active: boolean | null;
};

type DbPackage = {
  package_id: number;
  package_name: string;
  start_date: string | null;
  end_date: string | null;
  price_per_person: number | string | null;
  hotel_id: number | string | null;
  flight_id: number | string | null;
  destination_id: number | string | null;
  description: string | null;
  is_active: boolean | null;
};

type DbFlight = {
  flight_id: number;
  airline: string;
  origin: string;
  departure_date: string | null;
  return_date: string | null;
  price: number | string | null;
  destination_id: number | string | null;
  seats_available: number | string | null;
  is_cancelled: boolean | null;
};

type SortOption =
  | 'row'
  | 'customer'
  | 'package'
  | 'agent'
  | 'bookingDate'
  | 'entryDate'
  | 'endDate'
  | 'travelers'
  | 'price'
  | 'status';

type SortDirection = 'asc' | 'desc';
type BookingStatus = 'Confirmed' | 'Pending' | 'Cancelled';
type ActionLoading = null | 'refresh' | 'add' | 'update' | 'delete';

export default function BookingsView({
  bookings,
  setBookings,
  customers,
  agents,
  packages
}: BookingsViewProps) {
  const emptyForm: Partial<Booking> = {
    customerId: '',
    agentId: '',
    packageId: '',
    bookingDate: '',
    totalPrice: undefined,
    status: undefined,
    travelers: undefined,
    entryDate: '',
    endDate: '',
    paymentReference: '',
    notes: ''
  };

  const [formData, setFormData] = useState<Partial<Booking>>(emptyForm);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [dbCustomers, setDbCustomers] = useState<Customer[]>([]);
  const [dbAgents, setDbAgents] = useState<Agent[]>([]);
  const [dbPackages, setDbPackages] = useState<VacationPackage[]>([]);
  const [dbFlights, setDbFlights] = useState<Flight[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'All' | BookingStatus>('All');
  const [sortOption, setSortOption] = useState<SortOption>('row');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');
  const [actionLoading, setActionLoading] = useState<ActionLoading>(null);
  const [hasLoadedFromDb, setHasLoadedFromDb] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('');

  const itemsPerPage = 1000;

  const cleanText = (value: string | null | undefined) => {
    return value ? value.trim() : '';
  };

  const displayText = (value: string | number | undefined | null) => {
    if (value === null || value === undefined || value === '') {
      return 'Not filled';
    }

    return String(value);
  };

  const formatDate = (value: string | null | undefined) => {
    if (!value) {
      return '';
    }

    return value.substring(0, 10);
  };

  const normalizeStatus = (status: string | null | undefined): BookingStatus => {
    if (status === 'Confirmed' || status === 'Cancelled' || status === 'Pending') {
      return status;
    }

    return 'Pending';
  };

  const fetchWithTimeout = async (url: string, options: RequestInit = {}, timeoutMs = 12000) => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      return await fetch(url, {
        ...options,
        signal: controller.signal
      });
    } finally {
      window.clearTimeout(timeout);
    }
  };

  const mapDbCustomerToFrontend = (customer: DbCustomer): Customer => {
    return {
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
    } as Customer;
  };

  const mapDbAgentToFrontend = (agent: DbAgent): Agent => {
    return {
      id: String(agent.agent_id),
      firstName: cleanText(agent.first_name),
      lastName: cleanText(agent.last_name),
      email: cleanText(agent.email),
      phone: cleanText(agent.phone),
      commissionRate:
        agent.commission_rate === null || agent.commission_rate === undefined
          ? undefined
          : Number(agent.commission_rate),
      isActive: Boolean(agent.is_active),
      status: Boolean(agent.is_active) ? 'Active' : 'Inactive'
    } as Agent;
  };

  const mapDbPackageToFrontend = (pkg: DbPackage): VacationPackage => {
    const startDate = formatDate(pkg.start_date);
    const endDate = formatDate(pkg.end_date);
    const packageName = cleanText(pkg.package_name);

    let durationDays: number | undefined = undefined;

    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffMs = end.getTime() - start.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
      durationDays = diffDays >= 0 ? diffDays : undefined;
    }

    return {
      id: String(pkg.package_id),
      name: packageName,
      packageName,
      startDate,
      endDate,
      durationDays,
      price:
        pkg.price_per_person === null || pkg.price_per_person === undefined
          ? undefined
          : Number(pkg.price_per_person),
      hotelId:
        pkg.hotel_id === null || pkg.hotel_id === undefined
          ? ''
          : String(pkg.hotel_id),
      flightId:
        pkg.flight_id === null || pkg.flight_id === undefined
          ? ''
          : String(pkg.flight_id),
      destinationId:
        pkg.destination_id === null || pkg.destination_id === undefined
          ? ''
          : String(pkg.destination_id),
      description: cleanText(pkg.description),
      status: Boolean(pkg.is_active) ? 'Active' : 'Inactive'
    } as VacationPackage;
  };

  const mapDbFlightToFrontend = (flight: DbFlight): Flight => {
    return {
      id: String(flight.flight_id),
      airlineName: cleanText(flight.airline),
      originAirport: cleanText(flight.origin),
      departureDate: formatDate(flight.departure_date),
      returnDate: formatDate(flight.return_date),
      price:
        flight.price === null || flight.price === undefined
          ? undefined
          : Number(flight.price),
      destinationId:
        flight.destination_id === null || flight.destination_id === undefined
          ? ''
          : String(flight.destination_id),
      availableSeats:
        flight.seats_available === null || flight.seats_available === undefined
          ? undefined
          : Number(flight.seats_available),
      isCancelled: Boolean(flight.is_cancelled)
    } as Flight;
  };

  const mapDbBookingToFrontend = (booking: DbBooking): Booking => {
    const totalPrice =
      booking.total_price ??
      booking.total_amount ??
      booking.amount ??
      null;

    return {
      id: String(booking.booking_id),
      customerId:
        booking.customer_id === null || booking.customer_id === undefined
          ? ''
          : String(booking.customer_id),
      agentId:
        booking.agent_id === null || booking.agent_id === undefined
          ? ''
          : String(booking.agent_id),
      packageId:
        booking.package_id === null || booking.package_id === undefined
          ? ''
          : String(booking.package_id),
      bookingDate: formatDate(booking.booking_date),
      totalPrice:
        totalPrice === null || totalPrice === undefined
          ? undefined
          : Number(totalPrice),
      status: normalizeStatus(booking.status),
      travelers:
        booking.travelers_count === null || booking.travelers_count === undefined
          ? undefined
          : Number(booking.travelers_count),
      entryDate: formatDate(booking.entry_date),
      endDate: formatDate(booking.end_date),
      paymentReference:
        cleanText(booking.payment_reference_code) ||
        (booking.payment_id === null || booking.payment_id === undefined
          ? ''
          : String(booking.payment_id)),
      notes: cleanText(booking.notes)
    } as Booking;
  };

  const customerOptions = dbCustomers.length > 0 ? dbCustomers : customers;
  const agentOptions = dbAgents.length > 0 ? dbAgents : agents;
  const packageOptions = dbPackages.length > 0 ? dbPackages : packages;
  const flightOptions = dbFlights;

  const customerMap = useMemo(() => {
    const map = new Map<string, Customer>();
    customerOptions.forEach(customer => map.set(String(customer.id), customer));
    return map;
  }, [customerOptions]);

  const agentMap = useMemo(() => {
    const map = new Map<string, Agent>();
    agentOptions.forEach(agent => map.set(String(agent.id), agent));
    return map;
  }, [agentOptions]);

  const packageMap = useMemo(() => {
    const map = new Map<string, VacationPackage>();
    packageOptions.forEach(pkg => map.set(String(pkg.id), pkg));
    return map;
  }, [packageOptions]);

  const flightMap = useMemo(() => {
    const map = new Map<string, Flight>();
    flightOptions.forEach(flight => map.set(String(flight.id), flight));
    return map;
  }, [flightOptions]);

  const getCustomerName = (customerId: string | undefined | null) => {
    if (!customerId) {
      return 'Not selected';
    }

    const customer = customerMap.get(String(customerId));

    if (!customer) {
      return 'Unknown customer';
    }

    return `${customer.firstName || ''} ${customer.lastName || ''}`.trim() || 'Unnamed customer';
  };

  const getAgentName = (agentId: string | undefined | null) => {
    if (!agentId) {
      return 'Not selected';
    }

    const agent = agentMap.get(String(agentId));

    if (!agent) {
      return 'Unknown agent';
    }

    return `${agent.firstName || ''} ${agent.lastName || ''}`.trim() || 'Unnamed agent';
  };

  const getPackageName = (packageId: string | undefined | null) => {
    if (!packageId) {
      return 'Not selected';
    }

    const pkg = packageMap.get(String(packageId));

    if (!pkg) {
      return 'Unknown package';
    }

    return pkg.packageName || pkg.name || 'Unnamed package';
  };

  const getPackagePrice = (packageId: string | undefined | null) => {
    if (!packageId) {
      return undefined;
    }

    const pkg = packageMap.get(String(packageId));
    return pkg?.price === undefined || pkg?.price === null ? undefined : Number(pkg.price);
  };

  const getSelectedPackage = (packageId: string | undefined | null) => {
    if (!packageId) {
      return undefined;
    }

    return packageMap.get(String(packageId));
  };

  const getFlightForPackage = (packageId: string | undefined | null) => {
    const selectedPackage = getSelectedPackage(packageId);

    if (!selectedPackage || !selectedPackage.flightId) {
      return undefined;
    }

    return flightMap.get(String(selectedPackage.flightId));
  };

  const getBestDatesForPackage = (packageId: string | undefined | null) => {
    const selectedPackage = getSelectedPackage(packageId);
    const selectedFlight = getFlightForPackage(packageId);

    const flightDeparture = formatDate(selectedFlight?.departureDate);
    const flightReturn = formatDate(selectedFlight?.returnDate);
    const packageStart = formatDate(selectedPackage?.startDate);
    const packageEnd = formatDate(selectedPackage?.endDate);

    if (flightDeparture && flightReturn) {
      return {
        entryDate: flightDeparture,
        endDate: flightReturn,
        source: 'flight'
      };
    }

    if (packageStart && packageEnd) {
      return {
        entryDate: packageStart,
        endDate: packageEnd,
        source: 'package'
      };
    }

    return {
      entryDate: '',
      endDate: '',
      source: 'missing'
    };
  };

  const getDateSourceMessage = () => {
    if (!formData.packageId) {
      return 'Dates will be filled automatically after choosing a package.';
    }

    const bestDates = getBestDatesForPackage(formData.packageId);

    if (bestDates.source === 'flight') {
      return 'Dates are locked and taken automatically from the flight connected to this package.';
    }

    if (bestDates.source === 'package') {
      return 'Dates are locked and taken automatically from the selected package.';
    }

    return 'This package does not have valid travel dates. Update the package or its connected flight first.';
  };

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToastMessage(message);
    setToastType(type);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const getToastClass = () => {
    if (toastType === 'success') return 'bg-green-600';
    if (toastType === 'error') return 'bg-red-600';
    return 'bg-gray-900';
  };

  const getResponseErrorMessage = async (response: Response) => {
    try {
      const data = await response.json();

      const message = String(
        data?.detail ||
        data?.error ||
        data?.message ||
        `Request failed with status ${response.status}`
      );

      const lowerMessage = message.toLowerCase();

      if (
        lowerMessage.includes('duplicate') ||
        lowerMessage.includes('unique') ||
        lowerMessage.includes('already exists')
      ) {
        return 'This booking already exists. Please check the customer, package and stay dates.';
      }

      if (
        lowerMessage.includes('foreign key') ||
        lowerMessage.includes('referenced') ||
        lowerMessage.includes('still referenced') ||
        lowerMessage.includes('violates')
      ) {
        return 'This booking is connected to other records, such as payment or reserved rooms. Please update those records first, then try again.';
      }

      if (
        lowerMessage.includes('trigger') ||
        lowerMessage.includes('exception') ||
        lowerMessage.includes('raise')
      ) {
        return 'The action cannot be completed because it does not match the booking rules. Please check the package, dates, status and connected records.';
      }

      if (
        lowerMessage.includes('date') ||
        lowerMessage.includes('entry') ||
        lowerMessage.includes('end')
      ) {
        return 'Please check the booking dates. The end date must be after the entry date.';
      }

      return 'The action could not be completed. Please check the booking details and try again.';
    } catch {
      return 'The action could not be completed. Please try again.';
    }
  };

  const clearForm = () => {
    setFormData(emptyForm);
    setSelectedId(null);
  };

  const resetListView = () => {
    setSearchQuery('');
    setFilterStatus('All');
    setCurrentPage(1);
    setPageInput('');
  };

  const clearFilters = () => {
    setSearchQuery('');
    setFilterStatus('All');
    setSortOption('row');
    setSortDirection('asc');
    setCurrentPage(1);
    setPageInput('');
    showToast('Filters and sorting cleared.', 'info');
  };

  const loadCustomersFromDatabase = async () => {
    try {
      const response = await fetchWithTimeout('http://localhost:5000/api/customers');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbCustomer[] = await response.json();
      setDbCustomers(data.map(mapDbCustomerToFrontend));
    } catch (error) {
      console.error('Error loading customers for bookings:', error);
    }
  };

  const loadAgentsFromDatabase = async () => {
    try {
      const response = await fetchWithTimeout('http://localhost:5000/api/agents');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbAgent[] = await response.json();
      setDbAgents(data.map(mapDbAgentToFrontend));
    } catch (error) {
      console.error('Error loading agents for bookings:', error);
    }
  };

  const loadPackagesFromDatabase = async () => {
    try {
      const response = await fetchWithTimeout('http://localhost:5000/api/vacationpackages');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbPackage[] = await response.json();
      setDbPackages(data.map(mapDbPackageToFrontend));
    } catch (error) {
      console.error('Error loading packages for bookings:', error);
    }
  };

  const loadFlightsFromDatabase = async () => {
    try {
      const response = await fetchWithTimeout('http://localhost:5000/api/flights');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbFlight[] = await response.json();
      setDbFlights(data.map(mapDbFlightToFrontend));
    } catch (error) {
      console.error('Error loading flights for bookings:', error);
    }
  };

  const loadBookingsFromDatabase = async (showSuccessMessage = false) => {
    try {
      setActionLoading('refresh');

      const response = await fetchWithTimeout('http://localhost:5000/api/bookings');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbBooking[] = await response.json();
      const mappedBookings = data.map(mapDbBookingToFrontend);

      setBookings(mappedBookings);
      setHasLoadedFromDb(true);
      setCurrentPage(1);
      setPageInput('');
      clearForm();

      if (showSuccessMessage) {
        showToast('Bookings refreshed from database.', 'success');
      }
    } catch (error) {
      console.error('Error loading bookings:', error);
      setHasLoadedFromDb(true);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The request is taking too long. Please make sure the database is running and try again.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Failed to load bookings from database.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  useEffect(() => {
    loadCustomersFromDatabase();
    loadAgentsFromDatabase();
    loadPackagesFromDatabase();
    loadFlightsFromDatabase();
    loadBookingsFromDatabase(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const calculateTotalPrice = (packageId: string | undefined, travelers: number | undefined) => {
    const packagePrice = getPackagePrice(packageId);

    if (packagePrice === undefined || travelers === undefined) {
      return undefined;
    }

    return packagePrice * travelers;
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    if (name === 'packageId') {
      const nextPackageId = value;
      const travelers = formData.travelers === undefined ? undefined : Number(formData.travelers);
      const totalPrice = calculateTotalPrice(nextPackageId, travelers);
      const bestDates = getBestDatesForPackage(nextPackageId);

      setFormData(prev => ({
        ...prev,
        packageId: nextPackageId,
        totalPrice,
        entryDate: bestDates.entryDate,
        endDate: bestDates.endDate
      }));

      if (nextPackageId && bestDates.source === 'missing') {
        showToast('This package does not have valid travel dates. Update the package or its connected flight first.', 'error');
      }

      return;
    }

    if (name === 'travelers') {
      if (value === '') {
        setFormData(prev => ({
          ...prev,
          travelers: undefined,
          totalPrice: undefined
        }));
        return;
      }

      let travelersCount = Number(value);

      if (Number.isNaN(travelersCount)) {
        travelersCount = 0;
      }

      if (travelersCount < 1) {
        travelersCount = 1;
      }

      const totalPrice = calculateTotalPrice(formData.packageId, travelersCount);

      setFormData(prev => ({
        ...prev,
        travelers: travelersCount,
        totalPrice: totalPrice ?? prev.totalPrice
      }));

      return;
    }

    if (name === 'totalPrice') {
      if (value === '') {
        setFormData(prev => ({
          ...prev,
          totalPrice: undefined
        }));
        return;
      }

      let price = Number(value);

      if (Number.isNaN(price)) {
        price = 0;
      }

      if (price < 0) {
        price = 0;
      }

      setFormData(prev => ({
        ...prev,
        totalPrice: price
      }));

      return;
    }

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const buildBookingBody = () => {
    return {
      customerId: formData.customerId || null,
      packageId: formData.packageId || null,
      agentId: formData.agentId || null,
      bookingDate: formData.bookingDate || null,
      totalPrice: formData.totalPrice ?? null,
      status: formData.status || null,
      travelersCount: formData.travelers ?? null,
      entryDate: formData.entryDate || null,
      endDate: formData.endDate || null,
      paymentReference: cleanText(formData.paymentReference) || null,
      notes: cleanText(formData.notes) || null
    };
  };

  const isDuplicateBooking = () => {
    const customerId = String(formData.customerId || '');
    const packageId = String(formData.packageId || '');
    const entryDate = formData.entryDate || '';
    const endDate = formData.endDate || '';

    if (!customerId || !packageId || !entryDate || !endDate) {
      return false;
    }

    return bookings.some(booking => {
      const sameCustomer = String(booking.customerId || '') === customerId;
      const samePackage = String(booking.packageId || '') === packageId;
      const sameEntry = formatDate(booking.entryDate) === entryDate;
      const sameEnd = formatDate(booking.endDate) === endDate;
      const isDifferentRecord = String(booking.id) !== String(selectedId);

      return sameCustomer && samePackage && sameEntry && sameEnd && isDifferentRecord;
    });
  };

  const validateForm = () => {
    if (
      !formData.customerId ||
      !formData.packageId ||
      !formData.bookingDate ||
      !formData.status ||
      formData.travelers === undefined
    ) {
      resetListView();
      showToast('Please fill in customer, package, booking date, travelers count and status.', 'error');
      return false;
    }

    if (Number(formData.travelers) < 1) {
      showToast('Travelers count must be at least 1.', 'error');
      return false;
    }

    const bestDates = getBestDatesForPackage(formData.packageId);

    if (bestDates.source === 'missing') {
      showToast('This package does not have valid travel dates. Update the package or its connected flight first.', 'error');
      return false;
    }

    if (!formData.entryDate || !formData.endDate) {
      showToast('Travel dates are missing. Choose a package with valid dates.', 'error');
      return false;
    }

    if (formData.endDate < formData.entryDate) {
      showToast('End date must be after entry date.', 'error');
      return false;
    }

    const selectedPackage = getSelectedPackage(formData.packageId);

    if (selectedPackage && selectedPackage.status === 'Inactive') {
      showToast('This package is inactive. Please choose an active package.', 'error');
      return false;
    }

    if (isDuplicateBooking()) {
      resetListView();
      showToast('This customer already has this package for the same stay dates.', 'error');
      return false;
    }

    return true;
  };

  const handleAdd = async () => {
    if (selectedId) {
      resetListView();
      showToast('You are editing an existing booking. Click Clear before adding a new one.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setActionLoading('add');

      const response = await fetchWithTimeout('http://localhost:5000/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildBookingBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const savedBooking: DbBooking = await response.json();
      const newBooking = mapDbBookingToFrontend(savedBooking);

      setBookings(prev => [...prev, newBooking]);

      clearForm();
      resetListView();
      setCurrentPage(1);

      showToast(`Booking ${newBooking.id} added successfully.`, 'success');
    } catch (error) {
      console.error('Error adding booking:', error);
      resetListView();

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The action is taking too long. Please try again in a moment.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Booking was not added. Please check the details and try again.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleLoadSelected = (booking: Booking) => {
    if (selectedId === booking.id) {
      clearForm();
      showToast('Selection cleared.', 'info');
      return;
    }

    setSelectedId(booking.id);

    setFormData({
      customerId: booking.customerId || '',
      agentId: booking.agentId || '',
      packageId: booking.packageId || '',
      bookingDate: formatDate(booking.bookingDate),
      totalPrice:
        booking.totalPrice === undefined || booking.totalPrice === null
          ? undefined
          : Number(booking.totalPrice),
      status: normalizeStatus(booking.status),
      travelers:
        booking.travelers === undefined || booking.travelers === null
          ? undefined
          : Number(booking.travelers),
      entryDate: formatDate(booking.entryDate),
      endDate: formatDate(booking.endDate),
      paymentReference: cleanText(booking.paymentReference),
      notes: cleanText(booking.notes)
    });

    showToast(`Booking ${booking.id} loaded for editing.`, 'info');
  };

  const handleUpdate = async () => {
    if (!selectedId) {
      showToast('Choose a booking from the table first.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setActionLoading('update');

      const response = await fetchWithTimeout(`http://localhost:5000/api/bookings/${selectedId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildBookingBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const updatedDbBooking: DbBooking = await response.json();
      const updatedBooking = mapDbBookingToFrontend(updatedDbBooking);

      setBookings(prev =>
        prev.map(booking =>
          String(booking.id) === String(selectedId) ? updatedBooking : booking
        )
      );

      setSelectedId(updatedBooking.id);
      setFormData({
        customerId: updatedBooking.customerId || '',
        agentId: updatedBooking.agentId || '',
        packageId: updatedBooking.packageId || '',
        bookingDate: formatDate(updatedBooking.bookingDate),
        totalPrice:
          updatedBooking.totalPrice === undefined || updatedBooking.totalPrice === null
            ? undefined
            : Number(updatedBooking.totalPrice),
        status: normalizeStatus(updatedBooking.status),
        travelers:
          updatedBooking.travelers === undefined || updatedBooking.travelers === null
            ? undefined
            : Number(updatedBooking.travelers),
        entryDate: formatDate(updatedBooking.entryDate),
        endDate: formatDate(updatedBooking.endDate),
        paymentReference: cleanText(updatedBooking.paymentReference),
        notes: cleanText(updatedBooking.notes)
      });

      showToast(`Booking ${updatedBooking.id} updated successfully.`, 'success');
    } catch (error) {
      console.error('Error updating booking:', error);
      resetListView();

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The update is taking too long. Please try again in a moment.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Booking was not updated. Please check the details and try again.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async () => {
    if (!selectedId) {
      showToast('Choose a booking from the table before deleting.', 'info');
      return;
    }

    try {
      setActionLoading('delete');

      const response = await fetchWithTimeout(`http://localhost:5000/api/bookings/${selectedId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      setBookings(prev => prev.filter(booking => String(booking.id) !== String(selectedId)));
      clearForm();

      showToast(`Booking ${selectedId} deleted successfully.`, 'success');
    } catch (error) {
      console.error('Error deleting booking:', error);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The delete action is taking too long. Please try again in a moment.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Booking was not deleted. Please check connected records and try again.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleRefresh = async () => {
    await loadCustomersFromDatabase();
    await loadAgentsFromDatabase();
    await loadPackagesFromDatabase();
    await loadFlightsFromDatabase();
    await loadBookingsFromDatabase(true);
  };

  const visibleBookings = hasLoadedFromDb ? bookings : [];

  const processedBookings = useMemo(() => {
    const searchVal = searchQuery.toLowerCase().trim();

    const withRows = visibleBookings.map((booking, index) => {
      const customerName = getCustomerName(booking.customerId);
      const agentName = getAgentName(booking.agentId);
      const packageName = getPackageName(booking.packageId);
      const status = normalizeStatus(booking.status);

      return {
        booking,
        rowNumber: index + 1,
        customerName,
        agentName,
        packageName,
        status
      };
    });

    const filtered = withRows.filter(item => {
      const booking = item.booking;

      const searchableText = [
        item.rowNumber,
        booking.id,
        item.customerName,
        item.packageName,
        item.agentName,
        booking.bookingDate,
        booking.entryDate,
        booking.endDate,
        booking.totalPrice,
        booking.travelers,
        booking.paymentReference,
        booking.notes,
        item.status
      ]
        .join(' ')
        .toLowerCase();

      const matchesSearch = searchableText.includes(searchVal);

      const matchesStatus =
        filterStatus === 'All' ||
        item.status === filterStatus;

      return matchesSearch && matchesStatus;
    });

    if (sortOption === 'row' && sortDirection === 'asc') {
      return filtered;
    }

    const sorted = [...filtered].sort((a, b) => {
      const getValue = (item: typeof filtered[number]) => {
        const booking = item.booking;

        switch (sortOption) {
          case 'row':
            return item.rowNumber;
          case 'customer':
            return item.customerName.toLowerCase();
          case 'package':
            return item.packageName.toLowerCase();
          case 'agent':
            return item.agentName.toLowerCase();
          case 'bookingDate':
            return formatDate(booking.bookingDate);
          case 'entryDate':
            return formatDate(booking.entryDate);
          case 'endDate':
            return formatDate(booking.endDate);
          case 'travelers':
            return Number(booking.travelers ?? 0);
          case 'price':
            return Number(booking.totalPrice ?? 0);
          case 'status':
            return item.status.toLowerCase();
          default:
            return '';
        }
      };

      const aValue = getValue(a);
      const bValue = getValue(b);

      if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return sorted;
  }, [
    visibleBookings,
    searchQuery,
    filterStatus,
    sortOption,
    sortDirection,
    customerMap,
    agentMap,
    packageMap
  ]);

  const totalPages = Math.ceil(processedBookings.length / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const indexOfLastBooking = safeCurrentPage * itemsPerPage;
  const indexOfFirstBooking = indexOfLastBooking - itemsPerPage;
  const currentBookings = processedBookings.slice(indexOfFirstBooking, indexOfLastBooking);

  const totalBookings = visibleBookings.length;
  const confirmedBookings = visibleBookings.filter(booking => normalizeStatus(booking.status) === 'Confirmed').length;
  const pendingBookings = visibleBookings.filter(booking => normalizeStatus(booking.status) === 'Pending').length;
  const cancelledBookings = visibleBookings.filter(booking => normalizeStatus(booking.status) === 'Cancelled').length;
  const totalRevenue = visibleBookings.reduce((sum, booking) => sum + Number(booking.totalPrice || 0), 0);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
    setPageInput('');
  };

  const handleFilterStatusChange = (value: 'All' | BookingStatus) => {
    setFilterStatus(value);
    setCurrentPage(1);
    setPageInput('');
  };

  const handleSortOptionChange = (value: SortOption) => {
    setSortOption(value);
    setCurrentPage(1);
    setPageInput('');
  };

  const handleSortDirectionChange = (value: SortDirection) => {
    setSortDirection(value);
    setCurrentPage(1);
    setPageInput('');
  };

  const goToPage = () => {
    const wantedPage = Number(pageInput);

    if (!wantedPage || wantedPage < 1 || wantedPage > totalPages) {
      showToast(`Page must be between 1 and ${totalPages}.`, 'error');
      return;
    }

    setCurrentPage(wantedPage);
  };

  const highlightSearch = (value: string | number | undefined | null) => {
    const text = displayText(value);

    if (!searchQuery.trim()) {
      return text;
    }

    const search = searchQuery.trim();
    const lowerText = text.toLowerCase();
    const lowerSearch = search.toLowerCase();
    const index = lowerText.indexOf(lowerSearch);

    if (index === -1) {
      return text;
    }

    return (
      <>
        {text.substring(0, index)}
        <mark className="bg-yellow-200 px-0.5 rounded">
          {text.substring(index, index + search.length)}
        </mark>
        {text.substring(index + search.length)}
      </>
    );
  };

  const renderStatusBadge = (status: BookingStatus) => {
    if (status === 'Confirmed') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase rounded-full bg-green-100 text-green-700">
          <CheckCircle className="w-3 h-3" />
          {status}
        </span>
      );
    }

    if (status === 'Cancelled') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase rounded-full bg-red-100 text-red-700">
          <XCircle className="w-3 h-3" />
          {status}
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase rounded-full bg-amber-100 text-amber-700">
        <Clock className="w-3 h-3" />
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className={`fixed top-4 right-4 z-50 text-white text-xs font-semibold py-3 px-5 rounded-xl shadow-2xl border border-gray-800 ${getToastClass()}`}>
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-800 tracking-tight">
            Bookings Management
          </h1>
          <p className="text-slate-500 text-xs mt-1">
            Search, filter, sort, add, update and delete real booking records from PostgreSQL.
          </p>
        </div>

        <button
          onClick={handleRefresh}
          disabled={actionLoading !== null}
          className="px-3.5 py-1.5 border border-slate-200 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-50 transition cursor-pointer flex items-center space-x-1.5 disabled:opacity-50"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{actionLoading === 'refresh' ? 'Refreshing...' : 'Refresh DB'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Total Bookings
          </span>
          <span className="text-2xl font-display font-bold text-slate-900 mt-1 block">
            {totalBookings}
          </span>
          <span className="text-emerald-600 text-[10px] font-semibold mt-1 block">
            Confirmed: {confirmedBookings}
          </span>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Pending / Cancelled
          </span>
          <span className="text-2xl font-display font-bold text-slate-900 mt-1 block">
            {pendingBookings} / {cancelledBookings}
          </span>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Total Revenue
          </span>
          <span className="text-2xl font-display font-bold text-slate-900 mt-1 block">
            ${totalRevenue.toFixed(2)}
          </span>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Customers Indexed
          </span>
          <span className="text-2xl font-display font-bold text-slate-900 mt-1 block">
            {customerOptions.length}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-slate-800 font-bold text-xs">
                Bookings Registry Ledger
              </span>

              <select
                value={filterStatus}
                onChange={(e) => handleFilterStatusChange(e.target.value as 'All' | BookingStatus)}
                className="px-3 py-1.5 border border-slate-200 text-slate-700 bg-white text-xs font-semibold rounded-lg outline-none cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Pending">Pending</option>
                <option value="Cancelled">Cancelled</option>
              </select>

              <select
                value={sortOption}
                onChange={(e) => handleSortOptionChange(e.target.value as SortOption)}
                className="px-3 py-1.5 border border-slate-200 text-slate-700 bg-white text-xs font-semibold rounded-lg outline-none cursor-pointer"
              >
                <option value="row">Sort by Row</option>
                <option value="customer">Sort by Customer</option>
                <option value="package">Sort by Package</option>
                <option value="agent">Sort by Agent</option>
                <option value="bookingDate">Sort by Booking Date</option>
                <option value="entryDate">Sort by Entry Date</option>
                <option value="endDate">Sort by End Date</option>
                <option value="travelers">Sort by Travelers</option>
                <option value="price">Sort by Price</option>
                <option value="status">Sort by Status</option>
              </select>

              <select
                value={sortDirection}
                onChange={(e) => handleSortDirectionChange(e.target.value as SortDirection)}
                className="px-3 py-1.5 border border-slate-200 text-slate-700 bg-white text-xs font-semibold rounded-lg outline-none cursor-pointer"
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>

              <button
                onClick={clearFilters}
                className="px-3 py-1.5 border border-blue-200 text-blue-700 text-xs font-semibold rounded-lg hover:bg-blue-50 cursor-pointer"
              >
                Clear Filters
              </button>
            </div>

            <div className="relative w-60">
              <span className="absolute inset-y-0 left-2.5 flex items-center text-slate-400">
                <Search className="w-3.5 h-3.5" />
              </span>

              <input
                type="search"
                placeholder="Search bookings..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                autoComplete="new-password"
                className="pl-8 pr-3 py-1.5 w-full bg-[#f8fafc] border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white"
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto max-h-[620px] overflow-y-auto">
              <table className="w-full text-left text-xs min-w-[1250px]">
                <thead className="bg-[#f8fafc] border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider sticky top-0 z-10">
                  <tr>
                    <th className="px-5 py-3.5 w-10"></th>
                    <th className="px-5 py-3.5">#</th>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Vacation Package</th>
                    <th className="px-5 py-3.5">Booking / Stay Dates</th>
                    <th className="px-5 py-3.5">Travelers</th>
                    <th className="px-5 py-3.5">Pricing</th>
                    <th className="px-5 py-3.5">Agent</th>
                    <th className="px-5 py-3.5">Payment Ref</th>
                    <th className="px-5 py-3.5">Notes</th>
                    <th className="px-5 py-3.5 text-right">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {!hasLoadedFromDb && (
                    <tr>
                      <td colSpan={11} className="text-center py-10 text-slate-400">
                        Loading bookings from database...
                      </td>
                    </tr>
                  )}

                  {hasLoadedFromDb && currentBookings.map(item => {
                    const booking = item.booking;
                    const isSelected = selectedId === booking.id;

                    return (
                      <tr
                        key={booking.id}
                        onClick={() => handleLoadSelected(booking)}
                        className={`hover:bg-blue-50/50 cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/60' : ''
                        }`}
                      >
                        <td
                          className="px-5 py-4 text-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLoadSelected(booking);
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleLoadSelected(booking)}
                            className="rounded text-blue-600 focus:ring-blue-400 w-3.5 h-3.5"
                          />
                        </td>

                        <td className="px-5 py-4 text-slate-500 font-bold">
                          {highlightSearch(item.rowNumber)}
                        </td>

                        <td className="px-5 py-4 font-semibold text-slate-900">
                          {highlightSearch(item.customerName)}
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                            Booking No. {highlightSearch(booking.id)}
                          </div>
                        </td>

                        <td className="px-5 py-4 text-blue-600 font-semibold">
                          {highlightSearch(item.packageName)}
                        </td>

                        <td className="px-5 py-4 text-slate-500 font-mono">
                          <div>
                            <span className="font-bold text-slate-400">Booked:</span>{' '}
                            {highlightSearch(formatDate(booking.bookingDate) || 'Not filled')}
                          </div>
                          <div className="text-[9px] text-blue-600 font-bold mt-1">
                            Stay:{' '}
                            {highlightSearch(formatDate(booking.entryDate) || 'Not filled')}{' '}
                            to{' '}
                            {highlightSearch(formatDate(booking.endDate) || 'Not filled')}
                          </div>
                        </td>

                        <td className="px-5 py-4 text-slate-700 font-bold">
                          {booking.travelers === undefined || booking.travelers === null
                            ? 'Not filled'
                            : Number(booking.travelers)}
                        </td>

                        <td className="px-5 py-4 font-bold text-slate-900">
                          {booking.totalPrice === undefined || booking.totalPrice === null
                            ? 'Not filled'
                            : `$${Number(booking.totalPrice).toFixed(2)}`}
                        </td>

                        <td className="px-5 py-4 text-slate-500">
                          {highlightSearch(item.agentName)}
                        </td>

                        <td className="px-5 py-4 text-[10px] font-mono text-emerald-600 font-bold max-w-[140px] truncate">
                          {highlightSearch(booking.paymentReference)}
                        </td>

                        <td className="px-5 py-4 text-[10px] text-slate-500 max-w-[180px] truncate" title={booking.notes}>
                          {highlightSearch(booking.notes)}
                        </td>

                        <td className="px-5 py-4 text-right">
                          {renderStatusBadge(item.status)}
                        </td>
                      </tr>
                    );
                  })}

                  {hasLoadedFromDb && currentBookings.length === 0 && (
                    <tr>
                      <td colSpan={11} className="text-center py-10 text-slate-400">
                        No bookings found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-slate-100 bg-[#f8fafc] flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
              <span>
                Showing {processedBookings.length === 0 ? 0 : indexOfFirstBooking + 1} - {Math.min(indexOfLastBooking, processedBookings.length)} of {processedBookings.length} bookings
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  disabled={safeCurrentPage === 1}
                  onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                  className="px-2.5 py-1 border border-slate-200 rounded-md bg-white hover:bg-slate-50 transition cursor-pointer disabled:opacity-40"
                >
                  Prev
                </button>

                <span className="px-3 py-1 border border-slate-200 rounded-md bg-white">
                  Page {safeCurrentPage} / {totalPages}
                </span>

                <button
                  disabled={safeCurrentPage === totalPages}
                  onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
                  className="px-2.5 py-1 border border-slate-200 rounded-md bg-white hover:bg-slate-50 transition cursor-pointer disabled:opacity-40"
                >
                  Next
                </button>

                <input
                  type="number"
                  min="1"
                  max={totalPages}
                  value={pageInput}
                  onChange={(e) => setPageInput(e.target.value)}
                  placeholder="Page"
                  className="w-20 px-2 py-1 border border-slate-200 rounded-md outline-none text-xs"
                />

                <button
                  onClick={goToPage}
                  className="px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition cursor-pointer"
                >
                  Go
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="pb-3 border-b border-slate-100 flex justify-between items-center">
            <span className="font-semibold text-sm text-slate-800 flex items-center space-x-1.5">
              <Calendar className="w-4.5 h-4.5 text-blue-600" />
              <span>Booking Details</span>
            </span>

            <button
              onClick={clearForm}
              className="text-[10px] text-blue-600 hover:underline font-bold uppercase cursor-pointer"
            >
              Clear
            </button>
          </div>

          {!selectedId && (
            <div className="text-[11px] bg-slate-50 border border-slate-100 text-slate-500 rounded-lg px-3 py-2 font-semibold">
              New booking mode. Fill the form and click Add Booking.
            </div>
          )}

          {selectedId && (
            <div className="text-[11px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
              Update mode. Click the same row again or Clear to cancel selection.
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Customer Client
            </label>

            <select
              name="customerId"
              value={formData.customerId || ''}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 bg-white focus:border-blue-500 outline-none"
            >
              <option value="">Select Customer</option>
              {customerOptions.map(customer => (
                <option key={customer.id} value={customer.id}>
                  {customer.firstName} {customer.lastName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Assigned Agent
            </label>

            <select
              name="agentId"
              value={formData.agentId || ''}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 bg-white focus:border-blue-500 outline-none"
            >
              <option value="">Select Agent Representative</option>
              {agentOptions.map(agent => (
                <option key={agent.id} value={agent.id}>
                  {agent.firstName} {agent.lastName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Vacation Package
            </label>

            <select
              name="packageId"
              value={formData.packageId || ''}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 bg-white focus:border-blue-500 outline-none"
            >
              <option value="">Select Package</option>
              {packageOptions.map(pkg => (
                <option key={pkg.id} value={pkg.id}>
                  {pkg.packageName || pkg.name} {pkg.price === undefined || pkg.price === null ? '' : `($${Number(pkg.price).toFixed(2)})`}
                </option>
              ))}
            </select>

            <p className={`text-[10px] mt-1 font-semibold ${
              getBestDatesForPackage(formData.packageId).source === 'missing'
                ? 'text-red-500'
                : 'text-slate-400'
            }`}>
              {getDateSourceMessage()}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Booking Date
              </label>

              <input
                type="date"
                name="bookingDate"
                value={formData.bookingDate || ''}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-700 outline-none focus:border-blue-500 bg-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Total Price ($)
              </label>

              <input
                type="number"
                name="totalPrice"
                value={formData.totalPrice ?? ''}
                onChange={handleInputChange}
                placeholder="Optional"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:border-blue-500 bg-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Travelers Count
            </label>

            <input
              type="number"
              name="travelers"
              value={formData.travelers ?? ''}
              onChange={handleInputChange}
              min="1"
              placeholder="Enter travelers"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 focus:border-blue-500 bg-white outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                Entry Date
              </label>

              <input
                type="date"
                name="entryDate"
                value={formData.entryDate || ''}
                disabled
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-500 outline-none bg-slate-100 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                End Date
              </label>

              <input
                type="date"
                name="endDate"
                value={formData.endDate || ''}
                disabled
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs text-slate-500 outline-none bg-slate-100 cursor-not-allowed"
              />
            </div>
          </div>

          <p className="text-[10px] text-slate-400 font-semibold -mt-2">
            Travel dates are fixed by the selected package or its connected flight.
          </p>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Payment Reference
            </label>

            <input
              type="text"
              name="paymentReference"
              value={formData.paymentReference || ''}
              onChange={handleInputChange}
              placeholder="Optional"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:border-blue-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Notes
            </label>

            <textarea
              name="notes"
              rows={2}
              value={formData.notes || ''}
              onChange={handleInputChange}
              placeholder="Optional notes"
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 outline-none focus:border-blue-500 bg-white resize-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Confirmation Status
            </label>

            <select
              name="status"
              value={formData.status || ''}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 bg-white focus:border-blue-500 outline-none"
            >
              <option value="">Select status</option>
              <option value="Pending">Pending</option>
              <option value="Confirmed">Confirmed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div className="space-y-2 pt-3 border-t border-slate-100">
            <button
              onClick={handleAdd}
              disabled={actionLoading !== null || Boolean(selectedId)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2.5 text-xs font-bold flex items-center justify-center space-x-2 shadow-xs cursor-pointer transition-colors disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{actionLoading === 'add' ? 'Adding...' : 'Add Booking'}</span>
            </button>

            <button
              disabled={!selectedId || actionLoading !== null}
              onClick={handleUpdate}
              className={`w-full rounded-lg py-2 text-xs font-bold border transition cursor-pointer ${
                selectedId
                  ? 'bg-[#0f172a] hover:bg-slate-800 text-white border-slate-900'
                  : 'bg-slate-50 border-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              {actionLoading === 'update' ? 'Updating...' : 'Update Booking'}
            </button>

            <button
              disabled={!selectedId || actionLoading !== null}
              onClick={handleDelete}
              className={`w-full border text-center rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                selectedId
                  ? 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100/60'
                  : 'border-slate-100 bg-slate-50 text-slate-400 cursor-not-allowed'
              }`}
            >
              {actionLoading === 'delete' ? 'Deleting...' : 'Delete Booking'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Bed,
  Trash2
} from 'lucide-react';
import { Room, Hotel, Booking, Customer, VacationPackage } from '../types';

interface RoomsViewProps {
  rooms: Room[];
  setRooms: React.Dispatch<React.SetStateAction<Room[]>>;
  hotels: Hotel[];
  bookings: Booking[];
}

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
  hotel_name: string;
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

type RoomStatus = 'Available' | 'Occupied';
type ActionLoading = null | 'refresh' | 'add' | 'update' | 'delete';

export default function RoomsView({ rooms, setRooms, hotels, bookings }: RoomsViewProps) {
  const emptyForm: Partial<Room> = {
    hotelId: '',
    roomType: '',
    pricePerNight: undefined,
    isAvailable: undefined,
    capacity: undefined,
    beds: undefined,
    bookingId: ''
  };

  const [formData, setFormData] = useState<Partial<Room>>(emptyForm);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [dbHotels, setDbHotels] = useState<Hotel[]>([]);
  const [dbBookings, setDbBookings] = useState<Booking[]>([]);
  const [dbCustomers, setDbCustomers] = useState<Customer[]>([]);
  const [dbPackages, setDbPackages] = useState<VacationPackage[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'All' | RoomStatus>('All');

  const [hotelSearchQuery, setHotelSearchQuery] = useState('');
  const [showHotelResults, setShowHotelResults] = useState(false);

  const [bookingSearchQuery, setBookingSearchQuery] = useState('');
  const [showBookingResults, setShowBookingResults] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');
  const [actionLoading, setActionLoading] = useState<ActionLoading>(null);
  const [hasLoadedFromDb, setHasLoadedFromDb] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('');
  const itemsPerPage = 500;

  const cleanText = (value: string | null | undefined) => {
    return value ? value.trim() : '';
  };

  const formatDate = (value: string | null | undefined) => {
    if (!value) {
      return '';
    }

    return value.substring(0, 10);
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
        return 'This room could not be saved because a database rule blocks it. Please check the room details and try again.';
      }

      if (
        lowerMessage.includes('foreign key') ||
        lowerMessage.includes('referenced') ||
        lowerMessage.includes('still referenced') ||
        lowerMessage.includes('violates')
      ) {
        return 'This room is connected to another record. Please update the connected records first, then try again.';
      }

      if (
        lowerMessage.includes('price') ||
        lowerMessage.includes('capacity') ||
        lowerMessage.includes('beds') ||
        lowerMessage.includes('check constraint')
      ) {
        return 'Room price, capacity and beds must be valid positive numbers.';
      }

      if (
        lowerMessage.includes('trigger') ||
        lowerMessage.includes('exception') ||
        lowerMessage.includes('raise')
      ) {
        return 'The action cannot be completed because it does not match the room allocation rules. Please check hotel, booking and availability.';
      }

      return 'The action could not be completed. Please check the room details and try again.';
    } catch {
      return 'The action could not be completed. Please try again.';
    }
  };

  const mapDbHotelToFrontend = (hotel: DbHotel): Hotel => {
    return {
      id: String(hotel.hotel_id),
      name: cleanText(hotel.hotel_name),
      hotelName: cleanText(hotel.hotel_name),
      rating:
        hotel.rating === null || hotel.rating === undefined
          ? undefined
          : Number(hotel.rating),
      pricePerNight:
        hotel.price_per_night === null || hotel.price_per_night === undefined
          ? undefined
          : Number(hotel.price_per_night),
      destinationId:
        hotel.destination_id === null || hotel.destination_id === undefined
          ? ''
          : String(hotel.destination_id),
      basePricePerNight:
        hotel.base_price_per_night === null || hotel.base_price_per_night === undefined
          ? undefined
          : Number(hotel.base_price_per_night),
      location: cleanText(hotel.location),
      address: cleanText(hotel.address),
      description: cleanText(hotel.description),
      averageRating:
        hotel.average_rating === null || hotel.average_rating === undefined
          ? undefined
          : Number(hotel.average_rating),
      reviewCount:
        hotel.review_count === null || hotel.review_count === undefined
          ? undefined
          : Number(hotel.review_count)
    } as Hotel;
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

  const mapDbPackageToFrontend = (pkg: DbPackage): VacationPackage => {
    const packageName = cleanText(pkg.package_name);

    return {
      id: String(pkg.package_id),
      name: packageName,
      packageName,
      startDate: formatDate(pkg.start_date),
      endDate: formatDate(pkg.end_date),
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
      status: booking.status || '',
      travelers:
        booking.travelers_count === null || booking.travelers_count === undefined
          ? undefined
          : Number(booking.travelers_count),
      entryDate: formatDate(booking.entry_date),
      endDate: formatDate(booking.end_date),
      paymentReference:
        booking.payment_id === null || booking.payment_id === undefined
          ? ''
          : String(booking.payment_id),
      notes: cleanText(booking.notes)
    } as Booking;
  };

  const normalizeRoomAvailability = (status: string | null | undefined) => {
    const value = cleanText(status).toLowerCase();

    if (
      value === 'available' ||
      value === 'vacant' ||
      value === 'ready' ||
      value === 'true'
    ) {
      return true;
    }

    return false;
  };

  const mapDbRoomToFrontend = (room: DbRoom): Room => {
    return {
      id: String(room.room_id),
      hotelId:
        room.hotel_id === null || room.hotel_id === undefined
          ? ''
          : String(room.hotel_id),
      roomType: cleanText(room.room_type),
      pricePerNight:
        room.price_per_night === null || room.price_per_night === undefined
          ? undefined
          : Number(room.price_per_night),
      isAvailable: normalizeRoomAvailability(room.availability_status),
      capacity:
        room.capacity === null || room.capacity === undefined
          ? undefined
          : Number(room.capacity),
      beds:
        room.beds === null || room.beds === undefined
          ? undefined
          : Number(room.beds),
      bookingId:
        room.booking_id === null || room.booking_id === undefined
          ? ''
          : String(room.booking_id)
    } as Room;
  };

  const hotelOptions = dbHotels.length > 0 ? dbHotels : hotels;
  const bookingOptions = dbBookings.length > 0 ? dbBookings : bookings;
  const visibleRooms = hasLoadedFromDb ? rooms : [];

  const hotelMap = useMemo(() => {
    const map = new Map<string, Hotel>();
    hotelOptions.forEach(hotel => map.set(String(hotel.id), hotel));
    return map;
  }, [hotelOptions]);

  const bookingMap = useMemo(() => {
    const map = new Map<string, Booking>();
    bookingOptions.forEach(booking => map.set(String(booking.id), booking));
    return map;
  }, [bookingOptions]);

  const getAvailabilityStatus = (room: Partial<Room>) => {
    const linkedBooking = room.bookingId ? bookingMap.get(String(room.bookingId)) : undefined;

    if (cleanText(linkedBooking?.status).toLowerCase() === 'cancelled') {
      return 'Available';
    }

    return room.isAvailable ? 'Available' : 'Occupied';
  };

  const customerMap = useMemo(() => {
    const map = new Map<string, Customer>();
    dbCustomers.forEach(customer => map.set(String(customer.id), customer));
    return map;
  }, [dbCustomers]);

  const packageMap = useMemo(() => {
    const map = new Map<string, VacationPackage>();
    dbPackages.forEach(pkg => map.set(String(pkg.id), pkg));
    return map;
  }, [dbPackages]);

  const getHotelName = (hotelId: string | undefined | null) => {
    if (!hotelId) {
      return 'Not selected';
    }

    const hotel = hotelMap.get(String(hotelId));

    if (!hotel) {
      return 'Unknown hotel';
    }

    return (hotel as any).hotelName || (hotel as any).name || 'Unnamed hotel';
  };

  const getBookingDetails = (bookingId: string | undefined | null) => {
    if (!bookingId) {
      return {
        bookingLabel: 'No booking assigned',
        customerName: 'Not assigned',
        packageName: 'Not assigned'
      };
    }

    const booking = bookingMap.get(String(bookingId));

    if (!booking) {
      return {
        bookingLabel: `Booking ${bookingId}`,
        customerName: 'Unknown customer',
        packageName: 'Unknown package'
      };
    }

    const customer = customerMap.get(String(booking.customerId));
    const pkg = packageMap.get(String(booking.packageId));

    const customerName = customer
      ? `${customer.firstName || ''} ${customer.lastName || ''}`.trim()
      : 'Unknown customer';

    const packageName = pkg
      ? pkg.packageName || pkg.name || 'Unknown package'
      : 'Unknown package';

    return {
      bookingLabel: `Booking ${booking.id}`,
      customerName: customerName || 'Unnamed customer',
      packageName
    };
  };

  const selectedHotelName = getHotelName(formData.hotelId);
  const selectedBookingDetails = getBookingDetails(formData.bookingId);

  const hotelSearchResults = useMemo(() => {
    const search = hotelSearchQuery.toLowerCase().trim();

    if (!search) {
      return hotelOptions.slice(0, 50);
    }

    return hotelOptions
      .filter(hotel => {
        const hotelName = (hotel as any).hotelName || (hotel as any).name || '';
        const location = (hotel as any).location || '';
        const address = (hotel as any).address || '';

        return [hotel.id, hotelName, location, address]
          .join(' ')
          .toLowerCase()
          .includes(search);
      })
      .slice(0, 50);
  }, [hotelOptions, hotelSearchQuery]);

  const bookingSearchResults = useMemo(() => {
    const search = bookingSearchQuery.toLowerCase().trim();

    return bookingOptions
      .filter(booking => {
        if (cleanText(booking.status).toLowerCase() === 'cancelled') {
          return false;
        }

        if (!search) {
          return true;
        }

        const details = getBookingDetails(booking.id);

        return [
          booking.id,
          details.bookingLabel,
          booking.bookingDate,
          booking.entryDate,
          booking.endDate,
          details.customerName,
          details.packageName,
          booking.totalPrice,
          booking.status
        ]
          .join(' ')
          .toLowerCase()
          .includes(search);
      })
      .slice(0, 50);
  }, [bookingOptions, bookingSearchQuery, bookingMap, customerMap, packageMap, selectedId, formData.bookingId]);

  const clearForm = () => {
    setFormData(emptyForm);
    setSelectedId(null);
    setHotelSearchQuery('');
    setBookingSearchQuery('');
    setShowHotelResults(false);
    setShowBookingResults(false);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setFilterStatus('All');
    setCurrentPage(1);
    setPageInput('');
    showToast('Filters cleared.', 'info');
  };

  const buildRoomBody = () => {
    return {
      hotelId: formData.hotelId || null,
      roomType: cleanText(formData.roomType) || null,
      pricePerNight: formData.pricePerNight ?? null,
      capacity: formData.capacity ?? null,
      beds: formData.beds ?? null,
      availabilityStatus: formData.isAvailable ? 'Available' : 'Occupied',
      bookingId: formData.bookingId || null
    };
  };

  const validateForm = () => {
    if (!formData.hotelId) {
      showToast('Associated hotel is required.', 'error');
      return false;
    }

    if (!cleanText(formData.roomType)) {
      showToast('Room type is required.', 'error');
      return false;
    }

    if (formData.pricePerNight === undefined || Number(formData.pricePerNight) <= 0) {
      showToast('Nightly rate must be greater than 0.', 'error');
      return false;
    }

    if (formData.capacity === undefined || Number(formData.capacity) <= 0) {
      showToast('Capacity must be greater than 0.', 'error');
      return false;
    }

    if (formData.beds === undefined || Number(formData.beds) <= 0) {
      showToast('Beds count must be greater than 0.', 'error');
      return false;
    }

    if (formData.isAvailable === undefined) {
      showToast('Please choose if the room is available or occupied.', 'error');
      return false;
    }

    if (formData.isAvailable && formData.bookingId) {
      showToast('A room linked to a booking is occupied. Clear the booking first if the room is free.', 'error');
      return false;
    }

    if (!formData.isAvailable && !formData.bookingId) {
      showToast('Choose a booking for an occupied room, or turn on Available to leave the room free.', 'error');
      return false;
    }

    if (formData.bookingId && !bookingMap.get(String(formData.bookingId))) {
      showToast('Please choose an existing booking.', 'error');
      return false;
    }

    const selectedBooking = formData.bookingId ? bookingMap.get(String(formData.bookingId)) : undefined;

    if (cleanText(selectedBooking?.status).toLowerCase() === 'cancelled') {
      showToast('Cancelled bookings cannot be assigned to rooms.', 'error');
      return false;
    }

    return true;
  };

  const selectHotel = (hotel: Hotel) => {
    const hotelName = (hotel as any).hotelName || (hotel as any).name || 'Unnamed hotel';

    setFormData(prev => ({
      ...prev,
      hotelId: String(hotel.id)
    }));

    setHotelSearchQuery(hotelName);
    setShowHotelResults(false);
  };

  const selectBooking = (booking: Booking) => {
    const details = getBookingDetails(booking.id);

    setFormData(prev => ({
      ...prev,
      bookingId: String(booking.id),
      isAvailable: false
    }));

    setBookingSearchQuery(`${details.bookingLabel} - ${details.customerName} - ${details.packageName}`);
    setShowBookingResults(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;

      setFormData(prev => ({
        ...prev,
        isAvailable: checked,
        bookingId: checked ? '' : prev.bookingId
      }));

      if (checked) {
        setBookingSearchQuery('');
        setShowBookingResults(false);
      }

      return;
    }

    if (name === 'pricePerNight' || name === 'capacity' || name === 'beds') {
      if (value === '') {
        setFormData(prev => ({
          ...prev,
          [name]: undefined
        }));
        return;
      }

      let numberValue = Number(value);

      if (Number.isNaN(numberValue)) {
        numberValue = 0;
      }

      if (numberValue < 0) {
        numberValue = 0;
      }

      setFormData(prev => ({
        ...prev,
        [name]: numberValue
      }));

      return;
    }

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const loadHotelsFromDatabase = async () => {
    try {
      const response = await fetchWithTimeout('http://localhost:5000/api/hotels');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbHotel[] = await response.json();
      setDbHotels(data.map(mapDbHotelToFrontend));
    } catch (error) {
      console.error('Error loading hotels for rooms:', error);
    }
  };

  const loadBookingsFromDatabase = async () => {
    try {
      const response = await fetchWithTimeout('http://localhost:5000/api/bookings');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbBooking[] = await response.json();
      setDbBookings(data.map(mapDbBookingToFrontend));
    } catch (error) {
      console.error('Error loading bookings for rooms:', error);
    }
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
      console.error('Error loading customers for rooms:', error);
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
      console.error('Error loading packages for rooms:', error);
    }
  };

  const releaseRoomsWithCancelledBookings = async (roomsData: DbRoom[]) => {
    try {
      const response = await fetchWithTimeout('http://localhost:5000/api/bookings');

      if (!response.ok) {
        return roomsData;
      }

      const bookingsData: DbBooking[] = await response.json();
      const cancelledBookingIds = new Set(
        bookingsData
          .filter(booking => cleanText(booking.status).toLowerCase() === 'cancelled')
          .map(booking => String(booking.booking_id))
      );

      const roomsToRelease = roomsData.filter(room =>
        room.booking_id !== null &&
        room.booking_id !== undefined &&
        cancelledBookingIds.has(String(room.booking_id))
      );

      if (roomsToRelease.length === 0) {
        return roomsData;
      }

      const updatedRooms = await Promise.all(
        roomsToRelease.map(async room => {
          const updateResponse = await fetchWithTimeout(`http://localhost:5000/api/rooms/${room.room_id}`, {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              hotelId: room.hotel_id || null,
              roomType: cleanText(room.room_type) || null,
              pricePerNight: room.price_per_night === null || room.price_per_night === undefined ? null : Number(room.price_per_night),
              capacity: room.capacity === null || room.capacity === undefined ? null : Number(room.capacity),
              beds: room.beds === null || room.beds === undefined ? null : Number(room.beds),
              availabilityStatus: 'Available',
              bookingId: null
            })
          });

          if (!updateResponse.ok) {
            return room;
          }

          return await updateResponse.json() as DbRoom;
        })
      );

      const updatedRoomsMap = new Map(updatedRooms.map(room => [String(room.room_id), room]));

      return roomsData.map(room => updatedRoomsMap.get(String(room.room_id)) || room);
    } catch (error) {
      console.error('Error releasing rooms with cancelled bookings:', error);
      return roomsData;
    }
  };

  const loadRoomsFromDatabase = async (showSuccessMessage = false) => {
    try {
      setActionLoading('refresh');

      const response = await fetchWithTimeout('http://localhost:5000/api/rooms');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbRoom[] = await response.json();
      const normalizedRooms = await releaseRoomsWithCancelledBookings(data);
      const mappedRooms = normalizedRooms.map(mapDbRoomToFrontend);

      setRooms(mappedRooms);
      setHasLoadedFromDb(true);
      clearForm();

      if (showSuccessMessage) {
        showToast('Rooms refreshed from database.', 'success');
      }
    } catch (error) {
      console.error('Error loading rooms:', error);
      setHasLoadedFromDb(true);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The request is taking too long. Please make sure the database is running and try again.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Failed to load rooms from database.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  useEffect(() => {
    loadHotelsFromDatabase();
    loadBookingsFromDatabase();
    loadCustomersFromDatabase();
    loadPackagesFromDatabase();
    loadRoomsFromDatabase(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAdd = async () => {
    if (selectedId) {
      showToast('You are editing an existing room. Click Add New Room before adding a new one.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setActionLoading('add');

      const response = await fetchWithTimeout('http://localhost:5000/api/rooms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildRoomBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const savedRoom: DbRoom = await response.json();
      const newRoom = mapDbRoomToFrontend(savedRoom);

      setRooms(prev => [newRoom, ...prev]);
      clearForm();

      showToast(`Room ${newRoom.id} added successfully.`, 'success');
    } catch (error) {
      console.error('Error adding room:', error);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The action is taking too long. Please try again in a moment.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Room was not added. Please check the details and try again.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleLoadSelected = (room: Room) => {
    if (selectedId === room.id) {
      clearForm();
      showToast('Selection cleared.', 'info');
      return;
    }

    const hotelName = getHotelName(room.hotelId);
    const bookingDetails = getBookingDetails(room.bookingId);

    setSelectedId(room.id);

    const linkedBooking = room.bookingId ? bookingMap.get(String(room.bookingId)) : undefined;
    const bookingWasCancelled = cleanText(linkedBooking?.status).toLowerCase() === 'cancelled';

    setFormData({
      hotelId: room.hotelId || '',
      roomType: room.roomType || '',
      pricePerNight:
        room.pricePerNight === null || room.pricePerNight === undefined
          ? undefined
          : Number(room.pricePerNight),
      isAvailable: bookingWasCancelled ? true : Boolean(room.isAvailable),
      capacity:
        room.capacity === null || room.capacity === undefined
          ? undefined
          : Number(room.capacity),
      beds:
        room.beds === null || room.beds === undefined
          ? undefined
          : Number(room.beds),
      bookingId: bookingWasCancelled ? '' : room.bookingId || ''
    });

    setHotelSearchQuery(hotelName === 'Not selected' ? '' : hotelName);
    setBookingSearchQuery(
      room.bookingId && !bookingWasCancelled
        ? `${bookingDetails.bookingLabel} - ${bookingDetails.customerName} - ${bookingDetails.packageName}`
        : ''
    );

    setShowHotelResults(false);
    setShowBookingResults(false);

    showToast(`Room ${room.id} loaded for editing.`, 'info');
  };

  const handleUpdate = async () => {
    if (!selectedId) {
      showToast('Choose a room from the table first.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setActionLoading('update');

      const response = await fetchWithTimeout(`http://localhost:5000/api/rooms/${selectedId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildRoomBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const updatedDbRoom: DbRoom = await response.json();
      const updatedRoom = mapDbRoomToFrontend(updatedDbRoom);

      setRooms(prev =>
        prev.map(room =>
          String(room.id) === String(selectedId) ? updatedRoom : room
        )
      );

      setSelectedId(updatedRoom.id);

      setFormData({
        hotelId: updatedRoom.hotelId || '',
        roomType: updatedRoom.roomType || '',
        pricePerNight:
          updatedRoom.pricePerNight === null || updatedRoom.pricePerNight === undefined
            ? undefined
            : Number(updatedRoom.pricePerNight),
        isAvailable: Boolean(updatedRoom.isAvailable),
        capacity:
          updatedRoom.capacity === null || updatedRoom.capacity === undefined
            ? undefined
            : Number(updatedRoom.capacity),
        beds:
          updatedRoom.beds === null || updatedRoom.beds === undefined
            ? undefined
            : Number(updatedRoom.beds),
        bookingId: updatedRoom.bookingId || ''
      });

      setHotelSearchQuery(getHotelName(updatedRoom.hotelId));
      const bookingDetails = getBookingDetails(updatedRoom.bookingId);
      setBookingSearchQuery(
        updatedRoom.bookingId
          ? `${bookingDetails.bookingLabel} - ${bookingDetails.customerName} - ${bookingDetails.packageName}`
          : ''
      );

      showToast(`Room ${updatedRoom.id} updated successfully.`, 'success');
    } catch (error) {
      console.error('Error updating room:', error);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The update is taking too long. Please try again in a moment.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Room was not updated. Please check the details and try again.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async () => {
    if (!selectedId) {
      showToast('Choose a room from the table before deleting.', 'info');
      return;
    }

    const selectedRoom = rooms.find(room => String(room.id) === String(selectedId));

    if (!selectedRoom) {
      showToast('Selected room was not found.', 'error');
      return;
    }

    if (selectedRoom.bookingId) {
      const linkedBooking = bookingMap.get(String(selectedRoom.bookingId));
      const bookingText = linkedBooking
        ? `Booking ${linkedBooking.id}`
        : `Booking ${selectedRoom.bookingId}`;

      showToast(
        `Cannot delete this room because it is connected to ${bookingText}. Cancel or update the booking first, then try again.`,
        'error'
      );
      return;
    }

    try {
      setActionLoading('delete');

      const response = await fetchWithTimeout(`http://localhost:5000/api/rooms/${selectedId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      setRooms(prev => prev.filter(room => String(room.id) !== String(selectedId)));
      clearForm();

      showToast(`Room ${selectedId} deleted successfully.`, 'success');
    } catch (error) {
      console.error('Error deleting room:', error);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The delete action is taking too long. Please try again in a moment.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Room was not deleted. Please check connected records and try again.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };


  const filteredRooms = useMemo(() => {
    const search = searchQuery.toLowerCase().trim();

    return visibleRooms.filter(room => {
      const hotelName = getHotelName(room.hotelId);
      const bookingDetails = getBookingDetails(room.bookingId);
      const status = getAvailabilityStatus(room);

      const searchText = [
        room.id,
        room.roomType,
        hotelName,
        bookingDetails.bookingLabel,
        bookingDetails.customerName,
        bookingDetails.packageName,
        room.pricePerNight,
        room.capacity,
        room.beds,
        status
      ]
        .join(' ')
        .toLowerCase();

      const matchesSearch = searchText.includes(search);

      const matchesStatus =
        filterStatus === 'All' ||
        status === filterStatus;

      return matchesSearch && matchesStatus;
    });
  }, [
    visibleRooms,
    searchQuery,
    filterStatus,
    hotelMap,
    bookingMap,
    customerMap,
    packageMap
  ]);

  const availableCount = visibleRooms.filter(room => getAvailabilityStatus(room) === 'Available').length;
  const occupiedCount = visibleRooms.filter(room => getAvailabilityStatus(room) === 'Occupied').length;
  const hotelsWithRoomsCount = new Set(
    visibleRooms
      .map(room => String(room.hotelId || ''))
      .filter(hotelId => hotelId.trim() !== '')
  ).size;
  const averageNightlyRate = visibleRooms.length === 0
    ? 0
    : visibleRooms.reduce((sum, room) => sum + Number(room.pricePerNight || 0), 0) / visibleRooms.length;

  const totalPages = Math.ceil(filteredRooms.length / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const indexOfLastRoom = safeCurrentPage * itemsPerPage;
  const indexOfFirstRoom = indexOfLastRoom - itemsPerPage;
  const currentRooms = filteredRooms.slice(indexOfFirstRoom, indexOfLastRoom);

  const displayText = (value: string | number | undefined | null) => {
    if (value === null || value === undefined || value === '') {
      return 'Not filled';
    }

    return String(value);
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

  const goToPage = () => {
    const wantedPage = Number(pageInput);

    if (!wantedPage || wantedPage < 1 || wantedPage > totalPages) {
      showToast(`Page must be between 1 and ${totalPages}.`, 'error');
      return;
    }

    setCurrentPage(wantedPage);
  };

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className={`fixed top-4 right-4 z-50 text-white text-xs font-semibold py-3 px-5 rounded-xl border border-gray-800 shadow-2xl ${getToastClass()}`}>
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900 tracking-tight">
            Rooms Inventory
          </h1>
          <p className="text-gray-500 text-xs mt-1">
            Configure real room records, hotel allocation, nightly rates and booking assignment.
          </p>
        </div>

        <div className="relative w-64 mr-2">
          <span className="absolute inset-y-0 left-2.5 flex items-center text-gray-400">
            <Search className="w-3.5 h-3.5" />
          </span>

          <input
            type="search"
            name="room-search-box"
            id="room-search-box"
            placeholder="Search rooms, hotels or bookings..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
              setPageInput('');
            }}
            autoComplete="new-password"
            className="pl-8 pr-3 py-1.5 w-full bg-white border border-gray-200 rounded-xl text-xs font-medium focus:ring-1 focus:ring-blue-500 outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Total Rooms
          </span>
          <span className="text-2xl font-display font-bold text-slate-900 mt-1 block">
            {visibleRooms.length}
          </span>
          <span className="text-[10px] text-slate-500 font-semibold mt-1 block">
            All room records loaded
          </span>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Available Rooms
          </span>
          <span className="text-2xl font-display font-bold text-emerald-700 mt-1 block">
            {availableCount}
          </span>
          <span className="text-[10px] text-slate-500 font-semibold mt-1 block">
            Ready for new assignments
          </span>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Occupied Rooms
          </span>
          <span className="text-2xl font-display font-bold text-red-600 mt-1 block">
            {occupiedCount}
          </span>
          <span className="text-[10px] text-slate-500 font-semibold mt-1 block">
            Linked to active bookings
          </span>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
            Hotels With Rooms
          </span>
          <span className="text-2xl font-display font-bold text-slate-900 mt-1 block">
            {hotelsWithRoomsCount}
          </span>
          <span className="text-[10px] text-slate-500 font-semibold mt-1 block">
            Avg rate: ${averageNightlyRate.toFixed(2)}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-6 lg:col-span-4 space-y-4">
          <div className="pb-2 border-b border-gray-50 flex justify-between items-center">
            <span className="font-semibold text-sm text-gray-800 flex items-center space-x-1.5">
              <Bed className="w-4.5 h-4.5 text-blue-600" />
              <span>Configure Room</span>
            </span>

            <button onClick={clearForm} className="text-[10px] text-blue-600 hover:underline font-bold uppercase cursor-pointer">
              Add New Room
            </button>
          </div>

          {!selectedId && (
            <div className="text-[11px] bg-slate-50 border border-slate-100 text-slate-500 rounded-lg px-3 py-2 font-semibold">
              New room mode. Choose a hotel, fill room details and set availability.
            </div>
          )}

          {selectedId && (
            <div className="text-[11px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
              Update mode. Click the same row again or Add New Room to cancel selection.
            </div>
          )}

          <div className="relative">
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Associated Hotel
            </label>

            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-400" />

              <input
                type="search"
                value={hotelSearchQuery}
                onChange={(e) => {
                  setHotelSearchQuery(e.target.value);
                  setShowHotelResults(true);
                  setFormData(prev => ({
                    ...prev,
                    hotelId: ''
                  }));
                }}
                onFocus={() => setShowHotelResults(true)}
                placeholder="Search hotel..."
                autoComplete="new-password"
                className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 bg-white focus:border-blue-500 outline-none"
              />
            </div>

            {showHotelResults && (
              <div className="absolute z-40 mt-1 w-full max-h-64 overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-xl">
                {hotelSearchResults.length > 0 ? (
                  hotelSearchResults.map(hotel => {
                    const hotelName = (hotel as any).hotelName || (hotel as any).name || 'Unnamed hotel';
                    const location = (hotel as any).location || '';

                    return (
                      <button
                        key={hotel.id}
                        type="button"
                        onClick={() => selectHotel(hotel)}
                        className="w-full text-left px-3 py-2 hover:bg-blue-50 border-b border-gray-50 last:border-b-0"
                      >
                        <div className="text-xs font-bold text-gray-900">
                          {hotelName}
                        </div>
                        <div className="text-[10px] text-gray-500 mt-0.5">
                          {location || 'No location filled'}
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="px-3 py-3 text-xs text-gray-400">
                    No matching hotels found.
                  </div>
                )}
              </div>
            )}

            {formData.hotelId && (
              <div className="mt-2 text-[10px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
                Selected hotel: {selectedHotelName}
              </div>
            )}
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Room Classification Type
            </label>

            <input
              type="text"
              name="roomType"
              value={formData.roomType || ''}
              onChange={handleInputChange}
              placeholder="Example: Deluxe Suite"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium text-gray-700 bg-white focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Nightly Rate ($)
            </label>

            <input
              type="number"
              name="pricePerNight"
              value={formData.pricePerNight ?? ''}
              onChange={handleInputChange}
              placeholder="Enter nightly rate"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Capacity (Pax)
              </label>

              <input
                type="number"
                name="capacity"
                value={formData.capacity ?? ''}
                onChange={handleInputChange}
                min="1"
                placeholder="Capacity"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none bg-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Beds Count
              </label>

              <input
                type="number"
                name="beds"
                value={formData.beds ?? ''}
                onChange={handleInputChange}
                min="1"
                placeholder="Beds"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none bg-white"
              />
            </div>
          </div>

          <div className="flex items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-100">
            <div>
              <span className="block text-xs font-bold text-gray-800">
                Is Available?
              </span>
              <span className="text-[10px] text-gray-500">
                Turn on for a free room. Choose a booking to mark it occupied.
              </span>
            </div>

            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                name="isAvailable"
                checked={!!formData.isAvailable}
                onChange={handleInputChange}
                className="sr-only peer"
              />

              <div className="w-9 h-5 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div className="relative">
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Assigned Booking
              </label>

              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-400" />

                <input
                  type="search"
                  value={bookingSearchQuery}
                  onChange={(e) => {
                    const nextValue = e.target.value;
                    setBookingSearchQuery(nextValue);
                    setShowBookingResults(true);
                    setFormData(prev => ({
                      ...prev,
                      bookingId: '',
                      isAvailable: nextValue.trim() === '' ? true : false
                    }));
                  }}
                  onFocus={() => setShowBookingResults(true)}
                  placeholder="Search booking, customer or package..."
                  autoComplete="new-password"
                  className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 bg-white focus:border-blue-500 outline-none"
                />
              </div>

              {showBookingResults && (
                <div className="absolute z-40 mt-1 w-full max-h-64 overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-xl">
                  {bookingSearchResults.length > 0 ? (
                    bookingSearchResults.map(booking => {
                      const details = getBookingDetails(booking.id);

                      return (
                        <button
                          key={booking.id}
                          type="button"
                          onClick={() => selectBooking(booking)}
                          className="w-full text-left px-3 py-2 hover:bg-blue-50 border-b border-gray-50 last:border-b-0"
                        >
                          <div className="text-xs font-bold text-gray-900">
                            {details.bookingLabel} - {details.customerName}
                          </div>
                          <div className="text-[10px] text-gray-500 mt-0.5">
                            {details.packageName}
                          </div>
                        </button>
                      );
                    })
                  ) : (
                    <div className="px-3 py-3 text-xs text-gray-400">
                      No matching bookings found.
                    </div>
                  )}
                </div>
              )}

              <p className="text-[10px] text-slate-400 font-semibold mt-1">
                Search active bookings only. Choosing a booking will mark the room as occupied. Clearing it will make the room available.
              </p>

              {formData.bookingId && (
                <div className="mt-2 text-[10px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold flex items-center justify-between gap-2">
                  <span className="truncate">Selected: {selectedBookingDetails.bookingLabel} - {selectedBookingDetails.customerName} - {selectedBookingDetails.packageName}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setFormData(prev => ({
                        ...prev,
                        bookingId: '',
                        isAvailable: true
                      }));
                      setBookingSearchQuery('');
                      setShowBookingResults(false);
                    }}
                    className="text-[10px] font-bold text-blue-700 hover:underline shrink-0"
                  >
                    Clear Booking
                  </button>
                </div>
              )}
            </div>

          <div className="space-y-2 pt-2 border-t border-gray-50">
            <button
              onClick={handleAdd}
              disabled={actionLoading !== null || Boolean(selectedId)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2.5 text-xs font-bold flex items-center justify-center space-x-2 shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{actionLoading === 'add' ? 'Adding...' : 'Add Room'}</span>
            </button>

            <button
              disabled={!selectedId || actionLoading !== null}
              onClick={handleUpdate}
              className={`w-full rounded-lg py-2 text-xs font-bold border transition cursor-pointer ${
                selectedId
                  ? 'bg-gray-800 hover:bg-gray-950 text-white border-gray-800'
                  : 'bg-gray-50 border-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >
              {actionLoading === 'update' ? 'Updating...' : 'Update Room'}
            </button>

          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col">
              <span className="font-semibold text-xs text-gray-700">
                Property Allocations ({filteredRooms.length})
              </span>
              <span className="text-[10px] text-gray-400 mt-1">
                Available: {availableCount} | Occupied: {occupiedCount}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={filterStatus}
                onChange={(e) => {
                  setFilterStatus(e.target.value as 'All' | RoomStatus);
                  setCurrentPage(1);
                  setPageInput('');
                }}
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-semibold bg-white text-gray-600 outline-none cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="Available">Available</option>
                <option value="Occupied">Occupied</option>
              </select>

              <button
                onClick={clearFilters}
                className="px-3 py-1.5 border border-blue-200 rounded-lg text-xs font-semibold bg-white text-blue-700 hover:bg-blue-50"
              >
                Clear Filters
              </button>

              <button
                disabled={!selectedId || actionLoading !== null}
                onClick={handleDelete}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center space-x-1 border cursor-pointer transition ${
                  selectedId
                    ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                    : 'bg-gray-50 text-gray-400 border-gray-100 cursor-not-allowed'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{actionLoading === 'delete' ? 'Deleting...' : 'Delete Selected'}</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
            <div className="overflow-x-auto max-h-[620px] overflow-y-auto">
              <table className="w-full text-left text-xs min-w-[1050px]">
                <thead className="bg-gray-50 text-gray-400 uppercase text-[10px] tracking-wider font-bold sticky top-0 z-10">
                  <tr>
                    <th className="px-5 py-3 w-10"></th>
                    <th className="px-5 py-3">Room</th>
                    <th className="px-5 py-3">Associated Hotel</th>
                    <th className="px-5 py-3">Classification Type</th>
                    <th className="px-5 py-3">Linked Booking</th>
                    <th className="px-5 py-3">Nightly Rate</th>
                    <th className="px-5 py-3 text-right">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                  {!hasLoadedFromDb && (
                    <tr>
                      <td colSpan={7} className="text-center py-10 text-gray-400">
                        Loading rooms from database...
                      </td>
                    </tr>
                  )}

                  {hasLoadedFromDb && currentRooms.map(room => {
                    const isSelected = selectedId === room.id;
                    const bookingDetails = getBookingDetails(room.bookingId);

                    return (
                      <tr
                        key={room.id}
                        onClick={() => handleLoadSelected(room)}
                        className={`hover:bg-blue-50/50 cursor-pointer transition ${
                          isSelected ? 'bg-blue-50/60 font-semibold' : ''
                        }`}
                      >
                        <td
                          className="px-5 py-4 text-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLoadSelected(room);
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleLoadSelected(room)}
                            className="rounded text-blue-600 focus:ring-blue-400 w-3.5 h-3.5"
                          />
                        </td>

                        <td className="px-5 py-4 font-mono font-bold text-gray-900">
                          {highlightSearch(room.id)}
                        </td>

                        <td className="px-5 py-4 font-semibold text-blue-600">
                          {highlightSearch(getHotelName(room.hotelId))}
                        </td>

                        <td className="px-5 py-4 text-gray-800">
                          <div>{highlightSearch(room.roomType || 'Not filled')}</div>
                          <div className="text-[10px] text-gray-400 mt-1 font-normal">
                            Capacity: {highlightSearch(room.capacity ?? 'Not filled')} Pax | Beds: {highlightSearch(room.beds ?? 'Not filled')}
                          </div>
                        </td>

                        <td className="px-5 py-4">
                          {room.bookingId ? (
                            <div>
                              <div className="font-bold text-indigo-600">
                                {highlightSearch(bookingDetails.bookingLabel)}
                              </div>
                              <div className="text-[10px] text-gray-400 mt-0.5">
                                {highlightSearch(bookingDetails.customerName)} | {highlightSearch(bookingDetails.packageName)}
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-400">No booking</span>
                          )}
                        </td>

                        <td className="px-5 py-4 font-bold text-gray-900">
                          {room.pricePerNight === undefined || room.pricePerNight === null
                            ? highlightSearch('Not filled')
                            : highlightSearch(`$${Number(room.pricePerNight).toFixed(2)}`)}
                        </td>

                        <td className="px-5 py-4 text-right">
                          <span className={`inline-flex items-center px-2 py-0.5 text-[9px] font-extrabold uppercase rounded-md ${
                            getAvailabilityStatus(room) === 'Available'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                              : 'bg-red-50 text-red-600 border border-red-100'
                          }`}>
                            {getAvailabilityStatus(room)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}

                  {hasLoadedFromDb && currentRooms.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-10 text-gray-400">
                        No rooms found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-gray-50 flex flex-wrap items-center justify-between gap-3 text-[11px] text-gray-500 font-medium">
              <span>
                Showing {filteredRooms.length === 0 ? 0 : indexOfFirstRoom + 1} - {Math.min(indexOfLastRoom, filteredRooms.length)} of {filteredRooms.length} entries
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 border border-gray-200 rounded-md bg-gray-50">
                  500 rows per page
                </span>

                <button
                  disabled={safeCurrentPage === 1}
                  onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                  className="px-2.5 py-1 border border-gray-200 rounded-md bg-white hover:bg-gray-50 transition cursor-pointer disabled:opacity-40"
                >
                  Prev
                </button>

                <span className="px-3 py-1 border border-gray-200 rounded-md bg-gray-50">
                  Page {safeCurrentPage} / {totalPages}
                </span>

                <button
                  disabled={safeCurrentPage === totalPages}
                  onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
                  className="px-2.5 py-1 border border-gray-200 rounded-md bg-white hover:bg-gray-50 transition cursor-pointer disabled:opacity-40"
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
                  className="w-20 px-2 py-1 border border-gray-200 rounded-md outline-none text-xs"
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
      </div>
    </div>
  );
}
import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  RefreshCw,
  Calendar,
  Bed,
  Link2,
  Building
} from 'lucide-react';
import { ReservedRoom, Booking, Room, Customer, Hotel, VacationPackage } from '../types';

interface ReservedRoomsViewProps {
  reservedRooms: ReservedRoom[];
  setReservedRooms: React.Dispatch<React.SetStateAction<ReservedRoom[]>>;
  bookings: Booking[];
  rooms: Room[];
  customers: Customer[];
  hotels: Hotel[];
}

type DbReservedRoom = {
  booking_id: number | string | null;
  room_id: number | string | null;
  hotel_id: number | string | null;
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

type ActionLoading = null | 'refresh' | 'add' | 'update' | 'delete';

const MAX_SEARCH_RESULTS = 100;

export default function ReservedRoomsView({
  reservedRooms,
  setReservedRooms,
  bookings,
  rooms,
  customers,
  hotels
}: ReservedRoomsViewProps) {
  const emptyForm: Partial<ReservedRoom> = {
    bookingId: '',
    roomId: '',
    hotelId: ''
  } as Partial<ReservedRoom>;

  const [formData, setFormData] = useState<Partial<ReservedRoom>>(emptyForm);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [originalBookingId, setOriginalBookingId] = useState('');
  const [originalRoomId, setOriginalRoomId] = useState('');
  const [originalHotelId, setOriginalHotelId] = useState('');

  const [dbBookings, setDbBookings] = useState<Booking[]>([]);
  const [dbRooms, setDbRooms] = useState<Room[]>([]);
  const [dbCustomers, setDbCustomers] = useState<Customer[]>([]);
  const [dbHotels, setDbHotels] = useState<Hotel[]>([]);
  const [dbPackages, setDbPackages] = useState<VacationPackage[]>([]);

  const [bookingSearchQuery, setBookingSearchQuery] = useState('');
  const [roomSearchQuery, setRoomSearchQuery] = useState('');
  const [showBookingResults, setShowBookingResults] = useState(false);
  const [showRoomResults, setShowRoomResults] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');
  const [actionLoading, setActionLoading] = useState<ActionLoading>(null);
  const [hasLoadedFromDb, setHasLoadedFromDb] = useState(false);

  const cleanText = (value: string | null | undefined) => {
    return value ? value.trim() : '';
  };

  const formatDate = (value: string | null | undefined) => {
    if (!value) return '';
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
        return 'This booking is already linked to the selected room.';
      }

      if (
        lowerMessage.includes('foreign key') ||
        lowerMessage.includes('violates') ||
        lowerMessage.includes('referenced')
      ) {
        return 'Please choose an existing booking and an existing room.';
      }

      if (
        lowerMessage.includes('trigger') ||
        lowerMessage.includes('exception') ||
        lowerMessage.includes('raise')
      ) {
        return 'The action cannot be completed because it does not match the room reservation rules.';
      }

      return 'The action could not be completed. Please check the booking and room details and try again.';
    } catch {
      return 'The action could not be completed. Please try again.';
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

  const mapDbHotelToFrontend = (hotel: DbHotel): Hotel => {
    return {
      id: String(hotel.hotel_id),
      name: cleanText(hotel.hotel_name),
      hotelName: cleanText(hotel.hotel_name),
      rating: hotel.rating === null || hotel.rating === undefined ? undefined : Number(hotel.rating),
      pricePerNight: hotel.price_per_night === null || hotel.price_per_night === undefined ? undefined : Number(hotel.price_per_night),
      destinationId: hotel.destination_id === null || hotel.destination_id === undefined ? '' : String(hotel.destination_id),
      basePricePerNight: hotel.base_price_per_night === null || hotel.base_price_per_night === undefined ? undefined : Number(hotel.base_price_per_night),
      location: cleanText(hotel.location),
      address: cleanText(hotel.address),
      description: cleanText(hotel.description),
      averageRating: hotel.average_rating === null || hotel.average_rating === undefined ? undefined : Number(hotel.average_rating),
      reviewCount: hotel.review_count === null || hotel.review_count === undefined ? undefined : Number(hotel.review_count)
    } as Hotel;
  };

  const mapDbPackageToFrontend = (pkg: DbPackage): VacationPackage => {
    const packageName = cleanText(pkg.package_name);

    return {
      id: String(pkg.package_id),
      name: packageName,
      packageName,
      startDate: formatDate(pkg.start_date),
      endDate: formatDate(pkg.end_date),
      price: pkg.price_per_person === null || pkg.price_per_person === undefined ? undefined : Number(pkg.price_per_person),
      hotelId: pkg.hotel_id === null || pkg.hotel_id === undefined ? '' : String(pkg.hotel_id),
      flightId: pkg.flight_id === null || pkg.flight_id === undefined ? '' : String(pkg.flight_id),
      destinationId: pkg.destination_id === null || pkg.destination_id === undefined ? '' : String(pkg.destination_id),
      description: cleanText(pkg.description),
      status: Boolean(pkg.is_active) ? 'Active' : 'Inactive'
    } as VacationPackage;
  };

  const mapDbBookingToFrontend = (booking: DbBooking): Booking => {
    return {
      id: String(booking.booking_id),
      customerId: booking.customer_id === null || booking.customer_id === undefined ? '' : String(booking.customer_id),
      agentId: booking.agent_id === null || booking.agent_id === undefined ? '' : String(booking.agent_id),
      packageId: booking.package_id === null || booking.package_id === undefined ? '' : String(booking.package_id),
      bookingDate: formatDate(booking.booking_date),
      totalPrice: booking.total_price === null || booking.total_price === undefined ? undefined : Number(booking.total_price),
      status: booking.status || '',
      travelers: booking.travelers_count === null || booking.travelers_count === undefined ? undefined : Number(booking.travelers_count),
      entryDate: formatDate(booking.entry_date),
      endDate: formatDate(booking.end_date),
      paymentReference: booking.payment_id === null || booking.payment_id === undefined ? '' : String(booking.payment_id),
      notes: cleanText(booking.notes)
    } as Booking;
  };

  const mapDbRoomToFrontend = (room: DbRoom): Room => {
    const status = cleanText(room.availability_status).toLowerCase();

    return {
      id: String(room.room_id),
      hotelId: room.hotel_id === null || room.hotel_id === undefined ? '' : String(room.hotel_id),
      roomType: cleanText(room.room_type),
      pricePerNight: room.price_per_night === null || room.price_per_night === undefined ? undefined : Number(room.price_per_night),
      isAvailable: status === 'available' || status === 'vacant' || status === 'ready',
      capacity: room.capacity === null || room.capacity === undefined ? undefined : Number(room.capacity),
      beds: room.beds === null || room.beds === undefined ? undefined : Number(room.beds),
      bookingId: room.booking_id === null || room.booking_id === undefined ? '' : String(room.booking_id)
    } as Room;
  };

  const mapDbReservedRoomToFrontend = (item: DbReservedRoom): ReservedRoom => {
    const bookingId = item.booking_id === null || item.booking_id === undefined ? '' : String(item.booking_id);
    const roomId = item.room_id === null || item.room_id === undefined ? '' : String(item.room_id);
    const hotelId = item.hotel_id === null || item.hotel_id === undefined ? '' : String(item.hotel_id);

    return {
      id: `${bookingId}-${roomId}-${hotelId}`,
      bookingId,
      roomId,
      hotelId
    } as ReservedRoom;
  };

  const bookingOptions = dbBookings.length > 0 ? dbBookings : bookings;
  const roomOptions = dbRooms.length > 0 ? dbRooms : rooms;
  const customerOptions = dbCustomers.length > 0 ? dbCustomers : customers;
  const hotelOptions = dbHotels.length > 0 ? dbHotels : hotels;
  const packageOptions = dbPackages;
  const visibleReservedRooms = hasLoadedFromDb ? reservedRooms : [];

  const bookingMap = useMemo(() => {
    const map = new Map<string, Booking>();
    bookingOptions.forEach(booking => map.set(String(booking.id), booking));
    return map;
  }, [bookingOptions]);

  const roomMap = useMemo(() => {
    const map = new Map<string, Room>();
    roomOptions.forEach(room => map.set(String(room.id), room));
    return map;
  }, [roomOptions]);

  const customerMap = useMemo(() => {
    const map = new Map<string, Customer>();
    customerOptions.forEach(customer => map.set(String(customer.id), customer));
    return map;
  }, [customerOptions]);

  const hotelMap = useMemo(() => {
    const map = new Map<string, Hotel>();
    hotelOptions.forEach(hotel => map.set(String(hotel.id), hotel));
    return map;
  }, [hotelOptions]);

  const packageMap = useMemo(() => {
    const map = new Map<string, VacationPackage>();
    packageOptions.forEach(pkg => map.set(String(pkg.id), pkg));
    return map;
  }, [packageOptions]);

  const getHotelName = (hotelId: string | undefined | null) => {
    if (!hotelId) return 'Not selected';

    const hotel = hotelMap.get(String(hotelId));

    if (!hotel) return 'Unknown hotel';

    return (hotel as any).hotelName || (hotel as any).name || 'Unnamed hotel';
  };

  const getBookingLabel = (bookingId: string | undefined | null) => {
    if (!bookingId) {
      return {
        title: 'Not selected',
        subtitle: ''
      };
    }

    const booking = bookingMap.get(String(bookingId));

    if (!booking) {
      return {
        title: `Booking ${bookingId}`,
        subtitle: 'Unknown booking'
      };
    }

    const customer = customerMap.get(String(booking.customerId));
    const pkg = packageMap.get(String(booking.packageId));

    const customerName = customer
      ? `${customer.firstName || ''} ${customer.lastName || ''}`.trim()
      : 'Unknown customer';

    const packageName = pkg ? pkg.packageName || pkg.name || 'Unknown package' : 'Unknown package';

    return {
      title: `Booking ${booking.id} - ${customerName || 'Unnamed customer'}`,
      subtitle: `${packageName} | ${booking.entryDate || 'No entry date'} to ${booking.endDate || 'No end date'}`
    };
  };

  const getRoomLabel = (roomId: string | undefined | null) => {
    if (!roomId) {
      return {
        title: 'Not selected',
        subtitle: ''
      };
    }

    const room = roomMap.get(String(roomId));

    if (!room) {
      return {
        title: `Room ${roomId}`,
        subtitle: 'Unknown room'
      };
    }

    const hotelName = getHotelName(room.hotelId);

    return {
      title: `${room.roomType || 'Room'} at ${hotelName}`,
      subtitle: `Capacity: ${room.capacity ?? 'Not filled'} | Beds: ${room.beds ?? 'Not filled'} | ${room.pricePerNight === undefined ? 'No price' : `$${Number(room.pricePerNight).toFixed(2)} / night`}`
    };
  };

  const selectedRoom = formData.roomId ? roomMap.get(String(formData.roomId)) : undefined;
  const selectedHotelId = selectedRoom?.hotelId || (formData as any).hotelId || '';

  const bookingSearchResults = useMemo(() => {
    const search = bookingSearchQuery.toLowerCase().trim();

    const results = bookingOptions.filter(booking => {
      const label = getBookingLabel(booking.id);

      if (!search) return true;

      return [
        booking.id,
        booking.status,
        booking.bookingDate,
        booking.entryDate,
        booking.endDate,
        label.title,
        label.subtitle
      ]
        .join(' ')
        .toLowerCase()
        .includes(search);
    });

    return results.slice(0, MAX_SEARCH_RESULTS);
  }, [bookingOptions, bookingSearchQuery, bookingMap, customerMap, packageMap]);

  const roomSearchResults = useMemo(() => {
    const search = roomSearchQuery.toLowerCase().trim();

    const results = roomOptions.filter(room => {
      const label = getRoomLabel(room.id);

      if (!search) return true;

      return [
        room.id,
        room.roomType,
        room.capacity,
        room.beds,
        room.pricePerNight,
        getHotelName(room.hotelId),
        label.title,
        label.subtitle
      ]
        .join(' ')
        .toLowerCase()
        .includes(search);
    });

    return results.slice(0, MAX_SEARCH_RESULTS);
  }, [roomOptions, roomSearchQuery, roomMap, hotelMap]);

  const filteredReservedRooms = useMemo(() => {
    const search = searchQuery.toLowerCase().trim();

    return visibleReservedRooms.filter(item => {
      const bookingLabel = getBookingLabel(item.bookingId);
      const roomLabel = getRoomLabel(item.roomId);
      const hotelName = getHotelName((item as any).hotelId);

      const searchText = [
        bookingLabel.title,
        bookingLabel.subtitle,
        roomLabel.title,
        roomLabel.subtitle,
        hotelName
      ]
        .join(' ')
        .toLowerCase();

      return searchText.includes(search);
    });
  }, [visibleReservedRooms, searchQuery, bookingMap, roomMap, customerMap, hotelMap, packageMap]);

  const clearForm = () => {
    setFormData(emptyForm);
    setSelectedId(null);
    setOriginalBookingId('');
    setOriginalRoomId('');
    setOriginalHotelId('');
    setBookingSearchQuery('');
    setRoomSearchQuery('');
    setShowBookingResults(false);
    setShowRoomResults(false);
  };

  const buildReservedRoomBody = () => {
    const room = formData.roomId ? roomMap.get(String(formData.roomId)) : undefined;

    return {
      bookingId: formData.bookingId || null,
      roomId: formData.roomId || null,
      hotelId: room?.hotelId || null
    };
  };

  const linkExists = () => {
    const body = buildReservedRoomBody();

    return reservedRooms.some(item => {
      const sameBooking = String(item.bookingId) === String(body.bookingId);
      const sameRoom = String(item.roomId) === String(body.roomId);
      const sameHotel = String((item as any).hotelId) === String(body.hotelId);

      const sameOriginal =
        String(item.bookingId) === String(originalBookingId) &&
        String(item.roomId) === String(originalRoomId) &&
        String((item as any).hotelId) === String(originalHotelId);

      return sameBooking && sameRoom && sameHotel && !sameOriginal;
    });
  };

  const validateForm = () => {
    if (!formData.bookingId) {
      showToast('Please choose a booking.', 'error');
      return false;
    }

    if (!formData.roomId) {
      showToast('Please choose a room.', 'error');
      return false;
    }

    const booking = bookingMap.get(String(formData.bookingId));

    if (!booking) {
      showToast('Please choose an existing booking.', 'error');
      return false;
    }

    const room = roomMap.get(String(formData.roomId));

    if (!room) {
      showToast('Please choose an existing room.', 'error');
      return false;
    }

    if (!room.hotelId || !hotelMap.get(String(room.hotelId))) {
      showToast('The selected room is not connected to an existing hotel.', 'error');
      return false;
    }

    if (linkExists()) {
      showToast('This booking is already linked to this room.', 'error');
      return false;
    }

    return true;
  };

  const selectBooking = (booking: Booking) => {
    const label = getBookingLabel(booking.id);

    setFormData(prev => ({
      ...prev,
      bookingId: String(booking.id)
    }));

    setBookingSearchQuery(label.title);
    setShowBookingResults(false);
  };

  const selectRoom = (room: Room) => {
    const label = getRoomLabel(room.id);

    setFormData(prev => ({
      ...prev,
      roomId: String(room.id),
      hotelId: String(room.hotelId)
    } as Partial<ReservedRoom>));

    setRoomSearchQuery(label.title);
    setShowRoomResults(false);
  };

  const loadBookingsFromDatabase = async () => {
    try {
      const response = await fetchWithTimeout('http://localhost:5000/api/bookings');

      if (!response.ok) throw new Error(await getResponseErrorMessage(response));

      const data: DbBooking[] = await response.json();
      setDbBookings(data.map(mapDbBookingToFrontend));
    } catch (error) {
      console.error('Error loading bookings for reserved rooms:', error);
    }
  };

  const loadRoomsFromDatabase = async () => {
    try {
      const response = await fetchWithTimeout('http://localhost:5000/api/rooms');

      if (!response.ok) throw new Error(await getResponseErrorMessage(response));

      const data: DbRoom[] = await response.json();
      setDbRooms(data.map(mapDbRoomToFrontend));
    } catch (error) {
      console.error('Error loading rooms for reserved rooms:', error);
    }
  };

  const loadCustomersFromDatabase = async () => {
    try {
      const response = await fetchWithTimeout('http://localhost:5000/api/customers');

      if (!response.ok) throw new Error(await getResponseErrorMessage(response));

      const data: DbCustomer[] = await response.json();
      setDbCustomers(data.map(mapDbCustomerToFrontend));
    } catch (error) {
      console.error('Error loading customers for reserved rooms:', error);
    }
  };

  const loadHotelsFromDatabase = async () => {
    try {
      const response = await fetchWithTimeout('http://localhost:5000/api/hotels');

      if (!response.ok) throw new Error(await getResponseErrorMessage(response));

      const data: DbHotel[] = await response.json();
      setDbHotels(data.map(mapDbHotelToFrontend));
    } catch (error) {
      console.error('Error loading hotels for reserved rooms:', error);
    }
  };

  const loadPackagesFromDatabase = async () => {
    try {
      const response = await fetchWithTimeout('http://localhost:5000/api/vacationpackages');

      if (!response.ok) throw new Error(await getResponseErrorMessage(response));

      const data: DbPackage[] = await response.json();
      setDbPackages(data.map(mapDbPackageToFrontend));
    } catch (error) {
      console.error('Error loading packages for reserved rooms:', error);
    }
  };

  const loadReservedRoomsFromDatabase = async (showSuccessMessage = false) => {
    try {
      setActionLoading('refresh');

      const response = await fetchWithTimeout('http://localhost:5000/api/reserved-rooms');

      if (!response.ok) throw new Error(await getResponseErrorMessage(response));

      const data: DbReservedRoom[] = await response.json();
      const mapped = data.map(mapDbReservedRoomToFrontend);

      setReservedRooms(mapped);
      setHasLoadedFromDb(true);
      clearForm();

      if (showSuccessMessage) {
        showToast('Reserved rooms refreshed from database.', 'success');
      }
    } catch (error) {
      console.error('Error loading reserved rooms:', error);
      setHasLoadedFromDb(true);
      showToast(error instanceof Error ? error.message : 'Failed to load reserved rooms from database.', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  useEffect(() => {
    loadBookingsFromDatabase();
    loadRoomsFromDatabase();
    loadCustomersFromDatabase();
    loadHotelsFromDatabase();
    loadPackagesFromDatabase();
    loadReservedRoomsFromDatabase(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAssign = async () => {
    if (selectedId) {
      showToast('You are editing an existing reservation link. Click Clear before adding a new one.', 'info');
      return;
    }

    if (!validateForm()) return;

    try {
      setActionLoading('add');

      const response = await fetchWithTimeout('http://localhost:5000/api/reserved-rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildReservedRoomBody())
      });

      if (!response.ok) throw new Error(await getResponseErrorMessage(response));

      const savedItem: DbReservedRoom = await response.json();
      const newItem = mapDbReservedRoomToFrontend(savedItem);

      setReservedRooms(prev => [newItem, ...prev]);
      clearForm();

      showToast('Room reservation link added successfully.', 'success');
    } catch (error) {
      console.error('Error adding reserved room:', error);
      showToast(error instanceof Error ? error.message : 'Room reservation link was not added.', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleLoadSelected = (item: ReservedRoom) => {
    if (selectedId === item.id) {
      clearForm();
      showToast('Selection cleared.', 'info');
      return;
    }

    const hotelId = (item as any).hotelId || roomMap.get(String(item.roomId))?.hotelId || '';
    const bookingLabel = getBookingLabel(item.bookingId);
    const roomLabel = getRoomLabel(item.roomId);

    setSelectedId(item.id);
    setOriginalBookingId(String(item.bookingId));
    setOriginalRoomId(String(item.roomId));
    setOriginalHotelId(String(hotelId));

    setFormData({
      bookingId: String(item.bookingId),
      roomId: String(item.roomId),
      hotelId: String(hotelId)
    } as Partial<ReservedRoom>);

    setBookingSearchQuery(bookingLabel.title);
    setRoomSearchQuery(roomLabel.title);
    setShowBookingResults(false);
    setShowRoomResults(false);

    showToast('Reservation link loaded for editing.', 'info');
  };

  const handleUpdate = async () => {
    if (!selectedId || !originalBookingId || !originalRoomId || !originalHotelId) {
      showToast('Choose a reservation link from the table first.', 'info');
      return;
    }

    if (!validateForm()) return;

    try {
      setActionLoading('update');

      const response = await fetchWithTimeout(
        `http://localhost:5000/api/reserved-rooms/${originalBookingId}/${originalRoomId}/${originalHotelId}`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(buildReservedRoomBody())
        }
      );

      if (!response.ok) throw new Error(await getResponseErrorMessage(response));

      const updatedDbItem: DbReservedRoom = await response.json();
      const updatedItem = mapDbReservedRoomToFrontend(updatedDbItem);

      setReservedRooms(prev =>
        prev.map(item => String(item.id) === String(selectedId) ? updatedItem : item)
      );

      handleLoadSelected(updatedItem);
      showToast('Reservation link updated successfully.', 'success');
    } catch (error) {
      console.error('Error updating reserved room:', error);
      showToast(error instanceof Error ? error.message : 'Reservation link was not updated.', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRemove = async () => {
    if (!selectedId || !originalBookingId || !originalRoomId || !originalHotelId) {
      showToast('Choose a reservation link from the table before deleting.', 'info');
      return;
    }

    try {
      setActionLoading('delete');

      const response = await fetchWithTimeout(
        `http://localhost:5000/api/reserved-rooms/${originalBookingId}/${originalRoomId}/${originalHotelId}`,
        { method: 'DELETE' }
      );

      if (!response.ok) throw new Error(await getResponseErrorMessage(response));

      setReservedRooms(prev => prev.filter(item => String(item.id) !== String(selectedId)));
      clearForm();

      showToast('Room reservation link deleted successfully.', 'success');
    } catch (error) {
      console.error('Error deleting reserved room:', error);
      showToast(error instanceof Error ? error.message : 'Room reservation link was not deleted.', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleRefresh = async () => {
    await loadBookingsFromDatabase();
    await loadRoomsFromDatabase();
    await loadCustomersFromDatabase();
    await loadHotelsFromDatabase();
    await loadPackagesFromDatabase();
    await loadReservedRoomsFromDatabase(true);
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
          <h1 className="text-2xl font-display font-bold text-gray-900 tracking-tight">Reserved Rooms</h1>
          <p className="text-gray-500 text-xs mt-1">Link existing bookings with existing rooms. The hotel is taken automatically from the selected room.</p>
        </div>

        <div className="relative w-64 mr-2">
          <span className="absolute inset-y-0 left-2.5 flex items-center text-gray-400">
            <Search className="w-3.5 h-3.5" />
          </span>
          <input
            type="search"
            placeholder="Search reservation mappings..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoComplete="new-password"
            className="pl-8 pr-3 py-1.5 w-full bg-white border border-gray-200 rounded-xl text-xs font-medium focus:ring-1 focus:ring-blue-500 outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-6 lg:col-span-4 space-y-4">
          <div className="pb-2 border-b border-gray-50 flex justify-between items-center">
            <span className="font-semibold text-sm text-gray-800 flex items-center space-x-1.5">
              <Link2 className="w-4.5 h-4.5 text-blue-600" />
              <span>Room Allocator</span>
            </span>
            <button onClick={clearForm} className="text-[10px] text-blue-600 hover:underline font-bold uppercase cursor-pointer">
              Clear
            </button>
          </div>

          {!selectedId && (
            <div className="text-[11px] bg-slate-50 border border-slate-100 text-slate-500 rounded-lg px-3 py-2 font-semibold">
              New reservation link mode. Choose an existing booking and an existing room.
            </div>
          )}

          {selectedId && (
            <div className="text-[11px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
              Update mode. You can change only the booking-room link. Room details are managed in Rooms Allocation.
            </div>
          )}

          <div className="relative">
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Passenger Booking
            </label>

            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-400" />
              <input
                type="search"
                value={bookingSearchQuery}
                onChange={(e) => {
                  setBookingSearchQuery(e.target.value);
                  setShowBookingResults(true);
                  setFormData(prev => ({ ...prev, bookingId: '' }));
                }}
                onFocus={() => setShowBookingResults(true)}
                placeholder={`Search all ${bookingOptions.length} bookings...`}
                autoComplete="new-password"
                className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 bg-white focus:border-blue-500 outline-none"
              />
            </div>

            {showBookingResults && (
              <div className="absolute z-40 mt-1 w-full max-h-64 overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-xl">
                {bookingSearchResults.map(booking => {
                  const label = getBookingLabel(booking.id);

                  return (
                    <button
                      key={booking.id}
                      type="button"
                      onClick={() => selectBooking(booking)}
                      className="w-full text-left px-3 py-2 hover:bg-blue-50 border-b border-gray-50 last:border-b-0"
                    >
                      <div className="text-xs font-bold text-gray-900">{label.title}</div>
                      <div className="text-[10px] text-gray-500 mt-0.5">{label.subtitle}</div>
                    </button>
                  );
                })}

                {bookingSearchResults.length === 0 && (
                  <div className="px-3 py-3 text-xs text-gray-400">No matching bookings found.</div>
                )}
              </div>
            )}

            {formData.bookingId && (
              <div className="mt-2 text-[10px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
                Selected booking: {getBookingLabel(formData.bookingId).title}
              </div>
            )}
          </div>

          <div className="relative">
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Available Rooms Inventory
            </label>

            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-400" />
              <input
                type="search"
                value={roomSearchQuery}
                onChange={(e) => {
                  setRoomSearchQuery(e.target.value);
                  setShowRoomResults(true);
                  setFormData(prev => ({ ...prev, roomId: '', hotelId: '' } as Partial<ReservedRoom>));
                }}
                onFocus={() => setShowRoomResults(true)}
                placeholder={`Search all ${roomOptions.length} rooms...`}
                autoComplete="new-password"
                className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 bg-white focus:border-blue-500 outline-none"
              />
            </div>

            {showRoomResults && (
              <div className="absolute z-40 mt-1 w-full max-h-64 overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-xl">
                {roomSearchResults.map(room => {
                  const label = getRoomLabel(room.id);

                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => selectRoom(room)}
                      className="w-full text-left px-3 py-2 hover:bg-blue-50 border-b border-gray-50 last:border-b-0"
                    >
                      <div className="text-xs font-bold text-gray-900">{label.title}</div>
                      <div className="text-[10px] text-gray-500 mt-0.5">{label.subtitle}</div>
                    </button>
                  );
                })}

                {roomSearchResults.length === 0 && (
                  <div className="px-3 py-3 text-xs text-gray-400">No matching rooms found.</div>
                )}
              </div>
            )}

            {formData.roomId && (
              <div className="mt-2 text-[10px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
                Selected room: {getRoomLabel(formData.roomId).title}
              </div>
            )}

            {selectedHotelId && (
              <div className="mt-2 text-[10px] bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-lg px-3 py-2 font-semibold">
                Hotel is taken automatically from the selected room: {getHotelName(selectedHotelId)}
              </div>
            )}
          </div>

          <div className="space-y-2 pt-2 border-t border-gray-50 text-xs font-semibold">
            <button
              onClick={handleAssign}
              disabled={actionLoading !== null || Boolean(selectedId)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2.5 text-xs font-bold flex items-center justify-center space-x-2 shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{actionLoading === 'add' ? 'Allocating...' : 'Allocate Room'}</span>
            </button>

            <button
              onClick={handleUpdate}
              disabled={!selectedId || actionLoading !== null}
              className={`w-full rounded-lg py-2 text-xs font-bold border transition cursor-pointer ${
                selectedId
                  ? 'bg-gray-800 hover:bg-gray-950 text-white border-gray-800'
                  : 'bg-gray-50 border-gray-100 text-gray-400 cursor-not-allowed'
              }`}
            >
              {actionLoading === 'update' ? 'Updating...' : 'Update Link'}
            </button>

            <button
              onClick={handleRemove}
              disabled={!selectedId || actionLoading !== null}
              className={`w-full border text-center rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                selectedId
                  ? 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100'
                  : 'border-gray-100 bg-gray-50 text-gray-400 cursor-not-allowed'
              }`}
            >
              {actionLoading === 'delete' ? 'Deleting...' : 'Delete Link'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs flex items-center justify-between">
            <span className="font-semibold text-xs text-gray-700 font-display">
              Active Reservation Allocations ({filteredReservedRooms.length})
            </span>

            <button
              onClick={handleRefresh}
              disabled={actionLoading !== null}
              className="p-1 px-2.5 border border-gray-200 rounded-lg text-xs font-semibold hover:bg-gray-50 transition cursor-pointer flex items-center space-x-1 disabled:opacity-50"
            >
              <RefreshCw className="w-3" />
              <span>{actionLoading === 'refresh' ? 'Refreshing...' : 'Refresh DB'}</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
            <div className="overflow-x-auto max-h-[620px] overflow-y-auto">
              <table className="w-full text-left text-xs min-w-[900px]">
                <thead className="bg-gray-50 text-gray-400 uppercase text-[10px] tracking-wider font-bold sticky top-0 z-10">
                  <tr>
                    <th className="px-5 py-3 w-10"></th>
                    <th className="px-5 py-3">#</th>
                    <th className="px-5 py-3">Passenger Booking</th>
                    <th className="px-5 py-3">Allocated Room</th>
                    <th className="px-5 py-3">Hotel</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                  {!hasLoadedFromDb && (
                    <tr>
                      <td colSpan={5} className="text-center py-10 text-gray-400">
                        Loading reserved rooms from database...
                      </td>
                    </tr>
                  )}

                  {hasLoadedFromDb && filteredReservedRooms.map((item, index) => {
                    const isSelected = selectedId === item.id;
                    const bookingLabel = getBookingLabel(item.bookingId);
                    const roomLabel = getRoomLabel(item.roomId);
                    const hotelId = (item as any).hotelId || roomMap.get(String(item.roomId))?.hotelId || '';

                    return (
                      <tr
                        key={item.id}
                        onClick={() => handleLoadSelected(item)}
                        className={`hover:bg-blue-50/50 cursor-pointer transition ${
                          isSelected ? 'bg-blue-50/60 font-semibold' : ''
                        }`}
                      >
                        <td
                          className="px-5 py-4 text-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLoadSelected(item);
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleLoadSelected(item)}
                            className="rounded text-blue-600 focus:ring-blue-400 w-3.5 h-3.5"
                          />
                        </td>

                        <td className="px-5 py-4 font-bold text-gray-500">
                          {index + 1}
                        </td>

                        <td className="px-5 py-4 font-semibold text-gray-900">
                          <span className="flex items-start space-x-1.5">
                            <Calendar className="w-3.5 h-3.5 text-gray-400 mt-0.5" />
                            <span>
                              <span className="block">{bookingLabel.title}</span>
                              <span className="block text-[10px] text-gray-400 mt-0.5">{bookingLabel.subtitle}</span>
                            </span>
                          </span>
                        </td>

                        <td className="px-5 py-4 text-blue-600 font-bold">
                          <span className="flex items-start space-x-1.5">
                            <Bed className="w-3.5 h-3.5 text-blue-400 mt-0.5" />
                            <span>
                              <span className="block">{roomLabel.title}</span>
                              <span className="block text-[10px] text-gray-400 mt-0.5">{roomLabel.subtitle}</span>
                            </span>
                          </span>
                        </td>

                        <td className="px-5 py-4 font-semibold text-gray-900">
                          <span className="flex items-center space-x-1.5">
                            <Building className="w-3.5 h-3.5 text-gray-400" />
                            <span>{getHotelName(hotelId)}</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })}

                  {hasLoadedFromDb && filteredReservedRooms.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center py-10 text-gray-400">
                        No reserved room links found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-gray-50 flex items-center justify-between text-[11px] text-gray-500 font-medium font-sans">
              <span>Showing {filteredReservedRooms.length} of {visibleReservedRooms.length} entries</span>
              <div className="flex items-center space-x-1">
                <button className="px-2.5 py-1 border border-gray-200 rounded">1</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
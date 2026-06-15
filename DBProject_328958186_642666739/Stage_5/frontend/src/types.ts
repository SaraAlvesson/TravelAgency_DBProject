export interface Customer {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  birthDate: string;
  passportNumber: string;
  country: string;
  preferredDestination: string;
  phoneVerified: boolean;
  status: 'Verified' | 'Unverified';
}

export interface Agent {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  commissionRate: number;
  status: 'Active' | 'Inactive';
}

export interface Destination {
  id: string;
  country: string;
  city: string;
  description: string;
  popularityScore: number;
  bestSeason: string;
}

export interface Hotel {
  id: string;
  name: string;
  rating: number; // 1-5
  destinationId: string;
  pricePerNight: number;
  basePrice: number;
  locationCoordinates: string;
  address: string;
  description: string;
  averageRating: number;
  reviewCount: number;
  image?: string;
  imageUrl?: string;
}

export interface Flight {
  id: string;
  airlineName: string;
  originAirport: string;
  departureDate: string;
  returnDate: string;
  price: number;
  availableSeats: number;
  destinationId: string; // Foreign key
  isCancelled: boolean;
}

export interface VacationPackage {
  id: string;
  name: string;
  packageName?: string; // Union alias compatibility
  destinationId: string;
  dates?: string;
  startDate?: string;
  endDate?: string;
  durationDays?: number; // Alias compatibility
  price: number;
  hotelId?: string;
  flightId?: string;
  status: 'Active' | 'Inactive';
  image?: string;
  description?: string; // Alias compatibility
}

export interface Booking {
  id: string;
  customerId: string;
  packageId: string;
  bookingDate: string;
  status: 'Confirmed' | 'Pending' | 'Cancelled';
  travelers?: number;
  agentId: string;
  entryDate?: string;
  endDate?: string;
  paymentReference?: string;
  notes?: string;
  totalPrice?: number; // Price of the booking
}

export interface Payment {
  id: string;
  reference: string;
  referenceNumber?: string; // Alias compatibility
  bookingId: string;
  method?: string; // Alias compatibility
  paymentMethod?: string; // Alias compatibility
  amount: number;
  status: 'Completed' | 'Pending' | 'Failed';
  date?: string;
  paymentDate?: string; // Alias compatibility
  totalAmount?: number;
}

export interface Room {
  id: string;
  hotelId: string;
  roomType: string;
  capacity?: number;
  beds?: number;
  pricePerNight: number;
  status?: 'Available' | 'Occupied' | 'Maintenance';
  currentBooking?: string; // e.g. "John Doe (Oct 12 - Oct 18)"
  isAvailable?: boolean; // Alias compatibility
  bookingId?: string;
}

export interface Service {
  id: string;
  name: string;
  serviceName?: string; // Alias compatibility
  description: string;
  price: number;
  isPremium?: boolean;
}

export interface HotelService {
  id: string;
  serviceId: string;
  hotelId: string;
  status?: 'Available' | 'Seasonal' | 'Unavailable';
}

export interface ReservedRoom {
  id: string;
  bookingId: string;
  roomId: string;
  status?: 'Confirmed' | 'Pending' | 'Cancelled';
}

// Retain previous custom interface labels for GDS legacy compliance
export interface HotelServiceRelation extends HotelService {}
export interface ReservedRoomRelation extends ReservedRoom {}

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
  HotelServiceRelation,
  ReservedRoomRelation
} from './types';

export const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: 'CUST-1001',
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@gmail.com',
    phone: '+1 555-0101',
    birthDate: '1985-05-12',
    passportNumber: 'L8923412',
    country: 'United States',
    preferredDestination: 'Paris, FR',
    phoneVerified: true,
    status: 'Verified'
  },
  {
    id: 'CUST-1002',
    firstName: 'Alice',
    lastName: 'Smith',
    email: 'alice.s@outlook.com',
    phone: '+44 20 7946 0958',
    birthDate: '1990-11-22',
    passportNumber: 'G6755123',
    country: 'United Kingdom',
    preferredDestination: 'Tokyo, JP',
    phoneVerified: false,
    status: 'Unverified'
  },
  {
    id: 'CUST-1003',
    firstName: 'Michael',
    lastName: 'Brown',
    email: 'm.brown@corp.com',
    phone: '+1 555-0102',
    birthDate: '1978-01-05',
    passportNumber: 'P4433110',
    country: 'Canada',
    preferredDestination: 'Swiss Alps',
    phoneVerified: true,
    status: 'Verified'
  },
  {
    id: 'CUST-1004',
    firstName: 'Elena',
    lastName: 'Kozlova',
    email: 'elena.k@web.ru',
    phone: '+7 495 123-4567',
    birthDate: '1993-08-14',
    passportNumber: 'R0099881',
    country: 'Germany',
    preferredDestination: 'Bali, ID',
    phoneVerified: true,
    status: 'Verified'
  },
  {
    id: 'CUST-1005',
    firstName: 'Liam',
    lastName: 'Taylor',
    email: 'liam.t@gmail.com',
    phone: '+61 2 9123 4567',
    birthDate: '1988-10-30',
    passportNumber: 'A5522119',
    country: 'Australia',
    preferredDestination: 'Santorini, GR',
    phoneVerified: false,
    status: 'Unverified'
  }
];

export const INITIAL_AGENTS: Agent[] = [
  {
    id: 'AG-201',
    firstName: 'Jane',
    lastName: 'Doe',
    email: 'jane.doe@travel.com',
    phone: '+1 555-0102',
    commissionRate: 12.5,
    status: 'Active'
  },
  {
    id: 'AG-202',
    firstName: 'Marcus',
    lastName: 'Smith',
    email: 'marcus.s@travel.com',
    phone: '+1 555-0199',
    commissionRate: 10.0,
    status: 'Active'
  },
  {
    id: 'AG-203',
    firstName: 'Elena',
    lastName: 'Lopez',
    email: 'elena.lopez@travel.com',
    phone: '+1 555-0144',
    commissionRate: 8.0,
    status: 'Inactive'
  }
];

export const INITIAL_DESTINATIONS: Destination[] = [
  {
    id: 'DEST-301',
    country: 'Japan',
    city: 'Kyoto',
    description: 'Ancient temples, formal gardens, and historic architecture.',
    popularityScore: 4.9,
    bestSeason: 'Spring'
  },
  {
    id: 'DEST-302',
    country: 'France',
    city: 'Paris',
    description: 'The city of light, world-class gastronomy, and classical arts.',
    popularityScore: 4.8,
    bestSeason: 'Spring'
  },
  {
    id: 'DEST-303',
    country: 'Switzerland',
    city: 'Zermatt',
    description: 'Alpine luxury at the base of the majestic Matterhorn.',
    popularityScore: 4.7,
    bestSeason: 'Winter'
  },
  {
    id: 'DEST-304',
    country: 'Greece',
    city: 'Santorini',
    description: 'Whitewashed cliffside towns overlooking the beautiful Aegean sea.',
    popularityScore: 4.9,
    bestSeason: 'Summer'
  },
  {
    id: 'DEST-305',
    country: 'Iceland',
    city: 'Reykjavik',
    description: 'Dramatic landscapes, hot springs, and spectacular northern lights.',
    popularityScore: 4.6,
    bestSeason: 'Summer'
  },
  {
    id: 'DEST-306',
    country: 'Maldives',
    city: 'Malé',
    description: 'Overwater bungalows, pristine sands, and vibrant coral reefs.',
    popularityScore: 4.9,
    bestSeason: 'Winter'
  },
  {
    id: 'DEST-307',
    country: 'United States',
    city: 'New York',
    description: 'Urban luxury, broadways, and iconic historic landmarks.',
    popularityScore: 4.7,
    bestSeason: 'Autumn'
  }
];

export const INITIAL_HOTELS: Hotel[] = [
  {
    id: 'HOT-401',
    name: 'Palazzo Magnifico',
    rating: 5,
    destinationId: 'DEST-303', // Zermatt
    pricePerNight: 450,
    basePrice: 400,
    locationCoordinates: '41.9028° N, 12.4964° E',
    address: 'Via Vittorio Emanuele II, Rome, Italy',
    description: 'Luxury hotel in the heart of Rome featuring panoramic city views and authentic Italian architecture.',
    averageRating: 4.8,
    reviewCount: 124
  },
  {
    id: 'HOT-402',
    name: "L'Hotel Lumière",
    rating: 4,
    destinationId: 'DEST-302', // Paris
    pricePerNight: 320,
    basePrice: 280,
    locationCoordinates: '48.8566° N, 2.3522° E',
    address: '8 Rue de la Paix, Paris, France',
    description: 'Romantic boutique hotel near the Louvre with custom-designed elegant suites.',
    averageRating: 4.5,
    reviewCount: 98
  },
  {
    id: 'HOT-403',
    name: 'Skyline Plaza',
    rating: 4,
    destinationId: 'DEST-307', // New York
    pricePerNight: 580,
    basePrice: 500,
    locationCoordinates: '40.7128° N, 74.0060° W',
    address: 'Broadway 7th Ave, New York, USA',
    description: 'Elite modern skyscraper hotel with high-tech rooms and rooftop terrace.',
    averageRating: 4.6,
    reviewCount: 156
  },
  {
    id: 'HOT-404',
    name: 'Grand Azure Resort',
    rating: 5,
    destinationId: 'DEST-306', // Maldives
    pricePerNight: 750,
    basePrice: 650,
    locationCoordinates: '3.2028° N, 73.2207° E',
    address: 'Kaafu Atoll, Maldives',
    description: 'Ultra-exclusive private island bungalows with direct ocean slide access.',
    averageRating: 4.9,
    reviewCount: 210
  },
  {
    id: 'HOT-405',
    name: 'Ritz-Carlton Kyoto',
    rating: 5,
    destinationId: 'DEST-301', // Kyoto
    pricePerNight: 620,
    basePrice: 550,
    locationCoordinates: '35.0011° N, 135.7681° E',
    address: 'Kamigyo Ward, Kyoto, Japan',
    description: 'Five-star riverside sanctuary blending modern luxury with historic culture.',
    averageRating: 4.9,
    reviewCount: 180
  },
  {
    id: 'HOT-406',
    name: 'Ocean View Boutique',
    rating: 4,
    destinationId: 'DEST-304', // Greece
    pricePerNight: 390,
    basePrice: 350,
    locationCoordinates: '36.4166° N, 25.4324° E',
    address: 'Fira Caldera Cliffside, Santorini, Greece',
    description: 'Breathtaking cave style luxury suites suspended over the azure sea.',
    averageRating: 4.7,
    reviewCount: 115
  },
  {
    id: 'HOT-407',
    name: 'Mountain Peak Lodge',
    rating: 4,
    destinationId: 'DEST-303',
    pricePerNight: 290,
    basePrice: 250,
    locationCoordinates: '46.0207° N, 7.7491° E',
    address: 'Matterhorn Strasse, Zermatt, Switzerland',
    description: 'Cozy high-altitude chalet featuring dynamic ski-in, ski-out facilities.',
    averageRating: 4.6,
    reviewCount: 88
  }
];

export const INITIAL_FLIGHTS: Flight[] = [
  {
    id: 'FL-501',
    airlineName: 'SkyBlue Airways',
    originAirport: 'London (LHR)',
    departureDate: '2024-10-24',
    returnDate: '2024-11-05',
    price: 450,
    availableSeats: 45,
    destinationId: 'DEST-302', // Paris
    isCancelled: false
  },
  {
    id: 'FL-502',
    airlineName: 'Global Jet',
    originAirport: 'New York (JFK)',
    departureDate: '2024-10-26',
    returnDate: '2024-11-10',
    price: 820,
    availableSeats: 12,
    destinationId: 'DEST-301', // Kyoto
    isCancelled: false
  },
  {
    id: 'FL-503',
    airlineName: 'Euro Wings',
    originAirport: 'Berlin (BER)',
    departureDate: '2024-11-01',
    returnDate: '2024-11-14',
    price: 120,
    availableSeats: 98,
    destinationId: 'DEST-303', // Italy/Zermatt
    isCancelled: false
  },
  {
    id: 'FL-504',
    airlineName: 'Emirates (EK202)',
    originAirport: 'Dubai (DXB)',
    departureDate: '2024-10-15',
    returnDate: '2024-10-22',
    price: 1100,
    availableSeats: 25,
    destinationId: 'DEST-306', // Maldives
    isCancelled: false
  },
  {
    id: 'FL-505',
    airlineName: 'JAL (JL006)',
    originAirport: 'Tokyo (HND)',
    departureDate: '2024-11-05',
    returnDate: '2024-11-12',
    price: 950,
    availableSeats: 30,
    destinationId: 'DEST-301', // Kyoto
    isCancelled: false
  }
];

export const INITIAL_PACKAGES: VacationPackage[] = [
  {
    id: 'PKG-601',
    name: 'Tropical Maldives Escape',
    destinationId: 'DEST-306',
    dates: 'Oct 15 - Oct 22, 2024',
    price: 2450,
    hotelId: 'HOT-404', // Grand Azure Resort
    flightId: 'FL-504', // Emirates (EK202)
    status: 'Active',
    image: 'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?auto=format&fit=crop&q=80&w=400'
  },
  {
    id: 'PKG-602',
    name: 'Kyoto Cultural Heritage',
    destinationId: 'DEST-301',
    dates: 'Nov 05 - Nov 12, 2024',
    price: 1890,
    hotelId: 'HOT-405', // Ritz-Carlton Kyoto
    flightId: 'FL-505', // JAL (JL006)
    status: 'Active',
    image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&q=80&w=400'
  }
];

export const INITIAL_BOOKINGS: Booking[] = [
  {
    id: 'BK-8821',
    customerId: 'CUST-1004', // Elena Kozlova
    packageId: 'PKG-602', // Kyoto Cultural Heritage
    bookingDate: '2024-10-24',
    status: 'Confirmed',
    travelers: 2,
    agentId: 'AG-201', // Jane Doe
    entryDate: '2024-11-05',
    endDate: '2024-11-12',
    paymentReference: '$1,890.00 - Oct 24, 2024 (REF #TRV-89021)',
    notes: 'Requires vegetarian meals and quiet room.'
  },
  {
    id: 'BK-9042',
    customerId: 'CUST-1003', // Michael Brown
    packageId: 'PKG-601', // Tropical Maldives Escape
    bookingDate: '2024-10-22',
    status: 'Pending',
    travelers: 4,
    agentId: 'AG-202', // Marcus Smith
    entryDate: '2024-10-15',
    endDate: '2024-10-22',
    paymentReference: '$2,450.00 - Oct 22, 2024 (REF #TRV-89022)',
    notes: 'Near beach front room requested if possible.'
  }
];

export const INITIAL_PAYMENTS: Payment[] = [
  {
    id: 'PM-701',
    reference: 'TRV-89021',
    bookingId: 'BK-8821',
    method: 'Visa ****4242',
    amount: 2450.00,
    status: 'Completed',
    date: '2024-10-24',
    totalAmount: 2450.00
  },
  {
    id: 'PM-702',
    reference: 'TRV-89022',
    bookingId: 'BK-9042',
    method: 'Bank Transfer',
    amount: 1800.00,
    status: 'Pending',
    date: '2024-10-22',
    totalAmount: 1800.00
  },
  {
    id: 'PM-703',
    reference: 'TRV-89023',
    bookingId: 'BK-8821',
    method: 'PayPal',
    amount: 3120.00,
    status: 'Completed',
    date: '2024-10-18',
    totalAmount: 3120.00
  },
  {
    id: 'PM-704',
    reference: 'TRV-89024',
    bookingId: 'BK-9042',
    method: 'Mastercard ****9901',
    amount: 4500.00,
    status: 'Failed',
    date: '2024-10-15',
    totalAmount: 4500.00
  },
  {
    id: 'PM-705',
    reference: 'TRV-89025',
    bookingId: 'BK-8821',
    method: 'Cash',
    amount: 500.00,
    status: 'Completed',
    date: '2024-10-14',
    totalAmount: 500.00
  }
];

export const INITIAL_ROOMS: Room[] = [
  {
    id: 'RM-801',
    hotelId: 'HOT-404', // Grand Azure Resort
    roomType: 'Deluxe Suite',
    capacity: 4,
    beds: 2,
    pricePerNight: 450.00,
    status: 'Available',
    currentBooking: ''
  },
  {
    id: 'RM-802',
    hotelId: 'HOT-401', // Palazzo Magnifico
    roomType: 'Deluxe Suite',
    capacity: 2,
    beds: 1,
    pricePerNight: 280.00,
    status: 'Occupied',
    currentBooking: 'John Doe (Oct 12 - Oct 18)'
  },
  {
    id: 'RM-803',
    hotelId: 'HOT-407', // Mountain Peak Lodge
    roomType: 'Standard Cabin',
    capacity: 2,
    beds: 2,
    pricePerNight: 150.00,
    status: 'Maintenance',
    currentBooking: ''
  },
  {
    id: 'RM-804',
    hotelId: 'HOT-405', // Ritz-Carlton Kyoto
    roomType: 'Executive Suite',
    capacity: 3,
    beds: 1,
    pricePerNight: 520.00,
    status: 'Available',
    currentBooking: ''
  }
];

export const INITIAL_SERVICES: Service[] = [
  {
    id: 'SRV-901',
    name: 'Luxury Airport Transfer',
    description: 'Private chauffeur service with Mercedes S-Class from the airport terminal directly to the lobby.',
    price: 120.00,
    isPremium: true
  },
  {
    id: 'SRV-902',
    name: 'City Walking Tour',
    description: '4-hour historical tour of cultural landmarks led by certified local historians.',
    price: 45.00,
    isPremium: false
  },
  {
    id: 'SRV-903',
    name: 'Scenic Helicopter Tour',
    description: 'Breath-taking 30-minute aerial sightseeing photography voyage over valleys and coastlines.',
    price: 450.00,
    isPremium: true
  },
  {
    id: 'SRV-904',
    name: 'Gourmet Dinner Package',
    description: 'Exclusive five-course tasting menu with select vintages at our Michelin star associate venues.',
    price: 185.00,
    isPremium: false
  }
];

export const INITIAL_HOTEL_SERVICES: HotelServiceRelation[] = [
  {
    id: 'HS-001',
    serviceId: 'SRV-901', // Luxury Airport Transfer
    hotelId: 'HOT-404', // Grand Azure Resort
    status: 'Available'
  },
  {
    id: 'HS-002',
    serviceId: 'SRV-902', // City Walking Tour
    hotelId: 'HOT-401', // Palazzo Magnifico
    status: 'Available'
  },
  {
    id: 'HS-003',
    serviceId: 'SRV-904', // Gourmet Dinner
    hotelId: 'HOT-407', // Mountain Peak Lodge
    status: 'Seasonal'
  },
  {
    id: 'HS-004',
    serviceId: 'SRV-903', // Scenic Helicopter
    hotelId: 'HOT-405', // Ritz-Carlton Kyoto
    status: 'Available'
  },
  {
    id: 'HS-005',
    serviceId: 'SRV-901', // Luxury Airport Transfer
    hotelId: 'HOT-401', // Palazzo Magnifico
    status: 'Available'
  }
];

export const INITIAL_RESERVED_ROOMS: ReservedRoomRelation[] = [
  {
    id: 'RR-001',
    bookingId: 'BK-8821',
    roomId: 'RM-804', // Ritz-Carlton Kyoto Executive Suite
    status: 'Confirmed'
  },
  {
    id: 'RR-002',
    bookingId: 'BK-9042',
    roomId: 'RM-801', // Grand Azure Resort Deluxe Suite
    status: 'Pending'
  },
  {
    id: 'RR-003',
    bookingId: 'BK-8821',
    roomId: 'RM-803', // Mountain Peak Standard Cabin (cancelled or maintenance relation)
    status: 'Confirmed'
  }
];

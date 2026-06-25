import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Trash2,
  RefreshCw,
  Calendar,
  Compass,
  MapPin,
  Plane,
  Building,
  CheckCircle,
  XCircle
} from 'lucide-react';
import { VacationPackage, Destination, Hotel, Flight } from '../types';

interface PackagesViewProps {
  packages: VacationPackage[];
  setPackages: React.Dispatch<React.SetStateAction<VacationPackage[]>>;
  destinations: Destination[];
  hotels: Hotel[];
  flights: Flight[];
}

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

type DbDestination = {
  destination_id: number;
  country: string;
  city: string;
  description: string | null;
  popularity_score: number | string | null;
  best_season: string | null;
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
  image_url: string | null;
  average_rating: number | string | null;
  review_count: number | string | null;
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
  | 'packageName'
  | 'destination'
  | 'hotel'
  | 'flight'
  | 'startDate'
  | 'endDate'
  | 'price'
  | 'status';

type SortDirection = 'asc' | 'desc';

type SelectOption = {
  value: string;
  label: string;
  helper?: string;
  disabled?: boolean;
};

interface SearchableSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder: string;
  searchPlaceholder: string;
  disabled?: boolean;
}

function SearchableSelect({
  value,
  onChange,
  options,
  placeholder,
  searchPlaceholder,
  disabled = false
}: SearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState('');

  const selectedOption = options.find(option => String(option.value) === String(value));
  const filteredOptions = options.filter(option => {
    const search = localSearch.trim().toLowerCase();

    if (!search) {
      return true;
    }

    return `${option.label} ${option.helper || ''}`.toLowerCase().includes(search);
  });

  const closeDropdown = () => {
    setIsOpen(false);
    setLocalSearch('');
  };

  return (
    <div className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          if (!disabled) {
            setIsOpen(prev => !prev);
          }
        }}
        className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium text-gray-700 bg-white focus:border-blue-500 outline-none flex items-center justify-between gap-2 disabled:opacity-50"
      >
        <span className={selectedOption ? 'truncate text-gray-800' : 'truncate text-gray-400'}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <span className="text-gray-400">⌄</span>
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full min-w-[260px] bg-white border border-gray-200 rounded-xl shadow-2xl overflow-hidden">
          <div className="p-2 border-b border-gray-100 bg-white">
            <input
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder={searchPlaceholder}
              autoFocus
              autoComplete="new-password"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs outline-none focus:border-blue-500"
            />
          </div>

          <div className="max-h-64 overflow-y-auto">
            <button
              type="button"
              onClick={() => {
                onChange('');
                closeDropdown();
              }}
              className="w-full text-left px-3 py-2 text-xs hover:bg-gray-50 text-gray-500"
            >
              {placeholder}
            </button>

            {filteredOptions.map(option => (
              <button
                type="button"
                key={option.value}
                disabled={option.disabled}
                onClick={() => {
                  if (option.disabled) {
                    return;
                  }

                  onChange(option.value);
                  closeDropdown();
                }}
                className={`w-full text-left px-3 py-2 text-xs border-t border-gray-50 ${
                  String(option.value) === String(value)
                    ? 'bg-blue-600 text-white'
                    : option.disabled
                      ? 'text-gray-400 bg-gray-50 cursor-not-allowed'
                      : 'hover:bg-blue-50 text-gray-700'
                }`}
              >
                <span className="block font-semibold truncate">{option.label}</span>
                {option.helper && (
                  <span className="block text-[10px] opacity-70 truncate">{option.helper}</span>
                )}
              </button>
            ))}

            {filteredOptions.length === 0 && (
              <div className="px-3 py-3 text-xs text-gray-400 text-center">
                No matching results.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}


export default function PackagesView({
  packages,
  setPackages,
  destinations,
  hotels,
  flights
}: PackagesViewProps) {
  const emptyForm: Partial<VacationPackage> = {
    packageName: '',
    name: '',
    destinationId: '',
    durationDays: undefined,
    price: undefined,
    description: '',
    startDate: '',
    endDate: '',
    hotelId: '',
    flightId: '',
    status: 'Inactive'
  };

  const [formData, setFormData] = useState<Partial<VacationPackage>>(emptyForm);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [originalSelectedPackageName, setOriginalSelectedPackageName] = useState('');

  const [dbDestinations, setDbDestinations] = useState<Destination[]>([]);
  const [dbHotels, setDbHotels] = useState<Hotel[]>([]);
  const [dbFlights, setDbFlights] = useState<Flight[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [destinationFilter, setDestinationFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [sortOption, setSortOption] = useState<SortOption>('row');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');
  const [isSaving, setIsSaving] = useState(false);
  const [hasLoadedFromDb, setHasLoadedFromDb] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('');

  const itemsPerPage = 100;

  const cleanText = (value: string | null | undefined) => {
    return value ? value.trim() : '';
  };

  const normalizeText = (value: string | null | undefined) => {
    return cleanText(value).toLowerCase();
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

  const calculateDurationDays = (startDate: string | undefined, endDate: string | undefined) => {
    if (!startDate || !endDate) {
      return undefined;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffMs = end.getTime() - start.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

    return diffDays >= 0 ? diffDays : undefined;
  };

  const mapDbDestinationToFrontend = (destination: DbDestination): Destination => {
    return {
      id: String(destination.destination_id),
      country: cleanText(destination.country),
      city: cleanText(destination.city),
      description: cleanText(destination.description),
      popularityScore:
        destination.popularity_score === null || destination.popularity_score === undefined
          ? undefined
          : Number(destination.popularity_score),
      bestSeason: cleanText(destination.best_season)
    } as Destination;
  };

  const mapDbHotelToFrontend = (hotel: DbHotel): Hotel => {
    return {
      id: String(hotel.hotel_id),
      name: cleanText(hotel.hotel_name),
      rating:
        hotel.rating === null || hotel.rating === undefined
          ? undefined
          : Number(hotel.rating),
      destinationId:
        hotel.destination_id === null || hotel.destination_id === undefined
          ? ''
          : String(hotel.destination_id),
      pricePerNight:
        hotel.price_per_night === null || hotel.price_per_night === undefined
          ? undefined
          : Number(hotel.price_per_night),
      basePrice:
        hotel.base_price_per_night === null || hotel.base_price_per_night === undefined
          ? undefined
          : Number(hotel.base_price_per_night),
      locationCoordinates: cleanText(hotel.location),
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

  const mapDbPackageToFrontend = (pkg: DbPackage): VacationPackage => {
    const startDate = formatDate(pkg.start_date);
    const endDate = formatDate(pkg.end_date);
    const packageName = cleanText(pkg.package_name);

    return {
      id: String(pkg.package_id),
      name: packageName,
      packageName,
      destinationId:
        pkg.destination_id === null || pkg.destination_id === undefined
          ? ''
          : String(pkg.destination_id),
      hotelId:
        pkg.hotel_id === null || pkg.hotel_id === undefined
          ? ''
          : String(pkg.hotel_id),
      flightId:
        pkg.flight_id === null || pkg.flight_id === undefined
          ? ''
          : String(pkg.flight_id),
      startDate,
      endDate,
      durationDays: calculateDurationDays(startDate, endDate),
      price:
        pkg.price_per_person === null || pkg.price_per_person === undefined
          ? undefined
          : Number(pkg.price_per_person),
      description: cleanText(pkg.description),
      status: Boolean(pkg.is_active) ? 'Active' : 'Inactive'
    } as VacationPackage;
  };

  const destinationOptions = dbDestinations.length > 0 ? dbDestinations : destinations;
  const hotelOptions = dbHotels.length > 0 ? dbHotels : hotels;
  const flightOptions = dbFlights.length > 0 ? dbFlights : flights;

  const getDestinationLabel = (destinationId: string | undefined | null) => {
    if (!destinationId) {
      return 'Not selected';
    }

    const destination = destinationOptions.find(dest => String(dest.id) === String(destinationId));

    if (!destination) {
      return 'Unknown destination';
    }

    return `${destination.city}, ${destination.country}`;
  };

  const getHotelLabel = (hotelId: string | undefined | null) => {
    if (!hotelId) {
      return 'Not selected';
    }

    const hotel = hotelOptions.find(item => String(item.id) === String(hotelId));

    if (!hotel) {
      return 'Unknown hotel';
    }

    return hotel.name || 'Unnamed hotel';
  };

  const getFlightLabel = (flightId: string | undefined | null) => {
    if (!flightId) {
      return 'Not selected';
    }

    const flight = flightOptions.find(item => String(item.id) === String(flightId));

    if (!flight) {
      return 'Unknown flight';
    }

    return `${flight.airlineName || 'Unnamed airline'} from ${flight.originAirport || 'unknown origin'}`;
  };


  const getFlightById = (flightId: string | undefined | null) => {
    if (!flightId) {
      return undefined;
    }

    return flightOptions.find(item => String(item.id) === String(flightId));
  };

  const getHotelById = (hotelId: string | undefined | null) => {
    if (!hotelId) {
      return undefined;
    }

    return hotelOptions.find(item => String(item.id) === String(hotelId));
  };

  const inferDestinationId = (
    destinationId?: string | null,
    hotelId?: string | null,
    flightId?: string | null
  ) => {
    const selectedFlight = getFlightById(flightId);
    const selectedHotel = getHotelById(hotelId);

    if (selectedFlight?.destinationId) {
      return String(selectedFlight.destinationId);
    }

    if (selectedHotel?.destinationId) {
      return String(selectedHotel.destinationId);
    }

    return destinationId ? String(destinationId) : '';
  };

  const getDestinationMismatchMessage = (
    hotelId?: string | null,
    flightId?: string | null
  ) => {
    const selectedFlight = getFlightById(flightId);
    const selectedHotel = getHotelById(hotelId);

    if (
      selectedFlight?.destinationId &&
      selectedHotel?.destinationId &&
      String(selectedFlight.destinationId) !== String(selectedHotel.destinationId)
    ) {
      return 'Hotel and flight must belong to the same destination.';
    }

    return '';
  };

  const isPackageFlightCancelled = (pkg: Partial<VacationPackage>) => {
    const selectedFlight = getFlightById(pkg.flightId);
    return Boolean(selectedFlight?.isCancelled);
  };

  const getEffectivePackageStatus = (pkg: Partial<VacationPackage>) => {
    if (isPackageFlightCancelled(pkg)) {
      return 'Inactive';
    }

    return pkg.status === 'Active' ? 'Active' : 'Inactive';
  };

  const getEffectivePackageStatusReason = (pkg: Partial<VacationPackage>) => {
    if (isPackageFlightCancelled(pkg)) {
      return 'Inactive (Cancelled flight)';
    }

    return getEffectivePackageStatus(pkg);
  };

  const updateFormWithHotel = (hotelId: string) => {
    setFormData(prev => {
      const selectedHotel = getHotelById(hotelId);
      const selectedFlight = getFlightById(prev.flightId);
      const nextDestinationId = inferDestinationId(
        selectedHotel?.destinationId || prev.destinationId,
        hotelId,
        prev.flightId
      );
      const forcedInactive = Boolean(selectedFlight?.isCancelled);

      return {
        ...prev,
        hotelId,
        destinationId: nextDestinationId,
        status: forcedInactive ? 'Inactive' : prev.status
      };
    });
  };

  const updateFormWithFlight = (flightId: string) => {
    setFormData(prev => {
      const selectedFlight = getFlightById(flightId);
      const nextDestinationId = inferDestinationId(
        selectedFlight?.destinationId || prev.destinationId,
        prev.hotelId,
        flightId
      );

      return {
        ...prev,
        flightId,
        destinationId: nextDestinationId,
        status: selectedFlight?.isCancelled ? 'Inactive' : prev.status
      };
    });
  };

  const updateFormWithDestination = (destinationId: string) => {
    setFormData(prev => ({
      ...prev,
      destinationId
    }));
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

      const message =
        data?.detail ||
        data?.error ||
        data?.message ||
        `Request failed with status ${response.status}`;

      if (
        message.includes('duplicate key') ||
        message.includes('unique constraint') ||
        message.includes('already exists')
      ) {
        return 'This package already exists. Please use a different package name.';
      }

      if (
        message.includes('still referenced') ||
        message.includes('violates foreign key constraint') ||
        message.includes('referenced from table')
      ) {
        return 'Cannot delete this package because it is connected to existing bookings or payments. Delete or update the related records first.';
      }

      return message;
    } catch {
      return `Request failed with status ${response.status}`;
    }
  };

  const clearForm = () => {
    setFormData(emptyForm);
    setSelectedId(null);
    setOriginalSelectedPackageName('');
  };

  const resetListView = () => {
    setSearchQuery('');
    setDestinationFilter('All');
    setStatusFilter('All');
    setCurrentPage(1);
    setPageInput('');
  };

  const clearFilters = () => {
    setSearchQuery('');
    setDestinationFilter('All');
    setStatusFilter('All');
    setSortOption('row');
    setSortDirection('asc');
    setCurrentPage(1);
    setPageInput('');
    showToast('Filters and sorting cleared.', 'info');
  };

  const loadDestinationsFromDatabase = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/destinations');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbDestination[] = await response.json();
      setDbDestinations(data.map(mapDbDestinationToFrontend));
    } catch (error) {
      console.error('Error loading destinations for packages:', error);
    }
  };

  const loadHotelsFromDatabase = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/hotels');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbHotel[] = await response.json();
      setDbHotels(data.map(mapDbHotelToFrontend));
    } catch (error) {
      console.error('Error loading hotels for packages:', error);
    }
  };

  const loadFlightsFromDatabase = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/flights');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbFlight[] = await response.json();
      setDbFlights(data.map(mapDbFlightToFrontend));
    } catch (error) {
      console.error('Error loading flights for packages:', error);
    }
  };

  const loadPackagesFromDatabase = async (showSuccessMessage = false) => {
    try {
      setIsSaving(true);

      const response = await fetch('http://localhost:5000/api/vacationpackages');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbPackage[] = await response.json();
      const mappedPackages = data.map(mapDbPackageToFrontend);

      setPackages(mappedPackages);
      setHasLoadedFromDb(true);
      setCurrentPage(1);
      setPageInput('');
      clearForm();

      if (showSuccessMessage) {
        showToast('Vacation packages refreshed from database.', 'success');
      }
    } catch (error) {
      console.error('Error loading packages:', error);
      setHasLoadedFromDb(true);
      showToast(error instanceof Error ? error.message : 'Failed to load packages from database.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    loadDestinationsFromDatabase();
    loadHotelsFromDatabase();
    loadFlightsFromDatabase();
    loadPackagesFromDatabase(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;

      setFormData(prev => ({
        ...prev,
        status: checked ? 'Active' : 'Inactive'
      }));

      return;
    }

    if (name === 'price' || name === 'durationDays') {
      if (value === '') {
        setFormData(prev => ({
          ...prev,
          [name]: undefined
        }));
        return;
      }

      let numericValue = Number(value);

      if (Number.isNaN(numericValue)) {
        numericValue = 0;
      }

      if (numericValue < 0) {
        numericValue = 0;
      }

      setFormData(prev => ({
        ...prev,
        [name]: numericValue
      }));

      return;
    }

    if (name === 'startDate' || name === 'endDate') {
      setFormData(prev => {
        const nextForm = {
          ...prev,
          [name]: value
        };

        const durationDays = calculateDurationDays(nextForm.startDate, nextForm.endDate);

        return {
          ...nextForm,
          durationDays
        };
      });

      return;
    }

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const buildPackageBody = () => {
    const destinationId = inferDestinationId(
      formData.destinationId,
      formData.hotelId,
      formData.flightId
    );
    const selectedFlight = getFlightById(formData.flightId);
    const canBeActive = formData.status === 'Active' && !selectedFlight?.isCancelled;

    return {
      packageName: cleanText(formData.packageName || formData.name),
      startDate: formData.startDate || null,
      endDate: formData.endDate || null,
      pricePerPerson: formData.price ?? null,
      hotelId: formData.hotelId || null,
      flightId: formData.flightId || null,
      destinationId: destinationId || null,
      description: cleanText(formData.description) || null,
      isActive: canBeActive
    };
  };

  const isDuplicatePackageName = (mode: 'add' | 'update') => {
    const packageName = normalizeText(formData.packageName || formData.name);

    if (!packageName) {
      return false;
    }

    if (mode === 'update') {
      const originalName = normalizeText(originalSelectedPackageName);

      if (packageName === originalName) {
        return false;
      }
    }

    return packages.some(pkg => {
      const existingName = normalizeText(pkg.packageName || pkg.name);
      const isDifferentRecord = String(pkg.id) !== String(selectedId);

      return existingName === packageName && isDifferentRecord;
    });
  };

  const validateForm = (mode: 'add' | 'update') => {
    if (!cleanText(formData.packageName || formData.name)) {
      showToast('Package name is required.', 'error');
      return false;
    }

    const inferredDestinationId = inferDestinationId(
      formData.destinationId,
      formData.hotelId,
      formData.flightId
    );

    if (!inferredDestinationId) {
      showToast('Destination is required. Choose a destination, hotel, or flight.', 'error');
      return false;
    }

    const mismatchMessage = getDestinationMismatchMessage(formData.hotelId, formData.flightId);

    if (mismatchMessage) {
      showToast(mismatchMessage, 'error');
      return false;
    }

    if (!formData.startDate) {
      showToast('Start date is required.', 'error');
      return false;
    }

    if (!formData.endDate) {
      showToast('End date is required.', 'error');
      return false;
    }

    if (formData.price === undefined) {
      showToast('Price per person is required.', 'error');
      return false;
    }

    if (formData.endDate < formData.startDate) {
      showToast('End date cannot be before start date.', 'error');
      return false;
    }

    if (formData.flightId) {
      const selectedFlight = flightOptions.find(flight => String(flight.id) === String(formData.flightId));

      if (selectedFlight?.isCancelled && formData.status === 'Active') {
        showToast('Selected flight is cancelled. This package cannot be active.', 'error');
        return false;
      }
    }

    if (isDuplicatePackageName(mode)) {
      showToast('This package name already exists. Please use a different package name.', 'error');
      return false;
    }

    return true;
  };

  const handleAdd = async () => {
    if (selectedId) {
      resetListView();
      showToast('You are editing an existing package. Click New Package before adding.', 'info');
      return;
    }

    if (!validateForm('add')) {
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch('http://localhost:5000/api/vacationpackages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildPackageBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const savedPackage: DbPackage = await response.json();
      const newPackage = mapDbPackageToFrontend(savedPackage);

      setPackages(prev => [...prev, newPackage]);

      clearForm();
      resetListView();
      setCurrentPage(1);

      showToast(`Package ${newPackage.packageName || newPackage.name} added successfully.`, 'success');
    } catch (error) {
      console.error('Error adding package:', error);
      resetListView();
      showToast(error instanceof Error ? error.message : 'Failed to add package.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadSelected = (pkg: VacationPackage) => {
    if (selectedId === pkg.id) {
      clearForm();
      showToast('Selection cleared.', 'info');
      return;
    }

    const packageName = cleanText(pkg.packageName || pkg.name);

    setSelectedId(pkg.id);
    setOriginalSelectedPackageName(packageName);

    setFormData({
      packageName,
      name: packageName,
      destinationId: pkg.destinationId || '',
      durationDays:
        pkg.durationDays === undefined || pkg.durationDays === null
          ? calculateDurationDays(pkg.startDate, pkg.endDate)
          : Number(pkg.durationDays),
      price:
        pkg.price === undefined || pkg.price === null
          ? undefined
          : Number(pkg.price),
      description: cleanText(pkg.description),
      startDate: formatDate(pkg.startDate),
      endDate: formatDate(pkg.endDate),
      hotelId: pkg.hotelId || '',
      flightId: pkg.flightId || '',
      status: getEffectivePackageStatus(pkg)
    });

    showToast(`Loaded ${packageName} for update.`, 'info');
  };

  const handleUpdate = async () => {
    if (!selectedId) {
      showToast('Click a package card first, then update.', 'info');
      return;
    }

    if (!validateForm('update')) {
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch(`http://localhost:5000/api/vacationpackages/${selectedId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildPackageBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const updatedDbPackage: DbPackage = await response.json();
      const updatedPackage = mapDbPackageToFrontend(updatedDbPackage);
      const updatedName = cleanText(updatedPackage.packageName || updatedPackage.name);

      setPackages(prev =>
        prev.map(pkg =>
          pkg.id === selectedId ? updatedPackage : pkg
        )
      );

      setSelectedId(updatedPackage.id);
      setOriginalSelectedPackageName(updatedName);

      setFormData({
        packageName: updatedName,
        name: updatedName,
        destinationId: updatedPackage.destinationId || '',
        durationDays:
          updatedPackage.durationDays === undefined || updatedPackage.durationDays === null
            ? calculateDurationDays(updatedPackage.startDate, updatedPackage.endDate)
            : Number(updatedPackage.durationDays),
        price:
          updatedPackage.price === undefined || updatedPackage.price === null
            ? undefined
            : Number(updatedPackage.price),
        description: cleanText(updatedPackage.description),
        startDate: formatDate(updatedPackage.startDate),
        endDate: formatDate(updatedPackage.endDate),
        hotelId: updatedPackage.hotelId || '',
        flightId: updatedPackage.flightId || '',
        status: updatedPackage.status === 'Inactive' ? 'Inactive' : 'Active'
      });

      showToast(`Package ${updatedName} updated successfully.`, 'success');
    } catch (error) {
      console.error('Error updating package:', error);
      resetListView();
      showToast(error instanceof Error ? error.message : 'Failed to update package.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const buildInactivePackageBody = (pkg: VacationPackage) => {
    return {
      packageName: cleanText(pkg.packageName || pkg.name),
      startDate: formatDate(pkg.startDate) || null,
      endDate: formatDate(pkg.endDate) || null,
      pricePerPerson: pkg.price ?? null,
      hotelId: pkg.hotelId || null,
      flightId: pkg.flightId || null,
      destinationId: inferDestinationId(pkg.destinationId, pkg.hotelId, pkg.flightId) || null,
      description: cleanText(pkg.description) || null,
      isActive: false
    };
  };

  const handleDelete = async () => {
    if (!selectedId) {
      showToast('Select a package card before setting it inactive.', 'info');
      return;
    }

    const packageToDeactivate = packages.find(pkg => String(pkg.id) === String(selectedId));

    if (!packageToDeactivate) {
      showToast('Selected package was not found.', 'error');
      return;
    }

    if (packageToDeactivate.status === 'Inactive') {
      showToast('This package is already inactive.', 'info');
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch(`http://localhost:5000/api/vacationpackages/${selectedId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildInactivePackageBody(packageToDeactivate))
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const updatedDbPackage: DbPackage = await response.json();
      const inactivePackage = mapDbPackageToFrontend(updatedDbPackage);

      setPackages(prev =>
        prev.map(pkg =>
          String(pkg.id) === String(selectedId) ? inactivePackage : pkg
        )
      );

      setSelectedId(inactivePackage.id);
      setFormData(inactivePackage);

      showToast(
        `Package ${inactivePackage.packageName || inactivePackage.name || ''} was not deleted. It was marked as inactive.`,
        'success'
      );
    } catch (error) {
      console.error('Error setting package inactive:', error);
      showToast(error instanceof Error ? error.message : 'Failed to set package inactive.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const visiblePackages = hasLoadedFromDb ? packages : [];

  const uniqueDestinations = useMemo(() => {
    return destinationOptions
      .map(destination => ({
        id: String(destination.id),
        label: `${destination.city}, ${destination.country}`
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [destinationOptions]);

  const activeFlightOptions = useMemo(() => {
    const selectedFlightId = String(formData.flightId || '');

    return flightOptions.filter(flight => {
      const isSelected = selectedFlightId && String(flight.id) === selectedFlightId;

      return !flight.isCancelled || Boolean(isSelected);
    });
  }, [flightOptions, formData.flightId]);

  const destinationSelectOptions = useMemo<SelectOption[]>(() => {
    return destinationOptions
      .map(destination => ({
        value: String(destination.id),
        label: `${destination.city}, ${destination.country}`,
        helper: `Destination ID: ${destination.id}`
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [destinationOptions]);

  const hotelSelectOptions = useMemo<SelectOption[]>(() => {
    return hotelOptions
      .map(hotel => ({
        value: String(hotel.id),
        label: hotel.name || 'Unnamed hotel',
        helper: getDestinationLabel(hotel.destinationId)
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [hotelOptions, destinationOptions]);

  const flightSelectOptions = useMemo<SelectOption[]>(() => {
    return activeFlightOptions
      .map(flight => ({
        value: String(flight.id),
        label: `${flight.airlineName || 'Unnamed airline'} from ${flight.originAirport || 'unknown origin'}`,
        helper: `${getDestinationLabel(flight.destinationId)}${flight.isCancelled ? ' • Cancelled - not available for new packages' : ''}`,
        disabled: Boolean(flight.isCancelled)
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [activeFlightOptions, destinationOptions]);

  const destinationFilterOptions = useMemo<SelectOption[]>(() => {
    return uniqueDestinations.map(destination => ({
      value: destination.id,
      label: destination.label
    }));
  }, [uniqueDestinations]);

  const processedPackages = useMemo(() => {
    const searchVal = searchQuery.toLowerCase().trim();

    const withRows = visiblePackages.map((pkg, index) => {
      const packageName = pkg.packageName || pkg.name || '';
      const effectiveDestinationId = inferDestinationId(pkg.destinationId, pkg.hotelId, pkg.flightId);
      const destinationLabel = getDestinationLabel(effectiveDestinationId);
      const hotelLabel = getHotelLabel(pkg.hotelId);
      const flightLabel = getFlightLabel(pkg.flightId);
      const status = getEffectivePackageStatus(pkg);
      const statusReason = getEffectivePackageStatusReason(pkg);

      return {
        pkg,
        rowNumber: index + 1,
        packageName,
        destinationLabel,
        hotelLabel,
        flightLabel,
        status,
        statusReason,
        effectiveDestinationId
      };
    });

    const filtered = withRows.filter(item => {
      const pkg = item.pkg;

      const searchableText = [
        item.rowNumber,
        item.packageName,
        item.destinationLabel,
        item.hotelLabel,
        item.flightLabel,
        pkg.startDate,
        pkg.endDate,
        pkg.durationDays,
        pkg.price,
        pkg.description,
        item.status
      ]
        .join(' ')
        .toLowerCase();

      const matchesSearch = searchableText.includes(searchVal);

      const matchesDestination =
        destinationFilter === 'All' ||
        String(item.effectiveDestinationId || '') === destinationFilter;

      const matchesStatus =
        statusFilter === 'All' ||
        item.status === statusFilter;

      return matchesSearch && matchesDestination && matchesStatus;
    });

    if (sortOption === 'row' && sortDirection === 'asc') {
      return filtered;
    }

    const sorted = [...filtered].sort((a, b) => {
      const getValue = (item: typeof filtered[number]) => {
        const pkg = item.pkg;

        switch (sortOption) {
          case 'row':
            return item.rowNumber;
          case 'packageName':
            return item.packageName.toLowerCase();
          case 'destination':
            return item.destinationLabel.toLowerCase();
          case 'hotel':
            return item.hotelLabel.toLowerCase();
          case 'flight':
            return item.flightLabel.toLowerCase();
          case 'startDate':
            return formatDate(pkg.startDate);
          case 'endDate':
            return formatDate(pkg.endDate);
          case 'price':
            return Number(pkg.price ?? 0);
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
    visiblePackages,
    searchQuery,
    destinationFilter,
    statusFilter,
    sortOption,
    sortDirection,
    destinationOptions,
    hotelOptions,
    flightOptions
  ]);

  const totalPages = Math.ceil(processedPackages.length / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const indexOfLastPackage = safeCurrentPage * itemsPerPage;
  const indexOfFirstPackage = indexOfLastPackage - itemsPerPage;
  const currentPackages = processedPackages.slice(indexOfFirstPackage, indexOfLastPackage);

  const totalPackages = visiblePackages.length;
  const activePackages = visiblePackages.filter(pkg => getEffectivePackageStatus(pkg) === 'Active').length;
  const inactivePackages = totalPackages - activePackages;
  const averagePrice =
    totalPackages === 0
      ? 0
      : visiblePackages.reduce((sum, pkg) => sum + Number(pkg.price || 0), 0) / totalPackages;

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
    setPageInput('');
  };

  const handleDestinationFilterChange = (value: string) => {
    setDestinationFilter(value);
    setCurrentPage(1);
    setPageInput('');
  };

  const handleStatusFilterChange = (value: 'All' | 'Active' | 'Inactive') => {
    setStatusFilter(value);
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

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className={`fixed top-4 right-4 z-50 text-white text-xs font-semibold py-3 px-5 rounded-xl shadow-2xl border border-gray-800 ${getToastClass()}`}>
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900 tracking-tight">
            Vacation Packages
          </h1>
          <p className="text-gray-500 text-xs mt-1">
            Search, filter, sort, add, update and delete real vacation packages from PostgreSQL.
          </p>
        </div>

        <div className="relative w-full md:w-96">
          <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-gray-400">
            <Search className="w-4 h-4" />
          </span>

          <input
            type="search"
            name="package-search-box"
            id="package-search-box"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search package, destination, hotel, flight..."
            autoComplete="new-password"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className="w-full pl-9 pr-4 py-2 border border-gray-200 bg-white rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 transition outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <div className="text-[10px] text-gray-400 font-bold uppercase">Total Packages</div>
          <div className="text-xl font-bold text-gray-900 mt-1">{totalPackages}</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <div className="text-[10px] text-gray-400 font-bold uppercase">Active</div>
          <div className="text-xl font-bold text-green-700 mt-1">{activePackages}</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <div className="text-[10px] text-gray-400 font-bold uppercase">Inactive</div>
          <div className="text-xl font-bold text-red-600 mt-1">{inactivePackages}</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <div className="text-[10px] text-gray-400 font-bold uppercase">Avg Price</div>
          <div className="text-xl font-bold text-gray-900 mt-1">${averagePrice.toFixed(0)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-6 lg:col-span-4 space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-gray-50">
            <span className="font-semibold text-sm text-gray-800 flex items-center space-x-1.5">
              <Compass className="w-4.5 h-4.5 text-blue-600" />
              <span>Configure Package</span>
            </span>

            <button
              onClick={clearForm}
              className="text-[10px] text-blue-600 hover:underline font-bold uppercase cursor-pointer"
            >
              New Package
            </button>
          </div>

          {!selectedId && (
            <div className="text-[11px] bg-gray-50 border border-gray-100 text-gray-500 rounded-lg px-3 py-2 font-semibold">
              New package mode. Fill the form and click Add Package.
            </div>
          )}

          {selectedId && (
            <div className="text-[11px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
              Update mode. Click the same card again or New Package to cancel selection.
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Package Name
            </label>
            <input
              type="text"
              name="packageName"
              value={formData.packageName || formData.name || ''}
              onChange={handleInputChange}
              placeholder="Enter package name"
              autoComplete="new-password"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Destination
            </label>
            <SearchableSelect
                value={String(formData.destinationId || '')}
                onChange={updateFormWithDestination}
                options={destinationSelectOptions}
                placeholder="Select destination"
                searchPlaceholder="Search destination..."
              />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Start Date
              </label>
              <input
                type="date"
                name="startDate"
                value={formData.startDate || ''}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none bg-white"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                End Date
              </label>
              <input
                type="date"
                name="endDate"
                value={formData.endDate || ''}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Duration Days
              </label>
              <input
                type="number"
                name="durationDays"
                value={formData.durationDays ?? ''}
                onChange={handleInputChange}
                placeholder="Auto from dates"
                autoComplete="new-password"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Price Per Person
              </label>
              <input
                type="number"
                name="price"
                value={formData.price ?? ''}
                onChange={handleInputChange}
                placeholder="Enter price"
                autoComplete="new-password"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Hotel
              </label>
              <SearchableSelect
                  value={String(formData.hotelId || '')}
                  onChange={updateFormWithHotel}
                  options={hotelSelectOptions}
                  placeholder="Select hotel"
                  searchPlaceholder="Search hotel..."
                />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Flight
              </label>
              <SearchableSelect
                  value={String(formData.flightId || '')}
                  onChange={updateFormWithFlight}
                  options={flightSelectOptions}
                  placeholder="Select flight"
                  searchPlaceholder="Search flight..."
                />
            </div>
          </div>

          <div className="flex items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-100">
            <div>
              <span className="block text-xs font-bold text-gray-800">
                Active Package
              </span>
              <span className="text-[10px] text-gray-500">
                Matches is_active in the database
              </span>
            </div>

            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                name="status"
                checked={formData.status === 'Active'}
                onChange={handleInputChange}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-green-600"></div>
            </label>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Description
            </label>
            <textarea
              name="description"
              rows={4}
              value={formData.description || ''}
              onChange={handleInputChange}
              placeholder="Enter package description"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none resize-none"
            />
          </div>

          <div className="flex space-x-3 pt-2">
            <button
              onClick={handleAdd}
              disabled={isSaving || Boolean(selectedId)}
              className="flex-1 bg-blue-600 text-white rounded-lg px-4 py-2.5 text-xs font-bold flex items-center justify-center space-x-2 hover:bg-blue-700 transition cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Add Package'}</span>
            </button>

            <button
              onClick={handleUpdate}
              disabled={isSaving || !selectedId}
              className="flex-1 bg-blue-100 border border-blue-200 text-blue-700 rounded-lg px-4 py-2.5 text-xs font-bold flex items-center justify-center space-x-2 hover:bg-blue-200 transition cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Update'}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-64">
                <SearchableSelect
                  value={destinationFilter === 'All' ? '' : destinationFilter}
                  onChange={(value) => handleDestinationFilterChange(value || 'All')}
                  options={destinationFilterOptions}
                  placeholder="All Destinations"
                  searchPlaceholder="Search destination filter..."
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => handleStatusFilterChange(e.target.value as 'All' | 'Active' | 'Inactive')}
                className="px-3 py-1.5 border border-gray-200 text-gray-700 text-xs font-semibold rounded-lg bg-white outline-none cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active Only</option>
                <option value="Inactive">Inactive Only</option>
              </select>

              <select
                value={sortOption}
                onChange={(e) => handleSortOptionChange(e.target.value as SortOption)}
                className="px-3 py-1.5 border border-gray-200 text-gray-700 text-xs font-semibold rounded-lg bg-white outline-none cursor-pointer"
              >
                <option value="row">Sort by Row</option>
                <option value="packageName">Sort by Package Name</option>
                <option value="destination">Sort by Destination</option>
                <option value="hotel">Sort by Hotel</option>
                <option value="flight">Sort by Flight</option>
                <option value="startDate">Sort by Start Date</option>
                <option value="endDate">Sort by End Date</option>
                <option value="price">Sort by Price</option>
                <option value="status">Sort by Status</option>
              </select>

              <select
                value={sortDirection}
                onChange={(e) => handleSortDirectionChange(e.target.value as SortDirection)}
                className="px-3 py-1.5 border border-gray-200 text-gray-700 text-xs font-semibold rounded-lg bg-white outline-none cursor-pointer"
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

            <button
              disabled={!selectedId || isSaving}
              onClick={handleDelete}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center space-x-1 border cursor-pointer transition ${
                selectedId
                  ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                  : 'bg-gray-50 text-gray-400 border-gray-100 cursor-not-allowed'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Set Inactive</span>
            </button>
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs flex items-center justify-between">
            <span className="font-semibold text-xs text-gray-700">
              Available Packages ({processedPackages.length})
            </span>

            <div className="text-[11px] text-gray-500 font-medium">
              100 cards per page
            </div>

            <div className="text-[11px] text-gray-500 font-medium">
              Showing {processedPackages.length === 0 ? 0 : indexOfFirstPackage + 1} - {Math.min(indexOfLastPackage, processedPackages.length)} of {processedPackages.length}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {!hasLoadedFromDb && (
              <div className="col-span-2 bg-white rounded-xl border border-gray-100 p-8 text-center text-gray-400 text-xs">
                Loading packages from database...
              </div>
            )}

            {hasLoadedFromDb && currentPackages.map(item => {
              const pkg = item.pkg;
              const isSelected = selectedId === pkg.id;
              const duration = pkg.durationDays ?? calculateDurationDays(pkg.startDate, pkg.endDate);
              const status = item.status;

              return (
                <div
                  key={pkg.id}
                  onClick={() => handleLoadSelected(pkg)}
                  className={`bg-white rounded-xl border transition p-5 flex flex-col justify-between hover:shadow-xs cursor-pointer ${
                    isSelected ? 'border-blue-600 ring-2 ring-blue-500/20 shadow-xs bg-blue-50/10' : 'border-gray-100'
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-start gap-3">
                      <div>
                        <span className="text-[9px] uppercase font-bold tracking-wider text-blue-600">
                          #{item.rowNumber}
                        </span>

                        <h3 className="font-display font-bold text-gray-900 text-sm mt-0.5">
                          {highlightSearch(item.packageName)}
                        </h3>
                      </div>

                      <span className="inline-flex items-center text-blue-700 bg-blue-100/70 border border-blue-200 px-2 py-0.5 rounded-md text-[10px] font-bold">
                        <Calendar className="w-2.5 h-2.5 mr-1 text-blue-600" />
                        {duration === undefined ? 'Duration: Not filled' : `${duration} days`}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1 text-[11px] text-gray-500 mt-2 font-medium">
                      <MapPin className="w-3.5 h-3.5 text-gray-400" />
                      <span>Destination: {highlightSearch(item.destinationLabel)}</span>
                    </div>

                    <div className="flex flex-col space-y-1 mt-2 text-[10px] text-gray-500 border-t border-gray-100 pt-2">
                      <div className="flex items-center space-x-1">
                        <Calendar className="w-3 h-3 text-gray-400" />
                        <span className="font-bold text-gray-400">Dates:</span>
                        <span>
                          {formatDate(pkg.startDate) || 'Not filled'} to {formatDate(pkg.endDate) || 'Not filled'}
                        </span>
                      </div>

                      <div className="flex items-center space-x-1">
                        <Building className="w-3 h-3 text-gray-400" />
                        <span className="font-bold text-gray-400">Hotel:</span>
                        <span className="text-gray-700 font-medium">
                          {highlightSearch(item.hotelLabel)}
                        </span>
                      </div>

                      <div className="flex items-center space-x-1">
                        <Plane className="w-3 h-3 text-gray-400" />
                        <span className="font-bold text-gray-400">Flight:</span>
                        <span className="text-gray-700 font-medium">
                          {highlightSearch(item.flightLabel)}
                        </span>
                      </div>

                      <div className="flex items-center space-x-1">
                        {status === 'Active' ? (
                          <CheckCircle className="w-3 h-3 text-green-600" />
                        ) : (
                          <XCircle className="w-3 h-3 text-red-500" />
                        )}
                        <span className="font-bold text-gray-400">Status:</span>
                        <span className={`font-bold uppercase ${status === 'Active' ? 'text-green-600' : 'text-red-500'}`}>
                          {item.statusReason}
                        </span>
                      </div>
                    </div>

                    <p className="text-gray-500 text-xs mt-3 leading-relaxed font-normal line-clamp-3">
                      <span className="font-bold text-gray-400">Description: </span>
                      {displayText(pkg.description)}
                    </p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-gray-50 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-gray-400 font-bold block uppercase tracking-wider">
                        Price Per Person
                      </span>
                      <span className="text-lg font-extrabold text-blue-600">
                        {pkg.price === undefined || pkg.price === null
                          ? 'Not filled'
                          : `$${Number(pkg.price).toFixed(2)}`}
                      </span>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleLoadSelected(pkg);
                      }}
                      className="px-3.5 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 text-xs font-semibold rounded-lg transition"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              );
            })}

            {hasLoadedFromDb && currentPackages.length === 0 && (
              <div className="col-span-2 bg-white rounded-xl border border-gray-100 p-8 text-center text-gray-400 text-xs">
                No packages found.
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-gray-100 p-4 flex flex-wrap items-center justify-between gap-3 text-[11px] text-gray-500 font-medium">
            <span>
              Page {safeCurrentPage} / {totalPages}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                disabled={safeCurrentPage === 1}
                onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                className="px-2.5 py-1 border border-gray-200 rounded-md hover:bg-gray-50 transition cursor-pointer disabled:opacity-40"
              >
                Prev
              </button>

              <button
                disabled={safeCurrentPage === totalPages}
                onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
                className="px-2.5 py-1 border border-gray-200 rounded-md hover:bg-gray-50 transition cursor-pointer disabled:opacity-40"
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
  );
}
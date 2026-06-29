import React, { useEffect, useMemo, useState } from 'react';
import {
  Plane,
  Search,
  Plus,
  Trash2,
  RefreshCw,
  MapPin,
  XCircle,
  CheckCircle
} from 'lucide-react';
import { Flight, Destination } from '../types';

interface FlightsViewProps {
  flights: Flight[];
  setFlights: React.Dispatch<React.SetStateAction<Flight[]>>;
  destinations: Destination[];
}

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

type DbDestination = {
  destination_id: number;
  country: string;
  city: string;
  description: string | null;
  popularity_score: number | string | null;
  best_season: string | null;
};

type SortOption =
  | 'row'
  | 'airline'
  | 'origin'
  | 'destination'
  | 'departureDate'
  | 'returnDate'
  | 'price'
  | 'availableSeats'
  | 'status';

type SortDirection = 'asc' | 'desc';

export default function FlightsView({ flights, setFlights, destinations }: FlightsViewProps) {
  const emptyForm: Partial<Flight> = {
    airlineName: '',
    originAirport: '',
    departureDate: '',
    returnDate: '',
    price: undefined,
    availableSeats: undefined,
    destinationId: '',
    isCancelled: false
  };

  const [formData, setFormData] = useState<Partial<Flight>>(emptyForm);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [originSearchQuery, setOriginSearchQuery] = useState('');
  const [showOriginResults, setShowOriginResults] = useState(false);
  const [destinationSearchQuery, setDestinationSearchQuery] = useState('');
  const [showDestinationResults, setShowDestinationResults] = useState(false);

  const [dbDestinations, setDbDestinations] = useState<Destination[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [destinationFilter, setDestinationFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Cancelled'>('All');
  const [sortOption, setSortOption] = useState<SortOption>('row');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');
  const [isSaving, setIsSaving] = useState(false);
  const [hasLoadedFromDb, setHasLoadedFromDb] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('');

  const itemsPerPage = 1000;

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

  const destinationOptions = dbDestinations.length > 0 ? dbDestinations : destinations;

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

  const getDestinationSearchLabel = (destination: Destination) => {
    return `${destination.city}, ${destination.country}`;
  };

  const destinationSearchResults = useMemo(() => {
    const search = destinationSearchQuery.toLowerCase().trim();

    return destinationOptions
      .filter(destination => {
        const label = getDestinationSearchLabel(destination);

        return [
          destination.id,
          destination.city,
          destination.country,
          label
        ]
          .join(' ')
          .toLowerCase()
          .includes(search);
      })
      .sort((a, b) => getDestinationSearchLabel(a).localeCompare(getDestinationSearchLabel(b)))
      .slice(0, 80);
  }, [destinationOptions, destinationSearchQuery]);

  const originSearchResults = useMemo(() => {
    const search = originSearchQuery.toLowerCase().trim();

    return destinationOptions
      .filter(destination => {
        const label = getDestinationSearchLabel(destination);

        return [
          destination.id,
          destination.city,
          destination.country,
          label
        ]
          .join(' ')
          .toLowerCase()
          .includes(search);
      })
      .sort((a, b) => getDestinationSearchLabel(a).localeCompare(getDestinationSearchLabel(b)))
      .slice(0, 80);
  }, [destinationOptions, originSearchQuery]);

  const selectOriginDestination = (destination: Destination) => {
    const label = getDestinationSearchLabel(destination);

    setFormData(prev => ({
      ...prev,
      originAirport: label
    }));

    setOriginSearchQuery(label);
    setShowOriginResults(false);
  };

  const selectFlightDestination = (destination: Destination) => {
    const label = getDestinationSearchLabel(destination);

    setFormData(prev => ({
      ...prev,
      destinationId: String(destination.id)
    }));

    setDestinationSearchQuery(label);
    setShowDestinationResults(false);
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
        return 'This flight already exists. Please use different flight details.';
      }

      if (
        message.includes('still referenced') ||
        message.includes('violates foreign key constraint') ||
        message.includes('referenced from table')
      ) {
        return 'Cannot delete this flight because it is connected to existing packages or bookings. Delete or update the related records first.';
      }

      return message;
    } catch {
      return `Request failed with status ${response.status}`;
    }
  };

  const clearForm = () => {
    setFormData(emptyForm);
    setSelectedId(null);
    setOriginSearchQuery('');
    setShowOriginResults(false);
    setDestinationSearchQuery('');
    setShowDestinationResults(false);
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
      const mappedDestinations = data.map(mapDbDestinationToFrontend);
      setDbDestinations(mappedDestinations);
    } catch (error) {
      console.error('Error loading destinations for flights:', error);
    }
  };

  const loadFlightsFromDatabase = async (showSuccessMessage = false) => {
    try {
      setIsSaving(true);

      const response = await fetch('http://localhost:5000/api/flights');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbFlight[] = await response.json();
      const mappedFlights = data.map(mapDbFlightToFrontend);

      setFlights(mappedFlights);
      setHasLoadedFromDb(true);
      setCurrentPage(1);
      setPageInput('');
      clearForm();

      if (showSuccessMessage) {
        showToast('Flights refreshed from database.', 'success');
      }
    } catch (error) {
      console.error('Error loading flights:', error);
      setHasLoadedFromDb(true);
      showToast(error instanceof Error ? error.message : 'Failed to load flights from database.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    loadDestinationsFromDatabase();
    loadFlightsFromDatabase(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;

      setFormData(prev => ({
        ...prev,
        [name]: checked
      }));

      return;
    }

    if (name === 'price' || name === 'availableSeats') {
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

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const buildFlightBody = () => {
    return {
      airline: cleanText(formData.airlineName),
      origin: cleanText(formData.originAirport),
      departureDate: formData.departureDate || null,
      returnDate: formData.returnDate || null,
      price: formData.price ?? null,
      destinationId: formData.destinationId || null,
      seatsAvailable: formData.availableSeats ?? null,
      isCancelled: Boolean(formData.isCancelled)
    };
  };

  const isDuplicateFlight = () => {
    const airline = normalizeText(formData.airlineName);
    const origin = normalizeText(formData.originAirport);
    const destinationId = String(formData.destinationId || '');
    const departureDate = formData.departureDate || '';
    const returnDate = formData.returnDate || '';

    if (!airline || !origin || !destinationId || !departureDate || !returnDate) {
      return false;
    }

    return flights.some(flight => {
      const sameAirline = normalizeText(flight.airlineName) === airline;
      const sameOrigin = normalizeText(flight.originAirport) === origin;
      const sameDestination = String(flight.destinationId || '') === destinationId;
      const sameDeparture = formatDate(flight.departureDate) === departureDate;
      const sameReturn = formatDate(flight.returnDate) === returnDate;
      const isDifferentRecord = String(flight.id) !== String(selectedId);

      return (
        sameAirline &&
        sameOrigin &&
        sameDestination &&
        sameDeparture &&
        sameReturn &&
        isDifferentRecord
      );
    });
  };

  const validateForm = () => {
    if (!cleanText(formData.airlineName)) {
      showToast('Airline is required.', 'error');
      return false;
    }

    if (!cleanText(formData.originAirport)) {
      showToast('Origin is required.', 'error');
      return false;
    }

    if (!formData.destinationId) {
      showToast('Destination is required.', 'error');
      return false;
    }

    if (!formData.departureDate) {
      showToast('Departure date is required.', 'error');
      return false;
    }

    if (!formData.returnDate) {
      showToast('Return date is required.', 'error');
      return false;
    }

    if (formData.price === undefined) {
      showToast('Price is required.', 'error');
      return false;
    }

    if (formData.returnDate < formData.departureDate) {
      showToast('Return date cannot be before departure date.', 'error');
      return false;
    }

    if (isDuplicateFlight()) {
      showToast('This flight already exists with the same airline, origin, destination and dates.', 'error');
      return false;
    }

    return true;
  };

  const handleAdd = async () => {
    if (selectedId) {
      resetListView();
      showToast('You are editing an existing flight. Click New Flight before adding.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch('http://localhost:5000/api/flights', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildFlightBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const savedFlight: DbFlight = await response.json();
      const newFlight = mapDbFlightToFrontend(savedFlight);

      setFlights(prev => [...prev, newFlight]);

      clearForm();
      resetListView();
      setCurrentPage(1);

      showToast(`Flight ${newFlight.airlineName} added successfully.`, 'success');
    } catch (error) {
      console.error('Error adding flight:', error);
      resetListView();
      showToast(error instanceof Error ? error.message : 'Failed to add flight.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadSelected = (flight: Flight) => {
    if (selectedId === flight.id) {
      clearForm();
      showToast('Selection cleared.', 'info');
      return;
    }

    setSelectedId(flight.id);

    setFormData({
      airlineName: cleanText(flight.airlineName),
      originAirport: cleanText(flight.originAirport),
      departureDate: formatDate(flight.departureDate),
      returnDate: formatDate(flight.returnDate),
      price:
        flight.price === undefined || flight.price === null
          ? undefined
          : Number(flight.price),
      availableSeats:
        flight.availableSeats === undefined || flight.availableSeats === null
          ? undefined
          : Number(flight.availableSeats),
      destinationId: flight.destinationId || '',
      isCancelled: Boolean(flight.isCancelled)
    });

    setOriginSearchQuery(cleanText(flight.originAirport));
    setDestinationSearchQuery(flight.destinationId ? getDestinationLabel(flight.destinationId) : '');
    setShowOriginResults(false);
    setShowDestinationResults(false);

    showToast(`Loaded ${flight.airlineName} for update.`, 'info');
  };

  const handleUpdate = async () => {
    if (!selectedId) {
      showToast('Click a flight row first, then update.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch(`http://localhost:5000/api/flights/${selectedId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildFlightBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const updatedDbFlight: DbFlight = await response.json();
      const updatedFlight = mapDbFlightToFrontend(updatedDbFlight);

      setFlights(prev =>
        prev.map(flight =>
          flight.id === selectedId ? updatedFlight : flight
        )
      );

      setSelectedId(updatedFlight.id);
      setFormData(updatedFlight);
      setOriginSearchQuery(cleanText(updatedFlight.originAirport));
      setDestinationSearchQuery(updatedFlight.destinationId ? getDestinationLabel(updatedFlight.destinationId) : '');
      setShowOriginResults(false);
      setShowDestinationResults(false);

      showToast(`Flight ${updatedFlight.airlineName} updated successfully.`, 'success');
    } catch (error) {
      console.error('Error updating flight:', error);
      resetListView();
      showToast(error instanceof Error ? error.message : 'Failed to update flight.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const buildCancelFlightBody = (flight: Flight) => {
    return {
      airline: cleanText(flight.airlineName),
      origin: cleanText(flight.originAirport),
      departureDate: formatDate(flight.departureDate) || null,
      returnDate: formatDate(flight.returnDate) || null,
      price: flight.price ?? null,
      destinationId: flight.destinationId || null,
      seatsAvailable: flight.availableSeats ?? null,
      isCancelled: true
    };
  };

  const handleDelete = async () => {
    if (!selectedId) {
      showToast('Select a flight row before cancelling.', 'info');
      return;
    }

    const flightToCancel = flights.find(flight => String(flight.id) === String(selectedId));

    if (!flightToCancel) {
      showToast('Selected flight was not found.', 'error');
      return;
    }

    if (flightToCancel.isCancelled) {
      showToast('This flight is already cancelled.', 'info');
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch(`http://localhost:5000/api/flights/${selectedId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildCancelFlightBody(flightToCancel))
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const updatedDbFlight: DbFlight = await response.json();
      const cancelledFlight = mapDbFlightToFrontend(updatedDbFlight);

      setFlights(prev =>
        prev.map(flight =>
          String(flight.id) === String(selectedId) ? cancelledFlight : flight
        )
      );

      setSelectedId(cancelledFlight.id);
      setFormData(cancelledFlight);
      setOriginSearchQuery(cleanText(cancelledFlight.originAirport));
      setDestinationSearchQuery(cancelledFlight.destinationId ? getDestinationLabel(cancelledFlight.destinationId) : '');
      setShowOriginResults(false);
      setShowDestinationResults(false);

      showToast(`Flight ${cancelledFlight.airlineName} was not deleted. It was marked as cancelled.`, 'success');
    } catch (error) {
      console.error('Error cancelling flight:', error);
      showToast(error instanceof Error ? error.message : 'Failed to cancel flight.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const visibleFlights = hasLoadedFromDb ? flights : [];

  const uniqueDestinations = useMemo(() => {
    const destinationIds = visibleFlights
      .map(flight => flight.destinationId)
      .filter(Boolean);

    const uniqueIds = Array.from(new Set(destinationIds));

    return uniqueIds
      .map(id => ({
        id: String(id),
        label: getDestinationLabel(String(id))
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [visibleFlights, destinationOptions]);

  const processedFlights = useMemo(() => {
    const searchVal = searchQuery.toLowerCase().trim();

    const withRows = visibleFlights.map((flight, index) => ({
      flight,
      rowNumber: index + 1,
      destinationLabel: getDestinationLabel(flight.destinationId),
      status: flight.isCancelled ? 'Cancelled' : 'Active'
    }));

    const filtered = withRows.filter(item => {
      const flight = item.flight;

      const searchableText = [
        item.rowNumber,
        flight.airlineName,
        flight.originAirport,
        item.destinationLabel,
        flight.departureDate,
        flight.returnDate,
        flight.price,
        flight.availableSeats,
        item.status
      ]
        .join(' ')
        .toLowerCase();

      const matchesSearch = searchableText.includes(searchVal);

      const matchesDestination =
        destinationFilter === 'All' ||
        String(flight.destinationId || '') === destinationFilter;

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
        const flight = item.flight;

        switch (sortOption) {
          case 'row':
            return item.rowNumber;
          case 'airline':
            return cleanText(flight.airlineName).toLowerCase();
          case 'origin':
            return cleanText(flight.originAirport).toLowerCase();
          case 'destination':
            return item.destinationLabel.toLowerCase();
          case 'departureDate':
            return formatDate(flight.departureDate);
          case 'returnDate':
            return formatDate(flight.returnDate);
          case 'price':
            return Number(flight.price ?? 0);
          case 'availableSeats':
            return Number(flight.availableSeats ?? 0);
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
  }, [visibleFlights, searchQuery, destinationFilter, statusFilter, sortOption, sortDirection, destinationOptions]);

  const totalPages = Math.ceil(processedFlights.length / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const indexOfLastFlight = safeCurrentPage * itemsPerPage;
  const indexOfFirstFlight = indexOfLastFlight - itemsPerPage;
  const currentFlights = processedFlights.slice(indexOfFirstFlight, indexOfLastFlight);

  const totalFlights = visibleFlights.length;
  const cancelledFlights = visibleFlights.filter(flight => flight.isCancelled).length;
  const activeFlights = totalFlights - cancelledFlights;
  const averagePrice =
    totalFlights === 0
      ? 0
      : visibleFlights.reduce((sum, flight) => sum + Number(flight.price || 0), 0) / totalFlights;
  const totalSeats = visibleFlights.reduce((sum, flight) => sum + Number(flight.availableSeats || 0), 0);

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

  const handleStatusFilterChange = (value: 'All' | 'Active' | 'Cancelled') => {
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
            Flights Management
          </h1>
          <p className="text-gray-500 text-xs mt-1">
            Search, filter, sort, add, update and delete real flights from PostgreSQL.
          </p>
        </div>

        <div className="relative w-full md:w-96">
          <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-gray-400">
            <Search className="w-4 h-4" />
          </span>

          <input
            type="search"
            name="flight-search-box"
            id="flight-search-box"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search by airline, origin, destination, date..."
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
          <div className="text-[10px] text-gray-400 font-bold uppercase">Total Flights</div>
          <div className="text-xl font-bold text-gray-900 mt-1">{totalFlights}</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <div className="text-[10px] text-gray-400 font-bold uppercase">Active</div>
          <div className="text-xl font-bold text-gray-900 mt-1">{activeFlights}</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <div className="text-[10px] text-gray-400 font-bold uppercase">Cancelled</div>
          <div className="text-xl font-bold text-red-600 mt-1">{cancelledFlights}</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <div className="text-[10px] text-gray-400 font-bold uppercase">Avg Price / Seats</div>
          <div className="text-xl font-bold text-gray-900 mt-1">
            ${averagePrice.toFixed(0)} / {totalSeats}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-6 lg:col-span-4 space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-gray-50">
            <div className="flex items-center space-x-2 text-blue-600 font-semibold text-sm">
              <Plane className="w-4 h-4" />
              <span>Flight Details</span>
            </div>

            <button
              onClick={clearForm}
              className="text-[10px] text-blue-600 hover:underline font-bold uppercase cursor-pointer"
            >
              New Flight
            </button>
          </div>

          {!selectedId && (
            <div className="text-[11px] bg-gray-50 border border-gray-100 text-gray-500 rounded-lg px-3 py-2 font-semibold">
              New flight mode. Fill the form and click Add Flight.
            </div>
          )}

          {selectedId && (
            <div className="text-[11px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
              Update mode. Click the same row again or New Flight to cancel selection.
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Airline
            </label>
            <input
              type="text"
              name="airlineName"
              value={formData.airlineName || ''}
              onChange={handleInputChange}
              placeholder="Enter airline"
              autoComplete="new-password"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
            />
          </div>

          <div className="relative">
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Origin
            </label>

            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-400" />

              <input
                type="search"
                value={originSearchQuery}
                onChange={(e) => {
                  const value = e.target.value;
                  setOriginSearchQuery(value);
                  setShowOriginResults(true);
                  setFormData(prev => ({
                    ...prev,
                    originAirport: value
                  }));
                }}
                onFocus={() => setShowOriginResults(true)}
                placeholder="Search origin from destinations..."
                autoComplete="new-password"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none bg-white"
              />
            </div>

            {showOriginResults && (
              <div className="absolute z-40 mt-1 w-full max-h-64 overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-xl">
                {originSearchResults.length > 0 ? (
                  originSearchResults.map(destination => (
                    <button
                      key={destination.id}
                      type="button"
                      onClick={() => selectOriginDestination(destination)}
                      className="w-full text-left px-3 py-2 hover:bg-blue-50 border-b border-gray-50 last:border-b-0"
                    >
                      <div className="text-xs font-bold text-gray-900">
                        {destination.city}, {destination.country}
                      </div>
                      <div className="text-[10px] text-gray-500 mt-0.5">
                        Origin will be saved as text.
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="px-3 py-3 text-xs text-gray-400">
                    No matching origin found.
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="relative">
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Destination
            </label>

            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-400" />

              <input
                type="search"
                value={destinationSearchQuery}
                onChange={(e) => {
                  setDestinationSearchQuery(e.target.value);
                  setShowDestinationResults(true);
                  setFormData(prev => ({
                    ...prev,
                    destinationId: ''
                  }));
                }}
                onFocus={() => setShowDestinationResults(true)}
                placeholder="Search destination..."
                autoComplete="new-password"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none bg-white"
              />
            </div>

            {showDestinationResults && (
              <div className="absolute z-40 mt-1 w-full max-h-64 overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-xl">
                {destinationSearchResults.length > 0 ? (
                  destinationSearchResults.map(destination => (
                    <button
                      key={destination.id}
                      type="button"
                      onClick={() => selectFlightDestination(destination)}
                      className="w-full text-left px-3 py-2 hover:bg-blue-50 border-b border-gray-50 last:border-b-0"
                    >
                      <div className="text-xs font-bold text-gray-900">
                        {destination.city}, {destination.country}
                      </div>
                      <div className="text-[10px] text-gray-500 mt-0.5">
                        Destination ID: {destination.id}
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="px-3 py-3 text-xs text-gray-400">
                    No matching destination found.
                  </div>
                )}
              </div>
            )}

            {formData.destinationId && (
              <div className="mt-2 text-[10px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
                Selected destination: {getDestinationLabel(formData.destinationId)}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Departure Date
              </label>
              <input
                type="date"
                name="departureDate"
                value={formData.departureDate || ''}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-700 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Return Date
              </label>
              <input
                type="date"
                name="returnDate"
                value={formData.returnDate || ''}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-700 outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Price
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

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Available Seats
              </label>
              <input
                type="number"
                name="availableSeats"
                value={formData.availableSeats ?? ''}
                onChange={handleInputChange}
                placeholder="Enter seats"
                autoComplete="new-password"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-100">
            <div>
              <span className="block text-xs font-bold text-gray-800">
                Cancelled Flight
              </span>
              <span className="text-[10px] text-gray-500">
                Matches is_cancelled in the database
              </span>
            </div>

            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                name="isCancelled"
                checked={Boolean(formData.isCancelled)}
                onChange={handleInputChange}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-red-500"></div>
            </label>
          </div>

          <div className="flex space-x-3 pt-2">
            <button
              onClick={handleAdd}
              disabled={isSaving || Boolean(selectedId)}
              className="flex-1 bg-blue-600 text-white rounded-lg px-4 py-2.5 text-xs font-bold flex items-center justify-center space-x-2 hover:bg-blue-700 transition cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Add Flight'}</span>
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

        <div className="space-y-4 lg:col-span-8">
          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={destinationFilter}
                onChange={(e) => handleDestinationFilterChange(e.target.value)}
                className="px-3 py-1.5 border border-gray-200 text-gray-700 text-xs font-semibold rounded-lg bg-white outline-none cursor-pointer"
              >
                <option value="All">All Destinations</option>
                {uniqueDestinations.map(destination => (
                  <option key={destination.id} value={destination.id}>
                    {destination.label}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => handleStatusFilterChange(e.target.value as 'All' | 'Active' | 'Cancelled')}
                className="px-3 py-1.5 border border-gray-200 text-gray-700 text-xs font-semibold rounded-lg bg-white outline-none cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active Only</option>
                <option value="Cancelled">Cancelled Only</option>
              </select>

              <select
                value={sortOption}
                onChange={(e) => handleSortOptionChange(e.target.value as SortOption)}
                className="px-3 py-1.5 border border-gray-200 text-gray-700 text-xs font-semibold rounded-lg bg-white outline-none cursor-pointer"
              >
                <option value="row">Sort by Row</option>
                <option value="airline">Sort by Airline</option>
                <option value="origin">Sort by Origin</option>
                <option value="destination">Sort by Destination</option>
                <option value="departureDate">Sort by Departure</option>
                <option value="returnDate">Sort by Return</option>
                <option value="price">Sort by Price</option>
                <option value="availableSeats">Sort by Seats</option>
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
              <span>Cancel Selected</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
            <div className="overflow-x-auto max-h-[620px] overflow-y-auto">
              <table className="w-full text-left text-xs min-w-[1200px]">
                <thead className="bg-gray-50 text-gray-400 uppercase text-[10px] tracking-wider font-bold sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-3 w-10"></th>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Airline</th>
                    <th className="px-4 py-3">Origin</th>
                    <th className="px-4 py-3">Destination</th>
                    <th className="px-4 py-3">Departure</th>
                    <th className="px-4 py-3">Return</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Seats</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 font-medium">
                  {!hasLoadedFromDb && (
                    <tr>
                      <td colSpan={10} className="text-center py-10 text-gray-400">
                        Loading flights from database...
                      </td>
                    </tr>
                  )}

                  {hasLoadedFromDb && currentFlights.map((item) => {
                    const flight = item.flight;
                    const isSelected = selectedId === flight.id;
                    const status = flight.isCancelled ? 'Cancelled' : 'Active';

                    return (
                      <tr
                        key={flight.id}
                        onClick={() => handleLoadSelected(flight)}
                        className={`hover:bg-gray-50/50 cursor-pointer transition ${isSelected ? 'bg-blue-50/60' : ''}`}
                      >
                        <td
                          className="px-4 py-4 text-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLoadSelected(flight);
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleLoadSelected(flight)}
                            className="rounded text-blue-600 focus:ring-blue-400 w-3.5 h-3.5"
                          />
                        </td>

                        <td className="px-4 py-4 text-gray-500 font-bold">
                          {highlightSearch(item.rowNumber)}
                        </td>

                        <td className="px-4 py-4 font-bold text-gray-900">
                          <div className="flex items-center space-x-2">
                            <span className="p-1 bg-blue-50 text-blue-600 rounded">
                              <Plane className="w-3.5 h-3.5" />
                            </span>
                            <span>{highlightSearch(flight.airlineName)}</span>
                          </div>
                        </td>

                        <td className="px-4 py-4 text-gray-700">
                          {highlightSearch(flight.originAirport)}
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex items-center space-x-1 text-gray-700">
                            <MapPin className="w-3.5 h-3.5 text-gray-400" />
                            <span>{highlightSearch(item.destinationLabel)}</span>
                          </div>
                        </td>

                        <td className="px-4 py-4 text-gray-700">
                          {highlightSearch(flight.departureDate)}
                        </td>

                        <td className="px-4 py-4 text-gray-700">
                          {highlightSearch(flight.returnDate)}
                        </td>

                        <td className="px-4 py-4 text-blue-600 font-bold">
                          {flight.price === undefined || flight.price === null
                            ? 'Not filled'
                            : `$${Number(flight.price).toFixed(0)}`}
                        </td>

                        <td className="px-4 py-4 text-gray-700">
                          {flight.availableSeats === undefined || flight.availableSeats === null
                            ? 'Not filled'
                            : Number(flight.availableSeats)}
                        </td>

                        <td className="px-4 py-4">
                          {status === 'Cancelled' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full bg-red-50 text-red-700 border border-red-100">
                              <XCircle className="w-3 h-3" />
                              {highlightSearch(status)}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold rounded-full bg-green-50 text-green-700 border border-green-100">
                              <CheckCircle className="w-3 h-3" />
                              {highlightSearch(status)}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}

                  {hasLoadedFromDb && currentFlights.length === 0 && (
                    <tr>
                      <td colSpan={10} className="text-center py-10 text-gray-400">
                        No flights found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-gray-50 flex flex-wrap items-center justify-between gap-3 text-[11px] text-gray-500 font-medium">
              <span>
                Showing {processedFlights.length === 0 ? 0 : indexOfFirstFlight + 1} - {Math.min(indexOfLastFlight, processedFlights.length)} of {processedFlights.length} flights
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  disabled={safeCurrentPage === 1}
                  onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                  className="px-2.5 py-1 border border-gray-200 rounded-md hover:bg-gray-50 transition cursor-pointer disabled:opacity-40"
                >
                  Prev
                </button>

                <span className="px-3 py-1 border border-gray-200 rounded-md bg-gray-50">
                  Page {safeCurrentPage} / {totalPages}
                </span>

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
    </div>
  );
}
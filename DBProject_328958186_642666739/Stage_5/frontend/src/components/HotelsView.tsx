import React, { useEffect, useMemo, useState } from 'react';
import {
  Building,
  Search,
  Plus,
  Trash2,
  RefreshCw,
  Star,
  MapPin
} from 'lucide-react';
import { Hotel, Destination } from '../types';

interface HotelsViewProps {
  hotels: Hotel[];
  setHotels: React.Dispatch<React.SetStateAction<Hotel[]>>;
  destinations: Destination[];
}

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
  | 'name'
  | 'destination'
  | 'rating'
  | 'pricePerNight'
  | 'basePrice'
  | 'averageRating'
  | 'reviewCount';

type SortDirection = 'asc' | 'desc';

export default function HotelsView({ hotels, setHotels, destinations }: HotelsViewProps) {
  const emptyForm: Partial<Hotel> = {
    name: '',
    rating: undefined,
    destinationId: '',
    pricePerNight: undefined,
    basePrice: undefined,
    locationCoordinates: '',
    address: '',
    description: '',
    averageRating: undefined,
    reviewCount: undefined
  };

  const [formData, setFormData] = useState<Partial<Hotel>>(emptyForm);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [dbDestinations, setDbDestinations] = useState<Destination[]>([]);
  const [destinationSearchText, setDestinationSearchText] = useState('');
  const [showDestinationResults, setShowDestinationResults] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [destinationFilter, setDestinationFilter] = useState('All');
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

  const destinationSearchResults = useMemo(() => {
    const search = destinationSearchText.toLowerCase().trim();

    const sortedDestinations = [...destinationOptions].sort((a, b) =>
      getDestinationLabel(String(a.id)).localeCompare(getDestinationLabel(String(b.id)))
    );

    if (!search) {
      return sortedDestinations.slice(0, 80);
    }

    return sortedDestinations
      .filter(destination => {
        const label = `${destination.city || ''} ${destination.country || ''}`.toLowerCase();
        return label.includes(search);
      })
      .slice(0, 80);
  }, [destinationOptions, destinationSearchText]);

  const selectDestination = (destination: Destination) => {
    const label = getDestinationLabel(String(destination.id));

    setFormData(prev => ({
      ...prev,
      destinationId: String(destination.id)
    }));

    setDestinationSearchText(label === 'Not selected' ? '' : label);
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

      const lowerMessage = String(message).toLowerCase();

      if (
        lowerMessage.includes('duplicate key') ||
        lowerMessage.includes('unique constraint') ||
        lowerMessage.includes('already exists')
      ) {
        return 'This hotel already exists. Please use a different hotel name or destination.';
      }

      if (
        lowerMessage.includes('still referenced') ||
        lowerMessage.includes('violates foreign key constraint') ||
        lowerMessage.includes('referenced from table') ||
        lowerMessage.includes('foreign key')
      ) {
        return 'Cannot delete this hotel because it is connected to existing rooms, packages, services, or reservations. Keep it in the system, or update the related records first.';
      }

      return message;
    } catch {
      return `Request failed with status ${response.status}`;
    }
  };

  const clearForm = () => {
    setFormData(emptyForm);
    setSelectedId(null);
    setDestinationSearchText('');
    setShowDestinationResults(false);
  };

  const resetListView = () => {
    setSearchQuery('');
    setDestinationFilter('All');
    setCurrentPage(1);
    setPageInput('');
  };

  const clearFilters = () => {
    setSearchQuery('');
    setDestinationFilter('All');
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
      console.error('Error loading destinations for hotels:', error);
    }
  };

  const loadHotelsFromDatabase = async (showSuccessMessage = false) => {
    try {
      setIsSaving(true);

      const response = await fetch('http://localhost:5000/api/hotels');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbHotel[] = await response.json();
      const mappedHotels = data.map(mapDbHotelToFrontend);

      setHotels(mappedHotels);
      setHasLoadedFromDb(true);
      setCurrentPage(1);
      setPageInput('');
      clearForm();

      if (showSuccessMessage) {
        showToast('Hotels refreshed from database.', 'success');
      }
    } catch (error) {
      console.error('Error loading hotels:', error);
      setHasLoadedFromDb(true);
      showToast(error instanceof Error ? error.message : 'Failed to load hotels from database.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    loadDestinationsFromDatabase();
    loadHotelsFromDatabase(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    if (
      name === 'rating' ||
      name === 'pricePerNight' ||
      name === 'basePrice' ||
      name === 'averageRating' ||
      name === 'reviewCount'
    ) {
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

      if (name === 'rating') {
        if (numericValue > 5) numericValue = 5;
        if (numericValue < 1) numericValue = 1;
      }

      if (name === 'averageRating') {
        if (numericValue > 5) numericValue = 5;
        if (numericValue < 0) numericValue = 0;
      }

      if (name === 'reviewCount') {
        if (numericValue < 0) numericValue = 0;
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

  const buildHotelBody = () => {
    return {
      hotelName: cleanText(formData.name),
      rating: formData.rating ?? null,
      pricePerNight: formData.pricePerNight ?? null,
      destinationId: formData.destinationId || null,
      basePricePerNight: formData.basePrice ?? null,
      location: cleanText(formData.locationCoordinates) || null,
      address: cleanText(formData.address) || null,
      description: cleanText(formData.description) || null,
      averageRating: formData.averageRating ?? null,
      reviewCount: formData.reviewCount ?? null
    };
  };

  const isDuplicateHotel = () => {
    const hotelName = normalizeText(formData.name);
    const destinationId = String(formData.destinationId || '');
    const address = normalizeText(formData.address);
    const location = normalizeText(formData.locationCoordinates);

    if (!hotelName || !destinationId) {
      return false;
    }

    return hotels.some(hotel => {
      const sameName = normalizeText(hotel.name) === hotelName;
      const sameDestination = String(hotel.destinationId || '') === destinationId;
      const sameAddress =
        address &&
        normalizeText(hotel.address) &&
        normalizeText(hotel.address) === address;
      const sameLocation =
        location &&
        normalizeText(hotel.locationCoordinates) &&
        normalizeText(hotel.locationCoordinates) === location;
      const isDifferentRecord = String(hotel.id) !== String(selectedId);

      return sameName && sameDestination && isDifferentRecord && (sameAddress || sameLocation || (!address && !location));
    });
  };

  const validateForm = () => {
    if (!cleanText(formData.name)) {
      resetListView();
      showToast('Hotel name is required.', 'error');
      return false;
    }

    if (!formData.destinationId) {
      resetListView();
      showToast('Destination is required.', 'error');
      return false;
    }

    if (formData.rating === undefined || Number.isNaN(Number(formData.rating))) {
      resetListView();
      showToast('Rating is required.', 'error');
      return false;
    }

    if (Number(formData.rating) < 1 || Number(formData.rating) > 5) {
      resetListView();
      showToast('Rating must be between 1 and 5.', 'error');
      return false;
    }

    if (formData.pricePerNight === undefined || Number.isNaN(Number(formData.pricePerNight))) {
      resetListView();
      showToast('Price per night is required.', 'error');
      return false;
    }

    if (Number(formData.pricePerNight) <= 0) {
      resetListView();
      showToast('Price per night must be greater than 0.', 'error');
      return false;
    }

    if (formData.basePrice !== undefined && Number(formData.basePrice) < 0) {
      resetListView();
      showToast('Base price cannot be negative.', 'error');
      return false;
    }

    if (
      formData.averageRating !== undefined &&
      (Number(formData.averageRating) < 0 || Number(formData.averageRating) > 5)
    ) {
      resetListView();
      showToast('Average rating must be between 0 and 5.', 'error');
      return false;
    }

    if (formData.reviewCount !== undefined && Number(formData.reviewCount) < 0) {
      resetListView();
      showToast('Review count cannot be negative.', 'error');
      return false;
    }

    if (isDuplicateHotel()) {
      resetListView();
      showToast('This hotel already exists in the same destination. Please use a different hotel name or destination.', 'error');
      return false;
    }

    return true;
  };

  const handleAdd = async () => {
    if (selectedId) {
      resetListView();
      showToast('You are editing an existing hotel. Click New Hotel before adding.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch('http://localhost:5000/api/hotels', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildHotelBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const savedHotel: DbHotel = await response.json();
      const newHotel = mapDbHotelToFrontend(savedHotel);

      setHotels(prev => [...prev, newHotel]);

      clearForm();
      resetListView();
      setCurrentPage(1);

      showToast(`Hotel ${newHotel.name} added successfully.`, 'success');
    } catch (error) {
      console.error('Error adding hotel:', error);
      resetListView();
      showToast(error instanceof Error ? error.message : 'Failed to add hotel.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadSelected = (hotel: Hotel) => {
    if (selectedId === hotel.id) {
      clearForm();
      showToast('Selection cleared.', 'info');
      return;
    }

    setSelectedId(hotel.id);

    setDestinationSearchText(getDestinationLabel(hotel.destinationId));

    setFormData({
      name: cleanText(hotel.name),
      rating:
        hotel.rating === undefined || hotel.rating === null
          ? undefined
          : Number(hotel.rating),
      destinationId: hotel.destinationId || '',
      pricePerNight:
        hotel.pricePerNight === undefined || hotel.pricePerNight === null
          ? undefined
          : Number(hotel.pricePerNight),
      basePrice:
        hotel.basePrice === undefined || hotel.basePrice === null
          ? undefined
          : Number(hotel.basePrice),
      locationCoordinates: cleanText(hotel.locationCoordinates),
      address: cleanText(hotel.address),
      description: cleanText(hotel.description),
      averageRating:
        hotel.averageRating === undefined || hotel.averageRating === null
          ? undefined
          : Number(hotel.averageRating),
      reviewCount:
        hotel.reviewCount === undefined || hotel.reviewCount === null
          ? undefined
          : Number(hotel.reviewCount)
    });

    showToast(`Loaded ${hotel.name} for update.`, 'info');
  };

  const handleUpdate = async () => {
    if (!selectedId) {
      showToast('Click a hotel row first, then update.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch(`http://localhost:5000/api/hotels/${selectedId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildHotelBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const updatedDbHotel: DbHotel = await response.json();
      const updatedHotel = mapDbHotelToFrontend(updatedDbHotel);

      setHotels(prev =>
        prev.map(hotel =>
          hotel.id === selectedId ? updatedHotel : hotel
        )
      );

      setSelectedId(updatedHotel.id);
      setFormData(updatedHotel);

      showToast(`Hotel ${updatedHotel.name} updated successfully.`, 'success');
    } catch (error) {
      console.error('Error updating hotel:', error);
      resetListView();
      showToast(error instanceof Error ? error.message : 'Failed to update hotel.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedId) {
      showToast('Select a hotel row before deleting.', 'info');
      return;
    }

    const hotelToDelete = hotels.find(hotel => String(hotel.id) === String(selectedId));

    try {
      setIsSaving(true);

      const response = await fetch(`http://localhost:5000/api/hotels/${selectedId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      setHotels(prev => prev.filter(hotel => String(hotel.id) !== String(selectedId)));
      clearForm();

      showToast(`Hotel ${hotelToDelete?.name || ''} deleted successfully.`, 'success');
    } catch (error) {
      console.error('Error deleting hotel:', error);
      showToast(
        error instanceof Error
          ? error.message
          : 'Cannot delete this hotel because it may be connected to rooms, packages, services, or reservations.',
        'error'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const visibleHotels = hasLoadedFromDb ? hotels : [];

  const uniqueDestinations = useMemo(() => {
    const destinationIds = visibleHotels
      .map(hotel => hotel.destinationId)
      .filter(Boolean);

    const uniqueIds = Array.from(new Set(destinationIds));

    return uniqueIds
      .map(id => ({
        id: String(id),
        label: getDestinationLabel(String(id))
      }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [visibleHotels, destinationOptions]);

  const processedHotels = useMemo(() => {
    const searchVal = searchQuery.toLowerCase().trim();

    const withRows = visibleHotels.map((hotel, index) => ({
      hotel,
      rowNumber: index + 1,
      destinationLabel: getDestinationLabel(hotel.destinationId)
    }));

    const filtered = withRows.filter(item => {
      const hotel = item.hotel;

      const searchableText = [
        item.rowNumber,
        hotel.name,
        item.destinationLabel,
        hotel.rating,
        hotel.pricePerNight,
        hotel.basePrice,
        hotel.locationCoordinates,
        hotel.address,
        hotel.description,
        hotel.averageRating,
        hotel.reviewCount
      ]
        .join(' ')
        .toLowerCase();

      const matchesSearch = searchableText.includes(searchVal);

      if (destinationFilter === 'All') {
        return matchesSearch;
      }

      return matchesSearch && String(hotel.destinationId || '') === destinationFilter;
    });

    if (sortOption === 'row' && sortDirection === 'asc') {
      return filtered;
    }

    const sorted = [...filtered].sort((a, b) => {
      const getValue = (item: typeof filtered[number]) => {
        const hotel = item.hotel;

        switch (sortOption) {
          case 'row':
            return item.rowNumber;
          case 'name':
            return cleanText(hotel.name).toLowerCase();
          case 'destination':
            return item.destinationLabel.toLowerCase();
          case 'rating':
            return Number(hotel.rating ?? 0);
          case 'pricePerNight':
            return Number(hotel.pricePerNight ?? 0);
          case 'basePrice':
            return Number(hotel.basePrice ?? 0);
          case 'averageRating':
            return Number(hotel.averageRating ?? 0);
          case 'reviewCount':
            return Number(hotel.reviewCount ?? 0);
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
  }, [visibleHotels, searchQuery, destinationFilter, sortOption, sortDirection, destinationOptions]);

  const totalPages = Math.ceil(processedHotels.length / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const indexOfLastHotel = safeCurrentPage * itemsPerPage;
  const indexOfFirstHotel = indexOfLastHotel - itemsPerPage;
  const currentHotels = processedHotels.slice(indexOfFirstHotel, indexOfLastHotel);

  const totalHotels = visibleHotels.length;
  const averageRating =
    visibleHotels.length === 0
      ? 0
      : visibleHotels.reduce((sum, hotel) => sum + Number(hotel.rating || 0), 0) / visibleHotels.length;
  const averagePrice =
    visibleHotels.length === 0
      ? 0
      : visibleHotels.reduce((sum, hotel) => sum + Number(hotel.pricePerNight || 0), 0) / visibleHotels.length;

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
            Hotels Management
          </h1>
          <p className="text-gray-500 text-xs mt-1">
            Search, filter, sort, add, update and delete real hotels from PostgreSQL.
          </p>
        </div>

        <div className="relative w-full md:w-96">
          <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-gray-400">
            <Search className="w-4 h-4" />
          </span>

          <input
            type="search"
            name="hotel-search-box"
            id="hotel-search-box"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search by hotel, destination, address, price..."
            autoComplete="new-password"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            className="w-full pl-9 pr-4 py-2 border border-gray-200 bg-white rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 transition outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-6 lg:col-span-4 space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-gray-50">
            <div className="flex items-center space-x-2 text-blue-600 font-semibold text-sm">
              <Building className="w-4 h-4" />
              <span>Hotel Details</span>
            </div>

            <button
              onClick={clearForm}
              className="text-[10px] text-blue-600 hover:underline font-bold uppercase cursor-pointer"
            >
              New Hotel
            </button>
          </div>

          {!selectedId && (
            <div className="text-[11px] bg-gray-50 border border-gray-100 text-gray-500 rounded-lg px-3 py-2 font-semibold">
              New hotel mode. Fill the form and click Add Hotel.
            </div>
          )}

          {selectedId && (
            <div className="text-[11px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
              Update mode. Click the same row again or New Hotel to cancel selection.
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Hotel Name
            </label>
            <input
              type="text"
              name="name"
              value={formData.name || ''}
              onChange={handleInputChange}
              placeholder="Enter hotel name"
              autoComplete="new-password"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Rating
              </label>
              <input
                type="number"
                name="rating"
                min="1"
                max="5"
                step="0.1"
                value={formData.rating ?? ''}
                onChange={handleInputChange}
                placeholder="1 - 5"
                autoComplete="new-password"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
              />
            </div>

            <div className="relative">
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Destination
              </label>

              <div className="relative">
                <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-400" />

                <input
                  type="search"
                  value={destinationSearchText}
                  onChange={(e) => {
                    setDestinationSearchText(e.target.value);
                    setShowDestinationResults(true);
                    setFormData(prev => ({
                      ...prev,
                      destinationId: ''
                    }));
                  }}
                  onFocus={() => setShowDestinationResults(true)}
                  placeholder="Search destination..."
                  autoComplete="new-password"
                  className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-xs font-medium text-gray-700 bg-white focus:border-blue-500 outline-none"
                />
              </div>

              {showDestinationResults && (
                <div className="absolute z-50 mt-1 w-full max-h-64 overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-2xl">
                  <button
                    type="button"
                    onClick={() => {
                      setFormData(prev => ({
                        ...prev,
                        destinationId: ''
                      }));
                      setDestinationSearchText('');
                      setShowDestinationResults(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs text-gray-500 hover:bg-gray-50 border-b border-gray-50"
                  >
                    Select destination
                  </button>

                  {destinationSearchResults.length > 0 ? (
                    destinationSearchResults.map(destination => (
                      <button
                        key={destination.id}
                        type="button"
                        onClick={() => selectDestination(destination)}
                        className={`w-full text-left px-3 py-2 border-b border-gray-50 last:border-b-0 hover:bg-blue-50 ${
                          String(formData.destinationId || '') === String(destination.id)
                            ? 'bg-blue-600 text-white'
                            : 'text-gray-700'
                        }`}
                      >
                        <span className="block text-xs font-bold truncate">
                          {destination.city}, {destination.country}
                        </span>
                        <span className="block text-[10px] opacity-70 truncate">
                          Destination #{destination.id}
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="px-3 py-3 text-xs text-gray-400 text-center">
                      No matching destinations found.
                    </div>
                  )}

                  {destinationOptions.length > 80 && !destinationSearchText.trim() && (
                    <div className="px-3 py-2 text-[10px] text-gray-400 text-center bg-gray-50">
                      Showing first 80 destinations. Type to search more.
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
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Price Per Night
              </label>
              <input
                type="number"
                name="pricePerNight"
                value={formData.pricePerNight ?? ''}
                onChange={handleInputChange}
                placeholder="Enter price"
                autoComplete="new-password"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Base Price
              </label>
              <input
                type="number"
                name="basePrice"
                value={formData.basePrice ?? ''}
                onChange={handleInputChange}
                placeholder="Optional"
                autoComplete="new-password"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Location
            </label>
            <input
              type="text"
              name="locationCoordinates"
              value={formData.locationCoordinates || ''}
              onChange={handleInputChange}
              placeholder="Enter location or coordinates"
              autoComplete="new-password"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Address
            </label>
            <input
              type="text"
              name="address"
              value={formData.address || ''}
              onChange={handleInputChange}
              placeholder="Enter address"
              autoComplete="new-password"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Description
            </label>
            <textarea
              name="description"
              rows={3}
              value={formData.description || ''}
              onChange={handleInputChange}
              placeholder="Enter description"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pb-2">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Average Rating
              </label>
              <input
                type="number"
                step="0.1"
                name="averageRating"
                value={formData.averageRating ?? ''}
                onChange={handleInputChange}
                placeholder="Optional"
                autoComplete="new-password"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Review Count
              </label>
              <input
                type="number"
                name="reviewCount"
                value={formData.reviewCount ?? ''}
                onChange={handleInputChange}
                placeholder="Optional"
                autoComplete="new-password"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          <div className="flex space-x-3 pt-2">
            <button
              onClick={handleAdd}
              disabled={isSaving || Boolean(selectedId)}
              className="flex-1 bg-blue-600 text-white rounded-lg px-4 py-2.5 text-xs font-bold flex items-center justify-center space-x-2 hover:bg-blue-700 transition cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Add Hotel'}</span>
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
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="text-[10px] text-gray-400 font-bold uppercase">Total Hotels</div>
              <div className="text-xl font-bold text-gray-900 mt-1">{totalHotels}</div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="text-[10px] text-gray-400 font-bold uppercase">Avg Rating</div>
              <div className="text-xl font-bold text-gray-900 mt-1">{averageRating.toFixed(1)}</div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="text-[10px] text-gray-400 font-bold uppercase">Avg Price</div>
              <div className="text-xl font-bold text-gray-900 mt-1">${averagePrice.toFixed(0)}</div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="text-[10px] text-gray-400 font-bold uppercase">Destinations</div>
              <div className="text-xl font-bold text-gray-900 mt-1">{uniqueDestinations.length}</div>
            </div>
          </div>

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
                value={sortOption}
                onChange={(e) => handleSortOptionChange(e.target.value as SortOption)}
                className="px-3 py-1.5 border border-gray-200 text-gray-700 text-xs font-semibold rounded-lg bg-white outline-none cursor-pointer"
              >
                <option value="row">Sort by Row</option>
                <option value="name">Sort by Hotel Name</option>
                <option value="destination">Sort by Destination</option>
                <option value="rating">Sort by Rating</option>
                <option value="pricePerNight">Sort by Price</option>
                <option value="basePrice">Sort by Base Price</option>
                <option value="averageRating">Sort by Average Rating</option>
                <option value="reviewCount">Sort by Review Count</option>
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
              <span>Delete Selected</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
            <div className="overflow-x-auto max-h-[620px] overflow-y-auto">
              <table className="w-full text-left text-xs min-w-[1320px]">
                <thead className="bg-gray-50 text-gray-400 uppercase text-[10px] tracking-wider font-bold sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-3 w-10"></th>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Hotel Name</th>
                    <th className="px-4 py-3">Destination</th>
                    <th className="px-4 py-3">Rating</th>
                    <th className="px-4 py-3">Price / Night</th>
                    <th className="px-4 py-3">Base Price</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3">Address</th>
                    <th className="px-4 py-3">Avg Rating</th>
                    <th className="px-4 py-3">Reviews</th>
                    <th className="px-4 py-3">Description</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 font-medium">
                  {!hasLoadedFromDb && (
                    <tr>
                      <td colSpan={12} className="text-center py-10 text-gray-400">
                        Loading hotels from database...
                      </td>
                    </tr>
                  )}

                  {hasLoadedFromDb && currentHotels.map((item) => {
                    const hotel = item.hotel;
                    const isSelected = selectedId === hotel.id;

                    return (
                      <tr
                        key={hotel.id}
                        onClick={() => handleLoadSelected(hotel)}
                        className={`hover:bg-gray-50/50 cursor-pointer transition ${isSelected ? 'bg-blue-50/60' : ''}`}
                      >
                        <td
                          className="px-4 py-4 text-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLoadSelected(hotel);
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleLoadSelected(hotel)}
                            className="rounded text-blue-600 focus:ring-blue-400 w-3.5 h-3.5"
                          />
                        </td>

                        <td className="px-4 py-4 text-gray-500 font-bold">
                          {highlightSearch(item.rowNumber)}
                        </td>

                        <td className="px-4 py-4 font-bold text-gray-900">
                          {highlightSearch(hotel.name)}
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex items-center space-x-1 text-gray-700">
                            <MapPin className="w-3.5 h-3.5 text-gray-400" />
                            <span>{highlightSearch(item.destinationLabel)}</span>
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          <span className="inline-flex items-center text-amber-600 bg-amber-50 px-2 py-0.5 rounded text-[10px] font-bold">
                            {highlightSearch(hotel.rating ?? 'Not filled')}
                            <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500 ml-1" />
                          </span>
                        </td>

                        <td className="px-4 py-4 text-blue-600 font-bold">
                          {hotel.pricePerNight === undefined || hotel.pricePerNight === null
                            ? 'Not filled'
                            : `$${Number(hotel.pricePerNight).toFixed(0)}`}
                        </td>

                        <td className="px-4 py-4 text-gray-700">
                          {hotel.basePrice === undefined || hotel.basePrice === null
                            ? 'Not filled'
                            : `$${Number(hotel.basePrice).toFixed(0)}`}
                        </td>

                        <td className="px-4 py-4 text-gray-700 max-w-xs truncate">
                          {highlightSearch(hotel.locationCoordinates)}
                        </td>

                        <td className="px-4 py-4 text-gray-700 max-w-xs truncate">
                          {highlightSearch(hotel.address)}
                        </td>

                        <td className="px-4 py-4 text-gray-700">
                          {hotel.averageRating === undefined || hotel.averageRating === null
                            ? 'Not filled'
                            : Number(hotel.averageRating).toFixed(1)}
                        </td>

                        <td className="px-4 py-4 text-gray-700">
                          {hotel.reviewCount === undefined || hotel.reviewCount === null
                            ? 'Not filled'
                            : Number(hotel.reviewCount)}
                        </td>

                        <td className="px-4 py-4 text-gray-700 max-w-sm truncate" title={hotel.description}>
                          {highlightSearch(hotel.description)}
                        </td>
                      </tr>
                    );
                  })}

                  {hasLoadedFromDb && currentHotels.length === 0 && (
                    <tr>
                      <td colSpan={12} className="text-center py-10 text-gray-400">
                        No hotels found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-gray-50 flex flex-wrap items-center justify-between gap-3 text-[11px] text-gray-500 font-medium">
              <span>
                Showing {processedHotels.length === 0 ? 0 : indexOfFirstHotel + 1} - {Math.min(indexOfLastHotel, processedHotels.length)} of {processedHotels.length} hotels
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
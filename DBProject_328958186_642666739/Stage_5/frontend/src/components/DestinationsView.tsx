import React, { useEffect, useMemo, useState } from 'react';
import {
  Compass,
  Search,
  Plus,
  Trash2,
  RefreshCw,
  Star
} from 'lucide-react';
import { Destination } from '../types';

interface DestinationsViewProps {
  destinations: Destination[];
  setDestinations: React.Dispatch<React.SetStateAction<Destination[]>>;
}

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
  | 'country'
  | 'city'
  | 'description'
  | 'popularityScore'
  | 'bestSeason';

type SortDirection = 'asc' | 'desc';

export default function DestinationsView({ destinations, setDestinations }: DestinationsViewProps) {
  const emptyForm: Partial<Destination> = {
    country: '',
    city: '',
    description: '',
    popularityScore: undefined,
    bestSeason: ''
  };

  const [formData, setFormData] = useState<Partial<Destination>>(emptyForm);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('All');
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

  const displayText = (value: string | number | undefined | null) => {
    if (value === null || value === undefined || value === '') {
      return '—';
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

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToastMessage(message);
    setToastType(type);
    setTimeout(() => setToastMessage(null), 3000);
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
        message.includes('still referenced') ||
        message.includes('violates foreign key constraint') ||
        message.includes('referenced from table')
      ) {
        return 'This destination cannot be deleted because it is connected to existing flights, hotels, rooms, or vacation packages. To protect the database history, update those related records first instead of deleting this destination.';
      }

      if (
        message.includes('duplicate key') ||
        message.includes('unique constraint') ||
        message.includes('already exists')
      ) {
        return 'This destination already exists with the same country and city. Please use a different country and city.';
      }

      return message;
    } catch {
      return `Request failed with status ${response.status}`;
    }
  };

  const clearForm = () => {
    setFormData(emptyForm);
    setSelectedId(null);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setCountryFilter('All');
    setSortOption('row');
    setSortDirection('asc');
    setCurrentPage(1);
    setPageInput('');
    showToast('Filters and sorting cleared.', 'info');
  };

  const loadDestinationsFromDatabase = async (showSuccessMessage = false) => {
    try {
      setIsSaving(true);

      const response = await fetch('http://localhost:5000/api/destinations');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbDestination[] = await response.json();
      const mappedDestinations = data.map(mapDbDestinationToFrontend);

      setDestinations(mappedDestinations);
      setHasLoadedFromDb(true);
      setCurrentPage(1);
      setPageInput('');
      clearForm();

      if (showSuccessMessage) {
        showToast('Destinations refreshed from database.', 'success');
      }
    } catch (error) {
      console.error('Error loading destinations:', error);
      setHasLoadedFromDb(true);
      showToast(error instanceof Error ? error.message : 'Failed to load destinations from database.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    loadDestinationsFromDatabase(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    if (name === 'popularityScore') {
      if (value === '') {
        setFormData(prev => ({ ...prev, popularityScore: undefined }));
        return;
      }

      let score = Number(value);

      if (Number.isNaN(score)) {
        score = 0;
      }

      if (score > 5) {
        score = 5;
      }

      if (score < 0) {
        score = 0;
      }

      setFormData(prev => ({ ...prev, popularityScore: score }));
      return;
    }

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const buildDestinationBody = () => {
    return {
      country: cleanText(formData.country),
      city: cleanText(formData.city),
      description: cleanText(formData.description) || null,
      popularityScore: formData.popularityScore ?? null,
      bestSeason: cleanText(formData.bestSeason) || null
    };
  };

  const isDuplicateDestination = () => {
    const country = cleanText(formData.country).toLowerCase();
    const city = cleanText(formData.city).toLowerCase();

    return destinations.some(destination => {
      const sameCountry = cleanText(destination.country).toLowerCase() === country;
      const sameCity = cleanText(destination.city).toLowerCase() === city;
      const isDifferentRecord = destination.id !== selectedId;

      return sameCountry && sameCity && isDifferentRecord;
    });
  };

  const validateForm = () => {
    const missingFields: string[] = [];

    if (!cleanText(formData.country)) {
      missingFields.push('Country');
    }

    if (!cleanText(formData.city)) {
      missingFields.push('City');
    }

    if (missingFields.length > 0) {
      const fieldText = missingFields.length === 1 ? 'field' : 'fields';
      showToast(`Missing required ${fieldText}: ${missingFields.join(', ')}.`, 'error');
      return false;
    }

    if (isDuplicateDestination()) {
      showToast('This destination already exists with the same country and city.', 'error');
      return false;
    }

    return true;
  };

  const handleAdd = async () => {
    if (selectedId) {
      showToast('You are editing an existing destination. Click New Destination before adding.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch('http://localhost:5000/api/destinations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildDestinationBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const savedDestination: DbDestination = await response.json();
      const newDestination = mapDbDestinationToFrontend(savedDestination);

      setDestinations(prev => [...prev, newDestination]);

      clearForm();
      clearFilters();
      setCurrentPage(1);

      showToast(`Destination ${newDestination.city}, ${newDestination.country} added successfully.`, 'success');
    } catch (error) {
      console.error('Error adding destination:', error);
      showToast(error instanceof Error ? error.message : 'Failed to add destination.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadSelected = (destination: Destination) => {
    if (selectedId === destination.id) {
      clearForm();
      showToast('Selection cleared.', 'info');
      return;
    }

    setSelectedId(destination.id);

    setFormData({
      country: cleanText(destination.country),
      city: cleanText(destination.city),
      description: cleanText(destination.description),
      popularityScore:
        destination.popularityScore === undefined || destination.popularityScore === null
          ? undefined
          : Number(destination.popularityScore),
      bestSeason: cleanText(destination.bestSeason)
    });

    showToast(`Loaded ${destination.city}, ${destination.country} for update.`, 'info');
  };

  const handleUpdate = async () => {
    if (!selectedId) {
      showToast('Click a destination row first, then update.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch(`http://localhost:5000/api/destinations/${selectedId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildDestinationBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const updatedDbDestination: DbDestination = await response.json();
      const updatedDestination = mapDbDestinationToFrontend(updatedDbDestination);

      setDestinations(prev =>
        prev.map(destination =>
          destination.id === selectedId ? updatedDestination : destination
        )
      );

      setSelectedId(updatedDestination.id);
      setFormData(updatedDestination);

      showToast(`Destination ${updatedDestination.city}, ${updatedDestination.country} updated successfully.`, 'success');
    } catch (error) {
      console.error('Error updating destination:', error);
      showToast(error instanceof Error ? error.message : 'Failed to update destination.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedId) {
      showToast('Select a destination row before deleting.', 'info');
      return;
    }

    const destinationToDelete = destinations.find(destination => destination.id === selectedId);

    try {
      setIsSaving(true);

      const response = await fetch(`http://localhost:5000/api/destinations/${selectedId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      setDestinations(prev => prev.filter(destination => destination.id !== selectedId));
      clearForm();

      showToast(
        `Destination ${destinationToDelete?.city || ''}, ${destinationToDelete?.country || ''} deleted successfully.`,
        'success'
      );
    } catch (error) {
      console.error('Error deleting destination:', error);
      showToast(error instanceof Error ? error.message : 'Failed to delete destination.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const visibleDestinations = hasLoadedFromDb ? destinations : [];

  const uniqueCountries = useMemo(() => {
    const countries = visibleDestinations
      .map(destination => cleanText(destination.country))
      .filter(Boolean);

    return Array.from(new Set(countries)).sort((a, b) => a.localeCompare(b));
  }, [visibleDestinations]);

  const processedDestinations = useMemo(() => {
    const searchVal = searchQuery.toLowerCase().trim();

    const withRows = visibleDestinations.map((destination, index) => ({
      destination,
      rowNumber: index + 1
    }));

    const filtered = withRows.filter(item => {
      const destination = item.destination;
      const country = cleanText(destination.country);

      const searchableText = [
        item.rowNumber,
        destination.country,
        destination.city,
        destination.description,
        destination.popularityScore,
        destination.bestSeason
      ]
        .join(' ')
        .toLowerCase();

      const matchesSearch = searchableText.includes(searchVal);

      if (countryFilter === 'All') {
        return matchesSearch;
      }

      return matchesSearch && country === countryFilter;
    });

    if (sortOption === 'row' && sortDirection === 'asc') {
      return filtered;
    }

    const sorted = [...filtered].sort((a, b) => {
      const getValue = (item: typeof filtered[number]) => {
        const destination = item.destination;

        switch (sortOption) {
          case 'row':
            return item.rowNumber;
          case 'country':
            return cleanText(destination.country).toLowerCase();
          case 'city':
            return cleanText(destination.city).toLowerCase();
          case 'description':
            return cleanText(destination.description).toLowerCase();
          case 'popularityScore':
            return Number(destination.popularityScore ?? 0);
          case 'bestSeason':
            return cleanText(destination.bestSeason).toLowerCase();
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
  }, [visibleDestinations, searchQuery, countryFilter, sortOption, sortDirection]);

  const totalPages = Math.ceil(processedDestinations.length / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const indexOfLastDestination = safeCurrentPage * itemsPerPage;
  const indexOfFirstDestination = indexOfLastDestination - itemsPerPage;
  const currentDestinations = processedDestinations.slice(indexOfFirstDestination, indexOfLastDestination);

  const totalDestinationsCount = visibleDestinations.length;
  const countriesCount = uniqueCountries.length;
  const averagePopularityScore =
    visibleDestinations.length === 0
      ? 0
      : visibleDestinations.reduce(
          (sum, destination) => sum + Number(destination.popularityScore ?? 0),
          0
        ) / visibleDestinations.length;

  const mostCommonSeason = useMemo(() => {
    const seasonCounts = visibleDestinations.reduce<Record<string, number>>((acc, destination) => {
      const season = cleanText(destination.bestSeason);

      if (!season) {
        return acc;
      }

      acc[season] = (acc[season] || 0) + 1;
      return acc;
    }, {});

    const seasons = Object.entries(seasonCounts).sort((a, b) => b[1] - a[1]);

    return seasons.length > 0 ? seasons[0][0] : '—';
  }, [visibleDestinations]);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
    setPageInput('');
  };

  const handleCountryFilterChange = (value: string) => {
    setCountryFilter(value);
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
            Destinations Management
          </h1>
          <p className="text-gray-500 text-xs mt-1">
            Search, filter, sort, add, update and delete real destinations from PostgreSQL.
          </p>
        </div>

        <div className="relative w-full md:w-96">
          <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-gray-400">
            <Search className="w-4 h-4" />
          </span>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search by country, city, description, score, season..."
            className="w-full pl-9 pr-4 py-2 border border-gray-200 bg-white rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 transition outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-6 lg:col-span-4 space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-gray-50">
            <div className="flex items-center space-x-2 text-blue-600 font-semibold text-sm">
              <Compass className="w-4 h-4" />
              <span>Destination Details</span>
            </div>

            <button
              onClick={clearForm}
              className="text-[10px] text-blue-600 hover:underline font-bold uppercase cursor-pointer"
            >
              New Destination
            </button>
          </div>

          {!selectedId && (
            <div className="text-[11px] bg-gray-50 border border-gray-100 text-gray-500 rounded-lg px-3 py-2 font-semibold">
              New destination mode. Fill the form and click Add Destination.
            </div>
          )}

          {selectedId && (
            <div className="text-[11px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
              Update mode. Click the same row again or New Destination to cancel selection.
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Country
            </label>
            <input
              type="text"
              name="country"
              value={formData.country || ''}
              onChange={handleInputChange}
              placeholder="Enter country"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              City
            </label>
            <input
              type="text"
              name="city"
              value={formData.city || ''}
              onChange={handleInputChange}
              placeholder="Enter city"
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Popularity Score
              </label>
              <input
                type="number"
                name="popularityScore"
                step="0.1"
                min="0"
                max="5"
                value={formData.popularityScore ?? ''}
                onChange={handleInputChange}
                placeholder="Enter score"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Best Season
              </label>
              <select
                name="bestSeason"
                value={formData.bestSeason || ''}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium text-gray-700 bg-white focus:border-blue-500 outline-none"
              >
                <option value="">Select season</option>
                <option value="Spring">Spring</option>
                <option value="Summer">Summer</option>
                <option value="Autumn">Autumn</option>
                <option value="Winter">Winter</option>
              </select>
            </div>
          </div>

          <div className="flex space-x-3 pt-2">
            <button
              onClick={handleAdd}
              disabled={isSaving || Boolean(selectedId)}
              className="flex-1 bg-blue-600 text-white rounded-lg px-4 py-2.5 text-xs font-bold flex items-center justify-center space-x-2 hover:bg-blue-700 transition cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Add Destination'}</span>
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
              <div className="text-[10px] text-gray-400 font-bold uppercase">Total Destinations</div>
              <div className="text-xl font-bold text-gray-900 mt-1">{totalDestinationsCount}</div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="text-[10px] text-gray-400 font-bold uppercase">Countries</div>
              <div className="text-xl font-bold text-gray-900 mt-1">{countriesCount}</div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="text-[10px] text-gray-400 font-bold uppercase">Avg Popularity</div>
              <div className="text-xl font-bold text-gray-900 mt-1">{averagePopularityScore.toFixed(1)}</div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="text-[10px] text-gray-400 font-bold uppercase">Top Season</div>
              <div className="text-xl font-bold text-gray-900 mt-1 truncate">{mostCommonSeason}</div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={countryFilter}
                onChange={(e) => handleCountryFilterChange(e.target.value)}
                className="px-3 py-1.5 border border-gray-200 text-gray-700 text-xs font-semibold rounded-lg bg-white outline-none cursor-pointer"
              >
                <option value="All">All Countries</option>
                {uniqueCountries.map(country => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>

              <select
                value={sortOption}
                onChange={(e) => handleSortOptionChange(e.target.value as SortOption)}
                className="px-3 py-1.5 border border-gray-200 text-gray-700 text-xs font-semibold rounded-lg bg-white outline-none cursor-pointer"
              >
                <option value="row">Sort by Row</option>
                <option value="country">Sort by Country</option>
                <option value="city">Sort by City</option>
                <option value="description">Sort by Description</option>
                <option value="popularityScore">Sort by Popularity</option>
                <option value="bestSeason">Sort by Season</option>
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
              <table className="w-full text-left text-xs min-w-[980px]">
                <thead className="bg-gray-50 text-gray-400 uppercase text-[10px] tracking-wider font-bold sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-3 w-10"></th>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Country</th>
                    <th className="px-4 py-3">City</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Popularity Score</th>
                    <th className="px-4 py-3">Best Season</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 font-medium">
                  {!hasLoadedFromDb && (
                    <tr>
                      <td colSpan={7} className="text-center py-10 text-gray-400">
                        Loading destinations from database...
                      </td>
                    </tr>
                  )}

                  {hasLoadedFromDb && currentDestinations.map((item) => {
                    const destination = item.destination;
                    const isSelected = selectedId === destination.id;

                    return (
                      <tr
                        key={destination.id}
                        onClick={() => handleLoadSelected(destination)}
                        className={`hover:bg-gray-50/50 cursor-pointer transition ${isSelected ? 'bg-blue-50/60' : ''}`}
                      >
                        <td
                          className="px-4 py-4 text-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLoadSelected(destination);
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleLoadSelected(destination)}
                            className="rounded text-blue-600 focus:ring-blue-400 w-3.5 h-3.5"
                          />
                        </td>

                        <td className="px-4 py-4 text-gray-500 font-bold">
                          {highlightSearch(item.rowNumber)}
                        </td>

                        <td className="px-4 py-4 font-semibold text-gray-900">
                          {highlightSearch(destination.country)}
                        </td>

                        <td className="px-4 py-4 text-blue-600 font-semibold">
                          {highlightSearch(destination.city)}
                        </td>

                        <td className="px-4 py-4 text-gray-700 max-w-xs truncate" title={destination.description}>
                          {highlightSearch(destination.description)}
                        </td>

                        <td className="px-4 py-4 text-gray-700">
                          <span className="inline-flex items-center text-amber-600 bg-amber-50 px-2 py-0.5 rounded text-[10px] font-bold">
                            <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500 mr-1" />
                            {highlightSearch(
                              destination.popularityScore === undefined || destination.popularityScore === null
                                ? '—'
                                : Number(destination.popularityScore).toFixed(1)
                            )}
                          </span>
                        </td>

                        <td className="px-4 py-4 text-gray-700">
                          {highlightSearch(destination.bestSeason)}
                        </td>
                      </tr>
                    );
                  })}

                  {hasLoadedFromDb && currentDestinations.length === 0 && (
                    <tr>
                      <td colSpan={7} className="text-center py-10 text-gray-400">
                        No destinations found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-gray-50 flex flex-wrap items-center justify-between gap-3 text-[11px] text-gray-500 font-medium">
              <span>
                Showing {processedDestinations.length === 0 ? 0 : indexOfFirstDestination + 1} - {Math.min(indexOfLastDestination, processedDestinations.length)} of {processedDestinations.length} destinations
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
import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Plus,
  RefreshCw,
  Building,
  Sparkles,
  Link2
} from 'lucide-react';
import { HotelService, Hotel, Service } from '../types';

interface HotelServicesViewProps {
  hotelServices: HotelService[];
  setHotelServices: React.Dispatch<React.SetStateAction<HotelService[]>>;
  hotels: Hotel[];
  services: Service[];
}

type DbHotelService = {
  hotel_id: number | string | null;
  service_id: number | string | null;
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

type DbService = {
  service_id: number;
  service_name: string | null;
  service_description: string | null;
  service_price: number | string | null;
  is_premium: boolean | null;
};

type ActionLoading = null | 'refresh' | 'add' | 'update' | 'delete';

const MAX_SEARCH_RESULTS = 100;

export default function HotelServicesView({
  hotelServices,
  setHotelServices,
  hotels,
  services
}: HotelServicesViewProps) {
  const emptyForm: Partial<HotelService> = {
    hotelId: '',
    serviceId: ''
  };

  const [formData, setFormData] = useState<Partial<HotelService>>(emptyForm);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [originalHotelId, setOriginalHotelId] = useState<string>('');
  const [originalServiceId, setOriginalServiceId] = useState<string>('');

  const [dbHotels, setDbHotels] = useState<Hotel[]>([]);
  const [dbServices, setDbServices] = useState<Service[]>([]);

  const [hotelSearchQuery, setHotelSearchQuery] = useState('');
  const [serviceSearchQuery, setServiceSearchQuery] = useState('');
  const [showHotelResults, setShowHotelResults] = useState(false);
  const [showServiceResults, setShowServiceResults] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');
  const [actionLoading, setActionLoading] = useState<ActionLoading>(null);
  const [hasLoadedFromDb, setHasLoadedFromDb] = useState(false);

  const cleanText = (value: string | null | undefined) => {
    return value ? value.trim() : '';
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
        return 'This hotel already has the selected service. Choose a different hotel or a different service.';
      }

      if (
        lowerMessage.includes('foreign key') ||
        lowerMessage.includes('violates') ||
        lowerMessage.includes('referenced')
      ) {
        return 'Please choose an existing hotel and an existing service.';
      }

      if (
        lowerMessage.includes('trigger') ||
        lowerMessage.includes('exception') ||
        lowerMessage.includes('raise')
      ) {
        return 'The action cannot be completed because it does not match the hotel-service rules.';
      }

      return 'The action could not be completed. Please check the hotel and service details and try again.';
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

  const mapDbServiceToFrontend = (service: DbService): Service => {
    const serviceName = cleanText(service.service_name);

    return {
      id: String(service.service_id),
      name: serviceName,
      serviceName,
      description: cleanText(service.service_description),
      price:
        service.service_price === null || service.service_price === undefined
          ? undefined
          : Number(service.service_price),
      isPremium: Boolean(service.is_premium)
    } as Service;
  };

  const mapDbHotelServiceToFrontend = (link: DbHotelService): HotelService => {
    const hotelId =
      link.hotel_id === null || link.hotel_id === undefined
        ? ''
        : String(link.hotel_id);

    const serviceId =
      link.service_id === null || link.service_id === undefined
        ? ''
        : String(link.service_id);

    return {
      id: `${hotelId}-${serviceId}`,
      hotelId,
      serviceId
    } as HotelService;
  };

  const hotelOptions = dbHotels.length > 0 ? dbHotels : hotels;
  const serviceOptions = dbServices.length > 0 ? dbServices : services;
  const visibleHotelServices = hasLoadedFromDb ? hotelServices : [];

  const hotelMap = useMemo(() => {
    const map = new Map<string, Hotel>();
    hotelOptions.forEach(hotel => map.set(String(hotel.id), hotel));
    return map;
  }, [hotelOptions]);

  const serviceMap = useMemo(() => {
    const map = new Map<string, Service>();
    serviceOptions.forEach(service => map.set(String(service.id), service));
    return map;
  }, [serviceOptions]);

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

  const getServiceName = (serviceId: string | undefined | null) => {
    if (!serviceId) {
      return 'Not selected';
    }

    const service = serviceMap.get(String(serviceId));

    if (!service) {
      return 'Unknown service';
    }

    return service.serviceName || service.name || 'Unnamed service';
  };

  const getServicePrice = (serviceId: string | undefined | null) => {
    const service = serviceId ? serviceMap.get(String(serviceId)) : undefined;

    if (!service || service.price === undefined || service.price === null) {
      return undefined;
    }

    return Number(service.price);
  };

  const getServicePremium = (serviceId: string | undefined | null) => {
    const service = serviceId ? serviceMap.get(String(serviceId)) : undefined;
    return Boolean(service?.isPremium);
  };

  const hotelSearchResults = useMemo(() => {
    const search = hotelSearchQuery.toLowerCase().trim();

    const results = hotelOptions.filter(hotel => {
      const hotelName = (hotel as any).hotelName || (hotel as any).name || '';
      const location = (hotel as any).location || '';
      const address = (hotel as any).address || '';

      if (!search) {
        return true;
      }

      return [hotelName, location, address]
        .join(' ')
        .toLowerCase()
        .includes(search);
    });

    return results.slice(0, MAX_SEARCH_RESULTS);
  }, [hotelOptions, hotelSearchQuery]);

  const serviceSearchResults = useMemo(() => {
    const search = serviceSearchQuery.toLowerCase().trim();

    const results = serviceOptions.filter(service => {
      const serviceName = service.serviceName || service.name || '';
      const description = service.description || '';
      const premiumText = service.isPremium ? 'premium' : 'regular';
      const price = service.price === undefined || service.price === null ? '' : String(service.price);

      if (!search) {
        return true;
      }

      return [serviceName, description, premiumText, price]
        .join(' ')
        .toLowerCase()
        .includes(search);
    });

    return results.slice(0, MAX_SEARCH_RESULTS);
  }, [serviceOptions, serviceSearchQuery]);

  const filteredHotelServices = useMemo(() => {
    const search = searchQuery.toLowerCase().trim();

    return visibleHotelServices.filter(link => {
      const hotelName = getHotelName(link.hotelId);
      const serviceName = getServiceName(link.serviceId);
      const price = getServicePrice(link.serviceId);
      const premiumText = getServicePremium(link.serviceId) ? 'premium' : 'regular';

      const searchText = [
        hotelName,
        serviceName,
        price,
        premiumText
      ]
        .join(' ')
        .toLowerCase();

      return searchText.includes(search);
    });
  }, [visibleHotelServices, searchQuery, hotelMap, serviceMap]);

  const clearForm = () => {
    setFormData(emptyForm);
    setSelectedId(null);
    setOriginalHotelId('');
    setOriginalServiceId('');
    setHotelSearchQuery('');
    setServiceSearchQuery('');
    setShowHotelResults(false);
    setShowServiceResults(false);
  };

  const clearFilters = () => {
    setSearchQuery('');
    showToast('Filters cleared.', 'info');
  };

  const buildHotelServiceBody = () => {
    return {
      hotelId: formData.hotelId || null,
      serviceId: formData.serviceId || null
    };
  };

  const linkExists = () => {
    return hotelServices.some(link => {
      const sameHotel = String(link.hotelId) === String(formData.hotelId);
      const sameService = String(link.serviceId) === String(formData.serviceId);
      const sameOriginal =
        String(link.hotelId) === String(originalHotelId) &&
        String(link.serviceId) === String(originalServiceId);

      return sameHotel && sameService && !sameOriginal;
    });
  };

  const validateForm = () => {
    if (!formData.hotelId) {
      showToast('Please choose a hotel.', 'error');
      return false;
    }

    if (!formData.serviceId) {
      showToast('Please choose a service.', 'error');
      return false;
    }

    if (!hotelMap.get(String(formData.hotelId))) {
      showToast('Please choose an existing hotel from the hotels table.', 'error');
      return false;
    }

    if (!serviceMap.get(String(formData.serviceId))) {
      showToast('Please choose an existing service from the services table.', 'error');
      return false;
    }

    if (linkExists()) {
      showToast('This hotel already has the selected service. Choose a different hotel or a different service.', 'error');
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

  const selectService = (service: Service) => {
    const serviceName = service.serviceName || service.name || 'Unnamed service';

    setFormData(prev => ({
      ...prev,
      serviceId: String(service.id)
    }));

    setServiceSearchQuery(serviceName);
    setShowServiceResults(false);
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
      console.error('Error loading hotels for hotel services:', error);
    }
  };

  const loadServicesFromDatabase = async () => {
    try {
      const response = await fetchWithTimeout('http://localhost:5000/api/services');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbService[] = await response.json();
      setDbServices(data.map(mapDbServiceToFrontend));
    } catch (error) {
      console.error('Error loading services for hotel services:', error);
    }
  };

  const loadHotelServicesFromDatabase = async (showSuccessMessage = false) => {
    try {
      setActionLoading('refresh');

      const response = await fetchWithTimeout('http://localhost:5000/api/hotel-services');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbHotelService[] = await response.json();
      const mappedLinks = data.map(mapDbHotelServiceToFrontend);

      setHotelServices(mappedLinks);
      setHasLoadedFromDb(true);
      clearForm();

      if (showSuccessMessage) {
        showToast('Hotel-service links refreshed from database.', 'success');
      }
    } catch (error) {
      console.error('Error loading hotel-service links:', error);
      setHasLoadedFromDb(true);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The request is taking too long. Please make sure the database is running and try again.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Failed to load hotel-service links from database.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  useEffect(() => {
    loadHotelsFromDatabase();
    loadServicesFromDatabase();
    loadHotelServicesFromDatabase(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleConnect = async () => {
    if (selectedId) {
      showToast('You are editing an existing link. Click Clear before adding a new one.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setActionLoading('add');

      const response = await fetchWithTimeout('http://localhost:5000/api/hotel-services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildHotelServiceBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const savedLink: DbHotelService = await response.json();
      const newLink = mapDbHotelServiceToFrontend(savedLink);

      setHotelServices(prev => [newLink, ...prev]);
      clearForm();

      showToast('Service linked to hotel successfully.', 'success');
    } catch (error) {
      console.error('Error linking service to hotel:', error);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The action is taking too long. Please try again in a moment.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Service was not linked to hotel. Please check the details and try again.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleLoadSelected = (link: HotelService) => {
    if (selectedId === link.id) {
      clearForm();
      showToast('Selection cleared.', 'info');
      return;
    }

    setSelectedId(link.id);
    setOriginalHotelId(String(link.hotelId));
    setOriginalServiceId(String(link.serviceId));

    setFormData({
      hotelId: String(link.hotelId),
      serviceId: String(link.serviceId)
    });

    setHotelSearchQuery(getHotelName(link.hotelId));
    setServiceSearchQuery(getServiceName(link.serviceId));
    setShowHotelResults(false);
    setShowServiceResults(false);

    showToast('Hotel-service link loaded for editing.', 'info');
  };

  const handleUpdate = async () => {
    if (!selectedId || !originalHotelId || !originalServiceId) {
      showToast('Choose a link from the table first.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setActionLoading('update');

      const response = await fetchWithTimeout(
        `http://localhost:5000/api/hotel-services/${originalHotelId}/${originalServiceId}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(buildHotelServiceBody())
        }
      );

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const updatedDbLink: DbHotelService = await response.json();
      const updatedLink = mapDbHotelServiceToFrontend(updatedDbLink);

      setHotelServices(prev =>
        prev.map(link =>
          String(link.id) === String(selectedId) ? updatedLink : link
        )
      );

      setSelectedId(updatedLink.id);
      setOriginalHotelId(String(updatedLink.hotelId));
      setOriginalServiceId(String(updatedLink.serviceId));
      setFormData({
        hotelId: String(updatedLink.hotelId),
        serviceId: String(updatedLink.serviceId)
      });
      setHotelSearchQuery(getHotelName(updatedLink.hotelId));
      setServiceSearchQuery(getServiceName(updatedLink.serviceId));

      showToast('Hotel-service link updated successfully.', 'success');
    } catch (error) {
      console.error('Error updating hotel-service link:', error);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The update is taking too long. Please try again in a moment.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Hotel-service link was not updated. Please check the details and try again.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleUnlink = async () => {
    if (!selectedId || !originalHotelId || !originalServiceId) {
      showToast('Choose a link from the table before unlinking.', 'info');
      return;
    }

    try {
      setActionLoading('delete');

      const response = await fetchWithTimeout(
        `http://localhost:5000/api/hotel-services/${originalHotelId}/${originalServiceId}`,
        {
          method: 'DELETE'
        }
      );

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      setHotelServices(prev =>
        prev.filter(link => String(link.id) !== String(selectedId))
      );

      clearForm();

      showToast('Service unlinked from hotel successfully.', 'success');
    } catch (error) {
      console.error('Error unlinking service from hotel:', error);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The unlink action is taking too long. Please try again in a moment.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Service was not unlinked from hotel. Please check connected records and try again.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleRefresh = async () => {
    await loadHotelsFromDatabase();
    await loadServicesFromDatabase();
    await loadHotelServicesFromDatabase(true);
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
            Hotel Services
          </h1>
          <p className="text-gray-500 text-xs mt-1">
            Link existing hotel records with existing service records from PostgreSQL.
          </p>
        </div>

        <div className="relative w-64 mr-2">
          <span className="absolute inset-y-0 left-2.5 flex items-center text-gray-400">
            <Search className="w-3.5 h-3.5" />
          </span>

          <input
            type="search"
            name="hotel-service-search-box"
            id="hotel-service-search-box"
            placeholder="Search existing links..."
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
              <span>Junction Link Builder</span>
            </span>

            <button onClick={clearForm} className="text-[10px] text-blue-600 hover:underline font-bold uppercase cursor-pointer">
              Clear
            </button>
          </div>

          {!selectedId && (
            <div className="text-[11px] bg-slate-50 border border-slate-100 text-slate-500 rounded-lg px-3 py-2 font-semibold">
              New link mode. Search across all existing hotels and all existing services, then connect them.
            </div>
          )}

          {selectedId && (
            <div className="text-[11px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
              Update mode. You can change only the selected hotel-service link. Service tier and price are managed in the Services Catalog screen.
            </div>
          )}

          <div className="relative">
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Target Property / Hotel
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
                placeholder={`Search all ${hotelOptions.length} hotels...`}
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
                    const address = (hotel as any).address || '';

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
                          {[location, address].filter(Boolean).join(' | ') || 'No location filled'}
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="px-3 py-3 text-xs text-gray-400">
                    No matching hotels found.
                  </div>
                )}

                {hotelOptions.length > MAX_SEARCH_RESULTS && (
                  <div className="px-3 py-2 text-[10px] text-slate-400 bg-slate-50 border-t border-slate-100">
                    Showing up to {MAX_SEARCH_RESULTS} results. Type more letters to find a specific hotel from all {hotelOptions.length} hotels.
                  </div>
                )}
              </div>
            )}

            {formData.hotelId && (
              <div className="mt-2 text-[10px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
                Selected hotel: {getHotelName(formData.hotelId)}
              </div>
            )}
          </div>

          <div className="relative">
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Service Offering Available
            </label>

            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-400" />

              <input
                type="search"
                value={serviceSearchQuery}
                onChange={(e) => {
                  setServiceSearchQuery(e.target.value);
                  setShowServiceResults(true);
                  setFormData(prev => ({
                    ...prev,
                    serviceId: ''
                  }));
                }}
                onFocus={() => setShowServiceResults(true)}
                placeholder={`Search all ${serviceOptions.length} services...`}
                autoComplete="new-password"
                className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 bg-white focus:border-blue-500 outline-none"
              />
            </div>

            {showServiceResults && (
              <div className="absolute z-40 mt-1 w-full max-h-64 overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-xl">
                {serviceSearchResults.length > 0 ? (
                  serviceSearchResults.map(service => {
                    const serviceName = service.serviceName || service.name || 'Unnamed service';
                    const price = service.price === undefined || service.price === null ? 'Not filled' : `$${Number(service.price).toFixed(2)}`;

                    return (
                      <button
                        key={service.id}
                        type="button"
                        onClick={() => selectService(service)}
                        className="w-full text-left px-3 py-2 hover:bg-blue-50 border-b border-gray-50 last:border-b-0"
                      >
                        <div className="text-xs font-bold text-gray-900">
                          {serviceName}
                        </div>
                        <div className="text-[10px] text-gray-500 mt-0.5">
                          {price} {service.isPremium ? '| Premium' : '| Regular'}
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="px-3 py-3 text-xs text-gray-400">
                    No matching services found.
                  </div>
                )}

                {serviceOptions.length > MAX_SEARCH_RESULTS && (
                  <div className="px-3 py-2 text-[10px] text-slate-400 bg-slate-50 border-t border-slate-100">
                    Showing up to {MAX_SEARCH_RESULTS} results. Type more letters to find a specific service from all {serviceOptions.length} services.
                  </div>
                )}
              </div>
            )}

            {formData.serviceId && (
              <div className="mt-2 text-[10px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
                Selected service: {getServiceName(formData.serviceId)}
              </div>
            )}

            <p className="text-[10px] text-slate-400 font-semibold mt-1">
              Service tier and price come from the Services Catalog and cannot be edited in this link screen.
            </p>
          </div>

          <div className="space-y-2 pt-2 border-t border-gray-50 font-semibold text-xs">
            <button
              onClick={handleConnect}
              disabled={actionLoading !== null || Boolean(selectedId)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2.5 text-xs font-bold flex items-center justify-center space-x-2 shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{actionLoading === 'add' ? 'Connecting...' : 'Connect Service to Hotel'}</span>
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
              {actionLoading === 'update' ? 'Updating...' : 'Update Link'}
            </button>

            <button
              disabled={!selectedId || actionLoading !== null}
              onClick={handleUnlink}
              className={`w-full border text-center rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                selectedId
                  ? 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100'
                  : 'border-gray-100 bg-gray-50 text-gray-400 cursor-not-allowed'
              }`}
            >
              {actionLoading === 'delete' ? 'Unlinking...' : 'Unlink Service'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <span className="font-semibold text-xs text-gray-700 font-display">
              Active Amenity Mappings ({filteredHotelServices.length})
            </span>

            <div className="flex items-center gap-2">
              <button
                onClick={clearFilters}
                className="px-3 py-1.5 border border-blue-200 rounded-lg text-xs font-semibold bg-white text-blue-700 hover:bg-blue-50"
              >
                Clear Filters
              </button>

              <button
                onClick={handleRefresh}
                disabled={actionLoading !== null}
                className="p-1 px-2.5 border border-gray-200 rounded-lg text-xs font-semibold hover:bg-gray-50 transition cursor-pointer flex items-center space-x-1 disabled:opacity-50"
              >
                <RefreshCw className="w-3 h-3" />
                <span>{actionLoading === 'refresh' ? 'Refreshing...' : 'Refresh DB'}</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
            <div className="overflow-x-auto max-h-[620px] overflow-y-auto">
              <table className="w-full text-left text-xs min-w-[760px]">
                <thead className="bg-gray-50 text-gray-400 uppercase text-[10px] tracking-wider font-bold sticky top-0 z-10">
                  <tr>
                    <th className="px-5 py-3 w-10"></th>
                    <th className="px-5 py-3">#</th>
                    <th className="px-5 py-3">Hotel Name</th>
                    <th className="px-5 py-3">Service Name</th>
                    <th className="px-5 py-3 text-center">Tier</th>
                    <th className="px-5 py-3 text-right">Service Price</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                  {!hasLoadedFromDb && (
                    <tr>
                      <td colSpan={6} className="text-center py-10 text-gray-400">
                        Loading hotel-service links from database...
                      </td>
                    </tr>
                  )}

                  {hasLoadedFromDb && filteredHotelServices.map((link, index) => {
                    const isSelected = selectedId === link.id;
                    const servicePrice = getServicePrice(link.serviceId);
                    const isPremium = getServicePremium(link.serviceId);

                    return (
                      <tr
                        key={link.id}
                        onClick={() => handleLoadSelected(link)}
                        className={`hover:bg-blue-50/50 cursor-pointer transition ${
                          isSelected ? 'bg-blue-50/60 font-semibold' : ''
                        }`}
                      >
                        <td
                          className="px-5 py-4 text-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLoadSelected(link);
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleLoadSelected(link)}
                            className="rounded text-blue-600 focus:ring-blue-400 w-3.5 h-3.5"
                          />
                        </td>

                        <td className="px-5 py-4 font-bold text-gray-500">
                          {index + 1}
                        </td>

                        <td className="px-5 py-4 font-semibold text-gray-900">
                          <div className="flex items-center space-x-1.5">
                            <Building className="w-3.5 h-3.5 text-gray-400" />
                            <span>{getHotelName(link.hotelId)}</span>
                          </div>
                        </td>

                        <td className="px-5 py-4 text-blue-600 font-bold">
                          <div className="flex items-center space-x-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-blue-400 mt-0.5" />
                            <span>{getServiceName(link.serviceId)}</span>
                          </div>
                        </td>

                        <td className="px-5 py-4 text-center">
                          <span className={`inline-flex items-center px-2 py-0.5 text-[9px] font-bold rounded-full ${
                            isPremium
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-gray-100 text-gray-600'
                          }`}>
                            {isPremium ? 'Premium' : 'Regular'}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right font-extrabold text-blue-600">
                          {servicePrice === undefined ? 'Not filled' : `$${servicePrice.toFixed(2)}`}
                        </td>
                      </tr>
                    );
                  })}

                  {hasLoadedFromDb && filteredHotelServices.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center py-10 text-gray-400">
                        No hotel-service links found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-gray-50 flex items-center justify-between text-[11px] text-gray-500 font-medium">
              <span>
                Showing {filteredHotelServices.length} of {visibleHotelServices.length} entries
              </span>

              <div className="flex items-center space-x-1">
                <button className="px-2.5 py-1 border border-gray-200 rounded bg-white">
                  1
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
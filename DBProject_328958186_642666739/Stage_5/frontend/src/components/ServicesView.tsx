import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Search,
  Plus,
  Trash2,
  Gem
} from 'lucide-react';
import { Service } from '../types';

interface ServicesViewProps {
  services: Service[];
  setServices: React.Dispatch<React.SetStateAction<Service[]>>;
}

type DbService = {
  service_id: number;
  service_name: string | null;
  service_description: string | null;
  service_price: number | string | null;
  is_premium: boolean | null;
};

type ActionLoading = null | 'refresh' | 'add' | 'update' | 'delete';

export default function ServicesView({ services, setServices }: ServicesViewProps) {
  const emptyForm: Partial<Service> = {
    serviceName: '',
    name: '',
    price: undefined,
    description: '',
    isPremium: false
  };

  const [formData, setFormData] = useState<Partial<Service>>(emptyForm);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [premiumFilter, setPremiumFilter] = useState<'All' | 'Premium' | 'Regular'>('All');

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');
  const [actionLoading, setActionLoading] = useState<ActionLoading>(null);
  const [hasLoadedFromDb, setHasLoadedFromDb] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('');
  const itemsPerPage = 100;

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
        return 'A service with this name already exists. Please use a different service name.';
      }

      if (
        lowerMessage.includes('foreign key') ||
        lowerMessage.includes('referenced') ||
        lowerMessage.includes('still referenced') ||
        lowerMessage.includes('violates')
      ) {
        return 'This service is connected to hotels. Please update the hotel-service links first, then try again.';
      }

      if (
        lowerMessage.includes('price') ||
        lowerMessage.includes('check constraint') ||
        lowerMessage.includes('negative')
      ) {
        return 'Service price cannot be negative.';
      }

      if (
        lowerMessage.includes('trigger') ||
        lowerMessage.includes('exception') ||
        lowerMessage.includes('raise')
      ) {
        return 'The action cannot be completed because it does not match the service rules. Please check the service details.';
      }

      return 'The action could not be completed. Please check the service details and try again.';
    } catch {
      return 'The action could not be completed. Please try again.';
    }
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

  const buildServiceBody = () => {
    return {
      serviceName: cleanText(formData.serviceName || formData.name) || null,
      serviceDescription: cleanText(formData.description) || null,
      servicePrice: formData.price ?? null,
      isPremium: Boolean(formData.isPremium)
    };
  };

  const clearForm = () => {
    setFormData(emptyForm);
    setSelectedId(null);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setPremiumFilter('All');
    setCurrentPage(1);
    setPageInput('');
    showToast('Filters cleared.', 'info');
  };

  const isDuplicateServiceName = () => {
    const serviceName = cleanText(formData.serviceName || formData.name).toLowerCase();

    if (!serviceName) {
      return false;
    }

    return services.some(service => {
      const existingName = cleanText(service.serviceName || service.name).toLowerCase();
      const isDifferentRecord = String(service.id) !== String(selectedId);

      return existingName === serviceName && isDifferentRecord;
    });
  };

  const validateForm = () => {
    if (!cleanText(formData.serviceName || formData.name)) {
      showToast('Please enter a service name.', 'error');
      return false;
    }

    if (formData.price !== undefined && Number(formData.price) < 0) {
      showToast('Service price cannot be negative.', 'error');
      return false;
    }

    if (isDuplicateServiceName()) {
      showToast('A service with this name already exists. Please use a different service name.', 'error');
      return false;
    }

    return true;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;

      setFormData(prev => ({
        ...prev,
        isPremium: checked
      }));

      return;
    }

    if (name === 'price') {
      if (value === '') {
        setFormData(prev => ({
          ...prev,
          price: undefined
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
        price
      }));

      return;
    }

    if (name === 'serviceName') {
      setFormData(prev => ({
        ...prev,
        serviceName: value,
        name: value
      }));

      return;
    }

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const loadServicesFromDatabase = async (showSuccessMessage = false) => {
    try {
      setActionLoading('refresh');

      const response = await fetchWithTimeout('http://localhost:5000/api/services');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbService[] = await response.json();
      const mappedServices = data.map(mapDbServiceToFrontend);

      setServices(mappedServices);
      setHasLoadedFromDb(true);
      clearForm();

      if (showSuccessMessage) {
        showToast('Services refreshed from database.', 'success');
      }
    } catch (error) {
      console.error('Error loading services:', error);
      setHasLoadedFromDb(true);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The request is taking too long. Please make sure the database is running and try again.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Failed to load services from database.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  useEffect(() => {
    loadServicesFromDatabase(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAdd = async () => {
    if (selectedId) {
      showToast('You are editing an existing service. Click Add New Service before adding a new one.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setActionLoading('add');

      const response = await fetchWithTimeout('http://localhost:5000/api/services', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildServiceBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const savedService: DbService = await response.json();
      const newService = mapDbServiceToFrontend(savedService);

      setServices(prev => [newService, ...prev]);
      clearForm();

      showToast(`Service "${newService.serviceName || newService.name}" added successfully.`, 'success');
    } catch (error) {
      console.error('Error adding service:', error);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The action is taking too long. Please try again in a moment.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Service was not added. Please check the details and try again.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleLoadSelected = (service: Service) => {
    if (selectedId === service.id) {
      clearForm();
      showToast('Selection cleared.', 'info');
      return;
    }

    const serviceName = service.serviceName || service.name || '';

    setSelectedId(service.id);

    setFormData({
      serviceName,
      name: serviceName,
      price:
        service.price === null || service.price === undefined
          ? undefined
          : Number(service.price),
      description: service.description || '',
      isPremium: Boolean(service.isPremium)
    });

    showToast(`Service "${serviceName || 'selected'}" loaded for editing.`, 'info');
  };

  const handleUpdate = async () => {
    if (!selectedId) {
      showToast('Choose a service from the list first.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setActionLoading('update');

      const response = await fetchWithTimeout(`http://localhost:5000/api/services/${selectedId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildServiceBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const updatedDbService: DbService = await response.json();
      const updatedService = mapDbServiceToFrontend(updatedDbService);

      setServices(prev =>
        prev.map(service =>
          String(service.id) === String(selectedId) ? updatedService : service
        )
      );

      setSelectedId(updatedService.id);
      setFormData({
        serviceName: updatedService.serviceName || updatedService.name || '',
        name: updatedService.serviceName || updatedService.name || '',
        price:
          updatedService.price === null || updatedService.price === undefined
            ? undefined
            : Number(updatedService.price),
        description: updatedService.description || '',
        isPremium: Boolean(updatedService.isPremium)
      });

      showToast(`Service "${updatedService.serviceName || updatedService.name}" updated successfully.`, 'success');
    } catch (error) {
      console.error('Error updating service:', error);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The update is taking too long. Please try again in a moment.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Service was not updated. Please check the details and try again.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async () => {
    if (!selectedId) {
      showToast('Choose a service from the list before deleting.', 'info');
      return;
    }

    try {
      setActionLoading('delete');

      const response = await fetchWithTimeout(`http://localhost:5000/api/services/${selectedId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      setServices(prev => prev.filter(service => String(service.id) !== String(selectedId)));
      clearForm();

      showToast('Selected service deleted successfully.', 'success');
    } catch (error) {
      console.error('Error deleting service:', error);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The delete action is taking too long. Please try again in a moment.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Service was not deleted. Please check connected records and try again.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const visibleServices = hasLoadedFromDb ? services : [];

  const filteredServices = useMemo(() => {
    const search = searchQuery.toLowerCase().trim();

    return visibleServices.filter(service => {
      const serviceName = service.serviceName || service.name || '';
      const description = service.description || '';
      const premiumText = service.isPremium ? 'premium' : 'regular';

      const searchableText = [
        serviceName,
        description,
        service.price,
        premiumText
      ]
        .join(' ')
        .toLowerCase();

      const matchesSearch = searchableText.includes(search);

      const matchesPremium =
        premiumFilter === 'All' ||
        (premiumFilter === 'Premium' && service.isPremium) ||
        (premiumFilter === 'Regular' && !service.isPremium);

      return matchesSearch && matchesPremium;
    });
  }, [visibleServices, searchQuery, premiumFilter]);

  const premiumCount = visibleServices.filter(service => service.isPremium).length;
  const regularCount = visibleServices.filter(service => !service.isPremium).length;
  const pricedServices = visibleServices.filter(service => service.price !== undefined && service.price !== null);
  const averagePrice = pricedServices.length === 0
    ? 0
    : pricedServices.reduce((sum, service) => sum + Number(service.price || 0), 0) / pricedServices.length;

  const totalPages = Math.ceil(filteredServices.length / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const indexOfLastService = safeCurrentPage * itemsPerPage;
  const indexOfFirstService = indexOfLastService - itemsPerPage;
  const currentServices = filteredServices.slice(indexOfFirstService, indexOfLastService);

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
    setPageInput('');
  };

  const handlePremiumFilterChange = (value: 'All' | 'Premium' | 'Regular') => {
    setPremiumFilter(value);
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
    const text = value === null || value === undefined || value === '' ? 'Not filled' : String(value);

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
        <div className={`fixed top-4 right-4 z-50 text-white text-xs font-semibold py-3 px-5 rounded-xl border border-gray-800 shadow-2xl ${getToastClass()}`}>
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-gray-900 tracking-tight">
            Services Catalog
          </h1>
          <p className="text-gray-500 text-xs mt-1">
            Manage service names, descriptions, prices and premium service status from PostgreSQL.
          </p>
        </div>

        <div className="relative w-64 mr-2">
          <span className="absolute inset-y-0 left-2.5 flex items-center text-gray-400">
            <Search className="w-3.5 h-3.5" />
          </span>

          <input
            type="search"
            name="service-search-box"
            id="service-search-box"
            placeholder="Search service amenities..."
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            autoComplete="new-password"
            className="pl-8 pr-3 py-1.5 w-full bg-white border border-gray-200 rounded-xl text-xs font-medium focus:ring-1 focus:ring-blue-500 outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-xs">
          <div className="text-[10px] text-gray-400 font-bold uppercase">Total Services</div>
          <div className="text-xl font-bold text-gray-900 mt-1">{visibleServices.length}</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-xs">
          <div className="text-[10px] text-gray-400 font-bold uppercase">Premium</div>
          <div className="text-xl font-bold text-gray-900 mt-1">{premiumCount}</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-xs">
          <div className="text-[10px] text-gray-400 font-bold uppercase">Regular</div>
          <div className="text-xl font-bold text-gray-900 mt-1">{regularCount}</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-100 p-4 shadow-xs">
          <div className="text-[10px] text-gray-400 font-bold uppercase">Avg Price</div>
          <div className="text-xl font-bold text-gray-900 mt-1">${averagePrice.toFixed(2)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-6 lg:col-span-4 space-y-4">
          <div className="pb-2 border-b border-gray-50 flex justify-between items-center">
            <span className="font-semibold text-sm text-gray-800 flex items-center space-x-1.5">
              <Sparkles className="w-4.5 h-4.5 text-blue-600" />
              <span>Configure Service</span>
            </span>

            <button onClick={clearForm} className="text-[10px] text-blue-600 hover:underline font-bold uppercase cursor-pointer">
              Add New Service
            </button>
          </div>

          {!selectedId && (
            <div className="text-[11px] bg-slate-50 border border-slate-100 text-slate-500 rounded-lg px-3 py-2 font-semibold">
              New service mode. Fill the service details and click Add Service.
            </div>
          )}

          {selectedId && (
            <div className="text-[11px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
              Update mode. Click the same card again or Add New Service to cancel selection.
            </div>
          )}

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Service Name / Title
            </label>

            <input
              type="text"
              name="serviceName"
              value={formData.serviceName || ''}
              onChange={handleInputChange}
              placeholder="Example: VIP Helicopter Transfer"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Service Price ($)
            </label>

            <input
              type="number"
              name="price"
              value={formData.price ?? ''}
              onChange={handleInputChange}
              placeholder="Enter service price"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Service Description
            </label>

            <textarea
              name="description"
              rows={4}
              value={formData.description || ''}
              onChange={handleInputChange}
              placeholder="Describe the service, conditions and important notes..."
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none resize-none"
            />
          </div>

          <div className="flex items-center space-x-2 py-1">
            <input
              type="checkbox"
              id="isPremiumService"
              name="isPremium"
              checked={!!formData.isPremium}
              onChange={handleInputChange}
              className="rounded text-blue-600 focus:ring-blue-400 w-4 h-4 cursor-pointer"
            />

            <label htmlFor="isPremiumService" className="text-xs font-semibold text-gray-700 cursor-pointer select-none">
              Premium Service
            </label>
          </div>

          <div className="space-y-2 pt-2 border-t border-gray-50">
            <button
              onClick={handleAdd}
              disabled={actionLoading !== null || Boolean(selectedId)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2.5 text-xs font-bold flex items-center justify-center space-x-2 shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{actionLoading === 'add' ? 'Adding...' : 'Add Service'}</span>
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
              {actionLoading === 'update' ? 'Updating...' : 'Update Service'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col">
              <span className="font-semibold text-xs text-gray-700">
                Service Directory ({filteredServices.length})
              </span>
              <span className="text-[10px] text-gray-400 mt-1">
                Premium: {premiumCount} | Regular: {regularCount}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={premiumFilter}
                onChange={(e) => handlePremiumFilterChange(e.target.value as 'All' | 'Premium' | 'Regular')}
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-semibold bg-white text-gray-600 outline-none cursor-pointer"
              >
                <option value="All">All Services</option>
                <option value="Premium">Premium Only</option>
                <option value="Regular">Regular Only</option>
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
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center space-x-1 border transition ${
                  selectedId
                    ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100 cursor-pointer'
                    : 'bg-gray-50 text-gray-400 border-gray-100 cursor-not-allowed'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{actionLoading === 'delete' ? 'Deleting...' : 'Delete Selected'}</span>
              </button>
            </div>
          </div>

          {!hasLoadedFromDb && (
            <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-10 text-center text-gray-400 text-xs">
              Loading services from database...
            </div>
          )}

          {hasLoadedFromDb && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {currentServices.map(service => {
                const isSelected = selectedId === service.id;
                const serviceName = service.serviceName || service.name || 'Unnamed service';

                return (
                  <div
                    key={service.id}
                    onClick={() => handleLoadSelected(service)}
                    className={`bg-white rounded-xl border transition p-5 flex flex-col justify-between hover:shadow-xs cursor-pointer ${
                      isSelected ? 'border-blue-600 ring-2 ring-blue-500/20 shadow-xs bg-blue-50/10' : 'border-gray-100'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center space-x-1.5">
                            {service.isPremium && (
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-wide bg-amber-100 text-amber-800 border border-amber-200">
                                Premium
                              </span>
                            )}
                          </div>

                          <h3 className="font-display font-bold text-gray-900 text-sm mt-0.5">
                            {highlightSearch(serviceName)}
                          </h3>
                        </div>

                        <span className={`p-1.5 rounded-lg ${service.isPremium ? 'bg-amber-100 text-amber-700 border border-amber-200' : 'bg-blue-50 text-blue-600'}`}>
                          <Gem className="w-4 h-4" />
                        </span>
                      </div>

                      <p className="text-gray-500 text-xs mt-2 leading-relaxed font-normal min-h-[40px]">
                        {highlightSearch(service.description || 'No description filled.')}
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-gray-50 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] text-gray-400 font-bold block uppercase tracking-wider">
                          Service Price
                        </span>

                        <span className="text-lg font-extrabold text-blue-600">
                          {highlightSearch(service.price === undefined || service.price === null
                            ? 'Not filled'
                            : `$${Number(service.price).toFixed(2)}`)}
                        </span>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleLoadSelected(service);
                        }}
                        className="px-3 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 text-xs font-semibold rounded-lg transition"
                      >
                        Edit
                      </button>
                    </div>
                  </div>
                );
              })}

              {filteredServices.length === 0 && (
                <div className="col-span-full bg-white rounded-2xl border border-gray-100 shadow-xs p-10 text-center text-gray-400 text-xs">
                  No services found.
                </div>
              )}
            </div>
          )}

          {hasLoadedFromDb && filteredServices.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-100 shadow-xs p-4 flex flex-wrap items-center justify-between gap-3 text-[11px] text-gray-500 font-medium">
              <span>
                Showing {indexOfFirstService + 1} - {Math.min(indexOfLastService, filteredServices.length)} of {filteredServices.length} services
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 border border-gray-200 rounded-md bg-gray-50">
                  {itemsPerPage} cards per page
                </span>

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
          )}
        </div>
      </div>
    </div>
  );
}
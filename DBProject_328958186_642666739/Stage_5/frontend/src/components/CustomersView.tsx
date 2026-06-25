import React, { useMemo, useState } from 'react';
import {
  Users,
  Search,
  Plus,
  Trash2,
  RefreshCw,
  HelpCircle
} from 'lucide-react';
import { Customer } from '../types';

interface CustomersViewProps {
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
}

type DbCustomer = {
  customer_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  birth_date: string;
  passport_number: string;
  country: string | null;
  phone_verified: boolean | null;
  preferred_destination: string | null;
};

type SortOption =
  | 'row'
  | 'firstName'
  | 'lastName'
  | 'email'
  | 'phone'
  | 'birthDate'
  | 'passportNumber'
  | 'country'
  | 'phoneVerified'
  | 'preferredDestination';

type SortDirection = 'asc' | 'desc';

export default function CustomersView({ customers, setCustomers }: CustomersViewProps) {
  const emptyForm: Partial<Customer> = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    birthDate: '',
    passportNumber: '',
    country: '',
    preferredDestination: '',
    phoneVerified: false,
    status: ''
  };

  const [formData, setFormData] = useState<Partial<Customer>>(emptyForm);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [verifiedFilter, setVerifiedFilter] = useState<'All' | 'Verified' | 'Unverified'>('All');
  const [sortOption, setSortOption] = useState<SortOption>('row');
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');
  const [isSaving, setIsSaving] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('');

  const itemsPerPage = 1000;

  const cleanText = (value: string | null | undefined) => {
    return value ? value.trim() : '';
  };

  const displayText = (value: string | number | boolean | null | undefined) => {
    if (value === null || value === undefined || value === '') {
      return '—';
    }

    return String(value);
  };

  const displayCountry = (value: string | null | undefined) => {
    const country = cleanText(value);

    if (!country) {
      return 'Not filled';
    }

    return country;
  };

  const mapDbCustomerToFrontend = (customer: DbCustomer): Customer => {
    const verified = Boolean(customer.phone_verified);

    return {
      id: String(customer.customer_id),
      firstName: cleanText(customer.first_name),
      lastName: cleanText(customer.last_name),
      email: cleanText(customer.email),
      phone: cleanText(customer.phone),
      birthDate: customer.birth_date ? customer.birth_date.substring(0, 10) : '',
      passportNumber: cleanText(customer.passport_number),
      country: cleanText(customer.country),
      preferredDestination: cleanText(customer.preferred_destination),
      phoneVerified: verified,
      status: verified ? 'Verified' : 'Unverified'
    } as Customer;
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

  const getResponseErrorMessage = async (response: Response, action: 'add' | 'update' | 'delete' = 'add') => {
    try {
      const data = await response.json();
      const message = String(data?.detail || data?.error || data?.message || '');

      const lowerMessage = message.toLowerCase();

      if (
        lowerMessage.includes('duplicate') ||
        lowerMessage.includes('unique') ||
        lowerMessage.includes('already exists')
      ) {
        if (lowerMessage.includes('passport')) {
          return 'Passport number already exists for another customer.';
        }

        if (lowerMessage.includes('email')) {
          return 'Email address already exists for another customer.';
        }

        return 'This customer already exists. Email and passport number must be unique.';
      }

      if (
        action === 'delete' &&
        (
          lowerMessage.includes('foreign key') ||
          lowerMessage.includes('referenced') ||
          lowerMessage.includes('connected') ||
          lowerMessage.includes('violates')
        )
      ) {
        return 'This customer cannot be deleted because existing bookings are linked to this customer.';
      }

      return message || `Request failed with status ${response.status}`;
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
    setVerifiedFilter('All');
    setSortOption('row');
    setSortDirection('asc');
    setCurrentPage(1);
    setPageInput('');
    showToast('Filters and sorting cleared.', 'info');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;

      setFormData(prev => ({
        ...prev,
        [name]: checked,
        status: checked ? 'Verified' : 'Unverified'
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const buildCustomerBody = () => {
    return {
      firstName: cleanText(formData.firstName),
      lastName: cleanText(formData.lastName),
      email: cleanText(formData.email),
      phone: cleanText(formData.phone),
      birthDate: formData.birthDate || '',
      passportNumber: cleanText(formData.passportNumber),
      country: cleanText(formData.country) || null,
      phoneVerified: Boolean(formData.phoneVerified),
      preferredDestination: cleanText(formData.preferredDestination) || null
    };
  };

  const normalizedEmail = () => cleanText(formData.email).toLowerCase();
  const normalizedPassport = () => cleanText(formData.passportNumber).toLowerCase();

  const emailExistsForAnotherCustomer = () => {
    const email = normalizedEmail();

    if (!email) {
      return false;
    }

    return customers.some(customer =>
      customer.id !== selectedId &&
      cleanText(customer.email).toLowerCase() === email
    );
  };

  const passportExistsForAnotherCustomer = () => {
    const passportNumber = normalizedPassport();

    if (!passportNumber) {
      return false;
    }

    return customers.some(customer =>
      customer.id !== selectedId &&
      cleanText(customer.passportNumber).toLowerCase() === passportNumber
    );
  };

  const validateForm = () => {
    if (!cleanText(formData.firstName)) {
      showToast('First name is required.', 'error');
      return false;
    }

    if (!cleanText(formData.lastName)) {
      showToast('Last name is required.', 'error');
      return false;
    }

    if (!cleanText(formData.email)) {
      showToast('Email address is required.', 'error');
      return false;
    }

    if (!cleanText(formData.phone)) {
      showToast('Phone number is required.', 'error');
      return false;
    }

    if (!formData.birthDate) {
      showToast('Birth date is required.', 'error');
      return false;
    }

    if (!cleanText(formData.passportNumber)) {
      showToast('Passport number is required.', 'error');
      return false;
    }

    if (emailExistsForAnotherCustomer()) {
      showToast('Email address already exists for another customer.', 'error');
      return false;
    }

    if (passportExistsForAnotherCustomer()) {
      showToast('Passport number already exists for another customer.', 'error');
      return false;
    }

    return true;
  };

  const handleAdd = async () => {
    if (selectedId) {
      showToast('You are editing an existing customer. Click New Customer before adding.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch('http://localhost:5000/api/customers', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildCustomerBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response, 'add'));
      }

      const savedCustomer: DbCustomer = await response.json();
      const newCustomer = mapDbCustomerToFrontend(savedCustomer);

      setCustomers(prev => [...prev, newCustomer]);

      clearForm();
      clearFilters();
      setCurrentPage(1);

      showToast(`Customer ${newCustomer.firstName} ${newCustomer.lastName} added successfully.`, 'success');
    } catch (error) {
      console.error('Error adding customer:', error);
      showToast(error instanceof Error ? error.message : 'Failed to add customer.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadSelected = (customer: Customer) => {
    if (selectedId === customer.id) {
      clearForm();
      showToast('Selection cleared.', 'info');
      return;
    }

    const verified = Boolean(customer.phoneVerified);

    setSelectedId(customer.id);

    setFormData({
      firstName: cleanText(customer.firstName),
      lastName: cleanText(customer.lastName),
      email: cleanText(customer.email),
      phone: cleanText(customer.phone),
      birthDate: customer.birthDate || '',
      passportNumber: cleanText(customer.passportNumber),
      country: cleanText(customer.country),
      preferredDestination: cleanText(customer.preferredDestination),
      phoneVerified: verified,
      status: verified ? 'Verified' : 'Unverified'
    });

    showToast(`Loaded ${customer.firstName} ${customer.lastName} for update.`, 'info');
  };

  const handleUpdate = async () => {
    if (!selectedId) {
      showToast('Click a customer row first, then update.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch(`http://localhost:5000/api/customers/${selectedId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildCustomerBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response, 'update'));
      }

      const updatedDbCustomer: DbCustomer = await response.json();
      const updatedCustomer = mapDbCustomerToFrontend(updatedDbCustomer);

      setCustomers(prev =>
        prev.map(customer =>
          customer.id === selectedId ? updatedCustomer : customer
        )
      );

      setSelectedId(updatedCustomer.id);
      setFormData(updatedCustomer);

      showToast(`Customer ${updatedCustomer.firstName} ${updatedCustomer.lastName} updated successfully.`, 'success');
    } catch (error) {
      console.error('Error updating customer:', error);
      showToast(error instanceof Error ? error.message : 'Failed to update customer.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSelected = async () => {
    if (!selectedId) {
      showToast('Select a customer row before deleting.', 'info');
      return;
    }

    const customerToDelete = customers.find(c => c.id === selectedId);

    try {
      setIsSaving(true);

      const response = await fetch(`http://localhost:5000/api/customers/${selectedId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response, 'delete'));
      }

      setCustomers(prev => prev.filter(customer => customer.id !== selectedId));
      clearForm();

      showToast(`Customer ${customerToDelete?.firstName || ''} ${customerToDelete?.lastName || ''} deleted successfully.`, 'success');
    } catch (error) {
      console.error('Error deleting customer:', error);
      showToast(
        error instanceof Error
          ? error.message
          : 'This customer cannot be deleted because existing bookings are linked to this customer.',
        'error'
      );
    } finally {
      setIsSaving(false);
    }
  };


  const processedCustomers = useMemo(() => {
    const searchVal = searchQuery.toLowerCase().trim();

    const withRows = customers.map((customer, index) => ({
      customer,
      rowNumber: index + 1
    }));

    const filtered = withRows.filter(item => {
      const customer = item.customer;
      const status = customer.phoneVerified ? 'Verified' : 'Unverified';
      const countryValue = displayCountry(customer.country);

      const searchableText = [
        item.rowNumber,
        customer.firstName,
        customer.lastName,
        `${customer.firstName || ''} ${customer.lastName || ''}`,
        customer.email,
        customer.phone,
        customer.birthDate,
        customer.passportNumber,
        countryValue,
        customer.preferredDestination,
        status
      ]
        .join(' ')
        .toLowerCase();

      const matchesSearch = searchableText.includes(searchVal);

      if (verifiedFilter === 'All') {
        return matchesSearch;
      }

      return matchesSearch && status === verifiedFilter;
    });

    if (sortOption === 'row' && sortDirection === 'asc') {
      return filtered;
    }

    const sorted = [...filtered].sort((a, b) => {
      const getValue = (item: typeof filtered[number]) => {
        const customer = item.customer;

        switch (sortOption) {
          case 'row':
            return item.rowNumber;
          case 'firstName':
            return cleanText(customer.firstName).toLowerCase();
          case 'lastName':
            return cleanText(customer.lastName).toLowerCase();
          case 'email':
            return cleanText(customer.email).toLowerCase();
          case 'phone':
            return cleanText(customer.phone).toLowerCase();
          case 'birthDate':
            return customer.birthDate || '';
          case 'passportNumber':
            return cleanText(customer.passportNumber).toLowerCase();
          case 'country':
            return displayCountry(customer.country).toLowerCase();
          case 'phoneVerified':
            return customer.phoneVerified ? 'yes' : 'no';
          case 'preferredDestination':
            return cleanText(customer.preferredDestination).toLowerCase();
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
  }, [customers, searchQuery, verifiedFilter, sortOption, sortDirection]);

  const totalPages = Math.ceil(processedCustomers.length / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const indexOfLastCustomer = safeCurrentPage * itemsPerPage;
  const indexOfFirstCustomer = indexOfLastCustomer - itemsPerPage;
  const currentCustomers = processedCustomers.slice(indexOfFirstCustomer, indexOfLastCustomer);

  const goToPage = () => {
    const wantedPage = Number(pageInput);

    if (!wantedPage || wantedPage < 1 || wantedPage > totalPages) {
      showToast(`Page must be between 1 and ${totalPages}.`, 'error');
      return;
    }

    setCurrentPage(wantedPage);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
    setPageInput('');
  };

  const handleFilterChange = (value: 'All' | 'Verified' | 'Unverified') => {
    setVerifiedFilter(value);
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

  const highlightSearch = (value: string | number | boolean | undefined | null) => {
    const text = value === null || value === undefined || value === '' ? '—' : String(value);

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


  const totalCustomersCount = customers.length;
  const verifiedCustomersCount = customers.filter(customer => Boolean(customer.phoneVerified)).length;
  const unverifiedCustomersCount = totalCustomersCount - verifiedCustomersCount;
  const uniqueCustomerCountriesCount = Array.from(
    new Set(
      customers
        .map(customer => cleanText(customer.country))
        .filter(Boolean)
    )
  ).length;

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
            Customer Management
          </h1>
          <p className="text-gray-500 text-xs mt-1">
            Search, filter, sort, add, update and delete real customer records from PostgreSQL.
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
            placeholder="Search all customers by row, name, email, phone, passport, country..."
            className="w-full pl-9 pr-4 py-2 border border-gray-200 bg-white rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 transition outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-6 lg:col-span-4 space-y-4">
          <div className="flex justify-between items-center pb-2 border-b border-gray-50">
            <div className="flex items-center space-x-2 text-blue-600 font-semibold text-sm">
              <Users className="w-4 h-4" />
              <span>Customer Details</span>
            </div>

            <button
              onClick={clearForm}
              className="text-[10px] text-blue-600 hover:underline font-bold uppercase cursor-pointer"
            >
              New Customer
            </button>
          </div>

          {!selectedId && (
            <div className="text-[11px] bg-gray-50 border border-gray-100 text-gray-500 rounded-lg px-3 py-2 font-semibold">
              New customer mode. Fill the form and click Add New.
            </div>
          )}

          {selectedId && (
            <div className="text-[11px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
              Update mode. Click the same row again or New Customer to cancel selection.
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                First Name
              </label>
              <input
                type="text"
                name="firstName"
                value={formData.firstName || ''}
                onChange={handleInputChange}
                placeholder="Enter first name"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Last Name
              </label>
              <input
                type="text"
                name="lastName"
                value={formData.lastName || ''}
                onChange={handleInputChange}
                placeholder="Enter last name"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Email Address
            </label>
            <input
              type="email"
              name="email"
              value={formData.email || ''}
              onChange={handleInputChange}
              placeholder="Enter email"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Phone
              </label>
              <input
                type="text"
                name="phone"
                value={formData.phone || ''}
                onChange={handleInputChange}
                placeholder="Enter phone"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Birth Date
              </label>
              <input
                type="date"
                name="birthDate"
                value={formData.birthDate || ''}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium text-gray-700 focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Passport Number
              </label>
              <input
                type="text"
                name="passportNumber"
                value={formData.passportNumber || ''}
                onChange={handleInputChange}
                placeholder="Enter passport"
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
              />
            </div>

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
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Preferred Destination
            </label>
            <input
              type="text"
              name="preferredDestination"
              value={formData.preferredDestination || ''}
              onChange={handleInputChange}
              placeholder="Optional"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
            />
          </div>

          <div className="flex items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-100">
            <div>
              <span className="block text-xs font-bold text-gray-800">
                Phone Verified
              </span>
              <span className="text-[10px] text-gray-500">
                Matches phone_verified in the database
              </span>
            </div>

            <label className="relative inline-flex items-center cursor-pointer select-none">
              <input
                type="checkbox"
                name="phoneVerified"
                checked={Boolean(formData.phoneVerified)}
                onChange={handleInputChange}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div className="flex space-x-3 pt-2">
            <button
              onClick={handleAdd}
              disabled={isSaving || Boolean(selectedId)}
              className="flex-1 bg-blue-600 text-white rounded-lg px-4 py-2.5 text-xs font-bold flex items-center justify-center space-x-2 hover:bg-blue-700 transition cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Add New'}</span>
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
              <div className="text-[10px] text-gray-400 font-bold uppercase">Total Customers</div>
              <div className="text-xl font-bold text-gray-900 mt-1">{totalCustomersCount}</div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="text-[10px] text-gray-400 font-bold uppercase">Phone Verified</div>
              <div className="text-xl font-bold text-gray-900 mt-1">{verifiedCustomersCount}</div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="text-[10px] text-gray-400 font-bold uppercase">Not Verified</div>
              <div className="text-xl font-bold text-gray-900 mt-1">{unverifiedCustomersCount}</div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="text-[10px] text-gray-400 font-bold uppercase">Countries</div>
              <div className="text-xl font-bold text-gray-900 mt-1">{uniqueCustomerCountriesCount}</div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={verifiedFilter}
                onChange={(e) => handleFilterChange(e.target.value as 'All' | 'Verified' | 'Unverified')}
                className="px-3 py-1.5 border border-gray-200 text-gray-700 text-xs font-semibold rounded-lg bg-white outline-none cursor-pointer"
              >
                <option value="All">All Customers</option>
                <option value="Verified">Phone Verified</option>
                <option value="Unverified">Phone Not Verified</option>
              </select>

              <select
                value={sortOption}
                onChange={(e) => handleSortOptionChange(e.target.value as SortOption)}
                className="px-3 py-1.5 border border-gray-200 text-gray-700 text-xs font-semibold rounded-lg bg-white outline-none cursor-pointer"
              >
                <option value="row">Sort by Row</option>
                <option value="firstName">Sort by First Name</option>
                <option value="lastName">Sort by Last Name</option>
                <option value="email">Sort by Email</option>
                <option value="phone">Sort by Phone</option>
                <option value="birthDate">Sort by Birth Date</option>
                <option value="passportNumber">Sort by Passport</option>
                <option value="country">Sort by Country</option>
                <option value="phoneVerified">Sort by Phone Verified</option>
                <option value="preferredDestination">Sort by Preferred Destination</option>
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
              onClick={handleDeleteSelected}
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
              <table className="w-full text-left text-xs min-w-[1220px]">
                <thead className="bg-gray-50 text-gray-400 uppercase text-[10px] tracking-wider font-bold sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-3 w-10"></th>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">First Name</th>
                    <th className="px-4 py-3">Last Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Birth Date</th>
                    <th className="px-4 py-3">Passport Number</th>
                    <th className="px-4 py-3">Country</th>
                    <th className="px-4 py-3">Phone Verified</th>
                    <th className="px-4 py-3">Preferred Destination</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 font-medium">
                  {currentCustomers.map((item) => {
                    const customer = item.customer;
                    const isSelected = selectedId === customer.id;
                    const countryValue = displayCountry(customer.country);

                    return (
                      <tr
                        key={customer.id}
                        onClick={() => handleLoadSelected(customer)}
                        className={`hover:bg-gray-50/50 cursor-pointer transition ${isSelected ? 'bg-blue-50/60' : ''}`}
                      >
                        <td
                          className="px-4 py-4 text-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLoadSelected(customer);
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleLoadSelected(customer)}
                            className="rounded text-blue-600 focus:ring-blue-400 w-3.5 h-3.5"
                          />
                        </td>

                        <td className="px-4 py-4 text-gray-500 font-bold">
                          {highlightSearch(item.rowNumber)}
                        </td>

                        <td className="px-4 py-4 font-semibold text-gray-900">
                          {highlightSearch(customer.firstName)}
                        </td>

                        <td className="px-4 py-4 font-semibold text-gray-900">
                          {highlightSearch(customer.lastName)}
                        </td>

                        <td className="px-4 py-4 text-gray-900">
                          {highlightSearch(customer.email)}
                        </td>

                        <td className="px-4 py-4 text-gray-700">
                          {highlightSearch(customer.phone)}
                        </td>

                        <td className="px-4 py-4 text-gray-700">
                          {highlightSearch(customer.birthDate)}
                        </td>

                        <td className="px-4 py-4 font-mono text-gray-700">
                          {highlightSearch(customer.passportNumber)}
                        </td>

                        <td className="px-4 py-4 text-gray-700">
                          {highlightSearch(countryValue)}
                        </td>

                        <td className="px-4 py-4">
                          <span className={`inline-flex items-center px-2 py-0.5 text-[10px] font-bold rounded-full ${
                            customer.phoneVerified
                              ? 'bg-blue-50 text-blue-700 border border-blue-100'
                              : 'bg-gray-100 text-gray-500'
                          }`}>
                            {highlightSearch(customer.phoneVerified ? 'Yes' : 'No')}
                          </span>
                        </td>

                        <td className="px-4 py-4 text-blue-600 font-semibold">
                          {highlightSearch(displayText(customer.preferredDestination))}
                        </td>
                      </tr>
                    );
                  })}

                  {currentCustomers.length === 0 && (
                    <tr>
                      <td colSpan={11} className="text-center py-10 text-gray-400">
                        No customers found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-gray-50 flex flex-wrap items-center justify-between gap-3 text-[11px] text-gray-500 font-medium">
              <span>
                Showing {processedCustomers.length === 0 ? 0 : indexOfFirstCustomer + 1} - {Math.min(indexOfLastCustomer, processedCustomers.length)} of {processedCustomers.length} customers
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

          <div className="flex justify-end">
            <button className="bg-blue-600 text-white px-5 py-2.5 rounded-xl font-bold text-xs flex items-center space-x-2 shadow-xs hover:bg-blue-700 cursor-pointer">
              <HelpCircle className="w-4 h-4" />
              <span>Support Desk</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
import React, { useEffect, useMemo, useState } from 'react';
import {
  CreditCard,
  Search,
  RefreshCw,
  CheckCircle,
  TrendingDown,
  ShieldCheck,
  Plus
} from 'lucide-react';
import { Payment, Booking, Customer, VacationPackage } from '../types';

interface PaymentsViewProps {
  payments: Payment[];
  setPayments: React.Dispatch<React.SetStateAction<Payment[]>>;
  bookings: Booking[];
  customers: Customer[];
  packages: VacationPackage[];
}

type DbPayment = {
  payment_id: number;
  amount: number | string | null;
  payment_date: string | null;
  payment_method: string | null;
  payment_status: string | null;
  booking_id: number | string | null;
  total_amount: number | string | null;
  payment_reference_code: string | null;
  processed_at: string | null;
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
  total_amount?: number | string | null;
  amount?: number | string | null;
  payment_reference_code?: string | null;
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

type PaymentStatus = 'Pending' | 'Completed' | 'Failed' | 'Refunded';
type PaymentMethod = 'Visa' | 'Mastercard' | 'AMEX' | 'Bank Transfer' | 'PayPal' | 'Cash';
type ActionLoading = null | 'refresh' | 'add' | 'update' | 'delete';
type FilterMethod = 'All' | PaymentMethod;
type FilterStatus = 'All' | PaymentStatus;

export default function PaymentsView({
  payments,
  setPayments,
  bookings,
  customers,
  packages
}: PaymentsViewProps) {
  const emptyForm: Partial<Payment> = {
    bookingId: '',
    amount: undefined,
    paymentDate: '',
    paymentMethod: undefined,
    referenceNumber: '',
    reference: '',
    status: undefined
  };

  const [formData, setFormData] = useState<Partial<Payment>>(emptyForm);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [dbBookings, setDbBookings] = useState<Booking[]>([]);
  const [dbCustomers, setDbCustomers] = useState<Customer[]>([]);
  const [dbPackages, setDbPackages] = useState<VacationPackage[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMethod, setFilterMethod] = useState<FilterMethod>('All');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('All');

  const [bookingSearchQuery, setBookingSearchQuery] = useState('');
  const [showBookingResults, setShowBookingResults] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');
  const [actionLoading, setActionLoading] = useState<ActionLoading>(null);
  const [hasLoadedFromDb, setHasLoadedFromDb] = useState(false);

  const cleanText = (value: string | null | undefined) => {
    return value ? value.trim() : '';
  };

  const formatDate = (value: string | null | undefined) => {
    if (!value) {
      return '';
    }

    return value.substring(0, 10);
  };

  const normalizePaymentStatus = (status: string | null | undefined): PaymentStatus => {
    if (
      status === 'Pending' ||
      status === 'Completed' ||
      status === 'Failed' ||
      status === 'Refunded'
    ) {
      return status;
    }

    return 'Pending';
  };

  const normalizePaymentMethod = (method: string | null | undefined): PaymentMethod | undefined => {
    if (
      method === 'Visa' ||
      method === 'Mastercard' ||
      method === 'AMEX' ||
      method === 'Bank Transfer' ||
      method === 'PayPal' ||
      method === 'Cash'
    ) {
      return method;
    }

    return undefined;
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
        return 'This payment reference already exists. Please use a different reference code.';
      }

      if (
        lowerMessage.includes('foreign key') ||
        lowerMessage.includes('referenced') ||
        lowerMessage.includes('still referenced') ||
        lowerMessage.includes('violates')
      ) {
        return 'This payment is connected to other records. Please update the connected records first, then try again.';
      }

      if (
        lowerMessage.includes('amount') ||
        lowerMessage.includes('positive') ||
        lowerMessage.includes('check constraint')
      ) {
        return 'Payment amount must be greater than 0.';
      }

      if (
        lowerMessage.includes('date') ||
        lowerMessage.includes('payment_date')
      ) {
        return 'Please check the payment date.';
      }

      if (
        lowerMessage.includes('trigger') ||
        lowerMessage.includes('exception') ||
        lowerMessage.includes('raise')
      ) {
        return 'The action cannot be completed because it does not match the payment rules. Please check the booking, amount and status.';
      }

      return 'The action could not be completed. Please check the payment details and try again.';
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

  const mapDbPackageToFrontend = (pkg: DbPackage): VacationPackage => {
    const packageName = cleanText(pkg.package_name);

    return {
      id: String(pkg.package_id),
      name: packageName,
      packageName,
      startDate: formatDate(pkg.start_date),
      endDate: formatDate(pkg.end_date),
      price:
        pkg.price_per_person === null || pkg.price_per_person === undefined
          ? undefined
          : Number(pkg.price_per_person),
      hotelId:
        pkg.hotel_id === null || pkg.hotel_id === undefined
          ? ''
          : String(pkg.hotel_id),
      flightId:
        pkg.flight_id === null || pkg.flight_id === undefined
          ? ''
          : String(pkg.flight_id),
      destinationId:
        pkg.destination_id === null || pkg.destination_id === undefined
          ? ''
          : String(pkg.destination_id),
      description: cleanText(pkg.description),
      status: Boolean(pkg.is_active) ? 'Active' : 'Inactive'
    } as VacationPackage;
  };

  const mapDbBookingToFrontend = (booking: DbBooking): Booking => {
    const totalPrice =
      booking.total_price ??
      booking.total_amount ??
      booking.amount ??
      null;

    return {
      id: String(booking.booking_id),
      customerId:
        booking.customer_id === null || booking.customer_id === undefined
          ? ''
          : String(booking.customer_id),
      agentId:
        booking.agent_id === null || booking.agent_id === undefined
          ? ''
          : String(booking.agent_id),
      packageId:
        booking.package_id === null || booking.package_id === undefined
          ? ''
          : String(booking.package_id),
      bookingDate: formatDate(booking.booking_date),
      totalPrice:
        totalPrice === null || totalPrice === undefined
          ? undefined
          : Number(totalPrice),
      status: booking.status || '',
      travelers:
        booking.travelers_count === null || booking.travelers_count === undefined
          ? undefined
          : Number(booking.travelers_count),
      entryDate: formatDate(booking.entry_date),
      endDate: formatDate(booking.end_date),
      paymentReference:
        cleanText(booking.payment_reference_code) ||
        (booking.payment_id === null || booking.payment_id === undefined
          ? ''
          : String(booking.payment_id)),
      notes: cleanText(booking.notes)
    } as Booking;
  };

  const mapDbPaymentToFrontend = (payment: DbPayment): Payment => {
    const amount =
      payment.amount ??
      payment.total_amount ??
      null;

    const referenceNumber = cleanText(payment.payment_reference_code);

    return {
      id: String(payment.payment_id),
      bookingId:
        payment.booking_id === null || payment.booking_id === undefined
          ? ''
          : String(payment.booking_id),
      amount:
        amount === null || amount === undefined
          ? undefined
          : Number(amount),
      paymentDate: formatDate(payment.payment_date),
      date: formatDate(payment.payment_date),
      paymentMethod: normalizePaymentMethod(payment.payment_method),
      method: normalizePaymentMethod(payment.payment_method),
      referenceNumber,
      reference: referenceNumber,
      status: normalizePaymentStatus(payment.payment_status),
      processedAt: formatDate(payment.processed_at)
    } as Payment;
  };

  const bookingOptions = dbBookings.length > 0 ? dbBookings : bookings;
  const customerOptions = dbCustomers.length > 0 ? dbCustomers : customers;
  const packageOptions = dbPackages.length > 0 ? dbPackages : packages;
  const visiblePayments = hasLoadedFromDb ? payments : [];

  const bookingMap = useMemo(() => {
    const map = new Map<string, Booking>();
    bookingOptions.forEach(booking => map.set(String(booking.id), booking));
    return map;
  }, [bookingOptions]);

  const customerMap = useMemo(() => {
    const map = new Map<string, Customer>();
    customerOptions.forEach(customer => map.set(String(customer.id), customer));
    return map;
  }, [customerOptions]);

  const packageMap = useMemo(() => {
    const map = new Map<string, VacationPackage>();
    packageOptions.forEach(pkg => map.set(String(pkg.id), pkg));
    return map;
  }, [packageOptions]);

  const getBookingDetails = (bookingId: string | undefined | null) => {
    if (!bookingId) {
      return {
        customerName: 'Not selected',
        packageName: 'Not selected',
        bookingLabel: 'Not selected',
        bookingAmount: undefined as number | undefined
      };
    }

    const booking = bookingMap.get(String(bookingId));

    if (!booking) {
      return {
        customerName: 'Unknown customer',
        packageName: 'Unknown package',
        bookingLabel: `Booking ${bookingId}`,
        bookingAmount: undefined as number | undefined
      };
    }

    const customer = customerMap.get(String(booking.customerId));
    const pkg = packageMap.get(String(booking.packageId));

    const customerName = customer
      ? `${customer.firstName || ''} ${customer.lastName || ''}`.trim()
      : 'Unknown customer';

    const packageName = pkg
      ? pkg.packageName || pkg.name || 'Unknown package'
      : 'Unknown package';

    const bookingAmount =
      booking.totalPrice === null || booking.totalPrice === undefined
        ? undefined
        : Number(booking.totalPrice);

    return {
      customerName: customerName || 'Unnamed customer',
      packageName,
      bookingLabel: `Booking ${booking.id}`,
      bookingAmount
    };
  };

  const selectedBookingDetails = getBookingDetails(formData.bookingId);

  const bookingSearchResults = useMemo(() => {
    const search = bookingSearchQuery.toLowerCase().trim();

    if (!search) {
      return bookingOptions.slice(0, 50);
    }

    return bookingOptions
      .filter(booking => {
        const details = getBookingDetails(booking.id);

        const text = [
          booking.id,
          details.customerName,
          details.packageName,
          booking.bookingDate,
          booking.entryDate,
          booking.endDate,
          booking.totalPrice,
          booking.status
        ]
          .join(' ')
          .toLowerCase();

        return text.includes(search);
      })
      .slice(0, 50);
  }, [bookingOptions, bookingSearchQuery, bookingMap, customerMap, packageMap]);

  const clearForm = () => {
    setFormData(emptyForm);
    setSelectedId(null);
    setBookingSearchQuery('');
    setShowBookingResults(false);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setFilterMethod('All');
    setFilterStatus('All');
    showToast('Filters cleared.', 'info');
  };

  const createReferenceCode = () => {
    return `REF-${Date.now().toString().slice(-7)}`;
  };

  const buildPaymentBody = () => {
    return {
      bookingId: formData.bookingId || null,
      amount: formData.amount ?? null,
      paymentDate: formData.paymentDate || null,
      paymentMethod: formData.paymentMethod || null,
      paymentStatus: formData.status || null,
      referenceNumber: cleanText(formData.referenceNumber || formData.reference) || null
    };
  };

  const isDuplicateReference = () => {
    const reference = cleanText(formData.referenceNumber || formData.reference).toLowerCase();

    if (!reference) {
      return false;
    }

    return payments.some(payment => {
      const existingReference = cleanText(payment.referenceNumber || payment.reference).toLowerCase();
      const isDifferentRecord = String(payment.id) !== String(selectedId);

      return existingReference === reference && isDifferentRecord;
    });
  };

  const validateForm = () => {
    if (
      !formData.bookingId ||
      formData.amount === undefined ||
      !formData.paymentDate ||
      !formData.paymentMethod ||
      !formData.status
    ) {
      showToast('Please fill in booking, amount, payment date, payment method and payment status.', 'error');
      return false;
    }

    if (Number(formData.amount) <= 0) {
      showToast('Payment amount must be greater than 0.', 'error');
      return false;
    }

    const booking = bookingMap.get(String(formData.bookingId));

    if (!booking) {
      showToast('Please choose an existing booking.', 'error');
      return false;
    }

    if (booking.status === 'Cancelled') {
      showToast('This booking is cancelled. Payment cannot be added to a cancelled booking.', 'error');
      return false;
    }

    if (isDuplicateReference()) {
      showToast('This payment reference already exists. Please use a different reference code.', 'error');
      return false;
    }

    return true;
  };

  const selectBooking = (booking: Booking) => {
    const details = getBookingDetails(booking.id);
    const newReference = createReferenceCode();

    setFormData(prev => ({
      ...prev,
      bookingId: booking.id,
      amount: details.bookingAmount,
      referenceNumber: prev.referenceNumber || newReference,
      reference: prev.reference || newReference
    }));

    setBookingSearchQuery(`${details.bookingLabel} - ${details.customerName} - ${details.packageName}`);
    setShowBookingResults(false);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    if (name === 'amount') {
      if (value === '') {
        setFormData(prev => ({
          ...prev,
          amount: undefined
        }));
        return;
      }

      let amount = Number(value);

      if (Number.isNaN(amount)) {
        amount = 0;
      }

      if (amount < 0) {
        amount = 0;
      }

      setFormData(prev => ({
        ...prev,
        amount
      }));

      return;
    }

    if (name === 'referenceNumber') {
      setFormData(prev => ({
        ...prev,
        referenceNumber: value,
        reference: value
      }));

      return;
    }

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const loadBookingsFromDatabase = async () => {
    try {
      const response = await fetchWithTimeout('http://localhost:5000/api/bookings');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbBooking[] = await response.json();
      setDbBookings(data.map(mapDbBookingToFrontend));
    } catch (error) {
      console.error('Error loading bookings for payments:', error);
    }
  };

  const loadCustomersFromDatabase = async () => {
    try {
      const response = await fetchWithTimeout('http://localhost:5000/api/customers');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbCustomer[] = await response.json();
      setDbCustomers(data.map(mapDbCustomerToFrontend));
    } catch (error) {
      console.error('Error loading customers for payments:', error);
    }
  };

  const loadPackagesFromDatabase = async () => {
    try {
      const response = await fetchWithTimeout('http://localhost:5000/api/vacationpackages');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbPackage[] = await response.json();
      setDbPackages(data.map(mapDbPackageToFrontend));
    } catch (error) {
      console.error('Error loading packages for payments:', error);
    }
  };

  const loadPaymentsFromDatabase = async (showSuccessMessage = false) => {
    try {
      setActionLoading('refresh');

      const response = await fetchWithTimeout('http://localhost:5000/api/payments');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbPayment[] = await response.json();
      const mappedPayments = data.map(mapDbPaymentToFrontend);

      setPayments(mappedPayments);
      setHasLoadedFromDb(true);
      clearForm();

      if (showSuccessMessage) {
        showToast('Payments refreshed from database.', 'success');
      }
    } catch (error) {
      console.error('Error loading payments:', error);
      setHasLoadedFromDb(true);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The request is taking too long. Please make sure the database is running and try again.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Failed to load payments from database.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  useEffect(() => {
    loadBookingsFromDatabase();
    loadCustomersFromDatabase();
    loadPackagesFromDatabase();
    loadPaymentsFromDatabase(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAdd = async () => {
    if (selectedId) {
      showToast('You are editing an existing payment. Click Clear before adding a new one.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setActionLoading('add');

      const response = await fetchWithTimeout('http://localhost:5000/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildPaymentBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const savedPayment: DbPayment = await response.json();
      const newPayment = mapDbPaymentToFrontend(savedPayment);

      setPayments(prev => [newPayment, ...prev]);
      clearForm();

      showToast(`Payment ${newPayment.referenceNumber || newPayment.id} added successfully.`, 'success');
    } catch (error) {
      console.error('Error adding payment:', error);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The action is taking too long. Please try again in a moment.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Payment was not added. Please check the details and try again.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleLoadSelected = (payment: Payment) => {
    if (selectedId === payment.id) {
      clearForm();
      showToast('Selection cleared.', 'info');
      return;
    }

    const details = getBookingDetails(payment.bookingId);

    setSelectedId(payment.id);

    setFormData({
      bookingId: payment.bookingId || '',
      amount:
        payment.amount === null || payment.amount === undefined
          ? undefined
          : Number(payment.amount),
      paymentDate: payment.paymentDate || payment.date || '',
      paymentMethod: payment.paymentMethod || payment.method || undefined,
      referenceNumber: payment.referenceNumber || payment.reference || '',
      reference: payment.referenceNumber || payment.reference || '',
      status: payment.status || undefined
    });

    setBookingSearchQuery(`${details.bookingLabel} - ${details.customerName} - ${details.packageName}`);
    setShowBookingResults(false);

    showToast(`Payment ${payment.referenceNumber || payment.reference || payment.id} loaded for editing.`, 'info');
  };

  const handleUpdate = async () => {
    if (!selectedId) {
      showToast('Choose a payment from the table first.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setActionLoading('update');

      const response = await fetchWithTimeout(`http://localhost:5000/api/payments/${selectedId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildPaymentBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const updatedDbPayment: DbPayment = await response.json();
      const updatedPayment = mapDbPaymentToFrontend(updatedDbPayment);
      const details = getBookingDetails(updatedPayment.bookingId);

      setPayments(prev =>
        prev.map(payment =>
          String(payment.id) === String(selectedId) ? updatedPayment : payment
        )
      );

      setSelectedId(updatedPayment.id);
      setFormData({
        bookingId: updatedPayment.bookingId || '',
        amount:
          updatedPayment.amount === null || updatedPayment.amount === undefined
            ? undefined
            : Number(updatedPayment.amount),
        paymentDate: updatedPayment.paymentDate || updatedPayment.date || '',
        paymentMethod: updatedPayment.paymentMethod || updatedPayment.method || undefined,
        referenceNumber: updatedPayment.referenceNumber || updatedPayment.reference || '',
        reference: updatedPayment.referenceNumber || updatedPayment.reference || '',
        status: updatedPayment.status || undefined
      });

      setBookingSearchQuery(`${details.bookingLabel} - ${details.customerName} - ${details.packageName}`);

      showToast(`Payment ${updatedPayment.referenceNumber || updatedPayment.id} updated successfully.`, 'success');
    } catch (error) {
      console.error('Error updating payment:', error);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The update is taking too long. Please try again in a moment.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Payment was not updated. Please check the details and try again.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async () => {
    if (!selectedId) {
      showToast('Choose a payment from the table before deleting.', 'info');
      return;
    }

    try {
      setActionLoading('delete');

      const response = await fetchWithTimeout(`http://localhost:5000/api/payments/${selectedId}`, {
        method: 'DELETE'
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      setPayments(prev => prev.filter(payment => String(payment.id) !== String(selectedId)));
      clearForm();

      showToast(`Payment ${selectedId} deleted successfully.`, 'success');
    } catch (error) {
      console.error('Error deleting payment:', error);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The delete action is taking too long. Please try again in a moment.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'Payment was not deleted. Please check connected records and try again.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const handleRefresh = async () => {
    await loadBookingsFromDatabase();
    await loadCustomersFromDatabase();
    await loadPackagesFromDatabase();
    await loadPaymentsFromDatabase(true);
  };

  const filteredPayments = useMemo(() => {
    const search = searchQuery.toLowerCase().trim();

    return visiblePayments.filter(payment => {
      const details = getBookingDetails(payment.bookingId);
      const method = payment.paymentMethod || payment.method || '';
      const status = normalizePaymentStatus(payment.status);
      const reference = payment.referenceNumber || payment.reference || '';

      const searchText = [
        payment.id,
        reference,
        details.customerName,
        details.packageName,
        details.bookingLabel,
        payment.paymentDate || payment.date,
        method,
        status,
        payment.amount
      ]
        .join(' ')
        .toLowerCase();

      const matchesSearch = searchText.includes(search);

      const matchesMethod =
        filterMethod === 'All' ||
        method === filterMethod;

      const matchesStatus =
        filterStatus === 'All' ||
        status === filterStatus;

      return matchesSearch && matchesMethod && matchesStatus;
    });
  }, [
    visiblePayments,
    searchQuery,
    filterMethod,
    filterStatus,
    bookingMap,
    customerMap,
    packageMap
  ]);

  const totalSettled = visiblePayments
    .filter(payment => normalizePaymentStatus(payment.status) === 'Completed')
    .reduce((sum, payment) => sum + Number(payment.amount ?? 0), 0);

  const completedPayments = visiblePayments.filter(payment => normalizePaymentStatus(payment.status) === 'Completed').length;
  const successRate =
    visiblePayments.length === 0
      ? 0
      : (completedPayments / visiblePayments.length) * 100;

  const renderMethodBadge = (method: string | undefined) => {
    const value = method || 'Not filled';

    const className =
      value === 'Visa'
        ? 'bg-blue-100 text-blue-700'
        : value === 'AMEX'
        ? 'bg-purple-100 text-purple-700'
        : value === 'Mastercard'
        ? 'bg-red-100 text-red-700'
        : value === 'Bank Transfer'
        ? 'bg-emerald-100 text-emerald-700'
        : value === 'PayPal'
        ? 'bg-sky-100 text-sky-700'
        : 'bg-gray-100 text-gray-600';

    return (
      <span className={`inline-flex items-center px-2 py-0.5 text-[9px] font-bold rounded-full ${className}`}>
        {value}
      </span>
    );
  };

  const renderStatusBadge = (status: string | undefined) => {
    const value = normalizePaymentStatus(status);

    const className =
      value === 'Completed'
        ? 'bg-green-100 text-green-700'
        : value === 'Pending'
        ? 'bg-amber-100 text-amber-700'
        : value === 'Failed'
        ? 'bg-red-100 text-red-700'
        : 'bg-slate-100 text-slate-700';

    return (
      <span className={`inline-flex items-center px-2 py-0.5 text-[9px] font-bold rounded-full ${className}`}>
        {value}
      </span>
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
            Payments Management
          </h1>
          <p className="text-gray-500 text-xs mt-1">
            Manage real payment records, booking references, payment methods and payment status.
          </p>
        </div>

        <div className="relative w-64 mr-2">
          <span className="absolute inset-y-0 left-2.5 flex items-center text-gray-400">
            <Search className="w-3.5 h-3.5" />
          </span>

          <input
            type="search"
            name="payment-search-box"
            id="payment-search-box"
            placeholder="Search reference or customer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoComplete="new-password"
            className="pl-8 pr-3 py-1.5 w-full bg-white border border-gray-200 rounded-xl text-xs font-medium focus:ring-1 focus:ring-blue-500 outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-gray-100 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">
              Total Settled
            </span>
            <span className="text-2xl font-display font-bold text-gray-900 mt-1 block">
              ${Number(totalSettled ?? 0).toFixed(2)}
            </span>
          </div>

          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-100 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">
              Payments Count
            </span>
            <span className="text-2xl font-display font-bold text-gray-900 mt-1 block">
              {visiblePayments.length}
            </span>
          </div>

          <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
            <TrendingDown className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-100 flex items-center justify-between shadow-xs">
          <div>
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider block">
              Success Rate
            </span>
            <span className="text-2xl font-display font-extrabold text-blue-600 mt-1 block">
              {successRate.toFixed(1)}%
            </span>
          </div>

          <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
            <CheckCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-6 lg:col-span-4 space-y-4">
          <div className="pb-2 border-b border-gray-50 flex justify-between items-center">
            <span className="font-semibold text-sm text-gray-800 flex items-center space-x-1.5">
              <CreditCard className="w-4.5 h-4.5 text-blue-600" />
              <span>Payment Processing</span>
            </span>

            <button onClick={clearForm} className="text-[10px] text-blue-600 hover:underline font-bold uppercase cursor-pointer">
              Clear
            </button>
          </div>

          {!selectedId && (
            <div className="text-[11px] bg-slate-50 border border-slate-100 text-slate-500 rounded-lg px-3 py-2 font-semibold">
              New payment mode. Search and choose a booking, then fill payment details.
            </div>
          )}

          {selectedId && (
            <div className="text-[11px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
              Update mode. Click the same row again or Clear to cancel selection.
            </div>
          )}

          <div className="relative">
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Booking Reference
            </label>

            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-gray-400" />

              <input
                type="search"
                value={bookingSearchQuery}
                onChange={(e) => {
                  setBookingSearchQuery(e.target.value);
                  setShowBookingResults(true);
                  setFormData(prev => ({
                    ...prev,
                    bookingId: '',
                    amount: undefined
                  }));
                }}
                onFocus={() => setShowBookingResults(true)}
                placeholder="Search booking, customer or package..."
                autoComplete="new-password"
                className="w-full pl-8 pr-3 py-2 border border-gray-200 rounded-lg text-xs font-semibold text-gray-700 bg-white focus:border-blue-500 outline-none"
              />
            </div>

            {showBookingResults && (
              <div className="absolute z-40 mt-1 w-full max-h-64 overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-xl">
                {bookingSearchResults.length > 0 ? (
                  bookingSearchResults.map(booking => {
                    const details = getBookingDetails(booking.id);

                    return (
                      <button
                        key={booking.id}
                        type="button"
                        onClick={() => selectBooking(booking)}
                        className="w-full text-left px-3 py-2 hover:bg-blue-50 border-b border-gray-50 last:border-b-0"
                      >
                        <div className="text-xs font-bold text-gray-900">
                          {details.bookingLabel} - {details.customerName}
                        </div>
                        <div className="text-[10px] text-gray-500 mt-0.5">
                          {details.packageName}
                          {details.bookingAmount === undefined ? '' : ` | $${Number(details.bookingAmount).toFixed(2)}`}
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="px-3 py-3 text-xs text-gray-400">
                    No matching bookings found.
                  </div>
                )}
              </div>
            )}

            <p className="text-[10px] text-slate-400 font-semibold mt-1">
              Showing up to 50 matching bookings only, so the screen stays fast.
            </p>

            {formData.bookingId && (
              <div className="mt-2 text-[10px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
                Selected: {selectedBookingDetails.bookingLabel} - {selectedBookingDetails.customerName} - {selectedBookingDetails.packageName}
              </div>
            )}
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Payment Amount ($)
            </label>

            <input
              type="number"
              name="amount"
              value={formData.amount ?? ''}
              onChange={handleInputChange}
              placeholder="Enter amount"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-semibold text-gray-800 outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Payment Date
              </label>

              <input
                type="date"
                name="paymentDate"
                value={formData.paymentDate || ''}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs text-gray-700 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                Payment Method
              </label>

              <select
                name="paymentMethod"
                value={formData.paymentMethod || ''}
                onChange={handleInputChange}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium text-gray-700 bg-white focus:border-blue-500 outline-none"
              >
                <option value="">Select method</option>
                <option value="Visa">Visa</option>
                <option value="Mastercard">Mastercard</option>
                <option value="AMEX">AMEX</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="PayPal">PayPal</option>
                <option value="Cash">Cash</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Payment Reference Code
            </label>

            <input
              type="text"
              name="referenceNumber"
              value={formData.referenceNumber || ''}
              onChange={handleInputChange}
              placeholder="Example: REF-1234567"
              className="w-full px-3 py-2 border border-gray-200 bg-white rounded-lg text-xs font-mono font-bold text-gray-600 outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Payment Status
            </label>

            <select
              name="status"
              value={formData.status || ''}
              onChange={handleInputChange}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium text-gray-700 bg-white focus:border-blue-500 outline-none"
            >
              <option value="">Select status</option>
              <option value="Pending">Pending</option>
              <option value="Completed">Completed</option>
              <option value="Failed">Failed</option>
              <option value="Refunded">Refunded</option>
            </select>
          </div>

          <div className="space-y-2 pt-2 border-t border-gray-50">
            <button
              onClick={handleAdd}
              disabled={actionLoading !== null || Boolean(selectedId)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2.5 text-xs font-bold flex items-center justify-center space-x-2 shadow-xs cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{actionLoading === 'add' ? 'Adding...' : 'Add Payment'}</span>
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
              {actionLoading === 'update' ? 'Updating...' : 'Update Payment'}
            </button>

            <button
              disabled={!selectedId || actionLoading !== null}
              onClick={handleDelete}
              className={`w-full border text-center rounded-lg py-2 text-xs font-bold transition cursor-pointer ${
                selectedId
                  ? 'border-red-200 bg-red-50 text-red-600 hover:bg-red-100'
                  : 'border-gray-100 bg-gray-50 text-gray-400 cursor-not-allowed'
              }`}
            >
              {actionLoading === 'delete' ? 'Deleting...' : 'Delete Payment'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <span className="font-semibold text-xs text-gray-700">
              Transaction Stream ({filteredPayments.length})
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={filterMethod}
                onChange={(e) => setFilterMethod(e.target.value as FilterMethod)}
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-semibold bg-white text-gray-600 outline-none cursor-pointer"
              >
                <option value="All">All Methods</option>
                <option value="Visa">Visa</option>
                <option value="Mastercard">Mastercard</option>
                <option value="AMEX">AMEX</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="PayPal">PayPal</option>
                <option value="Cash">Cash</option>
              </select>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as FilterStatus)}
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-semibold bg-white text-gray-600 outline-none cursor-pointer"
              >
                <option value="All">All Statuses</option>
                <option value="Pending">Pending</option>
                <option value="Completed">Completed</option>
                <option value="Failed">Failed</option>
                <option value="Refunded">Refunded</option>
              </select>

              <button
                onClick={clearFilters}
                className="px-3 py-1.5 border border-blue-200 rounded-lg text-xs font-semibold bg-white text-blue-700 hover:bg-blue-50"
              >
                Clear Filters
              </button>

              <button
                onClick={handleRefresh}
                disabled={actionLoading !== null}
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-xs font-semibold bg-white text-gray-600 hover:bg-gray-50 flex items-center space-x-1 disabled:opacity-50"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{actionLoading === 'refresh' ? 'Refreshing...' : 'Refresh DB'}</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
            <div className="overflow-x-auto max-h-[620px] overflow-y-auto">
              <table className="w-full text-left text-xs min-w-[1000px]">
                <thead className="bg-gray-50 text-gray-400 uppercase text-[10px] tracking-wider font-bold sticky top-0 z-10">
                  <tr>
                    <th className="px-5 py-3 w-10"></th>
                    <th className="px-5 py-3">Reference Code</th>
                    <th className="px-5 py-3">Customer Name</th>
                    <th className="px-5 py-3">Package</th>
                    <th className="px-5 py-3">Booking</th>
                    <th className="px-5 py-3">Date Settled</th>
                    <th className="px-5 py-3 text-center">Method</th>
                    <th className="px-5 py-3 text-center">Status</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
                  {!hasLoadedFromDb && (
                    <tr>
                      <td colSpan={9} className="text-center py-10 text-gray-400">
                        Loading payments from database...
                      </td>
                    </tr>
                  )}

                  {hasLoadedFromDb && filteredPayments.map(payment => {
                    const isSelected = selectedId === payment.id;
                    const details = getBookingDetails(payment.bookingId);
                    const reference = payment.referenceNumber || payment.reference || 'Not filled';
                    const payDate = payment.paymentDate || payment.date || 'Not filled';
                    const payMethod = payment.paymentMethod || payment.method || undefined;

                    return (
                      <tr
                        key={payment.id}
                        onClick={() => handleLoadSelected(payment)}
                        className={`hover:bg-blue-50/50 cursor-pointer transition-colors ${
                          isSelected ? 'bg-blue-50/60' : ''
                        }`}
                      >
                        <td
                          className="px-5 py-4 text-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLoadSelected(payment);
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleLoadSelected(payment)}
                            className="rounded text-blue-600 focus:ring-blue-400 w-3.5 h-3.5"
                          />
                        </td>

                        <td className="px-5 py-4 font-mono font-bold text-gray-900">
                          {reference}
                        </td>

                        <td className="px-5 py-4">
                          <div className="font-bold text-gray-900">
                            {details.customerName}
                          </div>
                        </td>

                        <td className="px-5 py-4 text-blue-600 font-semibold">
                          {details.packageName}
                        </td>

                        <td className="px-5 py-4 font-mono text-blue-600">
                          {details.bookingLabel}
                        </td>

                        <td className="px-5 py-4 text-gray-500 font-mono">
                          {payDate}
                        </td>

                        <td className="px-5 py-4 text-center">
                          {renderMethodBadge(payMethod)}
                        </td>

                        <td className="px-5 py-4 text-center">
                          {renderStatusBadge(payment.status)}
                        </td>

                        <td className="px-5 py-4 text-right font-bold text-gray-900">
                          {payment.amount === undefined || payment.amount === null
                            ? 'Not filled'
                            : `$${Number(payment.amount).toFixed(2)}`}
                        </td>
                      </tr>
                    );
                  })}

                  {hasLoadedFromDb && filteredPayments.length === 0 && (
                    <tr>
                      <td colSpan={9} className="text-center py-10 text-gray-400">
                        No payments found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-gray-50 flex items-center justify-between text-[11px] text-gray-500">
              <span>
                Showing {filteredPayments.length} of {visiblePayments.length} entries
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
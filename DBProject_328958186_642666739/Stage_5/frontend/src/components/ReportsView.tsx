import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Database,
  Hotel,
  Play,
  Search,
  Sparkles,
  Users,
  Wrench
} from 'lucide-react';
import {
  Customer,
  Agent,
  VacationPackage,
  Booking,
  Hotel as HotelType,
  Room,
  Service,
  HotelService,
  ReservedRoom,
  Destination
} from '../types';

interface ReportsViewProps {
  customers: Customer[];
  agents: Agent[];
  packages: VacationPackage[];
  bookings: Booking[];
  hotels: HotelType[];
  rooms: Room[];
  services: Service[];
  hotelServices: HotelService[];
  reservedRooms: ReservedRoom[];
  destinations: Destination[];
}

type ActionType = 'Query' | 'Function' | 'Procedure' | 'Main Program';

type ReportAction = {
  id: string;
  title: string;
  type: ActionType;
  description: string;
};

const reportActions: ReportAction[] = [
  {
    id: 'query-hotels-above-destination-average',
    title: 'Hotels Above Average In Same Destination',
    type: 'Query',
    description:
      'Lists hotels whose price is above the average price for hotels in the same destination. The result shows the hotel, city, country, price, and destination average.'
  },
  {
    id: 'query-monthly-revenue',
    title: 'Monthly Revenue Summary',
    type: 'Query',
    description:
      'Shows monthly payment totals by year and month.'
  },
  {
    id: 'function-calculate-agent-revenue',
    title: 'Calculate Agent Revenue',
    type: 'Function',
    description:
      'Calculates each agent’s revenue from related bookings and payments.'
  },
  {
    id: 'function-check-available-rooms',
    title: 'Check Available Rooms For Date',
    type: 'Function',
    description:
      'Choose a hotel and travel dates, then show the rooms that are available for that exact range.'
  },
  {
    id: 'procedure-update-booking-status',
    title: 'Update Booking Status',
    type: 'Procedure',
    description:
      'Recalculates booking statuses from payment data and shows the current totals by status.'
  },
  {
    id: 'procedure-create-vacation-package',
    title: 'Create New Vacation Package',
    type: 'Procedure',
    description:
      'Creates a new vacation package after validation and saves it to the packages table.'
  },
  {
    id: 'main-agent-performance-program',
    title: 'Main Program: Agent Performance',
    type: 'Main Program',
    description:
      'Runs a full agent workflow: updates booking statuses and shows agent performance.'
  },
  {
    id: 'main-hotel-wizard-program',
    title: 'Main Program: Hotel Wizard',
    type: 'Main Program',
    description:
      'Creates a vacation package and then checks available rooms for the selected hotel and dates.'
  }
];

const typeIcons: Record<ActionType, React.ElementType> = {
  Query: BarChart3,
  Function: Wrench,
  Procedure: Database,
  'Main Program': Sparkles
};

const typeClasses: Record<ActionType, string> = {
  Query: 'bg-blue-50 text-blue-700 border-blue-100',
  Function: 'bg-purple-50 text-purple-700 border-purple-100',
  Procedure: 'bg-emerald-50 text-emerald-700 border-emerald-100',
  'Main Program': 'bg-amber-50 text-amber-700 border-amber-100'
};

export default function ReportsView({
  customers,
  agents,
  packages,
  bookings,
  hotels,
  rooms,
  services,
  hotelServices,
  reservedRooms,
  destinations
}: ReportsViewProps) {
  const [selectedType, setSelectedType] = useState<'All' | ActionType>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [resultRows, setResultRows] = useState<Record<string, any>[] | null>(null);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [lastRunTitle, setLastRunTitle] = useState('No action selected yet');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('');
  const [selectedHotelId, setSelectedHotelId] = useState('');
  const [availableStartDate, setAvailableStartDate] = useState('2026-09-15');
  const [availableEndDate, setAvailableEndDate] = useState('2026-09-22');

  const rowsPerPage = 50;

  const summaryCards = useMemo(() => {
    return [
      {
        label: 'Queries',
        value: reportActions.filter(action => action.type === 'Query').length,
        helper: 'Stage 2 SELECT queries'
      },
      {
        label: 'Functions',
        value: reportActions.filter(action => action.type === 'Function').length,
        helper: 'Stage 4 database functions'
      },
      {
        label: 'Procedures',
        value: reportActions.filter(action => action.type === 'Procedure').length,
        helper: 'Stage 4 stored procedures'
      },
      {
        label: 'Main Programs',
        value: reportActions.filter(action => action.type === 'Main Program').length,
        helper: 'Stage 4 program workflows'
      }
    ];
  }, []);

  const filteredActions = useMemo(() => {
    const search = searchQuery.trim().toLowerCase();

    return reportActions.filter(action => {
      const matchesType = selectedType === 'All' || action.type === selectedType;
      const searchText = [
        action.title,
        action.type,
        action.description,

      ]
        .join(' ')
        .toLowerCase();

      return matchesType && searchText.includes(search);
    });
  }, [selectedType, searchQuery]);

  const columns = useMemo(() => {
    if (!resultRows || resultRows.length === 0) return [];

    const keys = new Set<string>();
    resultRows.forEach(row => Object.keys(row || {}).forEach(key => keys.add(key)));
    return Array.from(keys);
  }, [resultRows]);

  const totalPages = Math.max(1, Math.ceil((resultRows?.length || 0) / rowsPerPage));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const firstRowIndex = (safeCurrentPage - 1) * rowsPerPage;
  const currentRows = resultRows ? resultRows.slice(firstRowIndex, firstRowIndex + rowsPerPage) : [];

  const hotelSelectOptions = useMemo(() => {
    const extractNumericId = (hotel: any) => {
      const rawValue = hotel.hotelId ?? hotel.hotel_id ?? hotel.id ?? '';
      const rawText = String(rawValue);

      if (/^\d+$/.test(rawText)) {
        return rawText;
      }

      const match = rawText.match(/\d+/);
      return match ? match[0] : '';
    };

    return hotels
      .map((hotel: any) => ({
        value: extractNumericId(hotel),
        label: String(hotel.hotelName || hotel.name || hotel.hotel_name || 'Unnamed hotel')
      }))
      .filter(option => option.value)
      .sort((a, b) => {
        if (a.label.toLowerCase() === 'skyline plaza') return -1;
        if (b.label.toLowerCase() === 'skyline plaza') return 1;
        if (a.value === '145') return -1;
        if (b.value === '145') return 1;
        return a.label.localeCompare(b.label);
      });
  }, [hotels]);

  useEffect(() => {
    if (!selectedHotelId && hotelSelectOptions.length > 0) {
      const safeDefault =
        hotelSelectOptions.find(option => option.label.toLowerCase() === 'skyline plaza') ||
        hotelSelectOptions.find(option => option.value === '145') ||
        hotelSelectOptions[0];
      setSelectedHotelId(safeDefault.value);
    }
  }, [hotelSelectOptions, selectedHotelId]);

  const needsRoomDateParams = (actionId: string) => {
    return actionId === 'function-check-available-rooms' ||
      actionId === 'check-available-rooms' ||
      actionId === 'main-hotel-wizard-program';
  };

  const buildActionParams = (actionId: string) => {
    if (!needsRoomDateParams(actionId)) {
      return {};
    }

    const selectedHotel = hotelSelectOptions.find(option => String(option.value) === String(selectedHotelId));

    return {
      hotelId: selectedHotelId || null,
      hotelName: selectedHotel?.label || null,
      startDate: availableStartDate,
      endDate: availableEndDate
    };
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

  const fetchWithTimeout = async (url: string, options: RequestInit = {}, timeoutMs = 20000) => {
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

  const getResponseErrorMessage = async (response: Response) => {
    try {
      const data = await response.json();
      return String(data?.error || data?.message || data?.detail || `Request failed with status ${response.status}`);
    } catch {
      return `Request failed with status ${response.status}`;
    }
  };

  const normalizeRows = (data: any): Record<string, any>[] => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.rows)) return data.rows;
    if (data && typeof data === 'object') return [data];
    return [{ result: String(data ?? 'No result returned') }];
  };

  const formatHeader = (key: string) => {
    return key
      .replace(/_/g, ' ')
      .replace(/\b\w/g, char => char.toUpperCase());
  };

  const formatValue = (value: any) => {
    if (value === null || value === undefined || value === '') return 'Not filled';
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (typeof value === 'number') return Number.isInteger(value) ? String(value) : value.toFixed(2);
    if (typeof value === 'string' && value.includes('T')) return value.substring(0, 10);
    return String(value);
  };

  const highlightSearch = (value: any) => {
    const text = formatValue(value);
    const search = searchQuery.trim();

    if (!search) return text;

    const lowerText = text.toLowerCase();
    const lowerSearch = search.toLowerCase();
    const index = lowerText.indexOf(lowerSearch);

    if (index === -1) return text;

    return (
      <>
        {text.substring(0, index)}
        <mark className="bg-yellow-200 px-0.5 rounded">{text.substring(index, index + search.length)}</mark>
        {text.substring(index + search.length)}
      </>
    );
  };

  const runAction = async (action: ReportAction) => {
    try {
      if (needsRoomDateParams(action.id)) {
        if (!availableStartDate) {
          showToast('Start date is required.', 'error');
          return;
        }

        if (!availableEndDate) {
          showToast('End date is required.', 'error');
          return;
        }

        if (availableStartDate >= availableEndDate) {
          showToast('End date must be after start date.', 'error');
          return;
        }
      }

      setActionLoading(action.id);
      setResultRows(null);
      setResultMessage(null);
      setLastRunTitle(action.title);
      setCurrentPage(1);
      setPageInput('');

      const response = await fetchWithTimeout('http://localhost:5000/api/reports/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionId: action.id, params: buildActionParams(action.id) })
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data = await response.json();
      const rows = normalizeRows(data);

      setResultRows(rows);
      setResultMessage(data?.message || null);
      showToast(`${action.title} completed successfully.`, 'success');
    } catch (error) {
      console.error('Error running report action:', error);

      if (error instanceof DOMException && error.name === 'AbortError') {
        showToast('The action is taking too long. Make sure the backend and database are running.', 'error');
      } else {
        showToast(error instanceof Error ? error.message : 'The action could not be completed.', 'error');
      }
    } finally {
      setActionLoading(null);
    }
  };

  const clearFilters = () => {
    setSelectedType('All');
    setSearchQuery('');
  };

  const clearResults = () => {
    setResultRows(null);
    setResultMessage(null);
    setLastRunTitle('No action selected yet');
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
            Reports & Actions
          </h1>
          <p className="text-gray-500 text-xs mt-1">
            Run the prepared Stage 2 queries, Stage 4 functions, procedures and main program workflows.
          </p>
        </div>

        <div className="relative w-full md:w-96">
          <span className="absolute inset-y-0 left-3 flex items-center text-gray-400 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="search"
            placeholder="Search by action name, type or explanation..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoComplete="new-password"
            className="w-full pl-9 pr-4 py-2 border border-gray-200 bg-white rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {summaryCards.map(card => (
          <div key={card.label} className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm">
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">
              {card.label}
            </span>
            <span className="text-2xl font-display font-bold text-slate-900 mt-1 block">
              {card.value}
            </span>
            <span className="text-[10px] text-slate-500 font-semibold mt-1 block">
              {card.helper}
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-slate-800 font-bold text-xs block">Prepared Actions</span>
              <span className="text-[10px] text-slate-400 font-semibold">Select a report or operation and run it.</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value as 'All' | ActionType)}
                className="px-3 py-1.5 border border-slate-200 text-slate-700 bg-white text-xs font-semibold rounded-lg outline-none cursor-pointer"
              >
                <option value="All">All Types</option>
                <option value="Query">Queries</option>
                <option value="Function">Functions</option>
                <option value="Procedure">Procedures</option>
                <option value="Main Program">Main Programs</option>
              </select>

              <button
                onClick={clearFilters}
                className="px-3 py-1.5 border border-blue-200 text-blue-700 text-xs font-semibold rounded-lg hover:bg-blue-50 cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[700px] overflow-y-auto pr-1">
            {filteredActions.map(action => {
              const Icon = typeIcons[action.type];
              const isRunning = actionLoading === action.id;

              return (
                <div key={action.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-3 flex flex-col gap-2">
                  <div className="flex items-start gap-2">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 leading-snug" title={action.title}>
                        {highlightSearch(action.title)}
                      </div>
                      <div className={`inline-flex mt-1 px-2 py-0.5 rounded-full border text-[9px] font-bold uppercase ${typeClasses[action.type]}`}>
                        {action.type}
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-600 leading-relaxed whitespace-normal break-words">
                    {highlightSearch(action.description)}
                  </p>

                  {needsRoomDateParams(action.id) && (
                    <div className="space-y-2 bg-slate-50 border border-slate-100 rounded-lg p-2">
                      <div>
                        <label className="block text-[9px] font-bold uppercase text-slate-400 mb-1">
                          Hotel
                        </label>
                        <select
                          value={selectedHotelId}
                          onChange={(e) => setSelectedHotelId(e.target.value)}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-md text-[10px] bg-white outline-none"
                        >
                          <option value="">Auto-select hotel with rooms</option>
                          {hotelSelectOptions.map(option => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[9px] font-bold uppercase text-slate-400 mb-1">
                            Start
                          </label>
                          <input
                            type="date"
                            value={availableStartDate}
                            onChange={(e) => setAvailableStartDate(e.target.value)}
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-md text-[10px] bg-white outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] font-bold uppercase text-slate-400 mb-1">
                            End
                          </label>
                          <input
                            type="date"
                            value={availableEndDate}
                            onChange={(e) => setAvailableEndDate(e.target.value)}
                            className="w-full px-2 py-1.5 border border-slate-200 rounded-md text-[10px] bg-white outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <button
                    onClick={() => runAction(action)}
                    disabled={actionLoading !== null}
                    className="mt-auto w-full bg-blue-600 hover:bg-blue-700 text-white rounded-lg py-2 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>{isRunning ? 'Running...' : 'Run'}</span>
                  </button>
                </div>
              );
            })}

            {filteredActions.length === 0 && (
              <div className="sm:col-span-2 bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-400">
                No matching actions found.
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-blue-600" />
              <div>
                <span className="text-slate-800 font-bold text-xs block">Results</span>
                <span className="text-[10px] text-slate-500 font-semibold">{lastRunTitle}</span>
              </div>
            </div>

            <button
              onClick={clearResults}
              disabled={!resultRows}
              className="px-3 py-1.5 border border-blue-200 text-blue-700 text-xs font-semibold rounded-lg hover:bg-blue-50 cursor-pointer disabled:opacity-40"
            >
              Clear Results
            </button>
          </div>

          {resultMessage && (
            <div className="bg-blue-50 border border-blue-100 text-blue-700 rounded-xl px-4 py-3 text-xs font-semibold">
              {resultMessage}
            </div>
          )}

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {!resultRows && (
              <div className="p-12 text-center text-xs text-slate-400">
                Choose an action and click Run. The result table will appear here.
              </div>
            )}

            {resultRows && (
              <>
                <div className="overflow-auto max-h-[580px]">
                  <table className="w-full text-left text-xs min-w-[850px]">
                    <thead className="bg-[#f8fafc] border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider sticky top-0 z-10">
                      <tr>
                        {columns.map(col => (
                          <th key={col} className="px-5 py-3.5 whitespace-nowrap">
                            {formatHeader(col)}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                      {currentRows.length === 0 && (
                        <tr>
                          <td className="px-5 py-10 text-center text-slate-400" colSpan={columns.length || 1}>
                            The action ran successfully but returned no rows.
                          </td>
                        </tr>
                      )}

                      {currentRows.map((row, rowIndex) => (
                        <tr key={rowIndex} className="hover:bg-blue-50/50 transition-colors">
                          {columns.map(col => (
                            <td key={col} className="px-5 py-4 whitespace-nowrap">
                              {highlightSearch(row[col])}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="p-4 border-t border-slate-100 bg-[#f8fafc] flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
                  <span>
                    Showing {resultRows.length === 0 ? 0 : firstRowIndex + 1} - {Math.min(firstRowIndex + rowsPerPage, resultRows.length)} of {resultRows.length} result rows
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      disabled={safeCurrentPage === 1}
                      onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                      className="px-2.5 py-1 border border-slate-200 rounded-md bg-white hover:bg-slate-50 transition cursor-pointer disabled:opacity-40"
                    >
                      Prev
                    </button>

                    <span className="px-3 py-1 border border-slate-200 rounded-md bg-white">
                      Page {safeCurrentPage} / {totalPages}
                    </span>

                    <button
                      disabled={safeCurrentPage === totalPages}
                      onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
                      className="px-2.5 py-1 border border-slate-200 rounded-md bg-white hover:bg-slate-50 transition cursor-pointer disabled:opacity-40"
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
                      className="w-20 px-2 py-1 border border-slate-200 rounded-md outline-none text-xs"
                    />

                    <button
                      onClick={goToPage}
                      className="px-3 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition cursor-pointer"
                    >
                      Go
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}

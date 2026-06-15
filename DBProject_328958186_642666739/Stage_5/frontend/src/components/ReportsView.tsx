import React, { useMemo, useState } from 'react';
import {
  Terminal,
  Play,
  Database,
  CheckCircle
} from 'lucide-react';
import {
  Customer,
  Agent,
  VacationPackage,
  Booking,
  Hotel,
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
  hotels: Hotel[];
  rooms: Room[];
  services: Service[];
  hotelServices: HotelService[];
  reservedRooms: ReservedRoom[];
  destinations: Destination[];
}

type ReportAction = {
  id: string;
  title: string;
  category: 'Stage 2 Query' | 'Stage 4 Function' | 'Stage 4 Procedure';
  description: string;
  sqlPreview: string;
};

const reportActions: ReportAction[] = [
  {
    id: 'bookings-roster',
    title: 'Bookings With Customer And Package',
    category: 'Stage 2 Query',
    description: 'Shows bookings joined with customer, package and agent details.',
    sqlPreview:
      'SELECT b.booking_id, c.first_name, c.last_name, vp.package_name, a.first_name AS agent_first_name\nFROM bookings b\nJOIN customers c ON b.customer_id = c.customer_id\nJOIN vacationpackages vp ON b.package_id = vp.package_id\nLEFT JOIN agents a ON b.agent_id = a.agent_id;'
  },
  {
    id: 'hotels-above-average',
    title: 'Hotels Above Average Price',
    category: 'Stage 2 Query',
    description: 'Shows hotels whose price is above the average hotel price.',
    sqlPreview:
      'SELECT h.hotel_name, h.price_per_night, h.rating\nFROM hotels h\nWHERE h.price_per_night > (SELECT AVG(price_per_night) FROM hotels);'
  },
  {
    id: 'agent-commissions',
    title: 'Calculate Agent Revenue',
    category: 'Stage 4 Function',
    description: 'Calculates revenue and commission per agent.',
    sqlPreview:
      'SELECT agent_id, agent_name, total_paid_amount, commission_amount\nFROM calculate_agent_revenue();'
  },
  {
    id: 'update-booking-status',
    title: 'Update Booking Status',
    category: 'Stage 4 Procedure',
    description: 'Updates booking statuses according to payment data.',
    sqlPreview:
      'CALL update_booking_status();'
  }
];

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
  const [selectedActionId, setSelectedActionId] = useState<string>('bookings-roster');
  const [resultRows, setResultRows] = useState<Record<string, any>[] | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('info');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [lastRunTitle, setLastRunTitle] = useState<string>('No action executed yet');

  const selectedAction =
    reportActions.find(action => action.id === selectedActionId) || reportActions[0];

  const summaryCards = useMemo(() => {
    return [
      { label: 'Customers Table', value: customers.length },
      { label: 'Agents Table', value: agents.length },
      { label: 'Destinations Table', value: destinations.length },
      { label: 'Hotels Table', value: hotels.length },
      { label: 'Packages Table', value: packages.length },
      { label: 'Bookings Table', value: bookings.length },
      { label: 'Rooms Table', value: rooms.length },
      { label: 'Services Table', value: services.length },
      { label: 'Hotel Services Link Table', value: hotelServices.length },
      { label: 'Reserved Rooms Link Table', value: reservedRooms.length }
    ];
  }, [
    customers,
    agents,
    destinations,
    hotels,
    packages,
    bookings,
    rooms,
    services,
    hotelServices,
    reservedRooms
  ]);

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

  const fetchWithTimeout = async (url: string, options: RequestInit = {}, timeoutMs = 15000) => {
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

      return String(
        data?.error ||
        data?.message ||
        data?.detail ||
        `Request failed with status ${response.status}`
      );
    } catch {
      return `Request failed with status ${response.status}`;
    }
  };

  const normalizeRows = (data: any): Record<string, any>[] => {
    if (Array.isArray(data)) {
      return data;
    }

    if (Array.isArray(data?.rows)) {
      return data.rows;
    }

    if (data && typeof data === 'object') {
      return [data];
    }

    return [{ result: String(data ?? 'No result returned') }];
  };

  const runAction = async () => {
    try {
      setActionLoading(selectedAction.id);
      setResultRows(null);
      setLastRunTitle(selectedAction.title);

      const response = await fetchWithTimeout('http://localhost:5000/api/reports/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actionId: selectedAction.id })
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data = await response.json();
      const rows = normalizeRows(data);

      setResultRows(rows);
      showToast(`${selectedAction.title} executed successfully.`, 'success');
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

  const columns = useMemo(() => {
    if (!resultRows || resultRows.length === 0) return [];

    const keys = new Set<string>();

    resultRows.forEach(row => {
      Object.keys(row || {}).forEach(key => keys.add(key));
    });

    return Array.from(keys);
  }, [resultRows]);

  const formatValue = (value: any) => {
    if (value === null || value === undefined || value === '') {
      return 'Not filled';
    }

    if (typeof value === 'boolean') {
      return value ? 'Yes' : 'No';
    }

    if (typeof value === 'number') {
      return Number.isInteger(value) ? String(value) : value.toFixed(2);
    }

    if (typeof value === 'string' && value.includes('T')) {
      return value.substring(0, 10);
    }

    return String(value);
  };

  const categoryClass = (category: ReportAction['category']) => {
    if (category === 'Stage 2 Query') return 'text-amber-400';
    if (category === 'Stage 4 Function') return 'text-purple-400';
    return 'text-emerald-400';
  };

  return (
    <div className="space-y-6">
      {toastMessage && (
        <div className={`fixed top-4 right-4 z-50 text-white text-xs font-semibold py-3 px-5 rounded-xl border border-gray-800 shadow-2xl ${getToastClass()}`}>
          <span>{toastMessage}</span>
        </div>
      )}

      <div>
        <h1 className="text-2xl font-display font-bold text-gray-900 tracking-tight">
          Reports & Actions
        </h1>
        <p className="text-gray-500 text-xs mt-1">
          Run Stage 2 queries and Stage 4 functions or procedures directly from PostgreSQL.
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
        {summaryCards.map(card => (
          <div key={card.label} className="bg-white rounded-xl border border-gray-100 shadow-xs p-4">
            <div className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">
              {card.label}
            </div>

            <div className="text-xl font-extrabold text-gray-900 mt-1">
              {card.value}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-slate-900 rounded-2xl border border-slate-800 text-slate-100 p-5 shadow-lg space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-2 border-b border-slate-800 gap-2.5">
          <div className="flex items-center space-x-2 text-blue-400">
            <Terminal className="w-4.5 h-4.5" />
            <span className="font-mono text-xs font-semibold uppercase tracking-wider">
              VoyageFlow PostgreSQL Actions Console
            </span>
          </div>

          <div className="text-[10px] text-slate-400 font-mono">
            Prepared actions connected to backend API
          </div>
        </div>

        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
          <div className="flex items-center gap-2 text-xs text-slate-300 font-semibold">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span>
              This screen includes 2 Stage 2 queries and 2 Stage 4 function/procedure actions.
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
            {reportActions.map(action => {
              const isSelected = selectedActionId === action.id;

              return (
                <button
                  key={action.id}
                  onClick={() => {
                    setSelectedActionId(action.id);
                    setResultRows(null);
                    setLastRunTitle(action.title);
                  }}
                  className={`bg-slate-900 hover:bg-slate-800 font-mono p-3 rounded-lg select-none cursor-pointer border text-left transition duration-200 ${
                    isSelected ? 'border-blue-500 ring-1 ring-blue-500/40' : 'border-slate-800'
                  }`}
                >
                  <div className={`text-[8px] font-sans uppercase font-bold tracking-wider mb-1 ${categoryClass(action.category)}`}>
                    {action.category}
                  </div>

                  <span className="text-[10px] font-bold block leading-snug text-slate-100">
                    {action.title}
                  </span>

                  <span className="text-[9px] text-slate-500 block mt-1 leading-snug">
                    {action.description}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8">
            <label className="block text-[10px] text-slate-400 uppercase font-bold tracking-wider mb-1">
              SQL Preview
            </label>

            <textarea
              value={selectedAction.sqlPreview}
              readOnly
              className="w-full h-36 bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-blue-400 focus:outline-none resize-none"
              spellCheck="false"
            />
          </div>

          <div className="lg:col-span-4 flex flex-col justify-between space-y-3">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
              <div className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                Selected Action
              </div>

              <div className="text-sm font-bold text-white mt-2">
                {selectedAction.title}
              </div>

              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                {selectedAction.description}
              </p>
            </div>

            <button
              onClick={runAction}
              disabled={actionLoading !== null}
              className="w-full bg-blue-600 text-white font-bold text-xs py-3 rounded-xl flex items-center justify-center space-x-1.5 hover:bg-blue-700 cursor-pointer shadow-sm transition disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 fill-white text-white" />
              <span>{actionLoading ? 'Running...' : 'Execute Selected Action'}</span>
            </button>
          </div>
        </div>

        <div className="bg-slate-950 rounded-xl border border-slate-800 overflow-hidden">
          <div className="p-3 bg-slate-900 border-b border-slate-800 flex justify-between items-center text-[10px] font-mono text-slate-400">
            <span>
              Results Area - {lastRunTitle}
            </span>

            {resultRows && (
              <button onClick={() => setResultRows(null)} className="hover:text-white cursor-pointer">
                Clear Results
              </button>
            )}
          </div>

          {!resultRows && (
            <div className="p-8 text-center text-xs text-slate-500">
              Choose an action above and click Execute Selected Action. The PostgreSQL result table will appear here.
            </div>
          )}

          {resultRows && (
            <div className="max-h-80 overflow-auto">
              <table className="w-full text-left text-[11px] font-mono text-slate-300">
                <thead className="bg-slate-900 text-slate-500 border-b border-slate-800 font-semibold sticky top-0 z-10">
                  <tr>
                    {columns.map(col => (
                      <th key={col} className="px-4 py-2 whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-900">
                  {resultRows.length === 0 && (
                    <tr>
                      <td className="px-4 py-8 text-center text-slate-500" colSpan={columns.length || 1}>
                        The action ran successfully but returned no rows.
                      </td>
                    </tr>
                  )}

                  {resultRows.map((row, rowIndex) => (
                    <tr key={rowIndex} className="hover:bg-slate-900/50">
                      {columns.map(col => (
                        <td key={col} className="px-4 py-2 whitespace-nowrap">
                          {formatValue(row[col])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-xs p-5">
        <div className="flex items-start space-x-3">
          <Database className="w-5 h-5 text-blue-600 mt-0.5" />

          <div>
            <h3 className="text-sm font-bold text-gray-900">
              What this screen demonstrates
            </h3>

            <p className="text-xs text-gray-500 mt-2 leading-relaxed">
              This screen demonstrates the Stage 5 requirement of running database actions from the GUI.
              It includes prepared Stage 2 queries and prepared Stage 4 function/procedure actions.
              The user chooses an action, clicks Execute, and the result is displayed in the results table.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
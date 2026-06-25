import React, { useEffect, useMemo, useState } from 'react';
import {
  UserCheck,
  Search,
  Plus,
  Trash2,
  RefreshCw
} from 'lucide-react';
import { Agent } from '../types';

interface AgentsViewProps {
  agents: Agent[];
  setAgents: React.Dispatch<React.SetStateAction<Agent[]>>;
}

type DbAgent = {
  agent_id: number;
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  commission_rate: number | string | null;
  is_active: boolean | null;
};

type SortOption =
  | 'row'
  | 'firstName'
  | 'lastName'
  | 'email'
  | 'phone'
  | 'commissionRate'
  | 'status';

type SortDirection = 'asc' | 'desc';

export default function AgentsView({ agents, setAgents }: AgentsViewProps) {
  const emptyForm: Partial<Agent> = {
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    commissionRate: undefined,
    status: 'Inactive'
  };

  const [formData, setFormData] = useState<Partial<Agent>>(emptyForm);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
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

  const mapDbAgentToFrontend = (agent: DbAgent): Agent => {
    const active = Boolean(agent.is_active);

    return {
      id: String(agent.agent_id),
      firstName: cleanText(agent.first_name),
      lastName: cleanText(agent.last_name),
      email: cleanText(agent.email),
      phone: cleanText(agent.phone),
      commissionRate: Number(agent.commission_rate ?? 0),
      status: active ? 'Active' : 'Inactive'
    } as Agent;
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
        message.includes('duplicate key') ||
        message.includes('unique constraint') ||
        message.includes('already exists')
      ) {
        return 'An agent with this email already exists. Please use a different email address.';
      }

      if (
        message.includes('still referenced') ||
        message.includes('violates foreign key constraint') ||
        message.includes('referenced from table')
      ) {
        return 'This agent is connected to existing bookings, so the system deactivated the agent instead of deleting the history.';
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
    setStatusFilter('All');
    setSortOption('row');
    setSortDirection('asc');
    setCurrentPage(1);
    setPageInput('');
    showToast('Filters and sorting cleared.', 'info');
  };

  const resetListView = () => {
    setSearchQuery('');
    setStatusFilter('All');
    setCurrentPage(1);
    setPageInput('');
  };

  const loadAgentsFromDatabase = async (showSuccessMessage = false) => {
    try {
      setIsSaving(true);

      const response = await fetch('http://localhost:5000/api/agents');

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const data: DbAgent[] = await response.json();
      const mappedAgents = data.map(mapDbAgentToFrontend);

      setAgents(mappedAgents);
      setHasLoadedFromDb(true);
      setCurrentPage(1);
      setPageInput('');
      clearForm();

      if (showSuccessMessage) {
        showToast('Agents refreshed from database.', 'success');
      }
    } catch (error) {
      console.error('Error loading agents:', error);
      setHasLoadedFromDb(true);
      showToast(error instanceof Error ? error.message : 'Failed to load agents from database.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    loadAgentsFromDatabase(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData(prev => ({
        ...prev,
        status: checked ? 'Active' : 'Inactive'
      }));
      return;
    }

    if (name === 'commissionRate') {
      setFormData(prev => ({
        ...prev,
        commissionRate: value === '' ? undefined : Number(value)
      }));
      return;
    }

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      email: e.target.value
    }));
  };

  const buildAgentBody = (forceInactive = false) => {
    return {
      firstName: cleanText(formData.firstName),
      lastName: cleanText(formData.lastName),
      email: cleanText(formData.email),
      phone: cleanText(formData.phone),
      commissionRate: formData.commissionRate ?? null,
      isActive: forceInactive ? false : formData.status === 'Active'
    };
  };

  const isDuplicateAgentEmail = () => {
    const email = normalizeText(formData.email);

    if (!email) {
      return false;
    }

    return agents.some(agent => {
      const sameEmail = normalizeText(agent.email) === email;
      const isDifferentRecord = agent.id !== selectedId;

      return sameEmail && isDifferentRecord;
    });
  };

  const validateForm = () => {
    const missingFields: string[] = [];

    if (!cleanText(formData.firstName)) missingFields.push('first name');
    if (!cleanText(formData.lastName)) missingFields.push('last name');
    if (!cleanText(formData.email)) missingFields.push('email');
    if (!cleanText(formData.phone)) missingFields.push('phone');

    if (formData.commissionRate === undefined || formData.commissionRate === null || Number.isNaN(Number(formData.commissionRate))) {
      missingFields.push('commission rate');
    }

    if (missingFields.length > 0) {
      resetListView();
      showToast(`Missing required field${missingFields.length > 1 ? 's' : ''}: ${missingFields.join(', ')}.`, 'error');
      return false;
    }

    if (Number(formData.commissionRate) < 0) {
      resetListView();
      showToast('Commission rate must be zero or higher.', 'error');
      return false;
    }

    if (!cleanText(formData.email).includes('@')) {
      resetListView();
      showToast('Email address must contain @.', 'error');
      return false;
    }

    if (isDuplicateAgentEmail()) {
      resetListView();
      showToast('An agent with this email already exists. Please use a different email address.', 'error');
      return false;
    }

    return true;
  };

  const handleAddAgent = async () => {
    if (selectedId) {
      resetListView();
      showToast('You are editing an existing agent. Click New Agent before adding.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch('http://localhost:5000/api/agents', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildAgentBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const savedAgent: DbAgent = await response.json();
      const newAgent = mapDbAgentToFrontend(savedAgent);

      setAgents(prev => [...prev, newAgent]);

      clearForm();
      clearFilters();
      setCurrentPage(1);

      showToast(`Agent ${newAgent.firstName} ${newAgent.lastName} added successfully.`, 'success');
    } catch (error) {
      console.error('Error adding agent:', error);
      resetListView();
      showToast(error instanceof Error ? error.message : 'Failed to add agent.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadSelected = (agent: Agent) => {
    if (selectedId === agent.id) {
      clearForm();
      showToast('Selection cleared.', 'info');
      return;
    }

    setSelectedId(agent.id);

    setFormData({
      firstName: cleanText(agent.firstName),
      lastName: cleanText(agent.lastName),
      email: cleanText(agent.email),
      phone: cleanText(agent.phone),
      commissionRate: Number(agent.commissionRate ?? 0),
      status: agent.status === 'Active' ? 'Active' : 'Inactive'
    });

    showToast(`Loaded ${agent.firstName} ${agent.lastName} for update.`, 'info');
  };

  const handleUpdateAgent = async () => {
    if (!selectedId) {
      showToast('Click an agent row first, then update.', 'info');
      return;
    }

    if (!validateForm()) {
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch(`http://localhost:5000/api/agents/${selectedId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(buildAgentBody())
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const updatedDbAgent: DbAgent = await response.json();
      const updatedAgent = mapDbAgentToFrontend(updatedDbAgent);

      setAgents(prev =>
        prev.map(agent =>
          agent.id === selectedId ? updatedAgent : agent
        )
      );

      setSelectedId(updatedAgent.id);
      setFormData(updatedAgent);

      showToast(`Agent ${updatedAgent.firstName} ${updatedAgent.lastName} updated successfully.`, 'success');
    } catch (error) {
      console.error('Error updating agent:', error);
      resetListView();
      showToast(error instanceof Error ? error.message : 'Failed to update agent.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeactivateAgent = async () => {
    if (!selectedId) {
      showToast('Select an agent row before deactivating.', 'info');
      return;
    }

    const agentToDeactivate = agents.find(agent => agent.id === selectedId);

    if (!agentToDeactivate) {
      showToast('Selected agent was not found.', 'error');
      return;
    }

    if (agentToDeactivate.status !== 'Active') {
      showToast('This agent is already inactive.', 'info');
      return;
    }

    try {
      setIsSaving(true);

      const response = await fetch(`http://localhost:5000/api/agents/${selectedId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          firstName: cleanText(agentToDeactivate.firstName),
          lastName: cleanText(agentToDeactivate.lastName),
          email: cleanText(agentToDeactivate.email),
          phone: cleanText(agentToDeactivate.phone),
          commissionRate: Number(agentToDeactivate.commissionRate ?? 0),
          isActive: false
        })
      });

      if (!response.ok) {
        throw new Error(await getResponseErrorMessage(response));
      }

      const updatedDbAgent: DbAgent = await response.json();
      const updatedAgent = mapDbAgentToFrontend(updatedDbAgent);

      setAgents(prev =>
        prev.map(agent =>
          agent.id === selectedId ? updatedAgent : agent
        )
      );

      setSelectedId(updatedAgent.id);
      setFormData(updatedAgent);

      showToast(`Agent ${updatedAgent.firstName} ${updatedAgent.lastName} was deactivated. Booking history was kept.`, 'success');
    } catch (error) {
      console.error('Error deactivating agent:', error);
      showToast(error instanceof Error ? error.message : 'Failed to deactivate agent.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const visibleAgents = hasLoadedFromDb ? agents : [];

  const processedAgents = useMemo(() => {
    const searchVal = searchQuery.toLowerCase().trim();

    const withRows = visibleAgents.map((agent, index) => ({
      agent,
      rowNumber: index + 1
    }));

    const filtered = withRows.filter(item => {
      const agent = item.agent;
      const status = agent.status === 'Active' ? 'Active' : 'Inactive';

      const searchableText = [
        item.rowNumber,
        agent.firstName,
        agent.lastName,
        `${agent.firstName || ''} ${agent.lastName || ''}`,
        agent.email,
        agent.phone,
        agent.commissionRate,
        status
      ]
        .join(' ')
        .toLowerCase();

      const matchesSearch = searchableText.includes(searchVal);

      if (statusFilter === 'All') {
        return matchesSearch;
      }

      return matchesSearch && status === statusFilter;
    });

    if (sortOption === 'row' && sortDirection === 'asc') {
      return filtered;
    }

    const sorted = [...filtered].sort((a, b) => {
      const getValue = (item: typeof filtered[number]) => {
        const agent = item.agent;

        switch (sortOption) {
          case 'row':
            return item.rowNumber;
          case 'firstName':
            return cleanText(agent.firstName).toLowerCase();
          case 'lastName':
            return cleanText(agent.lastName).toLowerCase();
          case 'email':
            return cleanText(agent.email).toLowerCase();
          case 'phone':
            return cleanText(agent.phone).toLowerCase();
          case 'commissionRate':
            return Number(agent.commissionRate ?? 0);
          case 'status':
            return agent.status === 'Active' ? 'active' : 'inactive';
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
  }, [visibleAgents, searchQuery, statusFilter, sortOption, sortDirection]);

  const totalPages = Math.ceil(processedAgents.length / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const indexOfLastAgent = safeCurrentPage * itemsPerPage;
  const indexOfFirstAgent = indexOfLastAgent - itemsPerPage;
  const currentAgents = processedAgents.slice(indexOfFirstAgent, indexOfLastAgent);

  const activeAgentsCount = visibleAgents.filter(agent => agent.status === 'Active').length;
  const inactiveAgentsCount = visibleAgents.filter(agent => agent.status !== 'Active').length;
  const averageCommission =
    visibleAgents.length === 0
      ? 0
      : visibleAgents.reduce((sum, agent) => sum + Number(agent.commissionRate || 0), 0) / visibleAgents.length;

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setCurrentPage(1);
    setPageInput('');
  };

  const handleFilterChange = (value: 'All' | 'Active' | 'Inactive') => {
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
            Agents Management
          </h1>
          <p className="text-gray-500 text-xs mt-1">
            Search, filter, sort, add, update and deactivate real agents from PostgreSQL.
          </p>
        </div>

        <div className="relative w-full md:w-96">
          <span className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-gray-400">
            <Search className="w-4 h-4" />
          </span>

          <input
            type="search"
            name="agent-search-box-not-email"
            id="agent-search-box-not-email"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search all agents by name, email, phone, commission, status..."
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
              <UserCheck className="w-4 h-4" />
              <span>Agent Details</span>
            </div>

            <button
              onClick={clearForm}
              className="text-[10px] text-blue-600 hover:underline font-bold uppercase cursor-pointer"
            >
              New Agent
            </button>
          </div>

          {!selectedId && (
            <div className="text-[11px] bg-gray-50 border border-gray-100 text-gray-500 rounded-lg px-3 py-2 font-semibold">
              New agent mode. Fill the form and click Add Agent.
            </div>
          )}

          {selectedId && (
            <div className="text-[11px] bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-3 py-2 font-semibold">
              Update mode. Click the same row again or New Agent to cancel selection.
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
                autoComplete="new-password"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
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
                autoComplete="new-password"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Email Address
            </label>
            <input
              type="text"
              name="agent-email-field-not-login"
              id="agent-email-field-not-login"
              value={formData.email || ''}
              onChange={handleEmailChange}
              placeholder="Enter email"
              autoComplete="new-password"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Phone Number
            </label>
            <input
              type="text"
              name="phone"
              value={formData.phone || ''}
              onChange={handleInputChange}
              placeholder="Enter phone"
              autoComplete="new-password"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">
              Commission Rate
            </label>
            <div className="relative">
              <input
                type="number"
                name="commissionRate"
                step="0.1"
                value={formData.commissionRate ?? ''}
                onChange={handleInputChange}
                placeholder="Enter commission rate"
                autoComplete="new-password"
                className="w-full pl-3 pr-8 py-2 border border-gray-200 rounded-lg text-xs font-medium focus:border-blue-500 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
              <span className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-xs font-bold text-gray-400">
                %
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between p-3.5 bg-gray-50 rounded-xl border border-gray-100">
            <div>
              <span className="block text-xs font-bold text-gray-800">
                Active Status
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
              <div className="w-9 h-5 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>

          <div className="flex space-x-3 pt-2">
            <button
              onClick={handleAddAgent}
              disabled={isSaving || Boolean(selectedId)}
              className="flex-1 bg-blue-600 text-white rounded-lg px-4 py-2.5 text-xs font-bold flex items-center justify-center space-x-2 hover:bg-blue-700 transition cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Add Agent'}</span>
            </button>

            <button
              onClick={handleUpdateAgent}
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
              <div className="text-[10px] text-gray-400 font-bold uppercase">Total Agents</div>
              <div className="text-xl font-bold text-gray-900 mt-1">{visibleAgents.length}</div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="text-[10px] text-gray-400 font-bold uppercase">Active</div>
              <div className="text-xl font-bold text-gray-900 mt-1">{activeAgentsCount}</div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="text-[10px] text-gray-400 font-bold uppercase">Inactive</div>
              <div className="text-xl font-bold text-gray-900 mt-1">{inactiveAgentsCount}</div>
            </div>

            <div className="bg-white rounded-xl border border-gray-100 p-4">
              <div className="text-[10px] text-gray-400 font-bold uppercase">Avg Commission</div>
              <div className="text-xl font-bold text-gray-900 mt-1">{averageCommission.toFixed(1)}%</div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => handleFilterChange(e.target.value as 'All' | 'Active' | 'Inactive')}
                className="px-3 py-1.5 border border-gray-200 text-gray-700 text-xs font-semibold rounded-lg bg-white outline-none cursor-pointer"
              >
                <option value="All">All Agents</option>
                <option value="Active">Active Only</option>
                <option value="Inactive">Inactive Only</option>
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
                <option value="commissionRate">Sort by Commission</option>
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
              onClick={handleDeactivateAgent}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center space-x-1 border cursor-pointer transition ${
                selectedId
                  ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                  : 'bg-gray-50 text-gray-400 border-gray-100 cursor-not-allowed'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Deactivate Selected</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
            <div className="overflow-x-auto max-h-[620px] overflow-y-auto">
              <table className="w-full text-left text-xs min-w-[980px]">
                <thead className="bg-gray-50 text-gray-400 uppercase text-[10px] tracking-wider font-bold sticky top-0 z-10">
                  <tr>
                    <th className="px-4 py-3 w-10"></th>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">First Name</th>
                    <th className="px-4 py-3">Last Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Phone</th>
                    <th className="px-4 py-3">Commission Rate</th>
                    <th className="px-4 py-3">Active Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 font-medium">
                  {!hasLoadedFromDb && (
                    <tr>
                      <td colSpan={8} className="text-center py-10 text-gray-400">
                        Loading agents from database...
                      </td>
                    </tr>
                  )}

                  {hasLoadedFromDb && currentAgents.map((item) => {
                    const agent = item.agent;
                    const isSelected = selectedId === agent.id;
                    const status = agent.status === 'Active' ? 'Active' : 'Inactive';

                    return (
                      <tr
                        key={agent.id}
                        onClick={() => handleLoadSelected(agent)}
                        className={`hover:bg-gray-50/50 cursor-pointer transition ${isSelected ? 'bg-blue-50/60' : ''}`}
                      >
                        <td
                          className="px-4 py-4 text-center"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleLoadSelected(agent);
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleLoadSelected(agent)}
                            className="rounded text-blue-600 focus:ring-blue-400 w-3.5 h-3.5"
                          />
                        </td>

                        <td className="px-4 py-4 text-gray-500 font-bold">
                          {highlightSearch(item.rowNumber)}
                        </td>

                        <td className="px-4 py-4 font-semibold text-gray-900">
                          {highlightSearch(agent.firstName)}
                        </td>

                        <td className="px-4 py-4 font-semibold text-gray-900">
                          {highlightSearch(agent.lastName)}
                        </td>

                        <td className="px-4 py-4 text-gray-900">
                          {highlightSearch(agent.email)}
                        </td>

                        <td className="px-4 py-4 text-gray-700">
                          {highlightSearch(agent.phone)}
                        </td>

                        <td className="px-4 py-4 text-gray-700">
                          {highlightSearch(Number(agent.commissionRate || 0).toFixed(1))}%
                        </td>

                        <td className="px-4 py-4">
                          <span className={`inline-flex items-center px-2 py-0.5 text-[10px] font-bold rounded-full ${
                            status === 'Active'
                              ? 'bg-blue-50 text-blue-700 border border-blue-100'
                              : 'bg-gray-100 text-gray-500'
                          }`}>
                            {highlightSearch(status)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}

                  {hasLoadedFromDb && currentAgents.length === 0 && (
                    <tr>
                      <td colSpan={8} className="text-center py-10 text-gray-400">
                        No agents found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-gray-50 flex flex-wrap items-center justify-between gap-3 text-[11px] text-gray-500 font-medium">
              <span>
                Showing {processedAgents.length === 0 ? 0 : indexOfFirstAgent + 1} - {Math.min(indexOfLastAgent, processedAgents.length)} of {processedAgents.length} agents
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

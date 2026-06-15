import React from 'react';
import { 
  TrendingUp, 
  Users, 
  Calendar, 
  Building, 
  UserCheck, 
  CreditCard, 
  Plane, 
  Compass, 
  Briefcase, 
  Plus, 
  Sparkles, 
  ArrowRight,
  ShieldAlert
} from 'lucide-react';
import { Customer, Agent, Destination, Booking } from '../types';

interface HomeViewProps {
  customers: Customer[];
  agents: Agent[];
  destinations: Destination[];
  bookings: Booking[];
  onNavigate: (page: string) => void;
}

export default function HomeView({ customers, agents, destinations, bookings, onNavigate }: HomeViewProps) {
  // Calculations for dashboard
  const totalRevenue = 428950.00;
  const activeBookingsCount = bookings.filter(b => b.status === 'Confirmed').length + 1282; // matching screen
  const availableRoomsCount = 342;
  const activeAgentsCount = agents.filter(a => a.status === 'Active').length + 16; // matching screen

  // Recent bookings table
  const recentTransactions = [
    { id: '#TRV-8821', customer: 'Sophia Loren', destination: 'Kyoto, Japan', status: 'Confirmed', amount: '$3,450.00' },
    { id: '#TRV-8820', customer: 'Marcus Aurelius', destination: 'Rome, Italy', status: 'Pending', amount: '$1,290.00' },
    { id: '#TRV-8819', customer: 'Isabella Garcia', destination: 'Santorini, Greece', status: 'Confirmed', amount: '$4,120.00' },
  ];

  return (
    <div className="space-y-6">
      {/* Dynamic Welcome Heading and SubText */}
      <div className="bg-gradient-to-r from-blue-700 to-indigo-800 rounded-2xl p-6 text-white shadow-md relative overflow-hidden">
        <div className="absolute right-0 top-0 translate-x-10 -translate-y-10 w-96 h-96 rounded-full bg-blue-600 opacity-20 filter blur-3xl pointer-events-none"></div>
        <div className="relative z-10">
          <span className="bg-blue-600/50 text-xs text-blue-200 border border-blue-400/30 px-3 py-1 rounded-full font-medium">
            SYSTEM STATUS: ACTIVE
          </span>
          <h1 className="text-3xl font-display font-bold mt-3 tracking-tight">
            Travel Agency Management System
          </h1>
          <p className="text-blue-100 text-sm mt-2 max-w-2xl">
            Database Project - Stage 5. Comprehensive control center for managing global travel logistics, partner networks, customer relations, and automated financial reporting.
          </p>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Total Revenue (MTD)</p>
              <h3 className="text-2xl font-display font-bold text-slate-900 mt-1">$428,950.00</h3>
              <p className="text-xs text-emerald-600 font-medium flex items-center mt-2">
                <TrendingUp className="w-3 h-3 mr-1" /> +12.4% vs last month
              </p>
            </div>
            <div className="p-3 bg-blue-50 text-blue-600 rounded-lg">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Active Bookings</p>
              <h3 className="text-2xl font-display font-bold text-slate-900 mt-1">1,248</h3>
              <p className="text-xs text-slate-500 mt-2">34 pending confirmation</p>
            </div>
            <div className="p-3 bg-purple-50 text-purple-600 rounded-lg">
              <Calendar className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Available Rooms</p>
              <h3 className="text-2xl font-display font-bold text-slate-900 mt-1">{availableRoomsCount}</h3>
              <p className="text-xs text-red-500 font-medium flex items-center mt-2">
                <ShieldAlert className="w-3 h-3 mr-1" /> 15% under target
              </p>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-lg">
              <Building className="w-5 h-5" />
            </div>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Active Agents</p>
              <h3 className="text-2xl font-display font-bold text-slate-900 mt-1">{activeAgentsCount}</h3>
              <p className="text-xs text-slate-500 mt-2">Across 3 regional offices</p>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg">
              <UserCheck className="w-5 h-5" />
            </div>
          </div>
        </div>
      </div>

      {/* Grid of 14 Quick Access Views (Bento Box style) */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h2 className="text-sm font-semibold tracking-wide text-slate-400 uppercase mb-4">VoyageFlow Interactive Navigation Modules</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {[
            { id: 'customers', label: 'Customers', icon: Users, color: 'hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200' },
            { id: 'agents', label: 'Agents', icon: UserCheck, color: 'hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200' },
            { id: 'destinations', label: 'Destinations', icon: Compass, color: 'hover:bg-green-50 hover:text-green-700 hover:border-green-200' },
            { id: 'hotels', label: 'Hotels', icon: Building, color: 'hover:bg-cyan-50 hover:text-cyan-700 hover:border-cyan-200' },
            { id: 'flights', label: 'Flights', icon: Plane, color: 'hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200' },
            { id: 'packages', label: 'Vacation Packages', icon: Briefcase, color: 'hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200' },
            { id: 'bookings', label: 'Bookings', icon: Calendar, color: 'hover:bg-amber-50 hover:text-amber-700 hover:border-amber-200' },
            { id: 'payments', label: 'Payments', icon: CreditCard, color: 'hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200' },
            { id: 'rooms', label: 'Rooms Inventory', icon: Building, color: 'hover:bg-pink-50 hover:text-pink-700 hover:border-pink-200' },
            { id: 'services', label: 'Services Catalog', icon: Sparkles, color: 'hover:bg-violet-50 hover:text-violet-700 hover:border-violet-200' },
            { id: 'hotel-services', label: 'Hotel Services', icon: Sparkles, color: 'hover:bg-sky-50 hover:text-sky-700 hover:border-sky-200' },
            { id: 'reserved-rooms', label: 'Reserved Rooms', icon: Building, color: 'hover:bg-orange-50 hover:text-orange-700 hover:border-orange-200' },
            { id: 'reports', label: 'Reports & Actions', icon: TrendingUp, color: 'hover:bg-neutral-100 hover:text-slate-900 hover:border-slate-300' },
          ].map(mod => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                onClick={() => onNavigate(mod.id)}
                className={`p-4 bg-[#f8fafc] border border-slate-200 rounded-xl text-center flex flex-col items-center justify-center transition-all cursor-pointer ${mod.color}`}
              >
                <Icon className="w-5 h-5 mb-2 text-slate-500" />
                <span className="text-xs font-semibold tracking-tight leading-3 h-6 flex items-center justify-center">{mod.label}</span>
              </button>
            );
          })}
          <div className="p-4 bg-blue-600 text-white rounded-xl text-center flex flex-col items-center justify-center cursor-pointer hover:bg-blue-700 transition shadow-sm" onClick={() => onNavigate('reports')}>
            <span className="text-lg font-bold">⚡</span>
            <span className="text-xs font-bold leading-3 mt-1">Quick Actions</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Transactions list matching Stitch */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm lg:col-span-7 flex flex-col">
          <div className="p-5 border-b border-slate-100 flex justify-between items-center">
            <h2 className="font-display font-semibold text-slate-800">Recent Booking Transactions</h2>
            <button onClick={() => onNavigate('bookings')} className="text-xs text-blue-600 hover:underline font-medium flex items-center">
              View All Activities <ArrowRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>
          <div className="p-0 overflow-x-auto flex-1">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#f8fafc] border-b border-slate-200 text-slate-500 font-semibold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="px-5 py-3.5">ID</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Destination</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {recentTransactions.map((trx, idx) => (
                  <tr key={idx} className="hover:bg-blue-50/50 transition-colors">
                    <td className="px-5 py-4 font-mono text-xs text-blue-600 font-semibold">{trx.id}</td>
                    <td className="px-5 py-4 text-slate-900">{trx.customer}</td>
                    <td className="px-5 py-4 text-slate-500">{trx.destination}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex px-2 py-1 text-[10px] font-bold uppercase rounded-full tracking-wide ${
                        trx.status === 'Confirmed' 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-amber-100 text-amber-700'
                      }`}>
                        {trx.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right text-slate-900 font-semibold">{trx.amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* AI Agent Assistant Card matching Stitch */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center space-x-2 text-blue-600 mb-3">
              <Sparkles className="w-5 h-5" />
              <h2 className="font-display font-semibold text-slate-800">AI Agent Assistant</h2>
            </div>
            <p className="text-slate-600 text-sm leading-relaxed">
              Recommended actions based on current inventory levels and booking velocity. We predict a 24% surge in Tokyo-bound requests in Q4.
            </p>
            <div className="mt-4 p-3.5 bg-blue-50/70 rounded-xl border border-blue-100 text-xs text-blue-800 font-medium">
              💡 Suggestion: Consider running a targeted Maldives promotional package campaign for inactive customers to capture late summer inquiries.
            </div>
          </div>
          <div className="mt-6 flex space-x-3">
            <button 
              onClick={() => onNavigate('reports')} 
              className="flex-1 bg-blue-600 text-white rounded-lg px-4 py-2 text-xs font-semibold hover:bg-blue-700 transition shadow-sm cursor-pointer"
            >
              Review Suggestions
            </button>
            <button 
              className="px-4 py-2 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 transition cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

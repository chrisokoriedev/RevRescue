'use client';

import { useEffect, useState, FormEvent } from 'react';
import { fetchMetrics, fetchLogs, getPromptPreview, triggerMockCall, Metrics, LogRecord } from '@/lib/api';
import { PhoneCall, AlertTriangle, CheckCircle, RefreshCcw, DollarSign, Activity, Settings, TrendingUp } from 'lucide-react';

export default function Dashboard() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [logs, setLogs] = useState<LogRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [scenario, setScenario] = useState('payment_failed');
  const [customerName, setCustomerName] = useState('Alex Mercer');
  const [companyName, setCompanyName] = useState('Apex Dynamics');
  const [phone, setPhone] = useState('+1 (555) 789-0123');
  const [mrr, setMrr] = useState('750');
  const [promptPreview, setPromptPreview] = useState('Loading...');

  const loadData = async () => {
    try {
      const [newMetrics, newLogs] = await Promise.all([fetchMetrics(), fetchLogs()]);
      setMetrics(newMetrics);
      setLogs(newLogs);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadPrompt = async () => {
    try {
      const prompt = await getPromptPreview({
        scenario, customerName, companyName, mrr, planName: 'Scale Pro'
      });
      setPromptPreview(prompt);
    } catch (error) {
      setPromptPreview('Failed to load prompt preview.');
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) {
          registration.unregister();
        }
      });
    }
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    loadPrompt();
  }, [scenario, customerName, companyName, mrr]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await triggerMockCall({
        scenario, customerName, companyName, phone, mrr, planName: 'Scale Pro'
      });
      await loadData();
    } catch (error) {
      alert('Failed to trigger mock call.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 font-sans">
      <header className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-red-100 text-red-600 p-2 rounded-lg">
              <PhoneCall className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold leading-tight">RevRescue</h1>
              <p className="text-sm text-gray-500">Programmatic Voice Churn Concierge</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
              <span className="w-2 h-2 rounded-full bg-green-500"></span>
              CALL-E CLI Active
            </span>
            <button 
              onClick={loadData}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md transition"
            >
              <RefreshCcw className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex justify-between items-start">
              <p className="text-sm font-medium text-gray-500">Recovered Revenue</p>
              <DollarSign className="h-5 w-5 text-green-500" />
            </div>
            <p className="mt-2 text-3xl font-semibold text-gray-900">
              ${(metrics?.recoveredRevenue || 0).toLocaleString()}
            </p>
            <p className="mt-1 text-sm text-green-600 font-medium">20% Performance Billing Active</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex justify-between items-start">
              <p className="text-sm font-medium text-gray-500">Total Voice Calls</p>
              <PhoneCall className="h-5 w-5 text-blue-500" />
            </div>
            <p className="mt-2 text-3xl font-semibold text-gray-900">{metrics?.totalCalls || 0}</p>
            <p className="mt-1 text-sm text-gray-500">Triggered via Webhooks</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex justify-between items-start">
              <p className="text-sm font-medium text-gray-500">Recovery Rate</p>
              <TrendingUp className="h-5 w-5 text-purple-500" />
            </div>
            <p className="mt-2 text-3xl font-semibold text-gray-900">{metrics?.conversionRate || 0}%</p>
            <p className="mt-1 text-sm text-gray-500">vs 15% Email Dunning</p>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <div className="flex justify-between items-start">
              <p className="text-sm font-medium text-gray-500">Active Concierge Calls</p>
              <Activity className="h-5 w-5 text-orange-500" />
            </div>
            <p className="mt-2 text-3xl font-semibold text-gray-900">{metrics?.activeCalls || 0}</p>
            <p className="mt-1 text-sm text-gray-500">Ready for Webhooks</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Test Trigger Panel */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="bg-gray-50 border-b border-gray-200 p-4">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Settings className="h-5 w-5 text-gray-500" />
                  Webhook Simulator
                </h2>
              </div>
              <div className="p-6">
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Churn Scenario</label>
                    <select 
                      value={scenario} onChange={(e) => setScenario(e.target.value)}
                      className="w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    >
                      <option value="payment_failed">Payment Failed (Involuntary)</option>
                      <option value="subscription_canceled">Subscription Canceled (Voluntary)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Customer</label>
                      <input 
                        type="text" value={customerName} onChange={(e) => setCustomerName(e.target.value)}
                        className="w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
                      <input 
                        type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)}
                        className="w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Phone (Target)</label>
                      <input 
                        type="text" value={phone} onChange={(e) => setPhone(e.target.value)}
                        className="w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">MRR ($)</label>
                      <input 
                        type="number" value={mrr} onChange={(e) => setMrr(e.target.value)}
                        className="w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">CALL-E Empathy Prompt</label>
                    <div className="bg-gray-50 border border-gray-200 rounded-md p-3 text-sm text-gray-600 h-32 overflow-y-auto">
                      {promptPreview}
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    disabled={isSubmitting}
                    className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    {isSubmitting ? 'Dispatching Call...' : 'Dispatch Voice Call'}
                  </button>
                </form>
              </div>
            </div>
          </div>

          {/* Logs Table */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-full">
              <div className="bg-gray-50 border-b border-gray-200 p-4 flex justify-between items-center">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Activity className="h-5 w-5 text-gray-500" />
                  Live Recovery Feed
                </h2>
                <span className="bg-gray-200 text-gray-700 py-0.5 px-2.5 rounded-full text-xs font-medium">
                  {logs.length} records
                </span>
              </div>
              <div className="p-0 overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Customer</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Scenario / MRR</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                      <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Outcome</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {isLoading && logs.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-6 py-8 text-center text-gray-500 text-sm">
                          Loading recovery logs...
                        </td>
                      </tr>
                    ) : logs.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-6 py-8 text-center text-gray-500 text-sm">
                          No recovery logs available.
                        </td>
                      </tr>
                    ) : (
                      logs.map((log) => (
                        <tr key={log.id} className="hover:bg-gray-50 transition">
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="text-sm font-medium text-gray-900">{log.customerName}</div>
                            <div className="text-sm text-gray-500">{log.companyName}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <AlertTriangle className="h-4 w-4 text-orange-400" />
                              <span className="text-sm text-gray-900 font-medium">
                                {log.scenario === 'payment_failed' ? 'Payment Failed' : 'Subscription Canceled'}
                              </span>
                            </div>
                            <div className="text-sm text-gray-500 font-semibold mt-0.5">${log.mrr}</div>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                              ${log.status === 'recovered' ? 'bg-green-100 text-green-800' : ''}
                              ${log.status === 'failed' ? 'bg-red-100 text-red-800' : ''}
                              ${log.status === 'in_progress' ? 'bg-orange-100 text-orange-800' : ''}
                              ${log.status === 'planned' ? 'bg-blue-100 text-blue-800' : ''}
                            `}>
                              {log.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm text-gray-900">{log.outcome || 'Pending'}</div>
                            <div className="text-xs text-gray-500 font-mono mt-0.5">{log.planId || 'Initializing...'}</div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

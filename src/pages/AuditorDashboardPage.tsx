import { useEffect, useState } from 'react';
import { AlertCircle, Info, RefreshCw } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api, ApiError } from '../api/client';
import type { AuditorDashboardResponse } from '../types/wms';

export function AuditorDashboardPage() {
  const [dashboard, setDashboard] = useState<AuditorDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadDashboard() {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getAuditorDashboard();
      setDashboard(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load auditor dashboard.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading && !dashboard) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">Loading auditor dashboard...</div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-center gap-2">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  if (!dashboard) return null;

  const { summary, history, pallets, recent_movements } = dashboard;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Auditor Dashboard</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Read-only occupancy analytics, 7-day capacity history, and stock movement inspection
          </p>
        </div>
        <button
          type="button"
          onClick={loadDashboard}
          className="inline-flex items-center gap-1.5 self-start px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">Occupied Storage</div>
          <div className="text-2xl font-bold text-red-700 mt-1" data-testid="auditor-occupied">
            {summary.occupied_count} / {summary.total_storage_capacity}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">Free Capacity</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1" data-testid="auditor-free">
            {summary.free_count} / {summary.total_storage_capacity}
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-medium text-slate-500 uppercase">Occupancy Rate</div>
          <div className="text-2xl font-bold text-slate-900 mt-1" data-testid="auditor-rate">
            {summary.occupancy_rate}%
          </div>
        </div>
      </div>

      {/* 7-Day Historical Chart */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            7-Day Historical Occupancy & Free Capacity
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Daily occupied vs. free storage cells across the 24 storage locations (A2–E5)
          </p>
        </div>

        <div className="h-72 w-full" data-testid="occupancy-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={history} margin={{ top: 10, right: 16, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} />
              <YAxis domain={[0, summary.total_storage_capacity || 24]} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend />
              <Bar dataKey="occupied_count" name="Occupied Cells" stackId="cap" fill="#dc2626" />
              <Bar dataKey="free_count" name="Free Cells" stackId="cap" fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-start gap-2.5 text-xs text-slate-700">
          <Info className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
          <div>
            <strong>How daily values are defined:</strong> Each day records{' '}
            <code>occupied_count + free_count = 24</code> (excluding transfer point A1). The first
            six days are seeded sample snapshots (<code>is_synthetic: true</code>), while today&apos;s
            bar (<code>is_synthetic: false</code>) is synchronized directly from live{' '}
            <code>Pallet</code> rows and updates immediately on every Load/Unload operation.
          </div>
        </div>
      </div>

      {/* Stored Pallets Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">
            Currently Stored Pallets ({pallets.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Pallet #</th>
                <th className="px-4 py-3">Barcode</th>
                <th className="px-4 py-3">Item Name</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Loaded By</th>
                <th className="px-4 py-3">Loaded At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pallets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    No pallets currently in storage.
                  </td>
                </tr>
              ) : (
                pallets.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-bold text-slate-900">{p.location_code}</td>
                    <td className="px-4 py-2.5 font-medium text-slate-800">{p.pallet_number}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-600">{p.barcode}</td>
                    <td className="px-4 py-2.5 text-slate-700">{p.item_name}</td>
                    <td className="px-4 py-2.5 text-slate-800">{p.quantity}</td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {p.loaded_by_username || 'System'}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">
                      {new Date(p.loaded_at).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Movements Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-900">Recent Stock Movements</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold text-slate-600 uppercase">
              <tr>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Pallet #</th>
                <th className="px-4 py-3">Item Name</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Performed By</th>
                <th className="px-4 py-3">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recent_movements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-slate-500">
                    No stock movements recorded yet.
                  </td>
                </tr>
              ) : (
                recent_movements.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold ${
                          m.movement_type === 'LOAD'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {m.movement_type}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{m.location_code}</td>
                    <td className="px-4 py-2.5 text-slate-800">{m.pallet_number}</td>
                    <td className="px-4 py-2.5 text-slate-700">{m.item_name}</td>
                    <td className="px-4 py-2.5 text-slate-800">{m.quantity}</td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {m.performed_by_username || 'System'}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">
                      {new Date(m.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

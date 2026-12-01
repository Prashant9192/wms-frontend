import { useEffect, useState } from 'react';
import { AlertCircle, BatteryCharging, Bot, Clock, RefreshCw } from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { ShuttleStatus } from '../types/wms';

export function ShuttlePage() {
  const [shuttle, setShuttle] = useState<ShuttleStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadShuttle() {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getShuttle();
      setShuttle(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load shuttle status.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadShuttle();
  }, []);

  if (loading && !shuttle) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading shuttle status...</div>;
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-center gap-2">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  if (!shuttle) return null;

  const battery = Math.max(0, Math.min(100, shuttle.battery_percentage));
  const batteryBarColor =
    battery >= 50 ? 'bg-emerald-600' : battery >= 20 ? 'bg-amber-500' : 'bg-red-600';

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Shuttle Status</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Database-backed telemetry for the automated floor shuttle
          </p>
        </div>
        <button
          type="button"
          onClick={loadShuttle}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="flex items-center gap-3.5">
            <div className="p-3 rounded-xl bg-slate-900 text-white">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-medium text-slate-500 uppercase">Shuttle Identifier</div>
              <div className="text-xl font-bold text-slate-900" data-testid="shuttle-identifier">
                {shuttle.identifier}
              </div>
            </div>
          </div>

          <span
            data-testid="shuttle-status-badge"
            className="inline-flex items-center self-start sm:self-auto px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide bg-emerald-100 text-emerald-800 border border-emerald-200"
          >
            {shuttle.status}
          </span>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
              <BatteryCharging className="w-4 h-4 text-slate-500" />
              <span>Battery Level</span>
            </div>
            <span className="text-lg font-bold text-slate-900" data-testid="shuttle-battery">
              {battery}%
            </span>
          </div>

          <div
            className="w-full h-4 rounded-full bg-slate-100 border border-slate-200 overflow-hidden"
            role="progressbar"
            aria-valuenow={battery}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className={`h-full transition-all duration-300 ${batteryBarColor}`}
              style={{ width: `${battery}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 pt-2 border-t border-slate-100">
          <Clock className="w-3.5 h-3.5" />
          <span>Last updated: {new Date(shuttle.updated_at).toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}

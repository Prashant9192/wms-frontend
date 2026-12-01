import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  Package,
  PackagePlus,
  RefreshCw,
} from 'lucide-react';
import { api, ApiError } from '../api/client';
import { LoadPalletModal } from '../components/LoadPalletModal';
import { PalletDetailDrawer } from '../components/PalletDetailDrawer';
import { useAuth } from '../context/AuthContext';
import type { LocationCell, WarehouseMapResponse } from '../types/wms';

const POLL_INTERVAL_MS = 2500;

export function WarehouseMapPage() {
  const { user } = useAuth();
  const canOperate = user?.role === 'TECHNICIAN' || user?.role === 'ADMIN';

  const [mapData, setMapData] = useState<WarehouseMapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  const [loadModalOpen, setLoadModalOpen] = useState(false);
  const [preselectedLocation, setPreselectedLocation] = useState<string | undefined>(undefined);
  const [selectedOccupiedCell, setSelectedOccupiedCell] = useState<LocationCell | null>(null);

  const fetchMap = useCallback(async (isInitial = false) => {
    try {
      const data = await api.getWarehouseMap();
      setMapData(data);
      setLastSyncedAt(new Date());
      setError(null);
    } catch (err) {
      if (isInitial) {
        setError(err instanceof ApiError ? err.message : 'Failed to load warehouse map.');
      }
    } finally {
      if (isInitial) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    fetchMap(true);
    const intervalId = window.setInterval(() => {
      fetchMap(false);
    }, POLL_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [fetchMap]);

  const freeLocations = useMemo(
    () => (mapData?.locations ?? []).filter((loc) => loc.status === 'FREE'),
    [mapData]
  );

  function handleCellClick(cell: LocationCell) {
    if (cell.status === 'OCCUPIED' && cell.pallet) {
      setSelectedOccupiedCell(cell);
      return;
    }
    if (cell.status === 'FREE' && canOperate) {
      setPreselectedLocation(cell.code);
      setLoadModalOpen(true);
    }
  }

  function handleOperationSuccess(message: string) {
    setBanner(message);
    fetchMap(false);
  }

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Loading 5×5 warehouse floor map...
      </div>
    );
  }

  if (error && !mapData) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-center gap-2">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  const summary = mapData?.summary ?? {
    total_locations: 25,
    storage_capacity: 24,
    occupied_count: 0,
    free_count: 24,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Warehouse Floor Map</h1>
          <p className="text-sm text-slate-600 mt-0.5">
            5×5 automated storage grid (A1–E5) • Live sync every 2.5s
            {lastSyncedAt ? ` • Updated ${lastSyncedAt.toLocaleTimeString()}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => fetchMap(false)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>

          {canOperate && (
            <button
              type="button"
              onClick={() => {
                setPreselectedLocation(undefined);
                setLoadModalOpen(true);
              }}
              disabled={freeLocations.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
            >
              <PackagePlus className="w-4 h-4" />
              Load Pallet
            </button>
          )}
        </div>
      </div>

      {banner && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{banner}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-xs font-medium text-emerald-800 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Summary & Legend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 grid grid-cols-3 gap-3">
          <div className="bg-white rounded-xl border border-slate-200 p-3.5">
            <div className="text-xs font-medium text-slate-500">Capacity</div>
            <div className="text-xl font-bold text-slate-900 mt-1" data-testid="map-capacity">
              {summary.storage_capacity}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-3.5">
            <div className="text-xs font-medium text-red-700">Occupied</div>
            <div className="text-xl font-bold text-red-700 mt-1" data-testid="map-occupied-count">
              {summary.occupied_count}
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-3.5">
            <div className="text-xs font-medium text-emerald-700">Free</div>
            <div className="text-xl font-bold text-emerald-700 mt-1" data-testid="map-free-count">
              {summary.free_count}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-3.5 flex flex-wrap items-center gap-4 text-xs">
          <span className="font-semibold text-slate-700 uppercase tracking-wide">Legend:</span>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded bg-amber-100 border-2 border-amber-500 inline-block" />
            <span className="font-medium text-slate-700">A1 Transfer Point (Entry/Exit Bay)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded bg-emerald-100 border-2 border-emerald-500 inline-block" />
            <span className="font-medium text-slate-700">FREE Storage Cell</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 rounded bg-red-100 border-2 border-red-500 inline-block" />
            <span className="font-medium text-slate-700">OCCUPIED Storage Cell</span>
          </div>
        </div>
      </div>

      {/* 5x5 Warehouse Grid */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-5 overflow-x-auto">
        <div className="min-w-[540px]">
          <div className="grid grid-cols-5 gap-2.5 sm:gap-3 mb-2 text-center text-xs font-semibold text-slate-500">
            <div>Col A</div>
            <div>Col B</div>
            <div>Col C</div>
            <div>Col D</div>
            <div>Col E</div>
          </div>

          <div className="grid grid-cols-5 gap-2.5 sm:gap-3" data-testid="warehouse-grid">
            {(mapData?.locations ?? []).map((cell) => {
              if (cell.is_transfer_point || cell.status === 'TRANSFER_POINT') {
                return (
                  <div
                    key={cell.code}
                    data-testid={`cell-${cell.code}`}
                    data-status="TRANSFER_POINT"
                    className="rounded-xl border-2 border-dashed border-amber-500 bg-amber-50 p-3 flex flex-col justify-between min-h-[104px]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-amber-950">{cell.code}</span>
                      <ArrowLeftRight className="w-4 h-4 text-amber-700" />
                    </div>
                    <div className="mt-2">
                      <span className="inline-block px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-950 text-[10px] font-bold tracking-wide">
                        TRANSFER POINT
                      </span>
                      <p className="text-[11px] text-amber-900 mt-1 leading-tight">
                        Transient entry / exit bay
                      </p>
                    </div>
                  </div>
                );
              }

              const isOccupied = cell.status === 'OCCUPIED' && cell.pallet !== null;

              return (
                <button
                  key={cell.code}
                  type="button"
                  data-testid={`cell-${cell.code}`}
                  data-status={cell.status}
                  onClick={() => handleCellClick(cell)}
                  className={`text-left rounded-xl border-2 p-3 flex flex-col justify-between min-h-[104px] transition-all ${
                    isOccupied
                      ? 'border-red-500 bg-red-50 hover:bg-red-100/80 cursor-pointer'
                      : canOperate
                        ? 'border-emerald-500 bg-emerald-50 hover:bg-emerald-100/80 cursor-pointer'
                        : 'border-emerald-500 bg-emerald-50 cursor-default'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className="text-sm font-bold text-slate-900">{cell.code}</span>
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wide ${
                        isOccupied
                          ? 'bg-red-200 text-red-900'
                          : 'bg-emerald-200 text-emerald-900'
                      }`}
                    >
                      {isOccupied ? (
                        <>
                          <Package className="w-3 h-3" />
                          OCCUPIED
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-3 h-3" />
                          FREE
                        </>
                      )}
                    </span>
                  </div>

                  {isOccupied && cell.pallet ? (
                    <div className="mt-2 w-full">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {cell.pallet.pallet_number}
                      </div>
                      <div className="text-[11px] text-slate-600 truncate">
                        {cell.pallet.item_name}
                      </div>
                    </div>
                  ) : (
                    <div className="mt-2 text-[11px] text-emerald-800">
                      {canOperate ? 'Click to load pallet' : 'Available'}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <LoadPalletModal
        isOpen={loadModalOpen}
        freeLocations={freeLocations}
        initialLocationCode={preselectedLocation}
        onClose={() => setLoadModalOpen(false)}
        onSuccess={handleOperationSuccess}
      />

      <PalletDetailDrawer
        cell={selectedOccupiedCell}
        canOperate={canOperate}
        onClose={() => setSelectedOccupiedCell(null)}
        onUnloaded={handleOperationSuccess}
      />
    </div>
  );
}

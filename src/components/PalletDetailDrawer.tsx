import { useState } from 'react';
import { AlertCircle, ArrowLeftRight, Package, Trash2, X } from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { LocationCell } from '../types/wms';

interface PalletDetailDrawerProps {
  cell: LocationCell | null;
  canOperate: boolean;
  onClose: () => void;
  onUnloaded: (message: string) => void;
}

export function PalletDetailDrawer({
  cell,
  canOperate,
  onClose,
  onUnloaded,
}: PalletDetailDrawerProps) {
  const [confirmingUnload, setConfirmingUnload] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!cell || !cell.pallet) return null;

  const { pallet } = cell;

  async function handleUnload() {
    if (!cell) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.unloadPallet({ location_code: cell.code });
      setConfirmingUnload(false);
      onUnloaded(res.detail);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to unload pallet.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pallet-detail-title"
    >
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <Package className="w-5 h-5 text-red-700" />
            <div>
              <h2 id="pallet-detail-title" className="text-lg font-semibold text-slate-900">
                Location {cell.code} — Pallet Details
              </h2>
              <p className="text-xs text-slate-500">Occupied Storage Cell</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Close pallet details"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div>
              <dt className="text-xs font-medium text-slate-500 uppercase">Pallet Number</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{pallet.pallet_number}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500 uppercase">Barcode</dt>
              <dd className="font-mono text-slate-800 mt-0.5">{pallet.barcode}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs font-medium text-slate-500 uppercase">Item / Product</dt>
              <dd className="font-medium text-slate-900 mt-0.5">{pallet.item_name}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500 uppercase">Quantity</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{pallet.quantity}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500 uppercase">Location</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">{pallet.location_code}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500 uppercase">Loaded By</dt>
              <dd className="text-slate-700 mt-0.5">{pallet.loaded_by_username || 'System'}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500 uppercase">Loaded At</dt>
              <dd className="text-slate-700 mt-0.5">
                {new Date(pallet.loaded_at).toLocaleString()}
              </dd>
            </div>
          </dl>

          {canOperate && (
            <div className="pt-3 border-t border-slate-200">
              {!confirmingUnload ? (
                <button
                  type="button"
                  onClick={() => setConfirmingUnload(true)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Unload Pallet
                </button>
              ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 space-y-3">
                  <div className="flex items-start gap-2 text-xs text-amber-900">
                    <ArrowLeftRight className="w-4 h-4 mt-0.5 shrink-0 text-amber-700" />
                    <p>
                      The shuttle will return <strong>{pallet.pallet_number}</strong> from{' '}
                      <strong>{cell.code}</strong> to <strong>A1 (Transfer Point)</strong> and
                      remove it from warehouse stock.
                    </p>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmingUnload(false)}
                      disabled={submitting}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleUnload}
                      disabled={submitting}
                      className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                    >
                      {submitting ? 'Unloading...' : 'Confirm Unload via A1'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

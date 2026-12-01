import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, PackagePlus, X } from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { LocationCell } from '../types/wms';

interface LoadPalletModalProps {
  isOpen: boolean;
  freeLocations: LocationCell[];
  initialLocationCode?: string;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export function LoadPalletModal({
  isOpen,
  freeLocations,
  initialLocationCode,
  onClose,
  onSuccess,
}: LoadPalletModalProps) {
  const [palletNumber, setPalletNumber] = useState('');
  const [barcode, setBarcode] = useState('');
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [destination, setDestination] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setError(null);
      if (initialLocationCode && freeLocations.some((l) => l.code === initialLocationCode)) {
        setDestination(initialLocationCode);
      } else {
        setDestination(freeLocations[0]?.code ?? '');
      }
    }
  }, [isOpen, initialLocationCode, freeLocations]);

  if (!isOpen) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedQty = Number(quantity);
    if (!palletNumber.trim() || !barcode.trim() || !itemName.trim()) {
      setError('Pallet number, barcode, and item name are required.');
      return;
    }
    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
      setError('Quantity must be a whole number of at least 1.');
      return;
    }
    if (!destination) {
      setError('No free storage location is available.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.loadPallet({
        pallet_number: palletNumber.trim(),
        barcode: barcode.trim(),
        item_name: itemName.trim(),
        quantity: parsedQty,
        destination_location: destination,
      });
      setPalletNumber('');
      setBarcode('');
      setItemName('');
      setQuantity('1');
      onSuccess(res.detail);
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Failed to load pallet.');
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
      aria-labelledby="load-pallet-title"
    >
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <PackagePlus className="w-5 h-5 text-emerald-700" />
            <h2 id="load-pallet-title" className="text-lg font-semibold text-slate-900">
              Load Pallet
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Close load dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600 flex items-center gap-2">
            <span className="font-semibold text-slate-800">A1 Transfer Point</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
            <span>Shuttle transfers pallet directly to the selected free storage cell (A2–E5).</span>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="load-pallet-number" className="block text-sm font-medium text-slate-700 mb-1">
                Pallet Number
              </label>
              <input
                id="load-pallet-number"
                type="text"
                value={palletNumber}
                onChange={(e) => setPalletNumber(e.target.value)}
                placeholder="e.g. PLT-2045"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label htmlFor="load-barcode" className="block text-sm font-medium text-slate-700 mb-1">
                Barcode
              </label>
              <input
                id="load-barcode"
                type="text"
                value={barcode}
                onChange={(e) => setBarcode(e.target.value)}
                placeholder="e.g. BC-9902045"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
          </div>

          <div>
            <label htmlFor="load-item-name" className="block text-sm font-medium text-slate-700 mb-1">
              Item / Product Name
            </label>
            <input
              id="load-item-name"
              type="text"
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g. Precision Gear Assembly"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="load-quantity" className="block text-sm font-medium text-slate-700 mb-1">
                Quantity
              </label>
              <input
                id="load-quantity"
                type="number"
                min={1}
                step={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div>
              <label htmlFor="load-destination" className="block text-sm font-medium text-slate-700 mb-1">
                Destination Storage Location
              </label>
              <select
                id="load-destination"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                disabled={freeLocations.length === 0}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-slate-900"
              >
                {freeLocations.length === 0 ? (
                  <option value="">No free locations</option>
                ) : (
                  freeLocations.map((loc) => (
                    <option key={loc.code} value={loc.code}>
                      {loc.code} (Free)
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || freeLocations.length === 0}
              className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Loading...' : 'Confirm Load'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

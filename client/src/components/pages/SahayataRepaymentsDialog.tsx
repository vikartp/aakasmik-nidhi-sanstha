import { useEffect, useState } from 'react';
import {
  addSahayataRepayment,
  deleteSahayataRepayment,
  formatSahayataDate,
  sahayataStatusConfig,
  type Sahayata,
} from '@/services/sahayata';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { toast } from 'react-toastify';
import { Calendar, IndianRupee, Plus, Trash2 } from 'lucide-react';
import axios from 'axios';

interface DisplayRepaymentItem {
  _id: string;
  amount: number;
  date: string;
  note?: string;
  recordedBy: string;
  isLegacy?: boolean;
}

interface SahayataRepaymentsDialogProps {
  record: Sahayata | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canManage?: boolean;
  onRecordUpdated?: (updated: Sahayata) => void;
}

function getTodayDateString(): string {
  return new Date().toISOString().split('T')[0];
}

export default function SahayataRepaymentsDialog({
  record,
  open,
  onOpenChange,
  canManage = false,
  onRecordUpdated,
}: SahayataRepaymentsDialogProps) {
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayDateString);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setAmount('');
      setDate(getTodayDateString());
      setNote('');
    }
  }, [open, record?._id]);

  if (!record) return null;

  const totalRepaid = record.repaidAmount || 0;
  const remaining = Math.max(0, record.amount - totalRepaid);
  const progressPercent =
    record.amount > 0
      ? Math.min(100, Math.round((totalRepaid / record.amount) * 100))
      : 0;

  // Build display list with backward compatibility for legacy records without repayments[]
  const rawRepayments = record.repayments || [];
  const displayItems: DisplayRepaymentItem[] =
    rawRepayments.length > 0
      ? [...rawRepayments].sort(
          (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
        )
      : totalRepaid > 0
        ? [
            {
              _id: 'legacy-entry',
              amount: totalRepaid,
              date:
                record.repaymentDate || record.updatedAt || record.givenDate,
              note: 'पूर्व में दर्ज भुगतान (Legacy)',
              recordedBy: record.updatedBy,
              isLegacy: true,
            },
          ]
        : [];

  const handleAddRepayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      toast.error('कृपया मान्य राशि दर्ज करें');
      return;
    }
    if (parsedAmount > remaining + 0.01) {
      toast.error(
        `राशि शेष बकाया (₹${remaining.toLocaleString('en-IN')}) से अधिक नहीं हो सकती`
      );
      return;
    }
    if (!date) {
      toast.error('कृपया भुगतान तिथि चुनें');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await addSahayataRepayment(record._id, {
        amount: parsedAmount,
        date,
        note: note.trim() || undefined,
      });
      toast.success('भुगतान किश्त सफलतापूर्वक जोड़ी गई');
      setAmount('');
      setNote('');
      setDate(getTodayDateString());
      onRecordUpdated?.(updated);
    } catch (error) {
      const message =
        axios.isAxiosError(error) && error.response?.data?.error
          ? error.response.data.error
          : 'भुगतान जोड़ने में विफल';
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRepayment = async (repaymentId: string) => {
    const confirmed = window.confirm(
      'क्या आप इस भुगतान किश्त को हटाना चाहते हैं?'
    );
    if (!confirmed) return;

    setDeletingId(repaymentId);
    try {
      const updated = await deleteSahayataRepayment(record._id, repaymentId);
      toast.success('भुगतान किश्त हटा दी गई');
      onRecordUpdated?.(updated);
    } catch (error) {
      const message =
        axios.isAxiosError(error) && error.response?.data?.error
          ? error.response.data.error
          : 'भुगतान किश्त हटाने में विफल';
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 pr-6">
            <DialogTitle className="text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
              <IndianRupee className="w-5 h-5" />
              {record.memberName} — भुगतान विवरण
            </DialogTitle>
            <span
              className={`inline-block px-2 py-0.5 text-xs font-semibold rounded-full border ${sahayataStatusConfig[record.status].className}`}
            >
              {sahayataStatusConfig[record.status].label}
            </span>
          </div>
          <DialogDescription>
            दी गई तिथि: {formatSahayataDate(record.givenDate)}
            {record.description ? ` • ${record.description}` : ''}
          </DialogDescription>
        </DialogHeader>

        {/* Summary Cards */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-2.5">
            <div className="text-[11px] text-gray-500 dark:text-gray-400">
              कुल सहायता
            </div>
            <div className="text-sm sm:text-base font-bold text-emerald-700 dark:text-emerald-300">
              ₹{record.amount.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="rounded-lg bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-800 p-2.5">
            <div className="text-[11px] text-gray-500 dark:text-gray-400">
              कुल वापस
            </div>
            <div className="text-sm sm:text-base font-bold text-green-700 dark:text-green-300">
              ₹{totalRepaid.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 p-2.5">
            <div className="text-[11px] text-gray-500 dark:text-gray-400">
              शेष बकाया
            </div>
            <div className="text-sm sm:text-base font-bold text-amber-700 dark:text-amber-300">
              ₹{remaining.toLocaleString('en-IN')}
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
            <span>वापसी प्रगति</span>
            <span className="font-semibold">{progressPercent}%</span>
          </div>
          <div className="w-full h-2 bg-gray-200 dark:bg-zinc-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Add New Partial Payment Form (Admin only, when balance remains) */}
        {canManage && remaining > 0 && (
          <form
            onSubmit={handleAddRepayment}
            className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-zinc-900/60 p-3 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                <Plus className="w-4 h-4" />
                नया आंशिक भुगतान जोड़ें
              </h4>
              <button
                type="button"
                onClick={() => setAmount(remaining.toString())}
                className="text-xs px-2 py-0.5 rounded bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-900/60 dark:hover:bg-emerald-900 text-emerald-700 dark:text-emerald-300 font-medium transition-colors"
              >
                पूरी शेष राशि (₹{remaining.toLocaleString('en-IN')})
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
                  राशि (₹) *
                </label>
                <input
                  type="number"
                  value={amount}
                  onChange={e => setAmount(e.target.value)}
                  min={1}
                  max={remaining}
                  step="any"
                  required
                  placeholder={`अधिकतम ₹${remaining.toLocaleString('en-IN')}`}
                  className="w-full px-3 py-1.5 text-sm border border-emerald-300 rounded bg-white dark:bg-zinc-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
                  भुगतान तिथि *
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  required
                  className="w-full px-3 py-1.5 text-sm border border-emerald-300 rounded bg-white dark:bg-zinc-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 dark:text-gray-300 mb-1">
                टिप्पणी / विवरण (वैकल्पिक)
              </label>
              <input
                type="text"
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="जैसे: UPI, नकद, पहली किश्त..."
                className="w-full px-3 py-1.5 text-sm border border-emerald-300 rounded bg-white dark:bg-zinc-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={submitting}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold px-4 py-1.5"
              >
                <Plus className="w-4 h-4 mr-1" />
                {submitting ? 'सेव हो रहा है...' : 'भुगतान जोड़ें'}
              </Button>
            </div>
          </form>
        )}

        {/* Repayment History List */}
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200 flex items-center justify-between">
            <span>भुगतान इतिहास ({displayItems.length})</span>
            {rawRepayments.length === 0 && totalRepaid > 0 && (
              <span className="text-[11px] font-normal text-gray-500 dark:text-gray-400">
                नया भुगतान जोड़ने पर यह इतिहास सुरक्षित रहेगा
              </span>
            )}
          </h4>

          {displayItems.length === 0 ? (
            <div className="text-center py-6 text-sm text-gray-500 dark:text-gray-400 border border-dashed rounded-lg">
              अभी तक कोई भुगतान दर्ज नहीं किया गया है।
            </div>
          ) : (
            <div className="divide-y divide-gray-200 dark:divide-zinc-700 border rounded-lg overflow-hidden">
              {displayItems.map((item, index) => (
                <div
                  key={item._id}
                  className="flex items-center justify-between gap-3 p-3 bg-white dark:bg-zinc-900/70 hover:bg-emerald-50/40 dark:hover:bg-zinc-800/60"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-gray-400">
                        #{index + 1}
                      </span>
                      <span className="font-bold text-emerald-700 dark:text-emerald-300 text-sm">
                        ₹{item.amount.toLocaleString('en-IN')}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-gray-600 dark:text-gray-300">
                        <Calendar className="w-3 h-3" />
                        {formatSahayataDate(item.date)}
                      </span>
                    </div>
                    {item.note && (
                      <p className="text-xs text-gray-600 dark:text-gray-300 break-words">
                        {item.note}
                      </p>
                    )}
                    <p className="text-[11px] text-gray-400 dark:text-gray-500">
                      दर्ज द्वारा: {item.recordedBy}
                    </p>
                  </div>

                  {canManage && !item.isLegacy && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteRepayment(item._id)}
                      disabled={deletingId === item._id}
                      className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 shrink-0 px-2"
                      aria-label="किश्त हटाएं"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

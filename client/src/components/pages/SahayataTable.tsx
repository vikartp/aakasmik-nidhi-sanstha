import { useEffect, useState } from 'react';
import {
  getSahayataRecords,
  sahayataStatusConfig as statusConfig,
  formatSahayataDate as formatDate,
  type Sahayata,
} from '@/services/sahayata';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { toast } from 'react-toastify';
import { getTotal } from '@/services/contribution';
import { Button } from '../ui/button';
import {
  HandHeart,
  Eye,
  X,
  FileText,
  ImageIcon,
  History,
  IndianRupee,
} from 'lucide-react';
import SahayataRepaymentsDialog from './SahayataRepaymentsDialog';

interface SahayataTableProps {
  showActions?: boolean;
  onEdit?: (record: Sahayata) => void;
  onDelete?: (id: string) => void;
  onRecordUpdated?: (updated: Sahayata) => void;
  refreshKey?: number;
}

function getRepaymentCount(record: Sahayata): number {
  const count = record.repayments?.length || 0;
  if (count > 0) return count;
  return (record.repaidAmount || 0) > 0 ? 1 : 0;
}

// Proof viewer modal component
function ProofViewerModal({
  proofUrl,
  proofType,
  memberName,
  onClose,
}: {
  proofUrl: string;
  proofType: 'pdf' | 'image';
  memberName: string;
  onClose: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-2 sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative bg-white dark:bg-zinc-900 rounded-xl shadow-2xl w-full max-w-3xl max-h-[95vh] flex flex-col overflow-hidden border border-emerald-200 dark:border-emerald-800"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/60 dark:to-teal-950/60 border-b border-emerald-200 dark:border-emerald-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {proofType === 'pdf' ? (
              <FileText className="w-5 h-5 text-red-500 shrink-0" />
            ) : (
              <ImageIcon className="w-5 h-5 text-blue-500 shrink-0" />
            )}
            <span className="font-semibold text-sm text-emerald-800 dark:text-emerald-200 truncate">
              {memberName} — प्रमाण ({proofType === 'pdf' ? 'PDF' : 'Image'})
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5 text-red-500" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-auto p-2 sm:p-4 flex items-center justify-center min-h-0">
          {proofType === 'image' ? (
            <img
              src={proofUrl}
              alt={`Proof for ${memberName}`}
              className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-md"
            />
          ) : (
            <iframe
              src={`https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(proofUrl)}`}
              title={`PDF Proof for ${memberName}`}
              className="w-full rounded-lg border border-gray-200 dark:border-gray-700"
              style={{ height: '80vh', minHeight: '400px' }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default function SahayataTable({
  showActions = false,
  onEdit,
  onDelete,
  onRecordUpdated,
  refreshKey,
}: SahayataTableProps) {
  const [records, setRecords] = useState<Sahayata[]>([]);
  const [loading, setLoading] = useState(false);
  const [sansthaTotal, setSansthaTotal] = useState<number>(0);
  const [viewingProof, setViewingProof] = useState<{
    url: string;
    type: 'pdf' | 'image';
    name: string;
  } | null>(null);
  const [repaymentsRecord, setRepaymentsRecord] = useState<Sahayata | null>(
    null
  );

  const handleRepaymentsUpdated = (updated: Sahayata) => {
    setRecords(prev => prev.map(r => (r._id === updated._id ? updated : r)));
    setRepaymentsRecord(updated);
    onRecordUpdated?.(updated);
  };

  useEffect(() => {
    fetchRecords();
    getTotal()
      .then(setSansthaTotal)
      .catch(() => console.error('Failed to fetch sanstha total'));
  }, [refreshKey]);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const data = await getSahayataRecords();
      setRecords(data);
    } catch (error) {
      toast.error('सहायता रिकॉर्ड लोड करने में विफल');
      console.error('Error fetching sahayata records:', error);
    } finally {
      setLoading(false);
    }
  };

  const totalGiven = records.reduce((sum, r) => sum + r.amount, 0);
  const totalRepaid = records.reduce(
    (sum, r) => sum + (r.repaidAmount || 0),
    0
  );
  const totalPending = totalGiven - totalRepaid;
  const availableFund = sansthaTotal - totalPending;

  const handleViewProof = (record: Sahayata) => {
    if (!record.proofUrl || !record.proofType) return;
    setViewingProof({
      url: record.proofUrl,
      type: record.proofType,
      name: record.memberName,
    });
  };

  return (
    <div className="mt-8 rounded-xl overflow-hidden shadow-lg bg-white/80 dark:bg-zinc-900/80 border border-emerald-200 dark:border-emerald-800/50">
      {/* Header */}
      <div className="p-4 flex flex-col items-center justify-center bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40">
        <h2 className="flex items-center gap-2 text-center text-2xl font-bold text-emerald-700 dark:text-emerald-300 drop-shadow-sm mb-2">
          <HandHeart className="w-7 h-7 text-emerald-500 dark:text-emerald-400 animate-pulse" />
          सहायता राशि विवरण
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          संस्था द्वारा सदस्यों को दी गई सहायता राशि का विवरण
        </p>
        {loading && (
          <div className="text-center text-emerald-600 font-semibold py-4 animate-pulse">
            रिकॉर्ड लोड हो रहे हैं...
          </div>
        )}
      </div>

      {/* Desktop Table — hidden on small screens */}
      <div className="hidden sm:block">
        <Table className="min-w-full">
          <TableHeader>
            <TableRow className="bg-emerald-50/50 dark:bg-emerald-950/30">
              <TableHead className="text-sm font-semibold whitespace-normal break-words">
                सदस्य
              </TableHead>
              <TableHead className="text-sm font-semibold whitespace-normal break-words">
                राशि (₹)
              </TableHead>
              <TableHead className="text-sm font-semibold whitespace-normal break-words">
                दी गई तिथि
              </TableHead>
              <TableHead className="text-sm font-semibold whitespace-normal break-words">
                वापसी तिथि
              </TableHead>
              <TableHead className="text-sm font-semibold whitespace-normal break-words">
                वापस राशि (₹)
              </TableHead>
              <TableHead className="text-sm font-semibold whitespace-normal break-words">
                स्थिति
              </TableHead>
              <TableHead className="text-sm font-semibold whitespace-normal break-words">
                प्रमाण
              </TableHead>
              <TableHead className="text-sm font-semibold whitespace-normal break-words">
                विवरण
              </TableHead>
              {showActions && (
                <TableHead className="text-sm font-semibold whitespace-normal break-words">
                  कार्रवाई
                </TableHead>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {records.length === 0 && !loading ? (
              <TableRow>
                <TableCell
                  colSpan={showActions ? 9 : 8}
                  className="text-center py-8 text-gray-500 dark:text-gray-400"
                >
                  कोई सहायता रिकॉर्ड नहीं मिला.
                </TableCell>
              </TableRow>
            ) : (
              records.map(record => (
                <TableRow
                  key={record._id}
                  className="hover:bg-emerald-50/50 dark:hover:bg-zinc-800/50 transition-colors"
                >
                  <TableCell className="font-medium whitespace-normal break-words">
                    {record.memberName}
                  </TableCell>
                  <TableCell className="text-emerald-700 dark:text-emerald-300 font-bold whitespace-normal break-words">
                    ₹{record.amount.toLocaleString('en-IN')}
                  </TableCell>
                  <TableCell className="whitespace-normal break-words">
                    {formatDate(record.givenDate)}
                  </TableCell>
                  <TableCell className="whitespace-normal break-words">
                    {formatDate(record.repaymentDate)}
                  </TableCell>
                  <TableCell className="whitespace-normal break-words">
                    <div className="flex flex-col items-start gap-1">
                      <span>
                        ₹{(record.repaidAmount || 0).toLocaleString('en-IN')}
                      </span>
                      {(getRepaymentCount(record) > 0 || showActions) && (
                        <button
                          type="button"
                          onClick={() => setRepaymentsRecord(record)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 hover:underline"
                        >
                          <History className="w-3 h-3" />
                          {getRepaymentCount(record) > 0
                            ? `किश्तें (${getRepaymentCount(record)})`
                            : '+ किश्त जोड़ें'}
                        </button>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-normal break-words">
                    <span
                      className={`inline-block px-2 py-1 text-xs font-semibold rounded-full border ${statusConfig[record.status].className}`}
                    >
                      {statusConfig[record.status].label}
                    </span>
                  </TableCell>
                  <TableCell className="whitespace-normal break-words">
                    {record.proofUrl && record.proofType ? (
                      <Button
                        onClick={() => handleViewProof(record)}
                        className="px-2.5 py-1 rounded bg-blue-500 hover:bg-blue-600 text-white font-semibold text-xs transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5 mr-1" />
                        देखें
                      </Button>
                    ) : (
                      <span className="text-gray-400 dark:text-gray-500 text-xs">
                        —
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-gray-600 dark:text-gray-300 whitespace-normal break-words max-w-[200px]">
                    {record.description || '—'}
                  </TableCell>
                  {showActions && onEdit && onDelete && (
                    <TableCell className="whitespace-normal break-words">
                      <div className="flex flex-wrap gap-1.5">
                        <Button
                          onClick={() => setRepaymentsRecord(record)}
                          className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors"
                        >
                          <IndianRupee className="w-3.5 h-3.5 mr-1" />
                          किश्तें
                        </Button>
                        <Button
                          onClick={() => onEdit(record)}
                          className="px-3 py-1 rounded bg-yellow-400 hover:bg-yellow-500 text-white font-semibold text-xs transition-colors"
                        >
                          Edit
                        </Button>
                        <Button
                          onClick={() => onDelete(record._id)}
                          className="px-3 py-1 rounded bg-red-500 hover:bg-red-600 text-white font-semibold text-xs transition-colors"
                        >
                          Delete
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Mobile Accordion — shown only on small screens */}
      <div className="block sm:hidden px-3 pb-3">
        {records.length === 0 && !loading ? (
          <p className="text-center py-8 text-gray-500 dark:text-gray-400">
            कोई सहायता रिकॉर्ड नहीं मिला.
          </p>
        ) : (
          <Accordion type="single" collapsible className="w-full">
            {records.map((record, index) => (
              <AccordionItem key={record._id} value={record._id}>
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex items-center justify-between w-full pr-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm">
                        {index + 1}. {record.memberName}
                      </span>
                      <span
                        className={`inline-block px-1.5 py-0.5 text-[10px] font-semibold rounded-full border ${statusConfig[record.status].className}`}
                      >
                        {record.status === 'pending'
                          ? 'लंबित'
                          : record.status === 'partial'
                            ? 'आंशिक'
                            : 'चुकता'}
                      </span>
                    </div>
                    <span className="text-emerald-700 dark:text-emerald-300 font-bold text-sm">
                      ₹{record.amount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="grid grid-cols-2 gap-2 text-sm px-1 py-2">
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 text-xs">
                        दी गई तिथि
                      </span>
                      <p className="font-medium">
                        {formatDate(record.givenDate)}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 text-xs">
                        वापसी तिथि
                      </span>
                      <p className="font-medium">
                        {formatDate(record.repaymentDate)}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 text-xs">
                        वापस राशि
                      </span>
                      <p className="font-medium">
                        ₹{(record.repaidAmount || 0).toLocaleString('en-IN')}
                      </p>
                      {record.amount > (record.repaidAmount || 0) && (
                        <p className="text-[11px] text-amber-600 dark:text-amber-400">
                          शेष: ₹
                          {(
                            record.amount - (record.repaidAmount || 0)
                          ).toLocaleString('en-IN')}
                        </p>
                      )}
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 text-xs">
                        अपडेट द्वारा
                      </span>
                      <p className="font-medium italic text-gray-600 dark:text-gray-300">
                        {record.updatedBy}
                      </p>
                    </div>
                    {record.description && (
                      <div className="col-span-2">
                        <span className="text-gray-500 dark:text-gray-400 text-xs">
                          विवरण
                        </span>
                        <p className="font-medium">{record.description}</p>
                      </div>
                    )}
                    {/* Proof View Button */}
                    {record.proofUrl && record.proofType && (
                      <div className="col-span-2 mt-1">
                        <Button
                          onClick={() => handleViewProof(record)}
                          className="w-full px-3 py-2 rounded bg-blue-500 hover:bg-blue-600 text-white font-semibold text-sm transition-colors"
                        >
                          {record.proofType === 'pdf' ? (
                            <FileText className="w-4 h-4 mr-2" />
                          ) : (
                            <ImageIcon className="w-4 h-4 mr-2" />
                          )}
                          📄 प्रमाण देखें
                        </Button>
                      </div>
                    )}
                    {/* Repayments History / Add Installment Button */}
                    {(showActions || getRepaymentCount(record) > 0) && (
                      <div className="col-span-2 mt-1">
                        <Button
                          type="button"
                          onClick={() => setRepaymentsRecord(record)}
                          className="w-full px-3 py-2 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition-colors"
                        >
                          <History className="w-4 h-4 mr-2" />
                          {showActions
                            ? record.status === 'repaid'
                              ? `भुगतान इतिहास देखें (${getRepaymentCount(record)})`
                              : `किश्त जोड़ें / इतिहास (${getRepaymentCount(record)})`
                            : `भुगतान विवरण देखें (${getRepaymentCount(record)})`}
                        </Button>
                      </div>
                    )}
                    {showActions && onEdit && onDelete && (
                      <div className="col-span-2 flex gap-2 mt-2">
                        <Button
                          onClick={() => onEdit(record)}
                          className="flex-1 px-3 py-1 rounded bg-yellow-400 hover:bg-yellow-500 text-white font-semibold transition-colors"
                        >
                          Edit
                        </Button>
                        <Button
                          onClick={() => onDelete(record._id)}
                          className="flex-1 px-3 py-1 rounded bg-red-500 hover:bg-red-600 text-white font-semibold transition-colors"
                        >
                          Delete
                        </Button>
                      </div>
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </div>

      {/* Summary */}
      {records.length > 0 && (
        <div className="p-4 bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40 border-t border-emerald-200 dark:border-emerald-800/50">
          <div className="flex flex-wrap gap-3 justify-center sm:justify-end">
            <span className="inline-block bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 px-4 py-2 rounded-lg text-sm font-bold shadow">
              कुल दी गई: ₹{totalGiven.toLocaleString('en-IN')}
            </span>
            <span className="inline-block bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 px-4 py-2 rounded-lg text-sm font-bold shadow">
              कुल वापस: ₹{totalRepaid.toLocaleString('en-IN')}
            </span>
            <span className="inline-block bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 px-4 py-2 rounded-lg text-sm font-bold shadow">
              शेष बकाया: ₹{totalPending.toLocaleString('en-IN')}
            </span>
            <span className="inline-block bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-4 py-2 rounded-lg text-sm font-bold shadow">
              💰 संस्था में उपलब्ध: ₹{availableFund.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      )}

      {/* Proof Viewer Modal */}
      {viewingProof && (
        <ProofViewerModal
          proofUrl={viewingProof.url}
          proofType={viewingProof.type}
          memberName={viewingProof.name}
          onClose={() => setViewingProof(null)}
        />
      )}

      {/* Repayments History & Partial Repayment Dialog */}
      <SahayataRepaymentsDialog
        record={repaymentsRecord}
        open={Boolean(repaymentsRecord)}
        onOpenChange={open => {
          if (!open) setRepaymentsRecord(null);
        }}
        canManage={showActions}
        onRecordUpdated={handleRepaymentsUpdated}
      />
    </div>
  );
}

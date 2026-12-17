import React, { useState } from 'react';
import { Download, FileSpreadsheet, FileText, ChevronDown } from 'lucide-react';

interface ExportButtonProps {
  filename?: string;
  dataTitle?: string;
  getCsvContent?: () => string;
  onExport?: (type: 'excel' | 'pdf') => void;
}

export const ExportButton: React.FC<ExportButtonProps> = ({
  filename = 'data-irga-indoprima',
  dataTitle = 'Laporan iRGA Indoprima',
  getCsvContent,
  onExport,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [exporting, setExporting] = useState<string | null>(null);

  const handleExport = (type: 'excel' | 'pdf') => {
    setExporting(type);
    if (onExport) {
      onExport(type);
    }

    setTimeout(() => {
      const element = document.createElement('a');
      const customCsv = type === 'excel' && getCsvContent ? getCsvContent() : null;
      const textContent =
        customCsv ??
        `${dataTitle}\nPT INDOPRIMA GEMILANG - iRGA Management\nTanggal Unduh: ${new Date().toLocaleString('id-ID')}\nFormat: ${type.toUpperCase()}\nStatus: Terverifikasi oleh Sistem`;
      const file = new Blob([textContent], {
        type: type === 'excel' ? 'text/csv;charset=utf-8;' : 'text/plain;charset=utf-8;',
      });
      element.href = URL.createObjectURL(file);
      element.download = `${filename}-${new Date().toISOString().slice(0, 10)}.${type === 'excel' ? 'csv' : 'txt'}`;
      document.body.appendChild(element);
      element.click();
      document.body.removeChild(element);
      URL.revokeObjectURL(element.href);

      setExporting(null);
      setIsOpen(false);
    }, 300);
  };

  return (
    <div className="relative inline-block text-left">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#013684]/30 text-[#013684] bg-white hover:bg-[#E6EEFB] transition-colors shadow-2xs"
      >
        <Download className="w-3.5 h-3.5" />
        <span>Ekspor</span>
        <ChevronDown className="w-3 h-3 text-[#5B6B85]" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1 w-44 rounded-xl bg-white shadow-lg border border-[#E3E8F0] py-1 z-30">
          <button
            onClick={() => handleExport('excel')}
            disabled={exporting !== null}
            className="w-full text-left px-3.5 py-2 text-xs text-[#0F1B33] hover:bg-[#F4F6FA] flex items-center gap-2.5 transition-colors font-medium"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>{exporting === 'excel' ? 'Mengunduh...' : 'Format Excel (.CSV)'}</span>
          </button>
          <button
            onClick={() => handleExport('pdf')}
            disabled={exporting !== null}
            className="w-full text-left px-3.5 py-2 text-xs text-[#0F1B33] hover:bg-[#F4F6FA] flex items-center gap-2.5 transition-colors font-medium"
          >
            <FileText className="w-4 h-4 text-red-600" />
            <span>{exporting === 'pdf' ? 'Membuat...' : 'Format Dokumen PDF'}</span>
          </button>
        </div>
      )}
    </div>
  );
};

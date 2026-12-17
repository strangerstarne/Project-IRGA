import React, { useState } from 'react';
import { X, AlertTriangle, Car } from 'lucide-react';
import { DefectTicket, Vehicle, DefectPriority } from '../../types';

interface CreateDefectModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicles: Vehicle[];
  onSubmit: (ticket: Omit<DefectTicket, 'id' | 'ticketNumber' | 'reportedAt' | 'status'>) => void;
}

export const CreateDefectModal: React.FC<CreateDefectModalProps> = ({
  isOpen,
  onClose,
  vehicles,
  onSubmit,
}) => {
  if (!isOpen) return null;

  const [vehicleId, setVehicleId] = useState(vehicles[0]?.id || '');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<DefectPriority>('sedang');
  const [category, setCategory] = useState<'Mesin' | 'Rem & Ban' | 'Kelistrikan / AC' | 'Bodi & Interior' | 'Dokumen'>('Rem & Ban');
  const [estimatedCost, setEstimatedCost] = useState<number>(500000);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const veh = vehicles.find((v) => v.id === vehicleId);
    if (!veh) return;

    onSubmit({
      vehicleId,
      nopol: veh.nopol,
      vehicleModel: veh.model,
      reportedBy: 'Eko Prasetyo (Staf GA)',
      reporterRole: 'Fleet Dispatcher',
      title,
      description,
      priority,
      category,
      estimatedCost,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-[#E3E8F0] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 bg-[#0A2457] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-400" />
            <div>
              <h2 className="text-base font-bold text-white">Buat Defect Ticket Armada</h2>
              <p className="text-xs text-[#A6C4F4]">Laporkan temuan masalah fisik atau mekanis kendaraan</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-white/70 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#0F1B33] mb-1">Pilih Kendaraan</label>
            <select
              value={vehicleId}
              onChange={(e) => setVehicleId(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none bg-white font-medium"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.nopol} - {v.model} ({v.poolLocation})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#0F1B33] mb-1">Kategori Masalah</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as any)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none bg-white"
              >
                <option value="Rem & Ban">Rem &amp; Ban</option>
                <option value="Mesin">Mesin &amp; Transmisi</option>
                <option value="Kelistrikan / AC">Kelistrikan &amp; AC</option>
                <option value="Bodi & Interior">Bodi &amp; Interior</option>
                <option value="Dokumen">Dokumen &amp; Uji KIR</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#0F1B33] mb-1">Tingkat Urgensi</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as DefectPriority)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none bg-white font-medium"
              >
                <option value="kritis">Kritis (Kendaraan Stop / Bahaya)</option>
                <option value="sedang">Sedang (Perlu Perbaikan Segera)</option>
                <option value="rendah">Rendah (Dapat Ditunda Saat Servis Rutin)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F1B33] mb-1">Judul Temuan Masalah</label>
            <input
              type="text"
              required
              placeholder="Contoh: Kipas radiator berisik & AC tidak dingin"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F1B33] mb-1">Deskripsi Detail &amp; Gejala</label>
            <textarea
              required
              rows={3}
              placeholder="Jelaskan kondisi saat terjadi, suara abnormal, atau kode indikator speedometer..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0F1B33] mb-1">Perkiraan Biaya Perbaikan (Rp)</label>
            <input
              type="number"
              step={50000}
              value={estimatedCost}
              onChange={(e) => setEstimatedCost(parseInt(e.target.value) || 0)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-[#E3E8F0] focus:ring-2 focus:ring-[#013684]/20 focus:border-[#013684] outline-none"
            />
          </div>

          <div className="pt-3 border-t border-[#E3E8F0] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#5B6B85] hover:text-[#0F1B33]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-[#EE020E] text-white hover:bg-[#D0020C] text-xs font-bold transition-all shadow-sm"
            >
              Laporkan Tiket
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

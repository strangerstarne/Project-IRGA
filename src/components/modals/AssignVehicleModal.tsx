import React, { useState } from 'react';
import { X, Sparkles, Car, User, CheckCircle2, AlertCircle } from 'lucide-react';
import { OrderItem, Vehicle, Driver } from '../../types';

interface AssignVehicleModalProps {
  order: OrderItem | null;
  vehicles: Vehicle[];
  drivers: Driver[];
  isOpen: boolean;
  onClose: () => void;
  onAssign: (orderId: string, vehicleId: string, driverId: string) => void;
}

export const AssignVehicleModal: React.FC<AssignVehicleModalProps> = ({
  order,
  vehicles,
  drivers,
  isOpen,
  onClose,
  onAssign,
}) => {
  if (!isOpen || !order) return null;

  // Filter available vehicles & drivers
  const availableVehicles = vehicles.filter(
    (v) => v.status === 'tersedia' || v.id === order.assignedVehicleId
  );
  const availableDrivers = drivers.filter(
    (d) => d.status === 'tersedia' || d.id === order.assignedDriverId
  );

  const [selectedVehicleId, setSelectedVehicleId] = useState<string>(
    order.assignedVehicleId || (availableVehicles[0]?.id || '')
  );
  const [selectedDriverId, setSelectedDriverId] = useState<string>(
    order.assignedDriverId || (availableDrivers[0]?.id || '')
  );

  const handleSmartRecommendation = () => {
    // Recommend vehicle matching category and passenger count
    const bestVehicle = availableVehicles.find(
      (v) => v.capacity >= order.passengerCount && v.category === order.vehicleCategoryRequested
    ) || availableVehicles[0];

    // Recommend highest rated available driver
    const bestDriver = [...availableDrivers].sort((a, b) => b.rating - a.rating)[0];

    if (bestVehicle) setSelectedVehicleId(bestVehicle.id);
    if (bestDriver) setSelectedDriverId(bestDriver.id);
  };

  const handleConfirm = () => {
    if (!selectedVehicleId || !selectedDriverId) {
      alert('Pilih armada dan driver terlebih dahulu');
      return;
    }
    onAssign(order.id, selectedVehicleId, selectedDriverId);
    onClose();
  };

  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId);
  const selectedDriver = drivers.find((d) => d.id === selectedDriverId);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl border border-[#E3E8F0] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-[#013684] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <div>
              <h2 className="text-base font-bold text-white">Smart Assignment Armada &amp; Driver</h2>
              <p className="text-xs text-[#A6C4F4]">{order.orderNumber} · {order.applicantName} ({order.department})</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Order Snapshot */}
          <div className="p-3.5 bg-[#F4F6FA] rounded-xl border border-[#E3E8F0] text-xs space-y-1">
            <div className="flex justify-between font-semibold text-[#0F1B33]">
              <span>Tujuan: {order.destination}</span>
              <span className="text-[#013684]">{order.passengerCount} Penumpang</span>
            </div>
            <div className="text-[#5B6B85] flex justify-between">
              <span>Waktu: {order.departureTime}</span>
              <span>Kategori diminta: {order.vehicleCategoryRequested}</span>
            </div>
          </div>

          {/* Smart Recommendation button */}
          <button
            type="button"
            onClick={handleSmartRecommendation}
            className="w-full py-2 px-3 bg-[#E6EEFB] hover:bg-[#d5e4fb] text-[#013684] border border-[#013684]/30 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <Sparkles className="w-4 h-4 text-[#EE020E]" />
            Gunakan Rekomendasi Pintar Otomatis (Best Match)
          </button>

          {/* Vehicle Selector */}
          <div>
            <label className="block text-xs font-bold text-[#0F1B33] mb-1.5 flex items-center gap-1.5">
              <Car className="w-4 h-4 text-[#013684]" />
              Pilih Kendaraan Operasional ({availableVehicles.length} Tersedia)
            </label>
            <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto pr-1">
              {availableVehicles.map((v) => (
                <div
                  key={v.id}
                  onClick={() => setSelectedVehicleId(v.id)}
                  className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between ${
                    selectedVehicleId === v.id
                      ? 'bg-[#E6EEFB] border-[#013684] shadow-xs'
                      : 'border-[#E3E8F0] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg bg-white border border-[#E3E8F0] flex items-center justify-center font-bold text-[10px] text-[#013684]">
                      {v.capacity}P
                    </div>
                    <div>
                      <span className="font-bold text-[#0F1B33] block">{v.nopol} · {v.model}</span>
                      <span className="text-[11px] text-[#5B6B85]">{v.poolLocation} · BBM {v.fuelPercent}%</span>
                    </div>
                  </div>
                  {selectedVehicleId === v.id && (
                    <CheckCircle2 className="w-4 h-4 text-[#013684]" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Driver Selector */}
          <div>
            <label className="block text-xs font-bold text-[#0F1B33] mb-1.5 flex items-center gap-1.5">
              <User className="w-4 h-4 text-[#013684]" />
              Pilih Pengemudi ({availableDrivers.length} Siap)
            </label>
            <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto pr-1">
              {availableDrivers.map((d) => (
                <div
                  key={d.id}
                  onClick={() => setSelectedDriverId(d.id)}
                  className={`p-2.5 rounded-xl border text-xs cursor-pointer transition-all flex items-center justify-between ${
                    selectedDriverId === d.id
                      ? 'bg-[#E6EEFB] border-[#013684] shadow-xs'
                      : 'border-[#E3E8F0] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src={d.avatar}
                      alt={d.name}
                      className="w-7 h-7 rounded-full object-cover border border-[#E3E8F0]"
                    />
                    <div>
                      <span className="font-bold text-[#0F1B33] block">{d.name}</span>
                      <span className="text-[11px] text-[#5B6B85]">{d.licenseType} · ★ {d.rating} · {d.basePool}</span>
                    </div>
                  </div>
                  {selectedDriverId === d.id && (
                    <CheckCircle2 className="w-4 h-4 text-[#013684]" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Selected Summary */}
          {selectedVehicle && selectedDriver && (
            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
              <div>
                <span className="font-bold block">Siap Ditugaskan:</span>
                <span>{selectedVehicle.nopol} ({selectedVehicle.model}) ⟷ {selectedDriver.name}</span>
              </div>
              <span className="text-[10px] bg-emerald-600 text-white px-2 py-0.5 rounded-md font-bold">Valid</span>
            </div>
          )}

          {/* Footer */}
          <div className="pt-3 border-t border-[#E3E8F0] flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-[#5B6B85] hover:text-[#0F1B33]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="px-5 py-2.5 rounded-xl bg-[#013684] text-white hover:bg-[#0A2457] text-xs font-bold transition-all shadow-sm flex items-center gap-2"
            >
              <span>Konfirmasi &amp; Terbitkan SPJ</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

import React from 'react';

interface StatusBadgeProps {
  status: string;
  label?: string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label, size = 'sm' }) => {
  const getBadgeStyle = (s: string) => {
    switch (s) {
      // Request Statuses
      case 'Draft':
      case 'Closed':
      case 'Cancelled':
        return 'bg-slate-100 text-slate-600 border-slate-200';
      case 'Submitted':
      case 'Approved':
      case 'Issued':
      case 'Assigned':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'In Progress':
      case 'On Trip':
      case 'Partially Received':
      case 'mendekati':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Completed':
      case 'Available':
      case 'Active':
      case 'Good':
      case 'Verified':
      case 'aman':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Rejected':
      case 'Overdue':
      case 'SOS':
      case 'Broken':
      case 'Out of Stock':
      case 'lewat':
        return 'bg-red-50 text-red-700 border-red-200';
      case 'Maintenance':
      case 'Low Stock':
      case 'Pending':
      case 'Needs Review':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      // Priority
      case 'Low':
        return 'bg-slate-100 text-slate-600 border-slate-200';
      case 'Normal':
      case 'Medium':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'High':
        return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'Urgent':
      case 'Critical':
        return 'bg-red-50 text-red-700 border-red-200 font-semibold';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs';

  return (
    <span className={`inline-flex items-center rounded-full border font-medium ${sizeClass} ${getBadgeStyle(status)}`}>
      {label || status}
    </span>
  );
};

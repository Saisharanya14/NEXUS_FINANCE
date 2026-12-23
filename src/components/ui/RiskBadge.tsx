import React from 'react';
import { ShieldAlert, ShieldCheck, Activity } from 'lucide-react';

interface RiskBadgeProps {
  isFraud: number;
  zScore?: number;
  threshold?: number;
  showOutlier?: boolean;
}

export const RiskBadge: React.FC<RiskBadgeProps> = ({
  isFraud,
  zScore = 0,
  threshold = 3.0,
  showOutlier = true,
}) => {
  if (isFraud === 1) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-md border border-[#F05252]/30 bg-[#F05252]/12 px-2 py-0.5 text-[11px] font-medium text-[#F87171]"
        title="Confirmed ground-truth label in uploaded dataset (is_fraud = 1)"
      >
        <ShieldAlert className="h-3 w-3" />
        Labelled Fraud
      </span>
    );
  }

  if (showOutlier && zScore >= threshold) {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-md border border-[#FFB84D]/35 bg-[#FFB84D]/10 px-2 py-0.5 text-[11px] font-medium text-[#FFB84D]"
        title={`Labelled Legitimate in dataset, but amount z-score (${zScore.toFixed(1)}) exceeds exploratory threshold (${threshold.toFixed(1)})`}
      >
        <Activity className="h-3 w-3" />
        Outlier (z={zScore.toFixed(1)})
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-[#20D6A2]/25 bg-[#20D6A2]/10 px-2 py-0.5 text-[11px] font-medium text-[#20D6A2]">
      <ShieldCheck className="h-3 w-3" />
      Legitimate
    </span>
  );
};

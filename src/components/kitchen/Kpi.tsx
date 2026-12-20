import { Card } from "@/components/ui";

export function Kpi({ label, value, sub, icon }: { label: string; value: string | number; sub?: React.ReactNode; icon?: React.ReactNode }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-2 text-sm font-medium text-muted">{label}{icon}</div>
      <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums md:text-[28px]">{value}</p>
      {sub && <div className="mt-1 text-xs text-muted">{sub}</div>}
    </Card>
  );
}

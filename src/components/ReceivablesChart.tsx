import { useEffect, useState } from 'react'
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts'
import { billing } from '@/lib/api'

type Point = { date: string; open: number; paid: number }

export default function ReceivablesChart({ days = 7 }: { days?: number }) {
  const [data, setData] = useState<Point[]>([])

  useEffect(() => {
    billing.getSummary(days)
      .then(d => setData(d.data || []))
      .catch(() => setData([]))
  }, [days])

  return (
    <div className="h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
          <XAxis dataKey="date" className="text-xs" stroke="hsl(var(--muted-foreground))" />
          <YAxis className="text-xs" stroke="hsl(var(--muted-foreground))" />
          <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '6px', color: 'hsl(var(--card-foreground))' }} />
          <Legend />
          <Area type="monotone" dataKey="open" name="Em aberto" stroke="hsl(var(--warning))" fill="hsl(var(--warning)/0.3)" />
          <Area type="monotone" dataKey="paid" name="Pagos" stroke="hsl(var(--success))" fill="hsl(var(--success)/0.3)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}




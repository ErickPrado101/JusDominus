import { useEffect, useState } from 'react'
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'
import { dashboard as dashboardApi } from '@/lib/api'

interface DashboardChartProps {
  periodo: 'semana' | 'mes'
}

export default function DashboardChart({ periodo }: DashboardChartProps) {
  const [dados, setDados] = useState<Array<{ data: string; leads: number; convertidos: number }>>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true)
        const res = await dashboardApi.chartData(periodo)
        const norm = (res as any[]).map((r) => ({
          data: r.data,
          leads: Number(r.leads) || 0,
          convertidos: Number(r.convertidos) || 0,
        }))
        setDados(norm)
      } catch {
        setDados([])
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [periodo])

  return (
    <div className="h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={dados} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
          <XAxis 
            dataKey="data" 
            className="text-xs"
            stroke="hsl(var(--muted-foreground))"
          />
          <YAxis 
            className="text-xs"
            stroke="hsl(var(--muted-foreground))"
          />
          <Tooltip 
            contentStyle={{
              backgroundColor: 'hsl(var(--card))',
              border: '1px solid hsl(var(--border))',
              borderRadius: '6px',
              color: 'hsl(var(--card-foreground))'
            }}
          />
          <Bar 
            dataKey="leads" 
            fill="hsl(var(--info))" 
            name="Leads"
            radius={[2, 2, 0, 0]}
          />
          <Bar 
            dataKey="convertidos" 
            fill="hsl(var(--success))" 
            name="Convertidos"
            radius={[2, 2, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
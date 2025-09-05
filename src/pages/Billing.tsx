import { useEffect, useMemo, useState, useCallback } from 'react'
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Plus, RefreshCw } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { billing } from '@/lib/api'
import { toast } from 'sonner'

type Invoice = {
  id: string
  customer: string
  amount: number
  description: string
  status: 'open' | 'paid'
  created_at: string
}

export default function Billing() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(false)
  const [customer, setCustomer] = useState('')
  const [amount, setAmount] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState<'all' | 'open' | 'paid'>('all')
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(10)
  const [totalPages, setTotalPages] = useState(1)

  const fetchInvoices = useCallback(async () => {
    setLoading(true)
    try {
      const data = await billing.list({
        page,
        limit,
        status,
        search: search || undefined,
        from: from || undefined,
        to: to || undefined,
      })
      setInvoices(data.invoices || [])
      setTotalPages(data.pagination?.total_pages || 1)
    } catch (error) {
      console.error('Erro ao carregar faturas:', error)
      toast.error('Erro ao carregar faturas')
    } finally {
      setLoading(false)
    }
  }, [page, limit, status, search, from, to])

  const createInvoice = async () => {
    if (!customer || !amount) {
      toast.error('Preencha todos os campos obrigatórios')
      return
    }
    setLoading(true)
    try {
      await billing.create({ customer, amount: Number(amount), description })
      toast.success('Fatura criada com sucesso!')
      setCustomer('')
      setAmount('')
      setDescription('')
      await fetchInvoices()
    } catch (error) {
      console.error('Erro ao criar fatura:', error)
      toast.error('Erro ao criar fatura')
    } finally {
      setLoading(false)
    }
  }

  const payInvoice = async (id: string) => {
    setLoading(true)
    try {
      await billing.pay(id)
      toast.success('Fatura marcada como paga!')
      await fetchInvoices()
    } catch (error) {
      console.error('Erro ao pagar fatura:', error)
      toast.error('Erro ao pagar fatura')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchInvoices()
  }, [fetchInvoices])

  const totalOpen = useMemo(() => invoices.filter(i => i.status === 'open').reduce((a, b) => a + b.amount, 0), [invoices])
  const totalPaid = useMemo(() => invoices.filter(i => i.status === 'paid').reduce((a, b) => a + b.amount, 0), [invoices])

  const exportCSV = () => {
    const header = ['id', 'customer', 'amount', 'description', 'status', 'created_at']
    const rows = invoices.map(i => [i.id, i.customer, String(i.amount), i.description, i.status, i.created_at])
    const csv = [header, ...rows].map(r => r.map(field => {
      const text = field ?? ''
      const needsQuote = /[",\n]/.test(String(text))
      const escaped = String(text).replace(/"/g, '""')
      return needsQuote ? `"${escaped}"` : escaped
    }).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'faturas.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportPDF = () => {
    const params = new URLSearchParams({ status })
    if (search) params.set('search', search)
    if (from) params.set('from', from)
    if (to) params.set('to', to)
    const url = `${import.meta.env.VITE_API_URL || 'http://localhost:3001/api'}/billing/invoices.pdf?${params.toString()}`
    window.open(url, '_blank')
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Cobrança</h1>
          <p className="text-muted-foreground mt-1">Gerencie faturas e pagamentos</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchInvoices} disabled={loading}>
            <RefreshCw className="h-4 w-4 mr-2" /> Atualizar
          </Button>
          <Button variant="default" onClick={exportCSV} disabled={invoices.length === 0}>Exportar CSV</Button>
          <Button variant="outline" onClick={exportPDF}>Exportar PDF</Button>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-6 grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="text-sm">Status</label>
            <Select value={status} onValueChange={(v: 'all' | 'open' | 'paid') => { setStatus(v); setPage(1) }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="open">Em aberto</SelectItem>
                <SelectItem value="paid">Pagas</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm">Busca</label>
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cliente ou descrição" />
          </div>
          <div>
            <label className="text-sm">De</label>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </div>
          <div>
            <label className="text-sm">Até</label>
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <div className="md:col-span-4 flex flex-wrap gap-2 justify-end">
            <Select value={String(limit)} onValueChange={(v) => { setLimit(Number(v)); setPage(1) }}>
              <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="5">5</SelectItem>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="default" onClick={() => { setPage(1); fetchInvoices() }} disabled={loading}>Aplicar</Button>
            <Button variant="outline" onClick={() => { setStatus('all'); setSearch(''); setFrom(''); setTo(''); setPage(1); }} disabled={loading}>Limpar</Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Faturas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cliente</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {invoices.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell className="font-medium">{inv.customer}</TableCell>
                      <TableCell className="text-right">R$ {inv.amount.toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge variant={inv.status === 'paid' ? 'default' : 'secondary'}>
                          {inv.status === 'paid' ? 'Pago' : 'Em aberto'}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(inv.created_at).toLocaleDateString()}</TableCell>
                      <TableCell className="text-right">
                        {inv.status === 'open' && (
                          <Button size="sm" onClick={() => payInvoice(inv.id)} disabled={loading}>
                            Marcar como pago
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {invoices.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-muted-foreground">
                        Nenhuma fatura encontrada
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Nova Fatura</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm">Cliente</label>
              <Input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Nome do cliente" />
            </div>
            <div className="space-y-2">
              <label className="text-sm">Valor (R$)</label>
              <Input value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0,00" type="number" min="0" step="0.01" />
            </div>
            <div className="space-y-2">
              <label className="text-sm">Descrição</label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Opcional" />
            </div>
            <Separator />
            <Button onClick={createInvoice} disabled={loading || !customer || !amount} className="w-full">
              <Plus className="h-4 w-4 mr-2" /> Criar fatura
            </Button>
            <div className="text-sm text-muted-foreground">
              Total em aberto: R$ {totalOpen.toFixed(2)} | Pago: R$ {totalPaid.toFixed(2)}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Paginação */}
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm text-muted-foreground">Página {page} de {totalPages}</div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Anterior</Button>
          {Array.from({ length: totalPages }).map((_, idx) => {
            const n = idx + 1
            const isActive = n === page
            return (
              <Button key={n} variant={isActive ? 'default' : 'outline'} size="sm" onClick={() => setPage(n)}>
                {n}
              </Button>
            )
          })}
          <Button variant="outline" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Próxima</Button>
        </div>
      </div>
    </div>
  )
}



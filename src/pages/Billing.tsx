import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { billing as billingApi } from "@/lib/api";
import { toast } from "@/components/ui/sonner";

type Invoice = { id: number; customer: string; amount: number; description?: string; status: 'open' | 'paid'; created_at?: string; paid_at?: string };

export default function Billing() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [customer, setCustomer] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const res = await billingApi.list();
      setInvoices(res.invoices || []);
    } catch {
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const create = async () => {
    try {
      if (!customer || !amount) return toast.error('Preencha cliente e valor');
      const value = parseFloat(amount.replace(',', '.'));
      if (isNaN(value) || value <= 0) return toast.error('Valor inválido');
      await billingApi.create({ customer, amount: value, description });
      setCustomer(""); setAmount(""); setDescription("");
      await load();
      toast.success('Fatura criada');
    } catch {
      toast.error('Falha ao criar fatura');
    }
  };

  const pay = async (id: number) => {
    try {
      await billingApi.pay(String(id));
      await load();
      toast.success('Fatura paga');
    } catch {
      toast.error('Falha ao pagar fatura');
    }
  };

  const removeInvoice = async (id: number) => {
    try {
      if (!confirm('Excluir esta fatura?')) return;
      await billingApi.delete(String(id));
      await load();
      toast.success('Fatura excluída');
    } catch {
      toast.error('Falha ao excluir fatura');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Cobrança</h1>
        <p className="text-muted-foreground mt-1">Gerencie faturas e pagamentos</p>
      </div>

      <Card className="bg-gradient-card shadow-card">
        <CardHeader>
          <CardTitle>Nova Fatura</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <Input placeholder="Cliente" value={customer} onChange={e => setCustomer(e.target.value)} />
            <Input placeholder="Valor (ex: 199.90)" value={amount} onChange={e => setAmount(e.target.value)} />
            <Input placeholder="Descrição (opcional)" value={description} onChange={e => setDescription(e.target.value)} />
            <Button onClick={create} disabled={loading} className="bg-gradient-primary">Criar</Button>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-gradient-card shadow-card">
        <CardHeader>
          <CardTitle>Faturas</CardTitle>
        </CardHeader>
        <CardContent>
          {invoices.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma fatura.</p>
          ) : (
            <div className="space-y-2">
              {invoices.map(inv => (
                <div key={inv.id} className="flex items-center justify-between p-3 bg-accent rounded">
                  <div className="space-y-1">
                    <p className="text-sm text-foreground">{inv.customer} — R$ {inv.amount.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">{inv.description || 'Sem descrição'} • {inv.status === 'paid' ? 'Paga' : 'Em aberto'}</p>
                  </div>
                  <div className="flex gap-2">
                    {inv.status === 'open' && (
                      <Button size="sm" onClick={() => pay(inv.id)}>Pagar</Button>
                    )}
                    <Button variant="outline" size="sm" onClick={() => removeInvoice(inv.id)}>Excluir</Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}



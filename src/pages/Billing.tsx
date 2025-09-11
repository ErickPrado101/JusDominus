import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, 
  Minus, 
  DollarSign, 
  TrendingUp, 
  TrendingDown,
  Calendar,
  FileText,
  CreditCard,
  Banknote
} from "lucide-react";
import { billing as billingApi } from "@/lib/api";
import { toast } from "@/components/ui/sonner";

type Invoice = { 
  id: number; 
  customer: string; 
  amount: number; 
  description?: string; 
  status: 'open' | 'paid'; 
  created_at?: string; 
  paid_at?: string;
  category?: string;
};

type Transaction = {
  id: number;
  type: 'income' | 'expense';
  amount: number;
  description: string;
  category: string;
  date: string;
  payment_method: string;
  reference?: string;
};

export default function Billing() {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [customer, setCustomer] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(false);
  
  // Estados para transações
  const [transactionForm, setTransactionForm] = useState({
    type: 'income' as 'income' | 'expense',
    amount: '',
    description: '',
    category: '',
    payment_method: 'dinheiro',
    reference: ''
  });

  const categories = [
    'Consultoria',
    'Audiência',
    'Documentos',
    'Honorários',
    'Despesas',
    'Equipamentos',
    'Marketing',
    'Outros'
  ];

  const paymentMethods = [
    'Dinheiro',
    'PIX',
    'Cartão de Crédito',
    'Cartão de Débito',
    'Transferência',
    'Boleto',
    'Cheque'
  ];

  const load = async () => {
    try {
      setLoading(true);
      const res = await billingApi.list();
      setInvoices(res.invoices || []);
      // Simular carregamento de transações (implementar API real)
      setTransactions([
        {
          id: 1,
          type: 'income',
          amount: 1500.00,
          description: 'Honorários consultoria',
          category: 'Consultoria',
          date: '2024-01-15',
          payment_method: 'PIX',
          reference: 'INV-001'
        },
        {
          id: 2,
          type: 'expense',
          amount: 200.00,
          description: 'Material de escritório',
          category: 'Equipamentos',
          date: '2024-01-14',
          payment_method: 'Cartão de Crédito',
          reference: 'EXP-001'
        }
      ]);
    } catch {
      setInvoices([]);
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const createInvoice = async () => {
    try {
      if (!customer || !amount) return toast.error('Preencha cliente e valor');
      const value = parseFloat(amount.replace(',', '.'));
      if (isNaN(value) || value <= 0) return toast.error('Valor inválido');
      await billingApi.create({ customer, amount: value, description, category });
      setCustomer(""); setAmount(""); setDescription(""); setCategory("");
      await load();
      toast.success('Fatura criada');
    } catch {
      toast.error('Falha ao criar fatura');
    }
  };

  const createTransaction = async () => {
    try {
      if (!transactionForm.amount || !transactionForm.description) {
        return toast.error('Preencha valor e descrição');
      }
      const value = parseFloat(transactionForm.amount.replace(',', '.'));
      if (isNaN(value) || value <= 0) return toast.error('Valor inválido');
      
      const newTransaction: Transaction = {
        id: Date.now(),
        type: transactionForm.type,
        amount: value,
        description: transactionForm.description,
        category: transactionForm.category,
        date: new Date().toISOString().split('T')[0],
        payment_method: transactionForm.payment_method,
        reference: transactionForm.reference
      };
      
      setTransactions(prev => [newTransaction, ...prev]);
      setTransactionForm({
        type: 'income',
        amount: '',
        description: '',
        category: '',
        payment_method: 'dinheiro',
        reference: ''
      });
      toast.success('Transação registrada');
    } catch {
      toast.error('Falha ao registrar transação');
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

  const removeTransaction = (id: number) => {
    if (!confirm('Excluir esta transação?')) return;
    setTransactions(prev => prev.filter(t => t.id !== id));
    toast.success('Transação excluída');
  };

  // Calcular totais
  const totalIncome = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);
  
  const totalExpense = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);
  
  const balance = totalIncome - totalExpense;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Cobrança</h1>
        <p className="text-muted-foreground mt-1">Gerencie faturas, pagamentos e fluxo de caixa</p>
      </div>

      {/* Resumo Financeiro */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Receitas</p>
                <p className="text-2xl font-bold text-green-600">R$ {totalIncome.toFixed(2)}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Despesas</p>
                <p className="text-2xl font-bold text-red-600">R$ {totalExpense.toFixed(2)}</p>
              </div>
              <TrendingDown className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Saldo</p>
                <p className={`text-2xl font-bold ${balance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  R$ {balance.toFixed(2)}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-primary" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="faturas" className="space-y-4">
        <TabsList>
          <TabsTrigger value="faturas">Faturas</TabsTrigger>
          <TabsTrigger value="transacoes">Entrada e Saída</TabsTrigger>
        </TabsList>

        <TabsContent value="faturas" className="space-y-4">
          <Card className="bg-gradient-card shadow-card">
            <CardHeader>
              <CardTitle>Nova Fatura</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <Input placeholder="Cliente" value={customer} onChange={e => setCustomer(e.target.value)} />
                <Input placeholder="Valor (ex: 199.90)" value={amount} onChange={e => setAmount(e.target.value)} />
                <Input placeholder="Descrição (opcional)" value={description} onChange={e => setDescription(e.target.value)} />
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button onClick={createInvoice} disabled={loading} className="bg-gradient-primary">Criar</Button>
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
                        <p className="text-xs text-muted-foreground">
                          {inv.description || 'Sem descrição'} • {inv.category || 'Sem categoria'} • 
                          {inv.status === 'paid' ? ' Paga' : ' Em aberto'}
                        </p>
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
        </TabsContent>

        <TabsContent value="transacoes" className="space-y-4">
          <Card className="bg-gradient-card shadow-card">
            <CardHeader>
              <CardTitle>Nova Transação</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-6 gap-3">
                <Select 
                  value={transactionForm.type} 
                  onValueChange={(value: 'income' | 'expense') => 
                    setTransactionForm({...transactionForm, type: value})
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="income">Receita</SelectItem>
                    <SelectItem value="expense">Despesa</SelectItem>
                  </SelectContent>
                </Select>
                
                <Input 
                  placeholder="Valor" 
                  value={transactionForm.amount} 
                  onChange={e => setTransactionForm({...transactionForm, amount: e.target.value})} 
                />
                
                <Input 
                  placeholder="Descrição" 
                  value={transactionForm.description} 
                  onChange={e => setTransactionForm({...transactionForm, description: e.target.value})} 
                />
                
                <Select 
                  value={transactionForm.category} 
                  onValueChange={(value) => setTransactionForm({...transactionForm, category: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map(cat => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Select 
                  value={transactionForm.payment_method} 
                  onValueChange={(value) => setTransactionForm({...transactionForm, payment_method: value})}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {paymentMethods.map(method => (
                      <SelectItem key={method} value={method.toLowerCase()}>{method}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                
                <Button onClick={createTransaction} disabled={loading} className="bg-gradient-primary">
                  {transactionForm.type === 'income' ? <Plus className="h-4 w-4 mr-2" /> : <Minus className="h-4 w-4 mr-2" />}
                  Registrar
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-card shadow-card">
            <CardHeader>
              <CardTitle>Transações</CardTitle>
            </CardHeader>
            <CardContent>
              {transactions.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma transação registrada.</p>
              ) : (
                <div className="space-y-2">
                  {transactions.map(transaction => (
                    <div key={transaction.id} className="flex items-center justify-between p-3 bg-accent rounded">
                      <div className="flex items-center space-x-3">
                        <div className={`p-2 rounded-full ${transaction.type === 'income' ? 'bg-green-100' : 'bg-red-100'}`}>
                          {transaction.type === 'income' ? (
                            <TrendingUp className={`h-4 w-4 ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`} />
                          ) : (
                            <TrendingDown className={`h-4 w-4 ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`} />
                          )}
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm text-foreground">{transaction.description}</p>
                          <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                            <span>{transaction.category}</span>
                            <span>•</span>
                            <span>{transaction.payment_method}</span>
                            <span>•</span>
                            <span>{new Date(transaction.date).toLocaleDateString('pt-BR')}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <p className={`font-medium ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                          {transaction.type === 'income' ? '+' : '-'}R$ {transaction.amount.toFixed(2)}
                        </p>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => removeTransaction(transaction.id)}
                        >
                          Excluir
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}



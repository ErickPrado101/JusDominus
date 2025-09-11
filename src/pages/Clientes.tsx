import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { 
  Plus, 
  Search, 
  History, 
  User, 
  Phone, 
  Mail, 
  MapPin,
  Edit,
  Trash2
} from "lucide-react"
import { clientes } from "@/lib/api"
import { toast } from "sonner"
import { Cliente, ClienteCreateData } from "@/types/api"

export default function Clientes() {
  const [busca, setBusca] = useState("")
  const [clientesList, setClientesList] = useState<Cliente[]>([])
  const [loading, setLoading] = useState(true)
  const [clienteSelecionado, setClienteSelecionado] = useState<Cliente | null>(null)
  const [showHistorico, setShowHistorico] = useState(false)
  const [showNovoCliente, setShowNovoCliente] = useState(false)
  const [showEditarCliente, setShowEditarCliente] = useState(false)
  const [formData, setFormData] = useState<ClienteCreateData>({
    nome: '',
    email: '',
    telefone: '',
    tipo_pessoa: 'fisica',
    endereco: undefined,
    observacoes: ''
  })

  // Carregar clientes
  useEffect(() => {
    loadClientes()
  }, [])

  const loadClientes = async () => {
    try {
      setLoading(true)
      const response = await clientes.list()
      setClientesList(response.data || [])
    } catch {
      toast.error('Erro ao carregar clientes')
    } finally {
      setLoading(false)
    }
  }

  const handleCreateCliente = async () => {
    try {
      await clientes.create(formData)
      toast.success('Cliente criado com sucesso!')
      window.dispatchEvent(new CustomEvent('clientes:updated'))
      setShowNovoCliente(false)
      setFormData({ 
        nome: '', 
        email: '', 
        telefone: '', 
        tipo_pessoa: 'fisica',
        endereco: undefined,
        observacoes: '' 
      })
      loadClientes()
    } catch {
      toast.error('Erro ao criar cliente')
    }
  }

  const handleUpdateCliente = async () => {
    if (!clienteSelecionado) return
    
    try {
      await clientes.update(clienteSelecionado.id, formData)
      toast.success('Cliente atualizado com sucesso!')
      window.dispatchEvent(new CustomEvent('clientes:updated'))
      setShowEditarCliente(false)
      setClienteSelecionado(null)
      setFormData({ 
        nome: '', 
        email: '', 
        telefone: '', 
        tipo_pessoa: 'fisica',
        endereco: undefined,
        observacoes: '' 
      })
      loadClientes()
    } catch {
      toast.error('Erro ao atualizar cliente')
    }
  }

  const handleDeleteCliente = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este cliente?')) return
    
    try {
      await clientes.delete(id)
      toast.success('Cliente excluído com sucesso!')
      loadClientes()
    } catch {
      toast.error('Erro ao excluir cliente')
    }
  }

  const openEditDialog = (cliente: Cliente) => {
    setClienteSelecionado(cliente)
    setFormData({
      nome: cliente.nome,
      email: cliente.email || '',
      telefone: cliente.telefone || '',
      tipo_pessoa: cliente.tipo_pessoa,
      endereco: cliente.endereco,
      observacoes: cliente.observacoes || ''
    })
    setShowEditarCliente(true)
  }

  const clientesFiltrados = clientesList.filter(cliente => {
    const matchBusca = cliente.nome.toLowerCase().includes(busca.toLowerCase()) ||
                      (cliente.email && cliente.email.toLowerCase().includes(busca.toLowerCase()))
    return matchBusca
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Clientes</h1>
          <p className="text-muted-foreground">Gerencie seus clientes e etiquetas</p>
        </div>
        
        <div className="flex gap-2">
          <Dialog open={showNovoCliente} onOpenChange={setShowNovoCliente}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Novo Cliente
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Cadastrar Novo Cliente</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="nome">Nome Completo</Label>
                    <Input 
                      id="nome" 
                      placeholder="Nome do cliente" 
                      value={formData.nome}
                      onChange={(e) => setFormData({...formData, nome: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input 
                      id="email" 
                      type="email" 
                      placeholder="email@exemplo.com" 
                      value={formData.email || ''}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="telefone">Telefone</Label>
                    <Input 
                      id="telefone" 
                      placeholder="(11) 99999-9999" 
                      value={formData.telefone || ''}
                      onChange={(e) => setFormData({...formData, telefone: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="tipo_pessoa">Tipo de Pessoa</Label>
                    <select 
                      id="tipo_pessoa"
                      value={formData.tipo_pessoa}
                      onChange={(e) => setFormData({...formData, tipo_pessoa: e.target.value as 'fisica' | 'juridica'})}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="fisica">Pessoa Física</option>
                      <option value="juridica">Pessoa Jurídica</option>
                    </select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="observacoes">Observações</Label>
                  <Textarea 
                    id="observacoes" 
                    placeholder="Observações sobre o cliente..." 
                    value={formData.observacoes || ''}
                    onChange={(e) => setFormData({...formData, observacoes: e.target.value})}
                  />
                </div>
                <Button className="w-full" onClick={handleCreateCliente}>Cadastrar Cliente</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="p-4">
            <div className="flex gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                  <Input
                    placeholder="Buscar clientes por nome ou email..."
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    className="pl-10"
                  />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Clientes */}
      <div className="grid gap-4">
        {loading ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">Carregando clientes...</p>
          </div>
        ) : clientesFiltrados.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">Nenhum cliente encontrado</p>
          </div>
        ) : (
          clientesFiltrados.map(cliente => (
          <Card key={cliente.id} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                      <User className="h-5 w-5 text-primary-foreground" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{cliente.nome}</h3>
                        <p className="text-sm text-muted-foreground">
                          {cliente.tipo_pessoa === 'fisica' ? 'Pessoa Física' : 'Pessoa Jurídica'} • 
                          Cliente desde {new Date().toLocaleDateString('pt-BR')}
                        </p>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                      {cliente.email && (
                    <div className="flex items-center gap-2 text-sm">
                      <Mail className="h-4 w-4 text-muted-foreground" />
                      <span>{cliente.email}</span>
                    </div>
                      )}
                      {cliente.telefone && (
                    <div className="flex items-center gap-2 text-sm">
                      <Phone className="h-4 w-4 text-muted-foreground" />
                      <span>{cliente.telefone}</span>
                    </div>
                      )}
                      {cliente.endereco && (
                    <div className="flex items-center gap-2 text-sm">
                      <MapPin className="h-4 w-4 text-muted-foreground" />
                          <span className="truncate">
                            {typeof cliente.endereco === 'string' 
                              ? cliente.endereco 
                              : `${cliente.endereco.logradouro || ''} ${cliente.endereco.numero || ''}`.trim()
                            }
                          </span>
                    </div>
                      )}
                  </div>

                  {cliente.observacoes && (
                    <p className="text-sm text-muted-foreground">{cliente.observacoes}</p>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setClienteSelecionado(cliente)
                      setShowHistorico(true)
                    }}
                  >
                    <History className="h-4 w-4 mr-2" />
                    Histórico
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                      onClick={() => openEditDialog(cliente)}
                    >
                      <Edit className="h-4 w-4 mr-2" />
                      Editar
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeleteCliente(cliente.id)}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Excluir
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
          ))
        )}
      </div>

      {/* Modal de Edição do Cliente */}
      <Dialog open={showEditarCliente} onOpenChange={setShowEditarCliente}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editar Cliente</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                <Label htmlFor="edit-nome">Nome Completo</Label>
                <Input 
                  id="edit-nome" 
                  value={formData.nome}
                  onChange={(e) => setFormData({...formData, nome: e.target.value})}
                />
                  </div>
                  <div>
                <Label htmlFor="edit-email">Email</Label>
                <Input 
                  id="edit-email" 
                  type="email"
                  value={formData.email || ''}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="edit-telefone">Telefone</Label>
                <Input 
                  id="edit-telefone" 
                  value={formData.telefone || ''}
                  onChange={(e) => setFormData({...formData, telefone: e.target.value})}
                />
                  </div>
                  <div>
                <Label htmlFor="edit-tipo_pessoa">Tipo de Pessoa</Label>
                <select 
                  id="edit-tipo_pessoa"
                  value={formData.tipo_pessoa}
                  onChange={(e) => setFormData({...formData, tipo_pessoa: e.target.value as 'fisica' | 'juridica'})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="fisica">Pessoa Física</option>
                  <option value="juridica">Pessoa Jurídica</option>
                </select>
                  </div>
                </div>
                <div>
              <Label htmlFor="edit-observacoes">Observações</Label>
              <Textarea 
                id="edit-observacoes" 
                value={formData.observacoes || ''}
                onChange={(e) => setFormData({...formData, observacoes: e.target.value})}
              />
                </div>
            <Button className="w-full" onClick={handleUpdateCliente}>Salvar Alterações</Button>
                </div>
        </DialogContent>
      </Dialog>

      {/* Modal de Histórico */}
      <Dialog open={showHistorico} onOpenChange={() => setShowHistorico(false)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Histórico do Cliente</DialogTitle>
            {clienteSelecionado && (
              <p className="text-muted-foreground">{clienteSelecionado.nome}</p>
            )}
          </DialogHeader>
          <div className="space-y-4 max-h-96 overflow-y-auto">
            <div className="text-center py-8">
              <p className="text-muted-foreground">Nenhum histórico encontrado</p>
              </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
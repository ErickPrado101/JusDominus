import { useEffect, useState, useCallback } from 'react';
import { api } from '../lib/api';
import { toast } from '@/components/ui/sonner'
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '../components/ui/alert-dialog'
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';

type Advogado = {
  id: number;
  name: string;
  email: string;
  oab?: string;
  telefone?: string;
  endereco?: string;
  especialidades?: string;
  escritorio_id?: number | null;
};

export default function Advogados() {
  const [advogados, setAdvogados] = useState<Advogado[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', oab: '', telefone: '', endereco: '', especialidades: '' });
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Advogado | null>(null)
  const [deleting, setDeleting] = useState<Advogado | null>(null)

  const fetchAdvogados = useCallback(async () => {
    try {
      setLoading(true);
      const res = await api.get('/advogados');
      setAdvogados(res.advogados || []);
    } catch {
      // Handle fetch error silently for now
    } finally {
      setLoading(false);
    }
  }, []);

  async function createAdvogado() {
    try {
      setSaving(true);
      const payload = { ...form };
      await api.post('/advogados', payload);
      setOpen(false);
      setForm({ name: '', email: '', oab: '', telefone: '', endereco: '', especialidades: '' });
      fetchAdvogados();
      toast.success('Advogado criado com sucesso')
    } catch {
      // Handle create error silently for now
      toast.error('Falha ao criar advogado')
    } finally {
      setSaving(false);
    }
  }

  async function updateAdvogado() {
    if (!editing) return
    try {
      setSaving(true)
      const payload = { ...form }
      await api.put(`/advogados/${editing.id}`, payload)
      setOpen(false)
      setEditing(null)
      setForm({ name: '', email: '', oab: '', telefone: '', endereco: '', especialidades: '' })
      fetchAdvogados()
      toast.success('Advogado atualizado')
    } finally {
      setSaving(false)
    }
  }

  async function deleteAdvogado() {
    if (!deleting) return
    try {
      console.log(`Tentando excluir advogado com ID: ${deleting.id}`)
      const response = await api.delete(`/advogados/${deleting.id}`)
      console.log('Resposta da exclusão:', response)
      setDeleting(null)
      fetchAdvogados()
      toast.success('Advogado excluído')
    } catch (error) {
      console.error('Erro ao excluir advogado:', error)
      toast.error('Falha ao excluir advogado')
    }
  }

  useEffect(() => {
    fetchAdvogados();
  }, [fetchAdvogados]);

  return (
    <div className="p-4 md:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Advogados</h1>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button>Novo Advogado</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editing ? 'Editar Advogado' : 'Novo Advogado'}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label>Nome</Label>
                <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label>Email</Label>
                <Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label>OAB</Label>
                <Input value={form.oab} onChange={e => setForm({ ...form, oab: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label>Telefone</Label>
                <Input value={form.telefone} onChange={e => setForm({ ...form, telefone: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label>Endereço</Label>
                <Input value={form.endereco} onChange={e => setForm({ ...form, endereco: e.target.value })} />
              </div>
              <div className="grid gap-2">
                <Label>Especialidades</Label>
                <Input value={form.especialidades} onChange={e => setForm({ ...form, especialidades: e.target.value })} />
              </div>
            </div>
            <DialogFooter>
              {editing ? (
                <Button disabled={saving} onClick={updateAdvogado}>{saving ? 'Salvando...' : 'Atualizar'}</Button>
              ) : (
                <Button disabled={saving} onClick={createAdvogado}>{saving ? 'Salvando...' : 'Salvar'}</Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Lista de Advogados</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div>Carregando...</div>
          ) : advogados.length === 0 ? (
            <div>Nenhum advogado cadastrado.</div>
          ) : (
            <div className="grid gap-3">
              {advogados.map((a) => (
                <div key={a.id} className="flex items-center justify-between border rounded-md p-3">
                  <div>
                    <div className="font-medium">{a.name}</div>
                    <div className="text-sm text-muted-foreground">{a.email} • OAB {a.oab}</div>
                    {a.especialidades && (
                      <div className="text-sm text-muted-foreground">Especialidades: {a.especialidades}</div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => { setEditing(a); setForm({ name: a.name, email: a.email, oab: a.oab || '', telefone: a.telefone || '', endereco: a.endereco || '', especialidades: a.especialidades || '' }); setOpen(true) }}>Editar</Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm" onClick={() => setDeleting(a)}>Excluir</Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Excluir advogado?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta ação excluirá permanentemente o advogado e todos os seus dados. Deseja continuar?
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel onClick={() => setDeleting(null)}>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={deleteAdvogado}>Confirmar</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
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

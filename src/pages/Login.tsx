import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/contexts/AuthContext'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from '@/components/ui/sonner'

export default function Login() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [showDemo, setShowDemo] = useState(true)

  const fillDemo = () => {
    setEmail('dominus@gmail.com')
    setPassword('Dominus123')
  }

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await login(email.trim(), password)
      window.location.href = '/'
    } catch {
      toast.error('Falha ao autenticar. Verifique suas credenciais.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[radial-gradient(ellipse_at_top_left,var(--tw-gradient-stops))] from-primary/10 via-accent/30 to-background">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary">JuriPlus</h1>
          <p className="text-sm text-muted-foreground mt-1">Acesse sua conta para continuar</p>
        </div>
        <Card className="shadow-elevated">
          <CardHeader>
            <CardTitle className="text-xl">Entrar</CardTitle>
          </CardHeader>
          <CardContent>
            {showDemo && (
              <div className="mb-4">
                <Alert>
                  <AlertDescription className="flex items-center justify-between gap-2">
                    Usar credenciais de demonstração?
                    <div className="flex gap-2">
                      <Button type="button" size="sm" variant="outline" onClick={fillDemo}>Preencher</Button>
                      <Button type="button" size="sm" variant="ghost" onClick={() => setShowDemo(false)}>Ocultar</Button>
                    </div>
                  </AlertDescription>
                </Alert>
              </div>
            )}
            <form onSubmit={onSubmit} className="space-y-4">
              <div>
                <label className="text-sm">E-mail</label>
                <Input placeholder="seu@email.com" type="email" value={email} onChange={e => setEmail(e.target.value)} required />
              </div>
              <div>
                <label className="text-sm">Senha</label>
                <Input placeholder="••••••••" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Entrando...' : 'Entrar'}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}




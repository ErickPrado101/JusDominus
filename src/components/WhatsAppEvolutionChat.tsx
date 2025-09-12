import { useState, useEffect, useRef } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { 
  MessageCircle, 
  Send, 
  Phone, 
  User, 
  Clock,
  CheckCircle,
  ExternalLink,
  Settings,
  Bot,
  RefreshCw,
  Wifi,
  WifiOff
} from "lucide-react"
import { toast } from "@/components/ui/sonner"
import { whatsapp } from "@/lib/api"

interface Message {
  id: string
  content: string
  sender: 'user' | 'contact' | 'system'
  timestamp: Date
  status?: 'sent' | 'delivered' | 'read'
  isFromWhatsApp?: boolean
}

interface Contact {
  id: string
  name: string
  phone: string
  lastMessage?: string
  lastMessageTime?: Date
  unreadCount: number
  isOnline: boolean
}

interface WhatsAppEvolutionChatProps {
  onMessageSend?: (message: string, contactId: string) => void
  onContactSelect?: (contact: Contact) => void
}

export default function WhatsAppEvolutionChat({ onMessageSend, onContactSelect }: WhatsAppEvolutionChatProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [contacts, setContacts] = useState<Contact[]>([])
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)
  const [newMessage, setNewMessage] = useState("")
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected')
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Verificar status da conexão
  useEffect(() => {
    const checkConnectionStatus = async () => {
      try {
        const status = await whatsapp.getStatus()
        setIsConnected(status.connected)
        setConnectionStatus(status.connected ? 'connected' : 'disconnected')
      } catch (error) {
        console.error('Erro ao verificar status:', error)
        setIsConnected(false)
        setConnectionStatus('disconnected')
      }
    }

    checkConnectionStatus()
    const interval = setInterval(checkConnectionStatus, 30000) // Verificar a cada 30s

    return () => clearInterval(interval)
  }, [])

  // Carregar contatos reais
  useEffect(() => {
    const loadContacts = async () => {
      try {
        const { contacts: list } = await whatsapp.getContacts()
        const contactsData = (list || []).map((c: any) => ({
          id: String(c.id ?? c.phone),
          name: c.name || c.phone,
          phone: c.phone,
          lastMessage: c.last_message || '',
          lastMessageTime: c.last_message_time ? new Date(c.last_message_time) : undefined,
          unreadCount: 0,
          isOnline: false
        }))
        setContacts(contactsData)
      } catch (error) {
        console.error('Erro ao carregar contatos:', error)
        setContacts([])
      }
    }

    loadContacts()
  }, [])

  // Carregar mensagens do contato selecionado
  useEffect(() => {
    if (selectedContact) {
      loadMessages(selectedContact.id)
    }
  }, [selectedContact])

  // Auto scroll para última mensagem
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Removidos mocks (somente dados reais)

  const loadMessages = async (contactId: string) => {
    try {
      const { messages: list } = await whatsapp.getContactMessages(contactId)
      const messagesData = (list || []).map((msg: any) => ({
        id: String(msg.id),
        content: msg.message || '',
        sender: msg.direction === 'outbound' ? 'user' : 'contact',
        timestamp: msg.timestamp ? new Date(msg.timestamp) : new Date(),
        status: msg.status || 'sent',
        isFromWhatsApp: true
      }))
      setMessages(messagesData)
    } catch (error) {
      console.error('Erro ao carregar mensagens:', error)
      setMessages([])
    }
  }

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedContact) return

    const message: Message = {
      id: Date.now().toString(),
      content: newMessage,
      sender: 'user',
      timestamp: new Date(),
      status: 'sent'
    }

    setMessages(prev => [...prev, message])
    
    try {
      setIsLoading(true)
      
      const response = await whatsapp.sendMessage({
        contact_phone: selectedContact.phone,
        contact_name: selectedContact.name,
        message: newMessage,
        message_type: 'text'
      })
      
      if (response && (response as any).success) {
        toast.success("Mensagem enviada via WhatsApp")
        // Recarregar histórico do contato após envio
        await loadMessages(selectedContact.id)
      } else {
        throw new Error('Falha ao enviar mensagem')
      }
      
      setNewMessage("")
      
      if (onMessageSend) {
        onMessageSend(newMessage, selectedContact.id)
      }
    } catch (error) {
      console.error('Erro ao enviar mensagem:', error)
      toast.error("Erro ao enviar mensagem")
    } finally {
      setIsLoading(false)
    }
  }

  const handleContactSelect = (contact: Contact) => {
    setSelectedContact(contact)
    if (onContactSelect) {
      onContactSelect(contact)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const getStatusIcon = () => {
    switch (connectionStatus) {
      case 'connected':
        return <Wifi className="h-4 w-4 text-green-500" />
      case 'connecting':
        return <RefreshCw className="h-4 w-4 text-yellow-500 animate-spin" />
      default:
        return <WifiOff className="h-4 w-4 text-red-500" />
    }
  }

  const getStatusText = () => {
    switch (connectionStatus) {
      case 'connected':
        return 'Conectado'
      case 'connecting':
        return 'Conectando...'
      default:
        return 'Desconectado'
    }
  }

  return (
    <div className="flex h-[600px] border rounded-lg overflow-hidden">
      {/* Lista de Contatos */}
      <div className="w-1/3 border-r bg-muted/30">
        <div className="p-4 border-b">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-semibold">Conversas</h3>
            <div className="flex items-center space-x-2">
              {getStatusIcon()}
              <span className="text-sm text-muted-foreground">{getStatusText()}</span>
            </div>
          </div>
          <Input 
            placeholder="Buscar conversas..." 
            className="w-full"
          />
        </div>
        
        <ScrollArea className="h-[520px]">
          <div className="p-2">
            {contacts.map((contact) => (
              <div
                key={contact.id}
                className={`p-3 rounded-lg cursor-pointer transition-colors hover:bg-accent ${
                  selectedContact?.id === contact.id ? 'bg-accent' : ''
                }`}
                onClick={() => handleContactSelect(contact)}
              >
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    {contact.isOnline && (
                      <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-background"></div>
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-sm truncate">{contact.name}</h4>
                      <span className="text-xs text-muted-foreground">
                        {contact.lastMessageTime?.toLocaleTimeString('pt-BR', { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {contact.lastMessage || 'Nenhuma mensagem'}
                    </p>
                  </div>
                  
                  {contact.unreadCount > 0 && (
                    <Badge variant="destructive" className="text-xs">
                      {contact.unreadCount}
                    </Badge>
                  )}
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Área de Chat */}
      <div className="flex-1 flex flex-col">
        {selectedContact ? (
          <>
            {/* Header do Chat */}
            <div className="p-4 border-b bg-muted/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    {selectedContact.isOnline && (
                      <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-background"></div>
                    )}
                  </div>
                  <div>
                    <h3 className="font-semibold">{selectedContact.name}</h3>
                    <p className="text-sm text-muted-foreground">{selectedContact.phone}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Button variant="outline" size="sm">
                    <Phone className="h-4 w-4 mr-2" />
                    Ligar
                  </Button>
                  <Button variant="outline" size="sm">
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Mensagens */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[70%] p-3 rounded-lg ${
                        message.sender === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted'
                      }`}
                    >
                      <p className="text-sm">{message.content}</p>
                      <div className="flex items-center justify-end mt-1 space-x-1">
                        <span className="text-xs opacity-70">
                          {message.timestamp.toLocaleTimeString('pt-BR', { 
                            hour: '2-digit', 
                            minute: '2-digit' 
                          })}
                        </span>
                        {message.sender === 'user' && (
                          <div className="flex items-center space-x-1">
                            {message.status === 'read' && <CheckCircle className="h-3 w-3" />}
                            {message.status === 'delivered' && <CheckCircle className="h-3 w-3" />}
                            {message.status === 'sent' && <Clock className="h-3 w-3" />}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Input de Mensagem */}
            <div className="p-4 border-t">
              <div className="flex space-x-2">
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Digite sua mensagem..."
                  disabled={isLoading}
                />
                <Button 
                  onClick={handleSendMessage} 
                  disabled={!newMessage.trim() || isLoading}
                  size="sm"
                >
                  {isLoading ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-muted-foreground mb-2">
                Selecione uma conversa
              </h3>
              <p className="text-sm text-muted-foreground">
                Escolha um contato para começar a conversar
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

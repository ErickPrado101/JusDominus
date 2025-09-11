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
  Bot
} from "lucide-react"
import { toast } from "@/components/ui/sonner"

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

interface WhatsAppChatProps {
  onMessageSend?: (message: string, contactId: string) => void
  onContactSelect?: (contact: Contact) => void
}

export default function WhatsAppChat({ onMessageSend, onContactSelect }: WhatsAppChatProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [contacts, setContacts] = useState<Contact[]>([])
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null)
  const [newMessage, setNewMessage] = useState("")
  const [isConnected, setIsConnected] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Simular contatos do WhatsApp
  useEffect(() => {
    const mockContacts: Contact[] = [
      {
        id: "1",
        name: "Maria Silva",
        phone: "+5511999991234",
        lastMessage: "Olá, preciso de ajuda com divórcio",
        lastMessageTime: new Date(Date.now() - 1000 * 60 * 30),
        unreadCount: 2,
        isOnline: true
      },
      {
        id: "2", 
        name: "João Santos",
        phone: "+5511999995678",
        lastMessage: "Obrigado pela consultoria!",
        lastMessageTime: new Date(Date.now() - 1000 * 60 * 60 * 2),
        unreadCount: 0,
        isOnline: false
      },
      {
        id: "3",
        name: "Ana Costa",
        phone: "+5511999999012",
        lastMessage: "Posso agendar para amanhã?",
        lastMessageTime: new Date(Date.now() - 1000 * 60 * 60 * 24),
        unreadCount: 1,
        isOnline: true
      }
    ]
    setContacts(mockContacts)
  }, [])

  // Simular mensagens
  useEffect(() => {
    if (selectedContact) {
      const mockMessages: Message[] = [
        {
          id: "1",
          content: `Olá! Como posso ajudá-lo(a) hoje?`,
          sender: 'user',
          timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
          status: 'read'
        },
        {
          id: "2",
          content: selectedContact.lastMessage || "Mensagem de exemplo",
          sender: 'contact',
          timestamp: selectedContact.lastMessageTime || new Date(),
          isFromWhatsApp: true
        }
      ]
      setMessages(mockMessages)
    }
  }, [selectedContact])

  // Auto scroll para última mensagem
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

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
    
    // Simular envio via n8n
    try {
      setIsLoading(true)
      await sendMessageToN8n(newMessage, selectedContact.id)
      setNewMessage("")
      toast.success("Mensagem enviada via WhatsApp")
    } catch (error) {
      toast.error("Erro ao enviar mensagem")
    } finally {
      setIsLoading(false)
    }
  }

  const sendMessageToN8n = async (message: string, contactId: string) => {
    // Simular envio para n8n webhook
    const n8nData = {
      action: 'send_message',
      contact_id: contactId,
      message: message,
      platform: 'whatsapp',
      timestamp: new Date().toISOString()
    }

    console.log('Enviando para n8n:', n8nData)
    
    // Simular delay de envio
    await new Promise(resolve => setTimeout(resolve, 1000))
    
    // Simular resposta automática
    setTimeout(() => {
      const autoReply: Message = {
        id: (Date.now() + 1).toString(),
        content: "Mensagem recebida! Vou analisar sua solicitação e retornar em breve.",
        sender: 'system',
        timestamp: new Date(),
        isFromWhatsApp: true
      }
      setMessages(prev => [...prev, autoReply])
    }, 2000)
  }

  const handleContactSelect = (contact: Contact) => {
    setSelectedContact(contact)
    onContactSelect?.(contact)
    
    // Marcar mensagens como lidas
    setContacts(prev => 
      prev.map(c => 
        c.id === contact.id ? { ...c, unreadCount: 0 } : c
      )
    )
  }

  const openWhatsAppWeb = () => {
    window.open('https://web.whatsapp.com', '_blank')
  }

  const connectToN8n = async () => {
    try {
      setIsLoading(true)
      // Simular conexão com n8n
      await new Promise(resolve => setTimeout(resolve, 2000))
      setIsConnected(true)
      toast.success("Conectado ao n8n com sucesso!")
    } catch (error) {
      toast.error("Erro ao conectar com n8n")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="h-[600px] flex border rounded-lg overflow-hidden">
      {/* Lista de Contatos */}
      <div className="w-1/3 border-r bg-muted/20">
        <div className="p-4 border-b">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Conversas</h3>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                size="sm"
                onClick={openWhatsAppWeb}
              >
                <ExternalLink className="h-4 w-4" />
              </Button>
              <Button
                variant={isConnected ? "default" : "outline"}
                size="sm"
                onClick={connectToN8n}
                disabled={isLoading}
              >
                <Bot className="h-4 w-4" />
              </Button>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="text-sm text-muted-foreground">
              {isConnected ? 'Conectado ao n8n' : 'Desconectado'}
            </span>
          </div>
        </div>
        
        <ScrollArea className="h-[500px]">
          <div className="space-y-1 p-2">
            {contacts.map(contact => (
              <div
                key={contact.id}
                className={`p-3 rounded-lg cursor-pointer hover:bg-accent transition-colors ${
                  selectedContact?.id === contact.id ? 'bg-accent' : ''
                }`}
                onClick={() => handleContactSelect(contact)}
              >
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                      <User className="h-5 w-5 text-primary-foreground" />
                    </div>
                    {contact.isOnline && (
                      <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
                    )}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium text-sm truncate">{contact.name}</h4>
                      {contact.unreadCount > 0 && (
                        <Badge variant="destructive" className="text-xs">
                          {contact.unreadCount}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {contact.lastMessage}
                    </p>
                    <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>
                        {contact.lastMessageTime?.toLocaleTimeString('pt-BR', { 
                          hour: '2-digit', 
                          minute: '2-digit' 
                        })}
                      </span>
                    </div>
                  </div>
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
            <div className="p-4 border-b bg-muted/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                    <User className="h-4 w-4 text-primary-foreground" />
                  </div>
                  <div>
                    <h4 className="font-medium">{selectedContact.name}</h4>
                    <p className="text-sm text-muted-foreground">{selectedContact.phone}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Button variant="outline" size="sm">
                    <Phone className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={openWhatsAppWeb}>
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Mensagens */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {messages.map(message => (
                  <div
                    key={message.id}
                    className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[70%] p-3 rounded-lg ${
                        message.sender === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : message.sender === 'system'
                          ? 'bg-muted text-muted-foreground'
                          : 'bg-accent'
                      }`}
                    >
                      <p className="text-sm">{message.content}</p>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-xs opacity-70">
                          {message.timestamp.toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit'
                          })}
                        </span>
                        {message.sender === 'user' && (
                          <div className="flex items-center space-x-1">
                            {message.status === 'sent' && <CheckCircle className="h-3 w-3" />}
                            {message.status === 'delivered' && (
                              <div className="flex space-x-0.5">
                                <CheckCircle className="h-3 w-3" />
                                <CheckCircle className="h-3 w-3 -ml-1" />
                              </div>
                            )}
                            {message.status === 'read' && (
                              <div className="flex space-x-0.5 text-blue-500">
                                <CheckCircle className="h-3 w-3" />
                                <CheckCircle className="h-3 w-3 -ml-1" />
                              </div>
                            )}
                          </div>
                        )}
                        {message.isFromWhatsApp && (
                          <MessageCircle className="h-3 w-3 ml-1" />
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
                  placeholder="Digite sua mensagem..."
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  disabled={isLoading}
                />
                <Button 
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim() || isLoading}
                >
                  {isLoading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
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
              <h3 className="text-lg font-medium text-muted-foreground mb-2">
                Selecione uma conversa
              </h3>
              <p className="text-sm text-muted-foreground">
                Escolha um contato para iniciar a conversa
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}


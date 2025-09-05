import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

type ChatMessage = {
  id: string;
  role: 'user' | 'agent';
  text: string;
  timestamp: string;
};

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    fetch('/api/chat/messages')
      .then(r => r.json())
      .then((data: { messages: ChatMessage[] }) => setMessages(data.messages))
      .catch(() => {
        // fallback local
        setMessages([]);
      });
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text) return;
    setInput('');

    const optimistic: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      text,
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [...prev, optimistic]);

    try {
      const res = await fetch('/api/chat/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (Array.isArray(data?.messages)) {
        setMessages(data.messages);
      }
    } catch {
      // noop: mantém otimista
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {!open ? (
        <Button onClick={() => setOpen(true)} className="rounded-full h-12 w-12 p-0 shadow-lg">
          <MessageCircle className="h-6 w-6" />
        </Button>
      ) : (
        <Card className="w-80 sm:w-96 shadow-elevated">
          <div className="p-3 border-b flex items-center justify-between">
            <div className="font-medium">Atendimento (Simulado)</div>
            <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="h-72 overflow-y-auto p-3 space-y-2">
            {messages.length === 0 && (
              <div className="text-sm text-muted-foreground">Inicie uma conversa...</div>
            )}
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`px-3 py-2 rounded-lg max-w-[80%] text-sm ${m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-accent text-foreground'}`}>
                  <div>{m.text}</div>
                  <div className="mt-1 text-[10px] opacity-70">{new Date(m.timestamp).toLocaleTimeString()}</div>
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>
          <div className="p-3 border-t flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              className="flex-1 bg-background border rounded px-3 py-2 text-sm"
              placeholder="Digite sua mensagem"
            />
            <Button onClick={sendMessage} size="icon" className="shrink-0">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}




"use client";

import { useState, useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, Send, Sparkles, FileText, X, Plus } from "lucide-react";
import { ChatMessage } from "@/lib/ai/types";
import { useStore } from "@/lib/store";
import { createSupabaseClient } from "@/lib/supabase/client";
import { Badge } from "@/components/ui/badge";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "cmdk";

interface ContextNote {
  id: string;
  title: string;
  type: string;
}

export function AIChatModal() {
  const { aiChatOpen, setAIChatOpen } = useStore();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [contextNotes, setContextNotes] = useState<ContextNote[]>([]);
  const [availableNotes, setAvailableNotes] = useState<ContextNote[]>([]);
  const [notesPopoverOpen, setNotesPopoverOpen] = useState(false);
  const [searchNotes, setSearchNotes] = useState("");

  // Load AI settings
  const getAISettings = () => {
    const saved = localStorage.getItem('ai-settings');
    if (saved) {
      return JSON.parse(saved);
    }
    return null;
  };

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Load available notes when modal opens
  useEffect(() => {
    if (aiChatOpen) {
      loadAvailableNotes();
    }
  }, [aiChatOpen]);

  const loadAvailableNotes = async () => {
    try {
      const supabase = createSupabaseClient();
      const { data: notes } = await supabase
        .from('nodes')
        .select('id, title, type')
        .neq('type', 'folder')
        .order('updated_at', { ascending: false })
        .limit(50);

      if (notes) {
        setAvailableNotes(notes.map(n => ({
          id: n.id,
          title: n.title || 'Untitled',
          type: n.type,
        })));
      }
    } catch (error) {
      console.error('Failed to load notes:', error);
    }
  };

  const addContextNote = (note: ContextNote) => {
    if (!contextNotes.find(n => n.id === note.id)) {
      setContextNotes([...contextNotes, note]);
    }
    setNotesPopoverOpen(false);
    setSearchNotes("");
  };

  const removeContextNote = (noteId: string) => {
    setContextNotes(contextNotes.filter(n => n.id !== noteId));
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const settings = getAISettings();
    if (!settings?.apiKey) {
      alert('Please configure your API key in Settings > AI Features');
      return;
    }

    const userMessage: ChatMessage = {
      role: 'user',
      content: input.trim(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMessage],
          context: contextNotes.map(n => n.id), // Include context notes
          apiKey: settings.apiKey,
          provider: settings.provider || 'openai',
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to get response');
      }

      const data = await response.json();

      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: data.message,
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      const errorMessage: ChatMessage = {
        role: 'assistant',
        content: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`,
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClear = () => {
    setMessages([]);
  };

  // Filter notes for search
  const filteredNotes = availableNotes.filter(note =>
    note.title.toLowerCase().includes(searchNotes.toLowerCase())
  );

  return (
    <Dialog open={aiChatOpen} onOpenChange={setAIChatOpen}>
      <DialogContent className="max-w-2xl h-[600px] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            AI Assistant
          </DialogTitle>
        </DialogHeader>

        {/* Context Notes */}
        {contextNotes.length > 0 && (
          <div className="flex flex-wrap gap-2 p-2 bg-muted/50 rounded-md">
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <FileText className="h-3 w-3" />
              Context:
            </span>
            {contextNotes.map(note => (
              <Badge key={note.id} variant="secondary" className="gap-1">
                {note.title}
                <button
                  onClick={() => removeContextNote(note.id)}
                  className="hover:text-destructive"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}

        <div className="flex-1 flex flex-col gap-4 min-h-0">
          {/* Messages */}
          <ScrollArea className="flex-1 pr-4" ref={scrollRef}>
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground p-8">
                <Sparkles className="h-12 w-12 mb-4 opacity-50" />
                <h3 className="text-lg font-medium mb-2">Start a conversation</h3>
                <p className="text-sm">
                  Ask me anything about your notes, or just chat!
                </p>
                <div className="mt-6 space-y-2 text-sm text-left">
                  <p className="font-medium">Try asking:</p>
                  <ul className="list-disc list-inside space-y-1 text-muted-foreground">
                    <li>"What notes do I have about productivity?"</li>
                    <li>"Summarize my recent notes"</li>
                    <li>"Help me brainstorm ideas for..."</li>
                  </ul>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map((message, i) => (
                  <div
                    key={i}
                    className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-lg px-4 py-2 ${
                        message.role === 'user'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted'
                      }`}
                    >
                      <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="flex justify-start">
                    <div className="bg-muted rounded-lg px-4 py-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                    </div>
                  </div>
                )}
              </div>
            )}
          </ScrollArea>

          {/* Input */}
          <div className="flex gap-2">
            <div className="flex-1 space-y-2">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ask me anything... (Shift+Enter for new line)"
                className="min-h-[60px] max-h-[120px]"
                disabled={loading}
              />
              {/* Add Context Button */}
              <div className="flex gap-2">
                <Popover open={notesPopoverOpen} onOpenChange={setNotesPopoverOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs"
                      disabled={loading}
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      Add Context Notes
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-80 p-0" align="start">
                    <Command>
                      <CommandInput
                        placeholder="Search notes..."
                        value={searchNotes}
                        onValueChange={setSearchNotes}
                      />
                      <CommandList>
                        <CommandEmpty>No notes found.</CommandEmpty>
                        <CommandGroup heading="Recent Notes">
                          {filteredNotes.slice(0, 10).map(note => (
                            <CommandItem
                              key={note.id}
                              onSelect={() => addContextNote(note)}
                              className="cursor-pointer"
                            >
                              <FileText className="h-4 w-4 mr-2" />
                              <span>{note.title}</span>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>
              </div>
            </div>
            <div className="flex flex-col gap-2 justify-end">
              <Button
                onClick={handleSend}
                disabled={!input.trim() || loading}
                size="icon"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
              {messages.length > 0 && (
                <Button
                  onClick={handleClear}
                  variant="outline"
                  size="icon"
                  disabled={loading}
                  title="Clear conversation"
                >
                  <span className="text-xs">Clear</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

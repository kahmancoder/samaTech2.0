
import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../utils/supabase';
import { Message, Profile } from '../types';

const Chat: React.FC = () => {
  const { userId } = useParams();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [otherUser, setOtherUser] = useState<Profile | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    const setupChat = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/connexion');
        return;
      }
      setCurrentUser(session.user);

      // Fetch other user profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single();
      if (profile) setOtherUser(profile);

      // Fetch messages
      const { data: msgs } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${session.user.id},receiver_id.eq.${userId}),and(sender_id.eq.${userId},receiver_id.eq.${session.user.id})`)
        .order('created_at', { ascending: true });
      
      if (msgs) setMessages(msgs);
      setLoading(false);
      setTimeout(scrollToBottom, 100);

      // Subscribe to new messages
      const channel = supabase
        .channel('public:messages')
        .on('postgres_changes', { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'messages',
          filter: `receiver_id=eq.${session.user.id}`
        }, (payload) => {
          const msg = payload.new as Message;
          if (msg.sender_id === userId) {
            setMessages(prev => [...prev, msg]);
            setTimeout(scrollToBottom, 100);
          }
        })
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    };

    setupChat();
  }, [userId, navigate]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !currentUser || !userId) return;

    const msgContent = newMessage.trim();
    setNewMessage('');

    const { data, error } = await supabase
      .from('messages')
      .insert({
        sender_id: currentUser.id,
        receiver_id: userId,
        content: msgContent,
        is_read: false
      })
      .select()
      .single();

    if (!error && data) {
      // Notify the receiver
      await supabase.from('notifications').insert([{
        user_id: userId,
        title: 'Nouveau Message',
        content: `Vous avez reçu un message de ${currentUser.user_metadata?.full_name || 'un utilisateur'}.`,
        type: 'message'
      }]);

      setMessages(prev => [...prev, data]);
      setTimeout(scrollToBottom, 100);
    }
  };

  if (loading) return <div className="p-32 text-center text-stone-500 animate-pulse uppercase tracking-widest font-bold">Initialisation du canal sécurisé...</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 h-[calc(100vh-120px)] flex flex-col">
      <div className="glass p-6 rounded-t-[32px] border border-white/5 flex items-center gap-4">
        <button onClick={() => navigate(-1)} className="text-stone-500 hover:text-white transition-colors">
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <div className="w-12 h-12 rounded-xl overflow-hidden bg-blue-500/20 border border-white/5">
          <img 
            src={otherUser?.avatar_url || `https://api.dicebear.com/7.x/initials/svg?seed=${otherUser?.full_name}&backgroundColor=3b82f6`} 
            alt="" 
            className="w-full h-full object-cover"
          />
        </div>
        <div>
          <h2 className="text-white font-bold">{otherUser?.full_name}</h2>
          <div className="text-[10px] text-emerald-400 font-black uppercase tracking-widest flex items-center gap-1">
            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
            En ligne
          </div>
        </div>
      </div>

      <div className="flex-grow glass border-x border-white/5 overflow-y-auto p-8 space-y-6 custom-scrollbar">
        {messages.map((msg, idx) => {
          const isMe = msg.sender_id === currentUser?.id;
          return (
            <div key={msg.id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] p-4 rounded-2xl text-sm leading-relaxed ${isMe ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white/5 text-stone-200 border border-white/5 rounded-tl-none'}`}>
                {msg.content}
                <div className={`text-[9px] mt-2 opacity-50 font-black uppercase ${isMe ? 'text-right' : 'text-left'}`}>
                  {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSendMessage} className="glass p-6 rounded-b-[32px] border border-white/5 flex gap-4">
        <input 
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Écrivez votre message..."
          className="flex-grow bg-white/5 border border-white/10 rounded-2xl px-6 py-4 outline-none focus:ring-2 focus:ring-blue-500 text-white text-sm transition-all"
        />
        <button 
          type="submit"
          className="w-14 h-14 bg-blue-600 text-white rounded-2xl flex items-center justify-center hover:bg-blue-500 shadow-xl shadow-blue-900/30 transition-all active:scale-95"
        >
          <span className="material-symbols-outlined">send</span>
        </button>
      </form>
    </div>
  );
};

export default Chat;

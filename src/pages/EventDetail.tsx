import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Calendar, MapPin, Users, MessageSquare, Package, Gamepad2, Check, X, HelpCircle, Download, ArrowLeft, Trash2, Send } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useEvents, EventWithParticipants } from '@/hooks/useEvents';
import { useEventDetails, generateICS } from '@/hooks/useEventDetails';
import { useGames } from '@/hooks/useGames';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function EventDetail() {
  const { eventId } = useParams<{ eventId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { events, joinEvent, deleteEvent } = useEvents();
  const { games } = useGames();
  const { dateOptions, gameVotes, bringItems, messages, addDateOption, voteDate, voteGame, addBringItem, removeBringItem, sendMessage } = useEventDetails(eventId ?? null);
  
  const [newDateOption, setNewDateOption] = useState('');
  const [newItem, setNewItem] = useState('');
  const [itemType, setItemType] = useState<'game' | 'food' | 'drink' | 'other'>('other');
  const [selectedGame, setSelectedGame] = useState<string>('');
  const [chatMessage, setChatMessage] = useState('');
  
  const event = events.find(e => e.id === eventId);
  const isCreator = event?.creator_id === user?.id;
  const myParticipant = event?.participants.find(p => p.user_id === user?.id);
  
  if (!event) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-16 text-center">
          <p className="text-muted-foreground">Event not found</p>
          <Button variant="ghost" onClick={() => navigate('/events')} className="mt-4">Back to Events</Button>
        </main>
      </div>
    );
  }

  const handleAddDateOption = async () => {
    if (!newDateOption) return;
    await addDateOption(new Date(newDateOption).toISOString());
    setNewDateOption('');
  };

  const handleVoteDate = async (dateOptionId: string, vote: 'yes' | 'no' | 'maybe') => {
    if (!myParticipant) return;
    await voteDate({ dateOptionId, participantId: myParticipant.id, vote });
  };

  const handleVoteGame = async (gameId: string, vote: number) => {
    if (!myParticipant) return;
    await voteGame({ gameId, participantId: myParticipant.id, vote });
  };

  const handleAddBringItem = async () => {
    if (!newItem && itemType !== 'game') return;
    await addBringItem({
      itemName: itemType === 'game' ? games.find(g => g.id === selectedGame)?.name || newItem : newItem,
      itemType,
      participantId: myParticipant?.id,
      gameId: itemType === 'game' ? selectedGame : undefined,
    });
    setNewItem('');
    setSelectedGame('');
  };

  const handleSendMessage = async () => {
    if (!chatMessage.trim() || !myParticipant) return;
    await sendMessage({ participantId: myParticipant.id, message: chatMessage.trim() });
    setChatMessage('');
  };

  const handleDelete = async () => {
    if (confirm('Delete this event?')) {
      await deleteEvent(event.id);
      navigate('/events');
    }
  };

  // Group game votes by game
  const gameVotesByGame = gameVotes.reduce((acc, v) => {
    if (!acc[v.game_id]) acc[v.game_id] = { game: v.game, votes: [] };
    acc[v.game_id].votes.push(v);
    return acc;
  }, {} as Record<string, { game?: { name: string; thumbnail: string | null }; votes: typeof gameVotes }>);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container py-8 max-w-4xl">
        <Button variant="ghost" onClick={() => navigate('/events')} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>
        
        {/* Event Header */}
        <div className="card-interactive p-6 mb-6">
          <div className="flex justify-between items-start gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold">{event.title}</h1>
              {event.description && <p className="text-muted-foreground mt-2">{event.description}</p>}
              <div className="flex flex-wrap gap-4 mt-4 text-sm text-muted-foreground">
                {event.event_date && (
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4" />
                    {format(new Date(event.event_date), 'PPP p')}
                  </span>
                )}
                {event.location && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" />
                    {event.location}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Users className="h-4 w-4" />
                  {event.participants.length}{event.max_spots ? `/${event.max_spots}` : ''} going
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              {event.event_date && (
                <Button variant="outline" size="sm" onClick={() => generateICS(event as { title: string; event_date: string; description?: string | null; location?: string | null })}>
                  <Download className="h-4 w-4 mr-1" /> Calendar
                </Button>
              )}
              {isCreator && (
                <Button variant="destructive" size="sm" onClick={handleDelete}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
          
          {/* RSVP Buttons */}
          {user && !myParticipant && (
            <div className="mt-4 pt-4 border-t border-border">
              <Button variant="hero" onClick={() => joinEvent({ eventId: event.id, status: 'confirmed' })}>
                Join Event
              </Button>
            </div>
          )}
          {myParticipant && (
            <div className="mt-4 pt-4 border-t border-border flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Your RSVP:</span>
              {(['confirmed', 'maybe', 'declined'] as const).map(status => (
                <Button
                  key={status}
                  variant={myParticipant.status === status ? 'secondary' : 'ghost'}
                  size="sm"
                  onClick={() => joinEvent({ eventId: event.id, status })}
                >
                  {status === 'confirmed' && <Check className="h-4 w-4 mr-1" />}
                  {status === 'maybe' && <HelpCircle className="h-4 w-4 mr-1" />}
                  {status === 'declined' && <X className="h-4 w-4 mr-1" />}
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </Button>
              ))}
            </div>
          )}
        </div>

        {/* Tabs for features */}
        <Tabs defaultValue="dates" className="space-y-4">
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="dates"><Calendar className="h-4 w-4 mr-1.5" />Dates</TabsTrigger>
            <TabsTrigger value="games"><Gamepad2 className="h-4 w-4 mr-1.5" />Games</TabsTrigger>
            <TabsTrigger value="bring"><Package className="h-4 w-4 mr-1.5" />Bring</TabsTrigger>
            <TabsTrigger value="chat"><MessageSquare className="h-4 w-4 mr-1.5" />Chat</TabsTrigger>
          </TabsList>

          {/* Date Voting */}
          <TabsContent value="dates" className="card-interactive p-4 space-y-4">
            <h3 className="font-display font-semibold">Date Options</h3>
            {isCreator && (
              <div className="flex gap-2">
                <Input type="datetime-local" value={newDateOption} onChange={e => setNewDateOption(e.target.value)} />
                <Button onClick={handleAddDateOption}>Add</Button>
              </div>
            )}
            {dateOptions.length === 0 && <p className="text-muted-foreground text-sm">No date options yet.</p>}
            <div className="space-y-2">
              {dateOptions.map(opt => {
                const myVote = opt.votes.find(v => v.participant_id === myParticipant?.id)?.vote;
                const yesCount = opt.votes.filter(v => v.vote === 'yes').length;
                return (
                  <div key={opt.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                    <span>{format(new Date(opt.date_option), 'PPP p')}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">{yesCount} yes</span>
                      {myParticipant && (
                        <div className="flex gap-1">
                          {(['yes', 'maybe', 'no'] as const).map(vote => (
                            <Button
                              key={vote}
                              size="sm"
                              variant={myVote === vote ? 'secondary' : 'ghost'}
                              onClick={() => handleVoteDate(opt.id, vote)}
                            >
                              {vote === 'yes' && <Check className="h-3 w-3" />}
                              {vote === 'maybe' && <HelpCircle className="h-3 w-3" />}
                              {vote === 'no' && <X className="h-3 w-3" />}
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>

          {/* Game Voting */}
          <TabsContent value="games" className="card-interactive p-4 space-y-4">
            <h3 className="font-display font-semibold">Vote on Games</h3>
            <p className="text-sm text-muted-foreground">Vote 1-5 stars for games from your collection</p>
            {games.length === 0 && <p className="text-muted-foreground text-sm">Add games to your collection first.</p>}
            <div className="grid gap-2">
              {games.slice(0, 10).map(game => {
                const myVote = gameVotes.find(v => v.game_id === game.id && v.participant_id === myParticipant?.id)?.vote ?? 0;
                const avgVote = gameVotesByGame[game.id]?.votes.reduce((s, v) => s + v.vote, 0) / (gameVotesByGame[game.id]?.votes.length || 1) || 0;
                return (
                  <div key={game.id} className="flex items-center gap-3 p-2 rounded-lg bg-muted/50">
                    {game.thumbnail && <img src={game.thumbnail} alt="" className="w-10 h-10 rounded object-cover" />}
                    <span className="flex-1 text-sm font-medium">{game.name}</span>
                    <span className="text-xs text-muted-foreground">avg: {avgVote.toFixed(1)}</span>
                    {myParticipant && (
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map(n => (
                          <button
                            key={n}
                            onClick={() => handleVoteGame(game.id, n)}
                            className={cn('w-6 h-6 rounded text-xs', n <= myVote ? 'bg-primary text-primary-foreground' : 'bg-muted hover:bg-muted-foreground/20')}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </TabsContent>

          {/* Bring List */}
          <TabsContent value="bring" className="card-interactive p-4 space-y-4">
            <h3 className="font-display font-semibold">Bring List</h3>
            <div className="flex gap-2 flex-wrap">
              <Select value={itemType} onValueChange={(v) => setItemType(v as typeof itemType)}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="game">Game</SelectItem>
                  <SelectItem value="food">Food</SelectItem>
                  <SelectItem value="drink">Drink</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
              {itemType === 'game' ? (
                <Select value={selectedGame} onValueChange={setSelectedGame}>
                  <SelectTrigger className="flex-1"><SelectValue placeholder="Select game" /></SelectTrigger>
                  <SelectContent>
                    {games.map(g => <SelectItem key={g.id} value={g.id}>{g.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              ) : (
                <Input className="flex-1" placeholder="Item name..." value={newItem} onChange={e => setNewItem(e.target.value)} />
              )}
              <Button onClick={handleAddBringItem}>Add</Button>
            </div>
            {bringItems.length === 0 && <p className="text-muted-foreground text-sm">No items yet.</p>}
            <div className="space-y-2">
              {bringItems.map(item => (
                <div key={item.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2">
                    <span className="text-xs px-2 py-0.5 rounded bg-primary/10 text-primary">{item.item_type}</span>
                    <span>{item.item_name}</span>
                  </div>
                  {(isCreator || item.participant_id === myParticipant?.id) && (
                    <Button variant="ghost" size="sm" onClick={() => removeBringItem(item.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </TabsContent>

          {/* Chat */}
          <TabsContent value="chat" className="card-interactive p-4 space-y-4">
            <h3 className="font-display font-semibold">Event Chat</h3>
            <div className="h-64 overflow-y-auto space-y-2 p-2 bg-muted/30 rounded-lg">
              {messages.length === 0 && <p className="text-muted-foreground text-sm text-center py-8">No messages yet</p>}
              {messages.map(msg => (
                <div key={msg.id} className={cn('p-2 rounded-lg max-w-[80%]', msg.participant_id === myParticipant?.id ? 'ml-auto bg-primary text-primary-foreground' : 'bg-muted')}>
                  <p className="text-xs opacity-75 mb-0.5">{msg.participant?.guest_name || 'User'}</p>
                  <p className="text-sm">{msg.message}</p>
                </div>
              ))}
            </div>
            {myParticipant && (
              <div className="flex gap-2">
                <Input placeholder="Type a message..." value={chatMessage} onChange={e => setChatMessage(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendMessage()} />
                <Button onClick={handleSendMessage}><Send className="h-4 w-4" /></Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

import { useNavigate } from 'react-router-dom';
import { Plus, Calendar, Users, LogIn } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { useEvents } from '@/hooks/useEvents';
import { useAuth } from '@/contexts/AuthContext';
import { format, isAfter, isBefore, startOfToday } from 'date-fns';
import { useState } from 'react';
import { Calendar as CalendarIcon, MapPin, Globe, UserCheck, Lock } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

const privacyIcons = { public: Globe, friends: UserCheck, invite_only: Lock };
const privacyLabels = { public: 'Public', friends: 'Friends only', invite_only: 'Invite only' };

export default function Events() {
  const { user, loading: authLoading } = useAuth();
  const { events, isLoading, createEvent } = useEvents();
  const [filter, setFilter] = useState<'upcoming' | 'past' | 'all'>('upcoming');
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [maxSpots, setMaxSpots] = useState('');
  const [privacy, setPrivacy] = useState<'invite_only' | 'friends' | 'public'>('public');
  const navigate = useNavigate();

  const today = startOfToday();
  
  const filteredEvents = events
    .filter(event => {
      if (!event.event_date) return filter === 'all';
      const eventDate = new Date(event.event_date);
      if (filter === 'upcoming') return isAfter(eventDate, today) || format(eventDate, 'yyyy-MM-dd') === format(today, 'yyyy-MM-dd');
      if (filter === 'past') return isBefore(eventDate, today);
      return true;
    })
    .sort((a, b) => {
      if (!a.event_date || !b.event_date) return 0;
      return new Date(a.event_date).getTime() - new Date(b.event_date).getTime();
    });

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    
    await createEvent({
      title: title.trim(),
      description: description.trim() || undefined,
      eventDate: new Date(date).toISOString(),
      location: location.trim() || undefined,
      maxSpots: maxSpots ? parseInt(maxSpots) : undefined,
      privacy,
    });
    
    setTitle(''); setDescription(''); setDate(''); setLocation(''); setMaxSpots('');
    setOpen(false);
  };

  if (!authLoading && !user) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="container py-16">
          <div className="max-w-md mx-auto text-center space-y-6">
            <div className="h-20 w-20 rounded-2xl gradient-warm mx-auto flex items-center justify-center">
              <LogIn className="h-10 w-10 text-primary-foreground" />
            </div>
            <h1 className="font-display text-2xl font-bold">Sign in to manage events</h1>
            <p className="text-muted-foreground">Create and join game nights with friends.</p>
            <Button variant="hero" size="lg" onClick={() => navigate('/auth')}>Sign In</Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container py-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold text-foreground">Game Nights</h1>
            <p className="text-muted-foreground mt-1">Plan and join board game events</p>
          </div>
          
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button variant="hero" size="lg"><Plus className="h-5 w-5" />Create Event</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Create Game Night</DialogTitle></DialogHeader>
              <form onSubmit={handleCreateEvent} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Friday Night Gaming" required />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="What's the plan?" rows={2} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Date</Label>
                    <Input type="date" value={date} onChange={e => setDate(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label>Max Spots</Label>
                    <Input type="number" min="2" value={maxSpots} onChange={e => setMaxSpots(e.target.value)} placeholder="∞" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Location</Label>
                  <Input value={location} onChange={e => setLocation(e.target.value)} placeholder="Your place, online..." />
                </div>
                <Button type="submit" variant="hero" className="w-full">Create Event</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex items-center gap-2 mb-8">
          {(['upcoming', 'past', 'all'] as const).map(f => (
            <Button key={f} variant={filter === f ? 'secondary' : 'ghost'} onClick={() => setFilter(f)}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </Button>
          ))}
        </div>

        {isLoading && <div className="text-center py-16"><div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto" /></div>}

        {!isLoading && events.length === 0 && (
          <div className="text-center py-16 space-y-4">
            <div className="h-20 w-20 rounded-2xl gradient-warm mx-auto flex items-center justify-center">
              <Calendar className="h-10 w-10 text-primary-foreground" />
            </div>
            <h2 className="font-display text-xl font-semibold">No events yet</h2>
            <p className="text-muted-foreground">Create your first game night!</p>
          </div>
        )}

        {!isLoading && filteredEvents.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredEvents.map((event) => {
              const PrivacyIcon = privacyIcons[event.privacy];
              const eventDate = event.event_date ? new Date(event.event_date) : null;
              return (
                <div 
                  key={event.id} 
                  className="card-interactive overflow-hidden cursor-pointer"
                  onClick={() => navigate(`/events/${event.id}`)}
                >
                  <div className="gradient-warm p-4 text-primary-foreground">
                    {eventDate && (
                      <div>
                        <p className="text-sm opacity-90">{format(eventDate, 'EEEE')}</p>
                        <p className="text-3xl font-display font-bold">{format(eventDate, 'd')}</p>
                        <p className="text-sm opacity-90">{format(eventDate, 'MMMM yyyy')}</p>
                      </div>
                    )}
                  </div>
                  <div className="p-4 space-y-3">
                    <h3 className="font-display font-semibold text-lg">{event.title}</h3>
                    {event.description && <p className="text-sm text-muted-foreground line-clamp-2">{event.description}</p>}
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Users className="h-4 w-4" />
                      <span>{event.participants.length} going{event.max_spots && ` / ${event.max_spots} spots`}</span>
                    </div>
                    <Button variant="soft" size="sm" className="w-full mt-2">
                      View Details
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

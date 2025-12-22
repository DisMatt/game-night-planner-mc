import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface DateOption {
  id: string;
  event_id: string;
  date_option: string;
  created_at: string;
  votes: DateVote[];
}

export interface DateVote {
  id: string;
  date_option_id: string;
  participant_id: string;
  vote: 'yes' | 'no' | 'maybe';
  created_at: string;
}

export interface GameVote {
  id: string;
  event_id: string;
  game_id: string;
  participant_id: string;
  vote: number;
  created_at: string;
  game?: { name: string; thumbnail: string | null };
}

export interface BringItem {
  id: string;
  event_id: string;
  participant_id: string | null;
  item_name: string;
  item_type: 'game' | 'food' | 'drink' | 'other';
  game_id: string | null;
  quantity: number;
  created_at: string;
}

export interface EventMessage {
  id: string;
  event_id: string;
  participant_id: string;
  message: string;
  created_at: string;
  participant?: { user_id: string | null; guest_name: string | null };
}

export function useEventDetails(eventId: string | null) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  // Date options with votes
  const dateOptionsQuery = useQuery({
    queryKey: ['event-date-options', eventId],
    queryFn: async () => {
      if (!eventId) return [];
      const { data, error } = await supabase
        .from('event_date_options')
        .select('*, event_date_votes(*)')
        .eq('event_id', eventId)
        .order('date_option', { ascending: true });
      
      if (error) throw error;
      return (data ?? []).map(d => ({
        ...d,
        votes: d.event_date_votes || [],
      })) as DateOption[];
    },
    enabled: !!eventId,
  });

  // Game votes
  const gameVotesQuery = useQuery({
    queryKey: ['event-game-votes', eventId],
    queryFn: async () => {
      if (!eventId) return [];
      const { data, error } = await supabase
        .from('event_game_votes')
        .select('*, games(name, thumbnail)')
        .eq('event_id', eventId);
      
      if (error) throw error;
      return (data ?? []).map(v => ({
        ...v,
        game: v.games,
      })) as GameVote[];
    },
    enabled: !!eventId,
  });

  // Bring items
  const bringItemsQuery = useQuery({
    queryKey: ['event-bring-items', eventId],
    queryFn: async () => {
      if (!eventId) return [];
      const { data, error } = await supabase
        .from('event_bring_items')
        .select('*')
        .eq('event_id', eventId)
        .order('created_at', { ascending: true });
      
      if (error) throw error;
      return data as BringItem[];
    },
    enabled: !!eventId,
  });

  // Messages
  const messagesQuery = useQuery({
    queryKey: ['event-messages', eventId],
    queryFn: async () => {
      if (!eventId) return [];
      const { data, error } = await supabase
        .from('event_messages')
        .select('*, event_participants(user_id, guest_name)')
        .eq('event_id', eventId)
        .order('created_at', { ascending: true });
      
      if (error) throw error;
      return (data ?? []).map(m => ({
        ...m,
        participant: m.event_participants,
      })) as EventMessage[];
    },
    enabled: !!eventId,
  });

  // Add date option
  const addDateOptionMutation = useMutation({
    mutationFn: async (dateOption: string) => {
      if (!eventId) throw new Error('No event ID');
      const { error } = await supabase
        .from('event_date_options')
        .insert({ event_id: eventId, date_option: dateOption });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['event-date-options', eventId] }),
  });

  // Vote on date
  const voteDateMutation = useMutation({
    mutationFn: async ({ dateOptionId, participantId, vote }: { dateOptionId: string; participantId: string; vote: 'yes' | 'no' | 'maybe' }) => {
      const { error } = await supabase
        .from('event_date_votes')
        .upsert({ date_option_id: dateOptionId, participant_id: participantId, vote }, { onConflict: 'date_option_id,participant_id' });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['event-date-options', eventId] }),
  });

  // Vote on game
  const voteGameMutation = useMutation({
    mutationFn: async ({ gameId, participantId, vote }: { gameId: string; participantId: string; vote: number }) => {
      if (!eventId) throw new Error('No event ID');
      const { error } = await supabase
        .from('event_game_votes')
        .upsert({ event_id: eventId, game_id: gameId, participant_id: participantId, vote }, { onConflict: 'event_id,game_id,participant_id' });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['event-game-votes', eventId] }),
  });

  // Add bring item
  const addBringItemMutation = useMutation({
    mutationFn: async ({ itemName, itemType, participantId, gameId, quantity }: { itemName: string; itemType: string; participantId?: string; gameId?: string; quantity?: number }) => {
      if (!eventId) throw new Error('No event ID');
      const { error } = await supabase
        .from('event_bring_items')
        .insert({ event_id: eventId, item_name: itemName, item_type: itemType, participant_id: participantId, game_id: gameId, quantity: quantity ?? 1 });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['event-bring-items', eventId] });
      toast({ title: 'Item added!' });
    },
  });

  // Remove bring item
  const removeBringItemMutation = useMutation({
    mutationFn: async (itemId: string) => {
      const { error } = await supabase.from('event_bring_items').delete().eq('id', itemId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['event-bring-items', eventId] }),
  });

  // Send message
  const sendMessageMutation = useMutation({
    mutationFn: async ({ participantId, message }: { participantId: string; message: string }) => {
      if (!eventId) throw new Error('No event ID');
      const { error } = await supabase
        .from('event_messages')
        .insert({ event_id: eventId, participant_id: participantId, message });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['event-messages', eventId] }),
  });

  return {
    dateOptions: dateOptionsQuery.data ?? [],
    gameVotes: gameVotesQuery.data ?? [],
    bringItems: bringItemsQuery.data ?? [],
    messages: messagesQuery.data ?? [],
    isLoading: dateOptionsQuery.isLoading || gameVotesQuery.isLoading || bringItemsQuery.isLoading || messagesQuery.isLoading,
    addDateOption: addDateOptionMutation.mutateAsync,
    voteDate: voteDateMutation.mutateAsync,
    voteGame: voteGameMutation.mutateAsync,
    addBringItem: addBringItemMutation.mutateAsync,
    removeBringItem: removeBringItemMutation.mutateAsync,
    sendMessage: sendMessageMutation.mutateAsync,
  };
}

// Generate ICS calendar file
export function generateICS(event: { title: string; description?: string | null; location?: string | null; event_date: string }) {
  const date = new Date(event.event_date);
  const formatDate = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const endDate = new Date(date.getTime() + 3 * 60 * 60 * 1000); // 3 hours duration
  
  const ics = `BEGIN:VCALENDAR
VERSION:2.0
PRODID:-//BoardGame Buddy//EN
BEGIN:VEVENT
UID:${Date.now()}@boardgamebuddy
DTSTAMP:${formatDate(new Date())}
DTSTART:${formatDate(date)}
DTEND:${formatDate(endDate)}
SUMMARY:${event.title}
${event.description ? `DESCRIPTION:${event.description.replace(/\n/g, '\\n')}` : ''}
${event.location ? `LOCATION:${event.location}` : ''}
END:VEVENT
END:VCALENDAR`;
  
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${event.title.replace(/[^a-z0-9]/gi, '_')}.ics`;
  link.click();
  URL.revokeObjectURL(url);
}

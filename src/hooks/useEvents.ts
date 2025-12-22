import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface EventInDB {
  id: string;
  creator_id: string;
  title: string;
  description: string | null;
  location: string | null;
  event_date: string | null;
  max_spots: number | null;
  privacy: 'invite_only' | 'friends' | 'public';
  is_recurring: boolean;
  recurrence_rule: string | null;
  share_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface ParticipantInDB {
  id: string;
  event_id: string;
  user_id: string | null;
  guest_name: string | null;
  guest_token: string | null;
  status: 'pending' | 'confirmed' | 'declined' | 'maybe';
  created_at: string;
}

export interface EventWithParticipants extends EventInDB {
  participants: ParticipantInDB[];
}

export function useEvents() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const eventsQuery = useQuery({
    queryKey: ['events', user?.id],
    queryFn: async () => {
      // Get events user created or is participating in
      const { data: createdEvents, error: createdError } = await supabase
        .from('events')
        .select('*, event_participants(*)')
        .order('event_date', { ascending: true });
      
      if (createdError) throw createdError;
      
      // Map event_participants to participants
      return (createdEvents ?? []).map(event => ({
        ...event,
        participants: event.event_participants || [],
      })) as EventWithParticipants[];
    },
    enabled: !!user,
  });

  const createEventMutation = useMutation({
    mutationFn: async (event: {
      title: string;
      description?: string;
      location?: string;
      eventDate?: string;
      maxSpots?: number;
      privacy?: 'invite_only' | 'friends' | 'public';
    }) => {
      if (!user) throw new Error('Must be logged in');
      
      const { data, error } = await supabase
        .from('events')
        .insert({
          creator_id: user.id,
          title: event.title,
          description: event.description || null,
          location: event.location || null,
          event_date: event.eventDate || null,
          max_spots: event.maxSpots || null,
          privacy: event.privacy || 'public',
        })
        .select()
        .single();
      
      if (error) throw error;

      // Auto-add creator as participant
      await supabase.from('event_participants').insert({
        event_id: data.id,
        user_id: user.id,
        status: 'confirmed',
      });

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events', user?.id] });
      toast({ title: 'Event created!' });
    },
    onError: (error) => {
      toast({ title: 'Error creating event', description: error.message, variant: 'destructive' });
    },
  });

  const joinEventMutation = useMutation({
    mutationFn: async ({ eventId, status, guestName }: { eventId: string; status: ParticipantInDB['status']; guestName?: string }) => {
      const insertData: Partial<ParticipantInDB> & { event_id: string; status: string } = {
        event_id: eventId,
        status,
      };

      if (user) {
        insertData.user_id = user.id;
      } else if (guestName) {
        insertData.guest_name = guestName;
      } else {
        throw new Error('Must be logged in or provide guest name');
      }

      const { data, error } = await supabase
        .from('event_participants')
        .upsert(insertData, { onConflict: 'event_id,user_id' })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] });
      toast({ title: 'RSVP updated!' });
    },
    onError: (error) => {
      toast({ title: 'Error updating RSVP', description: error.message, variant: 'destructive' });
    },
  });

  const deleteEventMutation = useMutation({
    mutationFn: async (eventId: string) => {
      const { error } = await supabase
        .from('events')
        .delete()
        .eq('id', eventId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events', user?.id] });
      toast({ title: 'Event deleted' });
    },
    onError: (error) => {
      toast({ title: 'Error deleting event', description: error.message, variant: 'destructive' });
    },
  });

  return {
    events: eventsQuery.data ?? [],
    isLoading: eventsQuery.isLoading,
    error: eventsQuery.error,
    createEvent: createEventMutation.mutateAsync,
    joinEvent: joinEventMutation.mutateAsync,
    deleteEvent: deleteEventMutation.mutateAsync,
  };
}

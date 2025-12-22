import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface FriendInDB {
  id: string;
  user_id: string;
  friend_id: string;
  status: 'pending' | 'accepted' | 'declined';
  created_at: string;
}

export interface FriendWithProfile extends FriendInDB {
  profile?: {
    display_name: string | null;
    avatar_url: string | null;
    is_public: boolean;
  };
}

export function useFriends() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const friendsQuery = useQuery({
    queryKey: ['friends', user?.id],
    queryFn: async () => {
      if (!user) return { sent: [], received: [], accepted: [] };
      
      // Get all friend records
      const { data, error } = await supabase
        .from('friends')
        .select('*')
        .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`);
      
      if (error) throw error;
      
      // Gather all user IDs to fetch profiles
      const userIds = new Set<string>();
      data?.forEach(f => {
        if (f.user_id !== user.id) userIds.add(f.user_id);
        if (f.friend_id !== user.id) userIds.add(f.friend_id);
      });
      
      // Fetch profiles
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, display_name, avatar_url, is_public')
        .in('user_id', Array.from(userIds));
      
      const profileMap = new Map(profiles?.map(p => [p.user_id, p]));
      
      const sent: FriendWithProfile[] = [];
      const received: FriendWithProfile[] = [];
      const accepted: FriendWithProfile[] = [];
      
      data?.forEach(f => {
        const otherUserId = f.user_id === user.id ? f.friend_id : f.user_id;
        const friendData: FriendWithProfile = {
          ...f,
          status: f.status as FriendInDB['status'],
          profile: profileMap.get(otherUserId),
        };
        
        if (f.status === 'accepted') {
          accepted.push(friendData);
        } else if (f.user_id === user.id) {
          sent.push(friendData);
        } else {
          received.push(friendData);
        }
      });
      
      return { sent, received, accepted };
    },
    enabled: !!user,
  });

  const sendRequestMutation = useMutation({
    mutationFn: async (friendId: string) => {
      if (!user) throw new Error('Must be logged in');
      
      const { data, error } = await supabase
        .from('friends')
        .insert({ user_id: user.id, friend_id: friendId, status: 'pending' })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends', user?.id] });
      toast({ title: 'Friend request sent!' });
    },
    onError: (error) => {
      toast({ title: 'Error sending request', description: error.message, variant: 'destructive' });
    },
  });

  const respondRequestMutation = useMutation({
    mutationFn: async ({ friendshipId, accept }: { friendshipId: string; accept: boolean }) => {
      const { error } = await supabase
        .from('friends')
        .update({ status: accept ? 'accepted' : 'declined' })
        .eq('id', friendshipId);
      
      if (error) throw error;
    },
    onSuccess: (_, { accept }) => {
      queryClient.invalidateQueries({ queryKey: ['friends', user?.id] });
      toast({ title: accept ? 'Friend request accepted!' : 'Friend request declined' });
    },
    onError: (error) => {
      toast({ title: 'Error responding to request', description: error.message, variant: 'destructive' });
    },
  });

  const removeFriendMutation = useMutation({
    mutationFn: async (friendshipId: string) => {
      const { error } = await supabase
        .from('friends')
        .delete()
        .eq('id', friendshipId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends', user?.id] });
      toast({ title: 'Friend removed' });
    },
    onError: (error) => {
      toast({ title: 'Error removing friend', description: error.message, variant: 'destructive' });
    },
  });

  const getFriendIds = () => {
    return friendsQuery.data?.accepted.map(f => 
      f.user_id === user?.id ? f.friend_id : f.user_id
    ) ?? [];
  };

  return {
    sent: friendsQuery.data?.sent ?? [],
    received: friendsQuery.data?.received ?? [],
    friends: friendsQuery.data?.accepted ?? [],
    isLoading: friendsQuery.isLoading,
    sendRequest: sendRequestMutation.mutateAsync,
    respondRequest: respondRequestMutation.mutateAsync,
    removeFriend: removeFriendMutation.mutateAsync,
    getFriendIds,
  };
}

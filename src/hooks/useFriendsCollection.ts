import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useFriends } from './useFriends';
import { GameInDB } from './useGames';

export interface GameWithOwner extends GameInDB {
  owner: {
    user_id: string;
    display_name: string | null;
  };
}

export function useFriendsCollection(searchQuery?: string) {
  const { getFriendIds, friends } = useFriends();
  const friendIds = getFriendIds();

  const query = useQuery({
    queryKey: ['friends-collection', friendIds, searchQuery],
    queryFn: async () => {
      if (friendIds.length === 0) return [];

      let q = supabase
        .from('games')
        .select('*')
        .in('user_id', friendIds)
        .order('name', { ascending: true });

      if (searchQuery?.trim()) {
        q = q.ilike('name', `%${searchQuery.trim()}%`);
      }

      const { data, error } = await q.limit(100);
      if (error) throw error;

      // Fetch profiles separately
      const userIds = [...new Set((data ?? []).map(g => g.user_id))];
      const { data: profiles } = await supabase.from('profiles').select('user_id, display_name').in('user_id', userIds);
      const profileMap = new Map(profiles?.map(p => [p.user_id, p]));

      return (data ?? []).map(g => ({
        ...g,
        owner: profileMap.get(g.user_id) || { user_id: g.user_id, display_name: null },
      })) as GameWithOwner[];
    },
    enabled: friendIds.length > 0,
  });

  return {
    games: query.data ?? [],
    isLoading: query.isLoading,
    error: query.error,
    hasFriends: friendIds.length > 0,
  };
}

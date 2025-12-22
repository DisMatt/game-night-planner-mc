import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { WishlistItem } from './useWishlist';

export interface FriendWishlistItem extends WishlistItem {
  owner: {
    user_id: string;
    display_name: string | null;
  };
}

export function useFriendsWishlist(searchQuery: string = '') {
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ['friends-wishlist', user?.id, searchQuery],
    queryFn: async () => {
      if (!user) return { items: [], hasFriends: false };
      
      // Get accepted friends
      const { data: friendships, error: friendsError } = await supabase
        .from('friends')
        .select('user_id, friend_id')
        .or(`user_id.eq.${user.id},friend_id.eq.${user.id}`)
        .eq('status', 'accepted');
      
      if (friendsError) throw friendsError;
      
      if (!friendships || friendships.length === 0) {
        return { items: [], hasFriends: false };
      }
      
      // Get friend user IDs
      const friendIds = friendships.map(f => 
        f.user_id === user.id ? f.friend_id : f.user_id
      );
      
      // Get wishlist items from friends
      let wishlistQuery = supabase
        .from('wishlist')
        .select('*')
        .in('user_id', friendIds)
        .order('priority', { ascending: true });
      
      if (searchQuery) {
        wishlistQuery = wishlistQuery.ilike('name', `%${searchQuery}%`);
      }
      
      const { data: wishlistItems, error: wishlistError } = await wishlistQuery;
      
      if (wishlistError) throw wishlistError;
      
      // Get profiles for owners
      const ownerIds = [...new Set(wishlistItems?.map(item => item.user_id) || [])];
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('user_id, display_name')
        .in('user_id', ownerIds);
      
      if (profilesError) throw profilesError;
      
      const profileMap = new Map(profiles?.map(p => [p.user_id, p]) || []);
      
      const itemsWithOwners: FriendWishlistItem[] = (wishlistItems || []).map(item => ({
        ...item,
        owner: profileMap.get(item.user_id) || { user_id: item.user_id, display_name: null },
      }));
      
      return { items: itemsWithOwners, hasFriends: true };
    },
    enabled: !!user,
  });

  return {
    wishlistItems: query.data?.items ?? [],
    hasFriends: query.data?.hasFriends ?? false,
    isLoading: query.isLoading,
    error: query.error,
  };
}

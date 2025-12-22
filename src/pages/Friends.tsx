import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, UserPlus, Check, X, LogIn, Search, Bell } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useFriends } from '@/hooks/useFriends';
import { useNotifications } from '@/hooks/useNotifications';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

export default function Friends() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { friends, sent, received, sendRequest, respondRequest, removeFriend, isLoading } = useFriends();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const { toast } = useToast();
  
  const [searchEmail, setSearchEmail] = useState('');
  const [searching, setSearching] = useState(false);

  const handleSearch = async () => {
    if (!searchEmail.trim()) return;
    setSearching(true);
    try {
      // Find user by email through profiles
      const { data, error } = await supabase
        .from('profiles')
        .select('user_id, display_name')
        .ilike('display_name', `%${searchEmail}%`)
        .limit(5);
      
      if (error) throw error;
      
      if (data && data.length > 0) {
        // Send friend request to first match (in real app, show list)
        const target = data.find(p => p.user_id !== user?.id);
        if (target) {
          await sendRequest(target.user_id);
          setSearchEmail('');
        } else {
          toast({ title: 'No users found', variant: 'destructive' });
        }
      } else {
        toast({ title: 'No users found', variant: 'destructive' });
      }
    } catch (err) {
      toast({ title: 'Error searching', variant: 'destructive' });
    } finally {
      setSearching(false);
    }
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
            <h1 className="font-display text-2xl font-bold">Sign in to manage friends</h1>
            <Button variant="hero" size="lg" onClick={() => navigate('/auth')}>Sign In</Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container py-8 max-w-3xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold">Friends</h1>
            <p className="text-muted-foreground mt-1">Connect with other board gamers</p>
          </div>
          {unreadCount > 0 && (
            <Button variant="outline" onClick={() => markAllRead()}>
              <Bell className="h-4 w-4 mr-2" />
              {unreadCount} new
            </Button>
          )}
        </div>

        {/* Add Friend */}
        <div className="card-interactive p-4 mb-6">
          <h3 className="font-display font-semibold mb-3">Add Friend</h3>
          <div className="flex gap-2">
            <Input 
              placeholder="Search by display name..." 
              value={searchEmail} 
              onChange={e => setSearchEmail(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()}
            />
            <Button onClick={handleSearch} disabled={searching}>
              <UserPlus className="h-4 w-4 mr-1" /> Add
            </Button>
          </div>
        </div>

        <Tabs defaultValue="friends" className="space-y-4">
          <TabsList>
            <TabsTrigger value="friends">Friends ({friends.length})</TabsTrigger>
            <TabsTrigger value="requests">Requests ({received.filter(r => r.status === 'pending').length})</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
          </TabsList>

          <TabsContent value="friends" className="space-y-2">
            {friends.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                <p>No friends yet. Add someone to get started!</p>
              </div>
            )}
            {friends.map(friend => (
              <div key={friend.id} className="card-interactive p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Users className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">{friend.profile?.display_name || 'User'}</p>
                    <p className="text-xs text-muted-foreground">Friends since {format(new Date(friend.created_at), 'MMM yyyy')}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => navigate(`/u/${friend.user_id === user?.id ? friend.friend_id : friend.user_id}`)}>
                    View Collection
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => removeFriend(friend.id)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </TabsContent>

          <TabsContent value="requests" className="space-y-4">
            {received.filter(r => r.status === 'pending').length === 0 && sent.filter(r => r.status === 'pending').length === 0 && (
              <p className="text-center py-8 text-muted-foreground">No pending requests</p>
            )}
            
            {received.filter(r => r.status === 'pending').length > 0 && (
              <div>
                <h3 className="font-display font-semibold mb-2">Incoming</h3>
                {received.filter(r => r.status === 'pending').map(req => (
                  <div key={req.id} className="card-interactive p-4 flex items-center justify-between mb-2">
                    <span className="font-medium">{req.profile?.display_name || 'User'}</span>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => respondRequest({ friendshipId: req.id, accept: true })}>
                        <Check className="h-4 w-4 mr-1" /> Accept
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => respondRequest({ friendshipId: req.id, accept: false })}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {sent.filter(r => r.status === 'pending').length > 0 && (
              <div>
                <h3 className="font-display font-semibold mb-2">Sent</h3>
                {sent.filter(r => r.status === 'pending').map(req => (
                  <div key={req.id} className="card-interactive p-4 flex items-center justify-between mb-2">
                    <span className="font-medium">{req.profile?.display_name || 'User'}</span>
                    <span className="text-sm text-muted-foreground">Pending...</span>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="notifications" className="space-y-2">
            {notifications.length === 0 && (
              <p className="text-center py-8 text-muted-foreground">No notifications</p>
            )}
            {notifications.map(notif => (
              <div 
                key={notif.id} 
                className={`card-interactive p-4 cursor-pointer ${!notif.is_read ? 'border-l-4 border-l-primary' : ''}`}
                onClick={() => markRead(notif.id)}
              >
                <p className="font-medium">{notif.title}</p>
                {notif.message && <p className="text-sm text-muted-foreground">{notif.message}</p>}
                <p className="text-xs text-muted-foreground mt-1">{format(new Date(notif.created_at), 'PPp')}</p>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

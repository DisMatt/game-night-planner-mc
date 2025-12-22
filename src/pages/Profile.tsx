import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Edit2, Save, Copy, Check, LogIn } from 'lucide-react';
import { Header } from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { useProfile } from '@/hooks/useProfile';
import { useGames } from '@/hooks/useGames';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export default function Profile() {
  const { user, loading: authLoading } = useAuth();
  const { profile, updateProfile, isUpdating } = useProfile();
  const { games } = useGames();
  const [isEditing, setIsEditing] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  // Sync form with profile data
  useState(() => {
    if (profile) {
      setDisplayName(profile.display_name || '');
      setBio(profile.bio || '');
    }
  });

  const handleSave = async () => {
    if (!displayName.trim()) {
      toast({ title: 'Name required', description: 'Please enter a display name.', variant: 'destructive' });
      return;
    }
    await updateProfile({ displayName: displayName.trim(), bio: bio.trim() || undefined });
    setIsEditing(false);
  };

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/u/${user?.id}`;
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({ title: 'Link copied!', description: 'Share this link with friends.' });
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
            <h1 className="font-display text-2xl font-bold">Sign in to view your profile</h1>
            <p className="text-muted-foreground">Create an account to share your collection.</p>
            <Button variant="hero" size="lg" onClick={() => navigate('/auth')}>Sign In</Button>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="container py-8 max-w-2xl">
        <div className="card-interactive p-8 space-y-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 rounded-2xl gradient-warm flex items-center justify-center">
                <User className="h-10 w-10 text-primary-foreground" />
              </div>
              <div>
                {isEditing ? (
                  <Input
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your name"
                    className="font-display text-xl font-bold"
                  />
                ) : (
                  <h1 className="font-display text-2xl font-bold text-foreground">
                    {profile?.display_name || user?.email || 'Loading...'}
                  </h1>
                )}
                <p className="text-muted-foreground mt-1">{games.length} games in collection</p>
              </div>
            </div>
            
            {isEditing ? (
              <Button onClick={handleSave} disabled={isUpdating}>
                <Save className="h-4 w-4" />{isUpdating ? 'Saving...' : 'Save'}
              </Button>
            ) : (
              <Button variant="outline" onClick={() => { setDisplayName(profile?.display_name || ''); setBio(profile?.bio || ''); setIsEditing(true); }}>
                <Edit2 className="h-4 w-4" />Edit
              </Button>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-muted-foreground">Bio</Label>
            {isEditing ? (
              <Textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell others about your preferences..." rows={3} />
            ) : (
              <p className="text-foreground">{profile?.bio || 'No bio yet. Click edit to add one!'}</p>
            )}
          </div>

          <div className="pt-4 border-t border-border">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-semibold">Share Your Collection</h3>
                <p className="text-sm text-muted-foreground">Anyone with the link can view your games</p>
              </div>
              <Button variant="soft" onClick={handleCopyLink}>
                {copied ? <><Check className="h-4 w-4" />Copied!</> : <><Copy className="h-4 w-4" />Copy Link</>}
              </Button>
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-3 gap-4">
          <div className="text-center p-6 bg-muted rounded-xl">
            <p className="font-display text-3xl font-bold">{games.length}</p>
            <p className="text-sm text-muted-foreground mt-1">Games</p>
          </div>
          <div className="text-center p-6 bg-muted rounded-xl">
            <p className="font-display text-3xl font-bold">0</p>
            <p className="text-sm text-muted-foreground mt-1">Friends</p>
          </div>
          <div className="text-center p-6 bg-muted rounded-xl">
            <p className="font-display text-3xl font-bold">0</p>
            <p className="text-sm text-muted-foreground mt-1">Events</p>
          </div>
        </div>
      </main>
    </div>
  );
}

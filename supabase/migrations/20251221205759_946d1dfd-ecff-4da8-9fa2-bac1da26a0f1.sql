-- Create profiles table for user data
CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT,
  avatar_url TEXT,
  bio TEXT,
  is_public BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles are viewable by everyone" 
ON public.profiles FOR SELECT 
USING (is_public = true);

CREATE POLICY "Users can view their own profile" 
ON public.profiles FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile" 
ON public.profiles FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own profile" 
ON public.profiles FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name)
  VALUES (new.id, COALESCE(new.raw_user_meta_data ->> 'display_name', new.email));
  RETURN new;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Folders table
CREATE TABLE public.folders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  is_public BOOLEAN NOT NULL DEFAULT false,
  share_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.folders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own folders" 
ON public.folders FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Public folders are viewable by everyone" 
ON public.folders FOR SELECT 
USING (is_public = true);

CREATE POLICY "Users can manage their own folders" 
ON public.folders FOR ALL 
USING (auth.uid() = user_id);

-- Games collection table
CREATE TABLE public.games (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  bgg_id TEXT NOT NULL,
  name TEXT NOT NULL,
  thumbnail TEXT,
  image TEXT,
  year_published INTEGER,
  min_players INTEGER,
  max_players INTEGER,
  playing_time INTEGER,
  rating DECIMAL(4,2),
  complexity DECIMAL(4,2),
  description TEXT,
  folder_id UUID REFERENCES public.folders(id) ON DELETE SET NULL,
  added_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, bgg_id)
);

ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own games" 
ON public.games FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Games in public folders are viewable" 
ON public.games FOR SELECT 
USING (
  folder_id IN (SELECT id FROM public.folders WHERE is_public = true)
  OR user_id IN (SELECT user_id FROM public.profiles WHERE is_public = true)
);

CREATE POLICY "Users can manage their own games" 
ON public.games FOR ALL 
USING (auth.uid() = user_id);

-- Friends table
CREATE TABLE public.friends (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  friend_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'blocked')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, friend_id)
);

ALTER TABLE public.friends ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own friend requests" 
ON public.friends FOR SELECT 
USING (auth.uid() = user_id OR auth.uid() = friend_id);

CREATE POLICY "Users can manage their own friend requests" 
ON public.friends FOR ALL 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update requests sent to them" 
ON public.friends FOR UPDATE 
USING (auth.uid() = friend_id);

-- Notifications table
CREATE TABLE public.notifications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  message TEXT,
  data JSONB,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own notifications" 
ON public.notifications FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can update their own notifications" 
ON public.notifications FOR UPDATE 
USING (auth.uid() = user_id);

-- Events table
CREATE TABLE public.events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  creator_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  event_date TIMESTAMP WITH TIME ZONE,
  max_spots INTEGER,
  privacy TEXT NOT NULL DEFAULT 'public' CHECK (privacy IN ('invite_only', 'friends', 'public')),
  is_recurring BOOLEAN NOT NULL DEFAULT false,
  recurrence_rule TEXT,
  share_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public events are viewable by everyone" 
ON public.events FOR SELECT 
USING (privacy = 'public');

CREATE POLICY "Creator can manage their events" 
ON public.events FOR ALL 
USING (auth.uid() = creator_id);

-- Event participants (RSVP)
CREATE TABLE public.event_participants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  guest_name TEXT,
  guest_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'declined', 'maybe')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  CONSTRAINT user_or_guest CHECK (user_id IS NOT NULL OR guest_name IS NOT NULL)
);

ALTER TABLE public.event_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Event creator can view participants" 
ON public.event_participants FOR SELECT 
USING (event_id IN (SELECT id FROM public.events WHERE creator_id = auth.uid()));

CREATE POLICY "Participants can view co-participants" 
ON public.event_participants FOR SELECT 
USING (event_id IN (SELECT event_id FROM public.event_participants ep WHERE ep.user_id = auth.uid()));

CREATE POLICY "Anyone can join public events" 
ON public.event_participants FOR INSERT 
WITH CHECK (event_id IN (SELECT id FROM public.events WHERE privacy = 'public'));

CREATE POLICY "Users can update their participation" 
ON public.event_participants FOR UPDATE 
USING (user_id = auth.uid());

CREATE POLICY "Creator can manage participants" 
ON public.event_participants FOR DELETE 
USING (event_id IN (SELECT id FROM public.events WHERE creator_id = auth.uid()));

-- Add participants policy to events
CREATE POLICY "Participants can view events" 
ON public.events FOR SELECT 
USING (id IN (SELECT event_id FROM public.event_participants WHERE user_id = auth.uid()));

-- Date voting
CREATE TABLE public.event_date_options (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  date_option TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.event_date_options ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view date options for public events" 
ON public.event_date_options FOR SELECT 
USING (event_id IN (SELECT id FROM public.events WHERE privacy = 'public'));

CREATE POLICY "Participants can view date options" 
ON public.event_date_options FOR SELECT 
USING (event_id IN (SELECT event_id FROM public.event_participants WHERE user_id = auth.uid()));

CREATE POLICY "Creator can manage date options" 
ON public.event_date_options FOR ALL 
USING (event_id IN (SELECT id FROM public.events WHERE creator_id = auth.uid()));

CREATE TABLE public.event_date_votes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  date_option_id UUID NOT NULL REFERENCES public.event_date_options(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES public.event_participants(id) ON DELETE CASCADE,
  vote TEXT NOT NULL CHECK (vote IN ('yes', 'no', 'maybe')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(date_option_id, participant_id)
);

ALTER TABLE public.event_date_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view votes" ON public.event_date_votes FOR SELECT USING (true);

CREATE POLICY "Participants can vote" 
ON public.event_date_votes FOR INSERT 
WITH CHECK (participant_id IN (SELECT id FROM public.event_participants WHERE user_id = auth.uid()));

CREATE POLICY "Participants can update their votes" 
ON public.event_date_votes FOR UPDATE 
USING (participant_id IN (SELECT id FROM public.event_participants WHERE user_id = auth.uid()));

-- Game voting for events
CREATE TABLE public.event_game_votes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  game_id UUID NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES public.event_participants(id) ON DELETE CASCADE,
  vote INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(event_id, game_id, participant_id)
);

ALTER TABLE public.event_game_votes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view game votes" ON public.event_game_votes FOR SELECT USING (true);

CREATE POLICY "Participants can vote on games" 
ON public.event_game_votes FOR INSERT 
WITH CHECK (participant_id IN (SELECT id FROM public.event_participants WHERE user_id = auth.uid()));

CREATE POLICY "Participants can update game votes" 
ON public.event_game_votes FOR UPDATE 
USING (participant_id IN (SELECT id FROM public.event_participants WHERE user_id = auth.uid()));

-- Bring list (who brings what)
CREATE TABLE public.event_bring_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  participant_id UUID REFERENCES public.event_participants(id) ON DELETE SET NULL,
  item_type TEXT NOT NULL CHECK (item_type IN ('game', 'snack', 'drink', 'other')),
  item_name TEXT NOT NULL,
  game_id UUID REFERENCES public.games(id) ON DELETE SET NULL,
  quantity INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.event_bring_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view bring items for public events" 
ON public.event_bring_items FOR SELECT 
USING (event_id IN (SELECT id FROM public.events WHERE privacy = 'public'));

CREATE POLICY "Participants can view bring items" 
ON public.event_bring_items FOR SELECT 
USING (event_id IN (SELECT event_id FROM public.event_participants WHERE user_id = auth.uid()));

CREATE POLICY "Participants can add items" 
ON public.event_bring_items FOR INSERT 
WITH CHECK (
  participant_id IN (SELECT id FROM public.event_participants WHERE user_id = auth.uid())
  OR event_id IN (SELECT id FROM public.events WHERE creator_id = auth.uid())
);

CREATE POLICY "Users can manage their items" 
ON public.event_bring_items FOR UPDATE 
USING (participant_id IN (SELECT id FROM public.event_participants WHERE user_id = auth.uid()));

CREATE POLICY "Creator can delete all items" 
ON public.event_bring_items FOR DELETE 
USING (event_id IN (SELECT id FROM public.events WHERE creator_id = auth.uid()));

-- Event chat messages
CREATE TABLE public.event_messages (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES public.event_participants(id) ON DELETE CASCADE,
  message TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.event_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can view messages" 
ON public.event_messages FOR SELECT 
USING (
  event_id IN (SELECT event_id FROM public.event_participants WHERE user_id = auth.uid())
  OR event_id IN (SELECT id FROM public.events WHERE creator_id = auth.uid())
);

CREATE POLICY "Participants can send messages" 
ON public.event_messages FOR INSERT 
WITH CHECK (participant_id IN (SELECT id FROM public.event_participants WHERE user_id = auth.uid()));

-- Saved search queries (shareable)
CREATE TABLE public.saved_searches (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  filters JSONB NOT NULL,
  is_public BOOLEAN NOT NULL DEFAULT false,
  share_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.saved_searches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their searches" 
ON public.saved_searches FOR ALL 
USING (auth.uid() = user_id);

CREATE POLICY "Public searches are viewable" 
ON public.saved_searches FOR SELECT 
USING (is_public = true);

-- Updated at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Apply updated_at triggers
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_folders_updated_at BEFORE UPDATE ON public.folders FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON public.events FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime for chat messages
ALTER PUBLICATION supabase_realtime ADD TABLE public.event_messages;
ALTER TABLE public.event_messages REPLICA IDENTITY FULL;

-- Enable realtime for notifications
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER TABLE public.notifications REPLICA IDENTITY FULL;

-- Function to notify friends when collection changes
CREATE OR REPLACE FUNCTION public.notify_friends_on_game_added()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  friend_record RECORD;
  game_name TEXT;
BEGIN
  SELECT name INTO game_name FROM public.games WHERE id = NEW.id;
  
  FOR friend_record IN 
    SELECT friend_id FROM public.friends 
    WHERE user_id = NEW.user_id AND status = 'accepted'
    UNION
    SELECT user_id FROM public.friends 
    WHERE friend_id = NEW.user_id AND status = 'accepted'
  LOOP
    INSERT INTO public.notifications (user_id, type, title, message, data)
    VALUES (
      friend_record.friend_id,
      'collection_update',
      'Your friend added a new game!',
      game_name || ' was added to their collection',
      jsonb_build_object('game_id', NEW.id, 'user_id', NEW.user_id)
    );
  END LOOP;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_game_added
  AFTER INSERT ON public.games
  FOR EACH ROW EXECUTE FUNCTION public.notify_friends_on_game_added();
-- Create wishlist table
CREATE TABLE public.wishlist (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  bgg_id text NOT NULL,
  name text NOT NULL,
  thumbnail text,
  image text,
  year_published integer,
  min_players integer,
  max_players integer,
  playing_time integer,
  rating numeric,
  complexity numeric,
  description text,
  priority integer DEFAULT 3,
  notes text,
  added_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(user_id, bgg_id)
);

-- Enable RLS
ALTER TABLE public.wishlist ENABLE ROW LEVEL SECURITY;

-- Users can manage their own wishlist
CREATE POLICY "Users can manage their own wishlist"
ON public.wishlist
FOR ALL
USING (auth.uid() = user_id);

-- Users can view their own wishlist
CREATE POLICY "Users can view their own wishlist"
ON public.wishlist
FOR SELECT
USING (auth.uid() = user_id);

-- Friends can view wishlists of users with public profiles
CREATE POLICY "Wishlists are viewable for public profiles"
ON public.wishlist
FOR SELECT
USING (user_id IN (
  SELECT profiles.user_id FROM profiles WHERE profiles.is_public = true
));

-- Create indexes
CREATE INDEX idx_wishlist_user_id ON public.wishlist(user_id);
CREATE INDEX idx_wishlist_priority ON public.wishlist(priority);
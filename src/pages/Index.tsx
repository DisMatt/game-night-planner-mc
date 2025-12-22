import { Link } from 'react-router-dom';
import { Dice5, Library, Users, Calendar, Share2, Search, FolderOpen, Download, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Header } from '@/components/layout/Header';
const features = [{
  icon: Search,
  title: 'BoardGameGeek Integration',
  description: 'Search and add games directly from the BGG database with all details, ratings, and metadata.'
}, {
  icon: FolderOpen,
  title: 'Organize with Folders',
  description: 'Create custom folders like "Unplayed", "Favorites", or "Party Games" to keep your collection tidy.'
}, {
  icon: Share2,
  title: 'Share Your Collection',
  description: 'Generate shareable links to your profile, folders, or filtered searches. No account needed to view.'
}, {
  icon: Calendar,
  title: 'Plan Game Nights',
  description: 'Create events, vote on games, manage RSVPs, and coordinate who brings what.'
}, {
  icon: Users,
  title: 'Combined Collections',
  description: 'See what games your friends own and search across everyone\'s libraries for game night.'
}, {
  icon: Download,
  title: 'Export to CSV',
  description: 'Download your collection data anytime for backup or analysis in your favorite spreadsheet.'
}];
export default function Index() {
  return <div className="min-h-screen gradient-hero">
      <Header />
      
      <main>
        {/* Hero Section */}
        <section className="relative overflow-hidden">
          <div className="container py-20 md:py-32">
            <div className="max-w-3xl mx-auto text-center space-y-8 animate-fade-in-up">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent text-accent-foreground text-sm font-medium">
                <Dice5 className="h-4 w-4" />
                Your board game companion
              </div>
              
              <h1 className="font-display text-4xl md:text-6xl lg:text-7xl font-bold text-foreground tracking-tight text-balance">
                Track your games.
                <br />
                <span className="gradient-warm bg-clip-text text-secondary">Plan epic nights.</span>
              </h1>
              
              <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto text-balance">
                Manage your board game collection, combine lists with friends, 
                and organize unforgettable game nights—all in one place.
              </p>
              
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                <Link to="/collection">
                  <Button variant="hero" size="xl">
                    <Library className="h-5 w-5" />
                    Start Your Collection
                  </Button>
                </Link>
                <Link to="/events">
                  <Button variant="outline" size="xl">
                    <Calendar className="h-5 w-5" />
                    Plan a Game Night
                  </Button>
                </Link>
              </div>
            </div>
          </div>
          
          {/* Decorative elements */}
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-primary/5 rounded-full blur-3xl" />
        </section>

        {/* Features Grid */}
        <section className="py-20 md:py-32 bg-background">
          <div className="container">
            <div className="text-center mb-16 space-y-4 animate-fade-in">
              <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground">
                Everything you need for game night
              </h2>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                From tracking your collection to coordinating with friends, 
                GameShelf has you covered.
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {features.map((feature, index) => {
              const Icon = feature.icon;
              return <div key={feature.title} className="card-interactive p-6 space-y-4" style={{
                animationDelay: `${index * 100}ms`
              }}>
                    <div className="h-12 w-12 rounded-xl gradient-warm flex items-center justify-center">
                      <Icon className="h-6 w-6 text-primary-foreground" />
                    </div>
                    <h3 className="font-display font-semibold text-lg text-foreground">
                      {feature.title}
                    </h3>
                    <p className="text-muted-foreground">
                      {feature.description}
                    </p>
                  </div>;
            })}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 md:py-32 gradient-hero">
          <div className="container">
            <div className="max-w-2xl mx-auto text-center space-y-8">
              <h2 className="font-display text-3xl md:text-4xl font-bold text-foreground">
                Ready to level up your game nights?
              </h2>
              <p className="text-muted-foreground text-lg">
                Join thousands of board game enthusiasts who use GameShelf to 
                manage their collections and plan amazing gatherings.
              </p>
              <Link to="/collection">
                <Button variant="hero" size="xl">
                  Get Started Free
                  <ArrowRight className="h-5 w-5" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-background py-8">
        <div className="container">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg gradient-warm flex items-center justify-center">
                <Dice5 className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-display font-bold">GameShelf</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Powered by BoardGameGeek API. Made with ♥ for tabletop enthusiasts.
            </p>
          </div>
        </div>
      </footer>
    </div>;
}
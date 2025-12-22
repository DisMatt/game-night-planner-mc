import { Calendar, MapPin, Users, Lock, Globe, UserCheck } from 'lucide-react';
import { GameEvent } from '@/lib/storage';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface EventCardProps {
  event: GameEvent;
  onClick?: () => void;
}

const privacyIcons = {
  'public': Globe,
  'friends': UserCheck,
  'invite-only': Lock,
};

const privacyLabels = {
  'public': 'Public',
  'friends': 'Friends only',
  'invite-only': 'Invite only',
};

export function EventCard({ event, onClick }: EventCardProps) {
  const PrivacyIcon = privacyIcons[event.privacy];
  const eventDate = new Date(event.date);
  const goingCount = event.participants.filter(p => p.status === 'going').length;

  return (
    <div 
      className="card-interactive overflow-hidden cursor-pointer"
      onClick={onClick}
    >
      {/* Header with date */}
      <div className="gradient-warm p-4 text-primary-foreground">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium opacity-90">
              {format(eventDate, 'EEEE')}
            </p>
            <p className="text-3xl font-display font-bold">
              {format(eventDate, 'd')}
            </p>
            <p className="text-sm font-medium opacity-90">
              {format(eventDate, 'MMMM yyyy')}
            </p>
          </div>
          <div className="flex items-center gap-1.5 bg-background/20 backdrop-blur-sm rounded-full px-2.5 py-1 text-xs font-medium">
            <PrivacyIcon className="h-3.5 w-3.5" />
            {privacyLabels[event.privacy]}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        <h3 className="font-display font-semibold text-lg text-foreground line-clamp-1">
          {event.title}
        </h3>

        {event.description && (
          <p className="text-sm text-muted-foreground line-clamp-2">
            {event.description}
          </p>
        )}

        <div className="space-y-2 text-sm text-muted-foreground">
          {event.time && (
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span>{event.time}</span>
            </div>
          )}
          
          {event.location && (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4" />
              <span className="truncate">{event.location}</span>
            </div>
          )}
          
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            <span>
              {goingCount} going
              {event.maxParticipants && ` / ${event.maxParticipants} spots`}
            </span>
          </div>
        </div>

        <Button variant="soft" size="sm" className="w-full mt-4">
          View Event
        </Button>
      </div>
    </div>
  );
}

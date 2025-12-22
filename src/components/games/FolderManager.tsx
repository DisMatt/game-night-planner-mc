import { useState } from 'react';
import { Folder, Plus, Trash2, Check, X, Share2, Globe, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useFolders, FolderInDB } from '@/hooks/useFolders';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface FolderManagerProps {
  selectedFolder: string | null;
  onSelectFolder: (folderId: string | null) => void;
}

export function FolderManager({ selectedFolder, onSelectFolder }: FolderManagerProps) {
  const { folders, createFolder, deleteFolder } = useFolders();
  const [isCreating, setIsCreating] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const { toast } = useToast();

  const handleCreateFolder = async () => {
    if (newFolderName.trim()) {
      try {
        await createFolder({ name: newFolderName.trim(), isPublic });
        setNewFolderName('');
        setIsCreating(false);
        setIsPublic(false);
      } catch (error) {
        // Error handled by hook
      }
    }
  };

  const handleDeleteFolder = async (folderId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deleteFolder(folderId);
      if (selectedFolder === folderId) {
        onSelectFolder(null);
      }
    } catch (error) {
      // Error handled by hook
    }
  };

  const handleCopyShareLink = (folder: FolderInDB, e: React.MouseEvent) => {
    e.stopPropagation();
    const shareUrl = `${window.location.origin}/folder/${folder.share_token}`;
    navigator.clipboard.writeText(shareUrl);
    toast({
      title: 'Link copied!',
      description: 'Share this link with anyone to view this folder.',
    });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-display font-semibold text-foreground">Folders</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsCreating(true)}
          className="h-8 px-2"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      <button
        onClick={() => onSelectFolder(null)}
        className={cn(
          "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all",
          selectedFolder === null 
            ? "bg-accent text-accent-foreground" 
            : "hover:bg-muted text-foreground"
        )}
      >
        <Folder className="h-5 w-5 text-muted-foreground" />
        <span className="font-medium">All Games</span>
      </button>

      {folders.map((folder) => (
        <button
          key={folder.id}
          onClick={() => onSelectFolder(folder.id)}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-all group",
            selectedFolder === folder.id 
              ? "bg-accent text-accent-foreground" 
              : "hover:bg-muted text-foreground"
          )}
        >
          <div className="h-5 w-5 rounded-md bg-primary/20 flex items-center justify-center flex-shrink-0">
            <Folder className="h-3 w-3 text-primary" />
          </div>
          <span className="font-medium flex-1 truncate">{folder.name}</span>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {folder.is_public && (
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={(e) => handleCopyShareLink(folder, e)}
                title="Copy share link"
              >
                <Share2 className="h-3.5 w-3.5 text-muted-foreground" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={(e) => handleDeleteFolder(folder.id, e)}
            >
              <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
            </Button>
          </div>
          {folder.is_public && (
            <Globe className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
          )}
        </button>
      ))}

      {isCreating && (
        <div className="p-3 bg-muted rounded-lg space-y-3 animate-fade-in">
          <Input
            type="text"
            placeholder="Folder name"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            autoFocus
            className="h-9"
          />
          <button
            onClick={() => setIsPublic(!isPublic)}
            className={cn(
              "flex items-center gap-2 text-sm px-3 py-1.5 rounded-md transition-colors w-full",
              isPublic ? "bg-accent text-accent-foreground" : "hover:bg-background"
            )}
          >
            {isPublic ? <Globe className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
            {isPublic ? 'Public (shareable)' : 'Private'}
          </button>
          <div className="flex gap-2">
            <Button size="sm" onClick={handleCreateFolder} className="flex-1">
              <Check className="h-4 w-4 mr-1" />
              Create
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setIsCreating(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

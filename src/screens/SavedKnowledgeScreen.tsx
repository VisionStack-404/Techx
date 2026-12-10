import React, { useMemo, useState } from 'react';
import { Bookmark, ExternalLink, FolderPlus, Search, Trash2 } from 'lucide-react';
import { StickyXHeader, toHandle } from '../components/XPrimitives';
import { useTechPulse } from '../context/TechPulseContext';
import { sanitizeExternalUrl } from '../utils/intelligence';

export const SavedKnowledgeScreen: React.FC = () => {
  const {
    collections,
    savedItems,
    createCollection,
    moveSavedItemToCollection,
    toggleSaveItem,
    navigateTo,
    preferences,
    user,
  } = useTechPulse();

  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [searchText, setSearchText] = useState('');
  const [showNewColForm, setShowNewColForm] = useState(false);
  const [newColName, setNewColName] = useState('');
  const [newColDesc, setNewColDesc] = useState('');

  const filteredItems = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return savedItems.filter((item) => {
      if (selectedCollectionId !== 'all' && item.collectionId !== selectedCollectionId) {
        return false;
      }
      if (typeFilter !== 'all' && item.itemType !== typeFilter) {
        return false;
      }
      if (q) {
        return `${item.title} ${item.subtitle} ${item.category}`.toLowerCase().includes(q);
      }
      return true;
    });
  }, [savedItems, selectedCollectionId, typeFilter, searchText]);

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    await createCollection(newColName, newColDesc);
    setNewColName('');
    setNewColDesc('');
    setShowNewColForm(false);
  };

  const openSaved = (item: (typeof savedItems)[number]) => {
    if (item.itemType === 'module') {
      navigateTo('deep_dive', { moduleId: item.itemId });
    } else if (item.itemType === 'tool') {
      navigateTo('tools');
    } else if (item.itemType === 'briefing') {
      navigateTo('briefing');
    } else {
      navigateTo('detail', { storyId: item.itemId });
    }
  };

  return (
    <div className="w-full">
      <StickyXHeader
        title="Bookmarks"
        subtitle={`${toHandle(preferences.displayName)} · ${
          user ? 'Synced library' : 'Local browser library'
        }`}
        rightSlot={
          <button
            type="button"
            onClick={() => setShowNewColForm((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-tp-accent hover:bg-tp-accent-hover text-white text-[13px] font-bold"
          >
            <FolderPlus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Folder</span>
          </button>
        }
      />

      {showNewColForm && (
        <form
          onSubmit={handleCreateCollection}
          className="px-4 py-4 border-b border-tp-border bg-tp-bg-secondary space-y-3"
        >
          <h2 className="text-[14px] font-bold text-tp-text">Create Bookmark Folder</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <input
              type="text"
              required
              maxLength={60}
              value={newColName}
              onChange={(e) => setNewColName(e.target.value)}
              placeholder="Folder name (e.g., Distributed Systems)"
              aria-label="Collection name"
              className="px-3.5 py-2 rounded-full bg-tp-elevated text-[14px] text-tp-text focus:outline-none focus:ring-1 focus:ring-tp-accent"
            />
            <input
              type="text"
              maxLength={200}
              value={newColDesc}
              onChange={(e) => setNewColDesc(e.target.value)}
              placeholder="Short description (optional)"
              aria-label="Collection description"
              className="px-3.5 py-2 rounded-full bg-tp-elevated text-[14px] text-tp-text focus:outline-none focus:ring-1 focus:ring-tp-accent"
            />
          </div>
          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={() => setShowNewColForm(false)}
              className="px-3.5 py-1.5 rounded-full text-[13px] text-tp-text-secondary hover:text-tp-text"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-full bg-tp-btn-light-bg text-tp-btn-light-text text-[13px] font-bold"
            >
              Create
            </button>
          </div>
        </form>
      )}

      {/* Folder Tabs */}
      <div className="px-4 py-2.5 border-b border-tp-border flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setSelectedCollectionId('all')}
          className={`px-3.5 py-1 rounded-full text-[13px] font-bold whitespace-nowrap shrink-0 ${
            selectedCollectionId === 'all'
              ? 'bg-tp-btn-light-bg text-tp-btn-light-text'
              : 'bg-tp-elevated text-tp-text-secondary hover:text-tp-text'
          }`}
        >
          All ({savedItems.length})
        </button>
        {collections.map((col) => {
          const count = savedItems.filter((i) => i.collectionId === col.id).length;
          return (
            <button
              key={col.id}
              type="button"
              onClick={() => setSelectedCollectionId(col.id)}
              className={`px-3.5 py-1 rounded-full text-[13px] font-bold whitespace-nowrap shrink-0 tabular-nums ${
                selectedCollectionId === col.id
                  ? 'bg-tp-btn-light-bg text-tp-btn-light-text'
                  : 'bg-tp-elevated text-tp-text-secondary hover:text-tp-text'
              }`}
            >
              {col.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Search & Type Filter */}
      <div className="px-4 py-2.5 border-b border-tp-border flex flex-col sm:flex-row gap-2">
        <div className="flex-1 flex items-center gap-2.5 h-[38px] px-3.5 rounded-full bg-tp-elevated">
          <Search className="w-4 h-4 text-tp-text-secondary shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search Bookmarks"
            aria-label="Search saved items"
            className="w-full bg-transparent text-[14px] text-tp-text placeholder:text-tp-text-secondary focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter saved by item type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3.5 py-1.5 rounded-full bg-tp-elevated text-[13px] text-tp-text focus:outline-none"
        >
          <option value="all">All Types</option>
          <option value="article">Articles</option>
          <option value="research">Research</option>
          <option value="tool">Tools</option>
          <option value="module">Learning Modules</option>
          <option value="briefing">Briefings</option>
        </select>
      </div>

      {/* Bookmarked Posts */}
      {filteredItems.length === 0 ? (
        <div className="px-6 py-14 text-center space-y-3 border-b border-tp-border">
          <Bookmark className="w-7 h-7 text-tp-accent mx-auto" aria-hidden="true" />
          <h2 className="font-display text-xl font-extrabold text-tp-text">
            Save posts for later
          </h2>
          <p className="text-[14px] text-tp-text-secondary max-w-sm mx-auto">
            Bookmark stories, tools, or Deep Dive threads to find them quickly in organized folders.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="px-5 py-2 rounded-full bg-tp-accent hover:bg-tp-accent-hover text-white text-[14px] font-bold"
          >
            Browse Home feed
          </button>
        </div>
      ) : (
        <div className="divide-y divide-tp-border">
          {filteredItems.map((item) => {
            const safeUrl = sanitizeExternalUrl(item.url);
            return (
              <article
                key={item.id}
                className="px-4 py-3.5 hover:bg-tp-hover transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <p className="text-[13px] text-tp-accent font-bold capitalize">
                    {item.itemType} · {item.category}
                  </p>
                  <button
                    type="button"
                    onClick={() => openSaved(item)}
                    className="text-left text-[15px] font-bold text-tp-text hover:underline"
                  >
                    {item.title}
                  </button>
                  {item.subtitle && (
                    <p className="text-[14px] text-tp-text-secondary line-clamp-2">{item.subtitle}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <select
                    aria-label={`Move ${item.title} to collection`}
                    value={item.collectionId}
                    onChange={(e) => void moveSavedItemToCollection(item.itemId, e.target.value)}
                    className="px-3 py-1 rounded-full bg-tp-elevated text-[12px] text-tp-text focus:outline-none"
                  >
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>

                  {safeUrl && (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open external link for ${item.title}`}
                      className="p-2 rounded-full text-tp-text-secondary hover:text-tp-accent hover:bg-tp-accent/10"
                    >
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </a>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      void toggleSaveItem({
                        itemType: item.itemType,
                        itemId: item.itemId,
                        title: item.title,
                        subtitle: item.subtitle,
                        category: item.category,
                        collectionId: item.collectionId,
                        url: item.url,
                      })
                    }
                    aria-label={`Remove ${item.title} from saved`}
                    className="p-2 rounded-full text-tp-text-secondary hover:text-tp-danger hover:bg-tp-danger/10"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

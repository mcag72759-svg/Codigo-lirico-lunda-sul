/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { deleteStoryAction, markStoryViewedAction } from "@/app/actions/social";
import { Avatar } from "@/components/avatar";
import type { StoryItem } from "@/lib/queries/stories";

type StoryGroup = { author: StoryItem["author"]; stories: StoryItem[] };

export function StoriesViewer({ stories, currentUserId, currentUserName, currentUserAvatar }: { stories: StoryItem[]; currentUserId: string; currentUserName: string; currentUserAvatar: string | null }) {
  const groups = useMemo(() => {
    const byAuthor = new Map<string, StoryGroup>();
    for (const story of stories) {
      const current = byAuthor.get(story.author.id) ?? { author: story.author, stories: [] };
      current.stories.push(story);
      byAuthor.set(story.author.id, current);
    }
    return [...byAuthor.values()];
  }, [stories]);

  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [active, setActive] = useState<{ group: number; item: number } | null>(null);
  const group = active ? groups[active.group] : null;
  const story = group && active ? group.stories[active.item] : null;
  const ownGroupIndex = groups.findIndex((item) => item.author.id === currentUserId);
  const ownGroup = ownGroupIndex >= 0 ? groups[ownGroupIndex] : null;

  const storyId = story?.id;

  useEffect(() => {
    if (storyId) void markStoryViewedAction(storyId).catch(() => undefined);
  }, [storyId]);

  function removeOwnStory() {
    if (!story || story.author.id !== currentUserId || pending) return;
    if (!window.confirm("Apagar esta história?")) return;
    startTransition(async () => {
      try {
        await deleteStoryAction(story.id);
        setActive(null);
        router.refresh();
      } catch {
        // A história continua disponível se a remoção falhar.
      }
    });
  }

  function move(direction: -1 | 1) {
    if (!active || !group) return;
    const nextItem = active.item + direction;
    if (nextItem >= 0 && nextItem < group.stories.length) {
      setActive({ ...active, item: nextItem });
      return;
    }
    const nextGroup = active.group + direction;
    if (nextGroup >= 0 && nextGroup < groups.length) {
      setActive({ group: nextGroup, item: direction > 0 ? 0 : groups[nextGroup].stories.length - 1 });
      return;
    }
    setActive(null);
  }

  return (
    <>
      <section className="stories-rail" aria-label="Histórias da comunidade">
        <Link href="/historias" className="story-person story-create" aria-label="Criar história">
          <span className="story-ring story-ring-create">
            <Avatar src={currentUserAvatar} name={currentUserName} size={58} />
            <span className="story-plus" aria-hidden="true">+</span>
          </span>
          <span>Criar história</span>
        </Link>

        {ownGroup ? (
          <button
            type="button"
            className="story-person"
            aria-label="Abrir a tua história"
            onClick={() => setActive({ group: ownGroupIndex, item: 0 })}
          >
            <span className={`story-ring${ownGroup.stories.every((entry) => entry.viewerViewed) ? " seen" : ""}`}>
              <Avatar src={currentUserAvatar} name={currentUserName} size={58} />
            </span>
            <span>A tua história</span>
          </button>
        ) : null}

        {groups.map((item, index) => {
          if (item.author.id === currentUserId) return null;
          const allViewed = item.stories.every((entry) => entry.viewerViewed);
          return (
            <button
              type="button"
              className="story-person"
              key={item.author.id}
              onClick={() => setActive({ group: index, item: 0 })}
            >
              <span className={`story-ring${allViewed ? " seen" : ""}`}>
                <Avatar src={item.author.avatarUrl} name={item.author.displayName} size={58} />
              </span>
              <span>{item.author.displayName}</span>
            </button>
          );
        })}
      </section>

      {story && group && (
        <div className="story-overlay" role="presentation">
          <section className="story-viewer" role="dialog" aria-modal="true" aria-label={`História de ${group.author.displayName}`}>
            <div className="story-progress" aria-label={`História ${active!.item + 1} de ${group.stories.length}`}>
              {group.stories.map((item, index) => <span key={item.id} className={index <= active!.item ? "filled" : ""} />)}
            </div>
            <header className="story-viewer-head">
              <Avatar src={group.author.avatarUrl} name={group.author.displayName} size={36} />
              <div className="grow">
                <strong>{group.author.displayName}{group.author.verified ? " ✓" : ""}</strong>
                <p className="small muted">{new Date(story.createdAt).toLocaleString("pt-AO", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short" })}</p>
              </div>
              {story.ownViewCount !== null && <span className="small muted">{story.ownViewCount} visualizações</span>}
              {story.author.id === currentUserId && (
                <button type="button" className="btn ghost small" onClick={removeOwnStory} disabled={pending}>Apagar</button>
              )}
              <button type="button" className="icon-btn" aria-label="Fechar história" onClick={() => setActive(null)}>×</button>
            </header>
            <div className="story-media">
              {story.mediaKind === "video"
                ? <video src={story.mediaUrl} controls autoPlay playsInline />
                : <img src={story.mediaUrl} alt={story.caption || `História de ${group.author.displayName}`} />}
            </div>
            {story.caption && <p className="story-caption">{story.caption}</p>}
            <div className="story-step-controls">
              <button type="button" className="btn ghost" onClick={() => move(-1)} disabled={active!.group === 0 && active!.item === 0}>Anterior</button>
              <button type="button" className="btn" onClick={() => move(1)}>Seguinte</button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

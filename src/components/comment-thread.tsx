"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Send, Loader2 } from "lucide-react";
import { formatDate } from "@/lib/utils";

interface CommentUser {
  id: string;
  name: string;
  avatarUrl: string | null;
}

interface Comment {
  id: string;
  text: string;
  createdAt: string;
  user: CommentUser;
}

interface CommentThreadProps {
  reservationId: string;
  initialComments?: Comment[];
}

export function CommentThread({
  reservationId,
  initialComments = [],
}: CommentThreadProps) {
  const [comments, setComments] = useState<Comment[]>(initialComments);
  const [newText, setNewText] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastFetchedAt = useRef<string | null>(null);

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, []);

  // Poll for new comments every 5 seconds
  useEffect(() => {
    const poll = async () => {
      try {
        const params = new URLSearchParams();
        if (lastFetchedAt.current) {
          params.set("after", lastFetchedAt.current);
        }

        const res = await fetch(
          `/api/reservations/${reservationId}/comments?${params.toString()}`
        );
        const json = await res.json();

        if (json.success && json.data) {
          const newComments = json.data as Comment[];
          if (newComments.length > 0) {
            if (lastFetchedAt.current) {
              // Append only new comments
              setComments((prev) => {
                const existingIds = new Set(prev.map((c) => c.id));
                const unique = newComments.filter((c) => !existingIds.has(c.id));
                return [...prev, ...unique];
              });
            } else {
              setComments(newComments);
            }
            lastFetchedAt.current =
              newComments[newComments.length - 1].createdAt;
            setTimeout(scrollToBottom, 50);
          }
        }
      } catch {
        // Silently fail on poll errors
      }
    };

    poll();
    const interval = setInterval(poll, 5000);
    return () => clearInterval(interval);
  }, [reservationId, scrollToBottom]);

  const handleSend = async () => {
    const text = newText.trim();
    if (!text) return;

    setSending(true);
    try {
      const res = await fetch(
        `/api/reservations/${reservationId}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        }
      );
      const json = await res.json();

      if (json.success && json.data) {
        const comment = json.data as Comment;
        setComments((prev) => [...prev, comment]);
        lastFetchedAt.current = comment.createdAt;
        setNewText("");
        setTimeout(scrollToBottom, 50);
      }
    } catch (err) {
      console.error("Failed to send comment:", err);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="flex flex-col h-full">
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto space-y-4 p-4 max-h-[400px]"
      >
        {comments.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            No comments yet. Start the conversation.
          </p>
        ) : (
          comments.map((comment) => (
            <div key={comment.id} className="flex gap-3">
              <Avatar className="h-8 w-8 flex-shrink-0">
                <AvatarImage src={comment.user.avatarUrl ?? undefined} />
                <AvatarFallback className="text-xs">
                  {getInitials(comment.user.name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-medium">
                    {comment.user.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatDate(comment.createdAt, "MMM d, h:mm a")}
                  </span>
                </div>
                <p className="text-sm mt-0.5 whitespace-pre-wrap break-words">
                  {comment.text}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="border-t p-4">
        <div className="flex gap-2">
          <Textarea
            placeholder="Write a comment..."
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            onKeyDown={handleKeyDown}
            className="min-h-[60px] resize-none"
            disabled={sending}
          />
          <Button
            size="icon"
            onClick={handleSend}
            disabled={!newText.trim() || sending}
            className="flex-shrink-0 self-end"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

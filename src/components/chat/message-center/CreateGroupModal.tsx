import { useEffect, useState } from "react";
import { Loader2, Search, UserPlus, Users, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { searchMembersForMessaging, type MemberSearchResult } from "@/lib/chat-member-search";
import { cn } from "@/lib/utils";
import type { ChatPeer } from "@/types/chat";

interface CreateGroupModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentUserId: string;
  onCreate: (title: string, members: ChatPeer[]) => Promise<void>;
}

function memberToPeer(member: MemberSearchResult): ChatPeer {
  return {
    userId: member.userId,
    fullName: member.fullName,
    avatar: member.avatar,
  };
}

export function CreateGroupModal({
  open,
  onOpenChange,
  currentUserId,
  onCreate,
}: CreateGroupModalProps) {
  const [title, setTitle] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MemberSearchResult[]>([]);
  const [selected, setSelected] = useState<MemberSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!open) {
      setTitle("");
      setQuery("");
      setSelected([]);
      return;
    }

    let cancelled = false;
    setLoading(true);
    void searchMembersForMessaging(currentUserId, query).then((items) => {
      if (!cancelled) {
        setResults(items);
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [open, query, currentUserId]);

  const toggleMember = (member: MemberSearchResult) => {
    setSelected((current) => {
      const exists = current.some((item) => item.userId === member.userId);
      if (exists) return current.filter((item) => item.userId !== member.userId);
      return [...current, member];
    });
  };

  const handleCreate = async () => {
    setCreating(true);
    try {
      await onCreate(title, selected.map(memberToPeer));
      onOpenChange(false);
    } finally {
      setCreating(false);
    }
  };

  const approved = results.filter((item) => item.tier === "approved_connection");
  const community = results.filter((item) => item.tier === "community");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-hidden border-slate-800 bg-[#0B1120]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-emerald-400" />
            Create group chat
          </DialogTitle>
          <DialogDescription>
            Approved connections appear first, then other community members.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Group name (optional)"
            className="border-slate-700 bg-slate-950/60"
          />

          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or user ID…"
              className="border-slate-700 bg-slate-950/60 pl-9"
            />
          </div>

          {selected.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {selected.map((member) => (
                <button
                  key={member.userId}
                  type="button"
                  onClick={() => toggleMember(member)}
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-200"
                >
                  {member.fullName}
                  <X className="h-3 w-3" />
                </button>
              ))}
            </div>
          ) : null}

          <div className="custom-scrollbar max-h-64 space-y-3 overflow-y-auto pr-1">
            {loading ? (
              <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Searching members…
              </div>
            ) : (
              <>
                <MemberSection
                  label="Approved connections"
                  members={approved}
                  selected={selected}
                  onToggle={toggleMember}
                />
                <MemberSection
                  label="Community members"
                  members={community}
                  selected={selected}
                  onToggle={toggleMember}
                />
                {!loading && results.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">No members found.</p>
                ) : null}
              </>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={selected.length === 0 || creating}
            onClick={() => void handleCreate()}
          >
            {creating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <UserPlus className="mr-2 h-4 w-4" />}
            Create group
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function MemberSection({
  label,
  members,
  selected,
  onToggle,
}: {
  label: string;
  members: MemberSearchResult[];
  selected: MemberSearchResult[];
  onToggle: (member: MemberSearchResult) => void;
}) {
  if (members.length === 0) return null;

  return (
    <div>
      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-400/80">
        {label}
      </p>
      <ul className="space-y-1">
        {members.map((member) => {
          const isSelected = selected.some((item) => item.userId === member.userId);
          return (
            <li key={member.userId}>
              <button
                type="button"
                onClick={() => onToggle(member)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition",
                  isSelected
                    ? "border-emerald-500/50 bg-emerald-500/10"
                    : "border-slate-800 bg-slate-950/40 hover:border-slate-700",
                )}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-xs font-semibold text-emerald-300">
                  {member.avatar}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{member.fullName}</span>
                  <span className="block truncate text-[10px] text-muted-foreground">
                    ID: {member.userId}
                  </span>
                </span>
                <Badge
                  variant="outline"
                  className={cn(
                    "shrink-0 text-[10px]",
                    member.connectionStatus === "connected"
                      ? "border-emerald-500/40 text-emerald-400"
                      : member.connectionStatus === "pending"
                        ? "border-amber-500/40 text-amber-400"
                        : "border-slate-600 text-slate-400",
                  )}
                >
                  {member.connectionStatus === "connected"
                    ? "Connected"
                    : member.connectionStatus === "pending"
                      ? "Pending"
                      : "Community"}
                </Badge>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

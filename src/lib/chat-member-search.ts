import { SEED_USERS } from "@/data/seed-hope-posts";
import { peerSummaryFromUserId } from "@/lib/connection-peers";
import { fetchConnectionsForUser, isConnected } from "@/services/connections";
import type { ConnectionPeerSummary } from "@/types/connection";

export type MemberSearchTier = "approved_connection" | "community";

export interface MemberSearchResult {
  userId: string;
  fullName: string;
  avatar: string;
  jobRole: string | null;
  tier: MemberSearchTier;
  connectionStatus: "connected" | "pending" | "none";
}

function matchesQuery(peer: ConnectionPeerSummary, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    peer.full_name.toLowerCase().includes(q) ||
    peer.user_id.toLowerCase().includes(q) ||
    (peer.job_role?.toLowerCase().includes(q) ?? false)
  );
}

/** Approved connections first, then other community members. */
export async function searchMembersForMessaging(
  currentUserId: string,
  query: string,
): Promise<MemberSearchResult[]> {
  const connections = await fetchConnectionsForUser(currentUserId);
  const approvedIds = new Set<string>();

  for (const connection of connections) {
    if (!isConnected(connection)) continue;
    const peerId =
      connection.requester_id === currentUserId
        ? connection.addressee_id
        : connection.requester_id;
    approvedIds.add(peerId);
  }

  const pendingIds = new Set<string>();
  for (const connection of connections) {
    if (connection.status !== "pending") continue;
    const peerId =
      connection.requester_id === currentUserId
        ? connection.addressee_id
        : connection.requester_id;
    pendingIds.add(peerId);
  }

  const seen = new Set<string>();
  const results: MemberSearchResult[] = [];

  const pushPeer = (peer: ConnectionPeerSummary, tier: MemberSearchTier) => {
    if (peer.user_id === currentUserId || seen.has(peer.user_id)) return;
    if (!matchesQuery(peer, query)) return;
    seen.add(peer.user_id);
    results.push({
      userId: peer.user_id,
      fullName: peer.full_name,
      avatar: peer.avatar,
      jobRole: peer.job_role ?? null,
      tier,
      connectionStatus: approvedIds.has(peer.user_id)
        ? "connected"
        : pendingIds.has(peer.user_id)
          ? "pending"
          : "none",
    });
  };

  for (const userId of approvedIds) {
    pushPeer(peerSummaryFromUserId(userId), "approved_connection");
  }

  for (const seed of SEED_USERS) {
    pushPeer(
      {
        user_id: seed.id,
        full_name: seed.fullName,
        avatar: seed.avatar,
        job_role: seed.job_role,
      },
      approvedIds.has(seed.id) ? "approved_connection" : "community",
    );
  }

  for (const connection of connections) {
    const peerId =
      connection.requester_id === currentUserId
        ? connection.addressee_id
        : connection.requester_id;
    pushPeer(
      peerSummaryFromUserId(peerId),
      approvedIds.has(peerId) ? "approved_connection" : "community",
    );
  }

  results.sort((a, b) => {
    if (a.tier !== b.tier) {
      return a.tier === "approved_connection" ? -1 : 1;
    }
    return a.fullName.localeCompare(b.fullName);
  });

  return results;
}

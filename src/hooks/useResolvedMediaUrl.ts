import { useEffect, useState } from "react";
import {
  isLocalChatBlobUrl,
  localChatBlobId,
  readChatAttachmentBlob,
} from "@/lib/chat-attachment-blob-store";

/** Resolve IndexedDB `local-blob://` pointers (and pass through http/data/blob URLs). */
export function useResolvedMediaUrl(url: string | undefined | null): string {
  const [resolved, setResolved] = useState(url ?? "");

  useEffect(() => {
    if (!url) {
      setResolved("");
      return;
    }
    if (!isLocalChatBlobUrl(url)) {
      setResolved(url);
      return;
    }

    const blobId = localChatBlobId(url);
    if (!blobId) {
      setResolved(url);
      return;
    }

    let objectUrl: string | null = null;
    let cancelled = false;

    void readChatAttachmentBlob(blobId).then((blob) => {
      if (cancelled || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setResolved(objectUrl);
    });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  return resolved;
}

export function useResolvedMediaUrls(urls: string[]): string[] {
  const [map, setMap] = useState<Record<string, string>>({});

  useEffect(() => {
    const objectUrls: string[] = [];
    let cancelled = false;

    void (async () => {
      const next: Record<string, string> = {};
      for (const url of urls) {
        if (!isLocalChatBlobUrl(url)) {
          next[url] = url;
          continue;
        }
        const blobId = localChatBlobId(url);
        if (!blobId) {
          next[url] = url;
          continue;
        }
        const blob = await readChatAttachmentBlob(blobId);
        if (cancelled) return;
        if (!blob) {
          next[url] = url;
          continue;
        }
        const objectUrl = URL.createObjectURL(blob);
        objectUrls.push(objectUrl);
        next[url] = objectUrl;
      }
      if (!cancelled) setMap(next);
    })();

    return () => {
      cancelled = true;
      for (const objectUrl of objectUrls) URL.revokeObjectURL(objectUrl);
    };
  }, [urls.join("|")]);

  return urls.map((url) => map[url] ?? (isLocalChatBlobUrl(url) ? "" : url));
}

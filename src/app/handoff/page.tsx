import { redirect } from "next/navigation";
import { getCachedServerClient, getCurrentUser } from "@/utils/supabase/cached";
import { extractHandoffToken } from "@/app/sharedrobe/constants";
import { decryptHandoffToken } from "@/utils/qr/crypto";
import HandoffClient, { type HandoffPageState } from "./HandoffClient";

export const dynamic = "force-dynamic";

interface HandoffPageProps {
  searchParams: Promise<{
    token?: string;
  }>;
}

export default async function HandoffPage({ searchParams }: HandoffPageProps) {
  const resolved = await searchParams;
  const rawParam = typeof resolved?.token === "string" ? resolved.token.trim() : "";

  const [supabase, user] = await Promise.all([
    getCachedServerClient(),
    getCurrentUser(),
  ]);

  if (!user) {
    const targetPath = rawParam
      ? `/handoff?token=${encodeURIComponent(rawParam)}`
      : "/handoff";
    redirect(`/login?next=${encodeURIComponent(targetPath)}`);
  }

  let pageState: HandoffPageState;

  if (!rawParam) {
    pageState = {
      status: "invalid_token",
      reason:
        "No handoff token was provided in this link. Ask the garment owner to share or show their QR code again.",
    };
  } else {
    const cleanToken = extractHandoffToken(rawParam) ?? rawParam;
    const decrypted = decryptHandoffToken(cleanToken);

    if (!decrypted.valid) {
      pageState = {
        status: decrypted.error.includes("expired") ? "expired_token" : "invalid_token",
        reason: decrypted.error,
      };
    } else {
      const { payload } = decrypted;

      const { data: borrowReq, error: reqErr } = await supabase
        .from("borrow_requests")
        .select(
          `
          id,
          item_id,
          circle_id,
          requester_id,
          status,
          duration_intent,
          created_at,
          items:item_id (
            id,
            title,
            category,
            image_url,
            owner_id,
            status,
            borrowed_by,
            size
          ),
          circles:circle_id (
            id,
            name
          )
        `
        )
        .eq("id", payload.requestId)
        .maybeSingle();

      const itemObj = borrowReq
        ? Array.isArray(borrowReq.items)
          ? borrowReq.items[0]
          : borrowReq.items
        : null;
      const circleObj = borrowReq
        ? Array.isArray(borrowReq.circles)
          ? borrowReq.circles[0]
          : borrowReq.circles
        : null;

      if (reqErr || !borrowReq || !itemObj || borrowReq.item_id !== payload.itemId) {
        pageState = {
          status: "not_found",
          reason:
            "This handoff request could not be found or no longer matches the garment.",
        };
      } else {
        // Hydrate owner & requester names via public.profiles (never join items.owner_id directly)
        const profileIds = Array.from(
          new Set([itemObj.owner_id, borrowReq.requester_id].filter(Boolean))
        );
        const { data: profiles } = await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", profileIds);

        const profileNameMap = new Map<string, string>();
        for (const p of profiles ?? []) {
          profileNameMap.set(
            p.id,
            p.full_name || p.email?.split("@")[0] || "Circle Friend"
          );
        }

        const ownerName = profileNameMap.get(itemObj.owner_id) || "Circle Friend";
        const borrowerName =
          profileNameMap.get(borrowReq.requester_id) || "Borrower";

        const basePreview = {
          requestId: borrowReq.id,
          itemId: itemObj.id,
          itemTitle: itemObj.title,
          itemCategory: itemObj.category,
          itemImageUrl: itemObj.image_url,
          itemSize: itemObj.size ?? null,
          circleId: borrowReq.circle_id,
          circleName: circleObj?.name || "Shared Circle",
          ownerName,
          borrowerName,
          durationIntent: borrowReq.duration_intent,
          expiresAt: new Date(payload.exp).toISOString(),
          token: cleanToken,
        };

        if (borrowReq.status === "returned") {
          pageState = {
            status: "already_returned",
            reason: `"${itemObj.title}" has already been returned to ${ownerName}.`,
            preview: basePreview,
          };
        } else if (borrowReq.status === "rejected") {
          pageState = {
            status: "rejected",
            reason: "This borrow request was declined by the garment owner.",
            preview: basePreview,
          };
        } else if (user.id === itemObj.owner_id && user.id !== borrowReq.requester_id) {
          pageState = {
            status: "lender_preview",
            preview: basePreview,
          };
        } else if (user.id !== borrowReq.requester_id) {
          pageState = {
            status: "unauthorized",
            reason: `This QR handoff link was created for ${borrowerName}. Please sign in with the borrower's account to verify.`,
            preview: basePreview,
          };
        } else if (
          borrowReq.status === "approved" &&
          itemObj.status === "Lent Out" &&
          itemObj.borrowed_by === borrowReq.requester_id
        ) {
          pageState = {
            status: "already_verified",
            preview: basePreview,
          };
        } else {
          pageState = {
            status: "ready",
            preview: basePreview,
          };
        }
      }
    }
  }

  return <HandoffClient state={pageState} />;
}

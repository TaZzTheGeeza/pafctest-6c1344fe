import { Copy, Link as LinkIcon, MessageCircle, Share2 } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  buildAvailabilityShare,
  type AvailabilityShareDetails,
} from "@/lib/availabilityShare";

export function ShareAvailabilityButton(details: AvailabilityShareDetails) {
  const share = buildAvailabilityShare(details);

  const copyText = async (value: string, confirmation: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const textArea = document.createElement("textarea");
      textArea.value = value;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
    }
    toast.success(confirmation);
  };

  const shareNative = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Fixture availability", text: share.message });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    await copyText(share.message, "Message copied - paste it wherever you like");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          onClick={(event) => event.stopPropagation()}
          title="Ask parents to vote on availability"
          aria-label={`Share availability for ${details.title}`}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-secondary text-secondary-foreground hover:bg-secondary/80 border border-border transition-colors text-xs font-semibold whitespace-nowrap"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>Share</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52" onClick={(event) => event.stopPropagation()}>
        <DropdownMenuItem
          onSelect={() => window.open(`https://wa.me/?text=${encodeURIComponent(share.message)}`, "_blank", "noopener,noreferrer")}
        >
          <MessageCircle className="h-4 w-4 mr-2" /> WhatsApp
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => copyText(share.link, "Voting link copied")}>
          <LinkIcon className="h-4 w-4 mr-2" /> Copy voting link
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => copyText(share.message, "Message copied")}>
          <Copy className="h-4 w-4 mr-2" /> Copy message
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={shareNative}>
          <Share2 className="h-4 w-4 mr-2" /> More options...
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

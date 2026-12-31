import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AlertCircle, CheckCircle2, FileUp, Loader2, Shield } from "lucide-react";
import { toast } from "sonner";
import {
  TEAM_SHEET_BUCKET,
  TEAM_SHEET_PHOTO_CONFIRMATION,
  TEAM_SHEET_TYPES,
  teamSheetError,
  teamSheetRequirementsError,
} from "@/lib/grassrootsCupRules";

type ReplacementDetails = { teamName: string; expiresAt: string };

export default function TournamentTeamSheetPage() {
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [file, setFile] = useState<File | null>(null);
  const [photosConfirmed, setPhotosConfirmed] = useState(false);

  const { data: details, isLoading, error } = useQuery({
    queryKey: ["tournament-team-sheet-replacement", token],
    enabled: !!token,
    retry: false,
    queryFn: async (): Promise<ReplacementDetails> => {
      const { data, error } = await supabase.functions.invoke("tournament-team-sheet", {
        body: { action: "replacement-details", token },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      return data as ReplacementDetails;
    },
  });

  const upload = useMutation({
    mutationFn: async () => {
      const problem = teamSheetRequirementsError(file, photosConfirmed);
      if (problem) throw new Error(problem);

      const { data: uploadData, error: uploadUrlError } = await supabase.functions.invoke("tournament-team-sheet", {
        body: { action: "replacement-upload-url", token, content_type: file!.type },
      });
      if (uploadUrlError || uploadData?.error || !uploadData?.path || !uploadData?.token) {
        throw new Error(uploadData?.error || uploadUrlError?.message || "Could not prepare the upload");
      }

      const { error: storageError } = await supabase.storage
        .from(TEAM_SHEET_BUCKET)
        .uploadToSignedUrl(uploadData.path, uploadData.token, file!, { contentType: file!.type });
      if (storageError) throw new Error("The file could not be uploaded. Please try again.");

      const { data: complete, error: completeError } = await supabase.functions.invoke("tournament-team-sheet", {
        body: {
          action: "complete-replacement",
          token,
          team_sheet_path: uploadData.path,
          team_sheet_name: file!.name.slice(0, 200),
          team_sheet_has_photos: photosConfirmed,
        },
      });
      if (completeError || complete?.error || !complete?.success) {
        throw new Error(complete?.error || completeError?.message || "The file uploaded but could not be attached. Please try again.");
      }
      return complete;
    },
    onSuccess: () => toast.success("Replacement team sheet uploaded"),
    onError: (error: Error) => toast.error(error.message),
  });

  const loadError = error instanceof Error ? error.message : "";

  return (
    <div className="min-h-screen pt-28 px-4 pb-12">
      <SEO
        title="Replace Team Sheet | PAFC Grassroots Cup"
        description="Replace your team's FA registration sheet for the PAFC Grassroots Cup."
        noindex
      />
      <Card className="max-w-xl mx-auto">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Replace your team sheet
          </CardTitle>
          <CardDescription>
            Upload the official FA registration sheet for your existing Grassroots Cup entry.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!token ? (
            <div className="space-y-4">
              <p className="text-sm text-destructive">This page needs the private link from your organiser email.</p>
              <Link to="/tournament" className="text-sm underline">Back to Grassroots Cup</Link>
            </div>
          ) : isLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Checking your replacement link...
            </div>
          ) : loadError ? (
            <div className="space-y-4">
              <div className="flex items-start gap-2 text-sm text-destructive">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <p>{loadError}</p>
              </div>
              <Link to="/tournament" className="text-sm underline">Back to Grassroots Cup</Link>
            </div>
          ) : upload.isSuccess ? (
            <div className="space-y-4 text-center py-4">
              <CheckCircle2 className="h-12 w-12 text-primary mx-auto" />
              <h2 className="font-display font-bold text-xl">Replacement received</h2>
              <p className="text-sm text-muted-foreground">
                Thanks. Your new sheet is now with the organisers for review. You do not need to submit another entry or pay again.
              </p>
              <Button asChild variant="outline"><Link to="/tournament">Back to Grassroots Cup</Link></Button>
            </div>
          ) : details ? (
            <form className="space-y-5" onSubmit={(event) => { event.preventDefault(); upload.mutate(); }}>
              <div className="rounded-lg border border-primary/40 bg-primary/5 p-4">
                <p className="text-xs font-display uppercase tracking-wider text-primary">Team</p>
                <p className="font-display font-bold text-lg">{details.teamName}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Link valid until {new Date(details.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="replacement-team-sheet" className="flex items-center gap-2">
                  <FileUp className="h-4 w-4 text-primary" /> Official FA registration sheet *
                </Label>
                <p className="text-xs text-muted-foreground">
                  It must show a clear photo and name for every player in your tournament squad. PDF, JPG, PNG or WebP, max 10MB. Only club organisers can see this file.
                </p>
                <Input
                  id="replacement-team-sheet"
                  type="file"
                  accept={TEAM_SHEET_TYPES.join(",")}
                  onChange={(event) => {
                    const chosen = event.target.files?.[0] ?? null;
                    const problem = teamSheetError(chosen);
                    if (problem) {
                      toast.error(problem);
                      event.target.value = "";
                      setFile(null);
                      return;
                    }
                    setFile(chosen);
                  }}
                />
              </div>

              <div className="flex items-start gap-2">
                <Checkbox
                  id="replacement-sheet-photos"
                  checked={photosConfirmed}
                  onCheckedChange={(value) => setPhotosConfirmed(value === true)}
                />
                <Label htmlFor="replacement-sheet-photos" className="text-sm leading-relaxed cursor-pointer">
                  {TEAM_SHEET_PHOTO_CONFIRMATION} *
                </Label>
              </div>

              <Button type="submit" className="w-full" disabled={upload.isPending || !file}>
                {upload.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <FileUp className="h-4 w-4 mr-2" />}
                {upload.isPending ? "Uploading replacement..." : "Upload replacement sheet"}
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                This replaces the sheet on your existing entry. Do not submit another entry or pay again.
              </p>
            </form>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
